// Cálculos sin página: los prueba tests/calculos.test.mjs

/* ---------- Reloj ---------- */
const dos = (n) => String(n).padStart(2, '0');
/** Hora de Colombia: { m: minutos del día, dia: 0 domingo, fecha: 'AAAA-MM-DD' } */
export function relojColombia(ahora = new Date()) {
  const d = new Date(ahora.toLocaleString('en-US', { timeZone: 'America/Bogota' }));
  return { m: d.getHours() * 60 + d.getMinutes(), dia: d.getDay(), fecha: `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}` };
}

/* ---------- Rutas (la misma lógica de la web de Sistemas) ---------- */
const CAMPUS = { rob: 'Robledo', vol: 'El Volador', rio: 'Río' };
// Minutos de viaje, tomados de las rutas del metro que pasan por los mismos campus
const DURACION = { 'rob-vol': 15, 'vol-rob': 15, 'rio-vol': 5 };
const MINIMO_CAMBIO = 3; // para bajarse en El Volador y tomar la que sube a Robledo

export const aMinutos = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
export const aHora = (m) => `${dos(Math.floor(m / 60))}:${dos(m % 60)}`;
export const enLista = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} y ${a.at(-1)}`);
const aEspera = (n) => (n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ''}`);
const despues = (siguen) => (siguen.length ? `Después ${siguen.length > 1 ? 'salen' : 'sale'} ${enLista(siguen)}.` : 'Es la última del día.');

/**
 * Próxima salida en una lista de minutos ordenada. hora: la elegida, o null para usar el reloj.
 * Terminado el semestre (fin) sigue mandando la hora real, pero se aclara que es la de un día de clase.
 */
function buscarSalida({ lista, hora, reloj, fin }) {
  const terminado = reloj.fecha > fin;
  const habil = terminado || (reloj.dia > 0 && reloj.dia < 6);
  const m = hora ?? reloj.m;
  const i = hora !== null || habil ? lista.findIndex((x) => x >= m) : -1;
  const hay = i >= 0, k = hay ? i : 0, sale = lista[k];

  let rotulo = terminado ? 'En día de clase sale a las' : 'Próxima salida', falta;
  if (hay) falta = sale === m ? 'sale ya' : hora !== null || terminado ? `${aEspera(sale - m)} de espera` : `sale en ${aEspera(sale - m)}`;
  else if (hora !== null || terminado) { rotulo = 'Primera del otro día'; falta = 'a esa hora ya no hay más'; }
  else { rotulo = reloj.dia >= 5 || reloj.dia === 0 ? 'Primera del lunes' : 'Primera de mañana'; falta = habil ? 'por hoy no hay más' : 'hoy no hay rutas'; }
  return { sale, desde: hay ? m : -1, rotulo, falta, terminado, siguen: lista.slice(k + 1, k + 4).map(aHora) };
}

/** Viaje entre campus. salidas: minutos por ruta ('rob-vol', 'vol-rob', 'rio-vol') */
export function calcularViaje({ de, a, salidas, ...cuando }) {
  const conCambio = de === 'rio' && a === 'rob';
  const ruta = conCambio ? 'rio-vol' : `${de}-${a}`;
  const v = buscarSalida({ lista: salidas[ruta], ...cuando });
  const llega = v.sale + DURACION[ruta];
  if (!conCambio) return { ...v, ruta, detalle: `Llegas a ${CAMPUS[a]} cerca de las ${aHora(llega)}. ${despues(v.siguen)}` };
  const cambio = salidas['vol-rob'].find((x) => x >= llega + MINIMO_CAMBIO);
  return { ...v, ruta, detalle: `Llegas a El Volador cerca de las ${aHora(llega)}${cambio === undefined ? ', pero ya no hay ruta a Robledo.'
    : `. Allí tomas la de las ${aHora(cambio)} y subes a Robledo cerca de las ${aHora(cambio + DURACION['vol-rob'])}.`}` };
}

/** Viaje de una estación del metro. viajes: [{ m, desde, texto }] */
export function calcularMetro({ viajes, ...cuando }) {
  const v = buscarSalida({ lista: [...new Set(viajes.map((x) => x.m))].sort((x, y) => x - y), ...cuando });
  const viaje = viajes.find((x) => x.m === v.sale);
  return { ...v, desdeDonde: viaje.desde, detalle: `${viaje.texto} ${despues(v.siguen)}` };
}

/* ---------- Notas ---------- */
/**
 * ¿Coroné?: nota necesaria en lo que falta. La definitiva se aproxima a un decimal, por eso basta llegar
 * a la mínima menos 0.05; se redondea hacia arriba para no quedarse corto. peso: % ya evaluado.
 */
export const notaQueFalta = ({ peso, acumulado, minima = 3 }) => Math.ceil(((minima - 0.05 - acumulado) / ((100 - peso) / 100)) * 10 - 1e-9) / 10;

const acotar = (v, min, max) => Math.max(min, Math.min(max, Number(v) || 0));
/** PAPA que queda al sumar las materias del semestre. materias: [{ nota, creditos }] */
export function proyectarPapa({ papaActual, creditosAcumulados, materias }) {
  const antes = acotar(papaActual, 0, 5), creditosAntes = acotar(creditosAcumulados, 0, Infinity);
  let puntos = 0, credsSem = 0;
  for (const m of materias) {
    const c = acotar(m.creditos, 0, Infinity);
    puntos += c * acotar(m.nota, 0, 5);
    credsSem += c;
  }
  const credsTot = creditosAntes + credsSem, nuevo = credsTot ? (antes * creditosAntes + puntos) / credsTot : 0;
  const a2 = (n) => Number(n.toFixed(2));
  return { nuevo: a2(nuevo), pappi: a2(credsSem ? puntos / credsSem : 0), credsSem, credsTot, diff: a2(nuevo - antes) };
}

/* ---------- Instalar ---------- */
/** Qué pasos para instalar le sirven a este equipo. Dentro de Instagram y parecidos no se puede: hay que salir al navegador. */
export function equipoDe({ ua, plataforma = '', toques = 0 }) {
  const ipad = /iPad/.test(ua) || (plataforma === 'MacIntel' && toques > 1); // el iPad se hace pasar por Mac
  const ios = ipad || /iPhone|iPod/.test(ua);
  if ((ios || /Android/.test(ua)) && /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp|GSA\/|\bLine\//.test(ua)) return 'en-app';
  if (ios) return /CriOS|FxiOS|EdgiOS|OPT\//.test(ua) ? 'ios-otro' : ipad ? 'ipad' : 'iphone';
  return /Android/.test(ua) ? 'android' : 'pc';
}

/* ---------- Calendario ---------- */
const DIA = 86400000;
const dias = (n) => `${n} ${n === 1 ? 'día' : 'días'}`;
/** Estado de una fecha del calendario frente a hoy (todas en 'AAAA-MM-DD') */
export function estadoFecha({ inicio, fin }, hoy) {
  const faltan = (f) => Math.round((Date.parse(f) - Date.parse(hoy)) / DIA);
  if (inicio && faltan(inicio) > 0) return { estado: 'viene', texto: `Abre en ${dias(faltan(inicio))}` };
  const n = faltan(fin);
  if (n < 0) return { estado: 'paso', texto: `Terminó hace ${dias(-n)}` };
  if (!inicio) return n === 0 ? { estado: 'abierto', texto: 'Es hoy' } : { estado: 'viene', texto: `Faltan ${dias(n)}` };
  return { estado: 'abierto', texto: n === 0 ? 'Abierto: cierra hoy' : `Abierto: ${n === 1 ? 'queda' : 'quedan'} ${dias(n)}` };
}
