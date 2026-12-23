/* Service worker: hace instalable la web y deja ver lo último guardado sin internet. Mismo método que la web de Sistemas:
   lo pedido hace menos de 5 minutos sale de la copia; lo demás va a la red y, si no hay, se usa la última copia.
   Al recargar se pide todo de nuevo. No toca nada de otros dominios. */
const CACHE = 'minas-v1';
const RECIENTE = 5 * 60 * 1000;
let recargadoEn = 0;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const claves = await caches.keys();
  await Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c)));
  await self.clients.claim();
})()));

// Guarda la respuesta con la hora de este dispositivo (la del servidor puede no coincidir)
async function guardar(peticion, respuesta) {
  const cabeceras = new Headers(respuesta.headers);
  cabeceras.delete('content-encoding');
  cabeceras.delete('content-length');
  cabeceras.set('x-guardada', Date.now());
  const cuerpo = await respuesta.blob();
  await (await caches.open(CACHE)).put(peticion, new Response(cuerpo, { status: respuesta.status, headers: cabeceras }));
}

self.addEventListener('fetch', (e) => {
  const peticion = e.request;
  if (peticion.method !== 'GET' || new URL(peticion.url).origin !== location.origin) return;
  if (peticion.mode === 'navigate' && ['reload', 'no-cache'].includes(peticion.cache)) recargadoEn = Date.now();

  e.respondWith((async () => {
    const guardada = await caches.match(peticion);
    const hora = Number(guardada?.headers.get('x-guardada'));
    if (hora > recargadoEn && Date.now() - hora < RECIENTE) return guardada;
    try {
      const respuesta = await fetch(peticion);
      if (respuesta.status === 200 && respuesta.type === 'basic') e.waitUntil(guardar(peticion, respuesta.clone()).catch(() => {}));
      return respuesta;
    } catch (error) {
      const copia = guardada || (await caches.match(peticion, { ignoreSearch: true })) || (peticion.mode === 'navigate' && (await caches.match('/')));
      if (copia) return copia;
      throw error;
    }
  })());
});
