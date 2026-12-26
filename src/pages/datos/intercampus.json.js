// Los mismos horarios de /rutas, para que las otras webs (y sus chats) los lean
import datos from '../../data/intercampus.json';
export const GET = () => new Response(JSON.stringify(datos), { headers: { 'content-type': 'application/json; charset=utf-8' } });
