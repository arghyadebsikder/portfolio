// For search engines and older browsers that ask for /favicon.ico. An ICO file may simply hold a PNG.
import type { APIRoute } from 'astro';
import { iconPng } from '../lib/icon';

export const GET: APIRoute = async () => {
  const png = await iconPng(48);
  const head = Buffer.alloc(22);
  head.writeUInt16LE(1, 2); // an icon
  head.writeUInt16LE(1, 4); // with one picture
  head[6] = head[7] = 48;
  head.writeUInt16LE(1, 10);
  head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(22, 18);
  return new Response(new Uint8Array(Buffer.concat([head, png])), { headers: { 'Content-Type': 'image/x-icon' } });
};
