// A share picture for every page, lettered with the same single-stroke pen as the site.
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { loadData } from '../../lib/data';
import { plot } from '../../lib/hershey';

export function getStaticPaths() {
  const data = loadData();
  const pages = [
    ['home', data.person.name],
    ['work', 'Work'],
    ['achievements', 'Achievements'],
    ['about', `About ${data.person.name}`],
    ['resume', 'Resume'],
    ...data.projects.map((p) => [`project-${p.id}`, p.title]),
  ];
  return pages.map(([name, title]) => ({ params: { name }, props: { title } }));
}

/** Largest letter size at which the words fit in four lines or fewer. */
function fit(title: string) {
  for (let scale = 7; ; scale -= 0.5) {
    const lines: string[] = [];
    for (const word of title.split(' ')) {
      const last = lines[lines.length - 1];
      if (last && plot(`${last} ${word}`).width * scale <= 1040) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    if (scale <= 2.5 || (lines.length * 34 * scale <= 390 && lines.every((l) => plot(l).width * scale <= 1040))) return { lines, scale };
  }
}

export const GET: APIRoute = async ({ props }) => {
  const { person, site } = loadData();
  const { lines, scale } = fit(props.title);
  let grid = '';
  for (let x = 0; x <= 1200; x += 32) grid += `M${x} 0V630`;
  for (let y = 0; y <= 630; y += 32) grid += `M0 ${y}H1200`;
  const words = (text: string, x: number, y: number, s: number, width: number, colour: string) =>
    `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${colour}" stroke-width="${width / s}" stroke-linecap="round" stroke-linejoin="round">${plot(text).strokes.map((k) => `<path d="${k.d}"/>`).join('')}</g>`;
  const body = lines.map((l, i) => words(l, 80, 90 + i * 34 * scale, scale, Math.min(9, scale * 1.5), '#2337c6')).join('');
  const footer = words(props.title === person.name ? new URL(site.url).host : `${person.name}, ${new URL(site.url).host}`, 80, 540, 1.6, 3, '#17213b');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#e3eddc"/><path d="${grid}" stroke="#cfddc6" stroke-width="1" fill="none"/>${body}<path d="M80 505q60-22 120-4t120-6" fill="none" stroke="#c8261a" stroke-width="6" stroke-linecap="round"/>${footer}</svg>`;
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true, quality: 90 }).toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
