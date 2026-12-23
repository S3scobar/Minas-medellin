// Guardia del repositorio: no deja pasar firmas de IA, secretos ni mensajes fuera de formato.
// La usan los hooks de .githooks y la CI, así que la regla es la misma en tu equipo y en GitHub.
//
//   node tools/revisar.mjs preparado            lo que está en «git add»
//   node tools/revisar.mjs mensaje <archivo>    un mensaje de commit
//   node tools/revisar.mjs rango <args rev-list> commits ya hechos (uno por uno)
//   node tools/revisar.mjs pr                   título y descripción (variables PR_TITULO y PR_CUERPO)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 });

/* ---------- Firmas de IA ---------- */
const IA = String.raw`(?:claude|anthropic|chat\s?gpt|openai|gpt-?\d|codex|copilot|gemini|cursor|devin|windsurf|codeium|aider|amazon q|kiro|grok|deepseek|mistral|perplexity)`;
const FIRMAS = [
  // Líneas de autoría: Co-Authored-By, Generated-By, Assisted-By…
  new RegExp(String.raw`^\s*[\w-]*(?:authored|generated|assisted|created|written|made|signed|reviewed)[\w-]*\s*:.*\b${IA}`, 'im'),
  // «Generated with [Claude Code]», «Hecho con ChatGPT», «creado por una IA»
  new RegExp(String.raw`\b(?:generated|created|written|made|built|assisted|generad[oa]|cread[oa]|escrit[oa]|hech[oa]|asistid[oa])\s+(?:with|by|using|con|por|usando|mediante)\s+(?:the |an? |el |la |una? )?[[(*_\x60]*(?:${IA}|ai|ia|inteligencia artificial)\b`, 'i'),
  /noreply@anthropic\.com|cursoragent@|^\s*claude-session\s*:|claude\.(?:ai|com)\/(?:claude-)?code/im,
  /🤖/u,
];
/** Devuelve el fragmento que parece firma de IA, o null. Nombrar una herramienta («feat: agregar Kiro») sí se puede. */
export function firmaDeIA(texto) {
  for (const r of FIRMAS) { const m = texto.match(r); if (m) return m[0].trim().slice(0, 80); }
  return null;
}
const esIA = (persona) => new RegExp(String.raw`\b${IA}\b`, 'i').test(persona);

/* ---------- Formato del mensaje (Conventional Commits, ver CONTRIBUTING.md) ---------- */
const TIPOS = 'feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert';
export function errorDeFormato(mensaje) {
  const titulo = mensaje.split('\n')[0].trim();
  if (/^(?:Merge |Revert "|fixup! |squash! )/.test(titulo)) return null; // los escribe Git o GitHub
  if (!new RegExp(String.raw`^(?:${TIPOS})(?:\([^)]+\))?!?: \S`).test(titulo)) return 'El título debe ser «tipo(alcance): resumen», por ejemplo «feat(rutas): agregar la ruta nocturna».';
  if ([...titulo].length > 72) return `El título tiene ${[...titulo].length} caracteres y el máximo es 72.`;
  return null;
}

/* ---------- Archivos y contenido sensible ---------- */
const ARCHIVOS = [
  [/(?:^|\/)\.env(?!\.example$)(?:\..+)?$/i, 'archivo de variables de entorno'],
  [/\.(?:pem|key|p12|pfx|jks|keystore|kdbx|ppk)$/i, 'llave o certificado'],
  [/(?:^|\/)id_(?:rsa|dsa|ecdsa|ed25519)$/i, 'llave SSH'],
  [/(?:^|\/)(?:credentials?|secrets?|service[-_]?account[^/]*|client_secret[^/]*)\.(?:json|ya?ml|toml|txt)$/i, 'archivo de credenciales'],
  [/(?:^|\/)\.(?:netrc|pgpass|git-credentials)$/i, 'archivo de credenciales'],
  [/\.(?:sqlite3?|db|dump|bak)$/i, 'base de datos o respaldo'],
  [/(?:^|\/)(?:node_modules|dist|\.astro|\.vercel)\//, 'carpeta que se genera sola'],
];
export const archivoSensible = (ruta) => ARCHIVOS.find(([r]) => r.test(ruta))?.[1] ?? null;

const SECRETOS = [
  [/-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----/, 'llave privada'],
  [/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/, 'llave de AWS'],
  [/\bgh[pousr]_[A-Za-z0-9]{36,}|\bgithub_pat_\w{40,}/, 'token de GitHub'],
  [/\bsk-[\w-]{20,}/, 'llave de una API de IA'],
  [/\bAIza[\w-]{35}/, 'llave de Google'],
  [/\bxox[abprs]-[\w-]{10,}/, 'token de Slack'],
  [/\bsb_secret_\w{20,}|\bsbp_[0-9a-f]{40}/, 'llave de Supabase'],
  [/\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:/@]+:[^\s@]{4,}@/, 'conexión a base de datos con contraseña'],
  [/(?:password|passwd|contrasena|contraseña|secret|token|api[_-]?key)["']?\s*[:=]\s*["'][^"'\s]{12,}["']/i, 'contraseña o token escrito en el código'],
];
/** Tipo de secreto que hay en una línea, o null */
export function secretoEn(linea) {
  for (const [r, que] of SECRETOS) if (r.test(linea)) return que;
  // Los JWT públicos (anon de Supabase) se permiten; los de servicio, no
  for (const [, cuerpo] of linea.matchAll(/\beyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/g)) {
    if (Buffer.from(cuerpo, 'base64url').toString().includes('service_role')) return 'llave de servicio de Supabase';
  }
  return null;
}

/** Revisa un diff con -U0. Dice archivo y línea, nunca muestra el secreto. */
export function revisarDiff(diff) {
  const errores = [];
  let archivo = '', linea = 0, enTrozo = false;
  for (const l of diff.split('\n')) {
    if (l.startsWith('diff --git ')) enTrozo = false;
    else if (!enTrozo && l.startsWith('+++ ')) archivo = l.slice(4).replace(/^b\//, '');
    else if (l.startsWith('@@ ')) { enTrozo = true; linea = Number(l.match(/\+(\d+)/)[1]); }
    else if (enTrozo && l.startsWith('+')) {
      const que = secretoEn(l);
      if (que) errores.push(`${archivo}:${linea} parece tener ${que}.`);
      linea += 1;
    }
  }
  return errores;
}

/* ---------- Modos ---------- */
const DIFF = ['--no-color', '--no-ext-diff', '-U0'];
const revisarArchivos = (rutas) => rutas.split('\0').filter(Boolean).flatMap((r) => (archivoSensible(r) ? [`${r}: ${archivoSensible(r)}.`] : []));
function revisarMensaje(mensaje) {
  const firma = firmaDeIA(mensaje), formato = errorDeFormato(mensaje);
  return [firma && `Tiene firma de IA: «${firma}». Bórrala del mensaje.`, formato].filter(Boolean);
}

const MODOS = {
  preparado: () => {
    const errores = [...revisarArchivos(git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z')), ...revisarDiff(git('diff', '--cached', ...DIFF))];
    const rama = git('branch', '--show-current').trim();
    if (['main', 'develop'].includes(rama) && git('branch', '-r', '--list', `origin/${rama}`).trim()) errores.push(`Estás en «${rama}». Crea una rama: git switch -c feature/nombre origin/develop`);
    return errores;
  },
  mensaje: (archivo) => revisarMensaje(readFileSync(archivo, 'utf8').split('\n').filter((l) => !l.startsWith('#')).join('\n').trim()),
  rango: (...args) => git('rev-list', '--reverse', ...args).split('\n').filter(Boolean).flatMap((c) => {
    const [autor, comite, ...cuerpo] = git('show', '-s', '--format=%an <%ae>%x00%cn <%ce>%x00%B', c).split('\0');
    const errores = revisarMensaje(cuerpo.join('').trim());
    if (esIA(autor) || esIA(comite)) errores.push('El autor del commit es una IA. Configura git con tu nombre y correo.');
    errores.push(...revisarArchivos(git('diff-tree', '--root', '--no-commit-id', '--name-only', '--diff-filter=ACMR', '-r', '-z', c)), ...revisarDiff(git('show', '--format=', ...DIFF, c)));
    return errores.map((e) => `${c.slice(0, 7)} · ${e}`);
  }),
  pr: () => {
    const texto = `${process.env.PR_TITULO ?? ''}\n${process.env.PR_CUERPO ?? ''}`, firma = firmaDeIA(texto);
    return firma ? [`El pull request tiene firma de IA: «${firma}». Edita el título o la descripción.`] : [];
  },
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [modo, ...args] = process.argv.slice(2);
  if (!MODOS[modo]) { console.error('Uso: node tools/revisar.mjs preparado | mensaje <archivo> | rango <args> | pr'); process.exit(2); }
  const errores = MODOS[modo](...args);
  if (errores.length) {
    console.error(`\nNo se puede subir así:\n${errores.map((e) => `  ✗ ${e}`).join('\n')}\n\nQué hacer: CONTRIBUTING.md, sección «Si algo te bloquea».\n`);
    process.exit(1);
  }
}
