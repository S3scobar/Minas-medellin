// Próxima salida, mapa y selectores de /rutas. Adaptado de public/js/intercampus.js (web de Sistemas).
import { aHora, calcularMetro, calcularViaje, relojColombia } from './calculos.js';
import { elegir } from './selector.js';

const $ = (s, en = document) => en.querySelector(s), $$ = (s, en = document) => [...en.querySelectorAll(s)];
const pagina = $('#rutas');
const estado = { modo: 'campus', de: 'rob', a: 'vol', metro: 'hospital', hora: null };
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SELECTORES = $$('[data-seg]'), salidas = {}, viajes = {};
$$('[data-ruta]').forEach((n) => { salidas[n.dataset.ruta] = $$('[data-m]', n).map((b) => Number(b.dataset.m)); });
$$('[data-estacion]').forEach((n) => { viajes[n.dataset.estacion] = $$('[data-m]', n).map((b) => ({ m: Number(b.dataset.m), desde: b.dataset.desde, texto: b.dataset.texto })); });

const poner = (id, texto) => { const n = $(id); if (n.textContent !== texto) n.textContent = texto; };
function pintar() {
  const enMetro = estado.modo === 'metro';
  const cuando = { hora: estado.hora, reloj: relojColombia(), fin: pagina.dataset.fin };
  const v = enMetro ? calcularMetro({ viajes: viajes[estado.metro], ...cuando }) : calcularViaje({ de: estado.de, a: estado.a, salidas, ...cuando });
  poner('#salida-rotulo', v.rotulo);
  poner('#salida-hora', aHora(v.sale));
  poner('#salida-falta', v.falta);
  poner('#salida-detalle', v.detalle);
  $('#salida-ahora').hidden = estado.hora === null;
  $('#rutas-aviso').hidden = !v.terminado;

  SELECTORES.forEach((s) => elegir(s, estado[s.dataset.seg]));
  $$('[data-ver]').forEach((n) => { n.hidden = n.dataset.ver !== estado.modo; });
  $$('[data-ruta]').forEach((n) => { n.hidden = n.dataset.ruta !== v.ruta; });
  $$('[data-estacion]').forEach((n) => { n.hidden = n.dataset.estacion !== estado.metro; });
  $$('button.campus').forEach((c) => {
    const id = c.dataset.de;
    c.disabled = enMetro;
    c.dataset.rol = enMetro ? (id === v.desdeDonde ? 'origen' : '') : id === estado.de ? 'origen' : id === estado.a ? 'destino' : '';
  });
  $$('[data-en-mapa]').forEach((n) => {
    n.hidden = !enMetro || n.dataset.enMapa !== estado.metro;
    n.dataset.rol = v.desdeDonde === 'metro' ? 'origen' : 'destino';
  });

  const bloque = $(enMetro ? `[data-estacion="${estado.metro}"]` : `[data-ruta="${v.ruta}"]`);
  $$('[data-m]', bloque).forEach((n) => {
    const m = Number(n.dataset.m);
    n.dataset.e = m === v.sale ? 'sigue' : m < v.desde ? 'pasada' : '';
  });
  // En celular las franjas se deslizan de lado: queda a la vista la de la próxima salida
  const franjas = $('.franjas', bloque), franja = $('[data-e="sigue"]', bloque)?.closest('.franjas > li');
  if (franjas && franja && franjas.dataset.vista !== String(v.sale)) {
    franjas.dataset.vista = v.sale;
    franjas.scrollLeft = franja.offsetLeft - franjas.firstElementChild.offsetLeft;   // sin animar: cortaría el desplazamiento de la página
  }
  moverBus(enMetro ? `${estado.metro}-${v.desdeDonde}` : `${estado.de}-${estado.a}`);
}

/* ---------- Mapa ---------- */
const RIO_VOL = 'C560 330 500 300 420 292', VOL_ROB = 'C330 284 330 170 250 150C200 138 170 150 132 128', ROB_VOL = 'C170 150 200 138 250 150C330 170 330 284 420 292';
const ORILLA = { hospital: 'M700 176C770 290 700 390 588 408', suramericana: 'M420 292C400 380 330 450 230 480', caribe: 'M420 292C440 230 620 190 700 70' };
const TRAZOS = {
  'rob-vol': `M132 128${ROB_VOL}`, 'vol-rob': `M420 292${VOL_ROB}`, 'rio-vol': `M588 408${RIO_VOL}`, 'rio-rob': `M588 408${RIO_VOL}${VOL_ROB}`,
  'hospital-metro': `${ORILLA.hospital}${RIO_VOL}${VOL_ROB}`, 'hospital-vol': 'M420 292C530 350 680 320 700 176',   // directa: no para en Río
  'suramericana-rio': `M588 408${RIO_VOL}C400 380 330 450 230 480`, 'suramericana-vol': ORILLA.suramericana,
  'caribe-rio': `M588 408${RIO_VOL}C440 230 620 190 700 70`,
};
let viajeDibujado = '';
function moverBus(viaje) {
  if (viaje === viajeDibujado) return;
  viajeDibujado = viaje;
  const linea = $('#mapa-viaje'), bus = $('#mapa-bus');
  linea.setAttribute('d', TRAZOS[viaje]);
  $('#mapa-orilla').setAttribute('d', estado.modo === 'metro' ? TRAZOS[viaje] : '');
  const largo = linea.getTotalLength();
  bus.querySelector('animateMotion')?.remove();
  if (quieto) {
    const p = linea.getPointAtLength(largo / 2);
    bus.setAttribute('transform', `translate(${p.x} ${p.y})`);
    return;
  }
  // El trazo se dibuja y luego el bus lo recorre sin parar
  linea.animate([{ strokeDasharray: `0 ${largo}` }, { strokeDasharray: `${largo} 0` }], { duration: 520, easing: 'cubic-bezier(.23, 1, .32, 1)' });
  const mover = document.createElementNS('http://www.w3.org/2000/svg', 'animateMotion');
  Object.entries({
    path: TRAZOS[viaje], dur: `${(2.6 + largo / 190).toFixed(1)}s`, repeatCount: 'indefinite', calcMode: 'spline',
    keyPoints: '0.08;0.92;0.92', keyTimes: '0;0.8;1', keySplines: '.45 0 .55 1;0 0 1 1',
  }).forEach(([k, valor]) => mover.setAttribute(k, valor));
  bus.append(mover);
}

/* ---------- Interacción ---------- */
// En el cuadro siguiente: así el desplazamiento parte de la página ya actualizada
const llevar = (selector, block = 'center') => requestAnimationFrame(() => $(selector).scrollIntoView({ block, behavior: quieto ? 'auto' : 'smooth' }));
function saltar(nodos) {
  if (quieto) return;
  nodos.forEach((n, i) => n.animate([{ scale: 1 }, { scale: 1.16 }, { scale: 1 }], { duration: 420, delay: 420 + i * 160, easing: 'cubic-bezier(.23, 1, .32, 1)' }));
}
// «Cómo funciona»: cada paso hace en la página lo que explica
const PRUEBAS = {
  campus: () => { llevar('#mapa', 'start'); saltar($$('button.campus')); },
  hora: () => { llevar('#salidas', 'start'); saltar($$('[data-ruta]:not([hidden]) li:has([data-e="sigue"]) button')); },
  cambio: () => { Object.assign(estado, { de: 'rio', a: 'rob', hora: null }); llevar('#mapa', 'start'); },
};

pagina.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const { m, prueba } = b.dataset, elegido = b.closest('[data-seg]')?.dataset.seg, valor = b.dataset.valor;
  const modo = elegido === 'modo' && valor, a = elegido === 'a' && valor, metro = elegido === 'metro' && valor, de = b.dataset.de || (elegido === 'de' && valor);
  if (modo) estado.modo = modo;
  else if (de) {
    estado.de = de;
    if (de !== 'rio') estado.a = de === 'rob' ? 'vol' : 'rob';   // de Río se puede ir a cualquiera de los dos
  } else if (a) {
    estado.a = a;
    if (estado.de === a) estado.de = a === 'rob' ? 'vol' : 'rob';
  } else if (metro) estado.metro = metro;
  else if (m) { estado.hora = Number(m); llevar('#salida'); }
  else if (prueba) { estado.modo = 'campus'; pintar(); PRUEBAS[prueba](); }
  else if (b.id === 'salida-ahora') estado.hora = null;
  pintar();
});

pintar();
setInterval(pintar, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) pintar(); });   // al volver a la app, la hora queda al día
