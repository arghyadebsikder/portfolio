import type { APIRoute } from 'astro';
import { loadData } from '../../lib/data';
import { portraitLightSvg } from '../../lib/portrait';

export const GET: APIRoute = async () => {
  const { photo } = loadData().person;
  const body = photo ? await portraitLightSvg(photo) : '<svg xmlns="http://www.w3.org/2000/svg"/>';
  return new Response(body, { headers: { 'Content-Type': 'image/svg+xml' } });
};
