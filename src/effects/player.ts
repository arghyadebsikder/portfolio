// The video player around YouTube's picture. YouTube's script is loaded on the first press of play.
// If it cannot be loaded, the visitor gets the ordinary YouTube player instead.
import { SmoothScroll } from './smooth-scroll';

interface Tube {
  playVideo(): void; pauseVideo(): void; seekTo(s: number, ahead: boolean): void;
  getCurrentTime(): number; getDuration(): number; getVideoLoadedFraction(): number; getPlayerState(): number;
  setVolume(v: number): void; mute(): void; unMute(): void; setPlaybackRate(r: number): void; destroy(): void;
  getIframe(): HTMLIFrameElement; getAvailableQualityLevels?(): string[]; setOption?(module: string, option: string, value: unknown): void;
}
interface TubeApi { Player: new (host: HTMLElement, options: unknown) => Tube }
type Turning = ScreenOrientation & { lock?(to: 'landscape'): Promise<void> }; // not on every phone
type TubeWindow = Window & { YT?: TubeApi; onYouTubeIframeAPIReady?: () => void };
const ENDED = 0, PLAYING = 1, BUFFERING = 3;

// YouTube no longer lets a page set the quality; it picks one that suits the size of its frame and the connection.
// So the frame is made as large as the quality that is wanted, and scaled to the size of the screen on the page.
// Measured in December 2026: a frame 1920 wide goes up to 1080p, 1280 to 720p, and 640 stays at 360p.
const LEVELS: Record<string, string> = { hd2160: '4K', hd1440: '1440p', hd1080: '1080p', hd720: '720p', large: '480p', medium: '360p', small: '240p', tiny: '144p' };
const FRAMES: Record<string, number> = { best: 1920, middle: 1280, light: 640 };

let api: Promise<TubeApi> | null = null;
function loadApi(): Promise<TubeApi> {
  const w = window as TubeWindow;
  if (w.YT?.Player) return Promise.resolve(w.YT);
  api ??= new Promise<TubeApi>((resolve, reject) => {
    w.onYouTubeIframeAPIReady = () => resolve(w.YT!);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => reject(new Error('YouTube could not be reached'));
    document.head.append(script);
    setTimeout(() => reject(new Error('YouTube took too long')), 9000);
  }).catch((e) => { api = null; throw e; });
  return api;
}

const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60;
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(t % 60).padStart(2, '0')}`;
};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const coarse = matchMedia('(pointer: coarse)');
const roomy = matchMedia('(min-width: 861px) and (min-height: 560px)');
let current: { box: HTMLElement; pause(): void } | null = null; // only one video plays at a time

const setupAll = (root: ParentNode) => root.querySelectorAll<HTMLElement>('[data-player]').forEach(setup);
setupAll(document);
// The résumé pop-up brings a player of its own, which stops when the pop-up closes.
addEventListener('viewer:open', (e) => setupAll((e as CustomEvent<HTMLElement>).detail));
addEventListener('viewer:closing', () => { if (current?.box.closest('dialog')) current.pause(); });

function setup(box: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(s: string) => box.querySelector<T>(s)!;
  const deck = $('.deck'), screen = $('.screen'), rest = $('[data-rest]'), shield = $('[data-shield]'), jump = $('[data-jump]');
  const seek = $('[data-seek]'), range = seek.querySelector('input')!, peek = seek.querySelector('output')!;
  const [rail, loaded, wave] = seek.querySelectorAll('path'), dot = seek.querySelector('circle')!;
  const volume = $<HTMLInputElement>('[data-volume]'), speed = $<HTMLButtonElement>('[data-speed]');
  const speeds = speed.dataset.speed!.split(',').map(Number);
  const quality = $<HTMLButtonElement>('[data-quality]'), menu = $('[data-qualities]');
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  let wanted = saving ? 'light' : 'best';
  let tube: Tube | null = null;
  let playing = false, ended = false, scrubbing = false, muted = false, dismissed = false, started = false;
  let aim = -1; // where a jump goes, until YouTube reports that it has arrived
  let at = 0, total = 0, fraction = 0, phase = 0, height = 0, raf = 0, last = 0, idle = 0, pace = 1;

  /* ---------- the wave ---------- */

  function draw() {
    const w = seek.clientWidth, y = seek.clientHeight / 2, x = Math.max(0, Math.min(1, total ? at / total : 0)) * w;
    rail.setAttribute('d', `M${x} ${y}H${w}`);
    loaded.setAttribute('d', `M${x} ${y}H${Math.max(x, fraction * w)}`);
    let d = `M0 ${y}`;
    for (let i = 0; i <= x; i += 2) {
      const calm = Math.min(1, i / 14, (x - i) / 14); // flat at both ends, so it meets the line and the dot
      d += `L${i} ${(y + Math.sin(i / 4.4 - phase) * height * Math.max(0, calm)).toFixed(2)}`;
    }
    wave.setAttribute('d', `${d}L${x} ${y}`);
    dot.setAttribute('cx', String(x));
    dot.setAttribute('cy', String(y));
  }

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
    last = now;
    if (tube && !scrubbing) {
      // YouTube reports the time in steps; between them the clock runs on by itself.
      const told = tube.getCurrentTime() || 0;
      if (aim >= 0 && Math.abs(told - aim) < 2) aim = -1;
      if (aim < 0) at = playing && Math.abs(told - at) < 0.7 ? at + dt * pace : told;
      total = tube.getDuration() || total;
      fraction = tube.getVideoLoadedFraction() || 0;
      if (total) at = Math.min(at, total);
    }
    const tall = playing && !scrubbing && !reduced.matches ? 4.6 : 0;
    height += (tall - height) * (1 - Math.exp(-7 * dt));
    phase += dt * 5 * (playing ? 1 : 0);
    show();
    if (playing || scrubbing || height > 0.05) raf = requestAnimationFrame(frame);
  }
  const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  function show() {
    draw();
    $('[data-now]').textContent = clock(at);
    $('[data-total]').textContent = total ? clock(total) : '';
    if (!scrubbing) range.value = String(total ? Math.round((at / total) * 1000) : 0);
    range.setAttribute('aria-valuetext', `${clock(at)} of ${clock(total)}`);
  }

  /* ---------- starting ---------- */

  async function start() {
    if (started) { tube?.playVideo(); return; }
    started = true;
    box.classList.add('is-waiting');
    deck.tabIndex = -1;
    try {
      const YT = await loadApi();
      const host = document.createElement('div');
      $('[data-host]').replaceWith(host);
      tube = make(YT, host, 0, {
        ready: () => {
          range.disabled = false;
          tube!.playVideo();
          // Some phones only start a video from a tap on the video itself.
          setTimeout(() => { if (!box.classList.contains('has-started')) box.classList.add('has-started', 'is-handover'); box.classList.remove('is-waiting'); }, 6000);
        },
      });
      deck.focus({ preventScroll: true });
    } catch { fail(); }
  }

  /** Puts a YouTube frame of the wanted size on the screen. Only the frame in use reports back to the controls. */
  function make(YT: TubeApi, host: HTMLElement, from: number, on: { ready(): void; state?(state: number): void }): Tube {
    const wide = FRAMES[wanted] / (wanted === 'best' ? 1 : Math.min(2, devicePixelRatio || 1)); // sharp screens ask for more by themselves
    const mine: Tube = new YT.Player(host, {
      width: wide, height: (wide * 9) / 16,
      host: 'https://www.youtube-nocookie.com',
      videoId: box.dataset.player,
      playerVars: { autoplay: 1, controls: 0, rel: 0, fs: 0, disablekb: 1, iv_load_policy: 3, playsinline: 1, start: Math.floor(from), origin: location.origin },
      events: {
        onReady: () => {
          const frame = mine.getIframe();
          frame.title = box.dataset.title ?? 'Video';
          frame.tabIndex = -1;
          frame.dataset.wide = String(wide);
          fit();
          mine.setVolume(+volume.value);
          if (muted) mine.mute();
          on.ready();
        },
        onStateChange: (e: { data: number }) => { if (mine === tube) change(e.data); else on.state?.(e.data); },
        onPlaybackQualityChange: (e: { data: string }) => { if (mine === tube) tell(e.data); },
        // YouTube shows its automatic captions by itself. They get names wrong, and the edge of the picture cuts them off.
        onApiChange: () => mine.setOption?.('captions', 'track', {}),
        onError: () => { if (mine === tube) fail(); },
      },
    });
    return mine;
  }

  /** Scales the frame to the screen. It is taller than the picture, so YouTube's own bars fall outside. */
  function fit() {
    screen.querySelectorAll<HTMLIFrameElement>('iframe[data-wide]').forEach((frame) => {
      const wide = +frame.dataset.wide!, scale = screen.clientWidth / wide, spare = Math.max(60, wide * 0.05);
      Object.assign(frame.style, { width: `${wide}px`, height: `${(wide * 9) / 16 + 2 * spare}px`, top: `${-spare * scale}px`, transform: `scale(${scale})` });
    });
  }
  new ResizeObserver(fit).observe(screen);

  /* ---------- quality ---------- */

  const choices = [...menu.querySelectorAll<HTMLButtonElement>('[data-choice]')];
  function tell(level: string) {
    if (LEVELS[level]) quality.textContent = LEVELS[level];
    quality.setAttribute('aria-label', `Quality ${quality.textContent}`);
    // The menu only offers what this video has.
    const top = tube?.getAvailableQualityLevels?.().find((l) => LEVELS[l]);
    if (!top) return;
    choices[0].querySelector('small')!.textContent = `up to ${LEVELS[top]}`;
    choices[1].hidden = !/^hd(1080|1440|2160)$/.test(top);
  }
  const showMenu = (on: boolean) => {
    menu.inert = !on;
    menu.classList.toggle('is-open', on);
    quality.setAttribute('aria-expanded', String(on));
    if (on) choices.find((c) => c.dataset.choice === wanted)?.focus({ preventScroll: true });
  };
  async function choose(to: string) {
    if (to === wanted) return;
    wanted = to;
    choices.forEach((c) => c.setAttribute('aria-checked', String(c.dataset.choice === to)));
    if (!tube) {
      quality.textContent = choices.find((c) => c.dataset.choice === to)!.dataset.short!;
      quality.setAttribute('aria-label', `Quality ${quality.textContent}`);
      return;
    }
    // A second frame starts behind the first at the same place. When it runs, the first one fades away.
    const YT = await loadApi(), old = tube, host = document.createElement('div');
    screen.querySelectorAll('iframe').forEach((f) => { f.style.zIndex = '0'; });
    screen.prepend(host);
    let swapped = false;
    const swap = () => {
      if (swapped) return;
      swapped = true;
      if (tube !== old || wanted !== to) { fresh.destroy(); return; } // chosen again in the meantime
      tube = fresh;
      fresh.setPlaybackRate(pace);
      const frame = old.getIframe();
      if (!playing) fresh.pauseVideo();
      const gone = () => { try { old.destroy(); } catch {} frame.remove(); };
      if (reduced.matches) gone();
      else frame.animate({ opacity: [1, 0] }, { duration: 420, easing: 'ease', fill: 'forwards' }).finished.then(gone, gone);
      try { old.mute(); } catch {}
    };
    const fresh = make(YT, host, at + (playing ? 1 : 0), {
      ready: () => { fresh.mute(); if (!playing) fresh.seekTo(at, true); fresh.playVideo(); },
      state: (s) => { if (s === PLAYING) { swap(); if (!muted) fresh.unMute(); } },
    });
  }
  quality.addEventListener('click', () => showMenu(!menu.classList.contains('is-open')));
  choices.forEach((c) => c.addEventListener('click', () => { showMenu(false); quality.focus({ preventScroll: true }); choose(c.dataset.choice!); }));
  menu.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    const open = choices.filter((c) => !c.hidden), i = open.indexOf(document.activeElement as HTMLButtonElement);
    if (step) open[(i + step + open.length) % open.length]?.focus();
    else if (e.key === 'Escape') { showMenu(false); quality.focus({ preventScroll: true }); }
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  box.addEventListener('focusout', (e) => { if (!menu.contains(e.relatedTarget as Node) && e.relatedTarget !== quality && menu.contains(e.target as Node)) showMenu(false); });
  addEventListener('pointerdown', (e) => { if (menu.classList.contains('is-open') && !menu.contains(e.target as Node) && e.target !== quality) showMenu(false); });

  function fail() {
    if (box.classList.contains('is-full')) toggleFull(); // YouTube's own player has its own button for that
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${box.dataset.player}?autoplay=1&rel=0`;
    frame.title = box.dataset.title ?? 'Video';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.style.cssText = 'top:0;height:100%';
    try { tube?.destroy(); } catch {}
    tube = null;
    playing = false;
    screen.querySelectorAll('iframe, [data-host]').forEach((n) => n.remove());
    screen.prepend(frame);
    rest.hidden = true;
    $('[data-bar]').hidden = true;
    $('[data-bar]').style.display = 'none';
    box.classList.remove('is-waiting', 'is-playing');
    box.classList.add('has-started', 'is-handover');
  }

  function change(state: number) {
    playing = state === PLAYING || (state === BUFFERING && playing);
    if (state === PLAYING) {
      box.classList.remove('is-handover');
      box.classList.add('has-started');
      ended = false;
      dismissed = false;
      if (current !== handle) current?.pause();
      current = handle;
    }
    if (state === ENDED) { ended = true; playing = false; at = total; if (box.classList.contains('is-mini')) dock(false); }
    box.classList.toggle('is-waiting', state === BUFFERING);
    box.classList.toggle('is-playing', playing);
    if (state === PLAYING || state === ENDED) rest.hidden = !ended;
    box.querySelector('[data-bar] [data-toggle]')!.setAttribute('aria-label', playing ? 'Pause' : 'Play');
    wake();
    run();
  }

  const toggle = () => {
    if (!tube) { start(); return; }
    if (playing) tube.pauseVideo();
    else { if (ended) { tube.seekTo(0, true); at = 0; } tube.playVideo(); }
  };
  const go = (to: number) => {
    if (!tube || !total) return;
    at = Math.max(0, Math.min(total, to));
    if (ended && at < total - 1) { ended = false; tube.playVideo(); }
    aim = at;
    setTimeout((to) => { if (aim === to) aim = -1; }, 3000, at);
    tube.seekTo(at, true);
    show();
  };
  const skip = (by: number) => {
    if (!tube) return;
    go(at + by);
    jump.textContent = `${by > 0 ? '+' : '−'}${Math.abs(by)} s`;
    jump.className = `${jump.className.replace(/ ?is-\w+/g, '')} ${by > 0 ? 'is-on' : 'is-back'}`;
    void jump.offsetWidth;
    jump.classList.add('is-shown');
  };
  const setMuted = (on: boolean) => {
    muted = on;
    if (on) tube?.mute(); else { tube?.unMute(); if (+volume.value === 0) { volume.value = '60'; tube?.setVolume(60); } }
    box.classList.toggle('is-muted', on);
    $('[data-mute]').setAttribute('aria-label', on ? 'Turn the sound on' : 'Mute');
  };
  const setVolume = (v: number) => {
    volume.value = String(Math.max(0, Math.min(100, v)));
    tube?.setVolume(+volume.value);
    if (muted !== (+volume.value === 0)) setMuted(+volume.value === 0);
  };
  const handle = { box, pause: () => tube?.pauseVideo() };

  /* ---------- full screen, and the small player in the corner ---------- */

  // Full screen turns and resizes the window. On the way back the page is laid out anew, and the player must be found
  // where it was left.
  let stood = 0, back = 0, away = false, seen = true;
  const stay = () => { if (!box.closest('dialog')) scrollTo({ top: scrollY + box.getBoundingClientRect().top - stood, behavior: 'instant' }); };
  const home = () => { away = false; box.style.minHeight = ''; back = performance.now() + 1000; stay(); if (!seen) follow(); };
  addEventListener('resize', () => { if (performance.now() < back) stay(); });

  function full(on: boolean) {
    if (on) { stood = box.getBoundingClientRect().top; box.style.minHeight = `${box.offsetHeight}px`; away = true; } // the page behind keeps its height
    box.classList.toggle('is-full', on);
    $('[data-full]').setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen');
    if (on) SmoothScroll.lock('player'); else SmoothScroll.unlock('player');
    if (!on && !document.fullscreenElement) home();
    wake();
    requestAnimationFrame(draw);
  }
  const toggleFull = () => {
    const on = !box.classList.contains('is-full');
    if (on) dock(false);
    full(on);
    // iPhones have no full screen for page elements; there the player fills the window instead.
    // A phone held upright turns the picture on its side, where there is a way to ask for it.
    if (on) deck.requestFullscreen?.().then(() => { if (coarse.matches) return (window.screen.orientation as Turning).lock?.('landscape'); }).catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) return;
    if (box.classList.contains('is-full')) full(false); else if (away) home();
  });
  function dock(on: boolean) {
    if (on === box.classList.contains('is-mini')) return;
    box.style.minHeight = on ? `${box.offsetHeight}px` : '';
    box.classList.toggle('is-mini', on);
    box.classList.toggle('was-mini', !on);
    requestAnimationFrame(draw);
  }
  const follow = () => { if (playing && !dismissed && roomy.matches && !box.classList.contains('is-full')) dock(true); };
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) dock(false); else follow();
  }, { threshold: 0.12 }).observe(box);

  function wake() {
    box.classList.remove('is-idle');
    clearTimeout(idle);
    if (playing) idle = window.setTimeout(() => { if (playing && !scrubbing) box.classList.add('is-idle'); }, 2600);
  }

  /* ---------- hands ---------- */

  $('[data-start]').addEventListener('click', (e) => {
    const m = e as MouseEvent;
    if (m.ctrlKey || m.metaKey || m.shiftKey) return;
    e.preventDefault();
    if (!box.classList.contains('is-full')) toggleFull(); // the play button on the cover; the one in the bar plays in place
    start();
  });
  rest.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => {
    if (!box.classList.contains('is-full')) return;
    const part = a.host === location.host && a.hash ? document.querySelector<HTMLElement>(a.hash) : null;
    if (part) { e.preventDefault(); e.stopPropagation(); setTimeout(() => { back = 0; SmoothScroll.to(part); }, document.fullscreenElement ? 450 : 0); }
    toggleFull();
  }));
  box.querySelectorAll('[data-toggle]').forEach((b) => b.addEventListener('click', toggle));
  $('[data-undock]').addEventListener('click', () => { dismissed = true; tube?.pauseVideo(); dock(false); });
  $('[data-mute]').addEventListener('click', () => setMuted(!muted));
  volume.addEventListener('input', () => setVolume(+volume.value));
  $('[data-full]').addEventListener('click', toggleFull);
  speed.addEventListener('click', () => {
    pace = speeds[(speeds.indexOf(pace) + 1) % speeds.length];
    tube?.setPlaybackRate(pace);
    speed.textContent = `${pace}×`;
    speed.setAttribute('aria-label', `Speed ${pace}×`);
  });

  // Mouse: press to pause, press twice for full screen. Touch: press for the controls, twice at a side to skip ten seconds.
  let lastTap = 0, tapTimer = 0;
  const press = (e: MouseEvent) => {
    const touch = (e as PointerEvent).pointerType === 'touch';
    const twice = performance.now() - lastTap < 300;
    lastTap = twice ? 0 : performance.now();
    clearTimeout(tapTimer);
    if (twice) {
      const r = screen.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      if (touch && (x < 0.4 || x > 0.6)) skip(x < 0.5 ? -10 : 10);
      else toggleFull();
      return;
    }
    const asleep = touch && box.classList.contains('is-full') && box.classList.contains('is-idle');
    wake();
    if (!asleep) tapTimer = window.setTimeout(toggle, 220);
  };
  shield.addEventListener('click', press);
  deck.addEventListener('pointermove', wake);

  range.addEventListener('input', () => {
    scrubbing = true;
    at = (+range.value / 1000) * total;
    show(); run();
  });
  range.addEventListener('change', () => { scrubbing = false; go((+range.value / 1000) * total); wake(); });
  seek.addEventListener('pointermove', (e) => {
    if (!total) return;
    const r = seek.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    peek.hidden = false;
    peek.style.left = `${x * 100}%`;
    peek.textContent = clock(x * total);
  });
  seek.addEventListener('pointerleave', () => { peek.hidden = true; });

  deck.addEventListener('keydown', (e) => {
    if (!started || e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = (e.target as HTMLElement).matches('button, a');
    const keys: Record<string, () => void> = {
      k: toggle, ' ': toggle, m: () => setMuted(!muted), f: toggleFull,
      ArrowLeft: () => skip(-5), ArrowRight: () => skip(5), j: () => skip(-10), l: () => skip(10),
      ArrowUp: () => setVolume(+volume.value + 5), ArrowDown: () => setVolume(+volume.value - 5),
    };
    // Escape leaves the full screen. Otherwise it is left alone, so that it closes the pop-up around the player.
    if (box.classList.contains('is-full')) keys.Escape = toggleFull;
    if (/^[0-9]$/.test(e.key)) { go((+e.key / 10) * total); return; }
    if ((e.key === ' ' && onButton) || (e.target === volume && e.key.startsWith('Arrow'))) return;
    const action = keys[e.key];
    if (!action) return;
    e.preventDefault();
    action();
    wake();
  });

  new ResizeObserver(draw).observe(seek);
  draw();
}
