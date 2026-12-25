import { plot } from '../lib/hershey';
import { SmoothScroll } from './smooth-scroll';

const root = document.documentElement;
const overlay = document.querySelector<HTMLElement>('[data-build]');
const NS = 'http://www.w3.org/2000/svg';

if (overlay) {
  if (root.classList.contains('will-build') && scrollY < 40) run(overlay);
  else finish(overlay);
}

function finish(el: HTMLElement) {
  el.remove();
  root.classList.remove('will-build', 'building');
  SmoothScroll.unlock('build');
  dispatchEvent(new Event('built'));
}

async function run(el: HTMLElement) {
  root.classList.add('building');
  SmoothScroll.lock('build');
  try { sessionStorage.setItem('built', '1'); } catch {}
  if (new URLSearchParams(location.search).has('build')) history.replaceState(null, '', location.pathname);

  let raf = 0, over = false;
  const stopOn = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
  const stop = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    stopOn.forEach((t) => removeEventListener(t, stop, true));
    removeEventListener('resize', stop);
    finish(el);
  };
  stopOn.forEach((t) => addEventListener(t, stop, { capture: true, passive: true }));
  addEventListener('resize', stop);
  el.querySelector('[data-skip]')!.addEventListener('click', stop);

  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 600))]);
  if (over) return;

  const phone = innerWidth < 861;
  const total = phone ? 2500 : 3700;
  const svg = el.querySelector<SVGSVGElement>('.sheet-svg')!;
  const line = (d: string, cls: string) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('class', cls);
    svg.appendChild(p);
    return p;
  };
  const inView = (r: DOMRect) => r.width > 0 && r.top < innerHeight;

  // Measure the real page underneath.
  const spans = [...document.querySelectorAll<HTMLElement>('[data-build-name] span')];
  const textRect = (s: HTMLElement) => { const range = document.createRange(); range.selectNodeContents(s); return range.getBoundingClientRect(); };
  const nameRects = spans.map(textRect);
  const portraitEl = document.querySelector<HTMLElement>('[data-build-portrait]');
  const portrait = portraitEl?.getBoundingClientRect();
  // Where each line of the name sits: its baseline and capital height.
  const measure = document.createElement('canvas').getContext('2d')!;
  const nameLines = spans.map((span, i) => {
    const r = nameRects[i];
    const size = parseFloat(getComputedStyle(span).fontSize);
    measure.font = `800 ${size}px Anek`;
    const m = measure.measureText('H');
    const cap = m.actualBoundingBoxAscent || size * 0.68;
    const ascent = m.fontBoundingBoxAscent || size * 0.95, descent = m.fontBoundingBoxDescent || size * 0.35;
    return { text: span.textContent!.trim(), size, cap, left: r.left, width: r.width, baseline: r.top + (r.height * ascent) / (ascent + descent) };
  });
  const firstLine = nameLines[0], lastLine = nameLines[nameLines.length - 1];
  const nameBox = firstLine && new DOMRect(
    firstLine.left,
    firstLine.baseline - firstLine.cap - 10,
    Math.max(...nameLines.map((l) => l.width)),
    lastLine.baseline + lastLine.cap * 0.36 - (firstLine.baseline - firstLine.cap) + 10,
  );
  const boxes = [
    ...(nameBox ? [nameBox] : []),
    ...(portrait ? [portrait] : []),
    ...[...document.querySelectorAll<HTMLElement>('[data-build-box]')].map((b) => b.getBoundingClientRect()),
  ].filter(inView);

  // Layout: dashed boxes around the real elements, and a ruler under the name.
  const guides = boxes.map((r) => line(`M${r.left} ${r.top}H${r.right}V${r.bottom}H${r.left}Z`, 'guide dashed'));
  if (nameBox) {
    const y = nameBox.bottom + 1, a = nameBox.left, b = nameBox.right;
    guides.push(line(`M${a} ${y}H${b}M${a} ${y - 8}v16M${b} ${y - 8}v16`, 'guide'));
  }

  // Lettering: the name in single strokes, placed where the real heading will appear.
  const strokes: { el: SVGPathElement; len: number }[] = [];
  for (const l of nameLines) {
    const lettering = plot(l.text);
    const sx = l.width / lettering.width, sy = l.cap / 21;
    for (const s of lettering.strokes) {
      const d = 'M' + s.points.map(([x, y]) => `${(l.left + x * sx).toFixed(1)} ${(l.baseline + (y - 22) * sy).toFixed(1)}`).join(' ');
      const path = line(d, 'letter');
      strokes.push({ el: path, len: path.getTotalLength() });
    }
    el.style.setProperty('--pen', `${Math.max(2, l.size / 62)}px`);
  }
  const inkLength = strokes.reduce((a, s) => a + s.len, 0);
  const guideLength = guides.map((g) => g.getTotalLength());
  guides.forEach((g) => g.style.setProperty('visibility', 'hidden'));
  strokes.forEach((s) => { s.el.style.strokeDasharray = `${s.len} ${s.len}`; s.el.style.strokeDashoffset = String(s.len); s.el.style.visibility = 'hidden'; });

  const ink = el.querySelector<HTMLElement>('.portrait-ink')!;
  if (portrait) Object.assign(ink.style, { left: `${portrait.left}px`, top: `${portrait.top}px`, width: `${portrait.width}px`, height: `${portrait.height}px` });

  const carriers = Object.fromEntries([...el.querySelectorAll<HTMLElement>('[data-carrier]')].map((c) => [c.dataset.carrier!, c]));
  const jobs = Object.fromEntries([...el.querySelectorAll<HTMLElement>('[data-job]')].map((j) => [j.dataset.job!, j]));
  // Phones get two carriers.
  const shown = new Set(phone ? ['lettering', 'portrait'] : ['layout', 'lettering', 'portrait', 'data']);
  const last: Record<string, { x: number; y: number }> = {};
  const move = (id: string, x: number, y: number) => {
    last[id] = { x, y };
    if (!shown.has(id)) return;
    const c = carriers[id];
    c.style.visibility = 'visible';
    c.style.transform = `translate(${x}px, ${y}px)`;
    c.classList.toggle('flip', x > innerWidth - 150);
  };
  const state = (id: string, value: 'waiting' | 'drawing' | 'done') => {
    const job = jobs[id];
    if (job.dataset.state === value) return;
    job.dataset.state = value;
    job.querySelector('em')!.textContent = value;
  };
  const part = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from)));

  const start = performance.now();
  const frame = (now: number) => {
    const t = Math.max(0, now - start) / total;

    // Layout
    const a = part(t, 0, 0.34);
    state('layout', a === 0 ? 'waiting' : a < 1 ? 'drawing' : 'done');
    guides.forEach((g, i) => {
      const p = part(a * guides.length, i, i + 1);
      g.style.visibility = p > 0 ? 'visible' : 'hidden';
      // Dashed boxes are revealed by drawing only as far as the pen has come.
      if (p < 1 && p > 0) {
        const at = g.getPointAtLength(guideLength[i] * p);
        move('layout', at.x, at.y);
        g.style.clipPath = `inset(0 ${100 - p * 100}% 0 0)`;
      } else g.style.clipPath = '';
    });

    // Lettering
    const b = part(t, 0.06, 0.68);
    state('lettering', b === 0 ? 'waiting' : b < 1 ? 'drawing' : 'done');
    let reach = b * inkLength;
    for (const s of strokes) {
      const p = Math.max(0, Math.min(s.len, reach));
      s.el.style.visibility = p > 0 ? 'visible' : 'hidden';
      s.el.style.strokeDashoffset = String(s.len - p);
      if (reach > 0 && reach < s.len) { const at = s.el.getPointAtLength(p); move('lettering', at.x, at.y); }
      reach -= s.len;
    }

    // Portrait
    const c = part(t, 0.14, 0.72);
    state('portrait', c === 0 ? 'waiting' : c < 1 ? 'drawing' : 'done');
    if (portrait) {
      ink.style.clipPath = `inset(0 0 ${100 - c * 100}% 0)`;
      if (c > 0 && c < 1) move('portrait', portrait.left + portrait.width * (0.5 + 0.42 * Math.sin(c * 42)), Math.min(innerHeight - 8, portrait.top + portrait.height * c));
    }

    // Data
    const d = part(t, 0.1, 0.5);
    state('data', d === 0 ? 'waiting' : d < 1 ? 'drawing' : 'done');
    const log = el.querySelector<HTMLElement>('.log')!.getBoundingClientRect();
    if (d > 0 && d < 1) move('data', log.left + 20 + (log.width - 40) * d, log.top + 4);

    // The lines fill in: the overlay clears and the finished page is there.
    const f = part(t, 0.76, 1);
    el.style.setProperty('--cover', String(1 - part(f, 0, 0.75)));
    el.style.setProperty('--ink-op', String(1 - part(f, 0.25, 1)));
    if (f > 0) {
      for (const [id, at] of Object.entries(last)) {
        if (!shown.has(id)) continue;
        const park = { x: id === 'layout' || id === 'data' ? -60 : innerWidth + 60, y: at.y };
        carriers[id].style.transform = `translate(${at.x + (park.x - at.x) * f * f}px, ${at.y}px)`;
      }
    }

    if (t < 1) raf = requestAnimationFrame(frame);
    else stop();
  };
  raf = requestAnimationFrame(frame);
}
