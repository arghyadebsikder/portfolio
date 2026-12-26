// The cylinder carousel: results wrap around a turning paper drum. Drag, arrow keys, buttons or sideways scroll.
const drum = document.querySelector<HTMLElement>('[data-drum]:not(.is-flat)');
if (drum) setup(drum);

function setup(drum: HTMLElement) {
  const ring = drum.querySelector<HTMLElement>('.ring')!;
  const faces = [...ring.querySelectorAll<HTMLElement>('.face')];
  // Fewer than eight results do not reach around the drum, so they are printed on it again until they do.
  // It therefore turns without an end and never shows an empty sheet. The sheets at the back are hidden from everyone.
  const once = [...faces];
  while (faces.length < 8) for (const face of once) faces.push(ring.appendChild(face.cloneNode(true) as HTMLElement));
  const n = faces.length;
  const step = 360 / n;
  drum.classList.add('is-3d');

  let rot = 0;
  let velocity = 0, target: number | null = null, raf = 0, dragging = false;

  const radius = () => (faces[0].offsetWidth / 2) / Math.tan((step * Math.PI) / 360) + 36;

  function draw() {
    const R = radius();
    const place = (el: HTMLElement, angle: number) => {
      const a = ((((angle - rot) % 360) + 540) % 360) - 180;
      el.style.transform = `translateZ(${-R}px) rotateX(-4deg) rotateY(${a}deg) translateZ(${R}px)`;
      // One sheet in front and one at each side. The next ones fade in while the drum turns.
      const seen = Math.max(0, Math.min(1, (1.9 - Math.abs(a) / step) / 0.7));
      el.style.opacity = seen.toFixed(3);
      el.style.visibility = seen ? 'visible' : 'hidden';
      el.classList.toggle('is-side', Math.abs(a) > step / 2);
      el.style.zIndex = String(Math.round(1000 - Math.abs(a)));
    };
    faces.forEach((el, i) => place(el, i * step));
  }

  const snap = (v: number) => Math.round(v / step) * step;

  function tick() {
    raf = 0;
    if (dragging) return;
    if (target === null) {
      rot += velocity;
      velocity *= 0.93;
      if (Math.abs(velocity) < 0.35) target = snap(rot + velocity * 6);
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
    target = wanted + Math.round((rot - wanted) / 360) * 360;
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
    rot = rot0 - (e.clientX - x0) * 0.28;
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
    goTo(next);
    if (document.activeElement?.closest('.ring')) faces[((next % n) + n) % n].querySelector('button')?.focus({ preventScroll: true });
  });
  ring.addEventListener('focusin', (e) => {
    const i = faces.indexOf((e.target as HTMLElement).closest('.face') as HTMLElement);
    if (i >= 0 && !dragging && (e.target as HTMLElement).matches(':focus-visible')) goTo(i);
    ring.scrollLeft = 0;
  });
  drum.querySelectorAll<HTMLButtonElement>('[data-turn]').forEach((b) =>
    b.addEventListener('click', () => goTo(current() + Number(b.dataset.turn))));

  // Beside the list the drum has less room. It gets smaller until its three sheets fit, instead of covering the list.
  const beside = matchMedia('(min-width: 901px)');
  function fit() {
    ring.style.scale = '';
    ring.style.marginBottom = '';
    const turned = rot;
    rot = 0;
    draw();
    const edges = faces.filter((f) => Number(f.style.opacity) > 0.99).map((f) => f.getBoundingClientRect());
    rot = turned;
    draw();
    const wide = Math.max(...edges.map((r) => r.right)) - Math.min(...edges.map((r) => r.left));
    const size = beside.matches ? Math.min(1, (drum.clientWidth + 48) / wide) : 1;
    if (size === 1) return;
    ring.style.scale = size.toFixed(3);
    ring.style.marginBottom = `${Math.round(ring.offsetHeight * (size - 1))}px`;
  }
  addEventListener('resize', fit);
  fit();
}
export {};
