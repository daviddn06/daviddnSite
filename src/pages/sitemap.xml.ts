import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const paths = ['/', '/ask/', '/cv/', '/privacy/'];
  const urls = paths.map(path => `  <url><loc>${new URL(path, site)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`, { headers: { 'Content-Type': 'application/xml' } });
};
