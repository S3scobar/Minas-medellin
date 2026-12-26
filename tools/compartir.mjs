// Arma la copia que guardan las webs de las carreras: la vista de Rutas en un solo archivo (con letras, mapa y código adentro) y los horarios.
// Así ninguna visita a esas webs le pide nada a Minas. La publica .github/workflows/compartir.yml en la rama «compartido».
//
//   npm run build && node tools/compartir.mjs <carpeta>
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rolldown } from 'rolldown';

const TIPOS = { '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const enDist = (ruta) => join('dist', ruta);
const datos = (ruta) => `data:${TIPOS[extname(ruta)]};base64,${readFileSync(enDist(ruta)).toString('base64')}`;

// Las letras en woff2 van adentro; el woff de respaldo sobra
const estilos = (css) => css
  .replace(/,\s*url\([^)]+\.woff\)\s*format\(["']?woff["']?\)/g, '')
  .replace(/url\(["']?(\/[^)"']+\.(?:woff2|svg))["']?\)/g, (_, r) => `url(${datos(r)})`);

// Junta los scripts de la página en uno. El de precarga de enlaces de Astro no hace falta aquí.
async function codigo(html) {
  const partes = [...html.matchAll(/<script type="module"(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)]
    .filter(([, src]) => !src?.includes('/page.')).map(([, src, dentro]) => (src ? `import ${JSON.stringify(src)};` : dentro));
  const paquete = await rolldown({
    input: 'entrada',
    plugins: [{
      name: 'dist',
      resolveId: (id) => (id === 'entrada' ? id : id.startsWith('/_astro/') ? join(process.cwd(), enDist(id)) : null),
      load: (id) => (id === 'entrada' ? partes.join('\n') : null),
    }],
  });
  const { output } = await paquete.generate({ format: 'iife', minify: true });
  return output[0].code.replace(/<\/script/gi, '<\\/script');
}

export async function vista() {
  const html = readFileSync(enDist('compartido/rutas.html'), 'utf8'), js = await codigo(html);
  const unido = estilos(html
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, r) => `<style>${readFileSync(enDist(r), 'utf8')}</style>`)
    .replace(/<script type="module"[\s\S]*?<\/script>/g, '')
    .replace(/((?:src|href)=")(\/img\/[^"]+\.svg)"/g, (_, a, r) => `${a}${datos(r)}"`))
    .replace('</body>', () => `<script>${js}</script></body>`);
  const sueltos = unido.match(/(?:src|href)="\/[^"]*"|url\(["']?\/[^)]*\)|from"\.|import\(/g);
  if (sueltos) throw new Error(`La vista todavía pide archivos por fuera: ${sueltos.join(', ')}`);
  return unido;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const carpeta = process.argv[2];
  if (!carpeta) throw new Error('Falta la carpeta: node tools/compartir.mjs <carpeta>');
  mkdirSync(carpeta, { recursive: true });
  writeFileSync(join(carpeta, 'rutas-minas.html'), await vista());
  writeFileSync(join(carpeta, 'intercampus.json'), readFileSync('src/data/intercampus.json'));
  // Que Vercel no intente publicar esta rama
  writeFileSync(join(carpeta, 'vercel.json'), `${JSON.stringify({ git: { deploymentEnabled: false } })}\n`);
}
