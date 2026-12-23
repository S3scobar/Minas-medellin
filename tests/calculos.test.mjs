import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aMinutos as min, calcularMetro, calcularViaje, equipoDe, estadoFecha, notaQueFalta, proyectarPapa } from '../src/scripts/calculos.js';

const datos = JSON.parse(readFileSync(new URL('../src/data/intercampus.json', import.meta.url), 'utf8'));
const horas = (id) => datos.rutas.find((r) => r.id === id).franjas.flatMap((f) => f.horarios).map(min);
const salidas = { 'rob-vol': horas('robledo-volador'), 'vol-rob': horas('volador-robledo'), 'rio-vol': horas('rio-volador') };
const martes = (h) => ({ m: min(h), dia: 2, fecha: '2026-10-06' });
const viaje = (o) => calcularViaje({ de: 'rob', a: 'vol', hora: null, reloj: martes('10:00'), fin: datos.finPeriodo, salidas, ...o });

test('los horarios vienen en orden (de eso depende la próxima salida)', () => {
  for (const lista of Object.values(salidas)) assert.deepEqual(lista, [...lista].sort((a, b) => a - b));
});

test('en semestre usa el reloj', () => {
  const v = viaje();
  assert.deepEqual([v.sale, v.falta], [min('10:05'), 'sale en 5 min']);
  assert.equal(v.detalle, 'Llegas a El Volador cerca de las 10:20. Después salen 10:35, 11:05 y 11:10.');
});

test('de Río a Robledo cambia en El Volador', () => {
  assert.match(viaje({ de: 'rio', a: 'rob', reloj: martes('09:15') }).detalle, /tomas la de las 09:30 y subes a Robledo cerca de las 09:45/);
  assert.match(viaje({ de: 'rio', a: 'rob', hora: min('19:45') }).detalle, /ya no hay ruta a Robledo/);
});

test('noche, fin de semana y semestre terminado', () => {
  assert.equal(viaje({ reloj: martes('21:00') }).rotulo, 'Primera de mañana');
  assert.equal(viaje({ reloj: { m: 600, dia: 0, fecha: '2026-10-11' } }).falta, 'hoy no hay rutas');
  const v = viaje({ reloj: { m: min('13:52'), dia: 3, fecha: '2026-12-23' } });
  assert.deepEqual([v.terminado, v.rotulo, v.falta], [true, 'En día de clase sale a las', '3 min de espera']);
});

test('metro: ordena las salidas y dice desde dónde sale', () => {
  const viajes = [{ m: min('19:30'), desde: 'vol', texto: 'Sale de El Volador.' }, { m: min('05:30'), desde: 'metro', texto: 'A.' }];
  const v = calcularMetro({ viajes, hora: null, reloj: martes('10:00'), fin: datos.finPeriodo });
  assert.deepEqual([v.sale, v.desdeDonde, v.detalle], [min('19:30'), 'vol', 'Sale de El Volador. Es la última del día.']);
});

test('¿Coroné?: nota que falta', () => {
  assert.equal(notaQueFalta({ peso: 60, acumulado: 1.68 }), 3.2);
  assert.equal(notaQueFalta({ peso: 50, acumulado: 1.5, minima: 3.5 }), 3.9);
  assert.ok(notaQueFalta({ peso: 90, acumulado: 0.9 }) > 5);
  assert.ok(notaQueFalta({ peso: 80, acumulado: 2.95 }) <= 0);
});

test('PAPA: pesa los créditos anteriores y los del semestre', () => {
  const r = proyectarPapa({ papaActual: 4, creditosAcumulados: 40, materias: [{ nota: 5, creditos: 4 }, { nota: 2, creditos: 6 }] });
  assert.deepEqual(r, { nuevo: 3.84, pappi: 3.2, credsSem: 10, credsTot: 50, diff: -0.16 });
  assert.equal(proyectarPapa({ papaActual: NaN, creditosAcumulados: 0, materias: [] }).nuevo, 0);
});

test('instalar: reconoce el equipo', () => {
  const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)', android = 'Mozilla/5.0 (Linux; Android 16; SM-A556E) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15';
  const casos = [
    [{ ua: `${ios} Version/26.0 Mobile/15E148 Safari/604.1` }, 'iphone'], [{ ua: `${ios} CriOS/143.0 Mobile/15E148 Safari/604.1` }, 'ios-otro'],
    [{ ua: `${ios} Mobile/15E148 Instagram 400.0` }, 'en-app'], [{ ua: `${android} Instagram 400.0` }, 'en-app'], [{ ua: android }, 'android'],
    [{ ua: mac, plataforma: 'MacIntel', toques: 5 }, 'ipad'], [{ ua: mac, plataforma: 'MacIntel', toques: 0 }, 'pc'],
  ];
  for (const [equipo, esperado] of casos) assert.equal(equipoDe(equipo), esperado, equipo.ua);
});

test('estado de las fechas', () => {
  const v = { inicio: '2026-08-27', fin: '2026-09-10' };
  assert.equal(estadoFecha(v, '2026-08-26').texto, 'Abre en 1 día');
  assert.equal(estadoFecha(v, '2026-08-27').estado, 'abierto');
  assert.equal(estadoFecha(v, '2026-09-10').texto, 'Abierto: cierra hoy');
  assert.equal(estadoFecha(v, '2026-09-12').texto, 'Terminó hace 2 días');
  assert.equal(estadoFecha({ inicio: null, fin: '2026-10-01' }, '2026-09-29').texto, 'Faltan 2 días');
});
