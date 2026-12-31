// Prepara las imágenes livianas a partir de las grandes de public/img. Se corre a mano al cambiar una foto, un logo o su orden:
//
//   node tools/imagenes.mjs
//
// - Tiras: varias imágenes pegadas en una sola, para pedir una y no doce. Cada <img> muestra su pedazo con object-position
//   (las posiciones quedan en src/data/tiras.js).
// - public/img/m: las fotos del inicio al tamaño en que se ven. Las grandes solo se piden al ampliarlas en el visor.
import { createHash } from 'node:crypto';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { CARRERAS } from '../src/data/carreras.js';
import { FOTOS } from '../src/data/fotos.js';

const IMG = 'public/img/';
const de = (nombre) => `${IMG}${nombre}.webp`;
const informe = (archivo) => console.log(archivo.padEnd(34), Math.round(statSync(archivo).size / 1024), 'KB');

async function tira(nombre, ids, alto, calidad, orilla) {
  const partes = await Promise.all(ids.map(async ([id, archivo]) => ({ id, ...(await sharp(de(archivo)).resize({ height: alto }).png().toBuffer({ resolveWithObject: true })) })));
  const total = partes.reduce((s, p) => s + p.info.width, 0), donde = {};
  let x = 0;
  const capas = partes.map((p) => {
    // La orilla que no se muestra evita que se asome la imagen de al lado
    const ancho = p.info.width - 2 * orilla;
    donde[p.id] = [Number(((100 * (x + orilla)) / (total - ancho)).toFixed(4)), Number((ancho / alto).toFixed(4))];
    const capa = { input: p.data, left: x, top: 0 };
    x += p.info.width;
    return capa;
  });
  const datos = await sharp({ create: { width: total, height: alto, channels: 4, background: '#0000' } }).composite(capas).webp({ quality: calidad, alphaQuality: 90, effort: 6 }).toBuffer();
  writeFileSync(de(nombre), datos);
  informe(de(nombre));
  // La huella en la dirección evita mezclar una tira vieja con posiciones nuevas
  return { src: `/img/${nombre}.webp?v=${createHash('sha256').update(datos).digest('hex').slice(0, 8)}`, donde };
}

async function liviana(archivo, salida, { recorte, ...medida }, calidad) {
  const foto = sharp(de(archivo));
  if (recorte) foto.extract(recorte);
  await foto.resize({ ...medida, withoutEnlargement: true }).webp({ quality: calidad, effort: 6 }).toFile(de(`m/${salida}`));
  informe(de(`m/${salida}`));
}

mkdirSync(`${IMG}m`, { recursive: true });
const app = ['rutas', 'herramientas', 'inicio'];
const mitad = 8; // las dos cintas de la galería
const tiras = {
  LOGOS: await tira('tira-logos', CARRERAS.map((c) => [c.id, `logo-${c.id}`]), 272, 80, 0),
  APP: await tira('tira-app', app.map((p) => [p, `app/pantalla-${p}`]), 860, 72, 0),
  FOTOS_1: await tira('tira-fotos-1', FOTOS.slice(0, mitad).map((f) => [f.archivo, f.archivo]), 380, 62, 1),
  FOTOS_2: await tira('tira-fotos-2', FOTOS.slice(mitad).map((f) => [f.archivo, f.archivo]), 380, 62, 1),
};
writeFileSync('src/data/tiras.js', `// Lo escribe tools/imagenes.mjs: en qué parte de cada tira está cada imagen [posición en %, ancho entre alto]
${Object.entries(tiras).map(([n, t]) => `const ${n} = ${JSON.stringify(t)};`).join('\n')}

const parte = ({ src, donde }) => (id) => ({ src, style: \`object-fit:cover;object-position:\${donde[id][0]}% 50%;aspect-ratio:\${donde[id][1]}\` });
/** src y style de un <img> que muestra solo su pedazo de la tira. */
export const logo = parte(LOGOS);
export const pantalla = parte(APP);
export const foto = parte(FOTOS_1);
export const foto2 = parte(FOTOS_2);
`);

for (const f of ['g-clase', 'g-cupula', 'h-plaza', 's-grupo', 'g-1887', 'a-estacion', 'a-ospina', 'h-arco', 'a-m3', 'g-lab', 'a-mural']) await liviana(f, f, { width: 800 }, 66);
// En el celular solo se ve una franja vertical de estas dos: se recorta lo que nunca aparece
await liviana('h-arco', 'h-arco-alto', { recorte: { left: 171, top: 0, width: 560, height: 800 } }, 70);
await liviana('h-aerea', 'h-aerea-alto', { recorte: { left: 500, top: 0, width: 800, height: 1013 }, width: 640 }, 55);
await liviana('h-aerea', 'h-aerea', { width: 1500 }, 60);
