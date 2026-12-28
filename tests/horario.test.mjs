import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARRERAS } from '../src/data/carreras.js';
import { paquete } from '../src/data/horarios/paquete.js';
import { nombre, prerrequisitos, unir } from '../tools/importar-horarios.mjs';
import * as C from '../src/scripts/horario/calculo.js';
import { marco } from '../src/scripts/horario/descargar.js';

const lee = (f) => JSON.parse(readFileSync(new URL(`../src/data/horarios/${f}`, import.meta.url), 'utf8'));
const materias = lee('materias.json'), planes = lee('planes.json');

test('las doce carreras tienen plan y cada materia sale del catálogo único', () => {
  assert.deepEqual(Object.keys(planes).sort(), CARRERAS.map((c) => c.id).sort());
  for (const [id, plan] of Object.entries(planes)) for (const cod of Object.keys(plan.materias)) assert.ok(materias[cod], `${id}: ${cod}`);
});

test('una materia compartida es la misma en dos carreras', () => {
  const calculo = (id) => paquete(materias, planes[id]).materias.find((m) => m[1] === 'Cálculo integral');
  assert.deepEqual(calculo('sistemas')[5], calculo('civil')[5]);
  assert.ok(calculo('sistemas')[5].length > 0);
});

test('el importador limpia nombres y prerrequisitos', () => {
  assert.equal(nombre('CÁLCULO INTEGRAL'), 'Cálculo integral');
  assert.equal(nombre('BIOLOGIA GENERAL II'), 'Biología general II');
  assert.deepEqual(prerrequisitos('ninguno', {}), []);
});

test('de dos extracciones de la misma materia gana la más reciente', () => {
  const de = (fecha, cupos) => ({ extraido_en: fecha, plan: '3534', asignaturas: [{ codigo: '1', nombre: 'PRUEBA', creditos: 3, tipologia_letra: 'O', programada: true, grupos: [{ grupo: 1, profesores: [], cupos_disponibles: cupos, horario: [] }] }] });
  const r = unir({ materias: {}, planes: {} }, [de('2026-12-25T10:00:00', 3), de('2026-12-20T10:00:00', 9)]);
  assert.equal(r.materias['1'].grupos[0][2], 3);
});

test('dos clases topan solo si comparten día y hora', () => {
  assert.equal(C.topan([[0, 8, 10]], [[0, 9, 11]]), true);
  assert.equal(C.topan([[0, 8, 10]], [[0, 10, 12]]), false);
  assert.equal(C.topan([[0, 8, 10]], [[1, 8, 10]]), false);
});

test('las páginas no se salen de la lista', () => {
  const lista = Array.from({ length: 25 }, (_, i) => i);
  assert.deepEqual(C.pagina(lista, 9, 12), { k: 2, total: 3, parte: [24] });
  assert.equal(C.pagina([], 0, 12).total, 1);
});

test('hay hasta tres variantes y lo guardado sin variantes queda como la A', () => {
  const por = { x: { g: [{ id: '1' }, { id: '2' }] } }, a = [['x', '1']], b = [['x', '2']];
  assert.deepEqual(C.variantes(por, { puestas: a }), { lista: [a], v: 0 });
  assert.deepEqual(C.variantes(por, { variantes: [a, b, [['no', '1']], a], v: 1 }), { lista: [a, b, []], v: 1 });
  assert.equal(C.variantes(por, { variantes: [a], v: 7 }).v, 0);
  assert.deepEqual(C.variantes(por), { lista: [[]], v: 0 });
});

test('lo guardado que ya no existe se descarta al volver', () => {
  const por = Object.fromEntries(C.abrir(paquete(materias, planes.sistemas)).map((m) => [m.cod, m]));
  const buena = Object.values(por).find((m) => m.g.length);
  const puesta = [buena.cod, buena.g[0].id];
  assert.deepEqual(C.vigentes(por, [puesta, ['0000000', 1], puesta, null]), [puesta]);
});

test('el aviso nombra el semestre que sigue', () => {
  assert.equal(C.siguiente('2026-2'), '2027-1');
  assert.equal(C.siguiente('2027-1'), '2027-2');
});

test('la descarga muestra fin de semana y horas tarde solo si hay clase', () => {
  assert.deepEqual(marco([{ h: [[0, 8, 10]] }]), { dias: [0, 1, 2, 3, 4], desde: 8, hasta: 18 });
  assert.deepEqual(marco([{ h: [[6, 22, 23]] }, { h: [[5, 6.5, 9]] }]), { dias: [0, 1, 2, 3, 4, 5, 6], desde: 6, hasta: 23 });
});

test('la pantalla de elegir carrera se puede escribir en el build, sin depender del navegador', async () => {
  const { html } = await import('htm/preact'), { renderToString } = await import('preact-render-to-string');
  const codigo = readFileSync(new URL('../src/scripts/horario/selector.js', import.meta.url), 'utf8');
  assert.doesNotMatch(codigo, /\b(window|document|localStorage|location)\b/); // en el build no hay navegador
  assert.equal(renderToString(html`<h1>Cuadra tu horario</h1>`), '<h1>Cuadra tu horario</h1>');
  assert.match(readFileSync(new URL('../src/pages/horario.astro', import.meta.url), 'utf8'), /set:html=\{renderToString\(/);
});
