import { soften } from './soften';

// Work page: on touch screens pictures are wiped open as they scroll into view; a type filter appears for long lists.
if (matchMedia('(hover: none)').matches) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-open'); io.unobserve(e.target); }
  }, { threshold: 0.4 });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
}

const filters = document.querySelector<HTMLElement>('[data-filters]');
if (filters) {
  filters.hidden = false;
  filters.addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-filter]');
    if (!button) return;
    soften(() => {
      filters.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      document.querySelectorAll<HTMLElement>('[data-type]').forEach((row) => {
        row.hidden = button.dataset.filter !== '' && row.dataset.type !== button.dataset.filter;
      });
      // A year heading disappears when the filter leaves it empty.
      document.querySelectorAll<HTMLElement>('[data-year]').forEach((s) => { s.hidden = !s.querySelector('li:not([hidden])'); });
    });
  });
}
