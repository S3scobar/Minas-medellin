// Primero se elige la carrera; luego sale su planeador. La ruta va en el # para que «atrás» funcione en el celular.
import { hydrate } from 'preact';
import { Component, html, render } from 'htm/preact';
import { CARRERAS } from '../../data/carreras.js';
import { Planeador } from './planeador.js';
import { barra, Selector } from './selector.js';
import { guardadas, materias } from './almacen.js';
import { faltaLibre } from './calculo.js';
import { logo } from '../../data/tiras.js';
import { periodo } from '../../data/horarios/oferta.json';

const CLAVE = 'minas.horario';
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) ?? {}; } catch { return {}; } };
const escribir = (datos) => { try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* modo privado o sin espacio: se usa sin guardar */ } };
const caja = document.getElementById('horario'), raiz = document.documentElement;
// Versión de cada archivo de materias, escrita en la página al compilar
const VERSION = JSON.parse(caja.dataset.versiones ?? '{}');
const existe = (id) => CARRERAS.some((c) => c.id === id);

class App extends Component {
  constructor() {
    super();
    this.guardado = leer();
    // Los números de grupo cambian de un semestre a otro: lo armado con otra oferta no se arrastra
    if (this.guardado.periodo !== periodo) { delete this.guardado.por; this.guardado.periodo = periodo; }
    const ruta = location.hash.slice(1);
    // Quien ya eligió carrera entra directo a la suya
    if (!ruta && existe(this.guardado.carrera)) history.replaceState(null, '', '#' + this.guardado.carrera);
    const id = location.hash.slice(1), listas = existe(id) && guardadas(id, VERSION[id]);
    this.libre = guardadas('libre', VERSION.libre);
    this.state = { ruta: id, datos: listas && !this.falta(id, listas) ? { [id]: listas } : {}, fallo: null };
    this.traerLibre = async () => (this.libre ??= await materias('libre', VERSION.libre));
    this.ir = () => { this.setState({ ruta: location.hash.slice(1), fallo: null }, () => this.traer()); };
  }
  componentDidMount() { addEventListener('hashchange', this.ir); this.traer(); }
  componentWillUnmount() { removeEventListener('hashchange', this.ir); }

  // Las de libre elección se bajan solo cuando hacen falta: al abrir su pestaña, al buscar o si ya hay una puesta
  falta(id, listas) { return !this.libre && faltaLibre(listas, this.guardado.por?.[id]); }

  async traer() {
    const id = this.state.ruta;
    if (!existe(id)) return;
    if (this.guardado.carrera !== id) { this.guardado.carrera = id; escribir(this.guardado); }
    if (this.state.datos[id]) return;
    try {
      const suyas = await materias(id, VERSION[id]);
      if (this.falta(id, suyas)) await this.traerLibre();
      this.setState((s) => ({ datos: { ...s.datos, [id]: suyas }, fallo: null }));
    } catch { this.setState({ fallo: id }); }
  }

  render(_, { ruta, datos, fallo }) {
    const carrera = CARRERAS.find((c) => c.id === ruta);
    if (!carrera) return html`<${Selector} ultima=${this.guardado.carrera} />`;
    if (!datos[ruta]) return html`<div class="jv cargando">${barra}<div class="aviso-carga" role="status">
      <img ...${logo(ruta)} alt="" width="72" height="72" />
      ${fallo === ruta ? html`<p>No pude traer las materias. Revisa tu conexión.</p><button class="accion accion--p" type="button" onClick=${() => { this.setState({ fallo: null }); this.traer(); }}>Reintentar</button><a href="#elegir">Cambiar de carrera</a>` : html`<p>Trayendo las materias de ${carrera.nombre}…</p>`}
    </div></div>`;
    return html`<${Planeador} key=${ruta} carrera=${carrera} periodo=${periodo} datos=${datos[ruta]} libre=${this.libre} traerLibre=${this.traerLibre} barra=${barra} guardado=${this.guardado.por?.[ruta]}
      guardar=${(estado) => { this.guardado.por = { ...this.guardado.por, [ruta]: estado }; escribir(this.guardado); }} />`;
  }
}

// La pantalla de elegir ya viene escrita en la página (horario.astro): se aprovecha tal cual, salvo que toque ir directo a una carrera
if (raiz.classList.contains('directo')) { caja.textContent = ''; render(html`<${App} />`, caja); raiz.classList.remove('directo'); } else hydrate(html`<${App} />`, caja);
