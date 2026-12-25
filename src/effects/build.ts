// The opening, "agentic build": a crowd of mouse cursors puts the first page together by hand. The letters of the name
// lie loose on the sheet and are carried into place, the portrait is shaded in with pencils, the words are swept in with
// a text cursor, the buttons are drawn, the menu is laid out and the cord is pulled down. Then they leave, and the
// last one hands over to the visitor. The finished page lies underneath all the time.
//
// Parts: opening/motion.ts (how things move), cursor.ts (the cursors), copies.ts (copies of the page), shading.ts (portrait).
import { Cursor, type Tint } from './opening/cursor';
import { type Copy, copyBox, copyLetters, copyLines, copyText, place } from './opening/copies';
import { arc, between, calm, glide, mix, type Point } from './opening/motion';
import { Shading } from './opening/shading';
import { SmoothScroll } from './smooth-scroll';

/** One number for the whole tempo: 1 is as written below, 1.2 is a fifth slower. */
const PACE = 1.08;

const root = document.documentElement;
const overlay = document.querySelector<HTMLElement>('[data-build]');
if (overlay) {
  if (root.classList.contains('will-build') && scrollY < 40) run(overlay);
  else finish(overlay);
}

/** The page can be scrolled again. The scroll bar comes back and the room kept for it goes in one step, so nothing shifts. */
function free() {
  root.classList.add('build-over');
  SmoothScroll.unlock('build');
}

function finish(el: HTMLElement) {
  el.remove();
  free();
  root.classList.remove('will-build', 'building', 'build-over');
  dispatchEvent(new Event('built'));
}

/** Something that changes between two moments. It is told how far along it is, from 0 to 1, and the time. */
interface Act { from: number; to: number; play: (u: number, t: number) => void; state?: 0 | 1 | 2 }

async function run(el: HTMLElement) {
  root.classList.add('building');
  SmoothScroll.lock('build');
  try { sessionStorage.setItem('built', '1'); } catch {}
  if (new URLSearchParams(location.search).has('build')) history.replaceState(null, '', location.pathname);

  let raf = 0, over = false;
  const stopOn = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
  const end = (soft: boolean) => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    stopOn.forEach((t) => removeEventListener(t, skip, true));
    removeEventListener('resize', skip);
    removeEventListener('pointermove', follow);
    if (!soft) { finish(el); return; }
    // Skipped: what is there melts into the finished page.
    free();
    el.classList.add('is-leaving');
    setTimeout(() => finish(el), 520);
  };
  const skip = () => end(true);
  stopOn.forEach((t) => addEventListener(t, skip, { capture: true, passive: true }));
  addEventListener('resize', skip);
  let visitor: Point | null = null;
  const follow = (e: PointerEvent) => { if (e.pointerType === 'mouse') visitor = { x: e.clientX, y: e.clientY }; };
  addEventListener('pointermove', follow, { passive: true });

  const $ = (s: string) => document.querySelector<HTMLElement>(s);
  const css = getComputedStyle(root);
  const stage = $('[data-build-portrait]');
  const drawing = new Image();
  const drawn = stage
    ? ((drawing.src = css.getPropertyValue('--portrait-lines').replace(/^\s*url\(["']?|["']?\)\s*$/g, '')), drawing.decode().then(() => true, () => false))
    : Promise.resolve(false);
  await Promise.race([Promise.all([document.fonts.ready, drawn]), new Promise((r) => setTimeout(r, 1200))]);
  if (over) return;
  const hasDrawing = drawing.complete && drawing.naturalWidth > 0;

  const W = innerWidth, H = innerHeight, small = W < 861;
  const paper = el.querySelector<HTMLElement>('[data-paper]')!, crowd = el.querySelector<HTMLElement>('[data-crowd]')!;
  const acts: Act[] = [], cursors: Cursor[] = [];
  const act = (from: number, to: number, play: Act['play']) => { acts.push({ from, to, play }); };
  const box = (cls: string) => { const d = document.createElement('div'); d.className = cls; paper.append(d); return d; };
  const set = (n: HTMLElement, x: number, y: number, more = '') => { n.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)${more}`; };

  // Everyone comes in from the edges, evenly spread around the sheet.
  const TINTS: Tint[] = ['one', 'two', 'ink', 'paper'];
  const gate = (i: number, of: number): Point => {
    const a = (i / of) * Math.PI * 2 + 3.5; // the first one comes from the left, where its work is
    return { x: W / 2 + Math.cos(a) * (W / 2 + 90), y: H / 2 + Math.sin(a) * (H / 2 + 90) };
  };
  const crew = small ? 15 : 18;
  let hired = 0;
  const hire = (tag = '', tint?: Tint) => {
    const i = hired++;
    const c = new Cursor(crowd, gate((i * 7) % crew, crew), tint ?? TINTS[i % 4], tag);
    cursors.push(c);
    return c;
  };

  /* ---------- measuring: copies of everything that will be put in place ---------- */

  const lines = [...document.querySelectorAll<HTMLElement>('[data-build-name] span')];
  const rows = lines.map((l) => copyLetters(paper, l));
  const letters = rows.flat();
  const bangla = $('.hero .bangla'), tagline = $('.hero .tagline');
  const words = [...(bangla ? copyLines(paper, bangla) : []), ...(tagline ? copyLines(paper, tagline) : [])];
  const whole = (n: HTMLElement) => { const r = document.createRange(); r.selectNodeContents(n); return copyText(paper, r, n); };
  const shown = (n: HTMLElement) => n.getClientRects().length > 0 && getComputedStyle(n).visibility === 'visible';
  const menu = [$('.head .brand'), ...document.querySelectorAll<HTMLElement>('.head .menu a, .head .menu-btn span:first-child')].filter((n): n is HTMLElement => !!n && shown(n)).map(whole);
  const peek = $('.hero .peek');
  const notes = peek && shown(peek) ? [whole(peek)] : [];
  place([...letters, ...words, ...menu, ...notes]);
  const buttons = [...document.querySelectorAll<HTMLElement>('.hero .actions .btn')].map((b) => copyBox(paper, b));
  const cordEl = $('[data-cord]');
  const cord = cordEl && copyBox(paper, cordEl);

  /* ---------- 1. guide lines for the name, a frame for the portrait ---------- */

  const surveyor = hire('Layout', 'two');
  const measure = document.createElement('canvas').getContext('2d')!;
  let at = 0.35;
  rows.forEach((row, i) => {
    if (!row.length) return;
    const size = parseFloat(getComputedStyle(lines[i]).fontSize), r = row[0].box;
    measure.font = `800 ${size}px Anek`;
    const m = measure.measureText('H');
    const up = m.fontBoundingBoxAscent || size * 0.95, down = m.fontBoundingBoxDescent || size * 0.35, cap = m.actualBoundingBoxAscent || size * 0.68;
    const base = r.top + (r.height * up) / (up + down);
    const left = r.left - (small ? 8 : 18), right = Math.min(W - 6, row[row.length - 1].box.right + (small ? 10 : 34));
    const low = box('guide'), high = box('guide');
    for (const [g, y] of [[low, base], [high, base - cap]] as const) Object.assign(g.style, { left: `${left}px`, top: `${y}px`, width: `${right - left}px` });
    // The second line is ruled on the way back.
    const from = at + (i ? 0.8 : 1.25), to = from + 1.25, ends = i % 2 ? [right, left] : [left, right];
    low.style.transformOrigin = high.style.transformOrigin = i % 2 ? '100% 50%' : '0 50%';
    surveyor.route.to(at, from, { x: ends[0], y: base }, i ? 0.05 : 0.14).to(from, to, { x: ends[1], y: base }, 0, calm);
    surveyor.as(from - 0.15, 'cross').hold(from, to).as(to + 0.05, 'arrow');
    act(from, to, (u) => { low.style.transform = `scaleX(${calm(u)})`; });
    act(from + 0.12, to + 0.25, (u) => { high.style.transform = `scaleX(${calm(u)})`; });
    act(6.5 + i * 0.15, 7.5, (u) => { low.style.opacity = high.style.opacity = String(1 - calm(u)); });
    at = to + 0.1;
  });

  const portrait = stage?.getBoundingClientRect();
  if (portrait && hasDrawing) {
    const framer = hire(small ? '' : 'Portrait', 'one');
    const frame = box('frame');
    Object.assign(frame.style, { left: `${portrait.left}px`, top: `${portrait.top}px` });
    const a = { x: portrait.left, y: portrait.top }, b = { x: portrait.right, y: portrait.bottom };
    framer.route.to(0.2, 1.35, a).to(1.45, 2.75, b, 0.05, calm);
    framer.as(1.25, 'cross').hold(1.45, 2.75).as(2.9, 'pencil');
    act(1.45, 2.75, (u) => {
      const p = arc(a, b, 0.05)(calm(u));
      frame.style.opacity = u ? '1' : '0';
      frame.style.width = `${Math.max(0, p.x - a.x)}px`; frame.style.height = `${Math.max(0, p.y - a.y)}px`;
    });
    act(6.2, 7.2, (u) => { frame.style.opacity = String(1 - calm(u)); });

    /* ---------- 2. pencils shade the portrait, each in its own band ---------- */
    const bands = small ? 2 : 3, sweeps = small ? 2.5 : 3;
    const bandHeight = portrait.height / bands;
    const shading = new Shading(portrait, drawing, css.getPropertyValue('--p1').trim(), Math.max(46, (bandHeight / sweeps) * 1.75));
    shading.canvas.className = 'shade';
    paper.append(shading.canvas);
    for (let i = 0; i < bands; i++) {
      const pencil = i ? hire('', i === 1 ? 'ink' : 'two') : framer;
      const from = i ? 3.35 + i * 0.35 : 3.95, to = from + 3.1;
      const side = i % 2 ? -1 : 1, top = portrait.top + bandHeight * i;
      const path = (e: number): Point => ({
        x: portrait.left + portrait.width * (0.5 + side * 0.43 * Math.cos(Math.PI * sweeps * e)),
        y: top + bandHeight * (0.08 + 0.86 * e) + Math.sin(e * 21 + i) * 5,
      });
      const first = path(0);
      pencil.route.to(i ? 1.2 + i * 0.3 : 2.85, from, first, 0.16).along(from, to, path, (u) => mix(u, calm(u), 0.55));
      pencil.as(from - 0.35, 'pencil').as(to + 0.15, 'arrow');
      let done = 0;
      act(from, to, (u) => {
        const e = mix(u, calm(u), 0.55), length = portrait.width * sweeps * 1.3;
        const steps = Math.max(1, Math.ceil(((e - done) * length) / (shading.radius * 0.16)));
        for (let k = 1; k <= steps; k++) shading.rub(path(mix(done, e, k / steps)));
        done = e;
      });
    }
    act(3.35, 7.3, () => shading.draw());
    act(6.5, 7.3, (u) => shading.fill(u < 1 ? 0.05 + u * 0.12 : 1));
  }

  /* ---------- 3. the letters of the name are carried into place ---------- */

  const hands = Math.min(small ? 6 : 8, letters.length);
  const reach = small ? 0.68 : 0.8, carry = small ? 1.3 : 1.5, lay = 0.14, round = reach + carry + lay + 0.12;
  // Loose places: spread over the sheet, but never so far that a hand has to rush.
  const loose: Point[] = [];
  const centre = (l: Copy): Point => ({ x: l.box.left + l.box.width / 2, y: l.box.top + l.box.height / 2 });
  const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
  const near = small ? 230 : 380, far = small ? 380 : 620;
  letters.forEach((l, i) => {
    const home = centre(l), before = i < hands ? null : centre(letters[i - hands]);
    let best = home, score = -Infinity;
    for (let k = 0; k < 60; k++) {
      const p = { x: W * (0.07 + Math.random() * 0.86), y: H * (0.16 + Math.random() * 0.7) };
      const room = Math.min(...loose.map((q) => apart(p, q)), apart(p, home), 300);
      const rush = (before ? Math.max(0, apart(p, before) - near) : 0) + Math.max(0, apart(p, home) - far);
      if (room - rush > score) { score = room - rush; best = p; }
    }
    loose.push(best);
  });
  const crewOfHands = Array.from({ length: hands }, (_, i) => hire(i ? '' : 'Letters'));
  letters.forEach((letter, i) => {
    const h = i % hands, n = Math.floor(i / hands), hand = crewOfHands[h];
    const from = 1.55 + h * 0.2 + n * round;
    const grab = from + reach, drop = grab + 0.1 + carry;
    const home = centre(letter);
    const away = loose[i], shrink = small ? 0.62 : 0.44, turn = (Math.random() - 0.5) * 74;
    const hold = { x: letter.box.width * 0.16, y: letter.box.height * 0.1 }; // where on the letter the hand has it
    const pick = { x: away.x + hold.x * shrink, y: away.y + hold.y * shrink }, lie = { x: home.x + hold.x, y: home.y + hold.y };
    const bow = (i % 2 ? 1 : -1) * (0.1 + Math.random() * 0.1);

    hand.route.to(n ? from : 0.15 + h * 0.09, grab, pick, n ? 0.14 : 0.2).to(grab + 0.1, drop, lie, bow);
    hand.as(grab - 0.04, 'hand').hold(grab, drop - 0.12).as(drop + 0.06, 'arrow');

    const sway = arc(pick, lie, bow);
    const show = (e: number, t: number, held: number) => {
      // The letter trails the hand a little and hangs level again when it arrives.
      const late = glide(between(t - 0.05, grab + 0.1, drop)), size = mix(shrink, 1, e) * (1 + held * 0.035);
      const p = sway(mix(late, e, e)), speed = (sway(e).x - sway(late).x) * 0.16;
      set(letter.el, p.x - hold.x * mix(shrink, 1, e) - home.x, p.y - hold.y * mix(shrink, 1, e) - home.y, ` rotate(${(turn * (1 - e) + speed).toFixed(2)}deg) scale(${size.toFixed(4)})`);
    };
    show(0, 0, 0);
    letter.el.style.opacity = '0';
    const appear = 0.1 + (i / letters.length) * 0.7;
    act(appear, appear + 0.9, (u) => { letter.el.style.opacity = String(0.2 * calm(u)); });
    act(grab, drop + 0.3, (u, t) => {
      const e = glide(between(t, grab + 0.1, drop));
      const held = calm((t - grab) / 0.25) * (1 - calm((t - drop + 0.1) / 0.4));
      if (u < 1) show(e, t, held); else letter.el.style.transform = 'none';
      letter.el.style.opacity = String(mix(0.2, 1, calm((t - grab) / 0.35)));
    });
  });
  /* ---------- 4. the words are swept in with a text cursor ---------- */

  const sweep = (writer: Cursor, line: Copy, from: number, seconds: number, arrive: number) => {
    const y = line.box.top + line.box.height / 2, a = { x: line.box.left - 3, y }, b = { x: line.box.right + 5, y };
    const mark = box('mark'), pad = line.box.height * 0.1;
    Object.assign(mark.style, { left: `${a.x}px`, top: `${line.box.top + pad / 2}px`, height: `${line.box.height - pad}px`, width: `${b.x - a.x}px` });
    writer.route.to(arrive, from, a, 0.12).to(from, from + seconds, b, 0, calm);
    writer.as(from - 0.3, 'beam');
    line.el.style.clipPath = 'inset(0 100% 0 0)';
    act(from, from + seconds, (u) => {
      const e = calm(u);
      line.el.style.clipPath = u < 1 ? `inset(-20% ${(100 - e * 102).toFixed(2)}% -20% ${(-2 * e).toFixed(2)}%)` : 'none';
      mark.style.clipPath = `inset(0 ${(100 - e * 100).toFixed(2)}% 0 0)`;
    });
    act(from + seconds, from + seconds + 0.75, (u) => { if (u) mark.style.clipPath = `inset(0 0 0 ${(calm(u) * 100).toFixed(2)}%)`; });
    return from + seconds;
  };
  const banglaLines = bangla ? 1 : 0;
  if (bangla && words[0]) {
    const writer = hire('Bangla', 'two');
    const t = sweep(writer, words[0], 3.1, 1.5, 0.7);
    writer.as(t + 0.25, 'arrow');
  }
  if (words.length > banglaLines) {
    const writer = hire(small ? '' : 'Tagline', 'ink');
    let t = 3.9, arrive = 0.9;
    for (const line of words.slice(banglaLines)) {
      const seconds = mix(0.9, 1.7, Math.min(1, line.box.width / 620));
      const done = sweep(writer, line, t, seconds, arrive);
      arrive = done; t = done + 0.95;
    }
    writer.as(arrive + 0.25, 'arrow');
  }

  /* ---------- 5. the buttons are drawn as boxes ---------- */

  const drafters = buttons.length ? [hire('Buttons', 'one'), ...(buttons.length > 1 ? [hire('', 'paper')] : [])] : [];
  buttons.forEach((b, i) => {
    const drafter = drafters[i % drafters.length], n = Math.floor(i / drafters.length);
    const from = 4.15 + (i % 2) * 0.5 + n * 2.05, to = from + 1.15;
    const a = { x: b.box.left, y: b.box.top }, z = { x: b.box.right, y: b.box.bottom };
    drafter.route.to(n ? from - 0.8 : 1.1 + i * 0.3, from, a, 0.18).to(from, to, z, 0.03, calm);
    drafter.as(from - 0.25, 'cross').hold(from, to).as(to + 0.05, 'arrow');
    const text = document.createElement('span');
    text.className = 'label';
    text.append(...b.el.childNodes);
    b.el.append(text);
    b.el.style.visibility = 'hidden';
    const size = (u: number) => {
      const p = arc(a, z, 0.03)(calm(u));
      b.el.style.width = `${Math.max(6, p.x - a.x)}px`; b.el.style.height = `${Math.max(6, p.y - a.y)}px`;
    };
    act(from, to, (u) => { b.el.style.visibility = u ? 'visible' : 'hidden'; b.el.style.opacity = String(calm(u * 5)); size(u); });
    text.style.clipPath = 'inset(0 100% 0 0)';
    act(to - 0.05, to + 0.65, (u) => { text.style.clipPath = u < 1 ? `inset(-10% ${(100 - calm(u) * 100).toFixed(1)}% -10% 0)` : 'none'; });
  });

  /* ---------- 6. the menu is laid out in one pass ---------- */

  if (menu.length) {
    const host = hire('Menu', 'ink');
    const first = menu[0].box, last = menu[menu.length - 1].box, y = first.top + first.height * 0.75;
    const a = { x: first.left + 8, y }, b = { x: last.right, y: last.top + last.height * 0.75 };
    const from = 2.2, to = small ? 4.4 : 5.6;
    host.route.to(0.4, from, a, 0.16).to(from, to, b, 0.012, calm);
    for (const w of menu) {
      const middle = w.box.left + w.box.width * 0.35, share = Math.max(0, Math.min(1, (middle - a.x) / Math.max(1, b.x - a.x)));
      let u = 0; while (u < 1 && calm(u) < share) u += 0.01; // the moment the cursor passes over this word
      const when = mix(from, to, u) - 0.1;
      w.el.style.opacity = '0';
      act(when, when + 1, (v) => { const e = glide(v); w.el.style.opacity = String(calm(v * 1.6)); set(w.el, mix(-22, 0, e), mix(-9, 0, e)); });
    }
  }

  /* ---------- 7. the cord is pulled down from above ---------- */

  if (cord) {
    const puller = hire(small ? '' : 'Cord', 'two');
    const grip = { x: cord.box.left + 30, y: cord.box.top + 76 }, length = 112;
    const from = 5.2, to = from + 1.35;
    puller.route.to(1.4, from, { x: grip.x, y: grip.y - length }, 0.12).to(from, to, { x: grip.x, y: grip.y + 16 }, 0, calm).to(to, to + 0.7, { x: grip.x + 4, y: grip.y + 2 }, 0);
    puller.as(from - 0.1, 'hand').hold(from, to).as(to + 0.05, 'arrow');
    set(cord.el, 0, -length);
    act(from, to + 0.7, (_, t) => { set(cord.el, 0, t < to ? mix(-length, 16, calm(between(t, from, to))) : mix(16, 0, glide(between(t, to, to + 0.7)))); });
  }
  for (const n of notes) { n.el.style.opacity = '0'; act(6.6, 7.4, (u) => { n.el.style.opacity = String(calm(u)); }); }

  /* ---------- 8. they gather in a circle, one ring goes round, and they leave; the last one hands over ---------- */

  const seats = cursors.map((_, i) => {
    const turn = i / cursors.length, a = turn * Math.PI * 2 - Math.PI / 2;
    return { turn, a, x: W / 2 + Math.cos(a) * W * (small ? 0.42 : 0.455), y: H / 2 + Math.sin(a) * H * (small ? 0.41 : 0.4) };
  });
  // Those who finish last choose first, so that they have the shortest way.
  const seated = [...cursors].sort((a, b) => b.route.free - a.route.free).map((c) => {
    const e = c.route.end, away = (p: Point) => Math.hypot(p.x - e.x, p.y - e.y);
    const seat = seats.reduce((best, p) => (away(p) < away(best) ? p : best));
    seats.splice(seats.indexOf(seat), 1);
    return { c, seat };
  });
  for (const { c, seat } of seated) { const f = c.route.free + 0.1; c.route.to(f, f + mix(1.3, 2.1, Math.min(1, Math.hypot(seat.x - c.route.end.x, seat.y - c.route.end.y) / 900)), seat, 0.16); }
  const ready = Math.max(...cursors.map((c) => c.route.free), ...acts.map((a) => a.to)) - 0.75;
  const host = crewOfHands[0] ?? cursors[0]; // the one that greets the visitor
  for (const { c, seat } of seated) {
    const when = ready + seat.turn * 0.8;
    c.press(when);
    if (c !== host) c.leave(when + 0.45, when + 1.75, { x: seat.x + Math.cos(seat.a) * 150, y: seat.y + Math.sin(seat.a) * 130 });
  }
  const goal = buttons[0]?.box ?? new DOMRect(W / 2, H / 2, 0, 0);
  const handover = ready + 1.25, start = host.route.end, tag = host.el.querySelector('b');
  host.route.along(handover, handover + 1.7, (e) => {
    const to = visitor ?? { x: goal.left + goal.width * 0.72, y: goal.top + goal.height * 0.7 };
    return arc(start, to, 0.14)(e);
  }, glide);
  host.press(handover + 1.55);
  host.leaves = handover + 2.3; host.gone = handover + 3;
  if (tag) {
    act(handover - 0.1, handover + 0.25, (u) => { tag.style.opacity = String(1 - u); if (u === 1) tag.textContent = 'Your turn'; });
    act(handover + 0.25, handover + 0.7, (u) => { tag.style.opacity = String(u); });
  }

  const last = handover + 3;
  act(ready + 0.4, ready + 1.7, (u) => { el.style.setProperty('--cover', String(1 - calm(u))); });
  act(ready + 1.75, ready + 2.4, (u) => { el.style.setProperty('--copies', String(1 - calm(u))); });
  // From here on the page is complete and can be used.
  act(ready + 1.7, ready + 1.7, () => { el.classList.add('is-through'); free(); });

  /* ---------- the note at the bottom ---------- */

  const bar = el.querySelector<SVGPathElement>('[data-wave]')!, saying = el.querySelector<HTMLElement>('[data-saying]')!, note = el.querySelector<HTMLElement>('[data-note]')!;
  const wave = (u: number) => { let d = 'M0 9'; for (let x = 0; x <= 72 * u; x += 2) d += `L${x} ${(9 + Math.sin(x / 4.2 - u * 60) * 4 * Math.min(1, x / 12, (72 * u - x) / 12 + 0.02)).toFixed(1)}`; return d; };
  act(0, ready + 0.6, (u) => { bar.setAttribute('d', wave(u)); });
  const says: [number, string][] = [
    [0, `${cursors.length} cursors are coming in`], [1.3, 'Ruling the lines'], [2.4, 'Carrying the letters into place'], [4, 'Shading the portrait'], [5.1, 'Drawing the buttons'], [6.3, 'Hanging the cord'], [ready - 0.1, 'Ready. It is all yours'],
  ];
  says.forEach(([when, text]) => {
    act(when - 0.25, when, (u) => { if (when) saying.style.opacity = String(1 - u); });
    act(when, when + 0.35, (u) => { if (saying.textContent !== text) saying.textContent = text; saying.style.opacity = String(u); });
  });
  act(0.1, 0.8, (u) => { note.style.opacity = String(calm(u)); });
  const quiet = small ? 3.9 : ready + 0.9; // on a phone it makes room for the lower buttons; a tap still skips
  act(quiet, quiet + 0.7, (u) => { note.style.opacity = String(1 - calm(u)); if (u === 1) note.style.visibility = 'hidden'; });

  /* ---------- playing it ---------- */

  let clock = 0, before = 0;
  const frame = (now: number) => {
    // Slow frames and hidden tabs hold the film; they do not make it jump.
    if (before) clock += Math.min(50, Math.max(0, now - before));
    before = now;
    const t = clock / 1000 / PACE;
    for (const a of acts) {
      if (a.state === 2 || t < a.from) continue;
      const u = a.to > a.from ? between(t, a.from, a.to) : 1;
      a.play(u, Math.min(t, Math.max(a.to, a.from)));
      a.state = u >= 1 ? 2 : 1;
    }
    for (const c of cursors) if (t < c.gone + 0.1) c.draw(t);
    if (t < last) raf = requestAnimationFrame(frame);
    else end(false);
  };
  el.classList.add('is-on');
  raf = requestAnimationFrame(frame);
}
