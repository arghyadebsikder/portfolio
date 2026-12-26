// Selected work: scrolling flies through the project sheets. Wide screens only.
// The camera follows the scroll position with a little weight of its own, so wheel steps, the scrollbar and the
// keyboard all give one even movement. In browsers with HTML-in-Canvas, a sheet that leaves also curls like paper.
import { createCurl } from './curl';
import { SmoothScroll } from './smooth-scroll';

const fly = document.querySelector<HTMLElement>('[data-fly].can-fly');
const wide = matchMedia('(min-width: 861px) and (min-height: 560px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

if (fly) setup(fly);

function setup(fly: HTMLElement) {
  const stage = fly.querySelector<HTMLElement>('.stage')!;
  const cards = [...stage.querySelectorAll<HTMLElement>('.card')];
  const n = cards.length;
  const curl = createCurl(stage);
  let on = false, raf = 0, last = 0;
  let top = 0, length = 1, spread = 1, width = 0; // measured on layout changes only, never while scrolling
  let camera = 0;

  const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  // Starts and ends without a jolt: speed and acceleration are both zero at the two ends.
  const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);

  // Where the scroll position asks the camera to be. Each sheet gets a short rest so it can be read.
  function wanted() {
    const raw = clamp((scrollY - top) / length) * (n - 1);
    const i = Math.min(n - 2, Math.floor(raw));
    const x = raw - i;
    return i + x * 0.22 + ease(x) * 0.78;
  }

  function measure() {
    top = fly.getBoundingClientRect().top + scrollY;
    length = Math.max(1, fly.offsetHeight - innerHeight);
    width = innerWidth;
    spread = Math.min(width, 1500) / 1440;
  }

  const shown: string[] = [];
  function place(t: number) {
    let leaving = -1, progress = 0;
    cards.forEach((card, i) => {
      const k = i - t;
      const side = i % 2 ? -1 : 1;
      let transform: string, opacity = 1;
      if (k >= 0) {
        const near = ease(Math.min(k, 1));
        transform = `translate3d(${(side * spread * (near * 600 - Math.max(0, k - 1) * 120)).toFixed(2)}px,${(-Math.min(k, 3) * 105).toFixed(2)}px,${(-k * 760).toFixed(2)}px) rotateY(${(-side * near * 20).toFixed(3)}deg)`;
        opacity = clamp(3.4 - k);
      } else {
        const u = clamp(-k);
        if (curl && u > 0.004 && u < 0.996) {
          leaving = i; progress = u;
          transform = 'none'; opacity = 0;
        } else {
          transform = `translate3d(${(-u * width * 0.55).toFixed(2)}px,${(u * 30).toFixed(2)}px,${(u * 420).toFixed(2)}px) rotateY(${(u * 26).toFixed(3)}deg)`;
          opacity = 1 - ease(clamp((u - 0.1) / 0.8));
        }
      }
      const front = Math.abs(k) < 0.5;
      const key = `${transform}|${opacity.toFixed(3)}|${front}`;
      if (shown[i] === key) return;
      shown[i] = key;
      card.style.transform = transform;
      card.style.opacity = opacity.toFixed(3);
      card.style.pointerEvents = front ? 'auto' : 'none';
      card.classList.toggle('is-front', front);
    });
    curl?.show(leaving < 0 ? null : cards[leaving], progress);
  }

  function frame(now: number) {
    raf = 0;
    if (!on) return;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    const target = wanted();
    camera += (target - camera) * (1 - Math.exp(-11 * dt));
    if (Math.abs(target - camera) < 0.0004) camera = target;
    place(camera);
    if (camera !== target) raf = requestAnimationFrame(frame);
  }
  const queue = () => { if (on && !raf) { last = performance.now() - 16; raf = requestAnimationFrame(frame); } };

  function update() {
    const want = wide.matches && !reduced.matches;
    if (want !== on) {
      on = want;
      fly.classList.toggle('is-3d', on);
      fly.style.height = on ? `${(n - 1) * 115 + 100}vh` : '';
      shown.length = 0;
      if (on) {
        cards.forEach((c, i) => { c.style.zIndex = String(n - i); });
      } else {
        cards.forEach((c, i) => { c.removeAttribute('style'); c.style.setProperty('--i', String(i)); });
        curl?.show(null, 0);
      }
    }
    if (!on) return;
    measure();
    camera = wanted();
    place(camera);
  }

  // Tabbing to a sheet that is behind the others scrolls it to the front.
  stage.addEventListener('focusin', (e) => {
    if (!on) return;
    const i = cards.indexOf((e.target as HTMLElement).closest('.card') as HTMLElement);
    if (i < 0 || Math.abs(wanted() - i) < 0.3) return;
    SmoothScroll.to(top + (i / (n - 1)) * length);
  });

  addEventListener('scroll', queue, { passive: true });
  // Anything above that changes height moves this section, so measure again.
  new ResizeObserver(() => { if (on) { measure(); queue(); } }).observe(document.body);
  addEventListener('resize', update);
  addEventListener('themechange', () => { curl?.reset(); shown.length = 0; queue(); });
  wide.addEventListener('change', update);
  reduced.addEventListener('change', update);
  update();
}
