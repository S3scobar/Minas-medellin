// Al tocar un enlace del sitio, la pestaña responde de una vez y, si la página tarda, se ve su esqueleto.
const fondo = document.querySelector('.tab__fondo'), casa = fondo?.parentElement;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const limpia = (ruta) => ruta.replace(/(index)?\.html$/, '').replace(/(.)\/$/, '$1');
let esqueleto, espera, limite;

function quitar() {
  clearTimeout(espera); clearTimeout(limite);
  esqueleto?.remove();
  if (fondo && fondo.parentElement !== casa) casa.prepend(fondo);
}
function mudar(tab) {
  const a = fondo.getBoundingClientRect();
  tab.prepend(fondo);
  const b = fondo.getBoundingClientRect();
  if (quieto) return;
  fondo.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scaleX(${a.width / b.width})`, transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }],
    { duration: 280, easing: 'cubic-bezier(.77,0,.175,1)' });
}
document.addEventListener('click', (e) => {
  const enlace = e.target.closest?.('a[href]');
  if (!enlace || e.defaultPrevented || enlace.target || enlace.hasAttribute('download') || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const url = new URL(enlace.href), a = limpia(url.pathname);
  if (url.origin !== location.origin || a === limpia(location.pathname)) return;
  quitar();
  const tab = [...document.querySelectorAll('.tab')].find((t) => limpia(t.pathname) === a);
  if (fondo && tab) mudar(tab);
  espera = setTimeout(() => {
    esqueleto = Object.assign(document.createElement('div'), { className: 'transito', innerHTML: `<div class="ancho">${'<i></i>'.repeat(6)}</div>` });
    esqueleto.setAttribute('aria-hidden', 'true');
    esqueleto.dataset.a = a;
    document.body.append(esqueleto);
  }, 120);
  limite = setTimeout(quitar, 10000); // si la navegación se cancela, la página vuelve a quedar usable
});
addEventListener('pageshow', quitar); // al volver con «atrás»
