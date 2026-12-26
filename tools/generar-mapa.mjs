// Genera el mapa de /rutas con datos reales de OpenStreetMap (© colaboradores de OpenStreetMap, ODbL).
//   node tools/generar-mapa.mjs
// Escribe public/img/mapa-rutas.svg (calles, río, cerro y campus) y src/data/mapa.json (puntos y recorridos por las vías).
// Las vías salen de Overpass y los recorridos de OSRM: son el camino más corto en carro, no el trazado oficial del bus.
import { writeFileSync } from 'node:fs';
import { optimize } from 'svgo';

const PUNTOS = {
  rob: [6.2740646, -75.5925541],           // portería de la Avenida 80
  vol: [6.2604086, -75.5772653],           // junto a la estación EnCicla del campus
  rio: [6.2635892, -75.5746986],           // portería del campus
  hospital: [6.2638788, -75.5633677],
  suramericana: [6.2534, -75.5823],        // en las estaciones, el acceso desde la calle
  caribe: [6.2783, -75.57],
};
const TRAMOS = ['rob-vol', 'vol-rob', 'rio-vol', 'hospital-rio', 'vol-hospital', 'vol-suramericana', 'vol-caribe'];
const CAJA = [6.24, -75.604, 6.29, -75.515];   // sur, oeste, norte, este
const CAMPUS = [140270484, 140265866, 472420692, 140267859], CERRO = 28565409;

// Proyección: 250 unidades por kilómetro, con Robledo en (80, 75)
const KM = 250, LAT = 110.574, LON = 111.32 * Math.cos((6.265 * Math.PI) / 180);
const xy = ([lat, lon]) => [80 + (lon - PUNTOS.rob[1]) * LON * KM, 75 - (lat - PUNTOS.rob[0]) * LAT * KM];
const [x0, y1] = xy([CAJA[0], CAJA[1]]), [x1, y0] = xy([CAJA[2], CAJA[3]]);

// Douglas-Peucker: quita los puntos que no cambian la forma
function simplificar(p, tol) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p.at(-1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
  let max = 0, corte = 0;
  p.forEach((q, i) => {
    const d = l ? Math.abs(dy * (q[0] - a[0]) - dx * (q[1] - a[1])) / l : Math.hypot(q[0] - a[0], q[1] - a[1]);
    if (d > max) [max, corte] = [d, i];
  });
  return max <= tol ? [a, b] : [...simplificar(p.slice(0, corte + 1), tol).slice(0, -1), ...simplificar(p.slice(corte), tol)];
}
const num = (n) => String(Number(n.toFixed(1)));
const trazo = (p, tol = 0.8, f = num) => `M${simplificar(p, tol).map((q) => q.map(f).join(' ')).join('L')}`;
const linea = (via) => via.geometry.map((g) => xy([g.lat, g.lon]));
// Une vías que comparten extremo, para que el archivo pese menos y las esquinas queden limpias
function unir(lineas) {
  const k = (p) => p.map((n) => n.toFixed(2)).join(), libres = new Set(lineas), porInicio = new Map();
  lineas.forEach((l) => porInicio.set(k(l[0]), [...(porInicio.get(k(l[0])) || []), l]));
  return lineas.flatMap((l) => {
    if (!libres.delete(l)) return [];
    const total = [...l];
    for (let s; (s = (porInicio.get(k(total.at(-1))) || []).find((o) => libres.has(o)));) { libres.delete(s); total.push(...s.slice(1)); }
    return [total];
  });
}
const enCaja = (l) => l.some(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1);

async function pedir(url, opciones) {
  const r = await fetch(url, { ...opciones, headers: { 'User-Agent': 'generar-mapa/1.0' } });
  if (!r.ok) throw new Error(`${r.status} en ${new URL(url).host}`);
  return r.json();
}
const consulta = `[out:json][timeout:90][bbox:${CAJA}];(
way[highway~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified)(_link)?$"];
way[railway=subway];way[natural=water][water=river];relation[natural=water][water=river];
way[leisure=park];way(id:${CAMPUS});way(id:${CERRO});way(365335199);way(365494467););out geom;`;
const { elements } = await pedir('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: consulta }) });
const vias = elements.filter((e) => e.type === 'way'), t = (v) => v.tags || {};
const calles = (re, tol) => unir(vias.filter((v) => re.test(t(v).highway) && t(v).tunnel !== 'yes').map(linea)).filter(enCaja).map((l) => trazo(l, tol, Math.round)).join('');
const areas = (f, tol) => vias.filter(f).map((v) => `${trazo(linea(v), tol)}Z`).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x0, y0, x1 - x0, y1 - y0].map(num).join(' ')}" fill="none" stroke-linejoin="round" stroke-linecap="round">
<!--! © colaboradores de OpenStreetMap (ODbL). Generado con tools/generar-mapa.mjs -->
<path fill="#d6dfd8" d="${areas((v) => t(v).leisure === 'park' && v.id !== CERRO)}"/>
<path fill="#bfcdc3" d="${areas((v) => v.id === CERRO, 0.4)}"/>
<path fill="#c7d6de" d="${areas((v) => [365335199, 365494467].includes(v.id), 0.4)}"/>
<path fill="#f6e3b4" d="${areas((v) => CAMPUS.includes(v.id), 0.4)}"/>
<path stroke="#eff2f1" stroke-width="1.6" d="${calles(/^(residential|unclassified)/, 1.6)}"/>
<path stroke="#fff" stroke-width="3.2" d="${calles(/^(secondary|tertiary)/)}"/>
<path stroke="#fff" stroke-width="5" d="${calles(/^(motorway|trunk|primary)/)}"/>
<path stroke="#a9b2b8" stroke-width="2" stroke-dasharray="7 5" d="${unir(vias.filter((v) => t(v).railway === 'subway' && !t(v).service).map(linea)).filter(enCaja).map((l) => trazo(l)).join('')}"/>
</svg>
`;

const tramos = {};
for (const id of TRAMOS) {
  const ruta = id.split('-').map((p) => `${PUNTOS[p][1]},${PUNTOS[p][0]}`).join(';');
  const { routes: [r] } = await pedir(`https://router.project-osrm.org/route/v1/driving/${ruta}?overview=full&geometries=geojson`);
  const [a, b] = id.split('-').map((p) => xy(PUNTOS[p]));
  tramos[id] = trazo([a, ...r.geometry.coordinates.map(([lon, lat]) => xy([lat, lon])), b], 0.7);
  console.log(id, `${(r.distance / 1000).toFixed(1)} km`);
}
const puntos = Object.fromEntries(Object.entries(PUNTOS).map(([id, p]) => [id, xy(p).map((n) => Number(n.toFixed(1)))]));
const fondo = Object.fromEntries(Object.entries({ x: x0, y: y0, width: x1 - x0, height: y1 - y0 }).map(([k, n]) => [k, Number(n.toFixed(1))]));
const liviano = optimize(svg, { multipass: true }).data; // conserva la atribución por el «!»
writeFileSync(new URL('../public/img/mapa-rutas.svg', import.meta.url), liviano);
writeFileSync(new URL('../src/data/mapa.json', import.meta.url), `${JSON.stringify({ fondo, puntos, tramos }, null, 2)}\n`);
console.log(`mapa-rutas.svg: ${(liviano.length / 1024).toFixed(0)} KB`);
