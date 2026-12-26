// "Two motors": the pen of the plotter draws without a pause. A press hands it from the X motor to the Y motor and
// back. Turn in the middle of a corner for more. For the pen plotter.
import { TOOLS } from '../lib/tools';
import { canvasFor, ease, mix, type Maker } from './shell';

interface Strip { x: number; y: number; dir: 0 | 1; length: number; half: number }
const TURN = Math.SQRT1_2;
const pen = new Path2D(TOOLS.pen);

const plotter: Maker = (rig) => {
  const { g, fit } = canvasFor(rig.field);
  let w = 1, h = 1, unit = 40;
  let strips: Strip[] = [], at = 0, corners = 0, exact = 0;
  let x = 0, y = 0, dir: 0 | 1 = 0, line: [number, number][] = [];
  let side = 0, up = 0, fallen = 0, blot: [number, number] | null = null;
  let rings: { x: number; y: number; t: number; big: boolean }[] = [];
  let motor = [0, 0], glow = [1, 0], turnAt = 0;

  const speed = () => 3.3 + Math.min(4.4, corners * 0.052);

  function grow() {
    while (strips.length < at + 16) {
      const p = strips[strips.length - 1], n = strips.length;
      const [px, py] = p ? end(p) : [0, 0];
      const half = mix(0.72, 0.43, n / 70);
      // The path keeps to the middle of the sheet by making its way back with longer pieces.
      const next = (p ? 1 - p.dir : 0) as 0 | 1;
      const off = px - py, home = next === 0 ? off < -1.5 : off > 1.5;
      const length = !p ? 5 : half * 2 + 0.45 + Math.random() * (home ? 2.9 : 1.5);
      strips.push({ x: px, y: py, dir: next, length, half });
    }
  }
  const end = (s: Strip): [number, number] => (s.dir ? [s.x, s.y + s.length] : [s.x + s.length, s.y]);
  const inside = (s: Strip | undefined, slack = 0) => {
    if (!s) return false;
    const along = s.dir ? y - s.y : x - s.x, across = s.dir ? x - s.x : y - s.y;
    return Math.abs(across) <= s.half + slack && along >= -s.half - slack && along <= s.length + s.half + slack;
  };
  const target = () => 0.13 * mix(1, 0.8, corners / 80);

  function reset() {
    strips = []; at = 0; corners = 0; exact = 0;
    x = 0; y = 0; dir = 0; line = [[0, 0]];
    side = 0; up = 0; fallen = 0; blot = null; rings = [];
    grow();
    turnAt = strips[0].length + (Math.random() - 0.5) * 0.2;
  }

  const screen = (a: number, b: number): [number, number] => [w / 2 + (a - b - side) * unit * TURN, h * 0.62 - (a + b - up) * unit * TURN];

  function turn(real: boolean) {
    dir = (1 - dir) as 0 | 1;
    line.push([x, y]);
    const next = strips[at + 1];
    if (next?.dir !== dir || !inside(next)) { exact = 0; if (real) rig.sound('tick'); return; }
    at++;
    corners++;
    const miss = Math.abs(next.dir ? x - next.x : y - next.y);
    const good = miss < target();
    rings.push({ x: next.x, y: next.y, t: 0, big: good });
    grow();
    turnAt = next.length + (Math.random() - 0.5) * next.half * 0.5;
    if (!real) return;
    exact = good ? exact + 1 : 0;
    rig.sound(good ? 'good' : 'tick', good ? Math.min(10, exact) : 0);
    const [sx, sy] = screen(next.x, next.y);
    rig.add(good ? 1 + Math.min(4, exact) : 1, good ? sx + 46 : undefined, good ? sy - 14 : undefined, good ? 'exact' : undefined);
  }

  function piece(s: Strip, dy = 0) {
    const [ex, ey] = end(s), k = s.half;
    const pts = [screen(s.x - k, s.y - k), screen(ex + k, s.y - k), screen(ex + k, ey + k), screen(s.x - k, ey + k)];
    g.moveTo(pts[0][0], pts[0][1] + dy);
    for (let i = 1; i < 4; i++) g.lineTo(pts[i][0], pts[i][1] + dy);
    g.closePath();
  }

  function draw() {
    const c = rig.colours;
    g.clearRect(0, 0, w, h);
    // The table: the squares move with the pen.
    g.strokeStyle = c.grid; g.lineWidth = 1;
    g.beginPath();
    const cell = unit * TURN * 2;
    for (let i = ((((-side * unit * TURN) % cell) + cell) % cell) + (w / 2 % cell) - cell; i < w; i += cell) { g.moveTo(i, 0); g.lineTo(i, h); }
    for (let i = ((((up * unit * TURN) % cell) + cell) % cell) - cell; i < h; i += cell) { g.moveTo(0, i); g.lineTo(w, i); }
    g.stroke();

    // Paper that is done with drops off the table.
    for (let i = Math.max(0, at - 4); i < at - 1; i++) {
      const age = at - 1 - i;
      g.globalAlpha = Math.max(0, 1 - age * 0.36);
      g.beginPath(); piece(strips[i], age * age * 5);
      g.strokeStyle = c.ink; g.lineWidth = 3; g.stroke();
      g.fillStyle = c.sheet; g.fill();
    }
    g.globalAlpha = 1;
    const now = strips.slice(Math.max(0, at - 1), at + 14);
    g.beginPath(); for (const s of now) piece(s, unit * 0.16); g.globalAlpha = 0.22; g.fillStyle = c.ink; g.fill('nonzero'); g.globalAlpha = 1;
    g.beginPath(); for (const s of now) piece(s); g.strokeStyle = c.ink; g.lineWidth = 3; g.stroke();
    g.beginPath(); for (const s of now) piece(s); g.fillStyle = c.sheet; g.fill('nonzero');

    // The line to follow, and the middle of every corner.
    g.strokeStyle = c.graphite; g.globalAlpha = 0.45; g.lineWidth = 1.5; g.setLineDash([5, 7]);
    g.beginPath();
    now.forEach((s, i) => { if (!i) g.moveTo(...screen(s.x, s.y)); g.lineTo(...screen(...end(s))); });
    g.stroke(); g.setLineDash([]);
    g.globalAlpha = 1;
    for (const s of strips.slice(at + 1, at + 14)) { g.beginPath(); g.arc(...screen(s.x, s.y), target() * unit, 0, 7); g.strokeStyle = c.p2; g.lineWidth = 1.6; g.stroke(); }

    // The drawing so far.
    const here = screen(x, y);
    g.strokeStyle = c.p1; g.lineWidth = Math.max(4, unit * 0.12);
    g.beginPath();
    line.slice(-14).forEach((p, i) => (i ? g.lineTo(...screen(...p)) : g.moveTo(...screen(...p))));
    g.lineTo(...here); g.stroke();
    for (const r of rings) {
      g.globalAlpha = 1 - r.t; g.beginPath(); g.arc(...screen(r.x, r.y), (r.big ? 10 + r.t * 34 : 5 + r.t * 12), 0, 7);
      g.strokeStyle = r.big ? c.p2 : c.p1; g.lineWidth = r.big ? 3 : 2; g.stroke();
    }
    g.globalAlpha = 1;
    if (blot) {
      const [bx, by] = screen(...blot), r = ease(fallen / 0.5) * unit * 0.6;
      g.fillStyle = c.p1; g.beginPath();
      for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, k = r * (1 + 0.16 * Math.sin(a * 5) + 0.1 * Math.sin(a * 3 + 1)); g.lineTo(bx + Math.cos(a) * k, by + Math.sin(a) * k * 0.8); }
      g.fill();
    }

    const size = unit * 1.5 / 100;
    g.save();
    g.translate(...here); g.rotate(0.42 + (blot ? ease(fallen / 0.6) * 0.9 : 0)); g.scale(size, size); g.translate(-50, -94);
    g.fillStyle = c.sheet; g.strokeStyle = c.ink; g.lineWidth = 2.2 / size;
    g.fill(new Path2D('M38 6h24v56l-12 32l-12-32z')); g.stroke(pen);
    g.restore();

    // The two motors: the one that is moving the pen turns.
    [[w - 38, 'X'], [38, 'Y']].forEach(([mx, name], i) => {
      const my = h - 38, on = glow[i];
      g.save(); g.translate(mx as number, my);
      g.lineWidth = 2; g.strokeStyle = c.ink; g.fillStyle = c.sheet;
      g.beginPath(); g.roundRect(-22, -22, 44, 44, 5); g.fill(); g.stroke();
      g.globalAlpha = on; g.fillStyle = c.p1; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.globalAlpha = 1;
      g.beginPath(); g.arc(0, 0, 15, 0, 7); g.stroke();
      g.fillStyle = on > 0.5 ? c.onP1 : c.ink; g.font = `800 17px Anek, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(name as string, 0, 1.5);
      g.rotate(motor[i]); g.beginPath(); g.arc(0, 0, 18.5, -0.5, 0.5); g.strokeStyle = c.p2; g.globalAlpha = 0.25 + on * 0.75; g.stroke();
      g.restore();
    });
  }

  reset();
  return {
    begin: reset,
    resize(a, b) { w = a; h = b; unit = Math.max(34, Math.min(58, Math.min(a / 7.4, b / 8.4))); fit(a, b); draw(); },
    press() { if (!blot) turn(true); },
    key(e) { if (e.key !== ' ' && e.key !== 'Enter') return false; if (!e.repeat && !blot) turn(true); return true; },
    frame(dt, playing) {
      if (blot) fallen += dt;
      else {
        const step = (playing ? speed() : 2.6) * dt;
        if (dir) y += step; else x += step;
        motor[dir] += step * 2.6;
        if (!playing) { // for show: it plays by itself, a little sloppily
          const s = strips[at];
          if ((s.dir ? y - s.y : x - s.x) >= turnAt) turn(false);
        }
        if (![strips[at - 1], strips[at], strips[at + 1]].some((s) => inside(s, 0.05))) {
          blot = [x, y]; fallen = 0;
          if (playing) rig.lose('The pen left the paper.');
        }
      }
      for (const i of [0, 1]) glow[i] += ((dir === i ? 1 : 0) - glow[i]) * (1 - Math.exp(-14 * dt));
      side += (x - y - side) * (1 - Math.exp(-3.2 * dt));
      up += (x + y - up) * (1 - Math.exp(-7 * dt));
      rings = rings.filter((r) => (r.t += dt * 2.2) < 1);
      if (line.length > 40) line = line.slice(-16);
      draw();
    },
  };
};
export default plotter;
