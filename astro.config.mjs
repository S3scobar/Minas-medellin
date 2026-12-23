// @ts-check
import { defineConfig } from 'astro/config';

const dominio = process.env.VERCEL_PROJECT_PRODUCTION_URL; // la pone Vercel al compilar

export default defineConfig({
  site: dominio ? `https://${dominio}` : undefined,
  build: { format: 'file' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
});
