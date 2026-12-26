// Switching between light and dark. The new colours spread out in a circle from the given point.
const root = document.documentElement;
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let running: ViewTransition | null = null;

export const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches);

/** The colour of the browser's own bar on phones follows the page. */
function paintBar() {
  const colour = getComputedStyle(root).getPropertyValue('--bg').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', colour));
}

/** Each theme has its own portrait drawing. The other one is fetched ahead, so that it is there when the colours change. */
const drawings = document.querySelector('[data-portrait]') ? ['/media/portrait-lines.svg', '/media/portrait-lines-dark.svg'] : [];
let fetched: Promise<unknown> | null = null;
export const fetchDrawings = () => (fetched ??= Promise.all(drawings.map(async (src) => {
  const img = new Image();
  img.src = src;
  try { await img.decode(); } catch {}
})));
if (drawings.length) addEventListener('load', () => setTimeout(fetchDrawings, 2500), { once: true });

export type Theme = 'light' | 'dark';

/** The theme chosen on this website and the time of that choice. The script in the page's head reads the same two. */
export function chosen(): { theme: Theme | null; at: number } {
  try {
    const theme = localStorage.getItem('theme');
    return { theme: theme === 'light' || theme === 'dark' ? theme : null, at: Number(localStorage.getItem('theme-at')) || 0 };
  } catch { return { theme: null, at: 0 }; }
}

export function keep(theme: Theme, at: number) {
  root.dataset.theme = theme;
  try { localStorage.setItem('theme-at', String(at)); localStorage.setItem('theme', theme); } catch {}
}

/** Tells everything that draws by itself, such as the canvases, to take the new colours. */
function paint() {
  paintBar();
  window.dispatchEvent(new Event('themechange'));
}

/** Takes over a theme that was chosen somewhere else. On a page someone is looking at, the colours fade over. */
export function takeOver(theme: Theme, at: number, softly = true) {
  const change = theme !== (isDark() ? 'dark' : 'light');
  if (!change) { keep(theme, at); return; }
  running?.skipTransition();
  const apply = () => { keep(theme, at); paint(); };
  if (!softly || document.hidden || reduced.matches || !document.startViewTransition) { apply(); return; }
  document.startViewTransition(apply).ready.catch(() => {});
}

export async function switchTheme(x: number, y: number) {
  const apply = () => { keep(isDark() ? 'light' : 'dark', Date.now()); paint(); };
  if (reduced.matches || !document.startViewTransition) { apply(); return; }

  // Pulled again while the colours still spread: that spread ends at once and the new one starts.
  running?.skipTransition();
  root.classList.add('theme-spread');
  const change = running = document.startViewTransition(apply);
  try {
    await change.ready;
    // On phones the picture that spreads also lies behind the browser's own bar, so the circle goes a little further.
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 120;
    root.animate(
      { clipPath: [`circle(6px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
      // The circle sets off at once and arrives softly.
      { duration: 850, easing: 'cubic-bezier(.3, .45, .2, 1)', pseudoElement: '::view-transition-new(root)', fill: 'both' },
    );
    await change.finished;
  } catch {
    // The browser skipped the animation, for example because the tab went to the background. The theme itself has changed.
  } finally {
    if (running === change) { root.classList.remove('theme-spread'); running = null; }
  }
}

if (root.dataset.theme) paintBar();
systemDark.addEventListener('change', () => { if (!root.dataset.theme) window.dispatchEvent(new Event('themechange')); });
