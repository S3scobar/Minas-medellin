// La web no usa flechas: ni como texto ni como ícono. Se escribe con palabras («de Robledo a El Volador», «Siguiente»).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const FLECHA = /[\u2190-\u21FF\u25B2-\u25C5\u2794-\u27BE\u27F0-\u27FF\u2900-\u297F\u2B00-\u2B11\u2039\u203A]|&[rlud]arr;|arrow-(left|right|up|down)|external-link/;
test('la web no tiene flechas', () => {
  const malas = ['src', 'public'].flatMap((d) => readdirSync(d, { recursive: true }).map((f) => `${d}/${f}`))
    .filter((f) => /\.(astro|m?js|json|css|html|svg|webmanifest)$/.test(f))
    .flatMap((f) => (FLECHA.test(f) ? [f] : readFileSync(f, 'utf8').split('\n').flatMap((l, i) => (FLECHA.test(l) ? [`${f}:${i + 1}`] : []))));
  assert.deepEqual(malas, []);
});
