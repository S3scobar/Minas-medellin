import { armados, renglones } from '../src/scripts/contador.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CARRERAS } from '../src/data/carreras.js';
import { paquete } from '../src/data/horarios/paquete.js';
import { comprimir, descomprimir } from '../src/data/horarios/formato.js';
import { libres, nombre, prerrequisitos, unir } from '../tools/importar-horarios.mjs';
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
  const buena = Object.values(por).find((m) => m.g.length && !m.sem);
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

const parcial = { extraido_en: '2026-12-28T10:00:00', plan: 'INGENIERÍA DE SISTEMAS E INFORMÁTICA 3534', asignaturas: [{ codigo: '1', nombre: 'UNO', creditos: 3, tipologia_letra: 'O', programada: true, prerrequisitos: '7 SIETE (M); 8 OCHO; 9 Nueve (M, 1 de)', grupos: [{ grupo: '1', profesores: [], cupos_disponibles: 5, horario: [{ dia: 'LUNES', inicio: '08:00', fin: '10:00', aula: '21-417' }] }] }] };

test('una extracción parcial marca su semestre y no quita ni toca las demás materias', () => {
  const vieja = { nombre: 'Dos', creditos: 2, pide: [], al: '2026-12-25', grupos: [] };
  const previo = { planes: { sistemas: { plan: '3534', materias: { 1: 'O', 2: 'T' } } }, materias: { 1: { ...vieja, nombre: 'Uno', grupos: [['1', [], 0, '', [[0, 6, 8, '21-417', 1]]]] }, 2: vieja } };
  const r = unir(previo, [parcial], { parcial: true, sem: '2027-1' });
  assert.deepEqual(r.planes, previo.planes);
  assert.deepEqual(r.materias['2'], vieja);
  assert.equal(r.materias['1'].sem, '2027-1');
  assert.deepEqual(r.materias['1'].pide, ['Siete', 'Ocho o Nueve']);
  assert.deepEqual(r.materias['1'].grupos[0][4], [[0, 8, 10, '21-417', 1]]); // el salón ya era de laboratorio
});

test('lo elegido antes de la oferta nueva de una materia se descarta, y lo elegido después se conserva', () => {
  const por = { a: { cod: 'a', g: [{ id: '1' }] }, b: { cod: 'b', sem: '2027-1', g: [{ id: '1' }] } }, puestas = [['a', '1'], ['b', '1']];
  assert.deepEqual(C.variantes(por, { variantes: [puestas], v: 0 }).lista, [[['a', '1']]]);
  assert.deepEqual(C.variantes(por, { variantes: [puestas], v: 0, nuevas: ['b'] }).lista, [puestas]);
});

test('solo se marca con el semestre viejo la materia que tiene grupos y no tiene la oferta nueva', () => {
  const oferta = { periodo: '2026-2', adelanto: '2027-1' }, g = [{ id: '1' }];
  assert.equal(C.atrasada({ g }, oferta), '2026-2');
  for (const [m, o] of [[{ g, sem: '2027-1' }, oferta], [{ g: [] }, oferta], [{ g }, { periodo: '2027-1' }]]) assert.equal(C.atrasada(m, o), null);
});

test('se sabe de qué semestre es lo elegido, y si está mezclado', () => {
  assert.deepEqual(C.semestres([{ sem: '2027-1' }, {}], '2026-2'), ['2026-2', '2027-1']);
  assert.deepEqual(C.semestres([{ sem: '2027-1' }], '2026-2'), ['2027-1']);
});

test('cada carrera conserva sus prerrequisitos aunque comparta la materia', () => {
  const previo = {
    planes: { sistemas: { plan: '3534', materias: { 1: 'O' } }, civil: { plan: '3530', materias: { 1: 'B' } } },
    materias: { 1: { nombre: 'Uno', creditos: 3, pide: ['Siete'], al: '2026-12-25', grupos: [['1', [], 0, '', []]] } },
  };
  const r = unir(previo, [{ ...parcial, plan: 'INGENIERÍA CIVIL 3530' }], { parcial: true, sem: '2027-1' });
  const pide = (carrera) => paquete(r.materias, r.planes[carrera]).materias[0][4];
  assert.deepEqual(pide('civil'), ['Siete', 'Ocho o Nueve']);
  assert.deepEqual(pide('sistemas'), ['Siete']);
});

test('un grupo que el SIA no le muestra a una carrera no se borra para las demás', () => {
  const g = (id) => ({ ...parcial.asignaturas[0].grupos[0], grupo: id }), con = (plan, hora, ...ids) => ({ ...parcial, plan, extraido_en: `2026-12-28T${hora}:00:00Z`, asignaturas: [{ ...parcial.asignaturas[0], grupos: ids.map(g) }] });
  const vacio = (plan) => ({ plan, materias: { 1: 'T' } }), opciones = { parcial: true, sem: '2027-1' };
  const ids = (r, carrera) => paquete(r.materias, r.planes[carrera]).materias[0][5].map((x) => x[0]);
  const previo = { planes: { sistemas: vacio('3534'), electrica: vacio('3535') }, materias: { 1: { nombre: 'Uno', creditos: 3, pide: [], al: '2026-12-25', grupos: [] } } };
  const uno = unir(previo, [con('X 3534', '10', '1', '2')], opciones);
  const dos = unir(uno, [con('X 3535', '11', '2')], opciones); // en otra tanda
  const juntas = unir(previo, [con('X 3534', '10', '1', '2'), con('X 3535', '11', '2')], opciones);
  for (const r of [dos, juntas]) { assert.deepEqual(ids(r, 'sistemas'), ['1', '2']); assert.deepEqual(ids(r, 'electrica'), ['2']); }
  const cerrado = unir(dos, [con('X 3534', '12', '2')], opciones); // a nadie se le muestra ya: se va
  assert.deepEqual(cerrado.materias['1'].grupos.map((x) => x[0]), ['2']);
});

test('el formato en que viajan las materias no pierde ni cambia nada', () => {
  const libre = lee('libre.json'), todas = Object.values(planes).map((p) => paquete(materias, p));
  todas.push(paquete(libre, { materias: Object.fromEntries(Object.keys(libre).map((c) => [c, 'L'])) }));
  for (const p of todas) assert.deepEqual(descomprimir(comprimir(p)), p);
  const rara = (nombre, h) => ({ fecha: '2026-12-28', materias: [['1', nombre, 3, 'L', [], [['1', [], null, '', h]]]] });
  assert.deepEqual(descomprimir(comprimir(rara('Una', [[5, 6.5, 22, '', 1]]))), rara('Una', [[5, 6.5, 22, '', 1]]));
  assert.throws(() => comprimir(rara('Una\tdos', [])));
  assert.throws(() => comprimir(rara('Una', [[0, 7.25, 9, '', 0]])));
});

test('las de libre elección dejan por fuera otras sedes y lo que no se dicta', () => {
  const g = (grupo, sede_externa) => ({ grupo, sede_externa, etiqueta: '01', profesores: [], cupos_disponibles: 9, horario: [] });
  const r = libres({ extraido_en: '2026-12-29T00:55:11Z', asignaturas: [['1', [g('GRUPO01', true), g('ORIN-01', true)]], ['2', [g('ORIN-01', true)]], ['3', []]].map(([codigo, grupos]) => ({ codigo, nombre: 'CÁTEDRA', creditos: 3, prerrequisitos: null, grupos })) }, '2027-1');
  assert.deepEqual(r, { 1: { nombre: 'Cátedra', creditos: 3, pide: [], al: '2026-12-28', sem: '2027-1', grupos: [['01', [], 9, '', []]] } });
});

test('las de libre elección se bajan solo si hacen falta', () => {
  const p = { materias: [['a']] };
  assert.equal(C.faltaLibre(p, undefined), false);
  assert.equal(C.faltaLibre(p, { variantes: [[['a', '1']], []], comp: 'todo' }), false);
  assert.equal(C.faltaLibre(p, { variantes: [[], [['otra', '1']]] }), true);
  assert.equal(C.faltaLibre(p, { comp: 'libre' }), true);
});

test('las materias se piden una vez y se vuelven a pedir solo si cambian', async () => {
  const caja = new Map(), pedidas = [], cuerpo = comprimir({ fecha: '2026-12-28', materias: [['1', 'Una', 3, 'L', [], []]] });
  let red = 'v1';
  globalThis.localStorage = { getItem: (k) => caja.get(k) ?? null, setItem: (k, v) => caja.set(k, v) };
  globalThis.fetch = async (u) => { pedidas.push(u); if (!red) throw new Error('sin internet'); return { ok: true, text: async () => `${red}\n${cuerpo}` }; };
  const { materias: pide } = await import('../src/scripts/horario/almacen.js');
  await pide('libre', 'v1'); await pide('libre', 'v1');
  assert.equal(pedidas.length, 1);
  red = 'v2'; await pide('libre', 'v2'); await pide('libre', 'v2');
  assert.equal(pedidas.length, 2);
  red = null;
  assert.equal((await pide('libre', 'v3')).materias[0][1], 'Una'); // sin internet sirve la copia vieja
  await assert.rejects(pide('civil', 'v1'));
});

test('una carrera conserva sus prerrequisitos si la materia no viene en su archivo', () => {
  const de = (plan, hora, codigo, pide) => ({ extraido_en: `2026-12-28T${hora}:00:00Z`, plan, asignaturas: [{ codigo, nombre: 'UNA', creditos: 3, tipologia_letra: 'T', programada: true, prerrequisitos: pide, grupos: [] }] });
  const previo = { planes: { sistemas: { plan: '3534', materias: { 1: 'T', 2: 'T' } }, electrica: { plan: '3535', materias: { 1: 'T' } } }, materias: Object.fromEntries(['1', '2'].map((c) => [c, { nombre: 'Una', creditos: 3, pide: ['Lo de antes'], al: '2026-12-25', grupos: [['1', [], 3, '', []]] }])) };
  const r = unir(previo, [de('3534', '10', '2', null), de('3535', '11', '1', '9 Otra cosa (M)')], { parcial: true, sem: '2027-1' });
  const pide = (c) => paquete(r.materias, r.planes[c]).materias.find((m) => m[0] === '1')[4];
  assert.deepEqual(pide('sistemas'), ['Lo de antes']); assert.deepEqual(pide('electrica'), ['Otra cosa']);
});

test('un horario cuenta como armado desde tres materias, en cualquiera de sus variantes', () => {
  const m = (n) => Array.from({ length: n }, (_, i) => ['300' + i, '1']);
  assert.deepEqual(armados({ por: { sistemas: { variantes: [m(1), m(3)] }, civil: { variantes: [m(2)] }, control: {} } }), ['sistemas']);
  assert.deepEqual(armados(null), []);
  assert.deepEqual(renglones({ conectados: 1, armados: 0 }), [['1', 'conectado']]);
  assert.deepEqual(renglones({ conectados: 12345, armados: 1 }), [['12.345', 'conectados'], ['1', 'horario', 'armado']]);
});
