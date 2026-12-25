// Selected work: scrolling flies through the project sheets. Wide screens only.
// In browsers with HTML-in-Canvas, a sheet that leaves also curls like paper.
import { createCurl } from './curl';

const fly = document.querySelector<HTMLElement>('[data-fly].can-fly');
const wide = matchMedia('(min-width: 861px) and (min-height: 560px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

if (fly) setup(fly);

function setup(fly: HTMLElement) {
  const stage = fly.querySelector<HTMLElement>('.stage')!;
  const cards = [...stage.querySelectorAll<HTMLElement>('.card')];
  const n = cards.length;
  const curl = createCurl(stage);
  let on = false, queued = false;

  const smooth = (x: number) => x * x * (3 - 2 * x);
  const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const distance = () => fly.offsetHeight - innerHeight;

  // Each sheet holds still for a moment so it can be read, then moves on.
  const position = () => {
    const raw = clamp(-fly.getBoundingClientRect().top / distance()) * (n - 1);
    const seg = Math.min(n - 2, Math.floor(raw));
    return seg + smooth(clamp((raw - seg - 0.2) / 0.6));
  };

  function draw() {
    queued = false;
    if (!on) return;
    const t = position();
    let leaving = -1, progress = 0;
    cards.forEach((card, i) => {
      const k = i - t;
      const side = i % 2 ? -1 : 1;
      let transform: string, opacity = 1;
      if (k >= 0) {
        const near = Math.min(k, 1);
        const spread = Math.min(innerWidth, 1500) / 1440;
        transform = `translate3d(${side * spread * (Math.min(k, 1) * 620 - Math.max(0, k - 1) * 120)}px, ${-Math.min(k, 3) * 105}px, ${-k * 760}px) rotateY(${-side * near * 22}deg)`;
        opacity = clamp(3.4 - k);
      } else {
        const u = clamp(-k);
        if (curl && u > 0.001 && u < 0.999) {
          leaving = i; progress = u;
          transform = 'none'; opacity = 0;
        } else {
          transform = `translate3d(${-u * innerWidth * 0.55}px, ${u * 30}px, ${u * 420}px) rotateY(${u * 26}deg)`;
          opacity = 1 - smooth(clamp((u - 0.15) / 0.75));
        }
      }
      card.style.transform = transform;
      card.style.opacity = String(opacity);
      card.style.zIndex = String(n - i);
      card.style.pointerEvents = Math.abs(k) < 0.5 ? 'auto' : 'none';
      card.style.visibility = opacity <= 0.001 && leaving !== i ? 'hidden' : 'visible';
    });
    curl?.show(leaving < 0 ? null : cards[leaving], progress);
  }

  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };

  function update() {
    const want = wide.matches && !reduced.matches;
    if (want === on) { queue(); return; }
    on = want;
    fly.classList.toggle('is-3d', on);
    fly.style.height = on ? `${(n - 1) * 90 + 100}vh` : '';
    if (!on) {
      cards.forEach((c) => c.removeAttribute('style'));
      cards.forEach((c, i) => c.style.setProperty('--i', String(i)));
      curl?.show(null, 0);
    }
    queue();
  }

  // Tabbing to a sheet that is behind the others scrolls it to the front.
  stage.addEventListener('focusin', (e) => {
    if (!on) return;
    const i = cards.indexOf((e.target as HTMLElement).closest('.card') as HTMLElement);
    if (i < 0 || Math.abs(position() - i) < 0.3) return;
    scrollTo({ top: fly.getBoundingClientRect().top + scrollY + (i / (n - 1)) * distance(), behavior: 'smooth' });
  });

  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', update);
  addEventListener('themechange', () => { curl?.reset(); queue(); });
  wide.addEventListener('change', update);
  reduced.addEventListener('change', update);
  update();
}
