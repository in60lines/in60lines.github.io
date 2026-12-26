// in60lines
// Three birds, one wire. You know the
// third one.
const friends = {}, thatOne = {};

friends.speed = 1;
thatOne.speed = 9;

// Body lengths per second. Everything the
// wire does follows from these two numbers.
const WHO = ''; // a name, if you like

import * as THREE from 'three';

const { sin, cos, sqrt, hypot, exp, abs, min,
  max, round, floor, atan2, PI } = Math;
const TAU = PI * 2;
const clamp = (x, a = 0, b = 1) =>
  min(b, max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp(x);
  return x * x * (3 - 2 * x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));

// When things happen, in frames
export const FRAMES = 198; // 6.6 s
const HIT = 8, SAY = 40, CODE = 88;
const HI = 64, BYE = 114, LEAVE = 132;

// ---- the wire: 90 springs in a row -------
// 9 long, pulled tight, both ends fixed.
const N = 90, GAP = .1, MID = N / 2;
const PULL = 60, STIFF = 700; // force
const LOOSE = GAP / (1 + PULL / STIFF);
const G = 9.8, NODE = .025; // mass
const SUB = 64, DT = 1 / 30 / SUB;
const LEG = .55; // feet to middle
const wx = new Float64Array(N + 1);
const wy = new Float64Array(N + 1);
const ux = new Float64Array(N + 1);
const uy = new Float64Array(N + 1);
const fx = new Float64Array(N + 1);
const fy = new Float64Array(N + 1);
for (let i = 0; i <= N; i++)
  wx[i] = (i - MID) * GAP;

// a bird: a weight on the wire. stand: only
// the wire can push it. grip: its feet hold
// on, whatever happens. air: on its own
const bird = (x, mass, jump) => ({ x, y: 0,
  vx: 0, vy: 0, a: 0, va: 0, mass, jump,
  home: x, j: round(x / GAP) + MID,
  is: 'stand', off: 0 });
const pals = [bird(-1.36, .3, 5.0),
  bird(1.36, .3, 5.2)];
const him = bird(0, 1.4, 0);
him.is = 'away';
const IN = [.5, -.866]; // where he comes from
const OUT = [.10, .995]; // where he goes

function push(b) { // one bird, one moment
  const j = b.j;
  let X = 0, Y = -G * b.mass;
  if (b.is === 'grip') {
    const dx = b.x - wx[j], dy = b.y - wy[j];
    const l = hypot(dx, dy);
    const r = ((b.vx - ux[j]) * dx +
      (b.vy - uy[j]) * dy) / l;
    const f = (3000 * (LEG - l) - 12 * r) / l;
    X += f * dx; Y += f * dy;
    fx[j] -= f * dx; fy[j] -= f * dy;
    X -= b.drag * (b.vx - ux[j]) * b.mass;
    Y -= b.drag * (b.vy - uy[j]) * b.mass;
    b.a = atan2(-dx, dy);
  } else {
    const deep = wy[j] - b.y;
    const s = (wy[j + 2] - wy[j - 2]) /
      (wx[j + 2] - wx[j - 2]);
    if (deep > 0) {
      const f = max(0, 900 * deep +
        10 * (uy[j] - b.vy));
      Y += f; fy[j] -= f;
      if (b.is === 'air' && !b.up) {
        // the wire is back: jump!
        b.up = true; b.vy = b.jump;
        b.jump *= .7; // calmer each time
        b.va = -3 * Math.sign(b.home);
      } else if (b.down) { b.is = 'stand';
        b.down = b.up = false; }
      b.off = 0;
    } else b.off += DT;
    if (b.is === 'stand') {
      if (b.off > .05) b.is = 'air';
      X += b.mass * (200 * (b.home - b.x) -
        20 * b.vx);
      b.va += (160 * (atan2(s, 1) * .8 - b.a)
        - 14 * b.va) * DT;
    } else {
      if (b.up && b.vy < 0) b.down = true;
      if (b.down) { // fly down, at your speed
        Y += b.mass * (G + 9 *
          (-friends.speed - b.vy));
        X += b.mass * (30 * (b.home - b.x) -
          9 * b.vx);
        b.va += (40 * (0 - b.a) -
          8 * b.va) * DT; }
    }
    b.a += b.va * DT;
  }
  b.vx += X / b.mass * DT;
  b.vy += Y / b.mass * DT;
  b.x += b.vx * DT; b.y += b.vy * DT;
}
function pull(calm) { // the whole wire
  fx.fill(0); fy.fill(0);
  for (let i = 0; i < N; i++) {
    const dx = wx[i + 1] - wx[i];
    const dy = wy[i + 1] - wy[i];
    const l = hypot(dx, dy);
    const f = STIFF * (l / LOOSE - 1) / l;
    const X = f * dx + .5 *
      (ux[i + 1] - ux[i]);
    const Y = f * dy + .5 *
      (uy[i + 1] - uy[i]);
    fx[i] += X; fy[i] += Y;
    fx[i + 1] -= X; fy[i + 1] -= Y;
  }
  for (const b of pals) push(b);
  if (him.is === 'grip') push(him);
  for (let i = 1; i < N; i++) {
    ux[i] += (fx[i] / NODE - calm * ux[i])
      * DT;
    uy[i] += (fy[i] / NODE - G * .3 -
      calm * uy[i]) * DT;
    wx[i] += ux[i] * DT;
    wy[i] += uy[i] * DT;
  }
}

// ---- film it once, 8 pictures a frame ----
const film = [];
const keep = () => film.push({
  x: Float32Array.from(wx),
  y: Float32Array.from(wy),
  b: [...pals, him].map((b) => {
    const g = b.is === 'grip';
    const k = b.is === 'away' ? LEG : 0;
    return [
      g ? wx[b.j] : b.x + sin(b.a) * k,
      g ? wy[b.j] : b.y - cos(b.a) * k,
      b.a, b.is === 'air' ? 1 : 0, b.vy]; }),
});
for (let i = 0; i < 3 / DT; i++) pull(6);
for (let f = 0; f < FRAMES + 1; f++) {
  const v = thatOne.speed;
  if (f === HIT) { him.is = 'grip';
    him.drag = .7;
    him.vx = IN[0] * v; him.vy = IN[1] * v; }
  if (f === LEAVE) { him.is = 'away';
    him.vx = OUT[0] * v; him.vy = OUT[1] * v;
    // he pushes off: the wire gets it back
    for (let i = -5; i <= 5; i++)
      uy[MID + i] -= v * 2.2 *
        (1 - abs(i) / 6);
    // hold on, everyone
    for (const b of pals) { b.is = 'grip';
      b.j = clamp(round(b.x / GAP) + MID,
        2, N - 2);
      b.drag = 2.2; const s = Math.sign(b.x);
      b.x = wx[b.j] + .06 * s;
      b.y = wy[b.j] + LEG; b.vx = 1.1 * s;
      b.vy = 0; } }
  for (let s = 0; s < SUB; s++) {
    if (s % 8 === 0) {
      if (f < HIT) { // on his way
        const t = (HIT - f) / 30 - s * DT;
        him.x = wx[MID] - IN[0] *
          (LEG + v * t);
        him.y = wy[MID] - IN[1] *
          (LEG + v * t);
        him.a = atan2(IN[0], -IN[1]); }
      keep(); }
    pull(1.05);
    if (f >= LEAVE) { him.x += him.vx * DT;
      him.y += him.vy * DT; }
  }
}
const lie = (a, b, k) => { // angles
  let d = (b - a) % TAU;
  if (d > PI) d -= TAU;
  if (d < -PI) d += TAU;
  return a + d * k; };
function at(f) { // any moment
  const t = clamp(f * 8, 0, film.length - 2);
  const i = floor(t), k = t - i;
  const p = film[i], q = film[i + 1];
  return { x: p.x.map((v, n) =>
      mix(v, q.x[n], k)),
    y: p.y.map((v, n) => mix(v, q.y[n], k)),
    b: p.b.map((v, n) => v.map((w, m) =>
      (m === 2 ? lie : mix)(w, q.b[n][m],
        k))) };
}

// ---- the stage ---------------------------
const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true,
    preserveDrawingBuffer: true });
gl.setSize(W, H);
gl.toneMapping = THREE.NeutralToneMapping;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const V3 = (x = 0, y = 0, z = 0) =>
  new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);
const WIDE = 4.8; // body lengths across
const FAR = 16;
const eye = new THREE.PerspectiveCamera(
  2 * atan2(WIDE * H / W / 2, FAR) * 180 / PI,
  W / H, 1, 60);
const SUN = V3(.62, .52, .58).normalize();
const sun = new THREE.DirectionalLight(
  '#ffe2b8', 2.9);
sun.position.copy(SUN);
scene.add(sun, new THREE.HemisphereLight(
  '#cfe6ff', '#ffc9a0', 1.75));

// ---- the morning, painted once -----------
const QUAD = new THREE.PlaneGeometry(2, 2);
const flat = new THREE.Camera();
const full = (shader, uniforms = {},
  more = {}) => {
  const s = new THREE.Scene();
  const m = new THREE.ShaderMaterial({
    uniforms, depthTest: false,
    depthWrite: false, vertexShader: `
    varying vec2 uv2;
    void main() { uv2 = uv;
      gl_Position = vec4(position.xy, 0.,
        1.); }`,
    fragmentShader: 'varying vec2 uv2;' +
      shader, ...more });
  const o = new THREE.Mesh(QUAD, m);
  o.frustumCulled = false;
  s.add(o); s.u = uniforms;
  return s; };
const target = (w, h, samples = 0) =>
  new THREE.WebGLRenderTarget(w, h, {
    type: THREE.HalfFloatType, samples });
const NOISE = `
  float h(vec2 p) { p = fract(p * vec2(
    .1031, .1130)); p += dot(p, p.yx + 33.3);
    return fract((p.x + p.y) * p.x); }
  float n(vec2 p) { vec2 i = floor(p),
    f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h(i), h(i + vec2(1, 0)),
      f.x), mix(h(i + vec2(0, 1)),
      h(i + vec2(1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5;
    for (int i = 0; i < 6; i++) {
      s += a * n(p); p = mat2(1.6, 1.2, -1.2,
        1.6) * p + 7.3; a *= .5; }
    return s; }
  vec3 rgb(int c) { return pow(vec3(c >> 16,
    (c >> 8) & 255, c & 255) / 255.,
    vec3(2.2)); }`;
const sky = target(round(W * 1.1), H);
gl.setRenderTarget(sky);
gl.render(full(NOISE + `
  // puffs: circles on a line, lit from the
  // right, soft where they face away
  vec4 bank(vec2 p, float base, float size,
    float seed) {
    float top = -9., light = 0.;
    vec2 q = p + (vec2(fbm(p * 5. + seed),
      fbm(p * 5. + seed + 40.)) - .5) * .16 *
      size * 3.;
    for (int k = -1; k < 34; k++) {
      float i = float(k);
      float a = h(vec2(i, seed));
      float b = h(vec2(i + 50., seed));
      float r = size * (.5 + .75 * a);
      vec2 c = vec2((i + b) * size * .62 -
        .15, base + size * .5 * sin(i * .9 +
        seed) + size * .45 * b);
      float d = r - length(q - c);
      if (d > 0.) { float up = dot(normalize(
        q - c + 1e-4), vec2(.55, .83));
        float w = smoothstep(0., .035, d);
        light = mix(light, up * length(q - c)
          / r, w); }
      top = max(top, d); }
    float a = smoothstep(0., .012 + size *
      .10, max(top, base - q.y));
    return vec4(light, a, 0., 0.); }
  void main() {
    vec2 p = vec2(uv2.x * 1.1, uv2.y *
      ${(H / W).toFixed(4)});
    float y = uv2.y;
    vec3 c = mix(rgb(0xffd9b0), rgb(0xffeccf),
      smoothstep(.0, .16, y));
    c = mix(c, rgb(0xcfe9f7),
      smoothstep(.12, .42, y));
    c = mix(c, rgb(0x8fcdf4),
      smoothstep(.36, .78, y));
    c = mix(c, rgb(0x5fb2ec),
      smoothstep(.72, 1.1, y));
    float glow = exp(-length((p - vec2(1.05,
      .42)) * vec2(.8, 1.2)) * 2.2);
    c += vec3(1., .62, .28) * glow * .42;
    // thin high clouds
    float hi = fbm(p * vec2(1.6, 6.) + 3.);
    c = mix(c, vec3(1.), .38 *
      smoothstep(.50, .80, hi) *
      smoothstep(.45, .7, y));
    // three rows of clouds, near is lower
    for (int k = 0; k < 3; k++) {
      float i = float(k);
      vec4 b = bank(p, .50 - i * .17, .13 +
        i * .06, 3. + i * 17.);
      vec3 lit = mix(rgb(0xfffaf0),
        rgb(0xfff3e2), i * .5);
      vec3 dim = mix(rgb(0xc6dcf0),
        rgb(0xe9c6c0), i * .42);
      vec3 col = mix(dim, lit, smoothstep(
        -.55, .75, b.x + (fbm(p * 9. + i) -
        .5) * .5));
      c = mix(c, col, b.y * (.72 + .14 * i));
    }
    gl_FragColor = vec4(c, 1.);
  }`), flat);
gl.setRenderTarget(null);
{ const m = new THREE.MeshBasicMaterial({
    map: sky.texture, depthWrite: false });
  const h = WIDE * H / W * 1.9;
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(h * W / H * 1.1,
      h), m);
  o.position.z = -12; o.renderOrder = -9;
  scene.add(o); scene.sky = o; }

// ---- the wire you see --------------------
const ROUND = 10, THICK = .036;
const rope = new THREE.BufferGeometry();
{ const n = (N + 1) * (ROUND + 1), q = [];
  for (const k of ['position', 'normal'])
    rope.setAttribute(k, new THREE
      .BufferAttribute(
        new Float32Array(n * 3), 3));
  for (let i = 0; i < N; i++)
    for (let j = 0; j < ROUND; j++) {
      const k = i * (ROUND + 1) + j;
      q.push(k, k + 1, k + ROUND + 1, k + 1,
        k + ROUND + 2, k + ROUND + 1); }
  rope.setIndex(q);
  const o = new THREE.Mesh(rope,
    new THREE.MeshStandardMaterial({
      color: '#28304e', roughness: .45,
      side: THREE.DoubleSide }));
  o.frustumCulled = false; scene.add(o); }
function hang(s) {
  const p = rope.attributes.position;
  const m = rope.attributes.normal;
  for (let i = 0, k = 0; i <= N; i++) {
    const a = max(0, i - 1), b = min(N, i+1);
    const tx = s.x[b] - s.x[a];
    const ty = s.y[b] - s.y[a];
    const l = hypot(tx, ty);
    for (let j = 0; j <= ROUND; j++, k++) {
      const u = j / ROUND * TAU;
      const c = cos(u), z = sin(u);
      const x = -ty / l * c, y = tx / l * c;
      m.setXYZ(k, x, y, z);
      p.setXYZ(k, s.x[i] + x * THICK,
        s.y[i] + y * THICK, z * THICK); } }
  p.needsUpdate = m.needsUpdate = true;
}

// ---- a bird ------------------------------
// Feet at 0, looking at you, about 1 tall.
const paint = (color, more = {}) =>
  new THREE.MeshStandardMaterial({ color,
    roughness: .62, ...more });
// one feather: a flat, bent drop
const quill = (() => {
  const g = new THREE.SphereGeometry(1, 20,
    24);
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), u = (1 - y) / 2;
    // u: 0 at the root, 1 at the tip
    const w = sin(PI * u ** .72) ** .6 *
      (.62 + .38 * u);
    const x = p.getX(i) /
      max(.05, sqrt(1 - y * y)) * w;
    p.setXYZ(i, x * .17, -u,
      p.getZ(i) * .05 - .10 * u * u);
    const s = abs(x) < .1 ? .82 :
      1.05 - .32 * ease((u - .55) / .4);
    c.set([s, s, s], i * 3); }
  g.setAttribute('color',
    new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g; })();
const BALL = new THREE.SphereGeometry(1, 40,
  28);
const FLUFF = 26; // layers of down

function fluff(look) {
  const g = new THREE
    .InstancedBufferGeometry();
  const s = new THREE.SphereGeometry(1, 72,
    52);
  g.index = s.index;
  g.attributes.position =
    s.attributes.position;
  g.instanceCount = FLUFF;
  g.setAttribute('shell', new THREE
    .InstancedBufferAttribute(Float32Array
      .from({ length: FLUFF },
        (_, i) => i / FLUFF), 1));
  const uniforms = { sun: { value: SUN },
    wind: { value: V3() },
    puff: { value: 1 },
    back: { value: C(look.back) },
    tip: { value: C(look.tip) },
    front: { value: C(look.front) },
    blush: { value: C(look.blush) } };
  const o = new THREE.Mesh(g,
    new THREE.ShaderMaterial({ uniforms,
    vertexShader: `
    attribute float shell;
    uniform vec3 wind; uniform float puff;
    varying vec3 b, n; varying float layer;
    varying vec3 at;
    void main() {
      b = normalize(position); layer = shell;
      // a pear: wide below, round on top
      vec3 e = b * vec3(.405, .43, .385);
      e.xz *= 1. + .10 * smoothstep(.5, -.7,
        b.y);
      vec3 m = normalize(b / vec3(.405, .43,
        .385));
      float len = .085 * puff;
      // short around the eyes and the beak
      len *= 1. - .62 * smoothstep(.50, .92,
        b.z) * smoothstep(-.45, .0, b.y);
      vec3 comb = vec3(0., -.75, -.25) + wind;
      comb -= m * dot(comb, m) * .8;
      vec3 q = e + len * (m * shell + comb *
        shell * shell);
      vec4 g = modelMatrix * vec4(q, 1.);
      at = g.xyz;
      n = normalize(mat3(modelMatrix) * m);
      gl_Position = projectionMatrix *
        viewMatrix * g; }`,
    fragmentShader: `
    uniform vec3 sun, back, tip, front, blush;
    varying vec3 b, n, at;
    varying float layer;
    vec3 h3(vec3 q) { q = fract(q * vec3(
      .1031, .1030, .0973)); q += dot(q,
      q.yxz + 33.33); return fract((q.xxy +
      q.yxx) * q.zyx); }
    void main() {
      vec3 q = normalize(b) * mat3(.36, .48,
        -.80, -.80, .60, 0., .48, .64, .60);
      q += .012 * sin(q.yzx * 41. + 2.);
      q *= 46.;
      vec3 r = h3(floor(q));
      if (layer > .001) {
        vec3 d = fract(q) - .5 - (r - .5) *
          .6;
        float tall = .4 + .6 * r.x;
        float thick = .70 * (1. - layer /
          tall);
        if (thick <= 0. || length(d) >
          thick + .10) discard; }
      // cream belly and cheeks, dark cap
      float line = b.y + .10 * sin(b.x * 5.)
        * b.x + .05 * (r.x - .5);
      float belly = smoothstep(-.02, -.16,
        line - .22 * smoothstep(.3, .9,
        abs(b.x))) * smoothstep(-.35, .15,
        b.z);
      float cheek = smoothstep(.40, .28,
        length((vec2(abs(b.x), b.y) -
        vec2(.40, .16)) * vec2(1., 1.1))) *
        step(0., b.z);
      vec3 c = mix(back, tip, .18 + .55 *
        layer + .35 * smoothstep(.2, 1.,
        b.y));
      c = mix(c, front, max(belly, cheek));
      float rosy = smoothstep(.17, .05,
        length(vec2(abs(b.x), b.y) -
        vec2(.60, -.04))) * step(0., b.z);
      c = mix(c, blush, rosy * .75);
      c *= .88 + .24 * r.z;
      vec3 N = normalize(n);
      vec3 v = normalize(cameraPosition -
        at);
      float s = dot(N, sun);
      vec3 l = mix(vec3(.86, .56, .44),
        vec3(.62, .80, 1.05), .5 + .5 * N.y)
        * .74;
      l += vec3(1.5, 1.20, .86) *
        smoothstep(-.30, 1., s) * 1.02;
      vec3 o = c * l * mix(.46, 1.08, layer);
      float rim = pow(1. - max(0., dot(N,
        v)), 2.6);
      o += vec3(1., .80, .56) * rim * layer *
        (.12 + .5 * smoothstep(-.1, .8, s));
      gl_FragColor = vec4(o, 1.); }` }));
  o.frustumCulled = false; o.u = uniforms;
  return o;
}
function eyeball(lidColor) {
  const uniforms = { sun: { value: SUN },
    look: { value: V3(0, 0, 1) },
    lid: { value: 0 }, pin: { value: 1 },
    skin: { value: C(lidColor) } };
  const o = new THREE.Mesh(BALL,
    new THREE.ShaderMaterial({ uniforms,
    vertexShader: `varying vec3 b, n;
    void main() { b = normalize(position);
      n = normalize(mat3(modelMatrix) * b);
      gl_Position = projectionMatrix *
        modelViewMatrix * vec4(position,
        1.); }`,
    fragmentShader: `
    uniform vec3 sun, look, skin;
    uniform float lid, pin;
    varying vec3 b, n;
    float far(vec3 k) { return acos(clamp(
      dot(normalize(b), normalize(k)),
      -1., 1.)); }
    void main() {
      vec3 N = normalize(n);
      float s = .62 + .42 * max(0., dot(N,
        sun));
      float d = far(look);
      float w = fwidth(d) + .004;
      float r = .80 * pin;
      vec3 c = vec3(1., .99, .96) * s;
      c = mix(c, vec3(.10, .055, .04),
        smoothstep(r + w, r - w, d));
      c = mix(c, vec3(.010, .008, .016),
        smoothstep(r * .74 + w, r * .74 - w,
        d));
      vec3 up = normalize(look);
      c += 1.1 * smoothstep(.21, .16, far(up
        + vec3(.30, .36, 0.)));
      c += .55 * smoothstep(.11, .07, far(up
        + vec3(-.28, -.30, 0.)));
      float y = normalize(b).y;
      float edge = mix(1.05, -.55, lid);
      float k = smoothstep(edge - .02, edge +
        .02, y);
      c = mix(c, skin * s * mix(.55, 1.15,
        smoothstep(edge, edge + .16, y)), k);
      gl_FragColor = vec4(c, 1.); }` }));
  o.u = uniforms;
  return o;
}
function makeBird(look) {
  const all = new THREE.Group();
  const add = (geo, mat, to, x, y, z,
    ...s) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    if (s.length) o.scale.set(...s);
    o.frustumCulled = false;
    to.add(o); return o; };
  const body = new THREE.Group();
  body.position.y = .56; all.add(body);
  const down = fluff(look); body.add(down);
  add(BALL, paint(look.back), body, 0, 0, 0,
    .37, .39, .35);
  const plume = paint(look.wing,
    { vertexColors: true });
  const second = paint(look.wing2,
    { vertexColors: true });
  // eyes, beak
  const eyes = [-1, 1].map((s) => {
    const e = eyeball(look.lid);
    e.position.set(s * .150, .085, .318);
    e.scale.set(.108, .112, .085);
    e.rotation.y = s * .20;
    body.add(e); return e; });
  const horn = paint(look.beak,
    { roughness: .35 });
  const beak = new THREE.Group();
  beak.position.set(0, -.015, .375);
  body.add(beak);
  const half = new THREE.SphereGeometry(1,
    24, 12, 0, TAU, 0, PI / 2);
  const upper = add(half, horn, beak, 0, 0,
    0, .062, .046, .105);
  const lower = add(half, horn, beak, 0, 0,
    0, .052, .034, .080);
  lower.rotation.z = PI;
  // wings: seven feathers and a shoulder
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Group();
    w.position.set(s * .385, .10, .0);
    body.add(w);
    const f = [];
    for (let i = 0; i < 7; i++) {
      const q = add(quill, i % 2 ? plume :
        second, w, 0, 0, -.012 * i);
      q.scale.setScalar(.60 - .035 * i);
      q.scale.x *= 1.15; f.push(q); }
    for (let i = 0; i < 4; i++) {
      const q = add(quill, plume, w, 0, .02,
        .03 - .008 * i);
      q.scale.setScalar(.34 - .02 * i);
      q.scale.x *= 1.5;
      q.short = true; f.push(q); }
    return { w, f, s }; });
  // tail
  const tail = new THREE.Group();
  tail.position.set(0, -.24, -.30);
  body.add(tail);
  for (let i = -2; i <= 2; i++) {
    const q = add(quill, i % 2 ? plume :
      second, tail, i * .03, 0, -abs(i) *
      .01);
    q.scale.setScalar(.52 - .03 * abs(i));
    q.rotation.z = i * .13; }
  // crest
  const crest = look.crest.map(([z, l, x],
    i) => { const q = add(quill,
      i % 2 ? second : plume, body, x, .40,
      .06 - .02 * i);
    q.scale.set(l * .8, l, l); q.z0 = z;
    return q; });
  // legs hold the wire
  const leg = paint(look.leg,
    { roughness: .5 });
  const bone = new THREE.CapsuleGeometry(1,
    1, 4, 10);
  for (const s of [-1, 1]) {
    const o = add(bone, leg, all, s * .115,
      .115, .0, .019, .075, .019);
    o.rotation.z = s * -.10;
    for (let i = -1; i <= 1; i++) {
      const t = add(new THREE.TorusGeometry(
        .054, .0165, 8, 18, PI * 1.25), leg,
        all, s * .122 + i * .036, 0, 0);
      t.rotation.y = PI / 2 + i * .22;
      t.rotation.order = 'YXZ';
      t.rotation.z = -.25; } }
  scene.add(all);
  return { all, body, down, eyes, upper,
    lower, wings, tail, crest };
}
const CALM = { back: '#2f5c9e',
  tip: '#6fa6df', front: '#fff3df',
  blush: '#f7a99a', wing: '#3c69a8',
  wing2: '#2b4d86', lid: '#4d82c4',
  beak: '#f2a33c', leg: '#e58a4e',
  crest: [[PI - .25, .13, -.02],
    [PI + .2, .15, .02]] };
const WILD = { back: '#f07a12',
  tip: '#ffb52e', front: '#fff0cd',
  blush: '#ff8a6a', wing: '#f58a1c',
  wing2: '#d9540f', lid: '#f7941f',
  beak: '#5a4a5e', leg: '#6d5a70',
  crest: [[PI - .75, .26, -.05],
    [PI - .35, .33, -.03], [PI, .38, 0],
    [PI + .38, .31, .03],
    [PI + .8, .24, .05]] };
const flock = [makeBird(CALM),
  makeBird(CALM), makeBird(WILD)];

// ---- what they feel ----------------------
// frame, body turn, look x y, lid, pupil
const MOOD = [
  [0, .30, .55, .02, .30, 1],
  [6, .30, .55, .02, .30, 1],
  [10, .34, .55, -.2, 0, .62],
  [22, .20, .3, -.7, 0, .50],
  [30, .05, 0, -.5, 0, .45],
  [48, .25, .6, -.6, 0, .55],
  [58, .40, .8, -.5, .12, .85],
  [HI, .42, .85, -.45, .22, 1],
  [HI + 8, .30, .6, .12, .05, .9],
  [BYE - 6, .30, .75, .1, .05, .9],
  [BYE, .42, .85, -.4, .2, 1],
  [LEAVE, .42, .85, -.4, .2, 1],
  [LEAVE + 4, .2, .4, .8, 0, .5],
  [LEAVE + 22, .1, .2, .3, 0, .55],
  [LEAVE + 32, .06, 0, 0, .5, 1],
  [FRAMES, .06, 0, 0, .5, 1]];
const row = (list, f) => {
  let i = list.findIndex((k) => k[0] > f);
  if (i < 0) return list.at(-1);
  if (!i) return list[0];
  const a = list[i - 1], b = list[i];
  const u = part(f, a[0], b[0]);
  return a.map((v, j) => mix(v, b[j], u)); };
const shut = (f, ...when) => max(0, ...when
  .map((w) => 1 - abs(f - w) / 3));
// feathers lag behind: a soft spring that
// follows how the bird is being thrown
const lag = [0, 1, 2].map((n) => {
  const out = []; let x = 0, y = 0;
  let a = 0, b = 0;
  for (let i = 0; i < film.length; i++) {
    const p = film[max(0, i - 2)].b[n];
    const q = film[min(film.length - 1,
      i + 2)].b[n];
    const c = film[i].b[n][2];
    const d = 240 / 4;
    const X = -(q[0] - p[0]) * d;
    const Y = -(q[1] - p[1]) * d - 1.6;
    // into the bird's own frame
    const gx = cos(c) * X + sin(c) * Y;
    const gy = -sin(c) * X + cos(c) * Y;
    for (const _ of [0, 1]) {
      a += ((clamp(gx * .16, -1.6, 1.6) - x)
        * 420 - a * 16) / 480;
      b += ((clamp(gy * .16, -1.6, 1.6) - y)
        * 420 - b * 16) / 480;
      x += a / 480; y += b / 480; }
    out.push([x, y]); }
  return out; });

function pose(b, n, s, f) {
  const [x, y, a, air] = s.b[n];
  const me = n === 2;
  const side = n ? -1 : 1;
  const [lx, ly] = lag[n][clamp(round(f * 8),
    0, film.length - 1)];
  b.all.position.set(x, y,
    me ? max(0, 1 - f / HIT) + .5 *
      part(f, LEAVE, LEAVE + 3) : 0);
  b.all.rotation.set(0, 0, a);
  const [, turn, ex, ey, lid, pin] = me ?
    [0, .16, -.10, 0, .47, 1] : // always
    row(MOOD, f + (n ? 2 : 0));
  const yaw = me ? turn : turn * side;
  b.body.rotation.y = yaw;
  const breath = 1 + .012 * sin(f * .16 + n);
  const thrown = clamp(hypot(lx, ly) * .10);
  b.body.scale.set(breath - thrown * .5,
    1 + thrown, breath - thrown * .5);
  b.down.u.wind.value.set(lx * .8, ly * .8,
    0);
  b.down.u.puff.value = 1 + (me ? 0 :
    .35 * part(f, HIT + 4, HIT + 12) - .2 *
    part(f, 80, 110));
  const blink = me ? 0 : max(shut(f, n ? 86 :
    91, n ? 108 : 105), shut(f, n ? 180 :
    176));
  for (const e of b.eyes) {
    e.u.look.value.set(me ? ex : ex * side,
      ey, 1);
    e.u.lid.value = max(lid, blink);
    e.u.pin.value = pin; }
  // the beak: hi. bye. aah!
  const talk = me ? max(
    shut(f, HI + 2), shut(f, BYE + 2),
    shut(f, BYE + 7) * .8) : max(
    part(f, HIT + 5, HIT + 9) *
      (1 - part(f, 56, 66)),
    part(f, LEAVE + 3, LEAVE + 6) *
      (1 - part(f, LEAVE + 18,
        LEAVE + 26)));
  b.upper.rotation.x = -.22 * talk;
  b.lower.rotation.x = .50 * talk;
  // wings: folded, or flapping like mad
  const up = me ? (f < 60 ?
    .85 * (1 - part(f, 12, 28)) : .9 *
    part(f, LEAVE - 1, LEAVE + 3)) :
    max(clamp(air * 1.4), .9 * part(f,
      LEAVE + 2, LEAVE + 6) * (1 - part(f,
      LEAVE + 24, LEAVE + 38)));
  const flap = me ? .10 * sin(f * 1.1) :
    .6 * sin(f * .5 + n * 1.7);
  for (const { w, f: q, s: k } of b.wings) {
    const o = mix(.10, 1.95 + flap, up);
    w.rotation.set(mix(.18, 0, up),
      k * mix(.35, .1, up), k * o);
    q.forEach((e, i) => {
      const j = e.short ? i - 7 : i;
      const fan = e.short ? .20 : .235;
      e.rotation.z = -k * (j * mix(.045, fan,
        up) - (e.short ? .1 : 0));
      e.rotation.x = mix(.12 + .02 * j, 0,
        up); }); }
  b.tail.rotation.set(mix(.42, .75, up) +
    clamp(ly * .25, -.5, .5), 0,
    clamp(lx * .35, -.6, .6));
  b.crest.forEach((q, i) => {
    q.rotation.z = q.z0 + clamp(-lx * (.7 +
      .08 * i), -1.3, 1.3) * 1 -
      (q.z0 - PI) * clamp(-ly * .5, -.6,
      .9);
    q.rotation.x = -.25 +
      clamp(ly * .3, -.5, .5); });
}

// ---- loose feathers ----------------------
const LOOSE_N = 30;
const drift = new THREE.InstancedMesh(quill,
  paint('#ffffff', { vertexColors: true,
    side: THREE.DoubleSide }), LOOSE_N);
drift.frustumCulled = false;
scene.add(drift);
const loose = Array.from({ length: LOOSE_N },
  (_, i) => { const r = Math.random;
  const late = i >= 20;
  const who = late ? 2 : [2, 2, 2, 0, 1][
    i % 5];
  drift.setColorAt(i, C(who === 2 ?
    ['#ff9a1f', '#ffc24a', '#fff0cd'][i % 3]
    : ['#5b92d2', '#fff3df'][i % 2]));
  const f = late ? LEAVE + 1 : HIT + (who ===
    2 ? 1 : 14);
  const [x, y, a] = at(f).b[who];
  const u = r() * TAU;
  return { f, x: x - sin(a) * .5,
    y: y + cos(a) * .5, z: .35 + .5 * r(),
    vx: cos(u) * (3 + 5 * r()),
    vy: sin(u) * (2 + 4 * r()) + 2.5,
    w: 2 + 2 * r(), p: r() * TAU,
    s: .13 + .13 * r(), k: r() - .5 }; });
const O = new THREE.Object3D();
function flurry(f) {
  loose.forEach((q, i) => {
    const t = (f - q.f) / 30;
    const e = (1 - exp(-3.4 * max(t, 0))) /
      3.4;
    const sway = sin(t * q.w + q.p);
    O.position.set(q.x + q.vx * e + .22 *
      sway, q.y + q.vy * e - .62 * max(t, 0),
      q.z);
    O.rotation.set(.6 * sway + t * q.k * 3,
      q.p + t, q.p + 1.1 * sway +
      6 * e * q.k * 4);
    O.scale.setScalar(t < 0 ? 0 : q.s);
    O.updateMatrix();
    drift.setMatrixAt(i, O.matrix); });
  drift.instanceMatrix.needsUpdate = true;
}

// ---- the words ---------------------------
const over = new THREE.Scene();
const PX = 1080 / W, TALL = H * PX;
const lens = new THREE.OrthographicCamera(
  0, 1080, 0, -TALL, -1, 1);
const board = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: t,
      transparent: true, depthTest: false,
      toneMapped: false }));
  o.place = (x, y, s = 1) => {
    o.position.set(x, -y, 0);
    o.scale.setScalar(max(s, 1e-4));
    o.visible = s > .01; };
  over.add(o); return o; };
const NAVY = '#17264a';
const lines = (...rows) => board(1080, 230,
  (c) => { c.textAlign = 'center';
  c.fillStyle = NAVY;
  c.font = '800 82px Inter, sans-serif';
  rows.forEach((r, i) => c.fillText(r, 540,
    92 + i * 98, 1000)); });
const first = WHO ? lines(WHO,
  'arrives like this') : lines(
  'we all have one friend',
  'who arrives like this');
const last = lines('and leaves like this');
const bubble = (text) => board(330, 190,
  (c) => { c.font =
    '800 78px Inter, sans-serif';
  const w = c.measureText(text).width + 76;
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.roundRect(40, 20, w, 126, 60);
  c.fill(); c.beginPath();
  c.moveTo(58, 70); c.lineTo(4, 62);
  c.quadraticCurveTo(38, 96, 66, 116);
  c.fill(); c.fillStyle = NAVY;
  c.fillText(text, 78, 110); });
const hi = bubble('hi.');
const bye = bubble('bye.');
// the two lines at the top of this program
const INK = ['#d7dae2', '#82aaff', '#d7dae2',
  '#f78c6c', '#d7dae2'];
const code = [['friends', friends.speed],
  ['thatOne', thatOne.speed]].map(([a, v]) =>
  board(800, 110, (c) => {
    c.font = '700 64px "JetBrains Mono", ' +
      'monospace';
    let x = 48;
    [a, '.speed', ' = ', String(v), ';']
      .forEach((t, i) => {
        c.fillStyle = INK[i];
        c.fillText(t, x, 78);
        x += c.measureText(t).width; }); }));
const card = board(800, 212, (c, w, h) => {
  c.fillStyle = '#14131c';
  c.beginPath();
  c.roundRect(0, 0, w, h, 36); c.fill(); });
const glow = board(768, 84, (c, w, h) => {
  c.fillStyle = '#ffb52e';
  c.globalAlpha = .28;
  c.beginPath();
  c.roundRect(0, 0, w, h, 20); c.fill(); });
[card, glow, ...code, hi, bye].forEach(
  (o, i) => { o.renderOrder = i; });
const pop = (f, a) => { // a small bounce
  const t = (f - a) / 9;
  return t <= 0 ? 0 : t >= 1.6 ? 1 :
    1 - .45 * exp(-5 * t) * cos(t * 7); };
const spotV = V3();
function words(f, s) {
  first.place(540, 380, f < LEAVE ?
    pop(f, SAY) : 0);
  last.place(540, 420, pop(f, LEAVE + 14));
  const X = 470, Y = TALL * .770;
  const in2 = pop(f, CODE);
  card.place(X, Y, in2);
  const one = in2, two = in2;
  code[0].place(X, Y - 45, one);
  code[1].place(X, Y + 45, two);
  const lit = f > LEAVE - 1 ? 1 :
    part(f, CODE + 10, CODE + 14);
  glow.place(X, Y + 46, two > .2 ? lit : 0);
  // next to his head, wherever that is
  const [x, y, a] = s.b[2];
  spotV.set(x - sin(a) * .62, y + cos(a) *
    .62, 0).project(eye);
  const u = (spotV.x + 1) * 540;
  const v = (1 - spotV.y) * TALL / 2;
  hi.place(u + 285, v + 8, f < BYE - 4 ?
    pop(f, HI) : 0);
  bye.place(u + 285, v + 8, f < LEAVE ?
    pop(f, BYE) : 0);
}

// ---- the camera, with real motion blur ---
const shot = target(W, H, 4);
const sum = target(W, H);
const layer = full(`uniform sampler2D t;
  uniform float k; void main() {
  gl_FragColor = vec4(texture2D(t, uv2).rgb,
    1.) * k; }`, { t: { value: shot.texture },
  k: { value: 1 } }, { transparent: true,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor });
const show = full(`uniform sampler2D t;
  void main() {
  gl_FragColor = vec4(texture2D(t, uv2).rgb,
    1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`, { t: { value: sum.texture } });

function picture(f) {
  const s = at(f);
  hang(s);
  flock.forEach((b, n) => pose(b, n, s, f));
  flurry(f);
  const close = 1 - .035 * part(f, 40, 130);
  const cy = -.25
    - .12 * part(f, 66, 90) + .06 *
    part(f, LEAVE, LEAVE + 20);
  eye.position.set(0, cy, FAR * close);
  eye.lookAt(0, cy, 0);
  scene.sky.position.x = -.10 + f * .0009;
  scene.sky.position.y = cy * .6;
  return s;
}
export function frame(f) {
  // fast things need more pictures
  const a = at(f), b = at(f + .4);
  let v = 0;
  a.b.forEach((p, n) => { const q = b.b[n];
    if (abs(p[0]) < 4 && abs(p[1]) < 6)
      v = max(v, hypot(p[0] - q[0], p[1] -
        q[1]) + abs(p[2] - q[2]) * .5); });
  const n = f < 1 ? 1 : clamp(round(v * W /
    WIDE / 7), 1, 9);
  gl.autoClear = false;
  gl.setRenderTarget(sum); gl.clear();
  let s;
  for (let i = 0; i < n; i++) {
    s = picture(f + .4 * i / n);
    gl.setRenderTarget(shot); gl.clear();
    gl.render(scene, eye);
    gl.setRenderTarget(sum);
    layer.u.k.value = 1 / n;
    gl.render(layer, flat); }
  gl.setRenderTarget(null); gl.clear();
  gl.render(show, flat);
  words(f, s);
  gl.render(over, lens);
  return { arrives: thatOne.speed,
    others: friends.speed };
}
