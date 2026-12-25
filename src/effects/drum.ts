// The cylinder carousel: results wrap around a turning paper drum. Drag, arrow keys, buttons or sideways scroll.
const drum = document.querySelector<HTMLElement>('[data-drum]:not(.is-flat)');
if (drum) setup(drum);

function setup(drum: HTMLElement) {
  const ring = drum.querySelector<HTMLElement>('.ring')!;
  const faces = [...ring.querySelectorAll<HTMLElement>('.face')];
  const n = faces.length;
  const loop = n >= 8;
  const step = loop ? 360 / n : 45;

  // Fewer than eight results: fill the rest of the drum with blank paper, and stop at both ends.
  const blanks: HTMLElement[] = [];
  for (let i = n; !loop && i < 8; i++) {
    const li = document.createElement('li');
    li.className = 'face sheet is-blank';
    li.setAttribute('aria-hidden', 'true');
    for (const a of faces[0].attributes) if (a.name.startsWith('data-astro')) li.setAttribute(a.name, '');
    ring.appendChild(li);
    blanks.push(li);
  }
  drum.classList.add('is-3d');

  const max = (n - 1) * step;
  let rot = step * Math.min(1, n - 1);
  let velocity = 0, target: number | null = null, raf = 0, dragging = false;

  const radius = () => (faces[0].offsetWidth / 2) / Math.tan((step * Math.PI) / 360) + 36;

  function draw() {
    const R = radius();
    const place = (el: HTMLElement, angle: number) => {
      const a = ((((angle - rot) % 360) + 540) % 360) - 180;
      el.style.transform = `translateZ(${-R}px) rotateX(-4deg) rotateY(${a}deg) translateZ(${R}px)`;
      const front = Math.abs(a) < 80;
      el.style.visibility = front ? 'visible' : 'hidden';
      el.classList.toggle('is-side', Math.abs(a) > step / 2);
      el.style.zIndex = String(Math.round(1000 - Math.abs(a)));
    };
    faces.forEach((el, i) => place(el, i * step));
    blanks.forEach((el, i) => place(el, (n + i) * step));
  }

  const clampRot = (v: number) => (loop ? v : Math.max(-14, Math.min(max + 14, v)));
  const snap = (v: number) => {
    const s = Math.round(v / step) * step;
    return loop ? s : Math.max(0, Math.min(max, s));
  };

  function tick() {
    raf = 0;
    if (dragging) return;
    if (target === null) {
      rot = clampRot(rot + velocity);
      velocity *= 0.93;
      if (Math.abs(velocity) < 0.35 || (!loop && (rot < 0 || rot > max))) target = snap(rot + velocity * 6);
    } else {
      rot += (target - rot) * 0.14;
      if (Math.abs(target - rot) < 0.05) { rot = target; target = null; velocity = 0; draw(); return; }
    }
    draw();
    run();
  }
  const run = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const goTo = (i: number) => {
    const wanted = i * step;
    target = loop ? wanted + Math.round((rot - wanted) / 360) * 360 : Math.max(0, Math.min(max, wanted));
    velocity = 0;
    run();
  };

  let x0 = 0, rot0 = 0, lastX = 0, moved = 0;
  ring.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    x0 = lastX = e.clientX; rot0 = rot; velocity = 0; target = null; moved = 0;
  });
  addEventListener('pointermove', (e) => {
    if (!dragging) return;
    moved = Math.max(moved, Math.abs(e.clientX - x0));
    if (moved > 6) drum.classList.add('is-dragging');
    velocity = -(e.clientX - lastX) * 0.28;
    lastX = e.clientX;
    rot = clampRot(rot0 - (e.clientX - x0) * 0.28);
    draw();
  }, { passive: true });
  const up = () => {
    if (!dragging) return;
    dragging = false;
    drum.classList.remove('is-dragging');
    run();
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  // A drag must not open a certificate.
  ring.addEventListener('click', (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);

  ring.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    target = null;
    velocity = e.deltaX * 0.06;
    run();
  }, { passive: false });

  const current = () => Math.round(rot / step);
  drum.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = current() + (e.key === 'ArrowRight' ? 1 : -1);
    const i = ((next % n) + n) % n;
    goTo(loop ? next : Math.max(0, Math.min(n - 1, next)));
    if (document.activeElement?.closest('.ring')) faces[loop ? i : Math.max(0, Math.min(n - 1, next))].querySelector('button')?.focus({ preventScroll: true });
  });
  ring.addEventListener('focusin', (e) => {
    const i = faces.indexOf((e.target as HTMLElement).closest('.face') as HTMLElement);
    if (i >= 0 && !dragging && (e.target as HTMLElement).matches(':focus-visible')) goTo(i);
    ring.scrollLeft = 0;
  });
  drum.querySelectorAll<HTMLButtonElement>('[data-turn]').forEach((b) =>
    b.addEventListener('click', () => goTo(current() + Number(b.dataset.turn))));
  addEventListener('resize', draw);
  draw();
}
export {};
