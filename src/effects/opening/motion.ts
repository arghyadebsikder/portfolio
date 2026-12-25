// How things move in the opening. Every curve starts and ends at rest; most of the time is spent arriving.

export interface Point { x: number; y: number }

const unit = (x: number) => Math.max(0, Math.min(1, x));
/** A hand reaching for something: off gently, then a long, soft arrival. */
export const glide = (x: number) => { const u = unit(x); return 1 - (1 - u) ** 4 * (1 + 4 * u); };
/** A steady stroke that eases in and out by the same amount. */
export const calm = (x: number) => { const u = unit(x); return u * u * u * (u * (u * 6 - 15) + 10); };
/** Leaving: the reverse of arriving. */
export const depart = (x: number) => 1 - glide(1 - unit(x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** How far time t is between two moments, 0 to 1. */
export const between = (t: number, from: number, to: number) => unit((t - from) / (to - from));

/** From a to b in a slight arc, as an arm swings. bow is the height of the arc as a part of the distance. */
export function arc(a: Point, b: Point, bow = 0.12): (e: number) => Point {
  const dx = b.x - a.x, dy = b.y - a.y;
  return (e) => {
    const lift = Math.sin(Math.PI * e) * bow;
    return { x: a.x + dx * e + dy * lift, y: a.y + dy * e - dx * lift };
  };
}

interface Leg { from: number; to: number; path: (e: number) => Point; ease: (u: number) => number }

/** The route of one cursor: legs with rests between them. */
export class Route {
  private legs: Leg[] = [];
  constructor(private start: Point) {}

  get end(): Point { const l = this.legs[this.legs.length - 1]; return l ? l.path(1) : this.start; }
  get free(): number { return this.legs[this.legs.length - 1]?.to ?? 0; }

  to(from: number, to: number, target: Point, bow = 0.12, ease = glide) {
    this.legs.push({ from, to, path: arc(this.end, target, bow), ease });
    return this;
  }
  along(from: number, to: number, path: (e: number) => Point, ease = calm) {
    this.legs.push({ from, to, path, ease });
    return this;
  }
  at(t: number): Point {
    let here: Leg | undefined;
    for (const leg of this.legs) { if (leg.from > t) break; here = leg; }
    return here ? here.path(here.ease(between(t, here.from, here.to))) : this.start;
  }
}
