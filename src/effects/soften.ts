// Changes a part of the page with a soft cross-fade instead of a jump. Used by the filters.
export function soften(change: () => void) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.startViewTransition) { change(); return; }
  document.startViewTransition(change).finished.catch(() => {});
}
