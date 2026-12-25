// The charts draw themselves when they come into view, and turn over to show their numbers.
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll<HTMLElement>('[data-switch]').forEach((group) => {
  const figure = group.closest('figure')!;
  group.hidden = false;
  group.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!button) return;
    group.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    const numbers = button.dataset.view === 'numbers';
    figure.classList.toggle('shows-numbers', numbers);
    if (!numbers) redraw(figure);
  });
});

function redraw(el: HTMLElement) {
  if (reduced) return;
  el.classList.add('is-blank');
  void el.offsetWidth;
  requestAnimationFrame(() => el.classList.remove('is-blank'));
}

if (!reduced) {
  const drawn = document.querySelectorAll<HTMLElement>('[data-draw]');
  drawn.forEach((el) => el.classList.add('is-blank'));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      e.target.classList.remove('is-blank');
    }
  }, { threshold: 0.25 });
  drawn.forEach((el) => io.observe(el));
}
export {};
