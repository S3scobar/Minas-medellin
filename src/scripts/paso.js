// Al ir a la web de una carrera, su tarjeta crece hasta llenar la pantalla y ahí mismo se abre la web.
import { logo } from '../data/tiras.js';

const paso = document.getElementById('paso');
const [amarilla, media, final] = paso.querySelectorAll('[data-capa]');
const saludo = paso.querySelector('[data-saludo]');

document.addEventListener('click', (e) => {
  const enlace = e.target.closest('a[data-carrera]');
  if (!enlace || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  e.preventDefault();

  const { carrera, nombre, colores } = enlace.dataset, [acento, fondo] = colores.split(',');
  amarilla.style.background = 'var(--ama)'; media.style.background = acento; final.style.background = fondo;
  const sello = logo(carrera), img = saludo.querySelector('img');
  img.src = sello.src; img.style = sello.style;
  saludo.querySelector('b').textContent = nombre;
  paso.hidden = false;

  const b = (enlace.closest('.tj') || enlace).getBoundingClientRect(), W = paso.clientWidth, H = paso.clientHeight;
  const px = (n) => `${Math.max(0, n).toFixed(1)}px`;
  const desde = `inset(${px(b.top)} ${px(W - b.right)} ${px(H - b.bottom)} ${px(b.left)} round 26px)`, hasta = 'inset(0px 0px 0px 0px round 0px)';
  [amarilla, media, final].forEach((c, i) => c.animate([{ clipPath: desde }, { clipPath: hasta }], { duration: 480, delay: i * 60, easing: 'cubic-bezier(.77,0,.175,1)', fill: 'both' }));
  saludo.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 300, easing: 'cubic-bezier(.23,1,.32,1)', fill: 'both' });
  setTimeout(() => { location.href = enlace.href; }, 760);
});

// Al volver con «atrás» el navegador puede traer la página tal como quedó: hay que quitar la capa
addEventListener('pageshow', () => { paso.hidden = true; });
