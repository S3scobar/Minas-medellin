// Arma el archivo de una carrera a partir del catálogo universal: solo sus materias, en arreglos para que pese poco.
export function paquete(materias, plan) {
  const suyas = Object.entries(plan.materias).map(([cod, tipo]) => {
    const m = materias[cod];
    // Las que ya tienen la oferta de otro semestre llevan además cuál es y la fecha de sus cupos
    return [cod, m.nombre, m.creditos, tipo, plan.pide?.[cod] ?? m.pide, m.grupos, ...(m.sem ? [m.sem, m.al] : [])];
  });
  // La fecha que se muestra es la más vieja: no promete cupos más frescos de lo que son
  const fecha = Object.keys(plan.materias).filter((c) => !materias[c].sem).map((c) => materias[c].al).sort()[0];
  return { fecha, materias: suyas };
}
