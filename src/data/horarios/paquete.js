// Arma el archivo de una carrera a partir del catálogo universal: solo sus materias, en arreglos para que pese poco.
export function paquete(materias, plan) {
  const suyas = Object.entries(plan.materias).map(([cod, tipo]) => {
    const m = materias[cod], sin = plan.sin?.[cod] ?? [];
    // Las que ya tienen la oferta de otro semestre llevan además cuál es y la fecha de sus cupos
    return [cod, m.nombre, m.creditos, tipo, plan.pide?.[cod] ?? m.pide, m.grupos.filter((g) => !sin.includes(g[0])), ...(m.sem ? [m.sem, m.al] : [])];
  });
  // La fecha que se muestra es la más vieja: no promete cupos más frescos de lo que son
  const fechas = (cuales) => cuales.map((c) => materias[c].al).sort()[0], todas = Object.keys(plan.materias);
  const fecha = fechas(todas.filter((c) => !materias[c].sem)) ?? fechas(todas);
  return { fecha, materias: suyas };
}
