// Pantalla para elegir la carrera. Se escribe en el build (horario.astro), para que buscadores y conexiones lentas la vean sin esperar el código.
import { Component, html } from 'htm/preact';
import { CARRERAS } from '../../data/carreras.js';
import { AQUI, FACULTADES } from '../../data/facultades.js';
import { logo } from '../../data/tiras.js';
import { GRACIAS } from '../../data/gracias.js';
import { avisoOferta } from './calculo.js';
import { cuentas, renglones } from '../contador.js';
import { periodo, adelanto } from '../../data/horarios/oferta.json';

const PESTANAS = [['/', 'Inicio'], ['/carreras', 'Carreras'], ['/rutas', 'Rutas'], ['/herramientas', 'Herramientas'], ['/informacion', 'Información']];
// Conectados y horarios armados, al lado del logo. Sale cuando llegan los números.
class Van extends Component {
  componentDidMount() { this.oir = () => this.setState({}); addEventListener('minas:pulso', this.oir); this.oir(); }
  componentWillUnmount() { removeEventListener('minas:pulso', this.oir); }
  render() {
    const c = this.oir && cuentas();
    return c && html`<p class="van vidrio">${renglones(c).map(([n, t, resto]) => html`<span key=${t}><b>${n}</b> ${t}${resto && html`<i> ${resto}</i>`}</span>`)}</p>`;
  }
}
// El mismo botón de las demás páginas; lo atiende src/scripts/instalar.js
export const BotonInstalar = () => html`<button type="button" class="boton instalar" data-instalar aria-label="Instalar esta herramienta como app"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5" /></svg><span>Instalar</span></button>`;
export const barra = html`<header class="sitio">
  <a class="marca vidrio" href="/" aria-label="Minas Medellín: ir al inicio"><img src="/img/marca-barra.svg" alt="" width="107" height="50" /></a>
  <${Van} />
  <nav class="tabs vidrio" aria-label="Secciones">${PESTANAS.map(([url, n]) => html`<a key=${url} href=${url} aria-current=${url === '/herramientas' ? 'page' : undefined}>${n}</a>`)}</nav>
  <${BotonInstalar} />
</header>`;

export const Selector = ({ ultima }) => html`<div class="jv elegir">
  ${barra}
  <main class="elegir__caja">
    <div class="elegir__cab"><a class="volver vidrio" href="/herramientas" aria-label="Volver a Herramientas">Volver</a><${Van} /><${BotonInstalar} /></div>
    <h1>Cuadra tu horario</h1>
    <p>Elige tu carrera y arma tu semana con los grupos y cupos del SIA.</p>
    <p class="elegir__oferta"><b>Horarios ${adelanto ?? periodo}.</b> ${adelanto ? html`Los que siguen en <em class="viejo">${periodo}</em> salen en rojo.` : avisoOferta(periodo)}</p>
    <ul class="carreras">${CARRERAS.map((c) => html`<li key=${c.id}><a href=${'#' + c.id} aria-current=${c.id === ultima ? 'true' : undefined}>
      <img ...${logo(c.id)} alt="" width="56" height="56" loading="lazy" decoding="async" /><span>${c.nombre}</span></a></li>`)}</ul>
    <div class="otra">
      <p>¿Eres de otra facultad?</p>
      <button type="button" class="boton" popovertarget="facultades">Escoge tu facultad</button>
    </div>
    <div class="facs" id="facultades" popover aria-labelledby="facultades-t">
      <div class="facs__cab"><h2 id="facultades-t">Escoge tu facultad</h2><button type="button" popovertarget="facultades" popovertargetaction="hide" aria-label="Cerrar">×</button></div>
      <ul>${FACULTADES.map((f) => html`<li key=${f.id}>${f.id === AQUI
        ? html`<span aria-current="true"><i style=${'background:' + f.color}></i>${f.nombre}<small>Estás aquí</small></span>`
        : html`<a href=${f.url}><i style=${'background:' + f.color}></i>${f.nombre}</a>`}</li>`)}</ul>
    </div>
    <section class="gracias" aria-labelledby="gracias">
      <h2 id="gracias">Gracias a quienes pasaron los horarios</h2>
      <ul>${GRACIAS.map((p) => html`<li key=${p.nombre}><img ...${logo(p.carrera)} alt=${CARRERAS.find((c) => c.id === p.carrera).nombre} width="32" height="32" loading="lazy" decoding="async" />${p.nombre}</li>`)}</ul>
    </section>
    <p class="elegir__nota">Es para las doce ingenierías de la Facultad de Minas, en la UNAL Medellín. Buscas tus materias, escoges los grupos y ves de una si dos clases se cruzan. Puedes comparar hasta tres versiones y descargar tu horario como imagen o PDF. La inscripción se hace en el SIA.</p>
  </main>
</div>`;
