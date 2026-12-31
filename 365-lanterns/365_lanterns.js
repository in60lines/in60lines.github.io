// in60lines #18
// 365 paper lanterns, one for every night.
import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { ShaderPass } from
  'post/ShaderPass.js';
import { OutputPass } from
  'post/OutputPass.js';

const { sin, cos, exp, sqrt, max, min, abs,
  floor, random, hypot, PI } = Math;
const ease = (x) => { x = min(1,
  max(0, x)); return x * x * (3 - 2*x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));

export const FRAMES = 240; // 8 s
const NIGHTS = 365;
const TURN = 72; // the first one turns
const GO = 100, ALL = 142; // the rest: up,
// then around
let lit = 0, facing = 0;

// one flame, handed on 364 times
function light(l, f) {
  l.on = part(f, l.at, l.at + 26);
  if (l.at <= f) lit++;
}

// now look at the other side
function turn(l, f) {
  l.k = part(f, l.turn, l.turn + l.slow);
  l.spin = l.face + l.away * (1 - l.k);
  if (l.k > .9) facing++;
}

// hot air is light: up they go
function rise(l, f) {
  const a = max(0, f - l.go) / 30;
  l.y = l.top * (1 - exp(-l.pull * a * a));
}

// my wish for all 365 nights
const WISH = 'you';

// ---- where they stand, where they go ----
// Each lantern gets a place in the last
// picture first; the snow below it is where
// it starts. All 365 end up in the frame.
const EYE = 11; // height of the camera at end
const TILT = .13; // it looks up a little
const BACK = 3.35; // from camera to first one
const WIDE = .345, TALL = .364;
const WAVE = 60; // frames per unit of view
const L = [{ x: 0, z: 0, top: EYE - .37,
  at: -7, away: -PI, turn: TURN, face: 0,
  slow: 46, go: 31, pull: .24, seed: .3 }];
const free = (x, z, u, v, d) => {
  const r = .72 / d;
  if (abs(u) < .17 + r && v > -.36 - r &&
    v < .10 + r * .6 && d < 14) return false;
  // big ones stay clear of the words on top
  if (d < 15 && v < .25 && v + 1 / d > .11)
    return false;
  return L.every((l) => {
    if (hypot(l.x - x, l.z - z) < .92)
      return false;
    const e = BACK - l.z;
    const gap = .62 * (.8 / d + .8 / e);
    return l === L[0] || hypot(l.u - u,
      (l.v - v) * .8) > gap * (d < 16 ? 1.15
      : .55); });
};
for (let k = 0; L.length < NIGHTS; k++) {
  const i = L.length;
  // near ones first, then deeper and deeper
  const d = 5.2 + 44 * (i / NIGHTS) ** .62 *
    (.93 + .14 * random());
  const u = (2 * random() - 1) * (WIDE -
    .28 / d);
  const v = -.30 + (.65 - 1/d) * random();
  const x = u * d, z = BACK - d;
  const top = EYE + d * (v + TILT);
  if (top < 1.2 || (k < 4e4 &&
    !free(x, z, u, v, d))) continue;
  L.push({ x, z, u, v, top, seed: random() });
}
// the flame walks: each lantern is lit by the
// nearest one that already burns
const far = (a, b) => hypot(a.x - b.x,
  a.z - b.z);
const order = [...L].sort((a, b) =>
  far(a, L[0]) - far(b, L[0]));
order.forEach((l, i) => {
  if (!i) return;
  let from = L[0];
  for (let j = 0; j < i; j++) if (
    far(order[j], l) < far(from, l))
    from = order[j];
  l.at = max(13, from.at) + 2 +
    far(from, l) * (1.1 + 2.2 * random());
  l.away = -PI + (random() < .5 ? -1 : 1) *
    (.75 + .5 * random());
  l.face = Math.atan2(-l.x, BACK - l.z);
  // they leave together, near ones first
  l.go = GO + 5 * l.seed + .3 * (BACK - l.z);
  l.pull = .9;
  // then the wish runs across the sky,
  // from the first lantern outward
  l.slow = 22;
  l.turn = ALL + 5 * random() +
    hypot(l.u, l.v + TILT) * WAVE;
});
const last = max(...L.map((l) => l.at));
for (const l of L) if (l.at > 20) l.at = 20 +
  (l.at - 20) * 76 / (last - 20);

// ---- handwriting ----
// every letter is one or two pen strokes:
// x, y pairs, 10 = height of a small letter
const PEN = {
  a: [9,
    '8,8 5,10 1,6 2,1 5,0 8,4 8,9 8,3 9,0'],
  b: [9, '1,19 1,9 1,1 1,6 5,10 8,6 6,0 1,1'],
  c: [8, '7,8 4,10 1,5 3,0 7,1'],
  d: [9,
    '8,7 5,10 1,5 3,0 7,3 8,10 8,19 8,6 9,0'],
  e: [8, '1,5 6,6 6,9 3,10 1,5 3,0 7,2'],
  f: [6,
    '7,17 5,19 3,15 3,6 3,0', '0,9 6,10'],
  g: [9,
    '8,8 5,10 1,6 3,1 7,4 8,9 8,-3 5,-8 1,-6'
  ],
  h: [9, '1,19 1,8 1,0 1,5 5,10 8,7 8,0'],
  i: [4, '2,10 2,4 3,0', '2,14 2.2,14.4'],
  j: [5,
    '4,10 4,0 3,-7 0,-6', '4,14 4.2,14.4'],
  k: [8, '1,19 1,8 1,0', '7,10 2,5 7,0'],
  l: [4, '2,19 2,8 3,0'],
  m: [13,
    '1,10 1,0 1,6 4,10 6,7 6,0',
    '6,6 9,10 11,7 12,0'],
  n: [9, '1,10 1,0 1,5 5,10 8,7 8,0'],
  o: [9, '5,10 1,6 3,0 7,1 8,6 5,10 3,9'],
  p: [9,
    '1,10 1,0 1,-8', '1,6 5,10 8,6 5,0 1,2'],
  q: [9,
    '8,8 5,10 1,6 3,1 7,4 8,9 8,-3 9,-8'],
  r: [7, '1,10 1,0 1,5 4,10 7,9'],
  s: [7, '6,9 3,10 1,8 5,4 5,1 1,0'],
  t: [6, '3,16 3,6 4,0 6,1', '0,10 6,11'],
  u: [9, '1,10 1,4 3,0 7,3 8,10 8,3 10,0'],
  v: [8, '1,10 4,0 7,10'],
  w: [12, '1,10 3,0 6,8 9,0 11,10'],
  x: [8, '1,10 7,0', '7,10 1,0'],
  y: [9, '1,10 2,4 5,3 8,10 7,1 5,-7 1,-7'],
  z: [8, '1,10 7,10 1,0 7,0'],
  ' ': [6], '-': [7, '1,5 6,5.5'],
  '&': [10, '9,0 2,12 5,15 6,11 1,4 4,0 9,6'],
};
const page = document.createElement('canvas');
page.width = 1024; page.height = 640;
const ink = page.getContext('2d');
function write(text) {
  ink.fillStyle = '#000';
  ink.fillRect(0, 0, 1024, 640);
  ink.fillStyle = '#fff';
  const s = text.toLowerCase().normalize(
    'NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i');
  if ([...s].some((c) => !PEN[c])) {
    ink.font = '600 200px Inter';
    const w = ink.measureText(text).width;
    ink.setTransform(min(1, 880 / w), 0, 0,
      min(1, 880 / w), 512, 380);
    ink.textAlign = 'center';
    ink.fillText(text, 0, 0);
    ink.setTransform(1, 0, 0, 1, 0, 0);
    return;
  }
  const wide = [...s].reduce((a, c) =>
    a + PEN[c][0] + 1.6, -1.6);
  const k = min(28, 860 / wide);
  let x = 512 - wide * k / 2;
  for (const c of s) {
    const [w, ...strokes] = PEN[c];
    for (const q of strokes) stroke(q.split(
      ' ').map((p) => p.split(',').map(
      Number)), x, 400 + 20 * (k / 28), k);
    x += (w + 1.6) * k;
  }
}
// a brush: wide going down, thin going up
function stroke(p, x, y, k) {
  const at = (i) => p[max(0,
    min(p.length - 1, i))];
  let w = 1.05;
  for (let i = 0; i < p.length - 1; i++)
    for (let t = 0; t < 1; t += .012) {
      const [a, b, c, d] = [-1, 0, 1, 2]
        .map((j) => at(i + j));
      const mix = (n) => .5 * (2 * b[n] +
        (c[n] - a[n]) * t + (2 * a[n] -
        5 * b[n] + 4 * c[n] - d[n]) * t * t +
        (3 * b[n] - a[n] - 3 * c[n] + d[n])
        * t ** 3);
      const down = (b[1] - c[1]) /
        (hypot(b[0] - c[0], b[1] - c[1]) +
        .01);
      w += (1.02 + .34 * down - w) * .03;
      ink.beginPath();
      ink.arc(x + mix(0) * k, y - mix(1) * k,
        w * k, 0, 7);
      ink.fill();
    }
}
write(WISH);
const wish = new THREE.CanvasTexture(page);
wish.generateMipmaps = true;
wish.minFilter =
  THREE.LinearMipmapLinearFilter;
wish.anisotropy = 8;

// ---- drawing ----
const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: false });
gl.setSize(W, H);
gl.toneMapping =
  THREE.ACESFilmicToneMapping;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  40, W / H, .1, 400);
const time = { value: 0 };

const NOISE = `
float hash(vec2 p) { p = fract(p *
  vec2(123.34, 456.21)); p += dot(p,
  p + 45.32); return fract(p.x * p.y); }
float noise(vec2 x) { vec2 i = floor(x),
  f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i +
    vec2(1., 0.)), f.x), mix(hash(i +
    vec2(0., 1.)), hash(i + vec2(1.)), f.x),
    f.y); }
float fbm(vec2 p) { float s = 0., a = .5;
  for (int i = 0; i < 5; i++) {
    s += a * noise(p); p = mat2(1.6, 1.2,
    -1.2, 1.6) * p + 3.1; a *= .5; }
  return s; }`;
// the blue hour, and the haze it leaves
const SKY = `
vec3 dusk(float e) {
  vec3 c = mix(vec3(.030, .046, .125),
    vec3(.0045, .0060, .022),
    smoothstep(.0, .62, e));
  c += vec3(.125, .040, .062) *
    exp(-max(e, 0.) * 11.);
  c += vec3(.085, .034, .010) *
    exp(-max(e, 0.) * 34.);
  return c; }
const vec3 HAZE = vec3(.034, .036, .078);`;

// light on the snow: every lantern leaves a
// pool that widens and fades as it climbs
const place = new Float32Array(NIGHTS * 3);
const state = new Float32Array(NIGHTS * 4);
const spots = new THREE.BufferGeometry();
const POS = new THREE.BufferAttribute(place,
  3).setUsage(THREE.DynamicDrawUsage);
const ST = new THREE.BufferAttribute(state,
  4).setUsage(THREE.DynamicDrawUsage);
spots.setAttribute('position', POS);
spots.setAttribute('st', ST);
const add = { transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending };
const pools = new THREE.Points(spots,
  new THREE.ShaderMaterial({ ...add,
  depthTest: false, vertexShader: `
  attribute vec4 st;
  varying float h, on, big;
  void main() {
    h = .24 + position.y; on = st.y;
    big = 2. + 7. * h;
    gl_Position = vec4(position.x / 24.,
      (position.z + 22.) / 32., 0., 1.);
    gl_PointSize = big * 2. / 48. * 768.; }`,
  fragmentShader: `
  varying float h, on, big;
  void main() {
    vec2 q = (gl_PointCoord - .5) * big * 2.;
    q.y *= 1.; float r2 = dot(q, q);
    float a = h / pow(r2 + h * h, 1.5);
    a *= smoothstep(big, big * .5, sqrt(r2));
    gl_FragColor = vec4(vec3(a * on * .055 /
      (1. + .25 * h)), 1.); }` }));
pools.frustumCulled = false;
const ground = new THREE.Scene().add(pools);
const pool = new THREE.WebGLRenderTarget(768,
  1024, { type: THREE.HalfFloatType });
const none = new THREE.Camera();

const snow = new THREE.Mesh(
  new THREE.PlaneGeometry(400, 260)
    .rotateX(-PI / 2).translate(0, 0, -122),
  new THREE.ShaderMaterial({
  uniforms: { pool: { value: pool.texture } },
  vertexShader: `varying vec3 p;
  void main() { p = position;
    gl_Position = projectionMatrix *
      viewMatrix * vec4(p, 1.); }`,
  fragmentShader: `varying vec3 p;
  uniform sampler2D pool; ${NOISE} ${SKY}
  float lamp(vec2 q) { return texture2D(pool,
    vec2(q.x / 48. + .5, (q.y + 54.) / 64.))
    .r * step(abs(q.x), 23.9) *
    step(-53.9, q.y); }
  float drift(vec2 q) { return
    1.5 * noise(q * .42) + .5 *
    noise(q * 1.1 + 7.) + .10 *
    noise(q * 3.7) + .012 *
    noise(q * 17.); }
  void main() {
    vec2 q = p.xz;
    float d = length(cameraPosition - p);
    float e = .09;
    float b = drift(q);
    vec2 n = vec2(drift(q + vec2(e, 0.)) - b,
      drift(q + vec2(0., e)) - b) / e;
    n *= exp(-d * .05);
    float a = lamp(q);
    vec2 g = vec2(lamp(q + vec2(.12, 0.)) - a,
      lamp(q + vec2(0., .12)) - a) / .12;
    // slopes that face a flame are brighter
    float lean = 1. - 1.1 * dot(n, g) /
      (a + .02);
    vec3 c = vec3(.040, .056, .118) *
      clamp(.78 + .16 * b - .34 * n.y +
      .22 * n.x, .3, 1.7);
    c += vec3(1., .40, .10) * a *
      clamp(lean, .25, 2.2);
    vec2 z = fract(q * 34.) - .5;
    float s = pow(hash(floor(q * 34.)), 50.)
      * exp(-dot(z, z) * 40.);
    c += s * (vec3(.10, .13, .2) +
      vec3(2., 1., .4) * a) * exp(-d * .25);
    c = mix(HAZE, c, exp(-d * .017) *
      smoothstep(-55., -36., q.y));
    gl_FragColor = vec4(c, 1.); }` }));

// sky, two ranges of mountains
const dome = new THREE.Mesh(
  new THREE.SphereGeometry(300, 48, 32),
  new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 p;
  void main() { p = position;
    gl_Position = projectionMatrix *
      viewMatrix * vec4(p + cameraPosition,
      1.); }`,
  fragmentShader: `varying vec3 p;
  ${NOISE} ${SKY}
  void main() {
    vec3 v = normalize(p);
    float e = v.y / length(v.xz);
    float x = atan(v.x, -v.z);
    vec3 c = dusk(e);
    vec2 g = vec2(x, e) * 46.;
    vec2 id = floor(g);
    vec2 w = fract(g) - .2 - .6 * vec2(
      hash(id), hash(id + 7.));
    c += vec3(.8, .9, 1.1) * exp(-dot(w, w)
      * 420.) * pow(hash(id + 3.), 9.) *
      smoothstep(.08, .4, e);
    for (int i = 0; i < 3; i++) {
      float k = float(i);
      float r = fbm(vec2(x * (3.4 + 2. * k) +
        9. * k + 1.7, k * 3.));
      r = abs(r - .47) * 1.6;
      float top = .115 - .036 * k - r *
        (.20 - .03 * k) + .012 *
        noise(vec2(x * 60., k));
      float in1 = smoothstep(top + .0016,
        top, e);
      float sn = fbm(vec2(x * 38. + e *
        46., e * 60. - x * 9. + k * 9.));
      vec3 m = mix(vec3(.052, .046, .098),
        vec3(.013, .018, .045), k / 2.);
      m += vec3(.030, .026, .045) * (1. -
        k * .33) * smoothstep(.40, .62, sn)
        * smoothstep(top - .075, top, e);
      m = mix(HAZE, m, smoothstep(-.03,
        top + .02, e));
      c = mix(c, m, in1); }
    gl_FragColor = vec4(c, 1.); }` }));
dome.frustumCulled = false;
dome.renderOrder = 2; // behind: drawn last

// the edge of the forest
const wood = new THREE.Mesh(
  new THREE.PlaneGeometry(120, 9)
    .translate(0, 4.4, -53),
  new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `varying vec3 p;
  void main() { p = position;
    gl_Position = projectionMatrix *
      viewMatrix * vec4(p, 1.); }`,
  fragmentShader: `varying vec3 p;
  ${NOISE} ${SKY}
  void main() {
    float a = 0., shade = 0.;
    for (int i = 0; i < 4; i++) {
      float k = float(i);
      float w = 1.5 - .16 * k;
      float x = p.x / w + k * .37;
      float id = floor(x);
      float r = hash(vec2(id, k));
      float h = (2.2 + 4.6 * r * (.5 + .9 *
        noise(vec2(id * .16, k + 4.)))) *
        (1. - .13 * k);
      float dx = abs(fract(x) - .5 - .3 *
        (r - .5)) * w;
      float y = h - p.y;
      float saw = fract(y * 1.9 + r);
      float edge = y * .15 * (.55 + .5 *
        saw) + .02;
      float in1 = smoothstep(.05, -.05, dx -
        edge) * step(0., y);
      a = max(a, in1);
      shade = mix(shade, .25 * k + .3 * (1. -
        saw), in1); }
    if (a < .02) discard;
    vec3 c = mix(vec3(.0055, .0085, .021),
      vec3(.020, .026, .056), shade * .6);
    c = mix(c, HAZE, .28 + .4 *
      exp(-p.y * 1.1));
    gl_FragColor = vec4(c, a); }` }));

// one paper lantern, 365 times
const shape = [[.235, 0], [.262, .07],
  [.30, .2], [.335, .36], [.36, .52],
  [.372, .66], [.366, .78], [.338, .875],
  [.285, .94], [.20, .98], [.10, .997],
  [0, 1]].map(([x, y]) =>
  new THREE.Vector2(x, y));
const smooth = new THREE.SplineCurve(shape)
  .getPoints(16);
const body = new THREE.LatheGeometry(smooth,
  32);
const paper = new THREE
  .InstancedBufferGeometry();
paper.index = body.index;
paper.setAttribute('position',
  body.attributes.position);
paper.setAttribute('normal',
  body.attributes.normal);
const IP = new THREE
  .InstancedBufferAttribute(place, 3)
  .setUsage(THREE.DynamicDrawUsage);
const IS = new THREE
  .InstancedBufferAttribute(state, 4)
  .setUsage(THREE.DynamicDrawUsage);
paper.setAttribute('o', IP);
paper.setAttribute('st', IS);
paper.instanceCount = NIGHTS;
const lamps = new THREE.Mesh(paper,
  new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  uniforms: { wish: { value: wish }, time,
    pool: { value: pool.texture } },
  vertexShader: `
  attribute vec3 o; attribute vec4 st;
  uniform sampler2D pool;
  varying vec3 p, n, eye;
  varying float on, seed, near, dist;
  vec3 spin(vec3 v, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * v.x + s * v.z, v.y,
      c * v.z - s * v.x); }
  vec3 lean(vec3 v, float a) {
    float c = cos(a), s = sin(a);
    return vec3(c * v.x - s * v.y,
      s * v.x + c * v.y, v.z); }
  void main() {
    p = position; n = normal;
    on = st.y; seed = st.z;
    vec3 w = o + lean(spin(p, st.x), st.w);
    eye = spin(lean(cameraPosition - o,
      -st.w), -st.x);
    near = texture2D(pool, vec2(o.x / 48. +
      .5, (o.z + 54.) / 64.)).r *
      exp(-o.y * .8);
    vec4 v = viewMatrix * vec4(w, 1.);
    dist = -v.z;
    gl_Position = projectionMatrix * v; }`,
  fragmentShader: `
  varying vec3 p, n, eye;
  varying float on, seed, near, dist;
  uniform sampler2D wish; uniform float time;
  ${NOISE} ${SKY}
  float word(vec3 q, float soft) {
    vec2 uv = vec2(atan(q.x, q.z) / 1.86 +
      .5, (q.y - .235) / .45);
    vec2 in1 = step(vec2(0.), uv) *
      step(uv, vec2(1.));
    return textureLod(wish, uv, soft).r *
      in1.x * in1.y; }
  void main() {
    vec3 ray = normalize(p - eye);
    float out1 = gl_FrontFacing ? 1. : 0.;
    float t = time + seed * 40.;
    float flick = 1. + .05 * sin(t * 9.1) +
      .04 * sin(t * 14.3 + 2.);
    // the flame, seen through the paper
    vec3 fire = vec3(.008 * sin(t * 6.), .10,
      0.);
    vec3 k = vec3(1., .5, 1.);
    vec3 a = (p - fire) * k, b = ray * k;
    float gap = length(a - b * dot(a, b) /
      dot(b, b));
    float core = exp(-gap * gap * 900.);
    float glow = exp(-gap * gap * 38.);
    // paper lights up from the bottom
    float wake = smoothstep(p.y - .25,
      p.y + .25, on * 1.35 - .12);
    float up = exp(-p.y * 1.15);
    vec3 c = mix(vec3(.40, .062, .006),
      vec3(1.02, .335, .050), up);
    float fine = noise(vec2(atan(p.x, p.z) *
      26., p.y * 9.) + seed * 50.);
    float fibre = .80 + .22 * fine + .20 *
      noise(p.xy * 60. + p.z * 41.);
    float side = abs(dot(ray, n));
    c *= fibre * (.34 + .74 * side);
    // four seams
    float s = abs(fract(atan(p.x, p.z) /
      1.5708 + .5 + .5) - .5);
    c *= 1. - .30 * exp(-s * s * 5200.);
    c += vec3(1.35, .56, .12) * glow * .62 *
      out1;
    c *= wake * flick;
    c += vec3(2.6, 1.7, .75) * core * flick *
      smoothstep(0., .12, on);
    // before that: grey paper in blue dusk
    vec3 cold = vec3(.034, .044, .088) *
      (.45 + .55 * n.y + .25 * side) * fibre;
    cold += vec3(1., .42, .12) * near * .35 *
      (.6 - .4 * n.y);
    c += cold * (1. - wake * .8);
    // ink on this side; and the ink of the
    // far side, a mirrored shadow
    vec2 h = ray.xz;
    vec3 q = p - ray * 2. * dot(p.xz, h) /
      dot(h, h);
    float lod = log2(max(1., 900. / (1520. *
      .7 / dist)));
    float ink = word(p, lod) *
      smoothstep(.08, .34, side);
    float ghost = word(q, max(lod, 4.));
    c *= 1. - out1 * (.93 * ink + (1. - ink)
      * .36 * ghost * wake);
    // bamboo hoop
    c = mix(c, vec3(.05, .018, .006) * (.4 +
      on * 2.), smoothstep(.020, .012, p.y));
    if (out1 < .5) c = mix(cold, vec3(1.5,
      .62, .15) * exp(-p.y * 1.6) * flick,
      wake);
    c = mix(HAZE, c, exp(-dist * .0085));
    gl_FragColor = vec4(c, 1.); }` }));
lamps.frustumCulled = false;
lamps.renderOrder = -1;

// the air around each of them glows
const air = new THREE.Points(spots,
  new THREE.ShaderMaterial({ ...add,
  vertexShader: `attribute vec4 st;
  varying float on;
  void main() {
    vec4 v = viewMatrix * vec4(position +
      vec3(0., .42, 0.), 1.);
    on = st.y * exp(v.z * .012);
    gl_Position = projectionMatrix * v;
    gl_PointSize = ${(H * 2.6 / .728)
      .toFixed(1)} / -v.z; }`,
  fragmentShader: `varying float on;
  void main() {
    float d = length(gl_PointCoord - .5) *
      2.;
    float a = exp(-d * d * 5.) * .011 +
      exp(-d * d * 18.) * .035;
    gl_FragColor = vec4(vec3(1., .40, .11) *
      a * on * smoothstep(1., .7, d), 1.);
  }` }));
air.frustumCulled = false;
air.renderOrder = 3;
scene.add(dome, snow, wood, lamps, air);

const fx = new EffectComposer(gl,
  new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType, samples: 4 }));
fx.addPass(new RenderPass(scene, camera));
fx.addPass(new UnrealBloomPass(
  new THREE.Vector2(W, H), .30, .65, .62));
fx.addPass(new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 u;
  void main() { u = uv;
    gl_Position = vec4(position.xy, 0.,
    1.); }`,
  fragmentShader: `varying vec2 u;
  uniform sampler2D tDiffuse;
  void main() {
    vec3 c = texture2D(tDiffuse, u).rgb;
    vec3 dark = vec3(.0033, .0030, .0052);
    c = mix(dark, c, smoothstep(0., .13,
      u.y) * smoothstep(1., .93, u.y));
    gl_FragColor = vec4(c, 1.); }` }));
fx.addPass(new OutputPass());

// the camera stands in the snow, then rises
// with the first lantern
function look(f) {
  const l = L[0];
  const up = part(f, 78, 140);
  const down = part(f, 32, 74) * (1 - up);
  // slope of the view: the snow, then the sky
  const s = .055 - .40 * down +
    (TILT - .055) * up;
  const d = BACK + .55 * part(f, 32, 78) -
    .55 * part(f, 78, 128) + .45 *
    part(f, 128, 260);
  const y = l.y + .5 - d * (s - .09);
  camera.position.set(0, y, d);
  camera.lookAt(0, y + s * d, 0);
}

export function frame(f) {
  lit = facing = 0;
  time.value = f / 30;
  L.forEach((l, i) => {
    light(l, f); rise(l, f); turn(l, f);
    const go = min(1, l.y);
    const s = l.seed * 60 + f / 30;
    if (!i) l.spin -= 1.15 * (1 -
      part(f, 15, 112));
    place.set([l.x + .10 * go * sin(s * .7),
      l.y + .04 * go * sin(s), l.z], 3 * i);
    state.set([l.spin + .10 * go * sin(s *
      .9) * (i ? 1 : .5), l.on * (1 + (i ?
      .6 * sin(PI * l.k) : 0)), l.seed, .045 *
      go * sin(s * 1.1)], 4 * i);
  });
  for (const a of [POS, ST, IP, IS])
    a.needsUpdate = true;
  look(f);
  gl.setRenderTarget(pool);
  gl.setClearColor(0, 0);
  gl.clear();
  gl.render(ground, none);
  gl.setRenderTarget(null);
  fx.render();
  const all = f >= ALL;
  const done = all ? facing : lit;
  return { lit, facing, done,
    sign: `${done} / 365 ` + (all ?
      `say “${WISH}”` : 'nights lit') };
}
