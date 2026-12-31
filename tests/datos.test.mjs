import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { CARRERAS } from '../src/data/carreras.js';
import { FOTOS } from '../src/data/fotos.js';
import { foto, foto2, logo, pantalla } from '../src/data/tiras.js';

const raiz = new URL('../', import.meta.url);
const existe = (ruta) => existsSync(new URL(`public${ruta}`, raiz));

test('cada carrera y cada foto tiene su imagen', () => {
  for (const c of CARRERAS) assert.ok(existe(`/img/logo-${c.id}.webp`), c.id);
  for (const f of FOTOS) assert.ok(existe(`/img/${f.archivo}.webp`), f.archivo);
});

// Si falla: node tools/imagenes.mjs
test('cada logo y cada foto está en su tira', () => {
  for (const c of CARRERAS) assert.match(logo(c.id).style, /object-position:[\d.]+%/, c.id);
  FOTOS.forEach((f, i) => assert.match((i < 8 ? foto : foto2)(f.archivo).style, /object-position:[\d.]+%/, f.archivo));
  for (const { src } of [logo('civil'), pantalla('rutas'), foto(FOTOS[0].archivo), foto2(FOTOS[8].archivo)]) {
    const [ruta, v] = src.split('?v=');
    assert.equal(createHash('sha256').update(readFileSync(new URL(`public${ruta}`, raiz))).digest('hex').slice(0, 8), v, ruta);
  }
});

test('las imágenes escritas en las páginas existen', () => {
  const paginas = readdirSync(new URL('src', raiz), { recursive: true }).map((f) => new URL(`src/${f.replaceAll('\\', '/')}`, raiz)).filter((f) => statSync(f).isFile() && /\.astro$/.test(f.pathname));
  for (const p of paginas) for (const [, ruta] of readFileSync(p, 'utf8').matchAll(/"(\/img\/[\w./-]+)"/g)) assert.ok(existe(ruta), `${p.pathname}: ${ruta}`);
});

test('la app tiene sus íconos y sus accesos llevan a páginas que existen', () => {
  const app = JSON.parse(readFileSync(new URL('public/manifest.webmanifest', raiz), 'utf8'));
  for (const i of [...app.icons, ...app.shortcuts.flatMap((s) => s.icons)]) assert.ok(existe(i.src), i.src);
  for (const s of app.shortcuts) assert.ok(existsSync(new URL(`src/pages${s.url}.astro`, raiz)), s.url);
});

test('«Cuadra tu horario» se instala como app aparte, sin quitarle nada a la de Minas', () => {
  const [minas, horario] = ['manifest', 'horario'].map((n) => JSON.parse(readFileSync(new URL(`public/${n}.webmanifest`, raiz), 'utf8')));
  assert.notEqual(horario.id, minas.id);
  assert.equal(horario.start_url, '/horario');
  assert.ok(horario.start_url.startsWith(horario.scope));
  for (const i of horario.icons) assert.ok(existe(i.src), i.src);
});

test('Google encuentra un ícono en un formato que acepta', () => {
  const png = readFileSync(new URL('public/favicon.png', raiz));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [192, 192]);
  assert.ok(existe('/favicon.ico'));
  assert.match(readFileSync(new URL('src/layouts/Base.astro', raiz), 'utf8'), /rel="icon" href="\/favicon\.png"/);
});

test('los estilos generales van en una capa, para que no pisen los de cada página', () => {
  const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8').replace(/\/\*.*?\*\//gs, '').trim();
  assert.match(css, /^@layer base \{\n(?: .*\n|\n)*\}$/);
});
