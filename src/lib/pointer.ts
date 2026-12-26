// The shapes of the mouse pointer. The cursors of the opening (effects/opening/cursor.ts) and the visitor's own
// pointer are drawn from the same outlines. In every shape the point that presses is at 0, 0.

/** A rounded arrowhead. */
export const ARROW = 'M2.88-.59 20.26 5.59A2.84 2.84 0 0 1 20.49 10.86L14.31 13.68Q13.39 14.1 13 15.03L10.09 21.96A2.84 2.84 0 0 1 4.74 21.66L-.8 2.9A2.84 2.84 0 0 1 2.88-.59Z';

// The hands are "hand" and "grab" from Lucide (ISC licence, lucide.dev), closed so that they can be filled.
export const HAND = 'M6 14V6a2 2 0 0 1 4 0V4a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v2a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82Z';
export const HAND_LINES = 'M10 6v5M14 6v5M18 8v4';
export const FIST = 'M6 14V9a2 2 0 0 1 4 0V8a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v2a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8 2 2 0 1 1 4 0Z';
export const FIST_LINES = 'M10 9v2M14 9v2M18 11v1M6 13v1';
export const BEAM = 'M-6-15c4 0 6 1 6 4V11c0 3 2 4 6 4M6-15c-4 0-6 1-6 4M0 11c0 3-2 4-6 4';

type Colours = Record<string, string>;

/** Reads the colours of one theme out of styles/tokens.css, so that they are written down in one place only. */
function colours(tokens: string, selector: string): Colours {
  const block = tokens.slice(tokens.indexOf(selector)).match(/\{([^}]*)\}/)![1];
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}

/** Pictures of at most 32 pixels: larger pointers are refused by browsers near the edge of the window. */
function picture(body: string, x: number, y: number, keyword: string) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='${-x} ${-y} 32 32' stroke-linecap='round' stroke-linejoin='round'>${body}</svg>`;
  return `url("data:image/svg+xml,${svg.replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}") ${x} ${y},${keyword}`;
}

const solid = (d: string, fill: string, edge: string) => `<path d='${d}' fill='${fill}' stroke='${edge}' stroke-width='2.4' paint-order='stroke'/>`;
const hand = (d: string, lines: string, c: Colours) =>
  `<g transform='translate(-14 -14) scale(1.12)'>${solid(d, c.ink, c.bg)}<path d='${lines}' fill='none' stroke='${c.bg}' stroke-width='1.4'/></g>`;

function theme(c: Colours) {
  return [
    ['pointer', picture(solid(ARROW, c.ink, c.bg), 4, 4, 'default')],
    ['pointer-link', picture(solid(ARROW, c.p2, c.bg), 4, 4, 'pointer')], // pen 2: the thing you are pointing at
    ['pointer-grab', picture(hand(HAND, HAND_LINES, c), 16, 16, 'grab')],
    ['pointer-grabbing', picture(hand(FIST, FIST_LINES, c), 16, 16, 'grabbing')],
    ['pointer-text', picture(`<path d='${BEAM}' fill='none' stroke='${c.bg}' stroke-width='4.6'/><path d='${BEAM}' fill='none' stroke='${c.ink}' stroke-width='2'/>`, 16, 16, 'text')],
  ].map(([name, value]) => `--${name}:${value}`).join(';');
}

/** The pointers of both themes as custom properties. styles/base.css says where each one is used. */
export function pointerCss(tokens: string): string {
  const light = theme(colours(tokens, ':root {'));
  const dark = theme(colours(tokens, ":root[data-theme='dark'] {"));
  // Visitors who made their system pointer easier to see keep it (forced colours, or more contrast).
  return `@media (any-hover:hover) and (forced-colors:none) and (not (prefers-contrast:more)){:root{${light}}:root[data-theme=dark]{${dark}}}`
    + `@media (any-hover:hover) and (forced-colors:none) and (not (prefers-contrast:more)) and (prefers-color-scheme:dark){:root:not([data-theme=light]){${dark}}}`;
}
