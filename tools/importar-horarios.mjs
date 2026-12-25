// Convierte las extracciones del SIA (un archivo por carrera) en el catálogo que usa «Cuadra tu horario».
//
//   node tools/importar-horarios.mjs <carpeta con los archivos asignaturas_<carrera>_<plan>.txt o .json> <semestre, como 2027-1>
//
// Cada materia queda UNA sola vez en materias.json, con sus grupos y cupos; planes.json dice cuáles son de cada carrera.
// Dentro del mismo semestre se puede correr con una sola carrera: actualiza sus materias (y las de todas las que las comparten).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const CARRERA_DE_PLAN = { 3528: 'administrativa', 3529: 'ambiental', 3530: 'civil', 3531: 'control', 3532: 'minas', 3533: 'petroleos', 3534: 'sistemas', 3535: 'electrica', 3536: 'geologica', 3537: 'industrial', 3538: 'mecanica', 3539: 'quimica' };
const DIAS = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
// El SIA escribe muchos nombres en mayúsculas y sin algunas tildes
const TILDES = { algebra: 'álgebra', biologia: 'biología', construccion: 'construcción', dinamica: 'dinámica', basico: 'básico', evaluacion: 'evaluación', fisica: 'física', hormigon: 'hormigón', introduccion: 'introducción', mecanica: 'mecánica', cuantica: 'cuántica', perforacion: 'perforación', petrologia: 'petrología', presion: 'presión', petroleo: 'petróleo', vias: 'vías', hidraulica: 'hidráulica', teleinformaticas: 'teleinformáticas', depositos: 'depósitos', topografia: 'topografía', gestion: 'gestión', metalurgica: 'metalúrgica', topicos: 'tópicos' };
const inicial = (t) => t.charAt(0).toUpperCase() + t.slice(1);

export function nombre(crudo) {
  let t = crudo.trim().replace(/\s+/g, ' ').replace(/\.$/, '');
  const gritado = t === t.toUpperCase();
  if (gritado) t = t.toLowerCase();
  t = t.replace(/\p{L}+/gu, (p) => {
    const con = TILDES[p.toLowerCase()];
    return con ? (p[0] === p[0].toLowerCase() ? con : inicial(con)) : p;
  });
  if (gritado) t = t.replace(/(?<![\p{L}])(i{1,3}|iv|vi?)(?![\p{L}])/gu, (r) => r.toUpperCase()).replace(/cad\/cam/g, 'CAD/CAM');
  return inicial(t);
}

export const persona = (crudo) => crudo.trim().replace(/\s+/g, ' ').split(' ').map((p, i) => {
  const b = p.toLowerCase();
  if (i && ['de', 'del', 'la', 'las', 'los', 'y'].includes(b)) return b;
  return p === p.toUpperCase() || p === b ? inicial(b) : p;
}).join(' ');

const hora = (t) => { const [h, m] = t.split(':').map(Number); return h + m / 60; };

export function grupo(g) {
  const horario = g.horario.map((h) => {
    const lab = /\sLAB$/i.test(h.aula ?? '');
    return [DIAS.indexOf(h.dia), hora(h.inicio), hora(h.fin), (h.aula ?? '').replace(/\sLAB$/i, ''), lab ? 1 : 0];
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const eti = g.solo_repitentes ? 'Solo repitentes' : g.etiqueta ? nombre(g.etiqueta) : '';
  return [g.grupo, g.profesores.map(persona), g.cupos_disponibles, eti, horario];
}

/** «A; B (M, todas) | C; D (M, 1 de)» → ['A', 'B', 'C o D']. La marca (M o Y) es del SIA y no se muestra. */
export function prerrequisitos(texto, nombres) {
  if (!texto || texto === 'ninguno') return [];
  return [...new Set(texto.split(' | ').flatMap((bloque) => {
    const marca = /\s*\([MY](?:, (todas|\d+ de))?\)\s*$/;
    let modo = bloque.match(marca)?.[1] ?? 'todas';
    let resto = bloque.replace(marca, '');
    const una = resto.match(/^una de (.+)$/);
    if (una) { modo = '1 de'; resto = una[1].replaceAll(' o ', '; '); }
    const items = resto.split('; ').map((x) => {
      const [, cod, n] = x.match(/^(\d\S*)(?:\s+(.+))?$/) ?? [null, null, x];
      return nombres[cod] ?? (n ? nombre(n) : cod);
    });
    const unicos = [...new Set(items)];
    if (modo === 'todas') return unicos;
    return [modo === '1 de' ? unicos.join(' o ') : `${modo}: ${unicos.join(', ')}`];
  }))];
}

/** Une las extracciones nuevas con lo que ya había. No toca lo que no viene en ellas. */
export function unir(previo, extracciones) {
  const materias = { ...previo.materias }, planes = { ...previo.planes };
  const crudas = new Map();
  // De la más vieja a la más nueva: si una materia viene en varias, quedan los cupos más recientes
  for (const e of [...extracciones].sort((a, b) => Date.parse(a.extraido_en) - Date.parse(b.extraido_en))) {
    const carrera = CARRERA_DE_PLAN[e.plan];
    if (!carrera) throw new Error(`Plan desconocido: ${e.plan}`);
    const suyas = {};
    for (const a of e.asignaturas) {
      suyas[a.codigo] = a.tipologia_letra;
      crudas.set(a.codigo, { a, fecha: e.extraido_en.slice(0, 10) });
    }
    planes[carrera] = { ...planes[carrera], plan: e.plan, materias: Object.fromEntries(Object.entries(suyas).sort()) };
  }
  const nombres = {};
  for (const [cod, m] of Object.entries(materias)) nombres[cod] = m.nombre;
  for (const [cod, { a }] of crudas) nombres[cod] = nombre(a.nombre);
  // Hay prerrequisitos que citan solo el código: su nombre sale de donde otra materia sí lo escribe
  for (const { a } of crudas.values()) for (const [, cod, n] of (a.prerrequisitos ?? '').matchAll(/(\d[\w-]{5,}) (?!o )([^;|(]+)/g)) nombres[cod] ??= nombre(n);
  for (const [cod, { a, fecha }] of crudas) {
    materias[cod] = {
      nombre: nombres[cod], creditos: a.creditos, pide: prerrequisitos(a.prerrequisitos, nombres), al: fecha,
      grupos: a.programada ? a.grupos.filter((g) => !g.sede_externa).map(grupo) : [],
    };
  }
  const usadas = new Set(Object.values(planes).flatMap((p) => Object.keys(p.materias)));
  return { planes, materias: Object.fromEntries(Object.entries(materias).filter(([c]) => usadas.has(c)).sort()) };
}

// Una materia por línea: al actualizar cupos, el diff muestra justo lo que cambió
const porLinea = (objeto) => `{\n${Object.entries(objeto).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`;

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [carpeta, periodo] = process.argv.slice(2);
  if (!carpeta || !/^\d{4}-[12]$/.test(periodo ?? '')) { console.error('Uso: node tools/importar-horarios.mjs <carpeta> <semestre, como 2027-1>'); process.exit(1); }
  const destino = new URL('../src/data/horarios/', import.meta.url);
  const leer = (f) => (existsSync(new URL(f, destino)) ? JSON.parse(readFileSync(new URL(f, destino), 'utf8')) : {});
  const extracciones = readdirSync(carpeta).filter((f) => /asignaturas.*\.(txt|json)$/i.test(f)).map((f) => JSON.parse(readFileSync(join(carpeta, f), 'utf8')));
  if (!extracciones.length) { console.error('No hay archivos asignaturas_* en esa carpeta.'); process.exit(1); }
  const previo = { materias: leer('materias.json'), planes: leer('planes.json') };
  // Cambiar de semestre con pocas carreras dejaría grupos viejos bajo el nombre nuevo
  const faltan = Object.keys(previo.planes ?? {}).filter((c) => !extracciones.some((e) => CARRERA_DE_PLAN[e.plan] === c));
  if (periodo !== leer('oferta.json').periodo && faltan.length) { console.error(`Para cambiar de semestre van todas las carreras. Faltan: ${faltan.join(', ')}`); process.exit(1); }
  const salida = unir(previo, extracciones);
  mkdirSync(destino, { recursive: true });
  writeFileSync(new URL('materias.json', destino), porLinea(salida.materias));
  writeFileSync(new URL('planes.json', destino), porLinea(salida.planes));
  writeFileSync(new URL('oferta.json', destino), JSON.stringify({ periodo }) + '\n');
  console.log(`${extracciones.length} carreras leídas · ${Object.keys(salida.materias).length} materias en el catálogo`);
}
