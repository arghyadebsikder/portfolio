// Liquid cursor reveal: moving over the portrait spills ink. The photo shows inside it, then the ink dries back to lines.
const figure = document.querySelector<HTMLElement>('[data-portrait]');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COUNT = 48;
const FINGER = 0.56; // the size of the ink under a finger, compared with the ink under a mouse
const UNIT = 40; // the shader measures in steps of 40 pixels, so its numbers stay small enough for the chips in phones

if (figure) setup(figure);

function setup(figure: HTMLElement) {
  const stage = figure.querySelector<HTMLElement>('.stage')!;
  const canvas = stage.querySelector('canvas')!;
  const img = stage.querySelector('img')!;
  const peek = figure.querySelector<HTMLButtonElement>('.peek')!;

  peek.hidden = false;
  peek.addEventListener('click', () => {
    const on = figure.classList.toggle('is-photo');
    peek.setAttribute('aria-pressed', String(on));
    peek.textContent = on ? 'Show the drawing' : 'Show the photo';
  });
  if (reduced) return;

  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false });
  if (!gl) return fallback(figure, stage);
  const program = build(gl);
  if (!program) return fallback(figure, stage);

  const uniform = (n: string) => gl.getUniformLocation(program, n);
  const uPts = uniform('uPts'), uRes = uniform('uRes'), uTime = uniform('uTime'), uInk = uniform('uInk'), uUnit = uniform('uUnit'), uFine = uniform('uFine');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

  let ready = false;
  const texture = gl.createTexture();
  const upload = () => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    ready = true;
  };
  img.decode().then(upload, () => fallback(figure, stage));

  const hex = (name: string) => {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim().slice(1);
    return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16) / 255) as [number, number, number];
  };
  let ink = hex('--p1');
  addEventListener('themechange', () => { ink = hex('--p1'); });

  interface Drop { x: number; y: number; r: number; born: number; life: number }
  const drops: Drop[] = [];
  let running = false;
  let fine = matchMedia('(pointer: coarse)').matches ? FINGER : 1; // smaller ink gets a finer edge

  const size = () => {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.round(stage.clientWidth * ratio), h = Math.round(stage.clientHeight * ratio);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    return ratio;
  };

  const spot = () => Math.max(38, stage.clientWidth * 0.13); // the size of one drop
  function add(x: number, y: number, scale = 1, life = 1100) {
    const base = spot() * scale;
    const last = drops[drops.length - 1];
    if (last && Math.hypot(last.x - x, last.y - y) < base * 0.28) { last.born = performance.now(); last.r = Math.max(last.r, base); return; }
    drops.push({ x, y, r: base, born: performance.now(), life: life + Math.random() * 500 });
    if (drops.length > COUNT) drops.shift();
    if (!running) { running = true; requestAnimationFrame(frame); }
  }

  const points = new Float32Array(COUNT * 3);
  function frame(now: number) {
    const ratio = size();
    points.fill(0);
    let n = 0;
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      const age = Math.max(0, (now - d.born) / d.life);
      if (age >= 1) { drops.splice(i, 1); continue; }
      const grow = Math.min(1, age * 7 + 0.35);
      const dry = 1 - Math.max(0, (age - 0.35) / 0.65) ** 2;
      points.set([d.x / UNIT, d.y / UNIT, (d.r * grow * dry) / UNIT], n++ * 3);
    }
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    if (ready && n) {
      gl!.uniform3fv(uPts, points);
      gl!.uniform2f(uRes, canvas.width, canvas.height);
      gl!.uniform1f(uTime, (now / 1000) % 600);
      gl!.uniform1f(uUnit, ratio * UNIT);
      gl!.uniform1f(uFine, fine);
      gl!.uniform3f(uInk, ...ink);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    }
    if (drops.length) requestAnimationFrame(frame);
    else running = false;
  }

  // Screens report a finger or a fast mouse only now and then. The gaps are filled in, so the ink runs in one stream.
  let trail: { x: number; y: number; t: number } | null = null;
  const pour = (clientX: number, clientY: number, touch: boolean) => {
    const r = stage.getBoundingClientRect(), now = performance.now();
    const x = clientX - r.left, y = clientY - r.top;
    const scale = touch ? FINGER : 1, life = touch ? 1700 : 1100; // a finger covers the ink and lifts sooner
    fine = scale;
    const from = trail && now - trail.t < 160 ? trail : { x, y };
    const steps = Math.min(COUNT / 2, Math.ceil(Math.hypot(x - from.x, y - from.y) / (spot() * scale * 0.4)) || 1);
    for (let i = 1; i <= steps; i++) add(from.x + ((x - from.x) * i) / steps, from.y + ((y - from.y) * i) / steps, scale, life);
    trail = { x, y, t: now };
  };
  const mouse = (e: PointerEvent) => { if (e.pointerType !== 'touch') pour(e.clientX, e.clientY, false); };
  stage.addEventListener('pointermove', mouse);
  stage.addEventListener('pointerdown', mouse);
  // Touch events keep coming while the page scrolls under the finger; pointer events stop there.
  // A finger that sets off sideways is drawing, and the page holds still; one that sets off up or down scrolls as usual.
  let down = { x: 0, y: 0 }, way: '' | 'ink' | 'page' = '';
  stage.addEventListener('touchstart', (e) => {
    const f = e.touches[0];
    down = { x: f.clientX, y: f.clientY }; way = '';
    stage.removeAttribute('data-lenis-prevent-touch');
    pour(f.clientX, f.clientY, true);
  }, { passive: true });
  stage.addEventListener('touchmove', (e) => {
    const f = e.touches[0], dx = Math.abs(f.clientX - down.x), dy = Math.abs(f.clientY - down.y);
    if (!way && Math.max(dx, dy) > 4) {
      way = dx > dy ? 'ink' : 'page';
      stage.toggleAttribute('data-lenis-prevent-touch', way === 'ink');
    }
    if (way === 'ink' && e.cancelable) e.preventDefault();
    pour(f.clientX, f.clientY, true);
  }, { passive: false });

  // One sweep by itself, so visitors (above all on phones) know the portrait responds.
  let swept = false;
  const sweep = () => {
    if (swept) return;
    swept = true;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - t0) / 1100);
      add(stage.clientWidth * (0.16 + 0.68 * t), stage.clientHeight * (0.36 + 0.14 * Math.sin(t * 6.2)), fine);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const whenBuilt = () => {
    const io = new IntersectionObserver((entries) => {
      if (entries[0].intersectionRatio > 0.5) { io.disconnect(); setTimeout(sweep, 700); }
    }, { threshold: [0.6] });
    io.observe(stage);
  };
  if (document.documentElement.classList.contains('will-build')) addEventListener('built', whenBuilt, { once: true });
  else whenBuilt();
}

function fallback(figure: HTMLElement, stage: HTMLElement) {
  figure.classList.add('no-gl');
  const move = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    figure.style.setProperty('--x', `${e.clientX - r.left}px`);
    figure.style.setProperty('--y', `${e.clientY - r.top}px`);
    figure.style.setProperty('--r', `${r.width * 0.22}px`);
  };
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerdown', move);
  stage.addEventListener('pointerleave', () => figure.style.setProperty('--r', '0px'));
}

function build(gl: WebGLRenderingContext) {
  const vertex = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
  // Metaballs make the drops merge and split like ink; noise roughens the edge.
  // Phones calculate "mediump" with 16 bits, too few for this, so the full precision is asked for where there is any.
  const fragment = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec3 uPts[${COUNT}]; uniform vec2 uRes; uniform float uTime; uniform float uUnit; uniform float uFine;
uniform sampler2D uTex; uniform vec3 uInk;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 at = px / uUnit;
  vec2 q = at * 1.18 / uFine;
  vec2 p = at + (vec2(noise(q + uTime*0.7), noise(q + 9.0 - uTime*0.6)) - 0.5) * 0.43 * uFine;
  float f = 0.0;
  for (int i = 0; i < ${COUNT}; i++) {
    float r = uPts[i].z;
    if (r > 0.01) { vec2 d = (p - uPts[i].xy) / r; float k = min(dot(d, d), 60.0); f += 1.0 / (k * k + 0.01); }
  }
  float a = smoothstep(0.78, 0.92, f);
  if (a <= 0.0) discard;
  vec4 photo = texture2D(uTex, px / uRes) * smoothstep(0.96, 1.16, f);
  vec3 col = photo.rgb + uInk * (1.0 - photo.a);
  gl_FragColor = vec4(col * a, a);
}`;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  return program;
}
export {};
