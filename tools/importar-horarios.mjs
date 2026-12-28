// Convierte las extracciones del SIA (un archivo por carrera) en el catálogo que usa «Cuadra tu horario».
//
// Si uno trae solo las de libre elección, se guardan aparte (libre.json) y salen en todas las carreras.
//
//   node tools/importar-horarios.mjs <carpeta con los archivos asignaturas_<carrera>_<plan>.txt o .json> <semestre, como 2027-1> [--parcial]
//
// Cada materia queda UNA sola vez en materias.json, con sus grupos y cupos; planes.json dice cuáles son de cada carrera;
// en «pide», los prerrequisitos que esa carrera tiene distintos a los de materias.json, y en «sin», los grupos que el SIA no
// le muestra a esa carrera aunque a otra sí.
// Dentro del mismo semestre se puede correr con una sola carrera: actualiza sus materias (y las de todas las que las comparten).
// Con --parcial el archivo no trae el plan completo, sino lo que un estudiante puede inscribir: no se quita ninguna materia,
// y si es de otro semestre, las que vienen quedan marcadas con el suyo («sem») mientras llega la oferta completa.
// Conviene pasar juntos todos los archivos del semestre: así se sabe qué grupos ve cada carrera.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const CARRERA_DE_PLAN = { 3528: 'administrativa', 3529: 'ambiental', 3530: 'civil', 3531: 'control', 3532: 'minas', 3533: 'petroleos', 3534: 'sistemas', 3535: 'electrica', 3536: 'geologica', 3537: 'industrial', 3538: 'mecanica', 3539: 'quimica' };
const DIAS = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
// El SIA escribe muchos nombres en mayúsculas y sin algunas tildes
const TILDES = { algebra: 'álgebra', analitica: 'analítica', admnistración: 'administración', antioquia: 'Antioquia', américa: 'América', américas: 'Américas', catedra: 'cátedra', catedrapedro: 'cátedra Pedro', maquiavelo: 'Maquiavelo', museografia: 'museografía', nicolas: 'Nicolás', practicas: 'prácticas', representacion: 'representación', termodinamica: 'termodinámica', xilologia: 'xilología', xxi: 'XXI', biologia: 'biología', construccion: 'construcción', dinamica: 'dinámica', basico: 'básico', evaluacion: 'evaluación', fisica: 'física', hormigon: 'hormigón', introduccion: 'introducción', mecanica: 'mecánica', cuantica: 'cuántica', perforacion: 'perforación', petrologia: 'petrología', presion: 'presión', petroleo: 'petróleo', vias: 'vías', hidraulica: 'hidráulica', teleinformaticas: 'teleinformáticas', depositos: 'depósitos', topografia: 'topografía', gestion: 'gestión', hibrida: 'híbrida', geomatica: 'geomática', metalurgica: 'metalúrgica', topicos: 'tópicos' };
const inicial = (t) => t.charAt(0).toUpperCase() + t.slice(1);

export function nombre(crudo) {
  let t = crudo.trim().replace(/\s+/g, ' ').replace(/\.$/, '');
  const gritado = t === t.toUpperCase();
  if (gritado) t = t.toLowerCase();
  else t = t.replace(/^[^:\p{Ll}]{7,}(?=:)/u, (p) => p.toLowerCase()); // «CÁTEDRA DEL MAR: su historia»
  t = t.replace(/estados unidos/i, 'Estados Unidos');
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

// «3534» o «INGENIERÍA DE SISTEMAS E INFORMÁTICA 3534»
const numeroDePlan = (e) => String(e.plan).match(/\d{4}$/)?.[0];

const hora = (t) => { const [h, m] = t.split(':').map(Number); return h + m / 60; };

// El SIA marca como de otra sede algunos grupos de Medellín que se llaman «GRUPO01»
const deAqui = (g) => !g.sede_externa || /^GRUPO/i.test(g.grupo);
const dia = (iso) => new Date(Date.parse(iso) - 5 * 60 * 60 * 1000).toISOString().slice(0, 10); // en hora de Colombia

export function grupo(g, laboratorios = new Set()) {
  const horario = g.horario.map((h) => {
    const lab = /\sLAB$/i.test(h.aula ?? '') || laboratorios.has(h.aula);
    return [DIAS.indexOf(h.dia), hora(h.inicio), hora(h.fin), (h.aula ?? '').replace(/\sLAB$/i, ''), lab ? 1 : 0];
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const eti = g.solo_repitentes ? 'Solo repitentes' : g.etiqueta && !/^(grupo)?\s*\d+$/i.test(g.etiqueta) ? nombre(g.etiqueta) : '';
  return [String(g.grupo).replace(/^GRUPO/i, ''), g.profesores.map(persona), g.cupos_disponibles, eti, horario];
}

/** «A; B (M, todas) | C; D (M, 1 de)» → ['A', 'B', 'C o D']. Entre bloques puede venir «|» o «;». La marca (M o Y) es del SIA y no se muestra. */
export function prerrequisitos(texto, nombres) {
  if (!texto || texto === 'ninguno') return [];
  return [...new Set(texto.split(/ \| |(?<=\([MY](?:, (?:todas|\d+ de))?\)); /).flatMap((bloque) => {
    const marca = /\s*\([MY](?:, (todas|\d+ de))?\)\s*$/;
    let modo = bloque.match(marca)?.[1] ?? 'todas';
    let resto = bloque.replace(marca, '');
    const una = resto.match(/^una de (.+)$/);
    if (una) { modo = '1 de'; resto = una[1].replaceAll(' o ', '; '); }
    const items = resto.split('; ').map((x) => {
      const [, cod, n] = x.match(/^(\d\S*)(?:\s+(.+))?$/) ?? [null, null, x];
      return nombres[cod] ?? (n ? nombre(n) : cod);
    });
    // Dos códigos pueden ser la misma materia escrita con otras mayúsculas
    const unicos = [...new Map(items.map((x) => [x.toLowerCase(), x])).values()];
    if (modo === 'todas') return unicos;
    return [modo === '1 de' ? unicos.join(' o ') : `${modo}: ${unicos.join(', ')}`];
  }))];
}

/** Une las extracciones nuevas con lo que ya había. No toca lo que no viene en ellas. sem: semestre de una extracción parcial. */
export function unir(previo, extracciones, { parcial = false, sem } = {}) {
  const materias = { ...previo.materias }, planes = { ...previo.planes };
  const crudas = new Map(), vistos = {}; // vistos[código][carrera] = sus grupos, según su propio archivo
  // De la más vieja a la más nueva: si una materia viene en varias, quedan los cupos más recientes
  extracciones = [...extracciones].sort((a, b) => Date.parse(a.extraido_en) - Date.parse(b.extraido_en));
  for (const e of extracciones) {
    const plan = numeroDePlan(e), carrera = CARRERA_DE_PLAN[plan];
    if (!carrera) throw new Error(`Plan desconocido: ${e.plan}`);
    const suyas = parcial ? { ...planes[carrera]?.materias } : {};
    for (const a of e.asignaturas) {
      suyas[a.codigo] = a.tipologia_letra;
      (vistos[a.codigo] ??= {})[carrera] = a.programada ? a.grupos.filter(deAqui) : [];
      crudas.set(a.codigo, { a, fecha: dia(e.extraido_en) });
    }
    planes[carrera] = { ...(parcial && planes[carrera]), plan, materias: Object.fromEntries(Object.entries(suyas).sort()) };
  }
  const nombres = {};
  for (const [cod, m] of Object.entries(materias)) nombres[cod] = m.nombre;
  for (const [cod, { a }] of crudas) nombres[cod] = nombre(a.nombre);
  // Hay prerrequisitos que citan solo el código: su nombre sale de donde otra materia sí lo escribe
  for (const { a } of crudas.values()) for (const [, cod, n] of (a.prerrequisitos ?? '').matchAll(/(\d[\w-]{5,}) (?!o )([^;|(]+)/g)) nombres[cod] ??= nombre(n);
  for (const [cod, { a, fecha }] of crudas) {
    // Hay extracciones que no dicen cuál clase es de laboratorio: se sabe por el salón que ya estaba marcado en esa materia
    // Los prerrequisitos son de cada carrera: si alguna la tiene y no la trae en su archivo, se queda con los que ya tenía
    const deOtras = Object.entries(planes).some(([c, p]) => p.materias[cod] && !vistos[cod][c]);
    const previa = parcial && deOtras && previo.materias?.[cod]?.grupos.length ? previo.materias[cod].pide : null;
    const laboratorios = new Set((previo.materias?.[cod]?.grupos ?? []).flatMap((g) => g[4]).filter((h) => h[4] && h[3]).map((h) => h[3]));
    const grupos = Object.values(vistos[cod]).at(-1).map((g) => grupo(g, laboratorios)), esta = (id) => grupos.some((g) => g[0] === id);
    for (const g of Object.values(vistos[cod]).flat()) if (!esta(g.grupo)) grupos.push(grupo(g, laboratorios));
    // Lo que ya había de este mismo semestre se conserva si a otra carrera, que no viene ahora, se le sigue mostrando
    const antes = previo.materias?.[cod];
    if (parcial && antes?.sem === sem) for (const g of antes.grupos) {
      if (!esta(g[0]) && Object.entries(planes).some(([c, p]) => p.materias[cod] && !vistos[cod][c] && !p.sin?.[cod]?.includes(g[0]))) grupos.push(g);
    }
    materias[cod] = {
      nombre: nombres[cod], creditos: a.creditos, pide: previa ?? prerrequisitos(a.prerrequisitos, nombres), al: fecha, ...(sem && { sem }),
      grupos: grupos.length > Object.values(vistos[cod]).at(-1).length ? grupos.sort((x, y) => (x[0] < y[0] ? -1 : 1)) : grupos,
    };
  }
  for (const e of extracciones) {
    const plan = planes[CARRERA_DE_PLAN[numeroDePlan(e)]], pide = { ...plan.pide }, sin = { ...plan.sin };
    for (const a of e.asignaturas) {
      const suyos = prerrequisitos(a.prerrequisitos, nombres);
      if (JSON.stringify(suyos) === JSON.stringify(materias[a.codigo].pide)) delete pide[a.codigo]; else pide[a.codigo] = suyos;
      const ocultos = materias[a.codigo].grupos.map((g) => g[0]).filter((id) => !a.grupos.some((g) => g.grupo === id));
      if (ocultos.length) sin[a.codigo] = ocultos; else delete sin[a.codigo];
    }
    if (Object.keys(pide).length) plan.pide = pide; else delete plan.pide;
    if (Object.keys(sin).length) plan.sin = sin; else delete plan.sin;
  }
  const usadas = new Set(Object.values(planes).flatMap((p) => Object.keys(p.materias)));
  return { planes, materias: Object.fromEntries(Object.entries(materias).filter(([c]) => usadas.has(c)).sort()) };
}

/** Las de libre elección son las mismas para todas las carreras: salen de un solo archivo, que reemplaza al anterior. */
export const libres = (e, sem) => Object.fromEntries(e.asignaturas.map((a) => [a.codigo, {
  nombre: nombre(a.nombre), creditos: a.creditos, pide: prerrequisitos(a.prerrequisitos, {}), al: dia(e.extraido_en), sem, grupos: a.grupos.filter(deAqui).map((g) => grupo(g)),
}]).filter(([, m]) => m.grupos.length).sort());

// Una materia por línea: al actualizar cupos, el diff muestra justo lo que cambió
const porLinea = (objeto) => `{\n${Object.entries(objeto).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(',\n')}\n}\n`;

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const parcial = process.argv.includes('--parcial'), [carpeta, periodo] = process.argv.slice(2).filter((a) => a !== '--parcial');
  if (!carpeta || !/^\d{4}-[12]$/.test(periodo ?? '')) { console.error('Uso: node tools/importar-horarios.mjs <carpeta> <semestre, como 2027-1> [--parcial]'); process.exit(1); }
  const destino = new URL('../src/data/horarios/', import.meta.url);
  const leer = (f) => (existsSync(new URL(f, destino)) ? JSON.parse(readFileSync(new URL(f, destino), 'utf8')) : {});
  const leidas = readdirSync(carpeta).filter((f) => /asignaturas.*\.(txt|json)$/i.test(f)).map((f) => JSON.parse(readFileSync(join(carpeta, f), 'utf8')));
  if (!leidas.length) { console.error('No hay archivos asignaturas_* en esa carpeta.'); process.exit(1); }
  const esLibre = (e) => /libre/i.test(e.filtro_tipologia) && !/menos/i.test(e.filtro_tipologia), extracciones = leidas.filter((e) => !esLibre(e));
  const libre = leidas.filter(esLibre).sort((a, b) => Date.parse(a.extraido_en) - Date.parse(b.extraido_en)).at(-1);
  if (libre) { writeFileSync(new URL('libre.json', destino), porLinea(libres(libre, periodo))); console.log(`${Object.keys(libres(libre, periodo)).length} materias de libre elección`); }
  if (!extracciones.length) process.exit(0);
  const previo = { materias: leer('materias.json'), planes: leer('planes.json') };
  // Cambiar de semestre con pocas carreras dejaría grupos viejos bajo el nombre nuevo
  const faltan = Object.keys(previo.planes ?? {}).filter((c) => !extracciones.some((e) => CARRERA_DE_PLAN[numeroDePlan(e)] === c));
  const oferta = leer('oferta.json'), adelanto = parcial && periodo !== oferta.periodo;
  if (!parcial && periodo !== oferta.periodo && faltan.length) { console.error(`Para cambiar de semestre van todas las carreras. Faltan: ${faltan.join(', ')}`); process.exit(1); }
  const salida = unir(previo, extracciones, { parcial, sem: adelanto ? periodo : undefined });
  mkdirSync(destino, { recursive: true });
  writeFileSync(new URL('materias.json', destino), porLinea(salida.materias));
  writeFileSync(new URL('planes.json', destino), porLinea(salida.planes));
  writeFileSync(new URL('oferta.json', destino), JSON.stringify(parcial ? { ...oferta, ...(adelanto && { adelanto: periodo }) } : { periodo }) + '\n');
  console.log(`${extracciones.length} carreras leídas · ${Object.keys(salida.materias).length} materias en el catálogo`);
}
