// What all the small games share: the score, the best score on this device, the slip with the rules, sound, pausing,
// and one clock. A game only runs while it can be seen, and only makes a sound when the visitor asked for it.
import { SmoothScroll } from '../effects/smooth-scroll';

export interface Colours { bg: string; grid: string; sheet: string; ink: string; p1: string; p2: string; graphite: string; onP1: string }
export interface Game {
  /** A new round starts. */
  begin(): void;
  /** One frame. `playing` is false while the slip with the rules is up; the game then plays by itself for show. */
  frame?(dt: number, playing: boolean): void;
  resize?(width: number, height: number): void;
  press?(x: number, y: number): void;
  /** Returns true for a key that the game uses. */
  key?(e: KeyboardEvent): boolean;
}
export interface Rig {
  readonly field: HTMLElement;
  readonly colours: Colours;
  readonly score: number;
  /** Adds to the score. With a place, the number floats up from there. */
  add(points: number, x?: number, y?: number, word?: string): void;
  /** Ends the round, with one short sentence about what happened. */
  lose(why: string): void;
  sound(kind: 'tick' | 'good' | 'bad', step?: number): void;
}
export type Maker = (rig: Rig) => Game;

const LOAD: Record<string, () => Promise<{ default: Maker }>> = {
  plotter: () => import('./plotter'),
  locker: () => import('./locker'),
  forest: () => import('./forest'),
  switches: () => import('./switches'),
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const keep = {
  get: (key: string) => { try { return localStorage.getItem(key); } catch { return null; } },
  set: (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* private window */ } },
};

/* ---------- sound: three short notes, made here, off until asked for ---------- */

let audio: AudioContext | null = null;
let loud = keep.get('game-sound') === 'on';
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function note(from: number, to: number, seconds: number, strength: number, type: OscillatorType) {
  if (!loud) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + seconds);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(strength, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0008, t + seconds);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + seconds);
}
function sound(kind: 'tick' | 'good' | 'bad', step = 0) {
  const pitch = 330 * 2 ** (SCALE[Math.min(step, SCALE.length - 1)] / 12);
  if (kind === 'tick') note(pitch, pitch, 0.09, 0.07, 'triangle');
  if (kind === 'good') { note(pitch, pitch, 0.22, 0.12, 'triangle'); note(pitch * 1.5, pitch * 1.5, 0.3, 0.05, 'sine'); }
  if (kind === 'bad') note(196, 82, 0.42, 0.14, 'triangle');
}

/* ---------- one game ---------- */

type State = 'idle' | 'playing' | 'paused' | 'ending' | 'over';

export async function mount(root: HTMLElement) {
  if (root.dataset.mounted) return;
  root.dataset.mounted = '1';
  const id = root.dataset.game!;
  const maker = (await LOAD[id]()).default;
  if (!root.isConnected) return;

  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const field = $('[data-field]'), slip = $('[data-slip]'), play = $<HTMLButtonElement>('[data-play]');
  const title = $('[data-slip-title]'), text = $('[data-slip-text]'), keys = $('[data-slip-keys]');
  const shownScore = $('[data-score]'), shownBest = $('[data-best]'), sounds = $<HTMLButtonElement>('[data-sound]');
  const ticks = [...root.querySelectorAll<HTMLElement>('[data-tick]')];
  const goals = ticks.map((t) => +t.dataset.tick!);

  let state: State = 'idle', score = 0, best = +(keep.get(`best-${id}`) ?? 0) || 0;
  let visible = false, raf = 0, last = 0, restAt = 0;

  const colours = {} as Colours;
  const paint = () => {
    const css = getComputedStyle(root), v = (n: string) => css.getPropertyValue(n).trim();
    Object.assign(colours, { bg: v('--bg'), grid: v('--grid'), sheet: v('--sheet'), ink: v('--ink'), p1: v('--p1'), p2: v('--p2'), graphite: v('--graphite'), onP1: v('--on-p1') });
  };
  paint();

  const showBest = () => {
    shownBest.textContent = String(best);
    ticks.forEach((t, i) => t.classList.toggle('is-got', best >= goals[i]));
  };

  const rig: Rig = {
    field, colours, sound,
    get score() { return score; },
    add(points, x, y, word) {
      if (state !== 'playing') return;
      score = Math.max(0, score + points);
      shownScore.textContent = String(score);
      if (points > 0 && !reduced.matches) shownScore.animate({ scale: ['1.28', '1'] }, { duration: 320, easing: 'cubic-bezier(.2,.7,.1,1)' });
      if (x === undefined || y === undefined) return;
      const mark = document.createElement('span');
      mark.className = 'float';
      mark.textContent = `${points > 0 ? '+' : points < 0 ? '−' : ''}${points ? Math.abs(points) : ''}${word ? ` ${word}` : ''}`.trim();
      mark.style.left = `${Math.max(40, Math.min(field.clientWidth - 40, x))}px`;
      mark.style.top = `${Math.max(30, y)}px`;
      field.append(mark);
      mark.animate(reduced.matches ? { opacity: [1, 1, 0] } : { opacity: [0, 1, 1, 0], translate: ['-50% 0', '-50% -26px', '-50% -34px', '-50% -48px'] }, { duration: 900, easing: 'ease-out' }).finished.then(() => mark.remove(), () => mark.remove());
    },
    lose(why) {
      if (state !== 'playing') return;
      state = 'ending';
      sound('bad');
      if (matchMedia('(pointer: coarse)').matches) navigator.vibrate?.(35);
      const record = score > best;
      if (record) { best = score; keep.set(`best-${id}`, String(best)); }
      setTimeout(() => {
        if (state !== 'ending') return;
        const next = goals.find((g) => g > best);
        title.textContent = record && score > 0 ? `New best: ${score}` : `You got ${score}`;
        text.textContent = [why, record ? (next ? `The next tick is at ${next}.` : 'All three ticks are yours.') : best ? `Your best is ${best}.` : ''].join(' ').trim();
        keys.hidden = true;
        play.textContent = 'Play again';
        showBest();
        rest('over');
      }, 760);
    },
  };

  const game = maker(rig);
  const rest = (next: State) => {
    state = next;
    restAt = performance.now();
    root.classList.remove('is-playing');
    slip.inert = false;
    root.removeAttribute('data-lenis-prevent-touch');
    if (next === 'over' && field.contains(document.activeElement)) play.focus({ preventScroll: true });
  };

  function begin() {
    if (state === 'playing' || state === 'ending') return;
    const go = state === 'paused';
    if (!go) { score = 0; shownScore.textContent = '0'; game.begin(); }
    state = 'playing';
    root.classList.add('is-playing');
    slip.inert = true;
    root.setAttribute('data-lenis-prevent-touch', ''); // the page holds still under the finger while a round runs
    field.focus({ preventScroll: true });
    // The whole game should be in view before it starts to count.
    const r = root.getBoundingClientRect();
    if (!root.closest('dialog') && (r.top < 0 || r.bottom > innerHeight)) SmoothScroll.to(scrollY + r.top - Math.max(8, (innerHeight - r.height) / 2));
    run();
  }
  function pause() {
    if (state !== 'playing') return;
    title.textContent = 'Paused';
    text.textContent = `You have ${score} so far.`;
    keys.hidden = true;
    play.textContent = 'Go on';
    rest('paused');
  }

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    game.frame?.(dt, state === 'playing' || state === 'ending');
    if (visible && !document.hidden && (state === 'playing' || state === 'ending' || (!reduced.matches && state !== 'paused'))) raf = requestAnimationFrame(frame);
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  play.addEventListener('click', begin);
  const where = (e: PointerEvent) => { const r = field.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] as const; };
  field.addEventListener('pointerdown', (e) => {
    if (state !== 'playing' || e.button !== 0 || !game.press) return;
    e.preventDefault();
    game.press(...where(e));
  });
  // After a round a press anywhere starts the next one, once the visitor has had time to let go.
  root.addEventListener('pointerup', (e) => {
    if (state === 'over' && performance.now() - restAt > 500 && (e.target as HTMLElement).closest('[data-field]')) begin();
  });
  root.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (state === 'playing') {
      if (e.key === 'Escape') { e.preventDefault(); pause(); play.focus({ preventScroll: true }); return; }
      if (game.key?.(e)) e.preventDefault();
      else if (e.key.startsWith('Arrow') || (e.key === ' ' && e.target === field)) e.preventDefault(); // the page stays where it is
    } else if (state === 'over' && e.target === field && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); begin(); }
  });
  const showSound = () => { sounds.setAttribute('aria-pressed', String(loud)); };
  sounds.addEventListener('click', () => {
    loud = !loud;
    keep.set('game-sound', loud ? 'on' : 'off');
    dispatchEvent(new Event('game-sound'));
    sound('good', 4);
    if (state === 'playing') field.focus({ preventScroll: true });
  });
  addEventListener('game-sound', showSound);

  const repaint = () => { paint(); run(); };
  addEventListener('themechange', repaint);
  const sizes = new ResizeObserver(() => { game.resize?.(field.clientWidth, field.clientHeight); run(); });
  sizes.observe(field);
  const seen = new IntersectionObserver(([e]) => { visible = e.intersectionRatio > 0.2; if (visible) run(); else pause(); }, { threshold: [0, 0.2, 0.5] });
  seen.observe(root);
  const hide = () => { if (document.hidden) pause(); else run(); };
  document.addEventListener('visibilitychange', hide);

  showBest();
  showSound();
  paint();
  game.resize?.(field.clientWidth, field.clientHeight);
  root.classList.add('is-ready');
  run();
}

/** A canvas that fills the field, as sharp as the screen, measured in CSS pixels. */
export function canvasFor(field: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  field.append(canvas);
  const g = canvas.getContext('2d')!;
  return {
    g,
    fit(w: number, h: number) {
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(w * ratio)); canvas.height = Math.max(1, Math.round(h * ratio));
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      g.lineCap = g.lineJoin = 'round';
    },
  };
}
export const ease = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * Math.max(0, Math.min(1, t));
