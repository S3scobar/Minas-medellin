import { test } from 'node:test';
import assert from 'node:assert/strict';
import { archivoSensible, errorDeFormato, firmaDeIA, revisarDiff, secretoEn } from '../tools/revisar.mjs';

test('rechaza firmas de IA', () => {
  for (const t of [
    'Co-Authored-By: Claude <noreply@anthropic.com>', 'co-authored-by: Copilot <x@users.noreply.github.com>', 'Assisted-by: Gemini',
    'Generated with [Claude Code](https://claude.com/claude-code)', 'Hecho con ChatGPT', 'Código generado por IA', 'Texto creado con una inteligencia artificial',
    'Claude-Session: https://claude.ai/code/session_1', '🤖 listo', 'Co-authored-by: Cursor <cursoragent@cursor.com>',
  ]) assert.ok(firmaDeIA(`feat: algo\n\n${t}`), t);
});

test('deja nombrar herramientas y dar crédito a personas', () => {
  for (const t of ['feat(convenios): agregar Kiro y Gemini', 'fix(rutas): cursor de la línea', 'Co-authored-by: Jerónimo Hoyos <j@unal.edu.co>', 'docs: guía para generar horarios', 'fix(ia): texto de inteligencia artificial'])
    assert.equal(firmaDeIA(t), null, t);
});

test('formato del mensaje', () => {
  for (const t of ['feat(rutas): agregar la ruta nocturna', 'fix!: quitar lo viejo', 'Merge pull request #3 from S3scobar/feature/x', 'Revert "feat: x"']) assert.equal(errorDeFormato(t), null, t);
  for (const t of ['alpha web minas medellin', 'feat:sin espacio', 'nuevo: algo', `feat: ${'a'.repeat(70)}`]) assert.ok(errorDeFormato(t), t);
});

test('archivos que no se suben', () => {
  for (const f of ['.env', '.env.local', 'app/.env.production', 'llave.pem', 'id_rsa', 'config/service-account-prod.json', 'node_modules/a/b.js', 'dist/index.html']) assert.ok(archivoSensible(f), f);
  for (const f of ['.env.example', 'src/data/convenios.json', 'src/scripts/paso.js', '.gitignore', 'public/img/logo-minas.webp']) assert.equal(archivoSensible(f), null, f);
});

// Se arman por partes para que la propia guardia no bloquee este archivo
const jwt = (rol) => ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ role: rol })).toString('base64url'), 'firma'].join('.');
test('secretos dentro del código', () => {
  for (const s of [`ghp_${'a1'.repeat(18)}`, `AKIA${'A1'.repeat(8)}`, `-----BEGIN ${'PRIVATE'} KEY-----`, `const token${' = '}"${'x9'.repeat(10)}"`, ['postgres:/', 'user:clave123@host/db'].join('/'), jwt('service_role')]) assert.ok(secretoEn(s), s);
  for (const s of [jwt('anon'), '"integrity": "sha512-abc/def=="', 'const token = leer();', '"sha256": "f45123e9c6328f942d84c447"']) assert.equal(secretoEn(s), null, s);
});

test('dice archivo y línea sin mostrar el secreto', () => {
  const secreto = `ghp_${'b2'.repeat(18)}`;
  const [error] = revisarDiff(`diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -0,0 +7,2 @@\n+const a = 1;\n+const b = '${secreto}';\n`);
  assert.match(error, /^a\.js:8 /);
  assert.ok(!error.includes(secreto));
});
