// Todas las páginas de src/pages menos la 404: una nueva entra sola
const rutas = Object.keys(import.meta.glob('./*.astro')).map((f) => f.slice(2, -6)).filter((r) => r !== '404').map((r) => (r === 'index' ? '' : r));

export const GET = ({ site }) => new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rutas.map((r) => `  <url><loc>${new URL(r, site)}</loc></url>`).join('\n')}
</urlset>
`, { headers: { 'Content-Type': 'application/xml' } });
