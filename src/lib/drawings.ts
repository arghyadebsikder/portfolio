// Line art drawn by code, so the site never shows an empty box where a picture is missing.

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

const PROJECT_ART: Record<string, string> = {
  plotter: [
    p('M60 250L300 312L486 214L246 156Z'), p('M60 250v14L300 326L486 228v-14M300 312v14'),
    p('M92 246L300 299L452 218L246 168Z'),
    p('M44 232L214 142l12 4L56 236ZM300 300L478 206l12 4L312 304Z'),
    p('M112 128l18-10 250 62-18 10ZM112 128v16l250 62v-16M380 180v14l-18 12'),
    p('M112 144v58M130 150v42M362 206v46M380 194v48'),
    p('M222 122l44 11v54l-44-11ZM222 122l18-10 44 11-18 10M284 123v54l-18 10'),
    p('M236 176v34l6 16 6-13v-34'),
    p('M72 122a20 20 0 1 0 40 0a20 20 0 1 0-40 0M86 122a6 6 0 1 0 12 0a6 6 0 1 0-12 0M112 118l110 26M112 134l110 26'),
    red('M242 226c-20 14-52-4-40-14s44 12 22 24-60-6-74-14'),
  ].join(''),
  lock: [
    p('M110 60h190v250H110zM300 60l34 18v214l-34 18M110 185h190'),
    p('M128 78h154v90H128zM128 202h154v90H128z'),
    p('M262 116a7 7 0 1 0 0.1 0M262 240a7 7 0 1 0 0.1 0'),
    p('M366 96h96v140h-96zM382 112h64v34h-64z'),
    p('M382 164h14v12h-14zM407 164h14v12h-14zM432 164h14v12h-14zM382 188h14v12h-14zM407 188h14v12h-14zM432 188h14v12h-14zM382 212h14v12h-14zM407 212h14v12h-14zM432 212h14v12h-14z'),
    red('M414 262c22 0 22 30 0 30s-22-30 0-30M402 252c8-6 16-6 24 0M392 242c14-12 30-12 44 0'),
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
  tree: [
    p('M186 300h100M236 300v-84M236 250l-26-24M236 236l24-22'),
    p('M236 216c-52 4-78-34-58-62c-18-40 22-70 52-56c22-34 74-22 74 16c38 4 46 56 16 72c6 32-38 50-84 30'),
    p('M370 300v-92M352 208h36v-52h-36zM362 170h16M362 184h16'),
    red('M398 148c14 12 14 34 0 46M414 134c24 20 24 54 0 74M342 148c-14 12-14 34 0 46'),
    p('M120 300l26-58l26 58M132 276h28'),
  ].join(''),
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
  return body ? svg('30 40 480 310', body, 2) : pattern(id);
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

// Things from the workbench, used by the tray in the footer. Single path data in a 100 x 100 box,
// so the same string works in SVG and in canvas (new Path2D).
export const TOOLS: Record<string, string> = {
  wheel: 'M50 6a44 44 0 1 0 .1 0M50 22a28 28 0 1 0 .1 0M50 42a8 8 0 1 0 .1 0M50 22v20M50 58v20M22 50h20M58 50h20M30 30l14 14M56 56l14 14M70 30L56 44M44 56L30 70',
  servo: 'M14 40h72v46H14zM6 52h8M86 52h8M6 68h8M86 68h8M30 40V26h22v14M41 26V16M20 16h42M20 12v8M62 12v8M24 56h30M24 70h20',
  stepper: 'M16 28h58v58H16zM74 46h14v22H74M45 57a18 18 0 1 0 .1 0M45 70a5 5 0 1 0 .1 0M45 70V14M24 36h.1M66 36h.1M24 78h.1M66 78h.1',
  pen: 'M38 6h24v56H38zM38 20h24M38 62l12 32l12-32M50 78v16M56 12v26',
  mic: 'M36 24a14 14 0 0 1 28 0v26a14 14 0 0 1-28 0ZM24 46c0 36 52 36 52 0M50 74v18M32 92h36M36 32h28M36 44h28',
  camera: 'M8 30h22l8-12h24l8 12h22v54H8zM50 40a18 18 0 1 0 .1 0M50 50a8 8 0 1 0 .1 0M76 42h6',
  trophy: 'M30 12h40v26c0 28-40 28-40 0ZM30 20H14c0 18 8 24 18 24M70 20h16c0 18-8 24-18 24M50 60v16M34 88h32M40 76h20v12H40z',
};

export const toolIcon = (name: keyof typeof TOOLS) => svg('0 0 100 100', `<path d="${TOOLS[name]}"/>`, 3);
