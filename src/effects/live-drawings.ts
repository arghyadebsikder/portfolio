// The drawings of the projects move a little: the plotter draws its line, the lockers open for a phone and for a card, and
// the forest sways while its message travels. Each one starts and ends a round exactly as it was drawn, so nothing jumps.
// A drawing holds still while nobody can see it, and always for visitors who asked for less motion.
type Mover = (seconds: number) => void;

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * c * (c * (c * 6 - 15) + 10); };
/** From 0 to 1 between two moments. */
const during = (t: number, from: number, to: number) => ease((t - from) / (to - from));
/** Down from 1 and back up again, around a moment. For waves that go out one after another. */
const dip = (t: number, at: number) => 1 - 0.85 * during(t, at, at + 0.35) * (1 - during(t, at + 0.35, at + 1));

function parts(svg: SVGSVGElement) {
  const all = <T extends SVGElement = SVGPathElement>(name: string) => [...svg.querySelectorAll<T>(`[data-part="${name}"]`)];
  return { all, one: <T extends SVGElement = SVGPathElement>(name: string) => all<T>(name)[0] };
}
const move = (el: SVGElement, x: number, y: number) => el.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);

function plotter(svg: SVGSVGElement): Mover {
  const { one } = parts(svg);
  const [bridge, holder, belt, pen, line] = [one<SVGGElement>('bridge'), one<SVGGElement>('holder'), one('belt'), one('pen'), one('line')];
  const length = line.getTotalLength(), start = line.getPointAtLength(0);
  // One step along the bridge and one along the rails, as they lie in the drawing.
  const [ax, ay, bx, by] = [250, 62, 170, -90], area = ax * by - bx * ay;
  const DRAW = 7, ROUND = 13.4;
  return (seconds) => {
    const t = seconds % ROUND;
    // The old line fades, the pen comes down and draws it again, lifts and goes back to where it began.
    const drawn = t < 2.4 ? 0 : during(t, 2.4, 2.4 + DRAW);
    const back = during(t, 10, 12.4);
    const lift = 7 * (during(t, 0.6, 1.2) * (1 - during(t, 1.8, 2.4)) + during(t, 9.4, 10) * (1 - during(t, 12.4, 13)));
    line.style.opacity = t < 2.4 ? (1 - during(t, 0.8, 2)).toFixed(3) : '1';
    line.style.strokeDasharray = '1';
    line.style.strokeDashoffset = t < 2.4 ? '0' : (1 - drawn).toFixed(4);
    const tip = line.getPointAtLength(length * drawn);
    const x = (tip.x - start.x) * (1 - back), y = (tip.y - start.y) * (1 - back);
    const along = (x * by - bx * y) / area, rail = (ax * y - x * ay) / area;
    move(bridge, rail * bx, rail * by);
    move(holder, along * ax, along * ay);
    belt.setAttribute('d', [118, 134].map((from) => `M112 ${from}l${(110 + along * ax).toFixed(2)} ${(26 + along * ay).toFixed(2)}`).join(''));
    move(pen, 0, -lift);
  };
}

function lock(svg: SVGSVGElement): Mover {
  const { all, one } = parts(svg);
  const phone = one('phone'), card = one('card'), phoneWaves = all('phone-wave'), cardWaves = all('card-wave');
  const doors = all('door').map((el) => ({ el, y: el.dataset.door!.split(' ').map(Number) }));
  const LEFT = 128, WIDTH = 154, EYE = [205, 185], FAR = 800;
  function swing({ el, y: [top, bottom, knob] }: (typeof doors)[number], open: number) {
    const angle = open * 1.1;
    // The door turns on its left edge, towards the person looking at it: what comes closer looks larger.
    const at = (along: number, y: number) => {
      const near = FAR / (FAR - along * Math.sin(angle));
      return [EYE[0] + (LEFT + along * Math.cos(angle) - EYE[0]) * near, EYE[1] + (y - EYE[1]) * near].map((n) => n.toFixed(2)).join(' ');
    };
    const [kx, ky] = at(134, knob).split(' ').map(Number), rx = 7 * Math.cos(angle);
    el.setAttribute('d', `M${at(0, top)}L${at(WIDTH, top)}L${at(WIDTH, bottom)}L${at(0, bottom)}Z`
      + `M${kx} ${ky - 7}a${rx.toFixed(2)} 7 0 1 1 -.1 0`);
  }
  return (seconds) => {
    const t = seconds % 13;
    // The phone opens the upper door, the card in front of the reader the lower one.
    move(phone, 5 * during(t, 0.4, 1) * (1 - during(t, 2.4, 3.2)), 0);
    phoneWaves.forEach((el, i) => { el.style.opacity = Math.min(dip(t, 0.9 + i * 0.22), dip(t, 1.9 + i * 0.22)).toFixed(3); });
    swing(doors[0], during(t, 2.2, 3.7) * (1 - during(t, 4.9, 6.4)));
    move(card, 0, -5 * during(t, 6.1, 6.7) * (1 - during(t, 8.1, 8.9)));
    cardWaves.forEach((el, i) => { el.style.opacity = Math.min(dip(t, 6.6 + i * 0.22), dip(t, 7.6 + i * 0.22)).toFixed(3); });
    swing(doors[1], during(t, 7.9, 9.4) * (1 - during(t, 10.6, 12.1)));
  };
}

function forest(svg: SVGSVGElement): Mover {
  const { all, one } = parts(svg);
  const trees = all<SVGGElement>('tree'), sent = all('sent'), received = all('received'), message = one('message');
  return (seconds) => {
    const wind = during(seconds, 0, 4);
    trees.forEach((el, i) => {
      const turn = wind * (0.75 * Math.sin(seconds * 0.95 - i * 0.8) + 0.35 * Math.sin(seconds * 1.7 - i * 1.3)) * (i === trees.length - 1 ? 0.9 : 1.7);
      el.setAttribute('transform', `rotate(${turn.toFixed(3)} ${el.dataset.foot})`);
    });
    const t = seconds % 4;
    sent.forEach((el, i) => { el.style.opacity = dip(t, 0.3 + i * 0.2).toFixed(3); });
    received.forEach((el, i) => { el.style.opacity = dip(t, 2 + i * 0.2).toFixed(3); });
    // The dots repeat every nine units.
    message.style.strokeDashoffset = (-((13 * seconds * seconds) / (seconds + 1)) % 9).toFixed(2);
  };
}

const MOVERS: Record<string, (svg: SVGSVGElement) => Mover> = { plotter, lock, tree: forest };
const live = new Map<SVGSVGElement, { move: Mover; seconds: number; seen: boolean }>();
let raf = 0, last = 0;

const watch = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const it = live.get(e.target as SVGSVGElement);
    if (it) it.seen = e.isIntersecting;
  }
  run();
}, { threshold: 0.15 });

function run() {
  if (raf || reduced.matches || ![...live.values()].some((it) => it.seen)) return;
  last = performance.now();
  raf = requestAnimationFrame(frame);
}

function frame(now: number) {
  raf = 0;
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
  last = now;
  let busy = false;
  live.forEach((it, svg) => {
    if (!it.seen) return;
    busy = true;
    // In the flythrough only the sheet in front moves.
    if (svg.closest('.is-3d') && !svg.closest('.is-front')) return;
    it.seconds += dt;
    it.move(it.seconds);
  });
  if (busy && !reduced.matches) raf = requestAnimationFrame(frame);
}

function find(root: ParentNode) {
  root.querySelectorAll<SVGSVGElement>('svg[data-drawing]').forEach((svg) => {
    const make = MOVERS[svg.dataset.drawing!];
    if (!make || live.has(svg)) return;
    live.set(svg, { move: make(svg), seconds: 0, seen: false });
    watch.observe(svg);
  });
}

find(document);
addEventListener('viewer:open', (e) => find((e as CustomEvent<HTMLElement>).detail));
// A pop-up that closes is folded away as a picture, so its drawing stops there.
addEventListener('viewer:closing', () => live.forEach((_, svg) => { if (svg.closest('dialog')) { watch.unobserve(svg); live.delete(svg); } }));
reduced.addEventListener('change', () => {
  if (reduced.matches) live.forEach((it) => { it.seconds = 0; it.move(0); });
  run();
});
