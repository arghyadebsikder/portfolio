// Single-stroke lettering for the pen plotter drawings (Hershey "futural", public domain glyph data).
import glyphs from './hershey.json';

export interface Stroke { d: string; len: number; points: number[][] }
export interface Lettering { width: number; strokes: Stroke[] }

const table = glyphs as [number, string][];
const SPACE = 16;

export function plot(text: string): Lettering {
  let x = 0;
  const strokes: Stroke[] = [];
  for (const ch of text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')) {
    const glyph = ch === ' ' ? undefined : table[ch.charCodeAt(0) - 33];
    if (!glyph) { x += SPACE; continue; }
    const [advance, d] = glyph;
    // Split into separate strokes so each one can be drawn in turn.
    for (const part of d.split('M').map((s) => s.trim()).filter(Boolean)) {
      const points = [...part.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [+m[1] + x, +m[2]]);
      let len = 0;
      for (let i = 1; i < points.length; i++) len += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      strokes.push({ d: `M${points.map((p) => p.join(' ')).join(' ')}`, len: Math.round(len * 10) / 10, points });
    }
    x += advance;
  }
  return { width: x, strokes };
}

/** A complete <svg> for server rendering. The caller sizes it with CSS. */
export function plotSvg(text: string, attrs = ''): string {
  const { width, strokes } = plot(text);
  return `<svg viewBox="-1 -1 ${width + 2} 32" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" ${attrs}>${strokes
    .map((s) => `<path d="${s.d}" pathLength="1" data-len="${s.len}"/>`)
    .join('')}</svg>`;
}
