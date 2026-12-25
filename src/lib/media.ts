// Pictures from content/images are resized at build time and served from /media/.
import path from 'node:path';
import sharp from 'sharp';
import { CONTENT_DIR, loadData } from './data';
import { imagesUsed } from '../schema/rules.mjs';

export const WIDTHS = [480, 960, 1600];

// Every picture is served as AVIF, with WebP for browsers that cannot show AVIF.
export const FORMATS = { avif: { quality: 55, effort: 2 }, webp: { quality: 76, smartSubsample: true } };

export interface Picture { src: string; srcset: string; avif: string; width: number; height: number }

const stem = (name: string) => name.replace(/\./g, '_');
export const imagePath = (name: string) => path.join(CONTENT_DIR, 'images', name);

async function size(name: string) {
  const meta = await sharp(imagePath(name)).metadata();
  const turned = (meta.orientation ?? 1) >= 5;
  return { width: (turned ? meta.height : meta.width)!, height: (turned ? meta.width : meta.height)! };
}

const widthsFor = (width: number) => [...WIDTHS.filter((w) => w < width), Math.min(width, WIDTHS[WIDTHS.length - 1])];

export async function picture(name: string): Promise<Picture> {
  const { width, height } = await size(name);
  const widths = widthsFor(width);
  const max = widths[widths.length - 1];
  return {
    src: `/media/${stem(name)}-${max}.webp`,
    srcset: widths.map((w) => `/media/${stem(name)}-${w}.webp ${w}w`).join(', '),
    avif: widths.map((w) => `/media/${stem(name)}-${w}.avif ${w}w`).join(', '),
    width: max,
    height: Math.round((height * max) / width),
  };
}

export async function encode(name: string, width: number, format: keyof typeof FORMATS) {
  const image = sharp(imagePath(name)).rotate().resize({ width, withoutEnlargement: true });
  return new Uint8Array(await image[format](FORMATS[format]).toBuffer());
}

export async function mediaFiles() {
  const names = [...new Set<string>(imagesUsed(loadData()).map((i: { name: string }) => i.name))];
  const out: { file: string; name: string; width: number }[] = [];
  for (const name of names) {
    for (const w of widthsFor((await size(name)).width)) out.push({ file: `${stem(name)}-${w}`, name, width: w });
  }
  return out;
}
