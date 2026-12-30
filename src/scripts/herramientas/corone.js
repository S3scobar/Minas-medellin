// ¿Coroné?: la misma de la web de Sistemas. Las notas se guardan solo en este navegador (localStorage).
import { notaQueFalta } from '../calculos.js';

(() => {
  const $ = (s) => document.querySelector(s);
  const CLAVE = 'minas.corone';
  const MINIMA = 3; // nota para ganar en pregrado
  const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const filas = $('#corone-filas');
  const res = $('#corone-res');

  /* ---------- Filas ---------- */
  const leerNumero = (v) => {
    const t = String(v ?? '').trim().replace(',', '.');
    return t === '' ? null : Number(t);
  };

  function fila(pct = '', nota = '') {
    const li = document.createElement('li');
    li.className = 'corone__fila';
    li.innerHTML = `
      <span class="corone__num" aria-hidden="true"></span>
      <label class="corone__campo corone__campo--pct"><span class="solo-lector">Porcentaje</span>
        <input type="text" inputmode="decimal" autocomplete="off" placeholder="20" data-pct><b aria-hidden="true">%</b></label>
      <label class="corone__campo"><span class="solo-lector">Nota</span>
        <input type="text" inputmode="decimal" autocomplete="off" placeholder="4.0" data-nota></label>
      <button class="corone__quitar" type="button" aria-label="Quitar esta nota">×</button>`;
    li.querySelector('[data-pct]').value = pct;   // con .value: nunca entra como HTML
    li.querySelector('[data-nota]').value = nota;
    return li;
  }

  function numerar() {
    [...filas.children].forEach((li, i) => {
      li.querySelector('.corone__num').textContent = String(i + 1).padStart(2, '0');
      li.querySelectorAll('input').forEach((inp) => inp.setAttribute('aria-label', `${inp.dataset.pct !== undefined ? 'Porcentaje' : 'Nota'} de la evaluación ${i + 1}`));
    });
  }

  function datos() {
    return [...filas.children].map((li) => ({
      li, pct: leerNumero(li.querySelector('[data-pct]').value), nota: leerNumero(li.querySelector('[data-nota]').value),
    }));
  }

  /* ---------- Cálculo en vivo ---------- */
  function calcular() {
    const lista = datos();
    let peso = 0; let acumulado = 0; let error = '';
    lista.forEach(({ li, pct, nota }) => {
      const malPct = pct !== null && (!Number.isFinite(pct) || pct <= 0 || pct > 100);
      const malNota = nota !== null && (!Number.isFinite(nota) || nota < 0 || nota > 5);
      li.querySelector('[data-pct]').toggleAttribute('aria-invalid', malPct);
      li.querySelector('[data-nota]').toggleAttribute('aria-invalid', malNota);
      if (malPct) error ||= 'Cada porcentaje debe estar entre 1 y 100.';
      if (malNota) error ||= 'Las notas van de 0.0 a 5.0.';
      if (!malPct && !malNota && pct !== null && nota !== null) { peso += pct; acumulado += nota * pct / 100; }
    });
    if (peso > 100.0001) error ||= `Los porcentajes suman ${redondear(peso, 1)} %: no pueden pasar de 100 %.`;

    $('#corone-evaluado').textContent = `${redondear(peso, 1)} %`;
    $('#corone-acumulado').textContent = acumulado.toFixed(2);
    $('#corone-falta').textContent = `${redondear(Math.max(0, 100 - peso), 1)} %`;
    $('#corone-medidor').style.transform = `scaleX(${Math.min(peso, 100) / 100})`;
    res.hidden = true;
    guardar();
    return { peso, acumulado, error };
  }

  const redondear = (n, d) => Number(n.toFixed(d)).toLocaleString('es-CO', { maximumFractionDigits: d });

  /* ---------- Resultado ---------- */
  // La definitiva se aproxima a un decimal: 2.95 cuenta como 3.0
  const aproximar = (n) => Math.round(n * 10 + 1e-9) / 10;

  function resultado({ peso, acumulado }) {
    const falta = 100 - peso;
    if (falta < 0.0001) {
      const final = aproximar(acumulado);
      return final >= MINIMA - 1e-9
        ? { estado: 'bien', nota: `Final: ${final.toFixed(1)}`, texto: `¡Coronaste! Ya tienes el 100 % evaluado: ${acumulado.toFixed(2)} se aproxima a ${final.toFixed(1)}.` }
        : { estado: 'triste', nota: `Final: ${final.toFixed(1)}`, texto: `Con todo evaluado (${acumulado.toFixed(2)}) quedas por debajo de ${MINIMA.toFixed(1)}. Habla con tu docente sobre tus opciones.` };
    }
    const n = notaQueFalta({ peso, acumulado, minima: MINIMA });
    const enFalta = `en el ${redondear(falta, 1)} % que falta`;
    const queda = `Te queda el ${redondear(falta, 1)} %.`;
    if (n <= 0) return { estado: 'bien', nota: '¡Ya coronaste!', texto: `Aunque saques 0.0 ${enFalta}, pasas. Igual preséntate: suma.` };
    if (n <= 2) return { estado: 'bien', nota: `Necesitas ${n.toFixed(1)}`, texto: `${queda} Un último esfuerzo y coronas: no lo dejes ir.` };
    if (n < 4) return { estado: 'bien', nota: `Necesitas ${n.toFixed(1)}`, texto: `${queda} Ese reto no es nada para ti.` };
    if (n <= 5) return { estado: 'bien', nota: `Necesitas ${n.toFixed(1)}`, texto: `${queda} Modo leyenda activado: toca darlo todo.` };
    return { estado: 'triste', nota: `Necesitarías ${n.toFixed(1)}`, texto: `Ni con 5.0 ${enFalta} alcanza. Habla con tu docente o revisa las fechas de cancelación.` };
  }

  function ejecutar(e) {
    e?.preventDefault();
    const d = calcular();
    const err = $('#corone-error');
    if (!d.error && d.peso === 0) d.error = 'Agrega al menos una nota con su porcentaje.';
    err.hidden = !d.error;
    err.textContent = d.error || '';
    if (d.error) { filas.querySelector('[aria-invalid]')?.focus(); return; }

    const r = resultado(d);
    $('#corone-nota').textContent = r.nota;
    $('#corone-texto').textContent = r.texto;
    res.dataset.estado = r.estado;
    res.hidden = false;
    res.scrollIntoView({ behavior: reducir ? 'auto' : 'smooth', block: 'nearest' });
  }

  /* ---------- Guardar en este navegador ---------- */
  function guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({
        filas: [...filas.children].map((li) => [li.querySelector('[data-pct]').value, li.querySelector('[data-nota]').value]),
      }));
    } catch { /* modo privado */ }
  }
  function cargar() {
    let g = null;
    try { g = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch { /* nada */ }
    const lista = g?.filas?.length ? g.filas : [['', ''], ['', ''], ['', '']];
    lista.forEach(([p, n]) => filas.append(fila(p, n)));
    numerar();
    calcular();
  }

  /* ---------- Eventos ---------- */
  $('#corone-form').addEventListener('input', () => { calcular(); $('#corone-error').hidden = true; });
  $('#corone-form').addEventListener('submit', ejecutar);
  $('#corone-agregar').addEventListener('click', () => {
    const li = fila();
    filas.append(li);
    numerar();
    li.querySelector('[data-pct]').focus();
  });
  filas.addEventListener('click', (e) => {
    const b = e.target.closest('.corone__quitar');
    if (!b) return;
    const li = b.closest('li');
    if (filas.children.length === 1) { li.querySelectorAll('input').forEach((i) => { i.value = ''; }); }
    else { (li.nextElementSibling || li.previousElementSibling).querySelector('[data-pct]').focus(); li.remove(); }
    numerar();
    calcular();
  });
  // Enter en la nota de la última fila agrega otra (rápido con teclado)
  filas.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('[data-nota]') && e.target.closest('li') === filas.lastElementChild && e.target.value) {
      e.preventDefault();
      $('#corone-agregar').click();
    }
  });

  cargar();
})();
