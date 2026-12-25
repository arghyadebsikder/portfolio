// Switching between light and dark. The new colours spread out in a circle from the given point.
const root = document.documentElement;
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let busy = false;

export const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches);

/** The colour of the browser's own bar on phones follows the page. */
function paintBar() {
  const colour = getComputedStyle(root).getPropertyValue('--bg').trim();
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', colour));
}

export async function switchTheme(x: number, y: number) {
  if (busy) return;
  const apply = () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
    paintBar();
    window.dispatchEvent(new Event('themechange'));
  };
  if (reduced.matches || !document.startViewTransition) { apply(); return; }

  busy = true;
  root.classList.add('theme-spread');
  try {
    const change = document.startViewTransition(apply);
    await change.ready;
    const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.animate(
      { clipPath: [`circle(6px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
      { duration: 780, easing: 'cubic-bezier(.45, .05, .25, 1)', pseudoElement: '::view-transition-new(root)', fill: 'both' },
    );
    await change.finished;
  } catch {
    // The browser skipped the animation, for example because the tab went to the background. The theme itself has changed.
  } finally {
    root.classList.remove('theme-spread');
    busy = false;
  }
}

if (root.dataset.theme) paintBar();
systemDark.addEventListener('change', () => { if (!root.dataset.theme) window.dispatchEvent(new Event('themechange')); });
