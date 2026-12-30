/* Service worker: hace instalable la web, la deja ver sin internet y evita pedir dos veces lo mismo.
   Todo sale de la copia guardada hasta que ese archivo cambie. Lo avisa /version.json, que trae la huella de cada archivo y
   se consulta máximo cada 3 horas, al recargar o al entrar a una página sin copia. Tras un despliegue solo se pide lo que
   cambió; la copia vieja no se borra y mientras tanto sirve sin internet. No toca nada de otros dominios. */
const CACHE = 'minas-v1';
const VERSION = '/version.json';
const DIA = 24 * 60 * 60 * 1000;
const REVISAR = 3 * 60 * 60 * 1000;
const OLVIDADA = 60 * DIA;
const ESPERA = 2500; // si la red está lenta, no se espera más por la versión

const conHuella = (ruta) => ruta.startsWith('/_astro/'); // su nombre cambia con el contenido: nunca queda vieja
const esImagen = (ruta) => /\.(webp|png|jpe?g|svg)$/.test(ruta);
const pasaron = (desde, ms) => Math.abs(Date.now() - desde) > ms;

// { v: versión de la web, a: huella de cada archivo, otras: imágenes que han cambiado, revisada: cuándo se preguntó }
let estado, consulta, intento = 0;
const leer = async () => (estado ??= (await (await caches.match(VERSION))?.json()) ?? {});

function revisar() {
  intento = Date.now();
  return (consulta ??= (async () => {
    const antes = await leer(), respuesta = await fetch(VERSION, { cache: 'no-cache' });
    const { v, a } = await respuesta.json();
    if (!respuesta.ok || !v || !a) return;
    const otras = { ...antes.otras };
    for (const ruta in a) if (esImagen(ruta) && antes.a?.[ruta] && antes.a[ruta] !== a[ruta]) otras[ruta] = 1;
    estado = { v, a, otras, revisada: Date.now() };
    const cache = await caches.open(CACHE);
    await cache.put(VERSION, Response.json(estado));
    if (antes.v !== v) await limpiar(cache);
  })().catch(() => {}).finally(() => { consulta = null; }));
}

// Lo que lleva dos meses guardado y ya no está al día sobra, como los archivos de versiones anteriores
async function limpiar(cache) {
  for (const clave of await cache.keys()) {
    const copia = (await cache.match(clave))?.headers, hora = Number(copia?.get('x-guardada'));
    if (hora && pasaron(hora, OLVIDADA) && estado.a[new URL(clave.url ?? clave).pathname] !== copia.get('x-version')) await cache.delete(clave);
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
  const { v, a, otras } = await leer(), version = a?.[ruta] ?? v;
  if (guardada && version && guardada.headers.get('x-version') === version) return guardada;

  try {
    // no-cache: pregunta al servidor aunque el navegador tenga una copia propia; si no cambió, no se descarga
    const respuesta = await fetch(peticion, huella || (imagen && !guardada && !otras?.[ruta]) ? {} : { cache: 'no-cache' });
    if (respuesta.status === 200 && respuesta.type === 'basic') e.waitUntil(guardar(cache, clave, respuesta.clone(), version).catch(() => {}));
    else if (huella && respuesta.status === 404) { estado.revisada = intento = 0; } // la página es de una versión anterior
    return respuesta;
  } catch (error) {
    const copia = guardada || (navega && (await cache.match('/', { ignoreVary: true })));
    if (copia) return copia;
    throw error;
  }
}

// La primera página se abrió antes de que esto existiera: se toma de la caché del navegador, sin pedirla otra vez. Solo se
// guarda si su huella es la de la versión actual.
async function guardarAbiertas() {
  const cache = await caches.open(CACHE), { a = {} } = await leer();
  for (const { url } of await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })) {
    const { origin, pathname } = new URL(url), clave = origin + pathname;
    if (!a[pathname] || (await cache.match(clave))) continue;
    const respuesta = await fetch(clave, { cache: 'only-if-cached', mode: 'same-origin' });
    if (respuesta.status !== 200) continue;
    const huella = new Uint8Array(await crypto.subtle.digest('SHA-256', await respuesta.clone().arrayBuffer()));
    if ([...huella.slice(0, 4)].map((n) => n.toString(16).padStart(2, '0')).join('') === a[pathname]) await guardar(cache, clave, respuesta, a[pathname]);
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
  await guardarAbiertas().catch(() => {});
})()));
self.addEventListener('fetch', (e) => {
  const { origin, pathname } = new URL(e.request.url);
  if (e.request.method !== 'GET' || origin !== location.origin || pathname === VERSION) return;
  e.respondWith(responder(e, origin + pathname, pathname)); // sin lo que va tras «?»: es la misma página
});
