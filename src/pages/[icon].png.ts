import type { APIRoute } from 'astro';
import { iconPng } from '../lib/icon';

export const getStaticPaths = () => [
  { params: { icon: 'icon-96' }, props: { size: 96, solid: false } },
  { params: { icon: 'icon-192' }, props: { size: 192, solid: false } },
  { params: { icon: 'apple-touch-icon' }, props: { size: 180, solid: true } },
];

export const GET: APIRoute = async ({ props }) =>
  new Response(new Uint8Array(await iconPng(props.size, props.solid)), { headers: { 'Content-Type': 'image/png' } });
