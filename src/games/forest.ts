// "Guard the forest": nine trees. Red waves come from a tree that is being cut; press it before it has leaned 50 degrees,
// the angle at which the real system raises its alarm. A tree that only sways is the wind. For the Anti-Deforestation System.
import { crown } from '../lib/forest';
import { canvasFor, ease, mix, type Maker } from './shell';

type Mood = 'calm' | 'cut' | 'wind' | 'fire' | 'saved' | 'falling' | 'gone' | 'back';
interface Tree { x: number; y: number; r: number; leaves: Path2D; mood: Mood; t: number; long: number; lean: number; way: 1 | -1; hits: number; seed: number }
const LIMIT = (50 * Math.PI) / 180;

const forest: Maker = (rig) => {
  const { g, fit } = canvasFor(rig.field);
  let w = 1, h = 1, trees: Tree[] = [], lost = 0, streak = 0, wait = 1, clock = 0, lastOne = -1, cell = 100, played = false, numb = 0, fires = 0;

  function plant() {
    cell = Math.min(w / 3.1, h / 2.7, 230);
    const old = trees;
    trees = Array.from({ length: 9 }, (_, i) => {
      const row = Math.floor(i / 3), size = [0.78, 0.9, 1.02][row], r = Math.min(cell * 0.29, h * 0.115) * size;
      return {
        ...(old[i] ?? { mood: 'calm', t: 0, long: 1, lean: 0, way: 1, hits: 0 }),
        x: w / 2 + ((i % 3) - 1) * Math.min(w / 3.15, cell * 1.45) * mix(0.84, 1, row / 2) + (row === 1 ? cell * 0.06 : 0),
        y: h * [0.37, 0.65, 0.945][row], r, seed: i * 1.37, leaves: new Path2D(crown([0, 0], r, false, i * 0.9 + 0.4)),
      } as Tree;
    });
  }

  const level = () => rig.score;
  function trouble() {
    const free = trees.filter((t, i) => t.mood === 'calm' && i !== lastOne);
    if (!free.length) return;
    // Until the first tree is saved there is one at a time, and it falls slowly.
    const learning = played && !level();
    if (learning && trees.some((t) => t.mood === 'cut')) return;
    const t = free[Math.floor(Math.random() * free.length)], dice = Math.random();
    lastOne = trees.indexOf(t);
    t.mood = played && level() > 3 && dice < 0.2 ? 'wind' : played && level() > 11 && dice < 0.36 ? 'fire' : 'cut';
    t.t = 0; t.hits = 0;
    t.way = Math.random() < 0.5 ? 1 : -1;
    t.long = learning ? 4.2 : t.mood === 'wind' ? 2.2 : mix(2.7, 1.15, level() / 90) * (t.mood === 'fire' ? 1.15 : 1);
    rig.sound('tick', t.mood === 'wind' ? 0 : 3);
    if (t.mood === 'fire' && ++fires <= 3) rig.add(0, t.x, t.y - t.r * 2.6, 'fire: press twice');
  }

  function hit(t: Tree) {
    if (t.mood === 'cut' || t.mood === 'fire') {
      if (t.mood === 'fire' && ++t.hits < 2) { rig.sound('tick', 6); return; }
      const quick = t.t / t.long < 0.4;
      t.mood = 'saved'; t.t = 0;
      streak++;
      rig.sound('good', Math.min(10, streak));
      rig.add((quick ? 2 : 1) + (streak % 10 === 0 ? 5 : 0), t.x, t.y - t.r * 3, streak % 10 === 0 ? `${streak} in a row` : quick ? 'quick' : undefined);
      // Ten in a row and a tree grows back.
      if (streak % 10 === 0) { const g = trees.find((q) => q.mood === 'gone'); if (g) { g.mood = 'back'; g.t = 0; lost--; } }
    } else if (t.mood === 'wind') {
      streak = 0; t.t = Math.max(t.t, t.long - 0.4);
      rig.sound('bad');
      rig.add(-2, t.x, t.y - t.r * 3, 'only wind');
    } else if (t.mood === 'calm') { numb = 0.4; streak = 0; } // pressing every tree in turn does not help
  }

  function drawTree(t: Tree) {
    const c = rig.colours, { x, y, r } = t, high = r * 1.75;
    const shake = t.mood === 'cut' ? Math.sin(clock * 46 + t.seed) * 0.022 : 0;
    const breath = Math.sin(clock * 0.9 + t.seed * 3) * 0.018;
    g.save();
    g.translate(x, y);
    // The ground it stands on, and the stump that is left when it falls.
    g.strokeStyle = c.graphite; g.lineWidth = 1.4; g.globalAlpha = 0.7;
    g.beginPath(); g.ellipse(0, 2, r * 0.95, r * 0.2, 0, 0, 7); g.stroke();
    g.globalAlpha = 1;
    if (t.mood === 'gone' || t.mood === 'falling') {
      g.fillStyle = c.sheet; g.strokeStyle = c.ink; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-r * 0.2, 2); g.lineTo(-r * 0.15, -r * 0.26); g.lineTo(r * 0.15, -r * 0.26); g.lineTo(r * 0.2, 2); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(0, -r * 0.26, r * 0.15, r * 0.06, 0, 0, 7); g.fill(); g.stroke();
    }
    if (t.mood !== 'gone') {
      const size = t.mood === 'back' ? ease(t.t / 0.8) : 1;
      g.globalAlpha = t.mood === 'falling' ? 1 - ease((t.t - 0.35) / 0.35) : 1;
      g.rotate(t.lean + shake + breath); g.scale(size, size);
      g.fillStyle = c.sheet; g.strokeStyle = t.mood === 'cut' || t.mood === 'fire' ? c.p2 : c.ink; g.lineWidth = 2.1;
      const k = r * 0.13;
      g.beginPath(); g.moveTo(-k * 1.5, 0); g.lineTo(-k, -high * 0.4); g.lineTo(-k * 0.7, -high); g.lineTo(k * 0.7, -high); g.lineTo(k, -high * 0.4); g.lineTo(k * 1.5, 0); g.closePath(); g.fill(); g.stroke();
      // The sensor box on the trunk.
      g.strokeStyle = c.ink; g.lineWidth = 1.6;
      g.beginPath(); g.rect(-r * 0.24, -high * 0.5, r * 0.48, r * 0.34); g.fill(); g.stroke();
      g.fillStyle = t.mood === 'cut' || t.mood === 'fire' ? c.p2 : c.ink;
      g.beginPath(); g.arc(r * 0.1, -high * 0.5 + r * 0.17, r * 0.05, 0, 7); g.fill();
      g.translate(0, -high - r * 0.7);
      g.fillStyle = c.sheet; g.strokeStyle = t.mood === 'cut' ? c.p2 : c.p1; g.lineWidth = 1.7;
      g.fill(t.leaves); g.stroke(t.leaves);
    }
    g.restore();

    if (t.mood === 'cut') {
      g.strokeStyle = c.p2; g.lineWidth = 2.6;
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const p = (clock * 1.7 + i / 3) % 1;
        g.globalAlpha = Math.sin(p * Math.PI) * ease(t.t / 0.25);
        const a = s > 0 ? 0 : Math.PI;
        g.beginPath(); g.arc(x, y - high * 0.42, r * (0.45 + p * 0.95), a - 0.55, a + 0.55); g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (t.mood === 'fire') {
      const big = r * mix(0.5, 1.25, t.t / t.long) * (t.hits ? 0.6 : 1);
      for (const [dx, s] of [[-0.45, 0.7], [0.45, 0.75], [0, 1]]) {
        const f = big * s * (1 + 0.12 * Math.sin(clock * 17 + dx * 9)), fx = x + dx * r, tip = Math.sin(clock * 9 + dx * 5) * f * 0.16;
        g.beginPath(); g.moveTo(fx, y + 3); g.bezierCurveTo(fx - f * 0.6, y - f * 0.2, fx - f * 0.2, y - f * 0.7, fx + tip, y - f * 1.25);
        g.bezierCurveTo(fx + f * 0.16, y - f * 0.7, fx + f * 0.62, y - f * 0.3, fx, y + 3); g.closePath();
        g.fillStyle = c.sheet; g.fill(); g.strokeStyle = c.p2; g.lineWidth = 2.4; g.stroke();
      }
    }
    if (t.mood === 'wind') {
      g.strokeStyle = c.graphite; g.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        const p = (clock * 0.8 + i * 0.37) % 1, yy = y - high - r * (0.2 + i * 0.55), xx = x + t.way * (p * 3 - 1.7) * r;
        g.globalAlpha = Math.sin(p * Math.PI) * 0.9;
        g.beginPath(); g.moveTo(xx - r * 0.5, yy); g.quadraticCurveTo(xx, yy - r * 0.2, xx + r * 0.25, yy); g.quadraticCurveTo(xx + r * 0.45, yy + r * 0.16, xx + r * 0.75, yy - r * 0.02); g.stroke();
      }
      g.globalAlpha = 1;
    }
    if (t.mood === 'saved' && t.t < 0.5) {
      g.strokeStyle = c.p1; g.lineWidth = 3; g.globalAlpha = 1 - t.t * 2;
      g.beginPath(); g.arc(x, y - high * 1.1, r * (0.9 + t.t * 2), 0, 7); g.stroke(); g.globalAlpha = 1;
    }
  }

  function draw() {
    const c = rig.colours;
    g.clearRect(0, 0, w, h);
    trees.forEach(drawTree);
    // The trees that may still be lost.
    for (let i = 0; i < 3; i++) {
      const x = 24 + i * 24, gone = i < lost;
      g.strokeStyle = gone ? c.graphite : c.p1; g.fillStyle = c.p1; g.lineWidth = 2; g.globalAlpha = gone ? 0.6 : 1;
      g.beginPath(); g.moveTo(x, 34); g.lineTo(x, gone ? 27 : 24); g.stroke();
      if (!gone) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 7, 25); g.lineTo(x - 7, 25); g.closePath(); g.fill(); g.stroke(); }
      g.globalAlpha = 1;
    }
  }

  const nearest = (x: number, y: number) => {
    let best: Tree | null = null, d = Infinity;
    for (const t of trees) { const q = Math.hypot((x - t.x) * 1.1, y - (t.y - t.r * 1.5)); if (q < d) { d = q; best = t; } }
    return best && d < cell * 0.62 ? best : null;
  };

  return {
    begin() {
      played = true; lost = 0; fires = 0; streak = 0; wait = 0.7; lastOne = -1;
      for (const t of trees) { t.mood = t.mood === 'gone' ? 'back' : 'calm'; t.t = 0; t.lean = 0; }
    },
    resize(a, b) { w = a; h = b; fit(a, b); plant(); draw(); },
    press(x, y) { const t = numb > 0 ? null : nearest(x, y); if (t) hit(t); },
    key(e) {
      // On the number pad 7 is at the top left, as on the keys themselves.
      const pad = /^Numpad([1-9])$/.exec(e.code), n = pad ? [6, 7, 8, 3, 4, 5, 0, 1, 2][+pad[1] - 1] : /^[1-9]$/.test(e.key) ? +e.key - 1 : -1;
      if (n < 0) return false;
      if (!e.repeat && numb <= 0) hit(trees[n]);
      return true;
    },
    frame(dt, playing) {
      clock += dt;
      if (!playing) played = false;
      wait -= dt; numb -= dt;
      if (wait <= 0) { wait = playing ? mix(1.3, 0.42, level() / 80) * (0.8 + Math.random() * 0.4) : 2.4; if (lost < 3) trouble(); }
      for (const t of trees) {
        t.t += dt;
        const u = t.t / t.long;
        if (t.mood === 'cut') {
          t.lean = t.way * LIMIT * Math.pow(Math.min(1, u), 1.5);
          if (!playing && u > 0.55) hit(t);
          else if (u >= 1) down(t, 'cut', playing);
        } else if (t.mood === 'fire') { if (u >= 1) down(t, 'burnt', playing); }
        else if (t.mood === 'wind') { t.lean = t.way * 0.3 * Math.sin(Math.min(1, u) * Math.PI) * (1 + 0.25 * Math.sin(t.t * 6)); if (u >= 1) { t.mood = 'calm'; t.lean = 0; } }
        else if (t.mood === 'saved') { t.lean *= Math.exp(-9 * dt); t.lean += Math.sin(t.t * 16) * 0.012 * Math.max(0, 1 - t.t * 1.6); if (t.t > 0.7) { t.mood = 'calm'; t.lean = 0; } }
        else if (t.mood === 'falling') { t.lean = t.way * mix(LIMIT, 1.55, ease(t.t / 0.4)); if (t.t > 0.7) { t.mood = 'gone'; t.lean = 0; } }
        else if (t.mood === 'back' && t.t > 0.8) { t.mood = 'calm'; t.lean = 0; }
      }
      draw();
    },
  };

  function down(t: Tree, how: 'cut' | 'burnt', playing: boolean) {
    t.mood = 'falling'; t.t = 0;
    streak = 0; lost++;
    if (!playing) { lost = 0; return; }
    if (lost >= 3) rig.lose(`The last of three trees was ${how}.`);
    else { rig.sound('bad'); rig.add(0, t.x, t.y - t.r * 2.4, how === 'cut' ? 'cut down' : 'burnt'); }
  }
};
export default forest;
