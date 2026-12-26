// Loads a small game when it comes near the screen, and lets the visitor choose between the games of the projects.
import { soften } from './soften';

const near = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    near.unobserve(e.target);
    import('../games/shell').then((m) => m.mount(e.target as HTMLElement));
  }
}, { rootMargin: '400px 0px' });
document.querySelectorAll('[data-game]').forEach((el) => near.observe(el)); // a hidden one counts once it is shown

document.querySelectorAll<HTMLElement>('[data-playground]').forEach((box) => {
  const picks = [...box.querySelectorAll<HTMLButtonElement>('[data-pick]')];
  picks.forEach((pick) => pick.addEventListener('click', () => {
    if (pick.getAttribute('aria-pressed') === 'true') return;
    soften(() => {
      picks.forEach((p) => p.setAttribute('aria-pressed', String(p === pick)));
      box.querySelectorAll<HTMLElement>('[data-game]').forEach((g) => { g.hidden = g.dataset.game !== pick.dataset.pick; });
    });
  }));
});
