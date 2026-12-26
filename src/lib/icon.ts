// The icon of the browser tab: the picture from the site settings, else the face from the portrait, else the drawn
// letter A in public/favicon.svg. The background is always clear; only phones get paper behind it, because they
// would fill a clear background with black.
import fs from 'node:fs';
import sharp from 'sharp';
import { loadData } from './data';
import { imagePath } from './media';

const PAPER = '#f8f3e7';
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

export async function iconPng(size: number, solid = false): Promise<Buffer> {
  const { site, person } = loadData();
  const picture = site.logo ? sharp(imagePath(site.logo)).rotate() : person.photo ? await face(person.photo) : null;
  if (picture) {
    const room = solid ? Math.round(size * 0.1) : 0;
    const icon = picture.resize(size - 2 * room, size - 2 * room, { fit: 'contain', background: CLEAR })
      .extend({ top: room, bottom: room, left: room, right: room, background: CLEAR });
    return (solid ? sharp(await icon.png().toBuffer()).flatten({ background: PAPER }) : icon).png().toBuffer();
  }
  const svg = fs.readFileSync('public/favicon.svg', 'utf8');
  // Phones round the corners themselves, so there the colour runs to the edge.
  return sharp(Buffer.from(solid ? svg.replace(/ rx="\d+"/, '') : svg), { density: 600 }).resize(size, size).png().toBuffer();
}

/** The square around the head in a cut-out portrait: from its first row down, centred on what is there. */
async function face(name: string) {
  const { data, info } = await sharp(imagePath(name)).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const filled = (x: number, y: number) => data[(y * width + x) * 4 + 3] > 127;
  let top = 0;
  while (top < height / 2 && ![...Array(width).keys()].some((x) => filled(x, top))) top++;
  let sum = 0, count = 0;
  for (let y = top; y < Math.min(height, top + width * 0.5); y += 3) for (let x = 0; x < width; x += 3) if (filled(x, y)) { sum += x; count++; }
  const side = Math.round(Math.min(width, height) * 0.76);
  const left = Math.max(0, Math.min(width - side, Math.round((count ? sum / count : width / 2) - side / 2)));
  const from = Math.max(0, Math.min(height - side, Math.round(top - side * 0.05)));
  return sharp(await sharp(imagePath(name)).rotate().extract({ left, top: from, width: side, height: side }).png().toBuffer());
}
