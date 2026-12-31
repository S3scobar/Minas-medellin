// Movimiento del sitio. Sin JS, o si la persona pidió reducirlo, la página se ve completa y quieta.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const $ = (s) => document.querySelector(s), $$ = (s, en = document) => [...en.querySelectorAll(s)];

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power4.out', duration: 0.9 });

  // Rueda del mouse suave; en celulares el desplazamiento sigue siendo el nativo
  const lenis = new Lenis({ lerp: 0.1, anchors: { offset: -96 }, allowNestedScroll: true, prevent: (n) => Boolean(n.closest?.('dialog')) });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  const contar = (n, scrollTrigger) => {
    const fin = Number(n.textContent.replace(/\D/g, '')), o = { v: 0 };
    gsap.to(o, { v: fin, duration: 1.3, ease: 'power3.out', scrollTrigger, onUpdate: () => { n.textContent = Math.round(o.v).toLocaleString('es-CO'); } });
  };

  if ($('[data-portada]')) {
    gsap.from('.portada__foto img', { scale: 1.1, duration: 1.6, ease: 'power3.out' });
    gsap.from('[data-logo]', { y: 40, scale: 0.95, transformOrigin: '50% 100%', duration: 1, delay: 0.1 });
    gsap.from('[data-panel]', { y: 46, duration: 1, delay: 0.24 });
    $$('[data-panel] [data-n]').forEach((n) => contar(n));
    gsap.to('.portada__foto', { yPercent: 7, ease: 'none', scrollTrigger: { trigger: '[data-portada]', start: 'top top', end: 'bottom top', scrub: 1 } });
  }
  $$('[data-px]').forEach((n) => gsap.fromTo(n, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: n.closest('section') ?? n.parentElement, start: 'top bottom', end: 'bottom top', scrub: 1 } }));

  // Solo se esconde lo que aún no se ve: nada visible parpadea al cargar
  const abajo = (n) => n.getBoundingClientRect().top > innerHeight * 0.92;
  $$('[data-rv]').filter(abajo).forEach((n) => {
    gsap.from(n, { y: 34, opacity: 0, clearProps: 'transform,opacity', scrollTrigger: { trigger: n, start: 'top 88%', once: true } });
    $$('[data-n]', n).forEach((x) => contar(x, { trigger: n, start: 'top 80%', once: true }));
  });
  $$('[data-rvs] > *').filter(abajo).forEach((n) => gsap.set(n, { y: 26, opacity: 0 }));
  ScrollTrigger.batch($$('[data-rvs] > *').filter(abajo), {
    start: 'top 92%', once: true,
    onEnter: (lote) => gsap.to(lote, { y: 0, opacity: 1, duration: 0.75, stagger: 0.06, clearProps: 'transform,opacity' }),
  });

  // Los paneles que cambian de alto mueven lo de abajo: recalcular cuando la página se quede quieta
  let espera;
  new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(() => ScrollTrigger.refresh(true), 150); }).observe(document.body);
}
