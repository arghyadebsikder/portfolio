// Copies of the real page, placed exactly over it. The cursors move the copies; when they are done, the copies melt
// away and the page is underneath in the same place.

export interface Copy { el: HTMLElement; box: DOMRect }

/** Copies a run of text with the same letters, size and place. Call place() once all copies are made. */
export function copyText(parent: HTMLElement, range: Range, from: HTMLElement): Copy {
  const el = document.createElement('span'), s = getComputedStyle(from);
  el.className = 'copy';
  el.textContent = range.toString();
  el.lang = from.closest<HTMLElement>('[lang]')?.lang ?? '';
  for (const key of ['fontFamily', 'fontSize', 'fontWeight', 'fontStretch', 'letterSpacing', 'color', 'textDecorationLine', 'textUnderlineOffset'] as const) el.style[key] = s[key];
  parent.append(el);
  return { el, box: range.getBoundingClientRect() };
}

export function place(copies: Copy[]) {
  const range = document.createRange();
  const now = copies.map(({ el }) => { range.selectNodeContents(el); return range.getBoundingClientRect(); });
  copies.forEach(({ el, box }, i) => { el.style.left = `${box.left - now[i].left}px`; el.style.top = `${box.top - now[i].top}px`; });
}

/** One copy for every letter. */
export function copyLetters(parent: HTMLElement, el: HTMLElement): Copy[] {
  const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text | null;
  if (!node) return [];
  return [...node.data.matchAll(/\S/g)].map((m) => {
    const range = document.createRange();
    range.setStart(node, m.index);
    range.setEnd(node, m.index + 1);
    return copyText(parent, range, el);
  });
}

/** One copy for every line of a paragraph, broken where the page breaks it. */
export function copyLines(parent: HTMLElement, el: HTMLElement): Copy[] {
  const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text | null;
  if (!node) return [];
  const lines: { from: number; to: number; top: number }[] = [];
  const range = document.createRange();
  for (const m of node.data.matchAll(/\S+/g)) {
    range.setStart(node, m.index);
    range.setEnd(node, m.index + m[0].length);
    const { top } = range.getBoundingClientRect(), last = lines[lines.length - 1];
    if (last && Math.abs(last.top - top) < 4) last.to = m.index + m[0].length;
    else lines.push({ from: m.index, to: m.index + m[0].length, top });
  }
  return lines.map((l) => { const r = document.createRange(); r.setStart(node, l.from); r.setEnd(node, l.to); return copyText(parent, r, el); });
}

/** A copy of a whole element, such as a button. */
export function copyBox(parent: HTMLElement, from: HTMLElement): Copy {
  const box = from.getBoundingClientRect(), el = from.cloneNode(true) as HTMLElement;
  el.removeAttribute('href'); el.removeAttribute('data-open'); el.removeAttribute('id');
  el.tabIndex = -1;
  el.classList.add('copy');
  Object.assign(el.style, { left: `${box.left}px`, top: `${box.top}px`, margin: '0' });
  parent.append(el);
  return { el, box };
}
