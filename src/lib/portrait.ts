// Turns the portrait photo into pen lines, once for each theme. On light paper the ink stands for the shadows; on deep
// blue the pale ink has to stand for the light, otherwise the face turns into a photographic negative.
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

/** For the light theme: rows of wave strokes that grow taller where the photo is darker. */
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

/** For the dark theme: rows of ribbons that grow thicker where the photo is lighter, like an engraving. */
export async function portraitLightSvg(name: string): Promise<string> {
  const photo = () => sharp(imagePath(name)).rotate().resize({ width: LINE_WIDTH });
  // Grey behind the cut-out, so that its edge is neither darkened nor lit up by the blur.
  const { data: tone, info } = await photo().flatten({ background: '#808080' }).grayscale().blur(0.9).sharpen({ sigma: 6, m1: 0.8, m2: 0.8 }).raw().toBuffer({ resolveWithObject: true });
  const alpha = await photo().ensureAlpha().extractChannel(3).raw().toBuffer();
  const { width, height, channels } = info;
  const inside = (x: number, y: number) => alpha[y * width + x] > 127;
  const seen: number[] = [];
  for (let i = 0; i < width * height; i += 7) if (alpha[i] > 200) seen.push(tone[i * channels]);
  seen.sort((a, b) => a - b);
  const low = seen[Math.floor(seen.length * 0.02)] ?? 0, high = seen[Math.floor(seen.length * 0.985)] ?? 255;
  const light = (x: number, y: number) => Math.max(0, Math.min(1, (tone[(y * width + x) * channels] - low) / Math.max(1, high - low)));
  const ROW = 4, STEP = 3, UNIT = 4; // fine enough for the eyes to be drawn by several rows; UNIT: whole numbers in the file are quarter pixels
  let d = '';

  for (let row = 3; row < height - 2; row += ROW) {
    let above: [number, number][] = [], below: [number, number][] = [];
    const flush = () => {
      if (above.length > 3) {
        const outline = [...above, ...below.reverse()];
        let [px, py] = outline[0];
        d += `M${px} ${py}l`;
        for (const [x, y] of outline.slice(1)) { d += `${x - px} ${y - py} `; px = x; py = y; }
        d += 'z';
      }
      above = []; below = [];
    };
    for (let x = 0; x < width; x += STEP) {
      const y = row + 2.4 * Math.sin(x / 44 + row / 60); // the hand is never quite straight
      const at = Math.max(0, Math.min(height - 1, Math.round(y)));
      if (!inside(x, at)) { flush(); continue; }
      const half = ((0.05 + 0.87 * light(x, at) ** 1.45) * ROW) / 2;
      above.push([Math.round(x * UNIT), Math.round((y - half) * UNIT)]);
      below.push([Math.round(x * UNIT), Math.round((y + half) * UNIT)]);
    }
    flush();
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width * UNIT} ${height * UNIT}"><path d="${d.replace(/ -/g, '-').replace(/ z/g, 'z')}"/></svg>`;
}
