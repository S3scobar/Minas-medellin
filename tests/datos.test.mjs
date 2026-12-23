import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { CARRERAS } from '../src/data/carreras.js';
import { FOTOS } from '../src/data/fotos.js';

const raiz = new URL('../', import.meta.url);
const existe = (ruta) => existsSync(new URL(`public${ruta}`, raiz));

test('cada carrera y cada foto tiene su imagen', () => {
  for (const c of CARRERAS) assert.ok(existe(`/img/logo-${c.id}.webp`), c.id);
  for (const f of FOTOS) assert.ok(existe(`/img/${f.archivo}.webp`), f.archivo);
});

test('las imágenes escritas en las páginas existen', () => {
  const paginas = readdirSync(new URL('src', raiz), { recursive: true }).map((f) => new URL(`src/${f.replaceAll('\\', '/')}`, raiz)).filter((f) => statSync(f).isFile() && /\.astro$/.test(f.pathname));
  for (const p of paginas) for (const [, ruta] of readFileSync(p, 'utf8').matchAll(/"(\/img\/[\w.-]+)"/g)) assert.ok(existe(ruta), `${p.pathname}: ${ruta}`);
});

test('los estilos generales van en una capa, para que no pisen los de cada página', () => {
  const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8').replace(/\/\*.*?\*\//gs, '').trim();
  assert.match(css, /^@layer base \{\n(?: .*\n|\n)*\}$/);
});
