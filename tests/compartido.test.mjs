// La vista de Rutas que las webs de las carreras muestran dentro de las suyas
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const { headers } = JSON.parse(leer('vercel.json'));
// Las reglas de vercel.json que aplican a una ruta, con sus cabeceras
const cabeceras = (ruta) => Object.fromEntries(headers
  .filter((r) => new RegExp(`^${r.source}$`).test(ruta))
  .flatMap((r) => r.headers.map((h) => [h.key, h.value])));

test('solo las webs hermanas pueden mostrar las rutas dentro de las suyas', () => {
  const c = cabeceras('/compartido/rutas');
  assert.equal(c['X-Frame-Options'], undefined);
  assert.match(c['Content-Security-Policy'], /frame-ancestors 'self' https:\/\/sistemasunal\.vercel\.app/);
  assert.doesNotMatch(c['Content-Security-Policy'], /\*/);
});

test('las doce carreras de la portada pueden mostrarlas', async () => {
  const { CARRERAS } = await import('../src/data/carreras.js');
  const permitidas = cabeceras('/compartido/rutas')['Content-Security-Policy'].match(/frame-ancestors ([^;]+)/)[1].split(' ');
  assert.deepEqual(CARRERAS.map((c) => new URL(c.url).origin).filter((o) => !permitidas.includes(o)), []);
});

test('el resto del sitio sigue sin poderse enmarcar', () => {
  for (const ruta of ['/', '/rutas', '/herramientas', '/datos/intercampus.json']) {
    assert.equal(cabeceras(ruta)['X-Frame-Options'], 'DENY', ruta);
    assert.match(cabeceras(ruta)['Content-Security-Policy'], /frame-ancestors 'none'/, ruta);
  }
});

test('los horarios se pueden leer desde las otras webs', () => {
  assert.equal(cabeceras('/datos/intercampus.json')['Access-Control-Allow-Origin'], '*');
});

test('la página de Rutas y la vista compartida salen del mismo componente', () => {
  for (const f of ['src/pages/rutas.astro', 'src/pages/compartido/rutas.astro']) assert.match(leer(f), /<Rutas\s*\/>/, f);
});

test('la copia para las carreras acepta los colores después del # y solo registra el service worker en Minas', () => {
  const vista = leer('src/pages/compartido/rutas.astro');
  assert.match(vista, /location\.search \|\| location\.hash\.slice\(1\)/);
  assert.match(vista, /startsWith\('\/compartido\/'\)\) navigator\.serviceWorker/);
});
