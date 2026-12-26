// Smooth scrolling for the wheel, trackpad and touch (Lenis 1.3.27).
// Visitors who ask for reduced motion get the browser's own scrolling.
import Lenis from 'lenis';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const locks = new Set<string>();
let lenis: Lenis | null = null;

function setup() {
  if (lenis) { lenis.destroy(); lenis = null; }
  if (motion.matches) return; // native scrolling
  const ios = /OS (\d+)[_\d]* like Mac OS X/.exec(navigator.userAgent);
  lenis = new Lenis({
    autoRaf: true,
    smoothWheel: true,
    lerp: 0.1,
    syncTouch: !ios || Number(ios[1]) >= 16, // older iOS keeps native momentum
    syncTouchLerp: 0.085,
    touchInertiaExponent: 1.7,
    overscroll: false,
    allowNestedScroll: true,
    anchors: true,
  });
  if (locks.size) lenis.stop();
}

motion.addEventListener('change', setup);
setup();

/** The keyboard and the scroll bar scroll natively, so a glide that is still running has to let go first. */
const KEYS = new Set(['Home', 'End', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', ' ']);
function settle() {
  if (!lenis || locks.size || lenis.isScrolling !== 'smooth') return;
  lenis.stop();
  lenis.start();
}
addEventListener('keydown', (e) => { if (KEYS.has(e.key)) settle(); }, { passive: true, capture: true });
addEventListener('mousedown', (e) => { if (e.clientX >= document.documentElement.clientWidth) settle(); }, { passive: true, capture: true });

/** How wide the scroll bar is. Hiding it must not move the page sideways, so the page is padded by as much. */
function barWidth() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;top:-99px;width:50px;height:50px;overflow:scroll';
  document.body.append(probe);
  const width = probe.offsetWidth - probe.clientWidth;
  probe.remove();
  return width;
}

export const SmoothScroll = {
  /** Holds the page still while a menu, a pop-up or the opening animation is up. */
  lock(reason: string) {
    if (!locks.size) document.body.style.paddingRight = `${barWidth()}px`;
    locks.add(reason);
    document.documentElement.style.overflow = 'hidden'; // on <body> it would let go of everything sticky
    lenis?.stop();
  },
  unlock(reason: string) {
    locks.delete(reason);
    if (locks.size) return;
    document.documentElement.style.overflow = '';
    document.body.style.paddingRight = '';
    lenis?.start();
  },
  to(target: HTMLElement | number) {
    if (lenis) lenis.scrollTo(target);
    else if (typeof target === 'number') window.scrollTo({ top: target, behavior: 'instant' });
    else target.scrollIntoView();
  },
  /** Glides to the top of a page that may be long: it sets off and arrives softly, and never takes more than two seconds. */
  glideToTop() {
    if (!lenis) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    lenis.scrollTo(0, { duration: Math.min(2, 0.9 + scrollY / 9000), easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2) });
  },
  toTop() {
    if (lenis) { lenis.resize(); lenis.scrollTo(0, { immediate: true, force: true }); }
    else window.scrollTo({ top: 0, behavior: 'instant' });
  },
};
declare global { interface Window { SmoothScroll: typeof SmoothScroll } }
window.SmoothScroll = SmoothScroll;
