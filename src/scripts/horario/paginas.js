// «‹ 2 de 9 ›»: solo se dibuja la página que se está viendo. No sale si todo cabe en una.
import { html } from 'htm/preact';

export const Paginas = ({ k, total, que, ir }) => (total < 2 ? null : html`<nav class="pag" aria-label=${'Páginas de ' + que}>
  <button type="button" aria-label="Página anterior" disabled=${k === 0} onClick=${() => ir(k - 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>
  <span aria-live="polite">${k + 1} de ${total}</span>
  <button type="button" aria-label="Página siguiente" disabled=${k === total - 1} onClick=${() => ir(k + 1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg></button>
</nav>`);
