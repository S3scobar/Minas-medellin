// Cómo viajan y se guardan las materias: texto por renglones en vez de JSON, con cada profe, salón y oferta escritos una sola vez.
// Pesa la mitad en el dispositivo. Renglones: fecha, ofertas, profes, salones; luego cada materia y, con sangría, sus grupos.
const DESDE = 5.5; // la hora va en una letra: medias horas contadas desde las 5:30, hasta las 23
const letra = (n) => n.toString(36), numero = (t) => parseInt(t, 36);
const lista = (t, sep = '|') => (t ? t.split(sep) : []);
const indice = () => { const l = []; return { l, de: (v) => { const i = l.indexOf(v); return letra(i < 0 ? l.push(v) - 1 : i); } }; };
const junta = (l, sep) => l.map((v) => { if (/[\t\n]/.test(v) || (sep === '|' && String(v).includes('|'))) throw new Error(`No cabe en el formato: ${v}`); return v; }).join(sep);
const media = (h) => { const n = (h - DESDE) * 2; if (n % 1 || n < 0 || n > 35) throw new Error(`Hora fuera del formato: ${h}`); return letra(n); };

export function comprimir({ fecha, materias }) {
  const ofertas = indice(), profes = indice(), salones = indice(), filas = [];
  for (const [cod, nombre, creditos, tipo, pide, grupos, sem, al] of materias) {
    filas.push(junta([cod, nombre, creditos, tipo, junta(pide, '|'), sem ? ofertas.de(`${sem} ${al}`) : ''], '\t'));
    for (const [id, suyos, cupos, etiqueta, horas] of grupos) {
      filas.push(junta(['', id, suyos.map(profes.de).join(), cupos ?? '', etiqueta, horas.map(([d, i, f, salon, lab]) => d + media(i) + media(f) + salones.de(salon) + (lab ? '!' : '')).join()], '\t'));
    }
  }
  return [fecha, junta(ofertas.l, '|'), junta(profes.l, '|'), '|' + junta(salones.l, '|'), ...filas].join('\n');
}

export function descomprimir(texto) {
  const [fecha, o, p, s, ...filas] = texto.split('\n'), ofertas = lista(o), profes = lista(p), salones = s.slice(1).split('|'), materias = [];
  for (const fila of filas) {
    const c = fila.split('\t');
    if (c[0]) { materias.push([c[0], c[1], Number(c[2]), c[3], lista(c[4]), [], ...(c[5] ? ofertas[numero(c[5])].split(' ') : [])]); continue; }
    const horas = lista(c[5], ',').map((h) => [Number(h[0]), numero(h[1]) / 2 + DESDE, numero(h[2]) / 2 + DESDE, salones[numero(h.slice(3).replace('!', ''))], h.endsWith('!') ? 1 : 0]);
    materias.at(-1)[5].push([c[1], lista(c[2], ',').map((i) => profes[numero(i)]), c[3] === '' ? null : Number(c[3]), c[4], horas]);
  }
  return { fecha, materias };
}
