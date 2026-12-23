/** Deja elegida una opción de un <Selector>; el fondo se desliza solo con la variable --i */
export function elegir(seg, valor) {
  seg.querySelectorAll('[data-valor]').forEach((b, i) => {
    const activo = b.dataset.valor === valor;
    b.setAttribute('aria-pressed', activo);
    if (activo) seg.style.setProperty('--i', i);
  });
}

/** Avisa al tocar una opción: alElegir(valor) */
export function alTocar(seg, alElegir) {
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-valor]');
    if (b) { elegir(seg, b.dataset.valor); alElegir(b.dataset.valor); }
  });
}
