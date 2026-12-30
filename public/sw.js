/* Service worker: hace instalable la web, la deja ver sin internet y evita pedir dos veces lo mismo.
   Todo sale de la copia guardada hasta que haya un despliegue nuevo. Lo avisa /version.json, que se consulta máximo cada
   10 minutos, al recargar o al entrar a una página sin copia. Con versión nueva la copia no se borra: queda vieja, se
   cambia al volver a pedirla y mientras tanto sirve sin internet. No toca nada de otros dominios. */
const CACHE = 'minas-v1';
const VERSION = '/version.json';
const DIA = 24 * 60 * 60 * 1000;
const REVISAR = 10 * 60 * 1000;
const IMAGENES = 7 * DIA;
const OLVIDADA = 60 * DIA;
const ESPERA = 2500; // si la red está lenta, no se espera más por la versión

const conHuella = (ruta) => ruta.startsWith('/_astro/'); // su nombre cambia con el contenido: nunca queda vieja
const esImagen = (ruta) => /\.(webp|png|jpe?g|svg)$/.test(ruta);
const pasaron = (desde, ms) => Math.abs(Date.now() - desde) > ms;

// { v: versión de la web, i: versión de las imágenes, otras: si alguna vez cambiaron, revisada: cuándo se preguntó }
let estado, consulta, intento = 0;
const leer = async () => (estado ??= (await (await caches.match(VERSION))?.json()) ?? {});

function revisar() {
  intento = Date.now();
  return (consulta ??= (async () => {
    const antes = await leer(), respuesta = await fetch(VERSION, { cache: 'no-store' });
    const { v, i } = await respuesta.json();
    if (!respuesta.ok || !v || !i) return;
    estado = { v, i, otras: Boolean(antes.otras || (antes.i && antes.i !== i)), revisada: Date.now() };
    const cache = await caches.open(CACHE);
    await cache.put(VERSION, Response.json(estado));
    if (antes.v !== v) await limpiar(cache);
  })().catch(() => {}).finally(() => { consulta = null; }));
}

// Lo que lleva dos meses guardado sobra, como los archivos de versiones anteriores
async function limpiar(cache) {
  for (const clave of await cache.keys()) {
    const hora = Number((await cache.match(clave))?.headers.get('x-guardada'));
    if (hora && pasaron(hora, OLVIDADA)) await cache.delete(clave);
  }
}

// Guarda la respuesta con su versión y la hora de este dispositivo (la del servidor puede no coincidir)
async function guardar(cache, clave, respuesta, version) {
  const cabeceras = new Headers(respuesta.headers);
  for (const c of ['content-encoding', 'content-length', 'vary']) cabeceras.delete(c);
  cabeceras.set('x-guardada', Date.now());
  cabeceras.set('x-version', version ?? '');
  await cache.put(clave, new Response(await respuesta.blob(), { status: respuesta.status, headers: cabeceras }));
}

async function responder(e, clave, ruta) {
  const peticion = e.request, navega = peticion.mode === 'navigate', imagen = esImagen(ruta), huella = conHuella(ruta);
  const cache = await caches.open(CACHE), guardada = await cache.match(clave, { ignoreVary: true });
  if (huella && guardada) return guardada;

  if (!huella && !imagen) {
    const recarga = navega && ['reload', 'no-cache'].includes(peticion.cache);
    const { revisada = 0 } = await leer();
    if (recarga || (navega && !guardada) || pasaron(Math.max(revisada, intento), REVISAR)) e.waitUntil(revisar());
    if (guardada && consulta) await Promise.race([consulta, new Promise((listo) => setTimeout(listo, ESPERA))]);
  }

  // La versión se lee antes de pedir: si hay un despliegue en medio, lo guardado queda como viejo y nunca al revés
  const { v, i, otras } = await leer(), version = imagen ? i : v;
  const alDia = guardada && version && guardada.headers.get('x-version') === version
    && !(imagen && pasaron(Number(guardada.headers.get('x-guardada')), IMAGENES));
  if (alDia) return guardada;

  try {
    // no-cache: pregunta al servidor aunque el navegador tenga una copia propia; si no cambió, no se descarga
    const respuesta = await fetch(peticion, huella || (imagen && !guardada && !otras) ? {} : { cache: 'no-cache' });
    if (respuesta.status === 200 && respuesta.type === 'basic') e.waitUntil(guardar(cache, clave, respuesta.clone(), version).catch(() => {}));
    else if (huella && respuesta.status === 404) { estado.revisada = intento = 0; } // la página es de una versión anterior
    return respuesta;
  } catch (error) {
    const copia = guardada || (navega && (await cache.match('/', { ignoreVary: true })));
    if (copia) return copia;
    throw error;
  }
}

self.addEventListener('install', (e) => {
  // Con el service worker dormido, Chrome pide la página a la red por adelantado aunque haya copia: así no lo hace
  e.addRoutes?.({ condition: { requestMode: 'navigate' }, source: 'fetch-event' })?.catch(() => {});
  self.skipWaiting();
  e.waitUntil(revisar());
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  const claves = await caches.keys();
  await Promise.all(claves.filter((c) => c !== CACHE).map((c) => caches.delete(c)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', (e) => {
  const { origin, pathname } = new URL(e.request.url);
  if (e.request.method !== 'GET' || origin !== location.origin || pathname === VERSION) return;
  e.respondWith(responder(e, origin + pathname, pathname)); // sin lo que va tras «?»: es la misma página
});
