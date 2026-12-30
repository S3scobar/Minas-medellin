// Contadores: conectados ahora y horarios armados. La base está en supabase/contadores.sql.
// Solo se envía un código al azar de este dispositivo y las carreras con horario armado; nunca las materias.
const URL_PULSO = 'https://xuludriscpxoygezljwt.supabase.co/rest/v1/rpc/minas_pulso';
const LLAVE = 'sb_publishable_UKZwGOPGn5zSe5P6NX-9hw_ogbP3kg3'; // pública: solo deja llamar lo que está abierto a todos
const CADA = 5 * 60 * 1000; // la base da por desconectado a quien lleva 6 minutos sin señal
const QUIETO = 10 * 60 * 1000; // con la página abierta pero sin tocarla, deja de preguntar
const MINIMO = 3; // con menos materias todavía no es un horario armado

/** Carreras con al menos una variante de tres materias o más. */
export const armados = (guardado) => Object.entries(guardado?.por ?? {}).filter(([, g]) => (g?.variantes ?? []).some((v) => v?.length >= MINIMO)).map(([id]) => id).sort();
const cifra = (n) => n.toLocaleString('es-CO');
/** [número, palabra, lo que se quita si no cabe] de cada renglón. Sin horarios armados todavía, solo va el primero. */
export const renglones = ({ conectados: c, armados: a }) => [[cifra(c), c === 1 ? 'conectado' : 'conectados'], ...(a ? [[cifra(a), a === 1 ? 'horario' : 'horarios', a === 1 ? 'armado' : 'armados']] : [])];

const leer = (clave) => { try { return JSON.parse(localStorage.getItem(clave)); } catch { return null; } };
let ultimo = null;

async function pulso() {
  const suyos = armados(leer('minas.horario')), antes = leer('minas.pulso') ?? {}, nuevos = suyos.filter((c) => !antes.suyos?.includes(c));
  // Al cambiar de página o con varias pestañas abiertas sirve la respuesta anterior: no se vuelve a pedir
  if (!nuevos.length && Math.abs(Date.now() - antes.t) < CADA - 5000) return mostrar(antes);
  if (Number.isFinite(antes.conectados) && !ultimo) mostrar(antes); // mientras llegan los nuevos
  const id = antes.id ?? crypto.randomUUID();
  // Si no se puede guardar el código (modo privado), solo se leen los números: con uno nuevo por página se inflarían
  try { localStorage.setItem('minas.pulso', JSON.stringify({ ...antes, id })); } catch { return pedir({}).then(mostrar); }
  const r = await pedir({ aparato: id, ...(nuevos.length && { carreras: nuevos }) }), datos = { ...r, id, suyos, t: Date.now() };
  localStorage.setItem('minas.pulso', JSON.stringify(datos));
  mostrar(datos);
}
async function pedir(cuerpo) {
  const r = await fetch(URL_PULSO, { method: 'POST', keepalive: true, headers: { apikey: LLAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
function mostrar(datos) {
  ultimo = datos;
  for (const p of document.querySelectorAll('[data-van]')) {
    p.replaceChildren(...renglones(datos).map(([n, t, resto]) => {
      const fila = document.createElement('span'), num = document.createElement('b');
      num.textContent = n; fila.append(num, ' ' + t);
      if (resto) { const i = document.createElement('i'); i.textContent = ' ' + resto; fila.append(i); }
      return fila;
    }));
    p.hidden = false;
  }
  dispatchEvent(new CustomEvent('minas:pulso'));
}
export const cuentas = () => ultimo;

export function contar() {
  // Las pruebas en tu equipo y las vistas previas de Vercel no cuentan
  if (location.hostname !== new URL(import.meta.env.SITE).hostname) return;
  const dar = () => pulso().catch(() => {}); // sin red o sin base, la web sigue igual y no muestra números
  let tocada = Date.now();
  for (const e of ['pointerdown', 'keydown', 'scroll']) addEventListener(e, () => { tocada = Date.now(); }, { passive: true, capture: true });
  dar();
  setInterval(() => { if (!document.hidden && Date.now() - tocada < QUIETO) dar(); }, CADA);
  // Al volver se actualiza; al salir se cuenta el horario recién armado
  document.addEventListener('visibilitychange', dar);
}
