// Pantalla para elegir la carrera. Se escribe en el build (horario.astro), para que buscadores y conexiones lentas la vean sin esperar el código.
import { Component, html } from 'htm/preact';
import { CARRERAS } from '../../data/carreras.js';
import { GRACIAS } from '../../data/gracias.js';
import { avisoOferta } from './calculo.js';
import { cuentas, textoArmados, textoConectados } from '../contador.js';
import { periodo, adelanto } from '../../data/horarios/oferta.json';

const PESTANAS = [['/', 'Inicio'], ['/carreras', 'Carreras'], ['/rutas', 'Rutas'], ['/herramientas', 'Herramientas'], ['/informacion', 'Información']];
export const barra = html`<header class="sitio">
  <a class="marca vidrio" href="/" aria-label="Minas Medellín: ir al inicio"><img src="/img/marca-barra.svg" alt="" width="107" height="50" /></a>
  <nav class="tabs vidrio" aria-label="Secciones">${PESTANAS.map(([url, n]) => html`<a key=${url} href=${url} aria-current=${url === '/herramientas' ? 'page' : undefined}>${n}</a>`)}</nav>
</header>`;

// El renglón existe desde el build, vacío, para que la página no salte cuando llegan los números
class Cuentas extends Component {
  componentDidMount() { this.oir = () => this.setState({}); addEventListener('minas:pulso', this.oir); this.oir(); }
  componentWillUnmount() { removeEventListener('minas:pulso', this.oir); }
  render() {
    const c = this.oir && cuentas();
    return html`<p class="elegir__van">${c && html`${c.armados > 0 && html`<b>${textoArmados(c.armados)}</b>`}<span>${textoConectados(c.conectados)}</span>`}</p>`;
  }
}

export const Selector = ({ ultima }) => html`<div class="jv elegir">
  ${barra}
  <main class="elegir__caja">
    <a class="volver vidrio" href="/herramientas" aria-label="Volver a Herramientas">Volver</a>
    <h1>Cuadra tu horario</h1>
    <p>Elige tu carrera y arma tu semana con los grupos y cupos del SIA.</p>
    <p class="elegir__oferta"><b>Horarios ${adelanto ?? periodo}.</b> ${adelanto ? html`Los que siguen en <em class="viejo">${periodo}</em> salen en rojo.` : avisoOferta(periodo)}</p>
    <${Cuentas} />
    <ul class="carreras">${CARRERAS.map((c) => html`<li key=${c.id}><a href=${'#' + c.id} aria-current=${c.id === ultima ? 'true' : undefined}>
      <img src=${'/img/logo-' + c.id + '.webp'} alt="" width="56" height="56" loading="lazy" decoding="async" /><span>${c.nombre}</span></a></li>`)}</ul>
    <section class="gracias" aria-labelledby="gracias">
      <h2 id="gracias">Gracias a quienes pasaron los horarios</h2>
      <ul>${GRACIAS.map((p) => html`<li key=${p.nombre}><img src=${'/img/logo-' + p.carrera + '.webp'} alt=${CARRERAS.find((c) => c.id === p.carrera).nombre} width="32" height="32" loading="lazy" decoding="async" />${p.nombre}</li>`)}</ul>
    </section>
    <p class="elegir__nota">Es para las doce ingenierías de la Facultad de Minas, en la UNAL Medellín. Buscas tus materias, escoges los grupos y ves de una si dos clases se cruzan. Puedes comparar hasta tres versiones y descargar tu horario como imagen o PDF. La inscripción se hace en el SIA.</p>
  </main>
</div>`;
