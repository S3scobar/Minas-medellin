// «Descargar»: el horario se dibuja en un canvas (imagen) y, si se pide PDF, esa misma imagen va dentro de una hoja.
// Todo pasa en el dispositivo.
import { DIAS, rango } from './calculo.js';

export const MARCA = 'by: Santiago Escobar';
const TINTA = '#0b2444', SUAVE = '#5b6b82', LINEA = '#dbe4ee', CELDA = '#eef4fa';
const TIT = "'Alfa Slab One', serif", TEX = "Barlow, sans-serif", MONO = "700 34px 'JetBrains Mono', monospace";
const AZUL = '#2fa8ff'; // el azul de la web de Sistemas
const ANCHO = 1600, MARGEN = 56, HORAS = 70, ALTO_HORA = 58, ALTO_FILA = 44;

/* La firma, con falla: dos copias corridas, unas tiras descuadradas y píxeles sueltos. Termina en x, sobre la línea y. */
function firma(ctx, x, y) {
  ctx.save();
  ctx.font = MONO;
  ctx.textAlign = 'left';
  const ancho = ctx.measureText(MARCA).width, izq = x - ancho - 16;
  const pinta = (color, dx, dy = 0) => { ctx.fillStyle = color; ctx.fillText(MARCA, izq + dx, y + dy); };
  pinta('#8fe8ff', -3, -1);
  pinta('#1450c8', 3, 1);
  pinta(AZUL, 0);
  // Tiras: se borra la franja y se vuelve a pintar corrida
  for (const [arriba, alto, dx] of [[-19, 3, 8], [-7, 2, -7]]) {
    ctx.save();
    ctx.beginPath(); ctx.rect(izq - 24, y + arriba, ancho + 48, alto); ctx.clip();
    ctx.fillStyle = '#fff'; ctx.fillRect(izq - 24, y + arriba, ancho + 48, alto);
    pinta(AZUL, dx);
    ctx.restore();
  }
  ctx.fillStyle = AZUL;
  for (const [dx, dy, w, h] of [[-30, -22, 14, 4], [-18, -8, 6, 6], [-42, 4, 22, 3], [ancho + 6, -28, 10, 4], [ancho - 70, 14, 34, 3]]) ctx.fillRect(izq + dx, y + dy, w, h);
  ctx.restore();
}

/* Qué días y horas se dibujan: lunes a viernes siempre; fin de semana y horas solo si hay clase */
export const marco = (materias) => {
  const h = materias.flatMap((m) => m.h);
  const dias = DIAS.map((_, d) => d).filter((d) => d < 5 || h.some((x) => x[0] === d));
  const desde = Math.floor(Math.min(8, ...h.map((x) => x[1])));
  const hasta = Math.ceil(Math.max(18, ...h.map((x) => x[2])));
  return { dias, desde, hasta };
};

/* Parte un texto en renglones que caben; el último se corta con puntos */
const renglones = (ctx, texto, ancho, max) => {
  const salida = [''];
  for (const p of texto.split(' ')) {
    const junto = (salida.at(-1) + ' ' + p).trim();
    if (ctx.measureText(junto).width <= ancho || !salida.at(-1)) salida[salida.length - 1] = junto;
    else salida.push(p);
  }
  const corta = salida.slice(0, max);
  if (salida.length > max) corta[max - 1] += '…';
  return corta.map((l) => { if (ctx.measureText(l).width <= ancho) return l; while (l && ctx.measureText(l + '…').width > ancho) l = l.slice(0, -1); return l + '…'; });
};

function dibuja({ carrera, periodo, creditos, materias, variante }) {
  const { dias, desde, hasta } = marco(materias);
  const arriba = 190, rejilla = (hasta - desde) * ALTO_HORA, lista = arriba + rejilla + 36;
  const lienzo = document.createElement('canvas');
  lienzo.width = ANCHO;
  lienzo.height = lista + materias.length * ALTO_FILA + 96;
  const ctx = lienzo.getContext('2d');
  const texto = (t, x, y, fuente, color = TINTA, alinea = 'left') => { ctx.font = fuente; ctx.fillStyle = color; ctx.textAlign = alinea; ctx.fillText(t, x, y); };
  const caja = (x, y, w, h, color, radio = 10) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, radio); ctx.fill(); };

  caja(0, 0, ANCHO, lienzo.height, '#fff', 0);
  texto(variante ? `Mi horario ${variante}` : 'Mi horario', MARGEN, 88, `52px ${TIT}`);
  texto(`${carrera} · Horarios ${periodo} · ${creditos} créditos`, MARGEN, 126, `500 24px ${TEX}`, SUAVE);
  firma(ctx, ANCHO - MARGEN, 88);

  const x0 = MARGEN + HORAS, w = (ANCHO - MARGEN - x0) / dias.length, y = (h) => arriba + (h - desde) * ALTO_HORA;
  dias.forEach((d, i) => {
    texto(DIAS[d], x0 + i * w + w / 2, arriba - 16, `700 22px ${TEX}`, TINTA, 'center');
    for (let h = desde; h < hasta; h++) caja(x0 + i * w + 3, y(h) + 2, w - 6, ALTO_HORA - 4, CELDA, 8);
  });
  for (let h = desde; h < hasta; h++) texto(rango(h, h + 1), x0 - 12, y(h) + ALTO_HORA / 2 + 6, `600 17px ${TEX}`, SUAVE, 'right');

  materias.forEach((m) => m.h.forEach(([d, i, f, aula, lab]) => {
    const x = x0 + dias.indexOf(d) * w + 3, alto = (f - i) * ALTO_HORA - 4, top = y(i) + 2;
    caja(x, top, w - 6, alto, m.color);
    ctx.font = `700 19px ${TEX}`;
    const nombre = renglones(ctx, m.nombre, w - 26, Math.max(1, Math.floor((alto - 30) / 22)));
    nombre.forEach((l, n) => texto(l, x + 10, top + 24 + n * 22, `700 19px ${TEX}`));
    const pie = [`Grupo ${m.grupo}`, (lab ? 'Lab ' : '') + aula].filter((t) => t.trim()).join(' · ');
    ctx.font = `500 16px ${TEX}`;
    if (alto >= 46) texto(renglones(ctx, pie, w - 26, 1)[0], x + 10, top + 24 + nombre.length * 22, `500 16px ${TEX}`);
  }));

  materias.forEach((m, n) => {
    const top = lista + n * ALTO_FILA;
    caja(MARGEN, top, ANCHO - 2 * MARGEN, 1, LINEA, 0);
    caja(MARGEN, top + 12, 20, 20, m.color, 6);
    const celda = (t, x, ancho, fuente, color) => { ctx.font = fuente; texto(renglones(ctx, t, ancho, 1)[0], x, top + 29, fuente, color); };
    celda(m.nombre, MARGEN + 34, 520, `700 20px ${TEX}`, TINTA);
    celda(m.cod, 640, 150, `500 18px ${TEX}`, SUAVE);
    celda(`Grupo ${m.grupo}`, 810, 110, `700 19px ${TEX}`, TINTA);
    celda(m.profes || 'Sin profesor asignado', 940, 420, `500 18px ${TEX}`, SUAVE);
    celda(m.h.length ? `${m.cr} créditos` : 'Sin hora fija', 1400, 144, `500 18px ${TEX}`, SUAVE);
  });
  texto('No es una inscripción: confirma grupos y cupos en el SIA.', MARGEN, lienzo.height - 36, `500 18px ${TEX}`, SUAVE);
  return lienzo;
}

const aBlob = (lienzo) => new Promise((listo, falla) => lienzo.toBlob((b) => (b ? listo(b) : falla(new Error('sin imagen'))), 'image/png'));

export async function descargar(formato, horario) {
  // El canvas no espera a las letras: hay que pedirlas antes
  await Promise.all([`52px ${TIT}`, MONO, ...[500, 600, 700].map((p) => `${p} 20px ${TEX}`)].map((f) => document.fonts.load(f)));
  let archivo = await aBlob(dibuja(horario));
  if (formato === 'pdf') {
    const { PDFDocument } = await import('pdf-lib');
    const pdf = await PDFDocument.create();
    const imagen = await pdf.embedPng(await archivo.arrayBuffer());
    // Hoja A4 horizontal o vertical según la forma de la imagen
    const [ancho, alto] = imagen.width >= imagen.height ? [842, 595] : [595, 842];
    const escala = Math.min((ancho - 40) / imagen.width, (alto - 40) / imagen.height);
    const w = imagen.width * escala, h = imagen.height * escala;
    pdf.addPage([ancho, alto]).drawImage(imagen, { x: (ancho - w) / 2, y: (alto - h) / 2, width: w, height: h });
    pdf.setTitle('Mi horario');
    pdf.setAuthor('Santiago Escobar');
    archivo = new Blob([await pdf.save()], { type: 'application/pdf' });
  }
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = `mi-horario-${horario.periodo.replaceAll(" ", "-")}${horario.variante ? `-${horario.variante}` : ''}.${formato}`;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 60000);
}
