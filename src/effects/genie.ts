// The pop-up and its genie effect: a sheet is pulled out of the thing that was pressed, and sucked back on close.
// The page behind dims and clears at the same pace, so nothing changes from one moment to the next.
import { paint } from './paint';
import { SmoothScroll } from './smooth-scroll';

const viewer = document.querySelector<HTMLDialogElement>('[data-viewer]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const DURATION = 620;
const FADE = 200; // the same as the sheet's transition in Viewer.astro
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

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
    if (!template || moving || viewer.open) return;
    opener = button;
    slot.replaceChildren(template.content.cloneNode(true));
    // Pictures that are still on their way fade in when they arrive.
    slot.querySelectorAll('img').forEach((img) => {
      if (img.complete) return;
      img.classList.add('is-coming');
      const show = () => img.classList.remove('is-coming');
      img.addEventListener('load', show, { once: true });
      img.addEventListener('error', show, { once: true });
    });
    label.textContent = template.dataset.label ?? '';
    viewer.setAttribute('aria-label', slot.querySelector('h3')?.textContent ?? label.textContent);
    SmoothScroll.lock('viewer');
    viewer.classList.add('is-moving');
    viewer.showModal();
    // A button can ask for a certain part, such as the written résumé below the video.
    const part = button.dataset.at && slot.querySelector<HTMLElement>(`[data-part="${CSS.escape(button.dataset.at)}"]`);
    slot.scrollTop = part ? part.getBoundingClientRect().top - slot.getBoundingClientRect().top - 24 : 0;
    dispatchEvent(new CustomEvent('viewer:open', { detail: slot }));
    void viewer.offsetWidth; // the dimming starts from clear
    viewer.classList.add('is-lit');
    if (!reduced.matches) await animate(rectOf(opener), sheet.getBoundingClientRect(), false);
    viewer.classList.add('is-shown');
    if (!reduced.matches) await wait(FADE);
    if (!moving) viewer.classList.remove('is-moving');
  }

  async function close() {
    if (!viewer.open || moving) return;
    moving = true;
    dispatchEvent(new Event('viewer:closing'));
    if (!reduced.matches) {
      const to = sheet.getBoundingClientRect();
      viewer.classList.add('is-moving');
      viewer.classList.remove('is-lit');
      await animate(rectOf(opener), to, true);
    }
    viewer.close();
  }

  function animate(from: DOMRect, to: DOMRect, closing: boolean) {
    moving = true;
    const image = paint(sheet);
    const g = canvas.getContext('2d')!;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * c * (c * (c * 6 - 15) + 10); };
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const fromBelow = from.top + from.height / 2 > to.top + to.height / 2;
    const STRIPS = Math.max(60, Math.min(260, Math.round(to.height / 2.6)));

    const draw = (p: number) => {
      g.clearRect(0, 0, innerWidth, innerHeight);
      g.globalAlpha = smooth(p / 0.3); // it appears out of the button and melts back into it
      for (let i = 0; i < STRIPS; i++) {
        const v = i / STRIPS;
        const near = fromBelow ? v : 1 - v; // strips closest to the source stay narrow longest
        const across = smooth((p - near * 0.36) / 0.64);
        const along = smooth(p);
        const y = mix(from.top + v * from.height, to.top + v * to.height, along);
        const next = mix(from.top + (v + 1 / STRIPS) * from.height, to.top + (v + 1 / STRIPS) * to.height, along);
        g.drawImage(image, 0, v * image.height, image.width, image.height / STRIPS,
          mix(from.left, to.left, across), y, mix(from.width, to.width, across), next - y + (i < STRIPS - 1 ? 0.7 : 0));
      }
    };
    // On the way out the painted sheet is put exactly behind the real one before that one fades.
    if (closing) { draw(1); viewer.classList.remove('is-shown'); }

    return new Promise<void>((done) => {
      const start = performance.now() + (closing ? FADE * 0.5 : 0);
      const frame = (now: number) => {
        const linear = Math.min(1, Math.max(0, now - start) / DURATION);
        draw(closing ? 1 - linear : linear);
        if (linear < 1) requestAnimationFrame(frame);
        else { moving = false; done(); }
      };
      requestAnimationFrame(frame);
    });
  }

  document.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('[data-open]');
    if (button && !viewer.contains(button) && !e.defaultPrevented) { e.preventDefault(); open(button); }
  });

  slot.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;
    // A link to a place on the page behind: the pop-up closes first, then the page glides there.
    const link = target.closest<HTMLAnchorElement>('a[href^="#"]');
    const place = link && document.querySelector<HTMLElement>(link.getAttribute('href')!);
    if (place) { e.preventDefault(); e.stopPropagation(); await close(); SmoothScroll.to(place); return; }
    // Pressing a certificate makes it as wide as the sheet; pressing it again makes it small.
    const zoom = target.closest<HTMLElement>('[data-zoom]');
    if (!zoom) return;
    const small = (zoom.dataset.sizes ??= zoom.querySelector('img')?.getAttribute('sizes') ?? '440px');
    const change = () => {
      const large = zoom.closest('.award')!.classList.toggle('is-zoomed');
      zoom.setAttribute('aria-pressed', String(large));
      zoom.querySelectorAll('source, img').forEach((el) => el.setAttribute('sizes', large ? '1600px' : small));
      const note = zoom.parentElement?.querySelector('figcaption');
      if (note) note.textContent = large ? 'Press the picture to make it smaller.' : 'Press the picture to make it larger.';
      slot.scrollTo(0, 0);
    };
    if (reduced.matches || !document.startViewTransition) { change(); return; }
    zoom.style.viewTransitionName = 'certificate';
    await document.startViewTransition(change).finished.catch(() => {});
    zoom.style.viewTransitionName = '';
  });

  viewer.querySelector('[data-close]')!.addEventListener('click', close);
  viewer.addEventListener('click', (e) => { if (e.target === viewer) close(); });
  viewer.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); close(); } });
  viewer.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  // However it was closed, by us or by the browser itself (the back gesture on Android), the page is let go again.
  viewer.addEventListener('close', () => {
    moving = false;
    viewer.classList.remove('is-moving', 'is-lit', 'is-shown');
    dispatchEvent(new Event('viewer:closed'));
    slot.replaceChildren();
    SmoothScroll.unlock('viewer');
    opener?.focus({ preventScroll: true });
  });
}
