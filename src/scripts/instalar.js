// Instalar la web como app: el navegador lo hace solo donde se puede (Android, Chrome y Edge) y donde no, se abre el paso a paso.
import { equipoDe } from './calculos.js';
import { alTocar, elegir } from './selector.js';

const ventana = document.getElementById('instalar'), seg = ventana.querySelector('[data-seg]'), casa = document.documentElement;
const mio = equipoDe({ ua: navigator.userAgent, plataforma: navigator.platform, toques: navigator.maxTouchPoints });
const pestana = { android: 'android', pc: 'pc' }[mio] ?? (mio === 'en-app' && /Android/.test(navigator.userAgent) ? 'android' : 'iphone');
const CLAVE = ventana.dataset.clave;
let oferta; // la que manda el navegador cuando puede instalar por su cuenta

function marcar(si) {
  casa.toggleAttribute('data-instalada', si);
  try { if (si) localStorage.setItem(CLAVE, '1'); else localStorage.removeItem(CLAVE); } catch { /* modo privado */ }
}
try { casa.toggleAttribute('data-instalada', localStorage.getItem(CLAVE) === '1'); } catch { /* modo privado */ }
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); oferta = e; marcar(false); }); // si la ofrece, es que no está instalada
addEventListener('appinstalled', () => { oferta = null; marcar(true); });

const ver = (cual) => ventana.querySelectorAll('[data-pasos]').forEach((n) => { n.hidden = !n.dataset.pasos.split(' ').includes(cual); });
alTocar(seg, (v) => ver(v === pestana ? mio : v));

document.addEventListener('click', async (e) => {
  if (!e.target.closest('button[data-instalar], [data-instalar] button')) return;
  if (oferta) {
    const evento = oferta;
    oferta = null; // cada oferta sirve una sola vez
    try { await evento.prompt(); return; } catch { /* no se dejó: se explica cómo */ }
  }
  elegir(seg, pestana);
  ver(mio);
  ventana.showModal();
});
ventana.addEventListener('click', (e) => { if (e.target === ventana || e.target.closest('[data-cerrar]')) ventana.close(); });
document.getElementById('instalar-copiar').addEventListener('click', async (e) => {
  const texto = e.currentTarget.querySelector('span');
  try { await navigator.clipboard.writeText(location.origin + ventana.dataset.ruta); texto.textContent = 'Enlace copiado'; } catch { texto.textContent = location.host; }
});

if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js', { updateViaCache: 'all' }).catch(() => {}));
