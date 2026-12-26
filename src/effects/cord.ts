// The cord is a small rope: eight points held together by fixed lengths. It hangs, swings when the page scrolls,
// and follows the hand that pulls it. Let go after a good pull: it glides back up, and the theme switches as it arrives.
import { fetchDrawings, switchTheme } from './theme';

const cord = document.querySelector<HTMLButtonElement>('[data-cord]');
if (cord) setup(cord);

function setup(cord: HTMLButtonElement) {
  const rope = cord.querySelector<SVGPathElement>('[data-cord-rope]')!;
  const grip = cord.querySelector<SVGGElement>('[data-cord-end]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const TOP = { x: 30, y: -30 }; // above the edge of the page, so the cord comes from somewhere
  const LENGTH = 92, PARTS = 7, ARMED = 24, FAR = 62, AIR = 0.958;
  const part = LENGTH / PARTS;
  const points = Array.from({ length: PARTS + 1 }, (_, i) => ({ x: TOP.x, y: TOP.y + i * part, px: TOP.x, py: TOP.y + i * part }));
  const end = points[PARTS];
  let hand: { x: number; y: number } | null = null;
  let grasp = 0.55;             // how closely the end follows the hand
  let stretch = 1, shrink = 0;  // how far the cord is pulled out, and how fast that changes
  let onHome: (() => void) | null = null;
  let raf = 0, calm = 0, last = 0;

  function step() {
    for (let i = 1; i <= PARTS; i++) {
      const p = points[i];
      const vx = (p.x - p.px) * AIR, vy = (p.y - p.py) * AIR;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy + 0.5;
    }
    if (hand) {
      end.x += (hand.x - end.x) * grasp; end.y += (hand.y - end.y) * grasp;
      stretch = Math.max(1, Math.hypot(end.x - TOP.x, end.y - TOP.y) / LENGTH);
      shrink = 0;
    } else {
      // Let go, the cord winds back like a blind with a brake: it sets off softly and arrives softly.
      shrink += (1 - stretch) * 0.03 - shrink * 0.346;
      stretch = Math.max(1, stretch + shrink);
      if (onHome && stretch < 1.08) { onHome(); onHome = null; }
    }
    for (let k = 0; k < 12; k++) {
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
    // Winding back must not throw the cord upwards, or its end would fly off the top of the screen.
    if (!hand) for (const p of points) p.py = Math.min(p.py, p.y + 0.3);
  }

  function draw() {
    let d = `M${points[0].x} ${points[0].y}`;
    for (let i = 1; i < PARTS; i++) {
      const p = points[i], q = points[i + 1];
      d += `Q${p.x.toFixed(1)} ${p.y.toFixed(1)} ${((p.x + q.x) / 2).toFixed(1)} ${((p.y + q.y) / 2).toFixed(1)}`;
    }
    rope.setAttribute('d', `${d}L${end.x.toFixed(1)} ${end.y.toFixed(1)}`);
    const before = points[PARTS - 1];
    const lean = (Math.atan2(before.x - end.x, end.y - before.y) * 180) / Math.PI;
    grip.setAttribute('transform', `translate(${end.x.toFixed(1)} ${end.y.toFixed(1)}) rotate(${lean.toFixed(1)})`);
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
    const energy = points.reduce((s, p) => s + Math.abs(p.x - p.px) + Math.abs(p.y - p.py), 0);
    calm = energy < 0.35 && !hand && stretch < 1.001 ? calm + 1 : 0;
    if (calm < 30) raf = requestAnimationFrame(frame);
  }
  const run = () => { calm = 0; if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  const flip = () => {
    fetchDrawings();
    onHome = () => { const r = cord.getBoundingClientRect(); switchTheme(r.left + end.x, r.top + end.y + 13); };
    if (reduced.matches) { stretch = 1; onHome(); onHome = null; }
  };

  let from = { x: 0, y: 0 }, moved = false, wasDrag = false;
  cord.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    from = { x: e.clientX, y: e.clientY }; moved = false; wasDrag = false;
    cord.setPointerCapture(e.pointerId);
    cord.classList.add('is-held');
  });
  cord.addEventListener('pointermove', (e) => {
    if (!cord.classList.contains('is-held')) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    grasp = 0.55;
    // The cord gives a little, then holds: the further you pull, the less it follows.
    const down = dy > 0 ? FAR * (1 - Math.exp(-dy / FAR)) : dy * 0.7;
    const side = 46 * Math.tanh(dx / 60);
    hand = { x: TOP.x + side, y: TOP.y + LENGTH + down };
    const armed = down > ARMED;
    if (armed !== cord.classList.contains('is-armed')) {
      cord.classList.toggle('is-armed', armed);
      if (armed) navigator.vibrate?.(8);
    }
    run();
  });
  const release = () => {
    if (!cord.classList.contains('is-held')) return;
    const armed = cord.classList.contains('is-armed');
    cord.classList.remove('is-held', 'is-armed');
    hand = null;
    wasDrag = moved;
    if (!moved) return;
    run();
    if (armed) flip();
  };
  cord.addEventListener('pointerup', release);
  cord.addEventListener('pointercancel', () => { cord.classList.remove('is-armed'); release(); });

  // A press, a tap or the keyboard: the cord is tugged for you.
  cord.addEventListener('click', () => {
    if (wasDrag) { wasDrag = false; return; }
    if (!reduced.matches) {
      grasp = 0.17;
      hand = { x: TOP.x - 2, y: TOP.y + LENGTH + 22 };
      run();
      setTimeout(() => { hand = null; run(); flip(); }, 240);
    } else flip();
  });

  if (reduced.matches) return;
  const push = (x: number) => { points.forEach((p, i) => { p.px -= (x * i) / PARTS; }); run(); };
  let lastY = scrollY, lastPush = 0;
  addEventListener('scroll', () => {
    const by = scrollY - lastY;
    lastY = scrollY;
    if (hand || Math.abs(by) < 12 || performance.now() - lastPush < 260 || Math.abs(end.x - TOP.x) > 9) return;
    lastPush = performance.now();
    push(Math.max(-1.2, Math.min(1.2, by * 0.03)));
  }, { passive: true });
  cord.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && !hand) push(0.8); });
  // One small swing, so it is clear that the cord can be pulled.
  const greet = () => setTimeout(() => push(innerWidth < 861 ? 1.3 : 1.9), 900);
  if (document.documentElement.classList.contains('will-build')) addEventListener('built', greet, { once: true });
  else greet();
}
