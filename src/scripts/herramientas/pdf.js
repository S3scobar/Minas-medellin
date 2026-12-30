// Herramientas PDF: una tarjeta con tres modos. «Unir» es una vista; «Imagen a PDF» y «PDF a imagen» comparten la otra.
import './unir-pdf.js';
import './imagen-pdf.js';

const CLAVE = 'minas.pdf';
const tarjeta = document.querySelector('#pdf');
const radios = [...tarjeta.querySelectorAll('input[name="pdf-modo"]')];
const ENLACES = { '#unir-pdf': 'unir', '#imagen-pdf': 'a-pdf' };   // direcciones de cuando eran dos tarjetas

function mostrar() {
  const modo = radios.find((r) => r.checked).value;
  tarjeta.querySelectorAll('[data-vista]').forEach((v) => { v.hidden = (v.dataset.vista === 'unir') !== (modo === 'unir'); });
  try { localStorage.setItem(CLAVE, modo); } catch { /* modo privado */ }
}
function elegir(modo) {
  const r = radios.find((x) => x.value === modo) ?? radios[0];
  r.checked = true;
  r.dispatchEvent(new Event('change'));
}
radios.forEach((r) => r.addEventListener('change', mostrar));
addEventListener('hashchange', () => { if (ENLACES[location.hash]) elegir(ENLACES[location.hash]); });

let guardado = null;
try { guardado = localStorage.getItem(CLAVE); } catch { /* modo privado */ }
elegir(ENLACES[location.hash] ?? guardado);
