// The pop-up and its genie effect: a sheet is pulled out of the thing that was pressed, and sucked back on close.
import { SmoothScroll } from './smooth-scroll';

const viewer = document.querySelector<HTMLDialogElement>('[data-viewer]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const DURATION = 440;

if (viewer) setup(viewer);

function setup(viewer: HTMLDialogElement) {
  const slot = viewer.querySelector<HTMLElement>('[data-slot]')!;
  const label = viewer.querySelector<HTMLElement>('[data-label]')!;
  const sheet = viewer.querySelector<HTMLElement>('.viewer-sheet')!;
  const canvas = viewer.querySelector('canvas')!;
  let opener: HTMLElement | null = null;
  let moving = false;

  const rectOf = (el: HTMLElement | null) => {
    const r = el?.getBoundingClientRect();
    if (r && r.width && r.bottom > 0 && r.top < innerHeight) return r;
    return new DOMRect(innerWidth / 2 - 30, innerHeight - 20, 60, 20);
  };

  async function open(button: HTMLElement) {
    const template = document.querySelector<HTMLTemplateElement>(`template[data-detail="${CSS.escape(button.dataset.open!)}"]`);
    if (!template || moving) return;
    opener = button;
    slot.replaceChildren(template.content.cloneNode(true));
    label.textContent = template.dataset.label ?? '';
    viewer.setAttribute('aria-label', slot.querySelector('h3')?.textContent ?? label.textContent);
    slot.scrollTop = 0;
    SmoothScroll.lock('viewer');
    if (reduced.matches) { viewer.showModal(); return; }
    viewer.classList.add('is-moving');
    viewer.showModal();
    await animate(rectOf(opener), sheet.getBoundingClientRect(), false);
    viewer.classList.remove('is-moving');
  }

  async function close() {
    if (!viewer.open || moving) return;
    if (!reduced.matches) {
      viewer.classList.add('is-moving');
      await animate(rectOf(opener), sheet.getBoundingClientRect(), true);
    }
    viewer.close();
  }

  // A flat drawing of the sheet, cut into strips for the animation.
  function snapshot(to: DOMRect) {
    const off = document.createElement('canvas');
    off.width = Math.round(to.width); off.height = Math.round(to.height);
    const g = off.getContext('2d')!;
    const css = getComputedStyle(document.documentElement);
    const colour = (n: string) => css.getPropertyValue(n).trim();
    g.fillStyle = colour('--sheet'); g.fillRect(0, 0, off.width, off.height);
    g.strokeStyle = colour('--edge'); g.lineWidth = 3; g.strokeRect(0, 0, off.width, off.height);
    g.beginPath(); g.moveTo(0, 60); g.lineTo(off.width, 60); g.stroke();
    const pad = Math.min(48, off.width * 0.06), top = 90;
    const big = Math.min(140, off.width * 0.2);
    g.textBaseline = 'top';
    g.fillStyle = colour('--p1');
    g.font = `800 ${big}px ${colour('--font')}`;
    g.fillText(slot.querySelector('.award-result')?.textContent ?? '', pad, top);
    g.fillStyle = colour('--ink');
    g.font = `800 ${Math.min(40, off.width * 0.07)}px ${colour('--font')}`;
    let line = '', y = top + (slot.querySelector('.award-result') ? big + 14 : 0);
    const maxWidth = off.width > 700 ? off.width / 2 - pad : off.width - pad * 2;
    for (const word of (slot.querySelector('h3')?.textContent ?? '').split(' ')) {
      if (line && g.measureText(`${line} ${word}`).width > maxWidth) { g.fillText(line, pad, y); y += 42; line = word; }
      else line = line ? `${line} ${word}` : word;
    }
    g.fillText(line, pad, y);
    g.strokeStyle = colour('--p1'); g.lineWidth = 1.5;
    const x0 = off.width > 700 ? off.width / 2 : pad, y0 = off.width > 700 ? top : y + 70;
    const w = off.width - x0 - pad, h = Math.min(off.height - y0 - pad, w * 0.62);
    for (let i = 0; i < 14 && h > 40; i++) {
      g.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const yy = y0 + (i + 1) * (h / 15) - Math.sin((x / w) * 3.14) ** 6 * 26 * Math.sin(x / 40 + i * 0.3);
        x ? g.lineTo(x0 + x, yy) : g.moveTo(x0 + x, yy);
      }
      g.stroke();
    }
    return off;
  }

  function animate(from: DOMRect, to: DOMRect, closing: boolean) {
    moving = true;
    const image = snapshot(to);
    const g = canvas.getContext('2d')!;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const fromBelow = from.top + from.height / 2 > to.top + to.height / 2;
    const STRIPS = 70;

    return new Promise<void>((done) => {
      const start = performance.now();
      const frame = (now: number) => {
        const linear = Math.min(1, Math.max(0, now - start) / DURATION);
        const p = closing ? 1 - linear : linear;
        g.clearRect(0, 0, innerWidth, innerHeight);
        for (let i = 0; i < STRIPS; i++) {
          const v = i / STRIPS;
          const near = fromBelow ? v : 1 - v; // strips closest to the source stay narrow longest
          const across = smooth((p - near * 0.42) / 0.58);
          const along = smooth(p);
          const y = mix(from.top + v * from.height, to.top + v * to.height, along);
          const next = mix(from.top + (v + 1 / STRIPS) * from.height, to.top + (v + 1 / STRIPS) * to.height, along);
          g.drawImage(image, 0, v * image.height, image.width, image.height / STRIPS,
            mix(from.left, to.left, across), y, mix(from.width, to.width, across), next - y + 0.7);
        }
        if (linear < 1) requestAnimationFrame(frame);
        else { g.clearRect(0, 0, innerWidth, innerHeight); moving = false; done(); }
      };
      requestAnimationFrame(frame);
    });
  }

  document.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('[data-open]');
    if (button && !viewer.contains(button) && !e.defaultPrevented) { e.preventDefault(); open(button); }
  });
  // Pressing a certificate makes it as wide as the sheet; pressing it again makes it small.
  slot.addEventListener('click', (e) => {
    const zoom = (e.target as HTMLElement).closest<HTMLElement>('[data-zoom]');
    if (!zoom) return;
    const large = zoom.closest('.award')!.classList.toggle('is-zoomed');
    zoom.setAttribute('aria-pressed', String(large));
    zoom.querySelectorAll('source, img').forEach((el) => el.setAttribute('sizes', large ? '1600px' : '440px'));
    const note = zoom.parentElement?.querySelector('figcaption');
    if (note) note.textContent = large ? 'Press the picture to make it smaller.' : 'Press the picture to make it larger.';
    slot.scrollTo(0, 0);
  });
  viewer.querySelector('[data-close]')!.addEventListener('click', close);
  viewer.addEventListener('click', (e) => { if (e.target === viewer) close(); });
  viewer.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
  viewer.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  // However it was closed, by us or by the browser itself (the back gesture on Android), the page is let go again.
  viewer.addEventListener('close', () => {
    viewer.classList.remove('is-moving');
    SmoothScroll.unlock('viewer');
    opener?.focus({ preventScroll: true });
  });
}
export {};
