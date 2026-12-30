// @ts-check
import { defineConfig } from 'astro/config';
import version from './tools/version.mjs';

// Vercel pone el dominio de producción al compilar: si algún día hay uno propio, el SEO lo sigue solo
const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'minas-medellin.vercel.app';

export default defineConfig({
  site: `https://${dominio}`,
  build: { format: 'file' },
  integrations: [version()],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
