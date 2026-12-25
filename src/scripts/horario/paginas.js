// «Anterior · 2 de 9 · Siguiente»: solo se dibuja la página que se está viendo. No sale si todo cabe en una.
import { html } from 'htm/preact';

export const Paginas = ({ k, total, que, ir }) => (total < 2 ? null : html`<nav class="pag" aria-label=${'Páginas de ' + que}>
  <button type="button" aria-label="Anterior página" disabled=${k === 0} onClick=${() => ir(k - 1)}>Anterior</button>
  <span aria-live="polite">${k + 1} de ${total}</span>
  <button type="button" aria-label="Siguiente página" disabled=${k === total - 1} onClick=${() => ir(k + 1)}>Siguiente</button>
</nav>`);
