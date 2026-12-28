// Solo para el build: un archivo por carrera y uno de libre elección, que es el mismo para todas.
// El primer renglón es su versión, sacada del contenido: mientras no cambie, el dispositivo usa la copia que guardó.
import { createHash } from 'node:crypto';
import materias from './materias.json';
import planes from './planes.json';
import libre from './libre.json';
import { paquete } from './paquete.js';
import { comprimir } from './formato.js';

const arma = (catalogo, plan) => { const t = comprimir(paquete(catalogo, plan)); return `${createHash('sha256').update(t).digest('hex').slice(0, 8)}\n${t}`; };
export const archivos = {
  ...Object.fromEntries(Object.entries(planes).map(([carrera, plan]) => [carrera, arma(materias, plan)])),
  libre: arma(libre, { materias: Object.fromEntries(Object.keys(libre).map((cod) => [cod, 'L'])) }),
};
export const versiones = Object.fromEntries(Object.entries(archivos).map(([id, t]) => [id, t.slice(0, 8)]));
