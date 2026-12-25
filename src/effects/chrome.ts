// Parts present on every page: theme switch, menu, header that steps out of the way.
const root = document.documentElement;
const head = document.querySelector<HTMLElement>('[data-head]');

document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  window.dispatchEvent(new Event('themechange'));
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.dispatchEvent(new Event('themechange')));

const menuButton = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
function setMenu(open: boolean) {
  if (!head || !menuButton) return;
  head.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.textContent = open ? 'Close' : 'Menu';
  root.style.overflow = open ? 'hidden' : '';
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
export {};
