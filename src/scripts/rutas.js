// Próxima salida, mapa y selectores de /rutas. Adaptado de public/js/intercampus.js (web de Sistemas).
import { aHora, calcularMetro, calcularViaje, relojColombia } from './calculos.js';
import { elegir } from './selector.js';
import { tramos } from '../data/mapa.json';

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
const unir = (...ids) => ids.map((id, i) => (i ? tramos[id].replace('M', 'L') : tramos[id])).join('');
const TRAZOS = {
  'rob-vol': unir('rob-vol'), 'vol-rob': unir('vol-rob'), 'rio-vol': unir('rio-vol'), 'rio-rob': unir('rio-vol', 'vol-rob'),
  'hospital-metro': unir('hospital-rio', 'rio-vol', 'vol-rob'), 'hospital-vol': unir('vol-hospital'),   // directa: no para en Río
  'suramericana-rio': unir('rio-vol', 'vol-suramericana'), 'suramericana-vol': unir('vol-suramericana'), 'caribe-rio': unir('rio-vol', 'vol-caribe'),
};
const RESTO = { 'rob-vol': 'rio-vol', 'vol-rob': 'rio-vol', 'rio-vol': 'vol-rob' };   // el tramo que no se recorre va punteado
let viajeDibujado = '';
function moverBus(viaje) {
  if (viaje === viajeDibujado) return;
  viajeDibujado = viaje;
  const linea = $('#mapa-viaje'), bus = $('#mapa-bus');
  linea.setAttribute('d', TRAZOS[viaje]);
  const resto = tramos[RESTO[viaje]] ?? '';
  $('#mapa').dataset.vista = estado.modo;   // al metro, el mapa se aleja para que quepan las estaciones
  $('#mapa-resto').setAttribute('d', resto);
  $('#mapa-orilla').setAttribute('d', TRAZOS[viaje] + resto);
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
