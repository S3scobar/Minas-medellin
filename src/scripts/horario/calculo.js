// Cuentas de «Cuadra tu horario»: sin DOM, para poder probarlas.
// Un grupo es { id, p: profes, cupos, eti, h: [[día 0=lunes, inicio, fin, aula, lab]] }.
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
export const DM = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const HI = 6;

export const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const coincide = (m, q) => norm(m.n).includes(q) || m.cod.toLowerCase().includes(q) || m.g.some((g) => g.p.some((p) => norm(p).includes(q)));
export const hora = (x) => (x % 1 ? Math.floor(x) + ':30' : String(x));
export const rango = (i, f) => hora(i) + '–' + hora(f);
export const une = (l) => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]);
export const cuantas = (x) => (x === 1 ? '1 hora' : hora(x).replace(':30', ',5') + ' horas');
export const campus = (a) => (!a || /^virtual/i.test(a) ? null : /^M/i.test(a) ? 'Robledo' : /^0[34]-/.test(a) ? 'El Río' : 'El Volador');
export const mayus = (s) => s[0].toUpperCase() + s.slice(1);
export const topan = (a, b) => a.some(([d, i, f]) => b.some(([e, j, k]) => d === e && i < k && j < f));
/* Hasta qué hora llega el tablero: 8 p. m., o más si alguna clase sale después (siempre en bloques de 2) */
export const hastaQueHora = (grupos) => Math.max(20, ...grupos.flatMap((g) => g.h.map((x) => Math.ceil(x[2] / 2) * 2)));

export const franjas = (h, t = []) => {
  const m = [];
  h.forEach(([d, i, f, , lab]) => { const k = i + '-' + f + '-' + lab; let c = m.find((x) => x.k === k); if (!c) m.push(c = { k, i, f, lab, d: [] }); c.d.push(d); });
  return m.sort((a, b) => a.lab - b.lab).map((c) => ({ d: (c.lab ? 'Lab ' : '') + (c.d.length === 1 && !c.lab && m.length === 1 ? DIAS[c.d[0]] : une(c.d.map((d) => (c.lab ? DM[d].toLowerCase() : DM[d])))), h: rango(c.i, c.f), x: t.some((x) => c.d.includes(x.d) && x.i < c.f && c.i < x.f) ? 'topa' : '' }));
};

/* Qué tan buena es una semana. pares = [[cod, grupo]] */
export const medir = (pares) => {
  const dias = DIAS.map(() => []);
  pares.forEach(([cod, g]) => g.h.forEach(([d, i, f, a]) => dias[d].push({ d, i, f, a, cod })));
  const r = { hueco: 0, mayor: null, seis: 0, pronto: 0, con: 0, saltos: [], libres: [] };
  dias.forEach((l, d) => {
    if (!l.length) { if (d < 5) r.libres.push(d); return; }
    r.con++; l.sort((a, b) => a.i - b.i);
    if (l[0].i <= 6) r.seis++;
    if (l[0].i < 8) r.pronto++;
    for (let k = 1; k < l.length; k++) {
      const g = l[k].i - l[k - 1].f, a = campus(l[k - 1].a), b = campus(l[k].a);
      if (g > 0 && !(l[k - 1].f === 12 && l[k].i === 14)) { r.hueco += g; if (!r.mayor || g > r.mayor.g) r.mayor = { g, d, i: l[k - 1].f, f: l[k].i }; }
      if (g <= 0 && a && b && a !== b) r.saltos.push({ d, h: l[k].i, de: a, a: b });
    }
  });
  return r;
};

export const PESO = {
  hueco: (m) => m.hueco * 10 + m.con * 4 + m.saltos.length * 5 + m.seis * 3,
  pronto: (m) => m.seis * 40 + m.pronto * 25 + m.hueco * 3 + m.saltos.length * 3 + m.con,
  dia: (m) => m.con * 40 + m.hueco * 3 + m.saltos.length * 3 + m.seis * 2,
  campus: (m) => m.saltos.length * 40 + m.hueco * 4 + m.con * 3 + m.seis * 2,
};

/* Prueba grupos hasta encontrar las mejores semanas sin choques. por = { cod: materia } */
export const combinar = (por, cods, criterio) => {
  const fijas = [], libres = [];
  cods.forEach((c) => {
    const conHora = por[c].g.filter((g) => g.h.length && g.eti !== 'Solo repitentes');
    if (!conHora.length) { if (por[c].g[0]) fijas.push([c, por[c].g[0]]); return; }
    const abiertas = conHora.filter((g) => g.cupos > 0), vistos = {};
    (abiertas.length ? abiertas : conHora).forEach((g) => { const k = JSON.stringify(g.h.map((x) => x.slice(0, 3))); if (!vistos[k] || vistos[k].cupos < g.cupos) vistos[k] = g; });
    libres.push([c, Object.values(vistos)]);
  });
  libres.sort((a, b) => a[1].length - b[1].length);
  const salen = []; let nodos = 0;
  const baja = (k, va) => {
    if (nodos++ > 60000) return; // shortcut: tope de pruebas; con decenas de grupos por materia puede no ver la mejor
    if (k === libres.length) { const m = medir(va); salen.push({ va: va.concat(fijas), p: PESO[criterio](m), m }); return; }
    libres[k][1].forEach((g) => { if (!va.some(([, o]) => topan(o.h, g.h))) baja(k + 1, va.concat([[libres[k][0], g]])); });
  };
  baja(0, []);
  return salen.sort((a, b) => a.p - b.p).slice(0, 60);
};

export const cuenta = (m, max = 3) => {
  const p = [], l = m.libres.filter((d) => d !== 0);
  if (l.length) p.push(l.length > 1 ? une(l.map((d) => DIAS[d].toLowerCase())) + ' libres' : DIAS[l[0]].toLowerCase() + ' libre');
  p.push(m.hueco ? cuantas(m.hueco) + ' de hueco' : 'sin huecos');
  if (p.length < max && !m.seis) p.push('sin clase de 6');
  return une(p);
};

/* Lo que llega por la red, en objetos cómodos de usar */
export const abrir = (p) => p.materias.map(([cod, n, cr, t, pide, g, sem, al]) => ({ cod, n, cr, t, pide, sem, al, g: g.map(([id, pr, cupos, eti, h]) => ({ id, p: pr, cupos, eti, h })) }));

/* ¿Hace falta bajar las de libre elección para mostrar lo guardado? Sí, si hay puesta alguna que no es del plan */
export const faltaLibre = ({ materias }, g) => !!g && (g.comp === 'libre' || [...(g.variantes ?? []), g.puestas ?? []].flat().some((p) => Array.isArray(p) && !materias.some(([cod]) => cod === p[0])));

export const pagina = (lista, n, tam) => {
  const total = Math.max(1, Math.ceil(lista.length / tam)), k = Math.min(Math.max(0, n), total - 1);
  return { k, total, parte: lista.slice(k * tam, k * tam + tam) };
};

/* Al llegar la oferta de otro semestre, el grupo 1 ya no es el mismo grupo 1: lo elegido antes de eso no vale.
   nuevas = materias que ya tenían la oferta nueva cuando se guardó */
export const renovada = (m, nuevas = []) => !!m?.sem && !nuevas.includes(m.cod);

/* Lo guardado puede ser viejo: solo queda lo que todavía existe en el catálogo */
export const vigentes = (por, puestas, nuevas) => (Array.isArray(puestas) ? puestas : []).filter((p, i, l) => Array.isArray(p) && por[p[0]]?.g.some((g) => g.id === p[1]) && !renovada(por[p[0]], nuevas) && l.findIndex((o) => o?.[0] === p[0]) === i);

/* Hasta tres semanas distintas por carrera. Lo guardado antes de las variantes solo trae «puestas»: esa es la A */
export const MAX_VARIANTES = 3;
export const variantes = (por, g = {}) => {
  const lista = (Array.isArray(g.variantes) && g.variantes.length ? g.variantes : [g.puestas]).slice(0, MAX_VARIANTES).map((p) => vigentes(por, p, g.nuevas ?? []));
  return { lista, v: lista[g.v] ? g.v : 0 };
};

/* El semestre que sigue: 2026-2, 2027-1, 2027-2 */
export const siguiente = (periodo) => { const [a, s] = periodo.split('-').map(Number); return s === 1 ? `${a}-2` : `${a + 1}-1`; };
export const avisoOferta = (periodo) => `Los de ${siguiente(periodo)} se cargarán cuando estén disponibles.`;
/* Mientras llega completa la oferta nueva, el semestre viejo de una materia que todavía no la tiene */
export const atrasada = (m, { periodo, adelanto }) => (adelanto && !m.sem && m.g.length ? periodo : null);
/* Semestres de las materias elegidas, sin repetir y en orden */
export const semestres = (materias, periodo) => [...new Set(materias.map((m) => m.sem ?? periodo))].sort();
