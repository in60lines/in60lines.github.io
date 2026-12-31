// in60lines
// One gust, and every leaf is gone.
// Then one of them remembers it can fly.
import * as THREE from 'three';

const LEAVES = 4000;
const SPRING = '#6fae35'; // try a pink one

const { sin, cos, sqrt, hypot, exp, abs, min,
  max, round, floor, atan2, PI } = Math;
const TAU = PI * 2, rnd = Math.random;
const clamp = (x, a = 0, b = 1) =>
  min(b, max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp(x);
  return x * x * (3 - 2 * x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));
const V3 = (x = 0, y = 0, z = 0) =>
  new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);

// When things happen, in frames
export const FRAMES = 294; // 9.8 s
const GUST = 8; // they all leave
const FIRST = 22; // the first one goes up
const WAKE = 74; // the others see it
const TURN = 118; // and turn for home
const LATE = 210; // there is always one

// ---- a tree that grows towards light -----
// Points of light fill the crown. Every
// branch tip grows towards the ones it is
// closest to; a light it reaches goes out.
const STEP = .12, REACH = .26;
const CROWN = V3(0, 4.25, 0);
const lights = [];
while (lights.length < 1900) {
  const p = V3(rnd() * 2 - 1, rnd() * 2 - 1,
    rnd() * 2 - 1);
  const r = p.length();
  if (r > 1 || r < rnd() * .7) continue;
  p.x *= 2.75; p.z *= 2.4;
  p.y *= p.y > 0 ? 2.35 : 1.75;
  p.y -= .05 * p.x * p.x;
  lights.push({ p: p.add(CROWN), near: 0,
    d: 1e9 });
}
const wood = []; // p, up: parent number
const grow = (p, up) => {
  const n = wood.push({ p, up, r: 0,
    kids: [] }) - 1;
  if (up >= 0) wood[up].kids.push(n);
  for (const l of lights) {
    const d = l.p.distanceTo(p);
    if (d < l.d) { l.d = d; l.near = n; } }
  return n; };
let top = grow(V3(0, -.1, 0), -1);
for (let y = .05; y < 1.9; y += STEP)
  top = grow(V3(.13 * sin(y * 1.9), y,
    .08 * sin(y * 1.3)), top);
for (let round = 0; round < 120; round++) {
  const pull = new Map();
  for (const l of lights) if (l.d > REACH) {
    const v = l.p.clone().sub(
      wood[l.near].p).normalize();
    if (pull.has(l.near))
      pull.get(l.near).add(v);
    else pull.set(l.near, v); }
  for (const [n, v] of pull) {
    v.normalize(); v.x += .35 * (rnd() - .5);
    v.y += .35 * (rnd() - .5) + .06;
    v.z += .35 * (rnd() - .5);
    grow(v.normalize().multiplyScalar(STEP)
      .add(wood[n].p), n); }
}
// a branch is as thick as what it carries
for (let n = wood.length - 1; n >= 0; n--) {
  const w = wood[n];
  w.r = w.kids.length ? w.kids.reduce(
    (s, k) => s + wood[k].r ** 2.05, 0) **
    (1 / 2.05) : .0062; }
for (const _ of [0, 1]) for (const w of wood)
  if (w.up > 15 && w.kids.length) {
    const k = wood[w.kids[0]].p;
    w.p.lerp(wood[w.up].p.clone().add(k)
      .multiplyScalar(.5), .45); }
// where a leaf can sit: on thin wood only
const twigs = wood.filter((w) => w.r < .02);
const seat = (w) => {
  const p = w.p.clone();
  if (w.up >= 0) p.lerp(wood[w.up].p, rnd());
  const out = p.clone().sub(CROWN);
  out.y *= .6; out.normalize();
  out.x += 1.5 * (rnd() - .5);
  out.y += 1.3 * (rnd() - .5) - .28;
  out.z += 1.5 * (rnd() - .5);
  return { p, out: out.normalize() }; };

// ---- the leaves, on the ground -----------
const HOME1 = V3(-.55, 3.05, 1.7);
const HOME2 = V3(.75, 4.7, 2.2);
const EYE_Z = 10.9;
const X = V3(), Y = V3(), Z = V3();
const M = new THREE.Matrix4();
// nose along z, back along y
const turn = (z, y) => {
  Z.copy(z).normalize();
  X.crossVectors(y, Z).normalize();
  Y.crossVectors(Z, X);
  return new THREE.Quaternion()
    .setFromRotationMatrix(
      M.makeBasis(X, Y, Z)); };
const leaves = [];
for (let i = 0; i < LEAVES; i++) {
  const to = [HOME1, HOME2][i];
  const s = to ? seat(twigs.reduce((a, b) =>
    a.p.distanceTo(to) < b.p.distanceTo(to) ?
    a : b)) : seat(twigs[floor(rnd() *
    twigs.length)]);
  if (to) s.out.set(-.45, -.8, .4)
    .normalize();
  const size = to ? (i ? .52 : .40) :
    .23 + .11 * rnd();
  // lie anywhere the camera can see
  const z = EYE_Z - 1.05 - 14.5 *
    rnd() ** 1.25;
  const w = .55 + (EYE_Z - z) * .40;
  const p = i > 1 ? V3((rnd() * 2 - 1) * w,
    0, z) : i ? V3(1.05, .06, 4.9) :
    V3(.0, .20, EYE_Z - 1.5);
  const yaw = i ? rnd() * TAU : 2.86;
  const lie = turn(V3(sin(yaw), i ? .16 *
    (rnd() - .5) : .55, cos(yaw)), i ?
    V3((rnd() - .5) * .5, 1, (rnd() - .5) *
    .5) : V3(.0, 1, .5));
  p.y += i ? .015 + .05 * rnd() : 0;
  leaves.push({ i, p, z: p.z, v: V3(), size,
    lie,
    sit: turn(s.out, !to ? V3(s.out.x * .5 +
      rnd() - .5, 1.1, s.out.z * .5 + .35 +
      rnd() - .5) : V3(-.2, .5, 1)),
    seat: s.p.addScaledVector(s.out,
      size * .62),
    fly: V3(), roll: lie.clone(),
    q: lie.clone(), up: 1e9, turn: 1e9,
    down: 1e9, beat: rnd() * TAU,
    seed: [.043, .02][i] ?? rnd(),
    lap: rnd() }); }
// the first one is an example: who sits near
// it comes home first, then their neighbours
{ const [one, last, ...rest] = leaves;
  one.up = FIRST; // up, look, and go
  one.turn = FIRST + 6;
  last.up = last.turn = LATE;
  rest.sort((a, b) =>
    a.seat.distanceTo(one.seat) -
    b.seat.distanceTo(one.seat));
  rest.forEach((l, k) => {
    l.turn = TURN + 64 * (k / rest.length)
      ** .85 + 9 * rnd();
    l.up = WAKE + 2.1 * l.p.distanceTo(
      V3(0, 0, 4.5)) + 9 * rnd(); }); }

// ---- the flock ---------------------------
const SUB = 2, DT = 1 / 30 / SUB;
const CELL = .6;
let now = 0, landed = 0, sky = new Map();
const cell = (p) => floor(p.x / CELL) +
  97 * floor(p.y / CELL) +
  9409 * floor(p.z / CELL);
const A = V3(), away = V3(), along = V3(),
  heart = V3(), D = V3();

function goHome(me) {
  if (now < me.up || now >= me.down) return;
  const { p, v } = me;
  // look at a few neighbours
  away.set(0, 0, 0); along.set(0, 0, 0);
  heart.set(0, 0, 0);
  let n = 0;
  const c = cell(p);
  for (let k = 0; k < 27 && n < 14; k++) {
    const near = sky.get(c + k % 3 - 1 +
      97 * (floor(k / 3) % 3 - 1) +
      9409 * (floor(k / 9) - 1));
    if (near) for (const o of near) {
      if (o === me) continue;
      D.subVectors(p, o.p);
      const d = D.length() + 1e-3;
      if (d > CELL) continue;
      n++; along.add(o.v); heart.add(o.p);
      if (d < .34) away.addScaledVector(D,
        (.34 - d) / d); } }
  A.copy(away).multiplyScalar(70);
  if (n) {
    A.addScaledVector(along.divideScalar(n)
      .sub(v), 2.4);
    A.addScaledVector(heart.divideScalar(n)
      .sub(p), 3); }
  const t = (now - me.turn) / 30;
  if (t < 0 && !me.i) { // hang in the air
    A.set(.4 - v.x, 1.1 - v.y, -.5 - v.z)
      .multiplyScalar(9);
  } else if (t < 0) { // around the tree
    const r = hypot(p.x, p.z) + .01;
    const a = atan2(p.z, p.x);
    const R = 2.5 + .7 * sin(a * 2 +
      now * .05);
    const h = 4.1 + 1.9 * sin(a - now * .06)
      + 1.1 * (me.lap - .5);
    const s = 3.9;
    A.x += 3 * (p.z / r * s - v.x) + 5 *
      (R - r) * p.x / r;
    A.z += 3 * (-p.x / r * s - v.z) + 5 *
      (R - r) * p.z / r;
    A.y += 5 * (h - p.y) - 2.2 * v.y;
  } else { // home, softly
    D.subVectors(me.seat, p);
    const k = me.i ? 6 + 26 * t * t :
      7 + 60 * t * t; // in a hurry
    const calm = clamp(1 - t * .8, .1);
    A.multiplyScalar(calm);
    A.addScaledVector(D, k);
    A.addScaledVector(v, -1.75 * sqrt(k));
    A.y += 2.2 * clamp(D.length() - .5) *
      exp(-t); // from above
    if (D.length() < .13 || t > 1.7) {
      me.down = now; landed++; } }
  const a = A.length();
  if (a > 42) A.multiplyScalar(42 / a);
  v.addScaledVector(A, DT);
  const s = v.length();
  if (s > 7.5) v.multiplyScalar(7.5 / s);
  p.addScaledVector(v, DT);
  if (p.y < .15) { p.y = .15;
    v.y = abs(v.y); }
}

// ---- how they left ------------------------
// from its twig to where it lies, tumbling
const TIP = new THREE.Quaternion();
function leave(l, f) {
  const { seed, lap } = l;
  const u = clamp((f - GUST - 4 * lap) /
    (8 + 3 * seed));
  const s = u * u * (2.2 - 1.2 * u);
  const wave = sin(u * PI);
  l.fly.lerpVectors(l.seat, l.p, s);
  l.fly.y += wave * (.2 + .9 * seed);
  l.fly.x += wave * (lap - .5) * 1.6;
  // still on the tree: a shiver
  const w = u ? 0 : .05 + .012 * f;
  TIP.setFromAxisAngle(A.set(seed - .5,
    lap - .5, .4).normalize(), u ? TAU *
    ease(u) : w * sin(f * .8 + seed * 9));
  l.roll.copy(l.sit).slerp(l.lie, ease(u))
    .multiply(TIP);
  return u < 1; }

// ---- film it: where, which way, what -----
const KEEP = 12;
const film = [], count = [];
const Q = new THREE.Quaternion();
const nose = V3(), back = V3();
for (let f = 0; f <= FRAMES; f++) {
  const row = new Float32Array(LEAVES *
    KEEP);
  for (const l of leaves) {
    const up = (f - l.up), on = f - l.down;
    let bird = 0, fold = .16 + .3 * l.seed;
    let power = 0, green = 0;
    if (up < 0) { // a twitch before it goes
      const k = clamp(1 + up / (l.i > 1 ? 7
        : 12)) ** .7;
      fold = mix(fold, l.i ? 1 : .75 + .5 *
        sin(f * .62), k);
      bird = (l.i ? .12 : .30) * k;
      l.q.copy(l.lie);
      if (up > -2) l.v.set((rnd() - .5) *
        1.2, 3.6 + rnd(), (rnd() - .5) - .8);
      if (!l.i) l.v.set(0, 2.2, -.5);
    } else if (on < 0) {
      bird = mix(l.i ? .12 : .30, 1,
        ease((up + 2) / 7));
      const s = l.v.length();
      nose.copy(l.v);
      nose.y = clamp(nose.y, -.6 * s,
        .75 * s);
      back.set(0, 9, 0).addScaledVector(
        l.i ? A.subVectors(l.v, l.old ??
          l.v) : A.set(0, 0, 0), 10);
      back.y = max(back.y, 3);
      if (nose.lengthSq() > .01)
        l.q.slerp(turn(nose, back), .34);
      power = .85 * (l.v.y > -1 ? 1 : .55);
      if (l.i < 2) power = .95;
    } else { // it sits down, it is a leaf
      const k = ease((on + 1) / 7);
      l.p.lerp(l.seat, .35);
      l.q.slerp(l.sit, .3);
      bird = 1 - k; power = .85 * (1 - k);
      green = ease((on - 1) / 12);
      // the last one is in: all wings up
      const far = l.p.distanceTo(
        leaves[1].seat);
      const r = f - leaves[1].down - 3 -
        far * 3.0;
      const w = part(r, 0, 4) *
        (1 - part(r, 11, 19));
      bird += .62 * w; power += .8 * w;
    }
    (l.old ??= V3()).copy(l.v);
    l.beat += (l.i > 1 ? .50 : .54) + .1 *
      l.seed; // about 2.6 beats a second
    if (l.i && leave(l, f)) { // still falling
      const { fly: p, roll: q } = l;
      row.set([p.x, p.y, p.z, q.x, q.y, q.z,
        q.w, 0, 0, 0, 0, fold], l.i * KEEP);
      continue; }
    row.set([l.p.x, l.p.y, l.p.z, l.q.x,
      l.q.y, l.q.z, l.q.w, bird, l.beat,
      power, green, fold], l.i * KEEP);
  }
  film.push(row); count.push(landed);
  for (let s = 0; s < SUB; s++) {
    now = f + s / SUB;
    sky = new Map();
    for (const l of leaves)
      if (now >= l.up && now < l.down) {
        const c = cell(l.p);
        if (sky.has(c)) sky.get(c).push(l);
        else sky.set(c, [l]); }
    leaves.forEach(goHome);
  }
}

// ---- the stage ---------------------------
const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true,
    preserveDrawingBuffer: true });
gl.setSize(W, H);
gl.toneMapping = THREE.NeutralToneMapping;
gl.shadowMap.enabled = true;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const eye = new THREE.PerspectiveCamera(50,
  W / H, .1, 90);
const SUN = V3(-.55, .62, .56).normalize();
const sun = new THREE.DirectionalLight();
sun.position.copy(SUN).multiplyScalar(18)
  .add(V3(0, 3, 2));
sun.target.position.set(0, 3, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.autoUpdate = false;
sun.shadow.bias = -.0006;
sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, { left: -7,
  right: 7, top: 8, bottom: -8, near: 1,
  far: 40 });
const dome = new THREE.HemisphereLight();
scene.add(sun, sun.target, dome);
scene.fog = new THREE.Fog('#9aa8b8', 8, 40);
// one number changes the season
const YEAR = { spring: { value: 0 },
  crown: { value: 1 } };
const NOISE = `
  float h2(vec2 p) { p = fract(p * vec2(
    .1031, .1130)); p += dot(p, p.yx + 33.3);
    return fract((p.x + p.y) * p.x); }
  float n2(vec2 p) { vec2 i = floor(p),
    f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)),
      f.x), mix(h2(i + vec2(0, 1)),
      h2(i + vec2(1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5;
    for (int i = 0; i < 5; i++) {
      s += a * n2(p); p = mat2(1.6, 1.2,
        -1.2, 1.6) * p + 7.3; a *= .5; }
    return s; }
  vec3 rgb(int c) { return pow(vec3(c >> 16,
    (c >> 8) & 255, c & 255) / 255.,
    vec3(2.2)); }`;

// ---- one shape, both a leaf and a bird ---
// x: across, y: along, z: which piece.
// The two halves of the leaf are the wings,
// its stem is the tail, its vein the body.
const sheet = (nx, ny) => {
  const p = [], q = [];
  const grid = (a, b, k, fx) => {
    const o = p.length / 3;
    for (let i = 0; i <= a; i++)
      for (let j = 0; j <= b; j++)
        p.push(fx(i / a), j / b, k);
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        const s = o + i * (b + 1) + j;
        q.push(s, s + 1, s + b + 1, s + 1,
          s + b + 2, s + b + 1); } };
  const side = (u) => { u = u * 2 - 1;
    return Math.sign(u) * (1 - (1 - abs(u))
      ** 1.5); };
  grid(nx, ny, 0, side);
  grid(nx > 12 ? 10 : 5, nx > 12 ? 14 : 8, 1,
    (u) => u);
  grid(2, 2, 2, (u) => u * 2 - 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE
    .Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE
    .Float32BufferAttribute(p, 3));
  g.setIndex(q);
  return g; };
const FORM = `
  attribute vec4 state; // bird beat power
  attribute vec2 more;  // green, fold seed
  varying vec3 at; varying vec4 st;
  varying float seed, deep;
  vec3 form(vec2 p, float k) {
    float b = state.x, s = min(abs(p.x), 1.);
    vec3 o;
    if (k < .5) {
      float s1 = 1. - s;
      vec2 leaf = vec2(p.x * .31, mix(-.10 -
        .40 * pow(1. - pow(s, 1.7), .55),
        -.10 + .62 * pow(s1, .62), p.y));
      float lead = .19 + .62 * s - 1.12 * s *
        s;
      float chord = .37 * pow(1. - pow(s,
        2.2), .8);
      vec2 wing = vec2(p.x * .80, lead -
        chord * (1. - p.y));
      vec2 q = mix(leaf, wing, b);
      float beat = sin(state.y);
      float a1 = mix(more.x, .16 + state.z *
        beat, b);
      float a2 = mix(more.x * 1.2, state.z *
        1.25 * sin(state.y - .9), b);
      float d = abs(q.x);
      float knee = mix(.12, .30, b);
      float d1 = min(d, knee);
      float d2 = max(d - knee, 0.);
      o = vec3(sign(p.x) * (d1 * cos(a1) +
        d2 * cos(a2)), d1 * sin(a1) + d2 *
        sin(a2), q.y);
      o.y += (1. - b) * (.03 * sin(q.y * 9. +
        more.y * 40.) * s - .38 * q.y * q.y *
        (more.y - .25));
    } else if (k < 1.5) {
      float a = p.x * 6.2832, y = p.y;
      float r = .070 * pow(max(sin(3.1416 *
        pow(y, .82)), 0.), .75);
      r += .026 * exp(-pow((y - .80) / .10,
        2.));
      r *= 1. - .93 * smoothstep(.88, .93,
        y);
      r = mix(.011 * (1.2 - y), r, b);
      o = vec3(cos(a) * r, sin(a) * r * .95 -
        .015 * b, mix(mix(-.5, .47, y),
        mix(-.36, .47, y), b));
      o.y -= (1. - b) * .38 * o.z * o.z *
        (more.y - .25);
    } else {
      o = vec3(p.x * mix(.013, .045 + .075
        * p.y, b), 0., mix(-.48 - .24 * p.y,
        -.24 - p.y * (.22 + .16 *
        abs(p.x)), b));
      o.y = -.05 * p.y * b - (1. - b) * .38 *
        .23 * (more.y - .25);
    }
    return o; }`;
const bend = (s, normal) => {
  s.vertexShader = s.vertexShader.replace(
    '#include <common>',
    '#include <common>\n' + FORM);
  if (normal) s.vertexShader =
    s.vertexShader.replace(
    '#include <beginnormal_vertex>', `
    vec3 f0 = form(position.xy, position.z);
    vec2 e = vec2(position.x > 0. ? -.02 :
      .02, position.y > .5 ? -.03 : .03);
    vec3 e1 = form(position.xy + vec2(e.x,
      0.), position.z) - f0;
    vec3 e2 = form(position.xy + vec2(0.,
      e.y), position.z) - f0;
    vec3 objectNormal = cross(e2 * sign(e.y),
      e1 * sign(e.x));
    objectNormal = length(objectNormal) <
      1e-9 ? vec3(0., 1., 0.) :
      normalize(objectNormal);`);
  s.vertexShader = s.vertexShader.replace(
    '#include <begin_vertex>', `
    vec3 transformed = form(position.xy,
      position.z);
    at = position; st = state;
    seed = more.y;
    // deep inside the crown it is dark
    deep = length((instanceMatrix[3].xyz -
      vec3(0., 3.9, 0.)) / vec3(2.8, 2.5,
      2.5)) + .10 * (instanceMatrix[3].y -
      4.2);`); };
const NEW = [-.06, 0, .07].map((k) =>
  C(SPRING).offsetHSL(k * .35, 0, k));
const GLOW = 'emissivemap_fragment';
const skin = new THREE.MeshStandardMaterial({
  roughness: .58, side: THREE.DoubleSide });
skin.onBeforeCompile = (s) => {
  bend(s, true);
  s.uniforms.spring = YEAR.spring;
  s.uniforms.crown = YEAR.crown;
  s.uniforms.fresh = { value: NEW };
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>',
      '#include <common>\n' + NOISE + `
    varying vec3 at; varying vec4 st;
    varying float seed, deep;
    uniform float spring, crown;
    uniform vec3 fresh[3];
    vec3 paint() {
      float a = fract(seed * 7.13);
      vec3 old = a < .3 ? rgb(0xc8501a) :
        a < .55 ? rgb(0xe0801f) : a < .75 ?
        rgb(0xa8371a) : a < .9 ?
        rgb(0xe9a836) : rgb(0x8a4a24);
      old *= .82 + .4 * fract(seed * 31.7);
      vec3 young = mix(mix(fresh[0],
        fresh[1], smoothstep(0., .5, a)),
        fresh[2], smoothstep(.5, 1., a));
      young *= mix(vec3(.26, .36, .34),
        vec3(1.04), smoothstep(.30, 1.02,
        deep));
      old *= mix(vec3(1.), mix(vec3(.42, .32,
        .36), vec3(1.10), smoothstep(.35,
        1.02, deep)), crown);
      float s = abs(at.x), leaf = 1. - st.x;
      vec3 c;
      if (at.z < .5) {
        // veins, and spots where it is old
        float side = abs(fract((at.y - s *
          .30) * 7.) - .5);
        float w = fwidth(at.y) * 7. + .03;
        float vein = smoothstep(.05 + w, .02,
          side) * (1. - s) * smoothstep(.5,
          .2, w);
        float spot = smoothstep(.50, .72,
          fbm(at.xy * vec2(4., 5.) + seed *
          60.));
        old = mix(old, old * .45, spot * .6);
        old *= 1. - .25 * smoothstep(.7, 1.,
          s);
        c = mix(old, young, st.w);
        c = mix(c, c * 1.5 + .04, vein * mix(
          .5, .34, st.x));
        // feathers
        float q = abs(fract(s * 9.) - .5);
        c *= 1. - st.x * (.24 * smoothstep(
          .14, .0, q) * step(at.y, .62) +
          .62 * smoothstep(.45, 1., s) + .30
          * (1. - at.y));
        c = mix(c, c * 1.35 + vec3(.06, .04,
          0.), st.x * smoothstep(.5, .0, s) *
          smoothstep(.45, .9, at.y));
      } else {
        c = mix(old, young, st.w);
        c = mix(c * 1.35, c * mix(.42, .80,
          smoothstep(.75, .55, at.y)), st.x);
        if (at.z < 1.5 && at.y > .90)
          c = mix(c, vec3(.10, .07, .06),
            st.x);
      }
      return c; }`)
    .replace('#include <color_fragment>',
      'diffuseColor.rgb = paint();')
    .replace(`#include <${GLOW}>`, `
      // light comes through a leaf
      totalEmissiveRadiance += diffuseColor
        .rgb * mix(.26, .22, st.w *
        spring);`
    ); };
const shade = new THREE.MeshDepthMaterial({
  side: THREE.DoubleSide });
shade.onBeforeCompile = (s) => bend(s);
// the ones close to the camera get more
// triangles
const NEAR = 260;
const order = [...leaves].sort((a, b) =>
  a.i > 1 && b.i > 1 ? b.z - a.z : a.i - b.i)
  .map((l) => l.i);
const crowds = [[sheet(22, 10),
  order.slice(0, NEAR)], [sheet(8, 4),
  order.slice(NEAR)]].map(([g, who]) => {
    const o = new THREE.InstancedMesh(g,
      skin, who.length);
    const put = (n, size) => {
      const a = new THREE
        .InstancedBufferAttribute(new
          Float32Array(who.length * size),
          size);
      g.setAttribute(n, a); return a; };
    o.state = put('state', 4);
    o.more = put('more', 2);
    o.customDepthMaterial = shade;
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false; o.who = who;
    scene.add(o); return o; });
const P = V3(), S = V3(), Q2 = Q.clone();
function place(f) {
  const i = clamp(floor(f), 0, FRAMES - 1);
  const k = clamp(f - i), a = film[i];
  const b = film[i + 1];
  for (const o of crowds) {
    o.who.forEach((n, j) => {
      const s = n * KEEP;
      const v = (m) => mix(a[s + m],
        b[s + m], k);
      P.set(v(0), v(1), v(2));
      Q.fromArray(a, s + 3).slerp(
        Q2.fromArray(b, s + 3), k);
      S.setScalar(leaves[n].size * mix(1,
        n > 1 ? .85 : 1.1, v(7)));
      o.setMatrixAt(j, M.compose(P, Q, S));
      o.state.setXYZW(j, v(7), v(8), v(9),
        v(10));
      o.more.setXY(j, v(11),
        leaves[n].seed); });
    o.instanceMatrix.needsUpdate =
      o.state.needsUpdate =
      o.more.needsUpdate = true; }
}

// ---- the wood ----------------------------
{ const p = [], m = [], q = [];
  const tube = (list) => {
    const N = wood[list[1]].r > .06 ? 12 : 6;
    let ref = V3(.3, .1, 1);
    list.forEach((n, i) => {
      const w = wood[n];
      const a = wood[list[max(0, i - 1)]].p;
      const b = wood[list[min(list.length -
        1, i + 1)]].p;
      Z.subVectors(b, a).normalize();
      X.crossVectors(ref, Z).normalize();
      Y.crossVectors(Z, X); ref = Y.clone()
        .cross(X).negate().add(ref);
      ref = V3().crossVectors(Z, X);
      const h = max(0, w.p.y);
      const own = i ? w.r : min(w.r,
        wood[list[1]].r);
      for (let j = 0; j <= N; j++) {
        const u = j / N * TAU;
        const r = own * (1 + (N > 6 ? .85 *
          exp(-h * 4) * (1 + .45 * sin(u * 5
          + 1)) + .06 * sin(u * 3 + h * 2) :
          0));
        const d = X.clone().multiplyScalar(
          cos(u)).addScaledVector(Y, sin(u));
        m.push(d.x, d.y, d.z);
        d.multiplyScalar(r).add(w.p);
        p.push(d.x, d.y, d.z);
        if (i && j < N) {
          const c = p.length / 3 - 1;
          q.push(c, c - N - 1, c + 1, c + 1,
            c - N - 1, c - N); } } }); };
  const roads = [[0]];
  while (roads.length) {
    const road = roads.pop();
    let n = road.at(-1);
    while (wood[n].kids.length) {
      const [a, ...b] = [...wood[n].kids]
        .sort((x, y) => wood[y].r -
          wood[x].r);
      for (const k of b) roads.push([n, k]);
      road.push(n = a); }
    if (road.length > 1) tube(road); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE
    .Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE
    .Float32BufferAttribute(m, 3));
  g.setIndex(q);
  const bark = new THREE
    .MeshStandardMaterial({ roughness: .9,
      side: THREE.DoubleSide });
  bark.onBeforeCompile = (s) => {
    s.uniforms.spring = YEAR.spring;
    s.vertexShader = s.vertexShader
      .replace('#include <common>',
        '#include <common>\nvarying vec3 o,' +
        ' m;')
      .replace('#include <begin_vertex>',
        '#include <begin_vertex>\no = ' +
        'position; m = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>',
        '#include <common>\n' + NOISE +
        `varying vec3 o, m;
        uniform float spring;`)
      .replace('#include <color_fragment>', `
        float a = atan(o.z, o.x);
        float g = fbm(vec2(a * 5. + fbm(o.xy *
          3.) * 2., o.y * 2.2));
        vec3 w = mix(mix(rgb(0x3a3436),
          rgb(0x75696a), g), mix(rgb(
          0x3f2a1e), rgb(0x8a6446), g),
          spring);
        // frost on top of every branch
        float ice = smoothstep(.35, .75,
          m.y + .35 * (fbm(o.xz * 6. + o.y *
          3.) - .5));
        w = mix(w, rgb(0xe8eef5), ice * .85 *
          (1. - smoothstep(.0, .5, spring)));
        diffuseColor.rgb = w;`); };
  const o = new THREE.Mesh(g, bark);
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false; scene.add(o); }

// ---- the ground and the far away ---------
{ const m = new THREE.MeshStandardMaterial({
    roughness: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.spring = YEAR.spring;
    s.vertexShader = s.vertexShader
      .replace('#include <common>',
        '#include <common>\nvarying vec3 o;')
      .replace('#include <begin_vertex>',
        '#include <begin_vertex>\no = ' +
        'position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>',
        '#include <common>\n' + NOISE +
        'varying vec3 o; uniform float ' +
        'spring;')
      .replace('#include <color_fragment>', `
        float a = fbm(o.xy * 1.3);
        float b = fbm(o.xy * 9.);
        vec3 soil = mix(rgb(0x6f6a66),
          rgb(0x8f8a84), b);
        vec3 snow = mix(rgb(0xa9b7c8),
          rgb(0xccd6e2), b);
        vec3 cold = mix(soil, snow,
          smoothstep(.16, .40, a + .4 * (b -
          .5)));
        vec3 warm = mix(rgb(0x44752a),
          rgb(0x86ad45), a * .7 + b * .4);
        diffuseColor.rgb = mix(cold, warm,
          smoothstep(0., 1., spring * 1.7 -
          a));`); };
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 70), m);
  o.rotation.x = -PI / 2;
  o.position.z = -20;
  o.receiveShadow = true; scene.add(o);
  // grass, frozen first
  const n = 15000;
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE
    .Float32BufferAttribute([-.012, 0, 0,
      .012, 0, 0, -.008, .5, .05, .008, .5,
      .05, 0, 1, .22], 3));
  blade.setAttribute('normal', new THREE
    .Float32BufferAttribute([0, 1, 0, 0, 1,
      0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3,
    4]);
  const gm = new THREE.MeshStandardMaterial({
    roughness: .8, side: THREE.DoubleSide });
  gm.onBeforeCompile = (s) => {
    s.uniforms.spring = YEAR.spring;
    s.vertexShader = s.vertexShader
      .replace('#include <common>',
        '#include <common>\nuniform float ' +
        'spring; varying float y, z;')
      .replace('#include <begin_vertex>', `
        vec3 transformed = position;
        z = fract(instanceMatrix[3].x * 7.7 +
          instanceMatrix[3].z * 3.1);
        float up = smoothstep(0., 1., spring
          * 1.5 - z * .5);
        transformed.y *= mix(.42, 1., up);
        y = position.y;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>',
        '#include <common>\n' + NOISE +
        `uniform float spring;
        varying float y, z;`)
      .replace('#include <color_fragment>', `
        vec3 cold = mix(rgb(0x8d8a78),
          rgb(0xc4cfda), y);
        vec3 warm = mix(rgb(0x3c6b22),
          mix(rgb(0x7fb03c), rgb(0xb4c65a),
          z), y);
        diffuseColor.rgb = mix(cold, warm,
          smoothstep(0., 1., spring * 1.5 -
          z * .5));`); };
  const lawn = new THREE.InstancedMesh(blade,
    gm, n);
  for (let i = 0; i < n; i++) {
    const z = EYE_Z + .8 - 15 * rnd() ** 1.5;
    P.set((rnd() * 2 - 1) * (1 + (EYE_Z +
      1.5 - z) * .45), 0, z);
    Q.setFromAxisAngle(V3(0, 1, 0), rnd() *
      TAU);
    S.setScalar(.10 + .16 * rnd());
    lawn.setMatrixAt(i, M.compose(P, Q, S));
  }
  lawn.frustumCulled = false;
  lawn.receiveShadow = true;
  scene.add(lawn); }
const far = new THREE.Mesh(
  new THREE.SphereGeometry(80, 48, 32),
  new THREE.ShaderMaterial({ uniforms: YEAR,
    side: THREE.BackSide, depthWrite: false,
    fog: false, vertexShader: `
    varying vec3 d; void main() {
      d = position; gl_Position =
        projectionMatrix * modelViewMatrix *
        vec4(position, 1.); }`,
    fragmentShader: NOISE + `
    varying vec3 d; uniform float spring;
    void main() {
      vec3 v = normalize(d);
      float y = v.y, x = atan(v.x, -v.z);
      float s = smoothstep(0., 1., spring);
      vec3 mist = mix(rgb(0x9aa8b8),
        rgb(0xf4ecd2), s);
      vec3 c = mix(mist, mix(rgb(0x8495ab),
        rgb(0x9bd4ee), s), smoothstep(.02,
        .42, y));
      c = mix(c, mix(rgb(0x66788f),
        rgb(0x58b3e6), s), smoothstep(.36,
        .85, y));
      float cl = fbm(vec2(x * 3., y * 9.) +
        3.);
      c = mix(c, mix(rgb(0xa9b5c3),
        vec3(1.), s), smoothstep(.45, .8,
        cl) * .65);
      c += vec3(1., .72, .36) * s * .34 *
        exp(-3. * length(vec2(x + .32,
        y - .30)));
      // hills, each one lost in more mist
      for (int k = 0; k < 3; k++) {
        float i = float(k);
        float h = .075 - i * .022 + .05 *
          (fbm(vec2(x * (3. + i * 2.) + i *
          9., 1.)) - .4);
        // woods along the top
        h += .010 * n2(vec2(x * (90. + 40. *
          i), i));
        vec3 g = mix(mix(rgb(0x8b99aa),
          rgb(0x66768a), i * .5),
          mix(rgb(0xb7d3a4), rgb(0x86b45e),
          i * .5), s);
        c = mix(c, g, smoothstep(.003, -.003,
          y - h)); }
      c = mix(c, mist, .8 * smoothstep(.05,
        -.005, y));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
far.renderOrder = -9; scene.add(far);

// ---- the words ---------------------------
const over = new THREE.Scene();
const PX = 1080 / W, TALL = H * PX;
const lens = new THREE.OrthographicCamera(
  0, 1080, 0, -TALL, -1, 1);
const board = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: t,
      transparent: true, depthTest: false,
      toneMapped: false }));
  o.draw = (v) => { if (v === o.v) return;
    o.v = v; const x = c.getContext('2d');
    x.clearRect(0, 0, w, h); draw(x, v);
    t.needsUpdate = true; };
  o.draw(0);
  o.place = (x, y, s = 1) => {
    o.position.set(x, -y, 0);
    o.scale.setScalar(max(s, 1e-4));
    o.visible = s > .01; };
  over.add(o); return o; };
const say = (text) => board(1080, 170,
  (c) => { c.textAlign = 'center';
  c.font = '800 88px Inter, sans-serif';
  c.shadowColor = 'rgba(12,22,38,.75)';
  c.shadowBlur = 26;
  c.fillStyle = '#ffffff';
  for (const _ of [0, 1])
    c.fillText(text, 540, 112, 960); });
const says = [say('they all left.'),
  say('then one came back.'),
  say('and brought everyone.')];
const NUM = (n) =>
  n.toLocaleString('en-US');
const card = board(820, 186, (c, n) => {
  c.fillStyle = '#14131c';
  c.beginPath();
  c.roundRect(0, 0, 820, 186, 34); c.fill();
  c.font = '700 52px "JetBrains Mono", ' +
    'monospace';
  let x = 36;
  [['leaves', '#d7dae2'], ['.forEach',
    '#82aaff'], ['(', '#d7dae2'], ['goHome',
    '#c3e88d'], [');', '#d7dae2']].forEach(
    ([t, k]) => { c.fillStyle = k;
      c.fillText(t, x, 78);
      x += c.measureText(t).width; });
  c.fillStyle = '#c3e88d';
  c.font = '700 40px Inter, sans-serif';
  c.fillText(NUM(n) + ' of ' + NUM(LEAVES) +
    ' home', 38, 146); });
const pop = (f, a) => { // a small bounce
  const t = (f - a) / 9;
  return t <= 0 ? 0 : t >= 1.6 ? 1 :
    1 - .45 * exp(-5 * t) * cos(t * 7); };
const [DOWN1, DOWN2] = leaves.map((l) =>
  round(l.down));
function words(f) {
  const two = DOWN1 + 3, three = 198;
  says[0].place(540, 350, f < two ? 1 : 0);
  says[1].place(540, 350, f < three ?
    pop(f, two) : 0);
  says[2].place(540, 350, pop(f, three));
  card.draw(count[f]);
  card.place(464, 1500, pop(f, 100) *
    (1 - part(f, DOWN2 + 16, DOWN2 + 22)));
}

// ---- the camera --------------------------
// frame, eye x y z, looking at x y z, angle
const PATH = [
  [0, .10, .34, EYE_Z, 0, 1.0, 5, 60],
  [FIRST + 8, .10, .34, EYE_Z, 0, 1.0, 5,
    60],
  [DOWN1, -.2, 2.7, 5.3, -.42, 3.0, 0, 46],
  [WAKE, -.2, 2.7, 5.0, -.42, 3.0, 0, 46],
  [WAKE + 42, .0, 2.0, 13.4, 0, 3.4, 0, 48],
  [LATE, .0, 2.4, 13.0, 0, 3.6, 0,
    48],
  [FRAMES, .0, 2.4, 11.9, 0, 3.6, 0, 48]];
function look(f) {
  let i = PATH.findIndex((k) => k[0] > f);
  if (i < 0) i = PATH.length - 1;
  const a = PATH[i - 1], b = PATH[i];
  let u = clamp((f - a[0]) / (b[0] - a[0]));
  // fast after the first one, then gentle
  u = i === 2 ? 1 - (1 - u) ** 2 *
    (1 + .5 * u) : ease(u);
  const v = a.map((x, j) => mix(x, b[j], u));
  eye.position.set(v[1], v[2], v[3]);
  eye.fov = v[7];
  eye.updateProjectionMatrix();
  eye.lookAt(v[4], v[5], v[6]);
  far.position.copy(eye.position);
}
const COLD = [C('#dfe8f5'), C('#c3d2e4'),
  C('#8d9096'), C('#9aa8b8')];
const WARM = [C('#ffe3b0'), C('#d3ecff'),
  C('#a9b46a'), C('#e9eedb')];
let mild = 0;
function season(f) {
  // the light follows how many are home
  const k = clamp(f, 0, FRAMES - 1);
  const i = floor(k);
  mild = mix(count[i], count[i + 1], k - i) /
    LEAVES;
  YEAR.crown.value = f < WAKE ? 1 : 0;
  const s = YEAR.spring.value = ease(mild);
  sun.color.lerpColors(COLD[0], WARM[0], s);
  sun.intensity = mix(1.35, 3.6, s);
  dome.color.lerpColors(COLD[1], WARM[1], s);
  dome.groundColor.lerpColors(COLD[2],
    WARM[2], s);
  dome.intensity = mix(1.8, 1.7, s);
  scene.fog.color.lerpColors(COLD[3],
    WARM[3], s);
  scene.fog.near = mix(10, 14, s);
  scene.fog.far = mix(38, 70, s);
}

// ---- the film: fast things leave a blur --
const target = (samples) =>
  new THREE.WebGLRenderTarget(W, H, { samples,
    type: THREE.HalfFloatType });
const shot = target(4), sum = target(0);
const flat = new THREE.Camera();
const full = (shader, uniforms, more) => {
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ uniforms,
      depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 at;
      void main() { at = uv; gl_Position =
        vec4(position.xy, 0., 1.); }`,
      fragmentShader: `varying vec2 at;
      uniform sampler2D t; uniform float k;
      void main() { gl_FragColor = vec4(
        texture2D(t, at).rgb, 1.) * k;
      ${shader} }`, ...more }));
  o.frustumCulled = false;
  return new THREE.Scene().add(o); };
const share = { value: 1 };
const add = full('', { t: { value:
  shot.texture }, k: share },
  { transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor });
const show = full(`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`,
  { t: { value: sum.texture },
    k: { value: 1 } }, {});
// how long the shutter is open, in frames
const open = (f) => .5 + .4 *
  part(f, WAKE, WAKE + 6) *
  (1 - part(f, 104, 116));
const shots = (f) => f < 5 ? 1 :
  f < 54 ? 6 : f < WAKE ? 2 : f < 112 ? 7 :
  f < 226 ? 3 : 2;
export function frame(f) {
  // a phone draws fewer of them
  const n = min(shots(f), W < 720 ? 5 : 9);
  gl.autoClear = false;
  gl.setRenderTarget(sum); gl.clear();
  for (let i = 0; i < n; i++) {
    const t = f + open(f) * i / n;
    place(t); look(t); season(t);
    sun.shadow.needsUpdate = !i;
    gl.setRenderTarget(shot); gl.clear();
    gl.render(scene, eye);
    gl.setRenderTarget(sum);
    share.value = 1 / n;
    gl.render(add, flat); }
  gl.setRenderTarget(null); gl.clear();
  gl.render(show, flat);
  words(f); gl.render(over, lens);
  return { home: count[f], of: LEAVES };
}
