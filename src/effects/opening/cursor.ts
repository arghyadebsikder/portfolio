// The mouse cursors of the opening. Each one changes shape with its work, the way a real pointer does:
// an arrow to travel, a closed hand to carry, a text bar to write, a cross to draw boxes, a pencil to shade.
import { calm, type Point, Route } from './motion';

export type Shape = 'arrow' | 'hand' | 'beam' | 'cross' | 'pencil';
export type Tint = 'one' | 'two' | 'ink' | 'paper';

// The point of every shape is at 0, 0. The hand is "grab" from Lucide (ISC licence, lucide.dev).
const SHAPES: Record<Shape, string> = {
  arrow: '<path class="f" d="M0 0V24.5L6.4 18.6 10.6 28.2 15.2 26.2 11.1 16.8H19.8Z"/>',
  hand: `<g transform="translate(-15.5 -15) scale(1.3)"><path class="f" d="M6 14V9a2 2 0 0 1 4 0V8a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v2a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8 2 2 0 1 1 4 0Z"/><path class="n" d="M10 9v2M14 9v2M18 11v1M6 13v1"/></g>`,
  beam: '<path class="o" d="M-6-15c4 0 6 1 6 4V11c0 3 2 4 6 4M6-15c-4 0-6 1-6 4M0 11c0 3-2 4-6 4"/><path class="l" d="M-6-15c4 0 6 1 6 4V11c0 3 2 4 6 4M6-15c-4 0-6 1-6 4M0 11c0 3-2 4-6 4"/>',
  cross: '<path class="o" d="M-14 0H-4M4 0H14M0-14V-4M0 4V14"/><path class="l" d="M-14 0H-4M4 0H14M0-14V-4M0 4V14"/>',
  pencil: '<path class="f" d="M0 0 4-12 24-32 32-24 12-4Z"/><path class="n" d="M4-12 12-4M19-27 27-19"/>',
};

export class Cursor {
  readonly el = document.createElement('div');
  readonly route: Route;
  private shapes: [number, Shape][] = [[-1, 'arrow']];
  private presses: number[] = [];
  private holds: [number, number][] = [];
  private shown: Shape | '' = '';
  private ring: HTMLElement;
  private body: HTMLElement;
  private seed = Math.random() * 100;
  leaves = Infinity;
  gone = Infinity;

  constructor(parent: HTMLElement, start: Point, readonly tint: Tint, tag = '') {
    this.route = new Route(start);
    this.el.className = `cur is-${tint}`;
    this.el.innerHTML = `<i></i><svg viewBox="0 0 1 1">${Object.entries(SHAPES).map(([k, v]) => `<g data-s="${k}">${v}</g>`).join('')}</svg>${tag ? `<b>${tag}</b>` : ''}`;
    this.ring = this.el.querySelector('i')!;
    this.body = this.el.querySelector<HTMLElement>('svg')!;
    parent.append(this.el);
  }

  as(t: number, shape: Shape) { this.shapes.push([t, shape]); return this; }
  press(t: number) { this.presses.push(t); return this; }
  hold(from: number, to: number) { this.holds.push([from, to]); this.presses.push(from); return this; }
  /** Drifts off and fades. */
  leave(from: number, to: number, target: Point) { this.leaves = from; this.gone = to; this.route.to(from, to, target, 0.1, calm); return this; }

  draw(t: number) {
    const p = this.route.at(t), before = this.route.at(t - 0.05);
    // A hand is never perfectly still.
    const s = this.seed;
    const x = p.x + Math.sin(t * 1.15 + s) * 2.2 + Math.sin(t * 0.57 + s * 2) * 1.6;
    const y = p.y + Math.cos(t * 0.93 + s * 1.7) * 2.2 + Math.sin(t * 0.61 + s * 3) * 1.4;
    const lean = Math.max(-9, Math.min(9, (p.x - before.x) * 0.45));
    let squeeze = 0;
    for (const [a, b] of this.holds) squeeze = Math.max(squeeze, calm((t - a) / 0.2) * (1 - calm((t - b) / 0.35)));
    let ripple = 0;
    for (const at of this.presses) if (t >= at && t < at + 0.8) { ripple = (t - at) / 0.8; squeeze = Math.max(squeeze, Math.sin(Math.PI * Math.min(1, (t - at) / 0.35)) * 0.9); }
    const fade = calm(t / 0.5) * (1 - calm((t - this.leaves) / (this.gone - this.leaves)));
    this.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
    this.el.style.opacity = fade.toFixed(3);
    this.body.style.transform = `rotate(${lean.toFixed(2)}deg) scale(${(1 - squeeze * 0.13).toFixed(3)})`;
    this.ring.style.transform = `scale(${(0.2 + calm(ripple) * 1).toFixed(3)})`;
    this.ring.style.opacity = ripple ? ((1 - ripple) * 0.75).toFixed(3) : '0';
    let shape: Shape = 'arrow';
    for (const [at, k] of this.shapes) if (t >= at) shape = k;
    if (shape !== this.shown) { this.shown = shape; this.el.dataset.shape = shape; }
  }
}
