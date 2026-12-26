import type { APIRoute } from 'astro';
import { loadData } from '../lib/data';
import { absolute, navItems } from '../lib/site';

export const GET: APIRoute = () => {
  const data = loadData();
  const paths = ['/', ...navItems(data).map((i) => i.href).filter((href) => href.startsWith('/')), ...data.projects.map((p) => `/work/${p.id}/`)];
  const urls = paths.map((p) => `  <url><loc>${absolute(p, data)}</loc><lastmod>${data.updated}</lastmod></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml' },
  });
};
