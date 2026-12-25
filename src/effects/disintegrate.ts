// Particle disintegration: touching the letters breaks them into pencil dust.
const box = document.querySelector<HTMLElement>('[data-dust]');
if (box && !matchMedia('(prefers-reduced-motion: reduce)').matches) setup(box);

interface Grain { x: number; y: number; hx: number; hy: number; vx: number; vy: number; loose: boolean }

function setup(box: HTMLElement) {
  const svg = box.querySelector('svg')!;
  const canvas = box.querySelector('canvas')!;
  const g = canvas.getContext('2d')!;
  const note = document.querySelector<HTMLElement>('[data-dust-note]')!;
  const reset = document.querySelector<HTMLButtonElement>('[data-dust-reset]')!;
  let grains: Grain[] = [];
  let ink = '', running = false, returning = false, width = 0, height = 0;
  note.hidden = false;

  // Sample points along every stroke of the drawn letters.
  function sample() {
    const base = box.getBoundingClientRect();
    width = base.width; height = base.height + 160;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = width * ratio; canvas.height = height * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    grains = [];
    const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
    const spread = Math.max(1.4, scale * 1.1);
    svg.querySelectorAll('path').forEach((path) => {
      const m = path.getScreenCTM()!;
      const length = path.getTotalLength();
      for (let at = 0; at <= length; at += Math.max(0.16, 2.1 / scale)) {
        const p = path.getPointAtLength(at).matrixTransform(m);
        for (let k = 0; k < 2; k++) {
          const x = p.x - base.left + (Math.random() - 0.5) * spread;
          const y = p.y - base.top + (Math.random() - 0.5) * spread;
          grains.push({ x, y, hx: x, hy: y, vx: 0, vy: 0, loose: false });
        }
      }
    });
    ink = getComputedStyle(box).color;
  }

  function draw() {
    g.clearRect(0, 0, width, height);
    g.fillStyle = ink;
    for (const p of grains) g.fillRect(p.x - 1, p.y - 1, 2.2, 2.2);
  }

  function step() {
    let moving = false;
    const floor = height - 3;
    for (const p of grains) {
      if (returning) {
        p.x += (p.hx - p.x) * 0.12; p.y += (p.hy - p.y) * 0.12;
        if (Math.abs(p.hx - p.x) + Math.abs(p.hy - p.y) > 0.4) moving = true;
        else { p.x = p.hx; p.y = p.hy; p.loose = false; p.vx = p.vy = 0; }
      } else if (p.loose && p.y < floor) {
        p.vy += 0.32; p.vx *= 0.97;
        p.x += p.vx + (Math.random() - 0.5) * 0.6; p.y = Math.min(floor - Math.random() * 3, p.y + p.vy);
        moving = true;
      }
    }
    draw();
    if (moving) requestAnimationFrame(step);
    else { running = false; returning = false; }
  }
  const run = () => { if (!running) { running = true; requestAnimationFrame(step); } };

  function touch(e: PointerEvent) {
    if (returning) return;
    if (!box.classList.contains('is-live')) { sample(); box.classList.add('is-live'); draw(); }
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const reach = Math.max(26, width * 0.035);
    let hit = false;
    for (const p of grains) {
      const dx = p.x - x, dy = p.y - y;
      if (p.loose || dx * dx + dy * dy > reach * reach) continue;
      p.loose = hit = true;
      p.vx = dx * 0.12 + (e.movementX || 0) * 0.15 + (Math.random() - 0.5) * 2;
      p.vy = dy * 0.08 - Math.random() * 3;
    }
    if (hit) { reset.hidden = false; run(); }
  }
  box.addEventListener('pointermove', touch);
  box.addEventListener('pointerdown', touch);
  reset.addEventListener('click', () => { returning = true; reset.hidden = true; run(); });
  addEventListener('resize', () => { box.classList.remove('is-live'); reset.hidden = true; });
  addEventListener('themechange', () => { ink = getComputedStyle(box).color; draw(); });
}
export {};
