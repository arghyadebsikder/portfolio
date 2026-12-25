// The icon of the browser tab: the logo from the site settings, or the drawn letter A in public/favicon.svg.
import fs from 'node:fs';
import sharp from 'sharp';
import { loadData } from './data';
import { imagePath } from './media';

export async function iconPng(size: number, solid = false): Promise<Buffer> {
  const { logo } = loadData().site;
  if (!logo) {
    const svg = fs.readFileSync('public/favicon.svg', 'utf8');
    // Phones round the corners themselves, so there the colour runs to the edge.
    return sharp(Buffer.from(solid ? svg.replace(/ rx="\d+"/, '') : svg), { density: 600 }).resize(size, size).png().toBuffer();
  }
  const image = sharp(imagePath(logo)).rotate().resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } });
  return (solid ? image.flatten({ background: '#fffdf8' }) : image).png().toBuffer();
}
