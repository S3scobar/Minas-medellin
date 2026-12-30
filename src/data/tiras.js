// Lo escribe tools/imagenes.mjs: en qué parte de cada tira está cada imagen [posición en %, ancho entre alto]
const LOGOS = {"src":"/img/tira-logos.webp?v=c1ba134d","donde":{"sistemas":[0,1],"ambiental":[9.0909,1],"industrial":[18.1818,1],"geologica":[27.2727,1],"quimica":[36.3636,1],"petroleos":[45.4545,1],"mecanica":[54.5455,1],"administrativa":[63.6364,1],"civil":[72.7273,1],"electrica":[81.8182,1],"minas":[90.9091,1],"control":[100,1]}};
const APP = {"src":"/img/tira-app.webp?v=94fdbb2f","donde":{"rutas":[0,0.4616],"herramientas":[50,0.4616],"inicio":[100,0.4616]}};
const FOTOS_1 = {"src":"/img/tira-fotos-1.webp?v=bee9ca7e","donde":{"s-grupo":[0.0245,1.3289],"g-escalas":[12.4327,1.3289],"g-micro":[25.2237,1.4921],"s-maraton":[40.4288,1.7711],"g-musica":[60.7912,2.3026],"s-cancha":[74.4363,0.9947],"g-mineral":[87.3757,1.4921],"s-feria":[99.9755,1.3289]}};
const FOTOS_2 = {"src":"/img/tira-fotos-2.webp?v=a8ab4375","donde":{"s-futbol":[0.0221,1.7711],"g-electro":[14.5941,1.4921],"s-equipo":[26.5232,1.3289],"g-cupula":[39.2034,1.9211],"s-pasillo":[52.9186,1.3289],"s-charla":[66.0848,1.7711],"g-lab":[79.1451,1.4921],"s-mural":[84.9208,0.5579],"g-gym":[99.9775,1.9711]}};

const parte = ({ src, donde }) => (id) => ({ src, style: `object-fit:cover;object-position:${donde[id][0]}% 50%;aspect-ratio:${donde[id][1]}` });
/** src y style de un <img> que muestra solo su pedazo de la tira. */
export const logo = parte(LOGOS);
export const pantalla = parte(APP);
export const foto = parte(FOTOS_1);
export const foto2 = parte(FOTOS_2);
