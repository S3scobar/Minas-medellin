// Un archivo por carrera, generado al compilar: el navegador baja solo el de la carrera elegida.
import materias from '../../../data/horarios/materias.json';
import planes from '../../../data/horarios/planes.json';
import { paquete } from '../../../data/horarios/paquete.js';

export const getStaticPaths = () => Object.keys(planes).map((carrera) => ({ params: { carrera } }));
export const GET = ({ params }) => new Response(JSON.stringify(paquete(materias, planes[params.carrera])), { headers: { 'Content-Type': 'application/json' } });
