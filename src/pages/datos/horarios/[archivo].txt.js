// Las materias de cada carrera y las de libre elección, generadas al compilar. El navegador baja solo las que necesita.
import { archivos } from '../../../data/horarios/archivos.js';

export const getStaticPaths = () => Object.keys(archivos).map((archivo) => ({ params: { archivo } }));
export const GET = ({ params }) => new Response(archivos[params.archivo], { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
