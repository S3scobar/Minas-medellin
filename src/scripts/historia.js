// «Desde 1887»: cada año con su foto.
// En computador manda el año que va por la mitad de la pantalla, o el que se señala o se toca.
// En celular la foto y el año quedan fijos, y cada tramo que pasa por debajo trae el siguiente.
const caja = document.querySelector('[data-historia]'), lista = caja.querySelector('[data-anios]');
const anios = [...lista.children], fotos = [...caja.querySelectorAll('figure')], tramos = [...caja.querySelector('[data-tramos]').children];
const celular = matchMedia('(max-width: 860px)');
caja.classList.add('viva');

let actual = 0;
const ver = (k) => {
  if (k === actual) return;
  actual = k;
  lista.style.setProperty('--k', k);
  [anios, fotos].forEach((l) => l.forEach((n, i) => { n.classList.toggle('on', i === k); n.classList.toggle('ya', i < k); }));
};
const revisar = () => {
  const [piezas, linea] = celular.matches ? [tramos, lista.getBoundingClientRect().bottom + 1] : [anios, innerHeight / 2];
  ver(Math.max(0, piezas.findLastIndex((n) => n.getBoundingClientRect().top <= linea)));
};
// Solo se revisa con la sección a la vista
new IntersectionObserver(([e]) => {
  removeEventListener('scroll', revisar);
  if (e.isIntersecting) addEventListener('scroll', revisar, { passive: true });
  revisar();
}).observe(caja);
celular.addEventListener('change', revisar);

anios.forEach((li, k) => {
  li.addEventListener('click', () => ver(k));
  // Solo si el mouse se mueve de verdad: al bajar la página con el mouse quieto manda el desplazamiento
  li.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) ver(k); });
});
