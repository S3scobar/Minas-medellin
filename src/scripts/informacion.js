// /informacion: un tema a la vez y una escena para tocar en cada uno. Sin JS se ven todos, uno debajo del otro.
import { estadoFecha, papa, relojColombia } from './calculos.js';
import { alTocar } from './selector.js';

const $ = (s, en = document) => en.querySelector(s), $$ = (s, en = document) => [...en.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SALE = 'cubic-bezier(.23,1,.32,1)';
const mostrar = (nodos, i) => nodos.forEach((n, j) => { n.hidden = j !== i; });
const marcar = (botones, i) => botones.forEach((b, j) => b.setAttribute('aria-pressed', j === i));

/* ---------- Temas ---------- */
const temas = $$('[data-tema]'), indice = $('#indice'), enlaces = $$('a', indice), fondo = $('.indice__f');

function ubicarFondo() {
  const a = $('[aria-current]', indice);
  fondo.style.clipPath = `inset(${a.offsetTop}px 0 ${indice.offsetHeight - a.offsetTop - a.offsetHeight}px 0 round 14px)`;
}
function abrir(id, subir) {
  const i = Math.max(0, temas.findIndex((t) => t.id === id));
  mostrar(temas, i);
  enlaces.forEach((a, j) => (j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  ubicarFondo();
  const a = enlaces[i];
  if (indice.scrollWidth > indice.clientWidth) indice.scrollTo({ left: a.offsetLeft - (indice.clientWidth - a.offsetWidth) / 2, behavior: quieto ? 'auto' : 'smooth' });
  const alto = $('.info').getBoundingClientRect().top - (innerWidth > 860 ? 80 : 0);
  if (subir && alto < 0) scrollTo({ top: scrollY + alto, behavior: 'instant' });
  if (temas[i].id === 'citas') ubicarme();
}
indice.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  e.preventDefault();
  history.pushState(null, '', a.hash);
  abrir(a.hash.slice(1), true);
});
addEventListener('popstate', () => abrir(location.hash.slice(1), true));

/* ---------- Calendario ---------- */
const cal = $('#cal'), hoy = relojColombia().fecha;
$$('[data-fin]', cal).forEach((b) => { b.dataset.estado = estadoFecha({ inicio: b.dataset.inicio, fin: b.dataset.fin }, hoy).estado; });
if (hoy >= cal.dataset.inicio && hoy <= cal.dataset.fin) {
  const dia = Date.parse, x = (dia(hoy) - dia(cal.dataset.inicio)) / (dia(cal.dataset.fin) - dia(cal.dataset.inicio));
  $$('.cal__g', cal).forEach((g) => { const n = Object.assign(document.createElement('span'), { className: 'hoy' }); n.style.left = `${46 + x * 54}%`; g.append(n); });
}
function verFecha(b) {
  $$('.cal__g button', cal).forEach((n) => n.setAttribute('aria-pressed', n === b));
  const e = estadoFecha({ inicio: b.dataset.inicio, fin: b.dataset.fin }, hoy), cuando = $('#cal-cuando'), estado = $('#cal-estado');
  cuando.textContent = b.dataset.cuando;
  $('#cal-que').textContent = `${$('.cal__n', b).textContent.trim()}. ${b.dataset.nota}`.trim();
  estado.textContent = e.texto; estado.dataset.estado = e.estado;
  if (!quieto) cuando.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: SALE });
}
cal.addEventListener('click', (e) => { const b = e.target.closest('.cal__g button'); if (b) verFecha(b); });
const verGrupo = (n, v) => $$('[data-grupo]', n).forEach((g) => { g.hidden = g.dataset.grupo !== v; });
alTocar($('[data-seg]', $('#conv')), (v) => verGrupo($('#conv'), v));
alTocar($('[data-seg]', cal), (v) => { verGrupo(cal, v); verFecha($(`[data-grupo="${v}"] button`, cal)); });
verFecha($('.cal__g button', cal));

/* ---------- PAPA ---------- */
const juego = $('#papa-j'), columnas = $$('.col', juego), repite = $('#papa-repite');
function calcularPapa() {
  const vivas = columnas.filter((c) => !c.hidden).map((c) => {
    const nota = Number($('input', c).value);
    $('output', c).textContent = nota.toFixed(1);
    c.style.setProperty('--v', nota / 5);
    c.toggleAttribute('data-baja', nota < 3);
    return { nota, creditos: Number(c.dataset.creditos) };
  });
  const p = Math.round(papa(vivas) * 10) / 10, baja = p < 3;
  $('.papa__m', juego).style.setProperty('--p', p / 5);
  $('#papa-n').textContent = p.toFixed(1);
  $('#papa-t').textContent = baja ? 'Pierdes la calidad de estudiante.' : 'Sigues en la Universidad.';
  $('.papa__r', juego).toggleAttribute('data-baja', baja);
}
juego.addEventListener('input', calcularPapa);
repite.addEventListener('click', () => {
  const otra = $('[data-repite]', juego), activa = otra.hidden;
  otra.hidden = !activa;
  repite.setAttribute('aria-pressed', activa);
  $('span', repite).textContent = activa ? 'Quitar la repetida' : 'Repetir Cálculo';
  calcularPapa();
});
calcularPapa();

/* ---------- Citas ---------- */
const citas = $('#citas-j'), grupos = $$('[data-grupo]', citas), ipa = $$('#ipa button'), tu = $('#tu');
let miGrupo = 3;
function ubicarme() {
  const li = $$('.fila li', citas)[miGrupo], puntos = $$('i', li), fila = $('.fila', citas).getBoundingClientRect();
  const suma = ipa.filter((b) => b.getAttribute('aria-pressed') === 'true').length;
  const p = puntos[miGrupo === 3 ? [8, 5, 3, 0][suma] : 1].getBoundingClientRect();
  tu.style.transform = `translate(${p.left + p.width / 2 - fila.left}px, ${p.top + p.height / 2 - fila.top}px)`;
}
citas.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.grupo) {
    miGrupo = Number(b.dataset.grupo);
    marcar(grupos, miGrupo);
    mostrar($$('.respuesta p', citas), miGrupo);
    $$('.fila li', citas).forEach((li, i) => li.classList.toggle('on', i === miGrupo));
    $('#ipa').hidden = miGrupo !== 3;
  } else b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true');
  ubicarme();
});

/* ---------- Solicitudes ---------- */
const soli = $('#soli'), pasos = $$('[data-paso]', soli), confirman = $$('#confirman button'), sigue = $('#soli-sigue');
const CONFIRMAR = 2;
let paso = 0;
const confirmados = () => confirman.every((b) => b.getAttribute('aria-pressed') === 'true');
function irAPaso(n) {
  paso = n > CONFIRMAR && !confirmados() ? CONFIRMAR : n; // sin las dos confirmaciones no se avanza, como en la vida real
  $('#ruta').style.setProperty('--p', paso);
  pasos.forEach((b, i) => { b.toggleAttribute('data-hecho', i < paso); if (i === paso) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  const textos = $$('.respuesta p', soli);
  if (textos[paso].hidden) mostrar(textos, paso);
  $('#confirman').hidden = paso !== CONFIRMAR;
  const espera = paso === CONFIRMAR && !confirmados();
  sigue.disabled = espera;
  $('span', sigue).textContent = espera ? 'Falta que confirmen' : paso === pasos.length - 1 ? 'Empezar de nuevo' : 'Siguiente paso';
}
soli.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b === sigue) {
    if (paso === pasos.length - 1) { marcar(confirman, -1); irAPaso(0); } else irAPaso(paso + 1);
  } else if (b.dataset.paso) irAPaso(Number(b.dataset.paso));
  else { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); irAPaso(paso); }
});
const sinTildes = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const busca = $('#busca'), tramites = $$('#tramites li'), verTramites = $('#ver-tramites');
let todos = false;
function filtrar() {
  const q = sinTildes(busca.value.trim()), caben = tramites.filter((li) => sinTildes(li.textContent).includes(q)), corta = !q && !todos;
  tramites.forEach((li) => { li.hidden = !caben.includes(li) || (corta && caben.indexOf(li) >= 8); });
  verTramites.hidden = !corta;
  $('#busca-nada').hidden = caben.length > 0;
}
busca.addEventListener('input', filtrar);
verTramites.addEventListener('click', () => { todos = true; filtrar(); $('a', tramites[8]).focus({ preventScroll: true }); });
filtrar();

/* ---------- Bolsa de créditos ---------- */
const bolsa = $('#bolsa'), MATERIA = 4;
const monedas = (zona) => $(`[data-zona="${zona}"] .monedas`, bolsa);
function mover(de, a, cuantas) {
  const van = [...monedas(de).children].slice(-cuantas), antes = van.map((n) => n.getBoundingClientRect());
  monedas(a).append(...van);
  if (!quieto) van.forEach((n, i) => {
    const d = n.getBoundingClientRect(), dx = antes[i].left - d.left, dy = antes[i].top - d.top;
    n.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${dx / 2}px, ${dy / 2 - 34}px)`, offset: 0.5 }, { transform: 'none' }], { duration: 460, delay: i * 45, easing: 'cubic-bezier(.77,0,.175,1)', fill: 'backwards' });
  });
}
const ACCIONES = {
  inscribir: () => { mover('bolsa', 'materia', MATERIA); return 'Se fueron 4 créditos de tu bolsa. ¿Qué pasa con la materia?'; },
  temprano: () => { mover('materia', 'bolsa', MATERIA); return 'Cancelaste en las fechas sin pérdida: los 4 vuelven a tu bolsa.'; },
  tarde: () => { mover('materia', 'gastados', MATERIA); return 'No entra a tu PAPA, pero esos 4 créditos no vuelven.'; },
  perder: () => { mover('materia', 'gastados', MATERIA); return 'Los 4 no vuelven y la nota sí cuenta en tu PAPA. Para repetirla gastas otros 4.'; },
  pasar: () => { mover('materia', 'gastados', MATERIA); return '¡Bien gastados! Esos 4 ya cuentan para tu grado.'; },
  reiniciar: () => { ['materia', 'gastados'].forEach((z) => mover(z, 'bolsa', monedas(z).children.length)); return 'Cada moneda es un crédito. Empieza por inscribir una materia de 4.'; },
};
bolsa.addEventListener('click', (e) => {
  const b = e.target.closest('[data-accion]');
  if (!b) return;
  let texto = ACCIONES[b.dataset.accion]();
  const quedan = monedas('bolsa').children.length, inscrita = monedas('materia').children.length > 0;
  if (!quedan && !inscrita) texto += ' Tu bolsa llegó a cero: si te falta plan, pierdes la condición de estudiante.';
  $('#bolsa-t').textContent = texto;
  $$('[data-zona]', bolsa).forEach((z) => { $('output', z).textContent = $('.monedas', z).children.length; });
  $$('.fichas [data-accion]', bolsa).forEach((n) => { n.disabled = n.dataset.accion === 'inscribir' ? inscrita || !quedan : !inscrita; });
});

/* ---------- Corresponsabilidad ---------- */
const horas = $('#horas'), cuadros = $$('.cuadros i', horas), SEMANAS = 16;
let total = 16;
function repartir() {
  const ritmo = Number($('#ritmo').value), semana = Math.ceil(total / ritmo), sobran = SEMANAS - semana;
  $('output', horas).textContent = ritmo;
  cuadros.forEach((c, i) => {
    const s = Math.floor(i / ritmo);
    c.hidden = i >= total;
    c.toggleAttribute('data-par', s % 2 === 1);
    if (!quieto && i < total) c.animate([{ opacity: 0.2, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: s * 28, easing: SALE, fill: 'backwards' });
  });
  const [t, d] = sobran < 0 ? ['No alcanzas en este semestre.', `Necesitarías ${semana} semanas y hay ${SEMANAS}. Súbele a las horas.`]
    : [`Terminas en la semana ${semana}.`, sobran ? `Te ${sobran === 1 ? 'sobra 1 semana' : `sobran ${sobran} semanas`} del semestre.` : 'Justo al final: no te dejes una semana.'];
  $('#horas-t').innerHTML = `<b>${t}</b> ${d}`;
}
$('#ritmo').addEventListener('input', repartir);
alTocar($('[data-seg]', horas), (v) => { total = Number(v); repartir(); });
repartir();

/* ---------- Inicio ---------- */
abrir(location.hash.slice(1));
addEventListener('resize', () => { ubicarFondo(); if (!$('#citas').hidden) ubicarme(); });
document.fonts.ready.then(() => { ubicarFondo(); if (!$('#citas').hidden) ubicarme(); });
