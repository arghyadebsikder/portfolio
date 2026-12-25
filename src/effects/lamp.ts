// The lamp cord is a small rope: seven points held together by fixed lengths. It hangs, swings when the page
// scrolls, and follows the hand that pulls it. Let go after a good pull and the light switches.
import { switchTheme } from './theme';

const lamp = document.querySelector<HTMLButtonElement>('[data-lamp]');
if (lamp) setup(lamp);

function setup(lamp: HTMLButtonElement) {
  const head = lamp.querySelector<SVGGElement>('[data-lamp-head]')!;
  const cord = lamp.querySelector<SVGPathElement>('[data-lamp-cord]')!;
  const bead = lamp.querySelector<SVGCircleElement>('[data-lamp-bead]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const TOP = { x: 44, y: 36 };
  const LENGTH = 46, PARTS = 6, ARMED = 24, FAR = 62;
  const part = LENGTH / PARTS;
  const points = Array.from({ length: PARTS + 1 }, (_, i) => ({ x: TOP.x, y: TOP.y + i * part, px: TOP.x, py: TOP.y + i * part }));
  const end = points[PARTS];
  let hand: { x: number; y: number } | null = null;
  let swing = 0, spin = 0, raf = 0, calm = 0, last = 0;

  function step() {
    // The shade is a heavy pendulum that the cord tugs at.
    spin += -swing * 0.03 + (points[1].x - points[0].x) * 0.006;
    spin *= 0.94;
    swing += spin;
    points[0].x = TOP.x - swing * 1.05;
    points[0].y = TOP.y;
    for (let i = 1; i <= PARTS; i++) {
      const p = points[i];
      const vx = (p.x - p.px) * 0.965, vy = (p.y - p.py) * 0.965;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy + 0.55;
    }
    if (hand) { end.x = hand.x; end.y = hand.y; }
    const stretch = hand ? Math.max(1, Math.hypot(hand.x - points[0].x, hand.y - points[0].y) / LENGTH) : 1;
    for (let k = 0; k < 10; k++) {
      for (let i = 1; i <= PARTS; i++) {
        const a = points[i - 1], b = points[i];
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
        const pull = (d - part * stretch) / d;
        const heldA = i === 1, heldB = i === PARTS && hand;
        const share = heldA || heldB ? 1 : 0.5;
        if (!heldA) { a.x += dx * pull * share; a.y += dy * pull * share; }
        if (!heldB) { b.x -= dx * pull * share; b.y -= dy * pull * share; }
      }
    }
  }

  function draw() {
    let d = `M${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 1; i < PARTS; i++) {
      const p = points[i], q = points[i + 1];
      d += `Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${((p.x + q.x) / 2).toFixed(1)} ${((p.y + q.y) / 2).toFixed(1)}`;
    }
    cord.setAttribute('d', `${d}L${end.x.toFixed(1)} ${end.y.toFixed(1)}`);
    bead.setAttribute('cx', end.x.toFixed(1));
    bead.setAttribute('cy', (end.y + 4).toFixed(1));
    head.style.transform = `rotate(${swing.toFixed(2)}deg)`;
  }

  function frame(now: number) {
    raf = 0;
    // The same speed on 60 and 120 Hz screens.
    // A frame's time can be a little earlier than the moment run() was called, so it is never taken as less than zero.
    const gap = Math.max(0, now - last);
    const steps = Math.min(4, Math.round(gap / 16.7) || (gap > 8 ? 1 : 0));
    if (steps) last = now;
    for (let i = 0; i < steps; i++) step();
    draw();
    const energy = points.reduce((s, p) => s + Math.abs(p.x - p.px) + Math.abs(p.y - p.py - 0), 0) + Math.abs(spin) * 10;
    calm = energy < 0.35 && !hand ? calm + 1 : 0;
    if (calm < 30) raf = requestAnimationFrame(frame);
  }
  const run = () => { calm = 0; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const flip = () => {
    const r = lamp.getBoundingClientRect();
    return switchTheme(r.left + 32, r.top + 36);
  };

  let from = { x: 0, y: 0 }, moved = false, wasDrag = false;
  lamp.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    from = { x: e.clientX, y: e.clientY }; moved = false; wasDrag = false;
    lamp.setPointerCapture(e.pointerId);
    lamp.classList.add('is-held');
  });
  lamp.addEventListener('pointermove', (e) => {
    if (!lamp.classList.contains('is-held')) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    // The cord gives a little, then holds: the further you pull, the less it follows.
    const down = dy > 0 ? FAR * (1 - Math.exp(-dy / FAR)) : dy * 0.7;
    const side = 46 * Math.tanh(dx / 60);
    hand = { x: TOP.x + side, y: TOP.y + LENGTH + down };
    const armed = down > ARMED;
    if (armed !== lamp.classList.contains('is-armed')) {
      lamp.classList.toggle('is-armed', armed);
      if (armed) navigator.vibrate?.(8);
    }
    run();
  });
  const release = () => {
    if (!lamp.classList.contains('is-held')) return;
    const armed = lamp.classList.contains('is-armed');
    lamp.classList.remove('is-held', 'is-armed');
    hand = null;
    wasDrag = moved;
    if (!moved) return;
    end.py = end.y + 9; // the cord flies back up
    run();
    if (armed) flip();
  };
  lamp.addEventListener('pointerup', release);
  lamp.addEventListener('pointercancel', () => { lamp.classList.remove('is-armed'); release(); });

  // A press, a tap or the keyboard: the cord is tugged for you.
  lamp.addEventListener('click', () => {
    if (wasDrag) { wasDrag = false; return; }
    if (!reduced.matches) {
      hand = { x: TOP.x - 3, y: TOP.y + LENGTH + 20 };
      run();
      setTimeout(() => { hand = null; end.py = end.y + 8; run(); }, 110);
    }
    setTimeout(flip, reduced.matches ? 0 : 120);
  });

  if (reduced.matches) return;
  const push = (x: number) => { points.forEach((p, i) => { p.px -= (x * i) / PARTS; }); run(); };
  let lastY = scrollY, lastPush = 0;
  addEventListener('scroll', () => {
    const by = scrollY - lastY;
    lastY = scrollY;
    if (hand || Math.abs(by) < 12 || performance.now() - lastPush < 260) return;
    lastPush = performance.now();
    push(Math.max(-3, Math.min(3, by * 0.05)));
  }, { passive: true });
  // One small swing, so it is clear that the cord can be pulled.
  setTimeout(() => push(4.5), 1400);
}
