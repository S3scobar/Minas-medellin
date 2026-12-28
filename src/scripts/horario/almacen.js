// Las materias se bajan una sola vez y quedan en este dispositivo (localStorage) hasta que cambie su contenido.
import { descomprimir } from '../../data/horarios/formato.js';

const CLAVE = 'minas.materias.';
const leer = (id) => { try { return localStorage.getItem(CLAVE + id); } catch { return null; } };
const partir = (t) => { const i = t.indexOf('\n'); return { version: t.slice(0, i), datos: () => descomprimir(t.slice(i + 1)) }; };

/** Lo guardado, si está al día. */
export function guardadas(id, version) {
  const t = leer(id);
  if (!t || !version || partir(t).version !== version) return null;
  try { return partir(t).datos(); } catch { return null; }
}

/** Lo guardado si está al día; si no, lo pide. Sin internet sirve también la copia vieja. */
export async function materias(id, version) {
  const listas = guardadas(id, version);
  if (listas) return listas;
  try {
    const r = await fetch(`/datos/horarios/${id}.txt`);
    if (!r.ok) throw new Error(r.status);
    const t = await r.text(), datos = partir(t).datos();
    try { localStorage.setItem(CLAVE + id, t); } catch { /* modo privado o sin espacio: se usa sin guardar */ }
    return datos;
  } catch (error) {
    const vieja = leer(id);
    if (vieja) try { return partir(vieja).datos(); } catch { /* copia dañada */ }
    throw error;
  }
}
