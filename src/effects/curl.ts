// Page curl drawn with HTML-in-Canvas (content="drawable" + drawElementImage).
// Returns null where the browser cannot do it; the flythrough then simply swings the sheet away.
type DrawContext = CanvasRenderingContext2D & {
  drawElementImage(el: Element, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number): unknown;
};

export function createCurl(stage: HTMLElement) {
  const canvas = document.createElement('canvas') as HTMLCanvasElement & { requestPaint?: () => void; onpaint: (() => void) | null };
  canvas.setAttribute('content', 'drawable');
  if ((canvas as { content?: string }).content !== 'drawable' || !('drawElementImage' in CanvasRenderingContext2D.prototype)) return null;

  canvas.className = 'curl';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.setAttribute('inert', '');
  const ctx = canvas.getContext('2d') as DrawContext;
  let page: HTMLElement | null = null;
  let source: HTMLElement | null = null;
  let progress = 0;
  let failed = false;
  stage.appendChild(canvas);

  function paint() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const cw = Math.round(canvas.clientWidth * ratio), ch = Math.round(canvas.clientHeight * ratio);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!page || !source) return;

    const W = source.offsetWidth, H = source.offsetHeight;
    const left = source.offsetLeft, top = source.offsetTop;
    const R = H * 0.13;
    const fold = H * (1 - progress * 1.3);
    const lift = Math.max(0, progress - 0.55) ** 2 * H * 2.4;
    const fade = 1 - Math.max(0, (progress - 0.72) / 0.28);
    const css = getComputedStyle(document.documentElement);
    const paper = css.getPropertyValue('--sheet'), edge = css.getPropertyValue('--edge');
    ctx.globalAlpha = fade;

    try {
      // The part that still lies flat is one piece; only the bend is cut into strips.
      const flat = Math.max(0, Math.min(H, fold));
      if (flat > 0) ctx.drawElementImage(page, 0, 0, W, flat, left * ratio, (top - lift) * ratio, W * ratio, flat * ratio);
      const step = Math.max(4, Math.PI * R / 34);
      for (let s = flat; s < H; s += step) {
        const h = Math.min(step, H - s);
        let y = s, depth = 0, angle = 0;
        if (s > fold) {
          const arc = s - fold;
          angle = Math.min(Math.PI, arc / R);
          y = arc <= Math.PI * R ? fold + R * Math.sin(angle) : fold - (arc - Math.PI * R);
          depth = R * (1 - Math.cos(angle));
        }
        const scale = 1500 / (1500 - depth);
        const w = W * scale;
        const dx = (left + (W - w) / 2) * ratio;
        const dy = (top + y - lift) * ratio;
        const dh = (h * scale + 1) * ratio;
        if (angle < Math.PI / 2) {
          ctx.drawElementImage(page, 0, s, W, h, dx, dy, w * ratio, dh);
        } else {
          ctx.fillStyle = paper; // the back of the paper
          ctx.fillRect(dx, dy, w * ratio, dh);
          ctx.fillStyle = edge;
          ctx.fillRect(dx, dy, ratio * 1.5, dh);
          ctx.fillRect(dx + w * ratio - ratio * 1.5, dy, ratio * 1.5, dh);
        }
        if (angle > 0) {
          ctx.globalAlpha = fade * 0.22 * Math.sin(angle);
          ctx.fillStyle = '#000';
          ctx.fillRect(dx, dy, w * ratio, dh);
          ctx.globalAlpha = fade;
        }
      }
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.5 * ratio;
      if (fold > 0) ctx.strokeRect(left * ratio, (top - lift) * ratio, W * ratio, Math.min(H, fold) * ratio);
    } catch {
      failed = true; // no snapshot yet; the next paint event draws it
    }
    ctx.globalAlpha = 1;
  }
  canvas.onpaint = paint;

  return {
    show(card: HTMLElement | null, amount: number) {
      progress = amount;
      if (card !== source) {
        page?.remove();
        page = null;
        source = card;
        if (card) {
          page = card.cloneNode(true) as HTMLElement;
          page.setAttribute('drawable', '');
          // The custom properties of the sheet stay; what the flythrough has set on it goes.
          Object.assign(page.style, {
            transform: '', opacity: '', pointerEvents: '', position: 'absolute', left: '0', top: '0', margin: '0',
            width: `${card.offsetWidth}px`, height: `${card.offsetHeight}px`, boxShadow: 'inset 0 0 0 1.5px var(--edge)',
          });
          page.querySelectorAll('img').forEach((i) => (i.loading = 'eager'));
          canvas.appendChild(page);
        }
      }
      canvas.requestPaint?.();
      if (!card || failed) { failed = false; requestAnimationFrame(paint); }
    },
    reset() { this.show(null, 0); },
  };
}
