// The icon of the browser tab: the logo from the site settings, else the face from the portrait on a round field,
// else the drawn letter A in public/favicon.svg.
import fs from 'node:fs';
import sharp from 'sharp';
import { loadData } from './data';
import { imagePath } from './media';

const FIELD = '#ffd98a'; // light enough for dark hair, warm enough to stand out in a row of tabs

export async function iconPng(size: number, solid = false): Promise<Buffer> {
  const { site, person } = loadData();
  if (site.logo) {
    const image = sharp(imagePath(site.logo)).rotate().resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
    return (solid ? image.flatten({ background: '#fffdf8' }) : image).png().toBuffer();
  }
  if (person.photo) return faceIcon(person.photo, size, solid);
  const svg = fs.readFileSync('public/favicon.svg', 'utf8');
  // Phones round the corners themselves, so there the colour runs to the edge.
  return sharp(Buffer.from(solid ? svg.replace(/ rx="\d+"/, '') : svg), { density: 600 }).resize(size, size).png().toBuffer();
}

async function faceIcon(name: string, size: number, solid: boolean): Promise<Buffer> {
  const { data, info } = await sharp(imagePath(name)).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const filled = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 127;
  // The head: from the first row of the cut-out down, centred on what is there.
  let top = 0;
  while (top < height / 2 && ![...Array(width).keys()].some((x) => filled(x, top))) top++;
  let sum = 0, count = 0;
  for (let y = top; y < Math.min(height, top + width * 0.5); y += 3) for (let x = 0; x < width; x += 3) if (filled(x, y)) { sum += x; count++; }
  const side = Math.round(Math.min(width, height) * 0.76);
  const left = Math.max(0, Math.min(width - side, Math.round((count ? sum / count : width / 2) - side / 2)));
  const from = Math.max(0, Math.min(height - side, Math.round(top - side * 0.05)));
  const face = await sharp(imagePath(name)).rotate().extract({ left, top: from, width: side, height: side }).resize(size, size)
    .modulate({ brightness: 1.06 }).sharpen({ sigma: 0.6 }).png().toBuffer();
  const on = (shape: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${shape}</svg>`);
  const half = size / 2;
  const icon = await sharp(on(`<rect width="${size}" height="${size}" fill="${FIELD}"/>`)).composite([{ input: face }]).png().toBuffer();
  if (solid) return icon;
  return sharp(icon).composite([{ input: on(`<circle cx="${half}" cy="${half}" r="${half}"/>`), blend: 'dest-in' }]).png().toBuffer();
}
