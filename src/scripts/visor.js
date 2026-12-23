const visor = document.getElementById('visor'), img = document.getElementById('visor-img');
let fotos = [], actual = 0;

function mostrar(i, animar) {
  actual = (i + fotos.length) % fotos.length;
  const { foto, texto } = fotos[actual];
  img.src = `/img/${foto}.webp`; img.alt = texto;
  document.getElementById('visor-t').textContent = texto;
  document.getElementById('visor-n').textContent = `${actual + 1} de ${fotos.length}`;
  if (animar) img.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 200, easing: 'ease' });
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.hasAttribute('data-cerrar')) return b.closest('dialog').close();
  if (b.id === 'ver-todas') return document.getElementById('todas').showModal();
  if (b.dataset.pasar) return mostrar(actual + Number(b.dataset.pasar), true);
  const galeria = b.dataset.foto && b.closest('[data-galeria]');
  if (!galeria) return;
  // Las filas que se mueven repiten las fotos: la lista completa y en orden es la que tiene data-lista
  const lista = document.querySelector(`[data-galeria="${galeria.dataset.galeria}"][data-lista]`);
  fotos = [...lista.querySelectorAll('[data-foto]')].map((n) => ({ foto: n.dataset.foto, texto: n.getAttribute('aria-label').replace('Ampliar: ', '') }));
  mostrar(fotos.findIndex((f) => f.foto === b.dataset.foto));
  visor.showModal();
});

visor.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') mostrar(actual + 1);
  if (e.key === 'ArrowLeft') mostrar(actual - 1);
});

// En celular se pasa con el dedo
let x0 = 0;
img.parentElement.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
img.parentElement.addEventListener('pointerup', (e) => { const d = e.clientX - x0; if (Math.abs(d) > 40) mostrar(actual + (d < 0 ? 1 : -1), true); });
