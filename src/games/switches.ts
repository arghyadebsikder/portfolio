// "Eight switches": every switch is worth twice the one to its right, the way a computer writes numbers. Turn on the ones
// that add up to the number. The switches stay as they are, so the next number starts from the last. For problem solving.
import type { Maker } from './shell';

const WORTH = [128, 64, 32, 16, 8, 4, 2, 1];

const switches: Maker = (rig) => {
  const box = document.createElement('div');
  box.className = 'sw';
  box.innerHTML = `
    <div class="sw-top" aria-hidden="true"><span class="sw-wanted"><b>13</b></span><span class="sw-sum">You have <b>0</b></span></div>
    <span class="sw-time"><i></i></span>
    <div class="sw-row">${WORTH.map((n) => `<button type="button" aria-pressed="false" data-worth="${n}"><i></i><b>${n}</b></button>`).join('')}</div>`;
  rig.field.append(box);
  const keys = [...box.querySelectorAll<HTMLButtonElement>('[data-worth]')];
  const holder = box.querySelector<HTMLElement>('.sw-wanted')!, sumBox = box.querySelector<HTMLElement>('.sw-sum b')!, bar = box.querySelector<HTMLElement>('.sw-time i')!;
  let on = Array(8).fill(false) as boolean[], wanted = 13, left = 1, solved = 0, busy = false, demo = 0, live = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const sum = () => WORTH.reduce((s, n, i) => s + (on[i] ? n : 0), 0);
  const open = () => (live ? Math.min(8, 4 + [3, 8, 14, 21].filter((n) => solved >= n).length) : 8); // how many switches are in use
  const seconds = () => Math.max(4.5, 7 + (open() - 4) * 1.5 - solved * 0.09) + Math.max(0, 5 - solved * 2); // more time to find out how it works

  function show() {
    keys.forEach((k, i) => {
      k.setAttribute('aria-pressed', String(on[i]));
      k.disabled = i < 8 - open();
    });
    sumBox.textContent = String(sum());
  }
  function next() {
    const top = 2 ** open() - 1, before = wanted;
    // The newest switch is used at once when there is a new one.
    const fresh = [3, 8, 14, 21].includes(solved);
    // The first number needs only one switch.
    if (!solved && live) wanted = [2, 4, 8][Math.floor(Math.random() * 3)];
    else do wanted = 1 + Math.floor(Math.random() * top); while (wanted === before || wanted === sum() || (fresh && wanted <= top / 2));
    left = 1;
    const old = holder.querySelector('b')!, b = document.createElement('b');
    b.textContent = String(wanted);
    holder.append(b);
    if (calm.matches) { old.remove(); return; }
    // The old number rolls away upwards and the new one follows it.
    old.animate({ translate: ['0 0', '0 -70%'], opacity: [1, 0] }, { duration: 260, easing: 'ease-in', fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove());
    b.animate({ translate: ['0 70%', '0 0'], opacity: [0, 1] }, { duration: 380, easing: 'cubic-bezier(.2,.7,.1,1)' });
  }

  function flip(i: number) {
    if (busy || !live || i < 8 - open()) return;
    on[i] = !on[i];
    rig.sound('tick', 7 - i);
    show();
    if (sum() !== wanted) return;
    busy = true;
    const quick = left > 0.6;
    solved++;
    rig.sound('good', Math.min(10, 3 + (solved % 7)));
    rig.add(quick ? 2 : 1, holder.offsetLeft + holder.offsetWidth + 34, holder.offsetTop + holder.offsetHeight * 0.55, quick ? 'quick' : undefined);
    box.classList.add('is-right');
    setTimeout(() => { box.classList.remove('is-right'); busy = false; if (!live) return; show(); next(); }, 340);
  }

  box.addEventListener('pointerdown', (e) => {
    const k = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-worth]');
    if (k) { e.preventDefault(); flip(keys.indexOf(k)); }
  });
  box.addEventListener('click', (e) => { if (e.detail === 0) { const k = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-worth]'); if (k) flip(keys.indexOf(k)); } });

  show();
  return {
    begin() { keys.forEach((k) => k.classList.remove('is-answer')); live = true; busy = false; solved = 0; on = Array(8).fill(false); next(); show(); },
    key(e) {
      if (!/^[1-8]$/.test(e.key)) return false;
      if (!e.repeat) flip(+e.key - 1);
      return true;
    },
    frame(dt, playing) {
      if (playing && live && !busy) {
        left -= dt / seconds();
        if (left <= 0) {
          live = false;
          const parts = WORTH.filter((n) => wanted & n);
          keys.forEach((k) => k.classList.toggle('is-answer', parts.includes(+k.dataset.worth!)));
          rig.lose(`${wanted} is ${parts.length > 1 ? `${parts.slice(0, -1).join(' + ')} + ${parts[parts.length - 1]}` : `just ${parts[0]}`}.`);
        }
      }
      bar.style.transform = `scaleX(${Math.max(0, left).toFixed(3)})`;
      if (playing || live) return;
      // For show it counts: every step turns the switches the way adding one does.
      demo += dt;
      if (demo < 0.85) return;
      demo = 0; left = 1;
      keys.forEach((k) => k.classList.remove('is-answer'));
      const n = (sum() + 1) % 256;
      on = WORTH.map((v) => (n & v) > 0);
      show();
      holder.querySelector('b')!.textContent = String(n);
    },
  };
};
export default switches;
