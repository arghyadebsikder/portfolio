// "Open the locker": the keys light up one after the other, the visitor types the same code. Every time the door opens
// there is something from the workbench inside, and the code gets one number longer. For the attendance and locker system.
import { TOOLS } from '../lib/tools';
import type { Maker } from './shell';

const THINGS = Object.entries(TOOLS);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const locker: Maker = (rig) => {
  const box = document.createElement('div');
  box.className = 'lk';
  box.innerHTML = `
    <div class="lk-body" aria-hidden="true">
      <div class="lk-room"><svg viewBox="0 0 100 100"><path /></svg></div>
      <div class="lk-door"><svg viewBox="0 0 200 230" preserveAspectRatio="none"><path d="M14 14H186V216H14z"/><path d="M30 34h70M30 48h70M30 62h70"/><path class="lk-knob" d="M160 98a17 17 0 1 0 .1 0M160 104v22M149 115h22"/></svg></div>
    </div>
    <div class="lk-pad">
      <output class="lk-screen" aria-hidden="true"></output>
      <span class="lk-time"><i></i></span>
      <div class="lk-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div>
    </div>`;
  rig.field.append(box);
  const door = box.querySelector<HTMLElement>('.lk-body')!, thing = box.querySelector('.lk-room path')!;
  const screen = box.querySelector('.lk-screen')!, bar = box.querySelector<HTMLElement>('.lk-time i')!;
  const keys = [...box.querySelectorAll<HTMLButtonElement>('[data-n]')];

  let code: number[] = [], typed = 0, round = 0, listening = false, left = 1, turn = 0, show = 0;
  const more = () => { let n: number; do n = 1 + Math.floor(Math.random() * 9); while (n === code[code.length - 1]); code.push(n); };
  const dots = (word = '') => { screen.textContent = word || code.map((_, i) => (i < typed ? '●' : '○')).join(''); };

  function light(n: number, ms: number, wrong = false) {
    const k = keys[n - 1];
    k.classList.add(wrong ? 'is-wrong' : 'is-lit');
    setTimeout(() => k.classList.remove('is-lit', 'is-wrong'), ms);
  }

  /** Shows the code. `mine` tells whether this round is still the one on the screen. */
  async function teach() {
    const mine = ++turn;
    listening = false; typed = 0; left = 1;
    box.classList.remove('is-listening');
    dots('Watch');
    await wait(650);
    const on = Math.max(210, 470 - code.length * 24);
    for (const n of code) {
      if (mine !== turn) return;
      light(n, on);
      rig.sound('tick', n);
      await wait(on + 130);
    }
    if (mine !== turn) return;
    listening = true;
    box.classList.add('is-listening');
    dots();
  }

  async function enter(n: number) {
    if (!listening) return;
    if (n !== code[typed]) {
      const right = code[typed];
      listening = false; turn++;
      light(n, 500, true);
      dots(`It was ${right}`);
      setTimeout(() => light(right, 900), 260);
      rig.lose(`The next number was ${right}.`);
      return;
    }
    typed++; left = 1;
    light(n, 170);
    rig.sound('tick', n);
    dots();
    if (typed < code.length) return;
    listening = false;
    box.classList.remove('is-listening');
    const mine = ++turn;
    round++;
    thing.setAttribute('d', THINGS[(round - 1) % THINGS.length][1]);
    door.classList.add('is-open');
    dots('Open');
    rig.sound('good', Math.min(10, round));
    rig.add(1);
    await wait(1050);
    if (mine !== turn) return;
    door.classList.remove('is-open');
    await wait(330);
    if (mine !== turn) return;
    more();
    teach();
  }

  box.addEventListener('pointerdown', (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>('[data-n]');
    if (k) { e.preventDefault(); enter(+k.dataset.n!); }
  });
  // A key pressed with the keyboard or by a screen reader makes a click without a pointer.
  box.addEventListener('click', (e) => { if (e.detail === 0) { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-n]'); if (k) enter(+k.dataset.n!); } });

  dots('····');
  return {
    begin() { turn++; round = 0; code = []; door.classList.remove('is-open'); more(); more(); teach(); },
    key(e) {
      if (!/^[1-9]$/.test(e.key)) return false;
      if (!e.repeat) enter(+e.key);
      return true;
    },
    frame(dt, playing) {
      if (playing && listening) {
        left -= dt / 5;
        if (left <= 0) { listening = false; turn++; dots('Too slow'); light(code[typed], 900); rig.lose(`Too slow. The next number was ${code[typed]}.`); }
      }
      bar.style.transform = `scaleX(${Math.max(0, listening ? left : 1).toFixed(3)})`;
      if (!playing && (show -= dt) <= 0) { show = 0.75; light(1 + Math.floor(Math.random() * 9), 420); }
    },
  };
};
export default locker;
