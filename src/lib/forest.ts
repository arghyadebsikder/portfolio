// The drawing of the Anti-Deforestation System: a wireframe forest floor with a tree that carries the sensor box,
// and the receiver it reports to. Built from the back to the front; every shape covers what stands behind it.
type P = [number, number];
type V = [number, number, number];

const f = (n: number) => String(Math.round(n * 10) / 10);
const poly = (pts: P[], closed = true) => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${closed ? 'Z' : ''}`;
const shape = (d: string, extra = '') => `<path d="${d}" pathLength="1" style="fill:var(--sheet)" ${extra}/>`;
const line = (d: string, extra = '') => `<path d="${d}" pathLength="1" ${extra}/>`;

const W = 248, D = 210; // the size of the piece of land
const height = (x: number, y: number) => 7 * Math.sin(x / 38 + 0.6) * Math.cos(y / 44) + 5 * Math.sin((x + y) / 61);
/** The same view as the drawing of the pen plotter: x to the lower right, y to the upper right, z up. */
const at = (x: number, y: number, z = 0): P => [60 + x * 0.968 + y * 0.886, 244 + x * 0.25 - y * 0.467 - z];
const on = (x: number, y: number, z = 0): P => at(x, y, height(x, y) + z);

function land() {
  const nx = 10, ny = 8, dx = W / nx, dy = D / ny;
  let mesh = '';
  for (let j = 0; j <= ny; j++) mesh += poly(Array.from({ length: nx * 2 + 1 }, (_, i) => on((i * dx) / 2, j * dy)), false);
  for (let i = 0; i <= nx; i++) mesh += poly(Array.from({ length: ny * 2 + 1 }, (_, j) => on(i * dx, (j * dy) / 2)), false);
  const front = Array.from({ length: 21 }, (_, i) => on((i * W) / 20, 0));
  const right = Array.from({ length: 17 }, (_, j) => on(W, (j * D) / 16));
  return shape(poly([...front, ...right.slice(1), at(W, D, -24), at(W, 0, -24), at(0, 0, -24)]))
    + line(poly([on(W, 0), at(W, 0, -24)], false)) + line(mesh, 'stroke-width="1" opacity=".55"');
}

/** The path of a crown: a ball of triangles with its corners pushed in and out, seen from the front. */
export function crown([cx, cy]: P, r: number, fine: boolean, seed: number): string {
  const t = (1 + Math.sqrt(5)) / 2;
  let v: V[] = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
  let faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  if (fine) {
    const seen = new Map<string, number>();
    const middle = (a: number, b: number) => {
      const key = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!seen.has(key)) seen.set(key, v.push(v[a].map((n, i) => (n + v[b][i]) / 2) as V) - 1);
      return seen.get(key)!;
    };
    faces = faces.flatMap(([a, b, c]) => { const ab = middle(a, b), bc = middle(b, c), ca = middle(c, a); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; });
  }
  const [s, c, s2, c2] = [Math.sin(0.5 + seed), Math.cos(0.5 + seed), Math.sin(0.32), Math.cos(0.32)];
  v = v.map(([x, y, z], i) => {
    const k = (1 + 0.1 * Math.sin(i * 12.9898 + seed * 7)) / Math.hypot(x, y, z);
    const a = x * c + z * s, b = z * c - x * s;
    return [a * k, (y * c2 - b * s2) * k * 0.94, (y * s2 + b * c2) * k];
  });
  let d = '';
  for (const [i, j, k] of faces) {
    const [a, b, e] = [v[i], v[j], v[k]];
    if ((b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) <= 0) continue; // it faces away
    d += poly([a, b, e].map(([x, y]) => [cx + x * r, cy - y * r] as P));
  }
  return d;
}

function tree(x: number, y: number, trunk: number, r: number, fine: boolean, seed: number, carries = '') {
  const [bx, by] = on(x, y), w = r * 0.15;
  const stem = `M${f(bx - w * 1.9)} ${f(by + 3)}Q${f(bx - w)} ${f(by - 4)} ${f(bx - w)} ${f(by - trunk * 0.35)}L${f(bx - w * 0.7)} ${f(by - trunk)}H${f(bx + w * 0.7)}L${f(bx + w)} ${f(by - trunk * 0.35)}Q${f(bx + w)} ${f(by - 4)} ${f(bx + w * 2)} ${f(by + 2)}L${f(bx + w * 0.4)} ${f(by - 1)}L${f(bx - w * 0.3)} ${f(by + 5)}Z`;
  // It sways around the foot of its trunk (effects/live-drawings.ts). What hangs on the tree sways with it.
  return `<g data-part="tree" data-foot="${f(bx)} ${f(by)}">` + shape(stem) + shape(crown([bx, by - trunk - r * 0.72], r, fine, seed), `stroke-width="${fine ? 1.7 : 1.4}"`) + carries + '</g>';
}

/** A box standing at x, y, z with its front at the lower side of the picture. */
function box(x: number, y: number, z: number, w: number, d: number, h: number) {
  const c = (i: number, j: number, k: number) => at(x + i * w, y + j * d, z + k * h);
  return shape(poly([c(0, 0, 0), c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(0, 1, 1), c(0, 0, 1)]))
    + line(poly([c(0, 0, 1), c(1, 0, 1), c(1, 1, 1)], false)) + line(poly([c(1, 0, 0), c(1, 0, 1)], false));
}

const waves = ([x, y]: P, radii: number[], from: number, to: number, part: string) => radii.map((r) =>
  line(`M${f(x + r * Math.cos(from))} ${f(y + r * Math.sin(from))}A${r} ${r} 0 0 1 ${f(x + r * Math.cos(to))} ${f(y + r * Math.sin(to))}`, `class="pen2" data-part="${part}"`)).join('');

export function forest(): string {
  const X = 74, Y = 84;
  const [tx, ty] = on(X, Y);
  // The sensor box: strapped to the trunk, with its solar panel on top and an aerial.
  const node = { x: tx - 17, y: ty - 60 };
  const panel = (i: number, j: number): P => [node.x - 6 + i * 40 + j * 9, node.y + 3 + i * 5 - j * 13];
  const aerial: P = [node.x + 50, node.y - 12];
  const sensor = shape(poly([[node.x, node.y], [node.x + 34, node.y + 4], [node.x + 34, node.y + 31], [node.x, node.y + 27]]))
    + line(poly([[node.x + 7, node.y + 11], [node.x + 20, node.y + 12.6]], false)) + line(poly([[node.x + 7, node.y + 18], [node.x + 15, node.y + 19]], false))
    + `<circle cx="${f(node.x + 27)}" cy="${f(node.y + 20)}" r="2.6" class="pen2"/>`
    + shape(poly([panel(0, 0), panel(1, 0), panel(1, 1), panel(0, 1)]))
    + line([0.25, 0.5, 0.75].map((i) => poly([panel(i, 0), panel(i, 1)], false)).join('') + poly([panel(0, 0.5), panel(1, 0.5)], false), 'stroke-width="1.2"')
    + line(poly([[node.x + 34, node.y + 16], [node.x + 50, node.y + 18], aerial], false));

  // The receiver: a box on the ground with a small screen, a buzzer and an aerial.
  const [rx, ry] = [176, 22], ground = height(rx, ry);
  const r = (i: number, j: number, k: number) => at(rx + i, ry + j, ground + k);
  const mast = r(44, 26, 58);
  const receiver = line(poly([r(44, 26, 26), mast], false)) + box(rx, ry, ground - 2, 52, 32, 28)
    + shape(poly([r(6, 0, 7), r(32, 0, 7), r(32, 0, 21), r(6, 0, 21)]))
    + line(poly([r(10, 0, 11), r(14, 0, 16), r(18, 0, 12), r(23, 0, 18), r(28, 0, 14)], false), 'class="pen2" stroke-width="1.6"')
    + `<circle cx="${f(r(42, 0, 14)[0])}" cy="${f(r(42, 0, 14)[1])}" r="4.4"/>`;

  // The message on its way from the tree to the receiver.
  const from: P = [aerial[0] + 33, aerial[1] - 4], to: P = [mast[0] - 5, mast[1] - 12];
  const message = `<path d="M${f(from[0])} ${f(from[1])}Q${f(to[0] - 4)} ${f(from[1] - 8)} ${f(to[0])} ${f(to[1])}" class="pen2" stroke-dasharray="1 8" data-part="message"/>`;

  return land()
    + tree(92, 192, 32, 27, false, 2.2) + tree(168, 188, 38, 30, false, 1) + tree(226, 176, 26, 22, false, 3.4) + tree(222, 104, 30, 26, false, 0.4)
    + tree(X, Y, 84, 56, true, 0, sensor + waves(aerial, [9, 17, 25], -0.9, 0.55, 'sent')) + message
    + receiver + waves(mast, [9, 17], -2.5, -0.6, 'received');
}
