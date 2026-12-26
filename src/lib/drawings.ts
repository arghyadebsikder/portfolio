// Line art drawn by code, so the site never shows an empty box where a picture is missing.
import { loadData } from './data';
import { forest } from './forest';
import { plot } from './hershey';
import { TOOLS } from './tools';

function rnd(seed: string) {
  let h = 2166136261;
  for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
}

/** Contour lines seeded by an entry's id: the same entry always gets the same drawing. */
export function pattern(id: string, w = 640, h = 260): string {
  const r = rnd(id);
  const a = [r() * 6, r() * 6, r() * 6];
  const f = [1 + r() * 3, 2 + r() * 4];
  const rows = 18;
  const STEP = 12;
  let paths = '';
  for (let i = 0; i < rows; i++) {
    const y0 = ((i + 1) * h) / (rows + 1) + h * 0.08;
    let d = '';
    let px = 0, py = 0;
    for (let x = 0; x <= w + STEP - 1; x += STEP) {
      const at = Math.min(x, w);
      const t = at / w;
      const env = Math.exp(-(((t - 0.5 - 0.22 * Math.sin(a[0] + i * 0.09)) * 3.2) ** 2));
      const y = Math.round(Math.max(1, Math.min(h - 1, y0 - env * (h * 0.2) * (Math.sin(f[0] * t * 6.3 + a[1] + i * 0.22) * 0.5 + 0.5) * (0.6 + 0.4 * Math.sin(f[1] * t * 6.3 + a[2])))));
      // relative moves keep the page small
      d += x ? `${at - px} ${y - py} ` : `M0 ${y}l`;
      px = at; py = y;
    }
    paths += `<path d="${d.trim().replace(/ -/g, '-')}" pathLength="1"/>`;
  }
  return svg(`0 0 ${w} ${h}`, paths, 1.4, 'preserveAspectRatio="none"');
}

const svg = (viewBox: string, body: string, width = 2, extra = '') =>
  `<svg viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" ${extra}>${body}</svg>`;

const p = (d: string, attrs = '') => `<path d="${d}" pathLength="1" ${attrs}/>`;
const red = (d: string) => p(d, 'class="pen2"');

/** The name as the plotter writes it, on the front half of its paper. One path for each time the pen touches the paper. */
function written(name: string): string {
  const { width, strokes } = plot(name);
  const along = Math.min(0.86 / width, 0.0086), up = 0.0138;
  // Parts of the paper's two edges: along the front from the left, and up to the back. 23 is the line the letters stand on.
  const at = ([x, y]: number[]) => {
    const u = 0.5 + (x - width / 2) * along, v = 0.32 + (23 - y) * up;
    return `${(92 + 208 * u + 154 * v).toFixed(1)} ${(246 + 53 * u - 79 * v).toFixed(1)}`;
  };
  return strokes.map((s) => p(`M${s.points.map(at).join('L')}`, 'class="pen2" stroke-width="2.6" data-part="stroke"')).join('');
}

const PROJECT_ART: Record<string, string> = {
  plotter: [
    p('M60 250L300 312L486 214L246 156Z'), p('M60 250v14L300 326L486 228v-14M300 312v14'),
    p('M92 246L300 299L452 218L246 168Z'),
    p('M44 232L214 142l12 4L56 236ZM300 300L478 206l12 4L312 304Z'),
    // The bridge rolls along the two rails, and the pen holder slides along the bridge.
    // It waits behind the name it has written.
    '<g data-part="bridge" transform="translate(25.5 -13.5)">',
    p('M112 128l18-10 250 62-18 10ZM112 128v16l250 62v-16M380 180v14l-18 12'),
    p('M112 144v58M130 150v42M362 206v46M380 194v48'),
    p('M72 122a20 20 0 1 0 40 0a20 20 0 1 0-40 0M86 122a6 6 0 1 0 12 0a6 6 0 1 0-12 0'),
    p('M112 118l110 26M112 134l110 26', 'data-part="belt"'),
    '<g data-part="holder">',
    p('M222 122l44 11v54l-44-11ZM222 122l18-10 44 11-18 10M284 123v54l-18 10'),
    p('M236 176v34l6 16 6-13v-34', 'data-part="pen"'),
    '</g></g>',
    written(loadData().person.name.split(' ')[0]),
  ].join(''),
  lock: [
    p('M110 60h190v250H110zM300 60l34 18v214l-34 18M110 185h190'),
    // What the two lockers hold is only seen while their doors are open.
    p('M128 78h154v90H128zM128 202h154v90H128z'),
    p('M128 156h154M218 156v-46h12v46M230 156v-38h10v38M240 156l10-44 11 3-9 41', 'stroke-width="1.6"'),
    p('M128 280h154M216 280v-36a12 12 0 0 1 12-12h22a12 12 0 0 1 12 12v36M230 232v-5a9 9 0 0 1 18 0v5M216 256h46', 'stroke-width="1.6"'),
    p('M128 78h154v90H128zM262 116a7 7 0 1 1-.1 0', 'style="fill:var(--sheet)" data-part="door" data-door="78 168 123"'),
    p('M128 202h154v90H128zM262 240a7 7 0 1 1-.1 0', 'style="fill:var(--sheet)" data-part="door" data-door="202 292 247"'),
    // The reader with a student card in front of it, and a phone on the other side: the two ways to open a door.
    p('M372 66h92v108h-92zM386 80h64v22h-64zM410 138h.1M422 126c8 7 8 17 0 24M434 118c13 12 13 28 0 40'),
    p('M362 222h112v70h-112zM374 236h28v34h-28zM414 240h48M414 254h48M414 268h30', 'data-part="card"'),
    p('M38 130h46v92h-46zM54 138h14M52 172h18v16h-18zM55 172v-6a6 6 0 0 1 12 0v6', 'data-part="phone"'),
    ...['M91 166c5 6 5 14 0 20', 'M99 159c9 10 9 24 0 34'].map((d) => p(d, 'class="pen2" data-part="phone-wave"')),
    ...['M402 192c9 7 23 7 32 0', 'M392 203c15 12 37 12 52 0'].map((d) => p(d, 'class="pen2" data-part="card-wave"')),
  ].join(''),
  head: [
    p('M190 70c60-34 150-8 156 68c3 34-6 52-6 74c0 30-34 68-74 70c-44 2-78-30-82-72c-2-20-18-34-22-56c-6-38 4-68 28-84'),
    p('M214 148c14-10 30-10 42 0M290 148c12-10 28-10 40 0'),
    p('M222 166a14 8 0 1 0 28 0a14 8 0 1 0-28 0M296 166a14 8 0 1 0 28 0a14 8 0 1 0-28 0'),
    p('M274 164l-10 46h20M244 240c20 12 40 12 60 0'),
    p('M222 280v34h96v-34M240 314v14h60v-14'),
    red('M192 112h-34v30M192 260h-34v-30M352 112h34v30M352 260h34v-30'),
    red('M236 166h.1M310 166h.1M274 212h.1M244 240h.1M304 240h.1'),
  ].join(''),
  tree: forest(),
  battery: [
    p('M96 150h200v110H96zM96 170H78v70h18M120 150v-16h34v16M236 150v-16h34v16'),
    p('M118 176h30v58h-30zM160 176h30v58h-30zM202 176h30v58h-30z'),
    p('M340 96h120v78H340zM356 112h88v34h-88zM368 162h.1M386 162h.1M404 162h.1'),
    p('M296 205h60v-31M340 135h-48v15'),
    red('M366 138l12-16l10 22l12-28l8 22h16'),
    p('M120 300a30 30 0 1 0 60 0a30 30 0 1 0-60 0M320 300a30 30 0 1 0 60 0a30 30 0 1 0-60 0M180 300h140M110 260v40h10M296 240l54 60'),
  ].join(''),
};

export function projectArt(name: string | undefined, id: string): string {
  const body = name ? PROJECT_ART[name] : undefined;
  return body ? svg('30 40 480 310', body, 2, `data-drawing="${name}"`) : pattern(id); // effects/live-drawings.ts moves some of them
}

const JOURNEY_ART: Record<string, string> = {
  pen: p('M20 76l6-22L68 12l16 16L42 70ZM58 22l16 16M26 54l16 16M20 76l14-14'),
  loop: p('M34 20c-14 0-4 28-18 28c14 0 4 28 18 28M62 20c14 0 4 28 18 28c-14 0-4 28-18 28') + red('M40 48a8 8 0 1 0 16 0a8 8 0 1 0-16 0'),
  board: p('M20 22h56v52H20zM36 36h24v24H36zM30 22V10M48 22V10M66 22V10M30 86V74M48 86V74M66 86V74M20 34H8M20 62H8M88 34H76M88 62H76') + red('M48 48h.1'),
  graph: p('M14 14v68h70M14 82l22-24l14 10l30-40') + red('M80 28h.1M36 58h.1M50 68h.1') + p('M70 28h10v10'),
  mic: p('M36 26a12 12 0 0 1 24 0v22a12 12 0 0 1-24 0ZM24 46c0 34 48 34 48 0M48 72v14M32 86h32') + red('M78 20c8 8 8 22 0 30'),
  flag: p('M24 88V12') + red('M24 16c20-10 32 12 54 0v34c-22 12-34-10-54 0') + p('M14 88h22'),
};

export const journeyArt = (name = 'pen') => svg('0 0 96 96', JOURNEY_ART[name] ?? JOURNEY_ART.pen, 2.5);

export const toolIcon = (name: keyof typeof TOOLS) => svg('0 0 100 100', `<path d="${TOOLS[name]}"/>`, 3);
