// The drawings of the projects move a little: the plotter writes the name, the lockers open for a phone and for a card, and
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
  const { one, all } = parts(svg);
  const [bridge, holder, belt, pen] = [one<SVGGElement>('bridge'), one<SVGGElement>('holder'), one('belt'), one('pen')];
  // One step along the bridge and one along the rails, as they lie in the drawing.
  const [ax, ay, bx, by] = [250, 62, 170, -90], area = ax * by - bx * ay;
  // Where the tip of the pen is drawn, and where it waits.
  const TIP = [242, 226], HOME = [267.5, 212.5];
  const START = 1.6, WRITE = 9.5, REST = 3.4;

  // The name, one stroke after another: the pen travels to a stroke, lowers, and writes it.
  let from = HOME, clock = 0;
  const strokes = all('stroke').map((el) => {
    const length = el.getTotalLength(), a = el.getPointAtLength(0), b = el.getPointAtLength(length);
    const travel = 0.2 + Math.hypot(a.x - from[0], a.y - from[1]) / 260, write = 0.14 + length / 110;
    const it = { el, length, from, to: [a.x, a.y], leaves: clock, lands: clock + travel, ends: clock + travel + write };
    from = [b.x, b.y];
    clock = it.ends;
    return it;
  });
  const pace = WRITE / clock, last = from;
  for (const s of strokes) { s.leaves = START + s.leaves * pace; s.lands = START + s.lands * pace; s.ends = START + s.ends * pace; }
  const DONE = START + WRITE, BACK = DONE + 1.5, ROUND = BACK + REST;

  /** The way between two points above the paper: where the tip is, and how high. */
  const hop = (a: number[], b: number[], t: number, t0: number, t1: number, height: number) => {
    const k = during(t, t0, t1);
    return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, lift: height * Math.sin(Math.PI * k) };
  };
  return (seconds) => {
    const t = seconds % ROUND;
    let tip = { x: HOME[0], y: HOME[1], lift: 0 };
    // The old name fades before the pen comes to write it again.
    const old = t < START ? 1 - during(t, 0.3, START - 0.1) : 0;
    for (const { el, length, from, to, leaves, lands, ends } of strokes) {
      const drawn = during(t, lands, ends);
      el.style.strokeDasharray = '1';
      el.style.strokeDashoffset = old ? '0' : (1 - drawn).toFixed(4);
      el.style.opacity = old ? old.toFixed(3) : drawn ? '1' : '0';
      if (t < leaves || t > ends) continue;
      if (t < lands) tip = hop(from, to, t, leaves, lands, Math.min(7, 3 + Math.hypot(to[0] - from[0], to[1] - from[1]) / 8));
      else { const at = el.getPointAtLength(length * drawn); tip = { x: at.x, y: at.y, lift: 0 }; }
    }
    if (t > DONE && t < BACK) tip = hop(last, HOME, t, DONE, BACK, 7);
    const x = tip.x - TIP[0], y = tip.y - TIP[1];
    const along = (x * by - bx * y) / area, rail = (ax * y - x * ay) / area;
    move(bridge, rail * bx, rail * by);
    move(holder, along * ax, along * ay);
    belt.setAttribute('d', [118, 134].map((from) => `M112 ${from}l${(110 + along * ax).toFixed(2)} ${(26 + along * ay).toFixed(2)}`).join(''));
    move(pen, 0, -tip.lift);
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
