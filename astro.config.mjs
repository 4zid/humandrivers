import { defineConfig } from 'astro/config';
export default defineConfig({
  // La versión alternativa pasó a ser la oficial: los links viejos siguen funcionando
  redirects: {
    '/alternative': '/',
    '/alternative/es': '/es/',
  },
});
