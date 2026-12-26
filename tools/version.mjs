// Al terminar el build: deja sw.js liviano y escribe /version.json, con lo que el service worker sabe si hay algo nuevo.
// La versión sale del contenido y no del commit: un despliegue que no cambia la web no obliga a nadie a descargar nada.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { minifySync } from 'rolldown/utils';

const IMAGEN = /\.(webp|png|jpe?g|svg)$/; // la misma regla de public/sw.js

export function versionDe(carpeta) {
  const web = createHash('sha256'), imagenes = createHash('sha256');
  const rutas = readdirSync(carpeta, { recursive: true }).map((f) => join(carpeta, f)).filter((f) => statSync(f).isFile())
    .map((f) => relative(carpeta, f).split(sep).join('/')).filter((f) => f !== 'version.json' && f !== 'sw.js').sort();
  for (const ruta of rutas) (IMAGEN.test(ruta) ? imagenes : web).update(ruta).update('\0').update(readFileSync(join(carpeta, ruta))).update('\0');
  return { v: web.digest('hex').slice(0, 10), i: imagenes.digest('hex').slice(0, 10) };
}

// Sin renombrar lo global y conservando los comentarios de autoría (/*! … */, @license, @preserve)
export function minificar(nombre, codigo) {
  const { code, errors } = minifySync(nombre, codigo, { module: false, mangle: { toplevel: false }, codegen: { legalComments: 'inline' } });
  if (errors.length) throw new Error(`No se pudo minificar ${nombre}: ${errors[0].message}`);
  return code;
}

export default () => ({
  name: 'version',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const carpeta = fileURLToPath(dir), sw = join(carpeta, 'sw.js');
      writeFileSync(sw, minificar('sw.js', readFileSync(sw, 'utf8')));
      writeFileSync(join(carpeta, 'version.json'), JSON.stringify(versionDe(carpeta)));
    },
  },
});
