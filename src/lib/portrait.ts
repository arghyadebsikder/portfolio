// Turns the portrait photo into pen lines: rows of wave strokes that grow taller where the photo is darker.
import sharp from 'sharp';
import { imagePath } from './media';

export const LINE_WIDTH = 576;

export async function portraitSize(name: string) {
  const { info } = await grey(name);
  return { width: info.width, height: info.height };
}

const grey = (name: string) =>
  sharp(imagePath(name))
    .rotate()
    .flatten({ background: '#ffffff' })
    .resize({ width: LINE_WIDTH })
    .grayscale()
    .blur(2.2)
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });

export async function portraitSvg(name: string): Promise<string> {
  const { data, info } = await grey(name);
  const { width, height, channels } = info;
  const dark = (x: number, y: number) => 1 - data[(y * width + x) * channels] / 255;
  const ROW = 7;
  const STEP = 1.5;
  let d = '';

  for (let row = 6; row < height - 4; row += ROW) {
    let phase = 0;
    let points: [number, number][] = [];
    const flush = () => {
      if (points.length > 5) {
        // Twice the resolution and relative moves keep the file small.
        let [px, py] = points[0];
        d += `M${px} ${py}l`;
        for (const [x, y] of points.slice(1)) { d += `${x - px} ${y - py} `; px = x; py = y; }
      }
      points = [];
    };
    for (let x = 0; x < width; x += STEP) {
      const raw = dark(Math.floor(x), row);
      if (raw <= 0.07) { flush(); continue; }
      const ink = Math.max(0, raw - 0.06) / 0.94;
      phase += (0.22 + ink * 0.82) * STEP;
      points.push([Math.round(x * 2), Math.round((row + ink * ROW * 0.64 * Math.sin(phase)) * 2)]);
    }
    flush();
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width * 2} ${height * 2}"><path d="${d.replace(/ -/g, '-')}" fill="none" stroke="#000" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
