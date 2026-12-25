// The portrait appears as if soft pencils were rubbed over a sheet that already holds the drawing.
import { type Point } from './motion';

export class Shading {
  readonly canvas = document.createElement('canvas');
  private mask = document.createElement('canvas');
  private drawing = document.createElement('canvas');
  private dab = document.createElement('canvas');
  private ratio = Math.min(devicePixelRatio || 1, 2);

  constructor(private box: DOMRect, picture: HTMLImageElement, colour: string, readonly radius: number) {
    for (const c of [this.canvas, this.drawing]) { c.width = Math.round(box.width * this.ratio); c.height = Math.round(box.height * this.ratio); }
    this.mask.width = Math.round(box.width / 2); this.mask.height = Math.round(box.height / 2);
    const d = this.drawing.getContext('2d')!;
    d.drawImage(picture, 0, 0, this.drawing.width, this.drawing.height);
    d.globalCompositeOperation = 'source-in';
    d.fillStyle = colour;
    d.fillRect(0, 0, this.drawing.width, this.drawing.height);
    const size = Math.ceil(radius); // the mask is half size, so this is the full width of a dab
    this.dab.width = this.dab.height = size;
    const g = this.dab.getContext('2d')!, soft = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    soft.addColorStop(0, 'rgb(0 0 0 / .34)'); soft.addColorStop(0.55, 'rgb(0 0 0 / .2)'); soft.addColorStop(1, 'rgb(0 0 0 / 0)');
    g.fillStyle = soft; g.fillRect(0, 0, size, size);
    Object.assign(this.canvas.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  }

  rub(p: Point) {
    const size = this.dab.width;
    this.mask.getContext('2d')!.drawImage(this.dab, (p.x - this.box.left) / 2 - size / 2, (p.y - this.box.top) / 2 - size / 2);
  }
  /** What the pencils missed fills in at the end. */
  fill(strength: number) {
    const g = this.mask.getContext('2d')!;
    g.fillStyle = `rgb(0 0 0 / ${strength})`;
    g.fillRect(0, 0, this.mask.width, this.mask.height);
  }
  draw() {
    const g = this.canvas.getContext('2d')!;
    g.globalCompositeOperation = 'copy';
    g.drawImage(this.drawing, 0, 0);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(this.mask, 0, 0, this.canvas.width, this.canvas.height);
  }
}
