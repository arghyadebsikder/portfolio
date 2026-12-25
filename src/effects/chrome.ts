// Parts present on every page: the menu and a header that steps out of the way. The lamp is in lamp.ts.
import { SmoothScroll } from './smooth-scroll';

const head = document.querySelector<HTMLElement>('[data-head]');

const menuButton = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
function setMenu(open: boolean) {
  if (!head || !menuButton) return;
  head.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.textContent = open ? 'Close' : 'Menu';
  if (open) SmoothScroll.lock('menu'); else SmoothScroll.unlock('menu');
  document.querySelector('main')?.toggleAttribute('inert', open);
  document.querySelector('#contact')?.toggleAttribute('inert', open);
}
menuButton?.addEventListener('click', () => setMenu(!head!.classList.contains('is-open')));
head?.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.menu a')) setMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && head?.classList.contains('is-open')) { setMenu(false); menuButton?.focus(); } });
matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

let lastY = scrollY;
addEventListener('scroll', () => {
  if (!head || head.classList.contains('is-open')) return;
  const y = scrollY;
  head.classList.toggle('is-stuck', y > 8);
  if (Math.abs(y - lastY) > 6) {
    head.classList.toggle('is-away', y > lastY && y > 240);
    lastY = y;
  }
}, { passive: true });
