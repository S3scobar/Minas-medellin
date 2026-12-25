// Arma el archivo de una carrera a partir del catálogo universal: solo sus materias, en arreglos para que pese poco.
export function paquete(materias, plan) {
  const suyas = Object.entries(plan.materias).map(([cod, tipo]) => {
    const m = materias[cod];
    return [cod, m.nombre, m.creditos, tipo, m.pide, m.grupos];
  });
  // La fecha que se muestra es la más vieja: no promete cupos más frescos de lo que son
  const fecha = Object.keys(plan.materias).map((c) => materias[c].al).sort()[0];
  return { fecha, materias: suyas };
}
