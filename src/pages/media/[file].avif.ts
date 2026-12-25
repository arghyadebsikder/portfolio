import type { APIRoute } from 'astro';
import { encode, mediaFiles } from '../../lib/media';

export async function getStaticPaths() {
  return (await mediaFiles()).map((f) => ({ params: { file: f.file }, props: f }));
}

export const GET: APIRoute = async ({ props }) =>
  new Response(await encode(props.name, props.width, 'avif'), { headers: { 'Content-Type': 'image/avif' } });
