// One pen line runs from stop to stop. The pen draws it as the visitor scrolls, and can be taken by hand and
// dragged along. The line itself is a string: cross it with the mouse and it swings.
const box = document.querySelector<HTMLElement>('[data-journey]');
if (box) setup(box);

interface Segment {
  path: SVGPathElement; a: { x: number; y: number }; b: { x: number; y: number };
  sway: number; from: number; to: number; length: number;
  pull: number; plucked: number; // how far it was pulled aside, and when it was let go
}

function setup(box: HTMLElement) {
  const svg = box.querySelector<SVGSVGElement>('.line')!;
  const stops = [...box.querySelectorAll<HTMLElement>('[data-stop]')];
  const steps = [...box.querySelectorAll<HTMLElement>('[data-step]')];
  const rider = box.querySelector<HTMLElement>('[data-rider]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let segments: Segment[] = [];
  let centres: number[] = [];
  let radius = 56;
  let pen = -Infinity;   // how far down the pen is, in pixels from the top of the box
  let drawn = -Infinity; // the furthest it has been: a drawn line stays drawn
  let held = false, near = false, raf = 0, last = 0;
  let hand = 0;                      // where the visitor holds the pen
  let resting: number | null = null; // where it was let go; scrolling frees it again

  const shape = (s: Segment, aside = 0) => {
    const mid = (s.a.y + s.b.y) / 2, o = s.sway + aside;
    return `M${s.a.x} ${s.a.y}C${s.a.x + o} ${mid} ${s.b.x + o} ${mid} ${s.b.x} ${s.b.y}`;
  };

  function layout() {
    const points = stops.map((stop) => {
      let x = stop.offsetWidth / 2, y = stop.offsetHeight / 2;
      for (let el: HTMLElement | null = stop; el && el !== box; el = el.offsetParent as HTMLElement | null) { x += el.offsetLeft; y += el.offsetTop; }
      return { x, y };
    });
    radius = stops[0].offsetHeight / 2;
    centres = points.map((p) => p.y);
    svg.replaceChildren();
    segments = points.slice(1).map((p, i) => {
      const q = points[i];
      const s: Segment = {
        path: document.createElementNS('http://www.w3.org/2000/svg', 'path'),
        a: { x: q.x, y: q.y + radius }, b: { x: p.x, y: p.y - radius },
        sway: Math.abs(q.x - p.x) < 2 ? (i % 2 ? 34 : -22) : 0, // stops in a column: let the line wander
        from: q.y, to: p.y, length: 0, pull: 0, plucked: 0,
      };
      s.path.setAttribute('d', shape(s));
      s.length = s.path.getTotalLength();
      s.path.setAttribute('pathLength', '1');
      svg.appendChild(s.path);
      return s;
    });
    if (pen > -Infinity) draw(performance.now());
  }

  /** The point of the line at a given height. */
  function pointAt(s: Segment, y: number) {
    let lo = 0, hi = s.length;
    for (let i = 0; i < 9; i++) {
      const mid = (lo + hi) / 2;
      if (s.path.getPointAtLength(mid).y < y) lo = mid; else hi = mid;
    }
    const p = s.path.getPointAtLength(lo);
    return { x: p.x, y: p.y, share: s.length ? lo / s.length : 0 };
  }

  function draw(now: number) {
    let swinging = false;
    drawn = Math.max(drawn, pen);
    for (const s of segments) {
      let aside = 0;
      if (s.pull) {
        const t = Math.max(0, now - s.plucked) / 1000;
        aside = s.pull * Math.exp(-3.6 * t) * Math.cos(t * 26);
        if (Math.exp(-3.6 * t) < 0.02) { s.pull = 0; aside = 0; } else swinging = true;
        s.path.setAttribute('d', shape(s, aside));
      }
      const share = drawn >= s.b.y ? 1 : drawn <= s.a.y ? 0 : pointAt(s, drawn).share;
      s.path.style.strokeDashoffset = String(1 - share);
      s.path.style.visibility = share ? 'visible' : 'hidden';
    }

    let here = 0;
    centres.forEach((y, i) => {
      if (drawn >= y - radius * 1.3) stops[i].classList.add('is-drawn');
      if (Math.abs(y - pen) < Math.abs(centres[here] - pen)) here = i;
    });
    steps.forEach((step, i) => step.classList.toggle('is-here', i === here && pen > centres[i] - radius * 1.3 && pen < centres[i] + radius * 2.2));

    const on = segments.find((s) => pen > s.a.y && pen < s.b.y);
    rider.classList.toggle('is-under', !on);
    if (on) { const p = pointAt(on, pen); rider.style.transform = `translate(${p.x}px, ${p.y}px)`; }
    return swinging;
  }

  const wanted = () => Math.max(centres[0], Math.min(centres[centres.length - 1], innerHeight * 0.6 - box.getBoundingClientRect().top));

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    if (pen === -Infinity) pen = centres[0];
    const goal = held ? hand : resting ?? wanted();
    pen += (goal - pen) * (1 - Math.exp(-(held ? 22 : 9) * dt));
    if (Math.abs(goal - pen) < 0.3) pen = goal;
    const swinging = draw(now);
    if (pen !== goal || swinging || held) raf = requestAnimationFrame(frame);
  }
  const run = () => { if (!raf && near) { last = performance.now() - 16; raf = requestAnimationFrame(frame); } };

  if (reduced) {
    new ResizeObserver(() => { layout(); pen = centres[centres.length - 1]; draw(0); }).observe(box);
    return;
  }

  box.classList.add('is-drawing');
  rider.hidden = false;
  new ResizeObserver(() => { layout(); run(); }).observe(box);
  new IntersectionObserver(([e]) => { near = e.isIntersecting; run(); }, { rootMargin: '0px 0px -30% 0px' }).observe(box);

  addEventListener('scroll', () => { if (!held) resting = null; run(); }, { passive: true });

  let grip = 0;
  rider.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    held = true;
    hand = pen;
    grip = e.clientY - box.getBoundingClientRect().top - pen;
    rider.setPointerCapture(e.pointerId);
    rider.classList.add('is-held');
    run();
  });
  rider.addEventListener('pointermove', (e) => {
    if (!held) return;
    hand = Math.max(centres[0], Math.min(centres[centres.length - 1], e.clientY - box.getBoundingClientRect().top - grip));
    run();
  });
  const drop = () => { if (!held) return; held = false; resting = hand; rider.classList.remove('is-held'); run(); };
  rider.addEventListener('pointerup', drop);
  rider.addEventListener('pointercancel', drop);

  // Plucking: the mouse goes from one side of the line to the other.
  let side = 0, on: Segment | undefined;
  box.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || held) return;
    const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    // Not close to the pen: the line would swing it away from the hand that reaches for it.
    const s = Math.abs(y - pen) > 70 ? segments.find((q) => y > q.a.y + 6 && y < q.b.y - 6 && y < drawn) : undefined;
    if (!s) { side = 0; on = undefined; return; }
    const now = Math.sign(x - pointAt(s, y).x);
    if (s === on && side && now && now !== side) {
      s.pull = Math.max(14, Math.min(60, Math.abs(e.movementX) * 2.4)) * now;
      s.plucked = performance.now();
      run();
    }
    side = now; on = s;
  });

  // Pressing a stop draws its picture again.
  stops.forEach((stop) => stop.addEventListener('click', () => {
    stop.classList.remove('is-drawn');
    void stop.offsetWidth;
    stop.classList.add('is-drawn');
  }));
}
export {};
