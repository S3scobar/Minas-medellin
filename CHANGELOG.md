# Registro de cambios

Todos los cambios relevantes de Minas Medellín se documentan aquí. El formato sigue
[Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa
[Versionado Semántico](https://semver.org/lang/es/).

## [Sin publicar]

### Cambiado

- El cambio de facultad lleva a la dirección de Arquitectura en Vercel.

### Corregido

- Ícono en PNG e ICO para que Google muestre el logo en los resultados: no acepta el SVG.
- El cambio de facultad lleva a la nueva dirección de Ciencias Humanas y Económicas.

### Cambiado

- «Cuadra tu horario»: Dibujo asistido por computador y Ecología General con su oferta 2027-1.

- «Cuadra tu horario»: «¿Eres de otra facultad?» resalta más.

### Añadido

- «Cuadra tu horario»: «¿Eres de otra facultad?» lleva al armador de las otras cuatro facultades.

### Añadido

- «Cuadra tu horario» se puede instalar como app propia, con su ícono y un botón arriba a la derecha. Es aparte de la app de Minas.
- Mensaje de bienvenida de Santiago Escobar, como en la web de Sistemas. Sale una vez por visita, y no encima del tablero de «Cuadra tu horario».
- Contadores: personas conectadas ahora y horarios armados, en una pastilla al lado del logo. Un horario cuenta desde tres materias, una vez por dispositivo y carrera. Solo se envía un código al azar y la carrera, nunca las materias. Cada dispositivo pregunta máximo una vez cada 5 minutos, y la base vuelve a contar máximo una vez por minuto. La base está en `supabase/contadores.sql`.
- «Cuadra tu horario»: 140 materias de libre elección, las mismas para todas las carreras. Se bajan en un solo archivo, y solo al abrir su pestaña, al buscar o si ya hay una puesta.
- «Cuadra tu horario»: agradecimientos a quienes pasaron los horarios, debajo de las carreras. La lista está en `src/data/gracias.js`.
- Rutas: las webs de las carreras muestran esta misma página con sus colores, y leen de aquí los horarios. Cada una guarda su propia copia, que se actualiza sola los lunes, así que sus visitas no le piden nada a Minas.
- «Cuadra tu horario» (`/horario`, con acceso desde Herramientas): eliges tu carrera y armas la semana con los grupos y cupos del SIA, sin choques. Muestra la oferta 2026-2; la de 2027-1 se cargará cuando esté disponible. Lo que armas queda guardado en tu dispositivo y se puede descargar como imagen o PDF. Admite hasta tres variantes por carrera para comparar.
- Catálogo único de materias para las doce carreras y `tools/importar-horarios.mjs` para actualizar cupos y grupos.
- Inicio, «Desde 1887»: línea de tiempo con una foto por año, entre ellas dos históricas de dominio público. En el celular pasa un año a la vez.

### Cambiado

- «Cuadra tu horario»: los prerrequisitos son los de cada carrera, porque el SIA no pide lo mismo en todas. Tampoco muestra siempre los mismos grupos, y eso también se respeta.
- «Cuadra tu horario»: las materias compartidas con Ingeniería Biológica, con su oferta 2027-1 del 29 de diciembre.
- «Cuadra tu horario»: 313 materias ya tienen los grupos y cupos de 2027-1 (extracción del 28 de diciembre), de las doce carreras. Las otras siguen en 2026-2. Cada una dice de qué semestre es, y se avisa si se mezclan. Lo que alguien había elegido de esas 313 con la oferta anterior se quita, porque los grupos ya no son los mismos.
- «Cuadra tu horario»: los horarios se anuncian como 2027-1, y las materias que siguen en 2026-2 lo dicen en rojo.
- «Cuadra tu horario»: las materias quedan guardadas en el dispositivo y no se vuelven a pedir hasta que cambie su contenido, aunque haya un despliegue nuevo. Van en un formato que pesa la mitad que el JSON.
- `tools/importar-horarios.mjs --parcial` recibe lo que un solo estudiante puede inscribir, sin borrar el resto del plan.
- Buscadores: el título de Inicio dice de qué trata la web, y la pantalla de elegir carrera de `/horario` ya viene escrita en la página, con un texto corto de para qué sirve. Antes solo aparecía al cargar el código.
- La web gasta mucho menos CDN: lo visitado sale de la copia guardada en el dispositivo hasta que haya un despliegue nuevo. Lo avisa `/version.json` (se genera en el build a partir del contenido), que se consulta máximo cada 10 minutos, al recargar o al entrar a una página sin copia. Las imágenes duran 7 días, o hasta que un despliegue cambie alguna.
- `vercel.json`: cada tipo de archivo tiene su `Cache-Control`. Antes el navegador volvía a preguntar por cada imagen en cada visita.
- Logos, capturas de la app, mapa e íconos más livianos, y `sw.js` minificado en el build.
- El menú ya no pide las otras secciones en cada carga: las adelanta al pasar el mouse o al tocar, como los demás enlaces.
- Inicio rediseñado: portada centrada, «Tu ingeniería empieza aquí» en lugar de «¿Por qué aquí?», matrícula gratis con foto, contacto en casillas y «Recuerdos que te llevas» sobre las fotos en movimiento.
- Carreras, «Si quieres entrar a Minas»: cada respuesta tiene íconos y un diagrama (las doce con su logo, las facultades, el camino de admisión, la matrícula y los campus).
- Rutas: el mapa usa calles, río, cerro y campus reales (OpenStreetMap), con un recorrido aproximado por las vías. Se genera con `tools/generar-mapa.mjs`.
- Carreras, Rutas, Herramientas e Información: cada título va con un dibujo de lo que hay en la página.
- Toda la web deja de usar flechas: los botones y textos dicen con palabras a dónde llevan.
- La franja para instalar muestra pantallas reales de la app.
- Ícono de la pestaña del navegador: la M va sin fondo y centrada.
- Carreras, «Si quieres entrar a Minas»: al abrir una pregunta se cierra la anterior, y cada una tiene un ícono distinto.
- Carreras: nuevo orden de las doce.
- Pie de página: en el celular, el logo de Minas y el texto van centrados.
- Primera visita más liviana: fotos al tamaño en que se ven, logos y galería agrupados en pocas imágenes, y el estilo dentro de cada página.
- Tras un despliegue solo se vuelve a pedir lo que cambió: `/version.json` trae la huella de cada archivo y se consulta máximo cada 3 horas, o al recargar.
- Herramientas PDF: la librería se descarga al usarla y no al abrir la tarjeta.
- Vercel no compila si el cambio no toca la web (pruebas, documentación).
- Herramientas: las cuatro tarjetas tienen el mismo botón «Abrir».
- Información, «Convenios»: cada uno sale con el logo de su marca.
- Calculadora PAPA: resultado en filas a lo alto del recuadro y «Restablecer ejemplo» junto al título de las materias.
- ¿Coroné?: sin el pingüino ni el recuadro de la derecha; el resultado sale debajo de «Calcular».
- Herramientas PDF: unir PDF, pasar imágenes a PDF y sacar un PDF como imágenes quedan en una sola tarjeta con tres modos. Los enlaces anteriores la siguen abriendo.
- «Cuadra tu horario»: sin los comentarios de «jarvis» y con los colores de la web. El aviso sale solo si hay algo que deshacer o elegir, o si se mezclan semestres.
- Rutas: «Entre campus» y «Al metro» son pestañas dentro del panel de la próxima salida.
- Rutas: el texto de arriba ocupa el ancho del título y el bus queda alineado con él.
- Logos de las carreras sin el aro de texto y con el dibujo hasta el borde. Mecánica, Geológica, Petróleos, Minas, Civil y Control tienen logo nuevo (originales en `tools/logos`).

### Eliminado

- Rutas: la sección «Cómo funciona», con las láminas de horarios. Ahora se explica en un texto corto al inicio de la página, y las mismas salidas siguen ahí.

### Corregido

- La animación de entrada de la portada ya no mueve las fotos de la galería.

## [0.7.0] - 2026-12-24

### Añadido

- Carreras: Ingeniería de Control e Ingeniería Administrativa ya tienen sello, colores y enlace a su web. Las doce quedan activas.

### Eliminado

- La sección «En construcción».

## [0.6.3] - 2026-12-24

### Corregido

- Citas de inscripción: los cuatro grupos y el IPA siguen las reglas oficiales vigentes desde 2026-2S.

## [0.6.2] - 2026-12-24

### Cambiado

- Carreras: Ingeniería Química e Ingeniería de Petróleos estrenan sello.

## [0.6.1] - 2026-12-24

### Cambiado

- Carreras: Ingeniería Eléctrica estrena sello y colores.

## [0.6.0] - 2026-12-24

### Añadido

- Carreras: Ingeniería Industrial ya tiene su tarjeta con sello y enlace a su web.

### Cambiado

- Carreras: el orden empieza por Sistemas, Ambiental e Industrial.

## [0.5.1] - 2026-12-24

### Corregido

- Inicio y Carreras: las doce carreras tienen acreditación de alta calidad, no once.

## [0.5.0] - 2026-12-23

### Añadido

- Pie: cada autor tiene los íconos de sus redes; Santiago suma GitHub y correo.

## [0.4.0] - 2026-12-23

### Añadido

- Carreras: Ingeniería Civil ya tiene su tarjeta con sello y enlace a su web.

## [0.3.1] - 2026-12-23

### Corregido

- Carreras: la tarjeta de Minas y Metalurgia ya lleva a su web.

## [0.3.0] - 2026-12-23

### Añadido

- La web se puede instalar como app en celular y computador, con un botón «Instalar» en todas las páginas y una franja en el inicio.
- Paso a paso dibujado para iPhone y iPad, y explicado para Android, computador y quien entra desde Instagram.
- Lo último que se vio funciona sin internet.

## [0.2.1] - 2026-12-23

### Corregido

- Rutas: en computador el panel de la próxima salida vuelve a la derecha del mapa. Los estilos generales ya no pisan los de cada página.

## [0.2.0] - 2026-12-23

### Añadido

- Las cuatro herramientas completas dentro del sitio: ¿Coroné? con varias notas, Calculadora PAPA, Unir PDF e Imagen a PDF (y al revés). Los archivos no salen del dispositivo.
- Menú: la pestaña responde al tocarla y, si la página tarda, se ve su esqueleto.
- Carreras: preguntas de quien quiere entrar a Minas.
- Para buscadores: mapa del sitio, robots.txt, datos estructurados, y títulos y descripciones por página.

### Cambiado

- Los nombres de quienes hicieron la web van en grande en todas las páginas.
- Información: PAPA ahora explica qué decide tu promedio; el cálculo queda solo en Herramientas.
- Inicio: las tarjetas de «¿Por qué aquí?» ocupan mucho menos.

### Corregido

- Al tocar en el celular ya no aparece un recuadro azul.
- Solicitudes: solo confirma el estudiante, no el docente.
- Citas: lo que suma al IPA es la encuesta docente, no los cuestionarios de Bienestar.

## [0.1.0] - 2026-12-23

Primera versión, en fase alfa.

### Añadido

- Inicio con datos oficiales de la Facultad, razones para estudiar en Minas, historia, contacto y galería de fotos.
- Carreras: las doce ingenierías en tarjetas. Al tocar «Ir», la tarjeta crece y abre la web de esa carrera. Las que aún no tienen web aparecen en construcción.
- Rutas intercampus y al metro: mapa, próxima salida con la hora real, salidas por franja y láminas oficiales.
- Herramientas: ¿Coroné? y acceso a la calculadora PAPA, unir PDF e imagen a PDF.
- Información para tocar y entender: calendario, convenios, PAPA, citas de inscripción, solicitudes, créditos y corresponsabilidad.
