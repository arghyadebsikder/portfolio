// The footer tray: parts from the workbench that can be picked up and thrown. Sleeps when still.
// The first name hangs in the middle. The parts drop on it, and a letter that is pressed down far enough comes loose, takes
// its neighbours along, and from then on is a part like all the others.
const tray = document.querySelector<HTMLElement>('[data-tray]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (tray && !reduced) {
  const observer = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { observer.disconnect(); start(tray); }
  }, { rootMargin: '0px 0px -80px' });
  observer.observe(tray);
}

interface Body { x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; shape: Path2D; red: boolean; inside: boolean; letter?: number; home?: { x: number; y: number }; due?: number }

const WRITE = 1.1, DROP = 1.7; // seconds: the name is drawn first, then the parts drop

function start(el: HTMLElement) {
  const canvas = el.querySelector('canvas')!;
  const g = canvas.getContext('2d');
  if (!g) return;
  const paths = Object.entries(JSON.parse(el.dataset.tools!) as Record<string, string>);
  el.classList.add('is-live');
  document.querySelector<HTMLElement>('[data-tray-note]')!.hidden = false;

  let w = 0, h = 0, ink = '', red = '', fill = '';
  const colours = () => {
    const css = getComputedStyle(document.documentElement);
    ink = css.getPropertyValue('--ink'); red = css.getPropertyValue('--p2'); fill = css.getPropertyValue('--sheet');
  };
  const letters: Body[] = [];
  /** Where the letters hang: one row in the middle, as large as the tray allows. */
  const hang = () => {
    const r = Math.min(44, w / (letters.length * 2.16 + 1), h / 6);
    letters.forEach((b, i) => {
      const home = { x: w / 2 + (i - (letters.length - 1) / 2) * r * 2.12, y: h * 0.44 };
      b.r = r;
      if (b.home) Object.assign(b, home, { home });
    });
  };
  const resize = () => {
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio || 1, 2);
    w = rect.width; h = rect.height;
    canvas.width = w * ratio; canvas.height = h * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    hang();
    draw(); // a new size empties the canvas
    wake();
  };

  const radius = () => Math.max(30, Math.min(52, Math.min(el.clientWidth, 640) / 11));
  const bodies: Body[] = paths.map(([name, d], i) => {
    const r = radius() * (name === 'wheel' ? 1.15 : 1);
    return {
      x: ((i + 0.5) / paths.length) * el.clientWidth, y: -r - i * 40, vx: (i % 2 ? -1 : 1) * 40, vy: 0,
      a: (i - 3) * 0.2, va: 0, r, shape: new Path2D(d), red: name === 'pen' || name === 'trophy', inside: false,
    };
  });

  (JSON.parse(el.dataset.letters || '[]') as string[]).forEach((d, i) => letters.push({
    x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, r: 30, shape: new Path2D(d), red: false, inside: true, letter: i, home: { x: 0, y: 0 },
  }));
  const parts = bodies.length;
  bodies.push(...letters);
  const drop = letters.length ? DROP : 0;
  let clock = 0;

  function loosen(b: Body) {
    if (!b.home) return;
    b.home = b.due = undefined;
    b.va += (b.letter! % 2 ? -1 : 1) * 1.4;
    // The letters hold on to each other, so the ones next to it follow a moment later.
    for (const next of letters) if (next.home && Math.abs(next.letter! - b.letter!) === 1) next.due ??= 0.16 + 0.05 * (next.letter! % 3);
  }

  let held: Body | null = null;
  let pointer = { x: 0, y: 0, px: 0, py: 0, t: 0 };
  let running = false, last = 0, quiet = 0, visible = true;

  function draw() {
    g!.clearRect(0, 0, w, h);
    for (const b of bodies) {
      g!.save();
      g!.translate(b.x, b.y);
      g!.rotate(b.a);
      const s = (b.r * 1.9) / 100;
      g!.scale(s, s);
      g!.translate(-50, -50);
      g!.lineCap = g!.lineJoin = 'round';
      g!.fillStyle = fill;
      g!.beginPath(); g!.arc(50, 50, 50, 0, 7); g!.fill();
      g!.strokeStyle = b.red ? red : ink;
      g!.lineWidth = 2.2 / s;
      if (b.letter !== undefined && clock < WRITE) { // the pen writes the name
        const from = b.letter * 0.09, t = Math.max(0, Math.min(1, (clock - from) / (WRITE - 0.09 * (letters.length - 1))));
        if (t > 0) { g!.setLineDash([420 * t * t * (3 - 2 * t), 420]); g!.stroke(b.shape); g!.setLineDash([]); }
      } else g!.stroke(b.shape);
      g!.restore();
    }
  }

  function step(dt: number) {
    clock += dt;
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      if (b === held || (i < parts && clock < drop)) continue;
      if (b.home) {
        // A hanging letter gives way and springs back, until it is pushed too far.
        if (b.due !== undefined && (b.due -= dt) <= 0 || Math.hypot(b.x - b.home.x, b.y - b.home.y) > b.r * 0.42) loosen(b);
        else {
          b.vx += (-190 * (b.x - b.home.x) - 9 * b.vx) * dt; b.vy += (-190 * (b.y - b.home.y) - 9 * b.vy) * dt;
          b.va += (-120 * b.a - 9 * b.va) * dt;
          b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
          continue;
        }
      }
      b.vy += 1500 * dt;
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.62; }
      if (b.x > w - b.r) { b.x = w - b.r; b.vx = -Math.abs(b.vx) * 0.62; }
      if (b.y > h - b.r) {
        b.y = h - b.r;
        b.vy = Math.abs(b.vy) < 90 ? 0 : -Math.abs(b.vy) * 0.48;
        b.vx *= 0.96;
        b.va = b.vx / b.r; // rolling
      }
      // Parts drop in from above; once inside, the lid keeps them there.
      if (b.y >= b.r) b.inside = true;
      else if (b.inside) { b.y = b.r; b.vy = Math.abs(b.vy) * 0.5; }
    }
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          if (i < parts && clock < drop) continue; // still waiting above the tray
          const p = bodies[i], q = bodies[j];
          const dx = q.x - p.x, dy = q.y - p.y;
          const dist = Math.hypot(dx, dy) || 0.01;
          const overlap = p.r + q.r - dist;
          if (overlap <= 0) continue;
          const nx = dx / dist, ny = dy / dist;
          const wp = p === held ? 0 : q === held ? 1 : 0.5;
          p.x -= nx * overlap * wp; p.y -= ny * overlap * wp;
          q.x += nx * overlap * (1 - wp); q.y += ny * overlap * (1 - wp);
          const closing = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
          if (closing < 0) {
            const k = -closing * 0.72;
            p.vx -= nx * k * wp; p.vy -= ny * k * wp;
            q.vx += nx * k * (1 - wp); q.vy += ny * k * (1 - wp);
            if (closing > -70) { // leaning on each other: they rub, so a pile comes to rest
              for (const b of [p, q]) if (b !== held) { b.va *= 0.93; b.vx *= 0.985; }
            } else { p.va -= k / 90; q.va += k / 90; }
          }
        }
        const b = bodies[i];
        if (b !== held) { b.x = Math.max(b.r, Math.min(w - b.r, b.x)); b.y = Math.min(h - b.r, b.y); }
      }
    }
  }

  function loop(now: number) {
    const dt = Math.min(0.032, Math.max(0, now - last) / 1000 || 0.016);
    last = now;
    const before = bodies.map((b) => [b.x, b.y, b.a]);
    step(dt / 2); step(dt / 2);
    draw();
    const moving = held || bodies.some((b, i) => {
      const [x, y, a] = before[i]; // what is seen to move, not the speed: in a pile, gravity always pulls a little
      return Math.hypot(b.x - x, b.y - y) > 20 * dt || Math.abs(b.a - a) * b.r > 20 * dt || b.y < b.r || b.due !== undefined;
    }) || clock < WRITE;
    quiet = moving ? 0 : quiet + dt;
    if (quiet < 0.8 && visible) requestAnimationFrame(loop);
    else running = false;
  }
  function wake() {
    quiet = 0;
    if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(loop); }
  }

  const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const under = (x: number, y: number) => [...bodies].reverse().find((b) => Math.hypot(b.x - x, b.y - y) <= b.r);

  // On touch screens a swipe over empty tray space still scrolls the page.
  canvas.addEventListener('touchstart', (e) => {
    const r = canvas.getBoundingClientRect();
    if (under(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top)) e.preventDefault();
  }, { passive: false });

  canvas.addEventListener('pointerdown', (e) => {
    const p = at(e);
    held = under(p.x, p.y) ?? null;
    if (!held) return;
    loosen(held);
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'var(--pointer-grabbing, grabbing)';
    pointer = { ...p, px: p.x, py: p.y, t: performance.now() };
    wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = at(e);
    if (!held) { canvas.style.cursor = under(p.x, p.y) ? 'var(--pointer-grab, grab)' : ''; return; }
    const now = performance.now();
    const dt = Math.max(0.008, (now - pointer.t) / 1000);
    held.vx = Math.max(-2600, Math.min(2600, (p.x - pointer.x) / dt));
    held.vy = Math.max(-2600, Math.min(2600, (p.y - pointer.y) / dt));
    held.x += p.x - pointer.x; held.y += p.y - pointer.y;
    pointer = { ...p, px: pointer.x, py: pointer.y, t: now };
    wake();
  });
  const release = () => {
    if (!held) return;
    if (performance.now() - pointer.t > 90) { held.vx = 0; held.vy = 0; }
    held.va = held.vx / 160;
    held = null;
    canvas.style.cursor = '';
    wake();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  colours();
  addEventListener('themechange', () => { colours(); draw(); });
  new ResizeObserver(resize).observe(el);
  new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; if (visible) wake(); }).observe(el);
}
export {};
