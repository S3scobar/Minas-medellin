const hola = document.getElementById('hola'), CLAVE = 'minas.hola';
let visto = false;
try { visto = sessionStorage.getItem(CLAVE) === '1'; } catch { /* modo privado */ }
// En «Cuadra tu horario» solo sale al elegir carrera: encima del tablero estorbaría
const estorba = () => document.documentElement.classList.contains('directo') || (document.getElementById('horario') && !document.querySelector('.elegir'));

function cerrar() {
  hola.classList.remove('hola--ver');
  setTimeout(() => { hola.hidden = true; }, 250);
}
if (!visto) setTimeout(() => {
  if (estorba()) return;
  hola.hidden = false;
  hola.getBoundingClientRect(); // para que la entrada se anime
  hola.classList.add('hola--ver');
}, 800);
hola.addEventListener('click', (e) => {
  if (!e.target.closest('[data-cerrar-hola]')) return;
  try { sessionStorage.setItem(CLAVE, '1'); } catch { /* modo privado */ }
  cerrar();
});
addEventListener('hashchange', () => setTimeout(() => { if (!hola.hidden && estorba()) cerrar(); }));
