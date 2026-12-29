// El planeador: materias a la izquierda, grupos a la derecha y la semana abajo (en celular, arriba y abajo).
// Todo lo elegido se queda en este navegador (localStorage); las materias no se envían.
import { BotonInstalar } from './selector.js';
import { Component, html } from 'htm/preact';
import * as C from './calculo.js';
import { corto as CORTO_DE, mini as MINI_DE, suave } from './nombres.js';
import { Paginas } from './paginas.js';
import { descargar } from './descargar.js';
import oferta from '../../data/horarios/oferta.json';

const { DIAS, DM, HI, hora, rango, une, cuantas, mayus } = C;
const SAL = 'cubic-bezier(.23,1,.32,1)', MOV = 'cubic-bezier(.77,0,.175,1)';
const TIPO = {
  B: { c: 'fund', n: 'Fundamentación obligatoria', t: 'Obligatoria' }, O: { c: 'fund', n: 'Fundamentación optativa', t: 'Optativa' },
  C: { c: 'disc', n: 'Disciplinar obligatoria', t: 'Obligatoria' }, T: { c: 'disc', n: 'Disciplinar optativa', t: 'Optativa' },
  L: { c: 'libre', n: 'Libre elección' }, P: { c: 'grado', n: 'Trabajo de grado' }, E: { c: 'niv', n: 'Nivelación' },
};
const ORDEN = 'BOCTLPE';
const COMP = [['todo', 'Todo'], ['fund', 'Fundamentación'], ['disc', 'Disciplinar'], ['libre', 'Libre elección'], ['niv', 'Nivelación'], ['grado', 'Grado']];
const POR_PAGINA = 12, GRUPOS_POR_PAGINA = 12;
const LETRAS = 'ABC';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

const ICONO = {
  cruz: 'M6 6l12 12M18 6 6 18', chulo: 'M5 12.5 10 17 19 7', mas: 'M12 5v14M5 12h14',
  mezcla: 'M4 4h7v7H4zM14 4h6v4h-6zM14 11h6v9h-6zM4 14h7v6H4z', lista: 'M9 4h6v3H9zM15 5.500h3a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6.500a1 1 0 0 1 1-1h3M9 12h6M9 16h4',
  lineas: 'M4 7h16M4 12h16M4 17h16', sol: 'M12 3v2M5 6l1.5 1.5M19 6l-1.5 1.5M3 13h2M19 13h2M7 17a5 5 0 0 1 10 0M3 20h18', dia: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4',
  bus: 'M8 6v6M15 6v6M2 12h19.6M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2s-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3M9 18h5M9 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0M18 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  cambia: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', baja: 'M12 3v12M7 11l5 5 5-5M4 20h16',
  basura: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  foto: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9h.01', hoja: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
};
const svg = (cual) => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${ICONO[cual]} /></svg>`;

export class Planeador extends Component {
  constructor(props) {
    super(props);
    this.M = []; this.POR = {};
    this.suma(props.datos);
    if (props.libre) this.suma(props.libre);
    const g = props.guardado ?? {};
    const { lista: variantes, v } = C.variantes(this.POR, g), puestas = variantes[v];
    const abierta = this.POR[g.abierta] ? g.abierta : null;
    const antes = (g.variantes?.[g.v] ?? g.puestas ?? []).map((p) => this.POR[p?.[0]]).filter((m) => C.renovada(m, g.nuevas));
    this.state = {
      libre: props.libre ? 'lista' : null, ancho: window.innerWidth, comp: COMP.some(([id]) => id === g.comp) ? g.comp : 'todo', tipo: TIPO[g.tipo] ? g.tipo : null, q: '', abierta, pag: 0, pagG: 0,
      puestas, variantes, v, mira: null, aviso: antes.length ? { txt: 'Saqué ' + (antes.length > 2 ? antes.length + ' materias' : une(antes.map((m) => CORTO_DE(m)))) + ': ya hay grupos de ' + antes[0].sem + '.' } : null, menu: null, combos: null, filtro: null, plegado: false, lleva: null, sel: null, corte: 'inset(0 86% 0 0 round 999px)', copiado: false,
    };
    if (abierta) this.state.pag = this.paginaDe(abierta, this.state);
    this.quieto = window.matchMedia('(prefers-reduced-motion: reduce)');
    ['raiz', 'refSeg', 'refFilas', 'refCancha', 'refTablero', 'refCarrusel', 'refCartas'].forEach((k) => { this['_' + k] = (n) => { this[k] = n; }; });
  }
  /* Agrega materias. Una de libre elección que ya está en el plan se queda como la del plan */
  suma(datos) {
    const otras = C.abrir(datos).filter((m) => !this.POR[m.cod]);
    this.M = this.M.concat(otras); otras.forEach((m) => { this.POR[m.cod] = m; });
    this.nuevas = this.M.filter((m) => m.sem).map((m) => m.cod);
    this.viejas = this.M.filter((m) => C.atrasada(m, oferta)).length;
  }
  async conLibre() {
    if (this.state.libre === 'lista' || this.state.libre === 'va') return;
    this.setState({ libre: 'va' });
    try { this.suma(await this.props.traerLibre()); this.setState({ libre: 'lista' }); } catch { this.setState({ libre: 'fallo' }); }
  }
  componentDidMount() {
    if (this.state.comp === 'libre') this.conLibre();
    this.ro = new ResizeObserver(() => { const w = this.raiz ? this.raiz.clientWidth : 0; if (w && w !== this.state.ancho) this.setState({ ancho: w }); this.cortar(); if (!this.visto && this.refFilas && this.refFilas.clientHeight > 40) { this.visto = true; this.aLaVista(); } });
    this.ro.observe(this.raiz); this.ro.observe(this.refFilas);
    document.fonts?.ready.then(() => { this.cortar(); this.aLaVista(); });
    this.cortar(); this.aLaVista();
  }
  componentWillUnmount() { this.ro?.disconnect(); clearTimeout(this.reloj); clearTimeout(this.dz); }
  componentDidUpdate(_, antes) {
    const s = this.state;
    if (['puestas', 'variantes', 'v', 'comp', 'tipo', 'abierta'].some((k) => antes[k] !== s[k])) this.props.guardar({ nuevas: this.nuevas, variantes: this.todas(), v: s.v, comp: s.comp, tipo: s.tipo, abierta: s.abierta });
    this.cortar();
    if (this.hoja) this.animarHoja();
    if (this.antes) { const a = this.antes, d = this.desde; this.antes = this.desde = null; this.animar(a, d); }
    if (this.cel !== this.celAntes) { this.celAntes = this.cel; this.aLaVista(); }
    if (antes.pag !== s.pag && !this.buscaFila && !this.filas0 && this.refFilas) this.refFilas.scrollTop = 0;
    if (antes.pagG !== s.pagG && this.refCartas) this.refCartas.scrollTop = 0;
    if (this.filas0) this.acordeon();
    else if (this.buscaFila) { this.buscaFila = false; this.aLaVista(); }
  }

  /* ---- La lista de materias ---- */
  lista(s) {
    const q = C.norm(s.q.trim());
    const L = q ? this.M.filter((m) => C.coincide(m, q)) : this.M.filter((m) => m.g.length && (s.comp === 'todo' ? m.t !== 'L' : TIPO[m.t].c === s.comp) && (!s.tipo || m.t === s.tipo));
    return L.sort((a, b) => !a.g.length - !b.g.length || ORDEN.indexOf(a.t) - ORDEN.indexOf(b.t) || a.n.localeCompare(b.n, 'es'));
  }
  paginaDe(cod, s) {
    const i = this.lista(s).findIndex((m) => m.cod === cod);
    return i < 0 ? 0 : Math.floor(i / POR_PAGINA);
  }
  grupo(cod, id) { return this.POR[cod].g.find((g) => g.id === id); }
  corto(cod) { return CORTO_DE(this.POR[cod]); }

  aLaVista() {
    const c = this.refFilas, f = c && c.querySelector('[aria-expanded="true"]');
    if (!f) return;
    const y = f.getBoundingClientRect().top - c.getBoundingClientRect().top + c.scrollTop;
    if (this.refCarrusel) { const t = c.querySelector('.grupo-t'); c.scrollTop = Math.max(0, y - (t && getComputedStyle(t).position === 'sticky' ? 34 : 6)); this.alCentro(); this.desliza({ currentTarget: this.refCarrusel }); return; }
    if (y < c.scrollTop + 30 || y > c.scrollTop + c.clientHeight - 60) c.scrollTop = Math.max(0, y - c.clientHeight / 2 + 24);
  }
  alCentro() {
    const c = this.refCarrusel, m = this.state.mira, n = m && [...c.children].find((x) => x.dataset.g === m.g);
    if (n) c.scrollLeft = n.offsetLeft - (c.clientWidth - n.offsetWidth) / 2;
  }
  /* Celular: la fila tocada no se mueve de debajo del dedo; las demás le abren campo */
  medirFilas(cod) { const y = {}; this.refFilas.querySelectorAll('.fila').forEach((n) => { y[n.dataset.cod] = n.getBoundingClientRect().top; }); this.filas0 = { cod, y }; }
  acordeon() {
    const { cod, y } = this.filas0, c = this.refFilas, l = [...c.querySelectorAll('.fila')], f = l.find((n) => n.dataset.cod === cod); this.filas0 = null;
    if (!f) return;
    c.scrollTop += f.getBoundingClientRect().top - y[cod];
    const caja = c.getBoundingClientRect();
    if (!this.quieto.matches) {
      l.forEach((n) => { const r = n.getBoundingClientRect(), d = y[n.dataset.cod] - r.top; if (Math.abs(d) > 1 && r.top < caja.bottom + 150 && r.bottom > caja.top - 150) n.parentNode.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 260, easing: SAL }); });
      this.refCarrusel?.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: SAL });
    }
    if (this.refCarrusel) {
      const abajo = this.refCarrusel.getBoundingClientRect().bottom - caja.bottom + 4;
      if (abajo > 0) c.scrollBy({ top: abajo, behavior: this.quieto.matches ? 'auto' : 'smooth' });
    }
  }
  cortar() {
    const s = this.refSeg, b = s && s.querySelector('[aria-pressed="true"]');
    if (!b) return;
    const x = b.offsetLeft - 4, d = s.clientWidth - 8 - x - b.offsetWidth, corte = 'inset(0 ' + Math.round(d) + 'px 0 ' + Math.round(x) + 'px round 999px)';
    if (corte === this.state.corte) return;
    this.setState({ corte });
    const caja = s.parentNode;
    if (caja.scrollWidth > caja.clientWidth + 2) caja.scrollTo({ left: b.offsetLeft - (caja.clientWidth - b.offsetWidth) / 2, behavior: this.visto && !this.quieto.matches ? 'smooth' : 'auto' });
  }

  /* ---- Movimiento: cada ficha viaja desde donde estaba (o desde la tarjeta) hasta su hueco ---- */
  rects() { const m = {}; this.raiz?.querySelectorAll('[data-ficha]').forEach((n) => { m[n.dataset.ficha] = n.getBoundingClientRect(); }); return m; }
  animar(antes, desde) {
    let k = 0;
    this.raiz.querySelectorAll('[data-ficha]').forEach((n) => {
      n.getAnimations().forEach((x) => x.cancel());
      const id = n.dataset.ficha, r = n.getBoundingClientRect(), de = antes[id] || (desde && desde[id]), nueva = !antes[id];
      if (this.quieto.matches) { if (nueva) n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 }); return; }
      if (!de) { n.animate([{ opacity: 0, transform: 'translateY(-26px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 45 * k++, easing: SAL, fill: 'backwards' }); return; }
      const dx = de.left - r.left, dy = de.top - r.top;
      if (Math.abs(dx) + Math.abs(dy) < 1 && Math.abs(de.width - r.width) + Math.abs(de.height - r.height) < 1) return;
      n.animate([{ transformOrigin: '0 0', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + de.width / r.width + ',' + de.height / r.height + ')', zIndex: 7 }, { transformOrigin: '0 0', transform: 'none', zIndex: 7 }],
        { duration: nueva ? 380 : 320, delay: nueva ? 50 * k++ : 0, easing: nueva ? SAL : MOV, fill: 'backwards' });
    });
  }
  tiembla(cods) {
    if (!this.raiz || this.quieto.matches) return;
    this.raiz.querySelectorAll('[data-ficha]').forEach((n) => { if (cods.includes(n.dataset.cod)) n.animate([0, -4, 4, -2, 0].map((x) => ({ transform: 'translateX(' + x + 'px)' })), { duration: 240, easing: 'ease-out' }); });
  }

  /* El tablero crece: la hoja se destapa y cada ficha viaja a su nuevo tamaño */
  pliega(plegado) {
    const t = this.refTablero;
    this.hoja = t && !this.quieto.matches ? { t: t.getBoundingClientRect(), p: ['.tab-cab', '.dias'].map((q) => t.querySelector(q).getBoundingClientRect().top) } : null;
    t.style.transform = ''; clearTimeout(this.dz);
    this.antes = this.rects(); this.setState({ plegado, mira: null, menu: null, filtro: null, sel: null });
    if (!plegado && this.refCarrusel) this.desliza({ currentTarget: this.refCarrusel });
  }
  animarHoja() {
    const h = this.hoja, t = this.refTablero; this.hoja = null;
    if (!h || !t) return;
    const o = { duration: 420, easing: 'cubic-bezier(.32,.72,0,1)' }, d = h.t.top - t.getBoundingClientRect().top;
    if (d > 0) t.animate([{ clipPath: 'inset(' + d + 'px 0 0 0 round 26px)' }, { clipPath: 'inset(0 0 0 0 round 26px)' }], o);
    ['.tab-cab', '.dias'].forEach((q, i) => { const n = t.querySelector(q), y = h.p[i] - n.getBoundingClientRect().top; n.animate([{ transform: 'translateY(' + y + 'px)' }, { transform: 'none' }], o); });
  }
  desliza(e) {
    const c = e.currentTarget; clearTimeout(this.dz);
    this.dz = setTimeout(() => {
      const m = c.scrollLeft + c.clientWidth / 2; let g = null, min = 1e9;
      c.querySelectorAll('[data-g]').forEach((n) => { const x = Math.abs(n.offsetLeft + n.offsetWidth / 2 - m); if (x < min) { min = x; g = n.dataset.g; } });
      const s = this.state;
      if (!g || !s.abierta || s.plegado || s.lleva) return;
      const suya = s.puestas.some((p) => p[0] === s.abierta && p[1] === g);
      if (suya ? s.mira : !(s.mira && s.mira.g === g)) this.setState({ mira: suya ? null : { cod: s.abierta, g } });
    }, 70);
  }

  /* ---- Acciones ---- */
  avisa(aviso) { clearTimeout(this.reloj); this.reloj = setTimeout(() => this.setState({ aviso: null }), 7000); return aviso; }
  cambia(puestas, extra) { this.antes = this.rects(); this.setState({ puestas, mira: null, filtro: null, combos: null, menu: null, sel: null, ...extra }); }
  deshacer(previas) { return { accion: 'Deshacer', haz: () => this.cambia(previas, { aviso: null }) }; }

  /* ---- Variantes: «puestas» es la que se ve; las demás esperan en «variantes» ---- */
  todas(s = this.state) { return s.variantes.map((p, i) => (i === s.v ? s.puestas : p)); }
  /* Al cambiar se reemplaza el aviso: un «Deshacer» de otra variante no puede caer en esta */
  muestra(variantes, v, aviso) { this.ordenDe = null; this.cambia(variantes[v], { variantes, v, aviso }); }
  irA(i) { if (i !== this.state.v) this.muestra(this.todas(), i, null); }
  nueva() {
    const l = this.todas().concat([this.state.puestas]), v = l.length - 1;
    this.muestra(l, v, this.avisa({ txt: 'Variante ' + LETRAS[v] + ': copia de la ' + LETRAS[this.state.v] + '. Cámbiale lo que quieras.' }));
  }
  borra() {
    const previas = this.todas(), v = this.state.v;
    this.muestra(previas.filter((_, i) => i !== v), Math.max(0, v - 1), this.avisa({ txt: 'Borré la variante ' + LETRAS[v] + '.', accion: 'Deshacer', haz: () => this.muestra(previas, v, null) }));
  }
  pon(cod, id, nodo) {
    const previas = this.state.puestas, ya = previas.find((p) => p[0] === cod);
    if (ya && ya[1] === id) return this.quita(cod);
    if (nodo) { this.desde = {}; nodo.querySelectorAll('[data-mini]').forEach((n) => { this.desde[cod + '#' + n.dataset.mini] = n.getBoundingClientRect(); }); }
    navigator.vibrate?.(8);
    this.cambia(ya ? previas.map((p) => (p[0] === cod ? [cod, id] : p)) : previas.concat([[cod, id]]), { aviso: this.avisa({ txt: this.corto(cod) + (ya ? ' pasó al grupo ' : ', grupo ') + id + (ya ? '.' : ', adentro.'), ...this.deshacer(previas) }) });
  }
  quita(cod) {
    const previas = this.state.puestas;
    this.cambia(previas.filter((p) => p[0] !== cod), { aviso: this.avisa({ txt: 'Saqué ' + this.corto(cod) + '.', ...this.deshacer(previas) }) });
  }
  topa(cod, g) {
    const v = [];
    this.state.puestas.forEach(([c, id]) => { if (c !== cod) this.grupo(c, id).h.forEach(([e, j, k]) => g.h.forEach(([d, i, f]) => { if (d === e && i < k && j < f) v.push({ cod: c, d, i: j, f: k }); })); });
    return v;
  }
  insiste(cod, g, t) {
    const cods = [...new Set(t.map((x) => x.cod))], previas = this.state.puestas;
    this.tiembla(cods);
    this.setState({ aviso: this.avisa({ de: cod + g.id, txt: 'Choca con ' + une(cods.map((c) => this.corto(c))) + '.', accion: 'Cambiar por esta', haz: () => this.cambia(previas.filter((p) => p[0] !== cod && !cods.includes(p[0])).concat([[cod, g.id]]), { aviso: this.avisa({ txt: 'Cambio hecho.', ...this.deshacer(previas) }) }) }) });
  }
  abre(cod) {
    const t = this.POR[cod].t, c = TIPO[t].c, s = this.state;
    const visible = !s.q && ((s.comp === 'todo' && t !== 'L') || s.comp === c) && (!s.tipo || s.tipo === t);
    this.buscaFila = true;
    if (s.plegado) this.pliega(false);
    const filtros = visible || s.q ? {} : { comp: c, tipo: s.tipo ? t : null };
    this.setState({ abierta: cod, pag: this.paginaDe(cod, { ...s, ...filtros }), pagG: 0, mira: null, filtro: null, plegado: false, menu: null, sel: null, ...filtros });
  }
  acomoda(criterio, i) {
    const s = this.state, lista = i === undefined ? C.combinar(this.POR, s.puestas.map((p) => p[0]), criterio) : s.combos.lista;
    if (!lista.length) return this.setState({ menu: null, aviso: this.avisa({ txt: 'Con esas materias no hay forma sin choques.' }) });
    const k = i === undefined ? 0 : (i + lista.length) % lista.length, orden = s.puestas.map((p) => p[0]);
    clearTimeout(this.reloj); this.ordenDe = null; if (this.refCarrusel) this.refCarrusel.scrollLeft = 0;
    this.cambia(orden.map((c) => [c, lista[k].va.find((v) => v[0] === c)[1].id]), { aviso: null, combos: { criterio, lista, i: k } });
  }
  async baja(formato) {
    const s = this.state, est = (t) => { const i = document.createElement('i'); i.className = 'k-' + t; this.raiz.append(i); const c = getComputedStyle(i).getPropertyValue('--k').trim(); i.remove(); return c; };
    const materias = s.puestas.map(([cod, id]) => { const m = this.POR[cod], g = m.g.find((x) => x.id === id); return { cod, nombre: m.n, cr: m.cr, color: est(m.t), grupo: id, h: g.h, profes: g.p.join(', ') }; });
    this.setState({ menu: null });
    try {
      await descargar(formato, { variante: s.variantes.length > 1 ? LETRAS[s.v] : null, carrera: this.props.carrera.nombre, periodo: C.semestres(s.puestas.map(([cod]) => this.POR[cod]), this.props.periodo).join(' y '), creditos: materias.reduce((a, m) => a + m.cr, 0), materias });
    } catch { this.setState({ aviso: this.avisa({ txt: 'No pude crear el archivo. Inténtalo otra vez.' }) }); }
  }
  copia() {
    const t = this.state.puestas.map(([c, g]) => c + '\tGrupo ' + g + '\t' + this.POR[c].n).join('\n');
    const listo = () => { this.setState({ copiado: true }); setTimeout(() => this.setState({ copiado: false }), 2500); };
    const aMano = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); try { document.execCommand('copy'); } catch { /* sin permiso */ } a.remove(); listo(); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(t).then(listo, aMano); else aMano();
  }

  /* ---- Arrastrar una ficha: se prenden los huecos donde sí hay grupo ---- */
  toma(e, id, cod) {
    if (e.button) return;
    this.ar = { id, cod, x: e.clientX, y: e.clientY, nodo: e.currentTarget.parentNode };
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  mueve(e) {
    const a = this.ar; if (!a) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (!a.r) {
      if (Math.hypot(dx, dy) < 6) return;
      a.r = a.nodo.getBoundingClientRect();
      this.setState({ lleva: a.id, abierta: a.cod, mira: null, filtro: null, aviso: null, menu: null, sel: null });
    }
    a.nodo.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.03)';
    const cx = a.r.left + a.r.width / 2 + dx, cy = a.r.top + a.r.height / 2 + dy;
    let mejor = null, min = Math.max(60, a.r.width * .55);
    this.raiz.querySelectorAll('[data-op]').forEach((n) => { const r = n.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy); if (d < min) { min = d; mejor = n.dataset.op; } });
    if (mejor !== a.g) { a.g = mejor; this.setState({ mira: mejor ? { cod: a.cod, g: mejor } : null }); }
  }
  suelta() {
    const a = this.ar; this.ar = null;
    if (!a || !a.r) return;
    this.sinClic = true; setTimeout(() => { this.sinClic = false; }, 60);
    if (a.g) { this.pon(a.cod, a.g); a.nodo.style.transform = ''; this.setState({ lleva: null }); return; }
    this.antes = this.rects(); a.nodo.style.transform = ''; this.setState({ lleva: null, mira: null });
  }

  /* ---- Lo que dice Jarvis ---- */
  habla(pares) {
    const s = this.state, m = s.abierta && this.POR[s.abierta], n = pares.length;
    if (s.mira) {
      if (s.aviso && s.aviso.de === s.mira.cod + s.mira.g) return s.aviso;
      const g = this.grupo(s.mira.cod, s.mira.g), t = this.topa(s.mira.cod, g);
      if (t.length) return { txt: 'El grupo ' + g.id + ' choca con ' + this.corto(t[0].cod) + ', ' + DM[t[0].d].toLowerCase() + ' ' + rango(t[0].i, t[0].f) + '.' };
      const a = C.medir(pares), b = C.medir(pares.filter((p) => p[0] !== s.mira.cod).concat([[s.mira.cod, g]]));
      const pierde = a.libres.filter((d) => d && !b.libres.includes(d)), queda = b.libres.filter((d) => d), salto = b.saltos.find((x) => !a.saltos.some((y) => y.d === x.d && y.h === x.h));
      if (!g.h.length) return { txt: 'Grupo ' + g.id + ': la hora se acuerda con el profe.' };
      const bien = n && b.hueco < a.hueco ? 'te tapa ' + cuantas(a.hueco - b.hueco) + ' de hueco' : n && queda.length && !pierde.length ? DIAS[queda[queda.length - 1]].toLowerCase() + ' libre' : null;
      const mal = n && pierde.length ? 'pierdes el ' + DIAS[pierde[0]].toLowerCase() + ' libre' : salto ? 'intercampus el ' + DIAS[salto.d].toLowerCase() : b.hueco > a.hueco ? 'te abre ' + cuantas(b.hueco - a.hueco) + ' de hueco' : null;
      const q = bien && mal ? bien + ', pero ' + mal : bien || (salto && !pierde.length ? mal + ' sin tiempo entre clases' : mal) || 'no te abre huecos';
      return { txt: 'Grupo ' + g.id + ': ' + q + '.' };
    }
    if (s.lleva) {
      const c = s.lleva.split('#')[0], hay = this.POR[c].g.filter((g) => g.h.length && g.id !== Object.fromEntries(s.puestas)[c] && !this.topa(c, g).length).length;
      return { txt: hay ? 'Suéltala en un hueco prendido.' : this.POR[c].g.length === 1 ? this.corto(c) + ' solo tiene este grupo.' : 'Los otros grupos chocan.' };
    }
    if (s.sel) { const c = s.sel; return { txt: this.corto(c) + ', grupo ' + Object.fromEntries(s.puestas)[c] + '.', accion: 'Cambiar', haz: () => this.abre(c), otra: 'Quitar', hazOtra: () => this.quita(c) }; }
    if (s.aviso) return s.aviso;
    if (s.combos) { const c = s.combos; return { txt: (c.i + 1) + ' de ' + c.lista.length + ': ' + C.cuenta(c.lista[c.i].m, 2), pasos: c.lista.length > 1 }; }
    if (!n) return { txt: this.viejas ? `Horarios ${oferta.adelanto}. En rojo, ${this.viejas} de ${oferta.periodo.replace('-', '-\u2060')}.` : `Horarios ${oferta.adelanto ?? oferta.periodo}.` };
    if (m && !s.puestas.some((p) => p[0] === m.cod)) {
      const van = m.g.filter((g) => g.h.length && !this.topa(m.cod, g).length).map((g) => ({ g, m: C.medir(pares.concat([[m.cod, g]])) })).sort((a, b) => C.PESO.dia(a.m) - C.PESO.dia(b.m));
      if (!van.length) return { txt: 'Ningún grupo de esta te cabe.' };
      const b = van[0], dia = b.m.libres.filter((d) => d && van.some((v) => !v.m.libres.includes(d))).pop();
      if (van.length === 1) return { txt: 'Solo te cabe el grupo ' + b.g.id + '.' };
      if (dia) return { txt: 'El grupo ' + b.g.id + ' te deja el ' + DIAS[dia].toLowerCase() + ' libre.' };
      if (van.some((v) => v.m.hueco > b.m.hueco)) return { txt: 'El grupo ' + b.g.id + ' es el que menos huecos deja.' };
      return { txt: 'Te caben ' + van.length + ' grupos. Mira dónde caen.' };
    }
    const sems = C.semestres(pares.map(([c]) => this.POR[c]), this.props.periodo);
    if (sems.length > 1) return { txt: 'Ojo: mezclas materias de ' + une(sems) + '.' };
    const r = C.medir(pares);
    if (r.saltos.length) { const x = r.saltos[0]; return { txt: 'Ojo el ' + DIAS[x.d].toLowerCase() + ' a las ' + hora(x.h) + ': de ' + x.de + ' a ' + x.a + '.' }; }
    if (r.mayor) return { txt: 'Hueco de ' + cuantas(r.mayor.g) + ' el ' + DIAS[r.mayor.d].toLowerCase() + '.' };
    return { txt: mayus(C.cuenta(r)) + '.' };
  }

  render({ carrera, datos }, s) {
    const POR = this.POR, cel = this.cel = s.ancho < 760;
    const pares = s.puestas.map(([c, g]) => [c, this.grupo(c, g)]), puesto = Object.fromEntries(s.puestas);
    const ab = s.abierta ? POR[s.abierta] : null, q = C.norm(s.q.trim());

    /* Columnas: el fin de semana casi no se usa, así que el sábado ocupa menos y el domingo solo sale si hay clase */
    const aLaMano = pares.map((p) => p[1]).concat(s.puestas.flatMap(([c]) => POR[c].g), ab ? ab.g : []);
    const usa = (d) => pares.some(([, g]) => g.h.some((h) => h[0] === d)) || (ab && ab.g.some((g) => g.h.some((h) => h[0] === d)));
    const usaSab = usa(5), usaDom = usa(6);
    const peso = [1, 1, 1, 1, 1, cel ? (usaSab || usaDom ? .8 : 0) : .56, usaDom ? (cel ? .8 : .56) : 0], total = peso.reduce((a, b) => a + b), X = peso.map((_, i) => peso.slice(0, i).reduce((a, b) => a + b, 0) / total * 100), W = peso.map((p) => p / total * 100);
    const HF = C.hastaQueHora(aLaMano), BLOQUES = Array.from({ length: (HF - HI) / 2 }, (_, i) => HI + 2 * i);
    const m1 = cel ? 1.5 : 3, y = (h) => (h - HI) / (HF - HI) * 100;
    const pone = (d, i, f) => 'left:calc(' + X[d].toFixed(3) + '% + ' + m1 + 'px);width:calc(' + W[d].toFixed(3) + '% - ' + 2 * m1 + 'px);top:calc(' + y(i).toFixed(3) + '% + ' + m1 + 'px);height:calc(' + y(f - i + HI).toFixed(3) + '% - ' + 2 * m1 + 'px)';
    const cw = 48 / (usaDom ? 7 : 6), rh = 56 / BLOQUES.length;
    const mini = (d, i, f) => 'left:' + (d * cw + .5) + 'px;width:' + (cw - 1) + 'px;top:' + ((i - HI) / 2 * rh + .5) + 'px;height:' + ((f - i) / 2 * rh - 1) + 'px';

    /* Lista de materias, de a una página */
    const caben = (m) => m.g.map((g) => ({ g, t: this.topa(m.cod, g) }));
    const L = this.lista(s), pl = C.pagina(L, s.pag, POR_PAGINA);
    let antes = null;
    const filas = pl.parte.map((m) => {
      const r = caben(m), van = r.filter((x) => !x.t.length).length, p = puesto[m.cod];
      const tit = !m.g.length ? 'No se dictan este semestre' : !s.tipo || q ? TIPO[m.t].n : null, titulo = tit !== antes ? tit : null; antes = tit;
      const veces = {}; r.forEach((x) => new Set(x.t.map((t) => t.cod)).forEach((c) => { veces[c] = (veces[c] || 0) + 1; }));
      const con = Object.keys(veces).sort((a, b) => veces[b] - veces[a]);
      const nada = m.g.length && !van && !p;
      return { cod: m.cod, nombre: m.n, cr: m.cr, k: 'k-' + m.t, titulo, viejo: C.atrasada(m, oferta), abre: s.abierta === m.cod, puesta: p ? 'Grupo ' + p : null, choca: !!(nada || !m.g.length),
        meta: p || !m.g.length ? null : nada ? 'choca con ' + this.corto(con[0]) + (con.length > 1 ? ' +' + (con.length - 1) : '') : (van < m.g.length ? (C.atrasada(m, oferta) ? '' : 'caben ') + van + ' de ' + m.g.length : m.g.length === 1 ? '1 grupo' : m.g.length + ' grupos'),
        elige: () => {
          const cierra = cel && s.abierta === m.cod, uno = cel && !cierra && !p && (r.find((x) => !x.t.length) || r[0]);
          if (cel) this.medirFilas(m.cod);
          this.setState({ abierta: cierra ? null : m.cod, pagG: 0, mira: uno ? { cod: m.cod, g: uno.g.id } : null, filtro: null, menu: null, aviso: null, sel: null });
        } };
    });

    /* Grupos de la materia abierta */
    const carta = ({ g, t }) => {
      const cs = [...new Set(t.map((x) => x.cod))], aulas = [...new Set(g.h.map((h) => h[3]).filter(Boolean))], mira = !!(s.mira && s.mira.cod === ab.cod && s.mira.g === g.id), p = puesto[ab.cod] === g.id;
      const choca = t.length > 0, hay = typeof g.cupos === 'number';
      const elige = (e) => {
        if (cel && !mira && !p) { this.setState({ mira: { cod: ab.cod, g: g.id } }); return e.currentTarget.scrollIntoView({ behavior: this.quieto.matches ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); }
        return choca ? this.insiste(ab.cod, g, t) : this.pon(ab.cod, g.id, e.currentTarget);
      };
    return html`<button key=${g.id} class=${'carta k-' + ab.t} type="button" data-g=${g.id} data-mira=${mira} data-puesta=${p} data-choca=${choca} aria-pressed=${p} onClick=${elige}
        onMouseEnter=${() => { if (!cel && !this.ar && !mira) this.setState({ mira: { cod: ab.cod, g: g.id } }); }}
        onFocus=${(e) => { if (!cel && !mira && e.currentTarget.matches(':focus-visible')) this.setState({ mira: { cod: ab.cod, g: g.id } }); }}>
        <span class="mini" aria-hidden="true">
          ${pares.filter(([c]) => c !== ab.cod).flatMap(([, o]) => o.h.map(([d, i, f]) => html`<i style=${mini(d, i, f)}></i>`))}
          ${g.h.map(([d, i, f], k) => html`<i class=${'mini__b ' + (t.some((x) => x.d === d && x.i < f && i < x.f) ? 'mini__x' : '')} data-mini=${k} style=${mini(d, i, f)}></i>`)}
        </span>
        <span class="carta__t">
          <span class="franja">${(g.h.length ? C.franjas(g.h, t) : [{ d: 'Hora por acordar', h: '' }]).map((f) => html`<span class=${f.x}>${f.d} <em>${f.h}</em></span>`)}</span>
          ${choca ? html`<span class="carta__c">Choca con <b>${une(cs.map((c) => this.corto(c)))}</b></span>` : html`
            <span class="carta__p">${g.p.length ? une(g.p) : 'Profe por asignar'}</span>
            <span class="carta__m"><span>Grupo ${g.id}</span>${hay && (g.cupos > 5 ? html`<span>${g.cupos} cupos</span>` : html`<span class="pocos">${g.cupos ? (g.cupos === 1 ? 'queda 1' : 'quedan ' + g.cupos) : 'sin cupos'}</span>`)}<span>${g.eti || aulas[0] || ''}</span></span>`}
        </span>
        ${!choca && html`<span class="carta__b" aria-hidden="true">${svg('mas')}</span>`}
      </button>`;
    };
    const todos = ab ? caben(ab).filter(({ g }) => !s.filtro || g.h.some(([d, i, f]) => [d, i, f].join() === s.filtro)) : [];
    const van = todos.filter((x) => !x.t.length), no = todos.filter((x) => x.t.length);
    const pg = C.pagina(van.concat(no), s.pagG, GRUPOS_POR_PAGINA);
    /* En el carrusel el orden se decide al abrir y no cambia bajo el dedo */
    if (cel && this.ordenDe !== s.abierta) { this.ordenDe = s.abierta; this.orden = van.concat(no).map((x) => x.g.id).sort((a, b) => (b === puesto[s.abierta]) - (a === puesto[s.abierta])); }
    const detalle = ab && (ab.g.length ? (ab.pide.length ? 'Pide ' + une(ab.pide.slice(0, 2)) + (ab.pide.length > 2 ? ' y ' + (ab.pide.length - 2) + ' más' : '') : 'Sin prerrequisitos en el SIA') : 'No se dicta este semestre');
    const viejo = ab && C.atrasada(ab, oferta), dia = new Date((ab?.al ?? datos.fecha) + 'T12:00:00');
    const fecha = `Horarios ${ab?.sem ?? this.props.periodo}, con cupos del ${dia.getDate()} de ${MESES[dia.getMonth()]}.${viejo ? ` Todavía no están los de ${oferta.adelanto}.` : ''}`;

    /* Fichas, opciones y vista previa sobre el tablero */
    const miraG = s.mira && this.grupo(s.mira.cod, s.mira.g), miraT = miraG ? this.topa(s.mira.cod, miraG) : [];
    const fichas = pares.flatMap(([c, g]) => g.h.map(([d, i, f, a, lab], k) => {
      const m = POR[c], largo = cel && !s.plegado ? MINI_DE(m) : cel ? suave(CORTO_DE(m)) : m.n, id = c + '#' + k;
      return html`<div key=${id} class=${'ficha k-' + m.t} data-ficha=${id} data-cod=${c}
        data-sel=${s.sel === c || (s.abierta === c && !s.mira && !s.sel && !(cel && s.plegado))} data-topa=${miraT.some((t) => t.cod === c && t.d === d && t.i === i)} data-lleva=${s.lleva === id}
        data-tenue=${!!(s.lleva && s.lleva !== id && c === s.lleva.split('#')[0]) || !!(s.mira && s.mira.cod === c && !s.lleva)} style=${pone(d, i, f)}>
        <button type="button" aria-label=${m.n + ', grupo ' + g.id + ', ' + DIAS[d] + ' de ' + hora(i) + ' a ' + hora(f) + (a ? ', ' + a : '')}
          onClick=${() => { if (this.sinClic) return; if (cel) this.setState({ sel: s.sel === c ? null : c, mira: null, aviso: null }); else this.abre(c); }}
          onPointerDown=${(e) => this.toma(e, id, c)} onPointerMove=${(e) => this.mueve(e)} onPointerUp=${() => this.suelta()} onPointerCancel=${() => this.suelta()}>
          <b class="largo">${largo}</b><b class="corto">${cel && !s.plegado ? MINI_DE(m) : CORTO_DE(m)}</b><small>${(lab ? 'Lab ' : '') + (a || '')}</small></button>
        <button class="ficha__x" type="button" aria-label=${'Quitar ' + m.n} onClick=${() => this.quita(c)}>${svg('cruz')}</button>
      </div>`;
    }));
    const opc = {};
    if (ab && (!puesto[ab.cod] || s.lleva) && !(s.mira && !s.lleva && miraT.length)) caben(ab).filter((x) => !x.t.length && puesto[ab.cod] !== x.g.id).forEach(({ g }) => g.h.forEach(([d, i, f]) => { const k = [d, i, f].join(); (opc[k] = opc[k] || { d, i, f, g: [] }).g.push(g); }));
    const ocupa = pares.flatMap(([c, g]) => g.h.map(([d, i, f]) => ({ c, d, i, f })));
    const opciones = Object.entries(opc).filter(([, o]) => !ocupa.some((x) => x.d === o.d && x.i < o.f && o.i < x.f)).map(([k, o]) => {
      const mejor = o.g.slice().sort((a, b) => b.cupos - a.cupos)[0], uno = o.g.length === 1;
      const entra = () => { if (!this.ar) this.setState({ mira: { cod: ab.cod, g: mejor.id } }); };
      return html`<button key=${k} class=${'opcion k-' + ab.t} type="button" data-op=${mejor.id} data-tenue=${!!s.mira} style=${pone(o.d, o.i, o.f)}
        aria-label=${DIAS[o.d] + ' de ' + hora(o.i) + ' a ' + hora(o.f) + ': ' + (uno ? 'grupo ' + mejor.id : o.g.length + ' grupos')}
        onClick=${() => (uno ? this.pon(ab.cod, mejor.id) : this.setState({ filtro: k, pagG: 0, mira: null }))} onMouseEnter=${entra} onFocus=${entra} onMouseLeave=${() => this.sueltaMira()}>
        ${cel && !s.plegado ? '' : uno ? 'Grupo ' + mejor.id : o.g.length === 2 ? 'Grupos ' + une(o.g.map((g) => g.id).sort((a, b) => a - b)) : o.g.length + ' grupos'}</button>`;
    });
    const previas = miraG ? miraG.h.map(([d, i, f], n) => html`<div key=${n} class=${'previa k-' + POR[s.mira.cod].t} data-choca=${miraT.length > 0} style=${pone(d, i, f)}><span>${miraT.length ? 'Grupo ' + miraG.id : (cel ? (s.plegado ? suave(this.corto(s.mira.cod)) : MINI_DE(POR[s.mira.cod])) : null) || POR[s.mira.cod].n}</span></div>`) : [];
    const r = C.medir(pares), cr = s.puestas.reduce((a, [c]) => a + POR[c].cr, 0), porTipo = ORDEN.split('').map((t) => [t, s.puestas.reduce((a, [c]) => a + (POR[c].t === t ? POR[c].cr : 0), 0)]).filter((x) => x[1]);
    const isla = this.habla(pares), f = s.filtro && s.filtro.split(',').map(Number);
    const vacio = !s.puestas.length && !s.mira && !opciones.length;
    const tipos = q || !{ fund: 1, disc: 1 }[s.comp] ? [] : Object.entries(TIPO).filter(([, t]) => t.c === s.comp);

      // En celular el paginador va al final de la lista para no quitarle alto; en PC queda fijo abajo.
    const paginas = html`<${Paginas} k=${pl.k} total=${pl.total} que="materias" ir=${(k) => this.setState({ pag: k, ...(cel ? { abierta: null, mira: null } : {}) })} />`;
    return html`<div class=${'jv ' + (cel ? 'es-cel' : 'es-pc')} ref=${this._raiz} data-plegado=${s.plegado}
      onKeyDown=${(e) => { if (e.key === 'Escape' && s.menu) { e.stopPropagation(); this.setState({ menu: null }); } }}
      onPointerDown=${(e) => { if (s.menu && !e.target.closest('.acciones')) this.setState({ menu: null }); }}>
      ${!cel && this.props.barra}
      <section class="panel" aria-label="Materias y grupos">
        <div class="filtros">
          ${cel && html`<a class="volver vidrio" href="#elegir" aria-label="Cambiar de carrera">Volver</a><${BotonInstalar} />`}
          <div class="titulo"><h1>Cuadra tu horario</h1>
          <a class="carrera-b" href="#elegir" aria-label=${'Carrera: ' + carrera.nombre + '. Cambiar de carrera'}><span>${carrera.nombre}</span>${svg('cambia')}</a></div>
          <div class="seg-caja">
            <div class="seg" role="group" aria-label="Componente" ref=${this._refSeg}>
              <span class="seg__f" style=${'clip-path: ' + s.corte} aria-hidden="true"></span>
              ${COMP.map(([id, n]) => html`<button key=${id} type="button" data-seg=${id} aria-pressed=${q ? id === 'todo' : s.comp === id}
                onClick=${() => { if (id === 'libre') this.conLibre(); const sigue = ab && ((id === 'todo' && ab.t !== 'L') || TIPO[ab.t].c === id); this.buscaFila = true; this.setState({ comp: id, tipo: null, q: '', pag: sigue ? this.paginaDe(ab.cod, { ...s, comp: id, tipo: null, q: '' }) : 0, plegado: false, mira: null, filtro: null, ...(sigue ? {} : { abierta: null }) }); }}>${n}</button>`)}
            </div>
          </div>
          <div class="busca">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.9-3.9" /></svg>
            <input type="search" name="buscar" autocomplete="off" aria-label="Buscar materia, código o profe" placeholder="Materia, código o profe" value=${s.q}
              onInput=${(e) => {
                if (e.target.value.trim()) this.conLibre();
                const v = e.target.value, n = C.norm(v.trim()), hay = n ? this.M.filter((m) => m.g.length && C.coincide(m, n)) : [], una = hay.length === 1 && hay[0].cod !== s.abierta;
                this.setState({ q: v, pag: 0, plegado: false, ...(una ? { abierta: hay[0].cod, pagG: 0, mira: null, filtro: null } : cel && n && ab && !C.coincide(ab, n) ? { abierta: null, mira: null } : {}) });
                this.buscaFila = una && cel; if (this.refFilas) this.refFilas.scrollTop = 0;
              }} />
            ${s.q && html`<button type="button" aria-label="Borrar la búsqueda" onClick=${() => this.setState({ q: '', pag: 0 })}>${svg('cruz')}</button>`}
          </div>
        </div>

        <div class="lista">
          <div class="lista__cab">
            <span>${L.length === 1 ? '1 materia' : L.length ? L.length + ' materias' : ''}</span>
            ${tipos.map(([id, t]) => html`<button key=${id} class=${'chip k-' + id} type="button" aria-pressed=${s.tipo === id} onClick=${() => { this.buscaFila = true; this.setState({ tipo: s.tipo === id ? null : id, pag: 0 }); }}><i aria-hidden="true"></i>${t.t}s</button>`)}
          </div>
          <div class="filas" ref=${this._refFilas}>
            ${!L.length && html`<p class="nadie">${(q || s.comp === 'libre') && s.libre === 'va' ? 'Trayendo las de libre elección…' : (q || s.comp === 'libre') && s.libre === 'fallo' ? html`No pude traer las de libre elección. <button class="texto-b" type="button" onClick=${() => this.conLibre()}>Reintentar</button>` : q ? 'No hay materias con ese nombre, código o profe.' : 'No hay materias de este componente este semestre.'}</p>`}
            <ul>
              ${filas.map((m) => html`<li key=${m.cod}>
                ${m.titulo && html`<p class="grupo-t">${m.titulo}</p>`}
                <button class=${'fila ' + m.k} type="button" data-cod=${m.cod} data-choca=${m.choca} aria-expanded=${m.abre} title=${m.nombre} onClick=${m.elige}>
                  <span class="fi" aria-label=${m.cr + ' créditos'}>${m.cr}</span><b>${m.nombre}</b>
                  ${m.puesta && html`<span class="puesta">${m.viejo && html`<em class="viejo">${m.viejo}</em>`}<span>${m.puesta}</span>${svg('chulo')}</span>`}
                  ${m.meta && html`<small title=${m.meta}>${m.viejo && html`<em class="viejo">${m.viejo}</em> · `}${m.meta}</small>`}
                </button>
                ${cel && m.abre && html`<div class="carrusel" ref=${this._refCarrusel} onScroll=${(e) => this.desliza(e)}>
                  ${todos.slice().sort((a, b) => this.orden.indexOf(a.g.id) - this.orden.indexOf(b.g.id)).map(carta)}
                </div>`}
              </li>`)}
            </ul>
            ${cel && paginas}
          </div>
          ${!cel && paginas}
        </div>

        ${!cel && html`<div class="grupos">
          ${ab ? html`
            <div class=${'abierta k-' + ab.t}>
              <span class="fi fi--g" aria-hidden="true">${ab.cr}</span>
              <div><h2>${ab.n}</h2><p title=${ab.pide.join(' · ')}>${viejo && html`<em class="viejo">Horario ${viejo}</em> · `}${detalle}</p></div>
              ${f && html`<button class="texto-b" type="button" onClick=${() => this.setState({ filtro: null, pagG: 0 })}>${DM[f[0]] + ' ' + rango(f[1], f[2])} ×</button>`}
              ${puesto[ab.cod] && html`<button class="texto-b" type="button" onClick=${() => this.quita(ab.cod)}>Quitar</button>`}
            </div>
            <div class="cartas-caja" ref=${this._refCartas} onMouseLeave=${() => this.sueltaMira()}>
              <ul class="cartas">${pg.parte.filter((x) => !x.t.length).map((x) => html`<li key=${x.g.id}>${carta(x)}</li>`)}</ul>
              ${pg.parte.some((x) => x.t.length) && html`
                <p class="chocan">${no.length === 1 ? '1 choca' : no.length + ' chocan'} con lo que ya tienes</p>
                <ul class="cartas">${pg.parte.filter((x) => x.t.length).map((x) => html`<li key=${x.g.id}>${carta(x)}</li>`)}</ul>`}
              <p class="fecha">${fecha}</p>
            </div>
            <${Paginas} k=${pg.k} total=${pg.total} que="grupos" ir=${(k) => this.setState({ pagG: k })} />`
          : html`<div class="guia"><p>Elige una materia y aquí salen sus grupos.</p><ul>${Object.entries(TIPO).map(([id, t]) => html`<li key=${id} class=${'k-' + id}><i aria-hidden="true"></i>${t.n}</li>`)}</ul></div>`}
        </div>`}
      </section>

      <section class="tablero" aria-label="Tu semana" ref=${this._refTablero}>
        <button class="agarre" type="button" aria-expanded=${s.plegado} aria-label=${s.plegado ? 'Mostrar las materias' : 'Ver solo el tablero'} title=${s.plegado ? 'Mostrar las materias' : 'Ver solo el tablero'}
          onClick=${() => { if (!this.sinClic) this.pliega(!s.plegado); }}
          onPointerDown=${(e) => { this.tira = e.clientY; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove=${(e) => this.tirando(e)} onPointerUp=${() => this.soltar()} onPointerCancel=${() => this.soltar()}><i aria-hidden="true"></i></button>
        <div class="tab-cab">
          <div class="tab-izq">
          <div class="cred">
            <strong>${cr}</strong><span>${cel || !s.puestas.length ? 'créditos' : 'créditos en ' + (s.puestas.length === 1 ? '1 materia' : s.puestas.length + ' materias')}</span>
            <div class="barra-c" title="La marca es la carga mínima: 10 créditos" aria-hidden="true">${porTipo.map(([t, n]) => html`<i key=${t} class=${'k-' + t} style=${'width: ' + n / Math.max(20, cr) * 100 + '%'}></i>`)}</div>
          </div>
          <div class="variantes" role="group" aria-label="Variantes del horario">
            <span class="variantes__t">Variante</span>
            ${s.variantes.map((_, i) => html`<button key=${i} class="variantes__v" type="button" aria-label=${'Variante ' + LETRAS[i]} aria-pressed=${s.v === i} onClick=${() => this.irA(i)}>${LETRAS[i]}</button>`)}
            ${s.variantes.length < C.MAX_VARIANTES && html`<button class="variantes__mas" type="button" disabled=${!s.puestas.length} aria-label="Nueva variante a partir de esta" title="Nueva variante a partir de esta" onClick=${() => this.nueva()}>${svg('mas')}${s.variantes.length === 1 && html`<span>Otra</span>`}</button>`}
            ${s.variantes.length > 1 && html`<button class="variantes__x" type="button" aria-label=${'Borrar la variante ' + LETRAS[s.v]} title=${'Borrar la variante ' + LETRAS[s.v]} onClick=${() => this.borra()}>${svg('basura')}</button>`}
          </div>
          </div>
          <div class="isla" role="status" aria-live="polite">
            <b>jarvis</b><p>${isla.txt}</p>
            ${isla.pasos && html`
              <button class="isla__p" type="button" aria-label="Anterior opción" onClick=${() => this.acomoda(s.combos.criterio, s.combos.i - 1)}>Anterior</button>
              <button class="isla__p" type="button" aria-label="Siguiente opción" onClick=${() => this.acomoda(s.combos.criterio, s.combos.i + 1)}>Siguiente</button>`}
            ${isla.accion && html`<button type="button" onClick=${isla.haz}>${isla.accion}</button>`}
            ${isla.otra && html`<button type="button" onClick=${isla.hazOtra}>${isla.otra}</button>`}
          </div>
          <div class="acciones">
            <button class="accion" type="button" disabled=${!s.puestas.length} aria-expanded=${s.menu === 'a'} onClick=${() => this.setState({ menu: s.menu === 'a' ? null : 'a' })}>${svg('mezcla')}Acomodar</button>
            <button class="accion accion--p" type="button" disabled=${!s.puestas.length} aria-expanded=${s.menu === 's'} onClick=${() => this.setState({ menu: s.menu === 's' ? null : 's' })}>${svg('lista')}<span class="lar">Lista para el SIA</span><span class="breve">Lista</span></button>
            <button class="accion accion--d" type="button" disabled=${!s.puestas.length} aria-label="Descargar el horario" title="Descargar como imagen o PDF" aria-expanded=${s.menu === 'd'} onClick=${() => this.setState({ menu: s.menu === 'd' ? null : 'd' })}>${svg('baja')}<span class="lar">Descargar</span></button>
            ${cel && s.menu && html`<button class="velo" type="button" aria-label="Cerrar" onClick=${() => this.setState({ menu: null })}></button>`}
            ${s.menu === 'a' && html`<div class="globo globo--a" role="group" aria-label="Acomodar el horario">
              ${[['hueco', 'lineas', 'Sin huecos', 'Clases pegadas y a la casa'], ['pronto', 'sol', 'Sin madrugar', 'Nada antes de las 8, si se puede'], ['dia', 'dia', 'Más días libres', 'Todo junto en pocos días'], ['campus', 'bus', 'Sin correr entre campus', 'Tiempo para el intercampus']].map(([id, icono, t, d]) => html`
                <button key=${id} type="button" onClick=${() => this.acomoda(id)}>${svg(icono)}<span><b>${t}</b><small>${d}</small></span></button>`)}
              <button class="vaciar" type="button" onClick=${() => { const previas2 = s.puestas; this.cambia([], { abierta: null, aviso: this.avisa({ txt: 'Tablero limpio.', ...this.deshacer(previas2) }) }); }}>Vaciar el tablero</button>
            </div>`}
            ${s.menu === 'd' && html`<div class="globo globo--a" role="group" aria-label="Descargar el horario">
              ${[['png', 'foto', 'Imagen', 'PNG, para el celular o el chat'], ['pdf', 'hoja', 'PDF', 'Una hoja lista para imprimir']].map(([id, icono, t, d]) => html`
                <button key=${id} type="button" onClick=${() => this.baja(id)}>${svg(icono)}<span><b>${t}</b><small>${d}</small></span></button>`)}
            </div>`}
            ${s.menu === 's' && html`<div class="globo globo--s" role="group" aria-label="Lista para el SIA">
              <div class="globo__cab"><div><h2>Lista para el SIA${s.variantes.length > 1 ? ', variante ' + LETRAS[s.v] : ''}</h2><p>Tenla a mano en tu cita: aquí no se inscribe.</p></div><button class="accion accion--p" type="button" onClick=${() => this.copia()}>${s.copiado ? 'Copiada' : 'Copiar'}</button></div>
              <ul>${s.puestas.map(([c, g]) => html`<li key=${c}><span class=${'fi k-' + POR[c].t} aria-hidden="true">${POR[c].cr}</span><b>${POR[c].n}</b><code>${c}</code><span>${C.atrasada(POR[c], oferta) && html`<em class="viejo">${oferta.periodo}</em>`}Grupo ${g}</span></li>`)}</ul>
            </div>`}
          </div>
        </div>

        <ul class="dias">${DIAS.map((n, i) => peso[i] ? html`<li key=${n} style=${'left: ' + X[i] + '%; width: ' + W[i] + '%'}>${cel || (i === 5 && !usaSab) ? DM[i] : n}${!!(s.puestas.length && i < 5 && r.libres.includes(i) && !(miraG && !miraT.length && miraG.h.some((h) => h[0] === i))) && html`<small>libre</small>`}</li>` : null)}</ul>
        <div class="cancha" ref=${this._refCancha} onClick=${(e) => { if (!cel || !s.puestas.length || this.sinClic) return; if (!s.plegado) this.pliega(true); else if (s.sel && !e.target.closest('.ficha')) this.setState({ sel: null }); }}>
          <ul class="horas" aria-hidden="true">${BLOQUES.map((h) => html`<li key=${h} style=${'top: ' + y(h) + '%; height: ' + 100 / BLOQUES.length + '%'}>${rango(h, h + 2)}</li>`)}</ul>
          ${DIAS.flatMap((_, d) => (peso[d] ? BLOQUES.map((h) => html`<i key=${d + '-' + h} class="hueco" aria-hidden="true" style=${pone(d, h, h + 2)}></i>`) : []))}
          ${opciones}
          ${fichas}
          ${r.saltos.map((x, n) => html`<span key=${'s' + n} class="salto" title=${'De ' + x.de + ' a ' + x.a + ' sin tiempo entre clases'} style=${'left:' + (X[x.d] + W[x.d]).toFixed(2) + '%;top:' + y(x.h).toFixed(2) + '%'}>${svg('bus')}</span>`)}
          ${previas}
          ${vacio && html`<div class="arranque">
            <h2>Arma tu semana</h2>
            <p>Elige una materia arriba y toca un grupo: aquí se va dibujando tu horario.</p></div>`}
        </div>
        ${pares.some(([, g]) => !g.h.length) && html`<ul class="sueltas"><li>Sin hora fija</li>${pares.filter(([, g]) => !g.h.length).map(([c, g]) => html`<li key=${c}><button class=${'k-' + POR[c].t} type="button" onClick=${() => this.abre(c)}><i aria-hidden="true"></i><span>${cel ? this.corto(c) : POR[c].n}</span> grupo ${g.id}</button></li>`)}</ul>`}
      </section>
    </div>`;
  }

  sueltaMira() { if (!this.ar && this.state.mira) this.setState({ mira: null }); }
  /* La hoja del celular sigue el dedo y, si el tirón es claro, cambia de tamaño */
  tirando(e) {
    if (this.tira === undefined) return;
    const d = e.clientY - this.tira, va = (d < 0) !== this.state.plegado;
    if (va && Math.abs(d) > 46) { this.tira = undefined; this.sinClic = true; setTimeout(() => { this.sinClic = false; }, 350); this.pliega(d < 0); }
    else this.refTablero.style.transform = 'translateY(' + (va ? d * .5 : Math.sign(d) * Math.min(10, Math.abs(d) * .15)) + 'px)';
  }
  soltar() {
    if (this.tira === undefined) return;
    this.tira = undefined; const t = this.refTablero, y = t.style.transform; t.style.transform = '';
    if (y && !this.quieto.matches) t.animate([{ transform: y }, { transform: 'none' }], { duration: 260, easing: SAL });
  }
}
