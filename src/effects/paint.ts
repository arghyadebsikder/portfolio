// Paints a part of the page onto a canvas, close enough to the real thing to stand in for it while it moves:
// backgrounds, frames, pictures, line drawings and text. What is scrolled out of sight is left out.

export function paint(root: HTMLElement): HTMLCanvasElement {
  const box = root.getBoundingClientRect();
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(box.width * ratio));
  canvas.height = Math.max(1, Math.round(box.height * ratio));
  const g = canvas.getContext('2d')!;
  g.setTransform(ratio, 0, 0, ratio, -box.left * ratio, -box.top * ratio);
  const seen = (r: DOMRect) => r.width > 0 && r.height > 0 && r.bottom > box.top && r.top < box.bottom;
  const clear = (c: string) => c === 'transparent' || /, 0\)$|\/ 0\)$/.test(c);

  visit(root, 1);
  return canvas;

  function visit(node: Element, alpha: number) {
    if (node.localName === 'iframe') return;
    const s = getComputedStyle(node);
    if (s.display === 'none' || s.visibility === 'hidden') return;
    const strength = node === root ? 1 : alpha * +s.opacity;
    if (!strength) return;
    g.save();
    g.globalAlpha = strength;
    if (node instanceof SVGPathElement) path(node, s);
    else if (node instanceof HTMLElement) element(node, s);
    if (node !== root && s.overflowY !== 'visible' && node instanceof HTMLElement) {
      const r = node.getBoundingClientRect();
      g.beginPath(); g.rect(r.left, r.top, r.width, r.height); g.clip();
    }
    for (const child of node.childNodes) {
      if (child instanceof Element) visit(child, strength);
      else if (child instanceof Text && child.data.trim()) text(child, s);
    }
    g.restore();
  }

  function element(el: HTMLElement, s: CSSStyleDeclaration) {
    const r = el.getBoundingClientRect();
    if (!seen(r)) return;
    const line = parseFloat(s.borderTopWidth) || 0, below = parseFloat(s.borderBottomWidth) || 0;
    const shape = () => { g.beginPath(); g.roundRect(r.left + line / 2, r.top + line / 2, r.width - line, r.height - line, parseFloat(s.borderTopLeftRadius) || 0); };
    if (!clear(s.backgroundColor)) { shape(); g.fillStyle = s.backgroundColor; g.fill(); }
    if (line) { shape(); g.strokeStyle = s.borderTopColor; g.lineWidth = line; g.stroke(); }
    else if (below) { g.fillStyle = s.borderBottomColor; g.fillRect(r.left, r.bottom - below, r.width, below); }
    if (el.classList.contains('sheet')) { shape(); g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--edge'); g.lineWidth = el === root ? 3 : 1.5; g.stroke(); }
    if (el instanceof HTMLImageElement && el.complete && el.naturalWidth) g.drawImage(el, r.left, r.top, r.width, r.height);
  }

  function path(el: SVGPathElement, s: CSSStyleDeclaration) {
    const m = el.getScreenCTM();
    if (!m || !seen(el.getBoundingClientRect())) return;
    const shape = new Path2D(el.getAttribute('d') ?? '');
    g.save();
    g.transform(m.a, m.b, m.c, m.d, m.e, m.f);
    if (s.fill !== 'none') { g.fillStyle = s.fill; g.fill(shape); }
    if (s.stroke !== 'none') { g.strokeStyle = s.stroke; g.lineWidth = parseFloat(s.strokeWidth) || 1; g.lineCap = s.strokeLinecap as CanvasLineCap; g.lineJoin = 'round'; dashes(el, s); g.stroke(shape); }
    g.restore();
  }

  /** Dotted lines, and lines that are only partly drawn. */
  function dashes(el: SVGPathElement, s: CSSStyleDeclaration) {
    const list = s.strokeDasharray === 'none' ? [] : s.strokeDasharray.split(/[ ,]+/).map(parseFloat);
    const unit = el.pathLength.baseVal ? el.getTotalLength() / el.pathLength.baseVal : 1;
    g.setLineDash(list.map((n) => n * unit));
    g.lineDashOffset = (parseFloat(s.strokeDashoffset) || 0) * unit;
  }

  function text(node: Text, s: CSSStyleDeclaration) {
    const range = document.createRange();
    range.selectNodeContents(node);
    if (!seen(range.getBoundingClientRect())) return;
    g.fillStyle = s.color;
    g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    g.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
    g.fontStretch = (parseFloat(s.fontStretch) < 80 ? 'condensed' : parseFloat(s.fontStretch) < 95 ? 'semi-condensed' : 'normal') as CanvasFontStretch;
    g.textBaseline = 'alphabetic';
    // Word by word, so that the lines break where they really do.
    const words = /\S+/g;
    for (let m = words.exec(node.data); m; m = words.exec(node.data)) {
      range.setStart(node, m.index);
      range.setEnd(node, m.index + m[0].length);
      const r = range.getBoundingClientRect();
      if (!seen(r)) continue;
      const size = g.measureText(m[0]);
      const up = size.fontBoundingBoxAscent, down = size.fontBoundingBoxDescent;
      g.fillText(m[0], r.left, r.top + (r.height * up) / (up + down));
      if (s.textDecorationLine.includes('underline')) g.fillRect(r.left, r.top + (r.height * up) / (up + down) + 3, r.width, 1.5);
    }
  }
}
