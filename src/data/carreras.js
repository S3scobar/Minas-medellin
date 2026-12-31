// Para agregar una carrera: id, nombre, colores, texto, url y su logo en public/img/logo-<id>.webp. Sin url, la tarjeta muestra «Pronto».
// Al cambiar un logo o el orden: node tools/imagenes.mjs
// «de»: se dice «Ingeniería de Control», pero «Ingeniería Civil»
export const completo = (c) => `Ingeniería ${c.de ? 'de ' : ''}${c.nombre}`;

// El orden de esta lista es el orden en que salen en la web
export const CARRERAS = [
  { id: 'sistemas', nombre: 'Sistemas e Informática', de: true, fondo: '#0A2C52', acento: '#2580DA', url: 'https://sistemasunal.vercel.app/', texto: 'Software, datos e inteligencia artificial para resolver problemas de personas y organizaciones.' },
  { id: 'ambiental', nombre: 'Ambiental', fondo: '#2C563E', acento: '#00BCC8', url: 'https://ambiental-beta.vercel.app/', texto: 'Cuida el agua, el aire y el suelo: previene y resuelve problemas ambientales.' },
  { id: 'industrial', nombre: 'Industrial', fondo: '#2E1A47', acento: '#A98BFA', url: 'https://industrial-unal.vercel.app/', texto: 'Mejora la producción, la logística y los servicios para hacer más con menos.' },
  { id: 'geologica', nombre: 'Geológica', fondo: '#2B5346', acento: '#C45130', url: 'https://geologica.vercel.app/index.html', texto: 'Lee la Tierra para construir seguro, hallar recursos y anticipar deslizamientos.' },
  { id: 'quimica', nombre: 'Química', fondo: '#3B0F20', acento: '#E8743B', url: 'https://quimica-cyan-one.vercel.app/', texto: 'Convierte materias primas en productos útiles, del laboratorio a la planta.' },
  { id: 'petroleos', nombre: 'Petróleos', de: true, fondo: '#0B1F3A', acento: '#D4AF37', url: 'https://petroleos.vercel.app/', texto: 'Explora, perfora y produce petróleo y gas con geociencias, física y simulación.' },
  { id: 'mecanica', nombre: 'Mecánica', fondo: '#11284D', acento: '#F8AF3C', url: 'https://mecanicaunmed.vercel.app/', texto: 'Diseña, simula y fabrica las máquinas y los motores que mueven la industria.' },
  { id: 'administrativa', nombre: 'Administrativa', fondo: '#08261D', acento: '#5CBD95', url: 'https://administrativa-unal.vercel.app/', texto: 'Une ingeniería y gestión para dirigir proyectos, finanzas y organizaciones.' },
  { id: 'civil', nombre: 'Civil', fondo: '#434A54', acento: '#FFB612', url: 'https://civil-unal.vercel.app/', texto: 'Planea y construye vías, puentes, edificios y acueductos.' },
  { id: 'electrica', nombre: 'Eléctrica', fondo: '#0A2F6E', acento: '#F4C400', url: 'https://electrica-chi.vercel.app/index.html', texto: 'Genera, transporta y usa mejor la energía, con automatización y fuentes renovables.' },
  { id: 'minas', nombre: 'Minas y Metalurgia', de: true, fondo: '#0A0A0A', acento: '#FFC107', url: 'https://minas-self.vercel.app/', texto: 'La carrera con la que nació la Facultad: del yacimiento al metal.' },
  { id: 'control', nombre: 'Control', de: true, fondo: '#0C1424', acento: '#FF9A1F', url: 'https://control-unal.vercel.app/', texto: 'Automatiza procesos y robots para que trabajen solos y con precisión.' },
];
