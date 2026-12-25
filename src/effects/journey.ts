// One pen line runs from stop to stop and draws itself as the visitor scrolls.
const box = document.querySelector<HTMLElement>('[data-journey]');
if (box) setup(box);

function setup(box: HTMLElement) {
  const svg = box.querySelector<SVGSVGElement>('.line')!;
  const stops = [...box.querySelectorAll<HTMLElement>('[data-stop]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let segments: { path: SVGPathElement; from: number; to: number; done: number }[] = [];
  let centres: number[] = [];

  function layout() {
    const base = box.getBoundingClientRect();
    const points = stops.map((s) => {
      const r = s.getBoundingClientRect();
      return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2, r: r.height / 2 };
    });
    centres = points.map((p) => p.y);
    const kept = segments.map((s) => s.done);
    svg.replaceChildren();
    segments = points.slice(1).map((p, i) => {
      const a = points[i];
      const from = a.y + a.r, to = p.y - p.r, mid = (from + to) / 2;
      const sway = Math.abs(a.x - p.x) < 2 ? (i % 2 ? 34 : -22) : 0; // stops in a column: let the line wander
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', `M${a.x} ${from}C${a.x + sway} ${mid} ${p.x + sway} ${mid} ${p.x} ${to}`);
      path.setAttribute('pathLength', '1');
      for (const attr of svg.attributes) if (attr.name.startsWith('data-astro')) path.setAttribute(attr.name, '');
      svg.appendChild(path);
      return { path, from: a.y, to: p.y, done: kept[i] ?? 0 };
    });
    draw();
  }

  function draw() {
    const reach = reduced ? Infinity : innerHeight * 0.72 - box.getBoundingClientRect().top;
    centres.forEach((y, i) => { if (reach >= y) stops[i].classList.add('is-drawn'); });
    for (const s of segments) {
      const part = Math.max(0, Math.min(1, (reach - s.from) / (s.to - s.from)));
      s.done = Math.max(s.done, part); // a drawn line stays drawn
      s.path.style.strokeDashoffset = String(1 - s.done);
      s.path.style.visibility = s.done ? 'visible' : 'hidden';
    }
  }

  if (!reduced) box.classList.add('is-drawing');
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }, { passive: true });
  new ResizeObserver(layout).observe(box);
}
export {};
