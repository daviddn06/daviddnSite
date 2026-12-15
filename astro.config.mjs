import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import pruneMedia from './integrations/prune-media.mjs';
import precompress from './integrations/precompress.mjs';

/* Every page is static HTML, and one React app (src/app) once it loads. */
export default defineConfig({
  site: 'https://daviddn.dev',
  server: { port: 4321 },
  build: { inlineStylesheets: 'always' },
  integrations: [react(), pruneMedia(), precompress()],
  /* AVA Media is told as Wedge Studio now (2026-10-15), so its old
     address lands on the Wedge page. */
  redirects: { '/about': '/', '/gallery': '/', '/projects/ava-media': '/projects/wedge/', '/projects': '/', '/numbers': '/', '/projects/digital-enterprise': '/', '/projects/hyre': '/', '/projects/swire': '/' },
});
