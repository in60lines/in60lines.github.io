// in60lines #16
// The last four seconds of the year.
import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { ShaderPass } from
  'post/ShaderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';

// what the sky writes at midnight
const SKY = '2027';

const { sin, cos, exp, sqrt, max, min, abs,
  floor, random, PI } = Math;
const ease = (x) => { x = min(1,
  max(0, x)); return x * x * (3 - 2*x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));

export const FRAMES = 238; // 7.9 s
const SEC = 29; // two beats at 124 bpm
const FIRST = 20; // the 3 opens here
const MIDNIGHT = FIRST + 3 * SEC;
const HOLD = MIDNIGHT + 40;
let now = '', speed = 1, lean = 0;

// one second, one number
function count(f) {
  now = clock(f);
  const n = 3 - (f - FIRST) / SEC;
  if (SHOW[n]) digit(n);
}

// all pushed alike: it holds
function midnight(f) {
  now = clock(f);
  if (f === MIDNIGHT) year(SKY);
  finale(f - MIDNIGHT);
}

// now stretch this second
function hold(f) {
  speed *= .955;
  lean = ease((f - HOLD) / 28);
}

function clock(f) {
  const n = (f - FIRST) / SEC;
  if (n >= 3) return '12:00:00';
  return `11:59:${57 + floor(n)}`;
}

// ---- the stars ----
// Every star is thrown once. After that only
// air and gravity move it, so its place at
// any age is one formula (see `where`).
const MAX = 14000;
let t = 0, n = 0; // seconds, stars thrown
const A = { o: 3, r: 3, b: 4, c: 3, s: 4 };
for (const k in A) A[k] =
  { size: A[k], data:
    new Float32Array(MAX * A[k]) };
function star(o, r, look) {
  if (n >= MAX) return;
  const { life = 1.5, k = 2.6, fall = 40,
    color, size = 3, tail = .12,
    glitter = 0, late = 0 } = look;
  const put = (a, v) =>
    A[a].data.set(v, n * A[a].size);
  put('o', o); put('r', r);
  put('b', [t + late, life, k, fall]);
  put('c', color);
  put('s', [size, tail, glitter, random()]);
  n++;
}
const alive = () => { let m = 0;
  const b = A.b.data;
  for (let i = 0; i < n; i++) {
    const a = t - b[4 * i];
    if (a >= 0 && a < b[4 * i + 1]) m++;
  } return m; };

// light that a shell throws on everything
const LIGHTS = 14, lights = [];
function flash(x, y, color, power, last,
  path) { lights.push({ x, y, color, power,
    last, path, born: t }); }

const RED = [1, .035, .06];
const GREEN = [.03, 1, .22];
const BLUE = [.06, .26, 1];
const PINK = [1, .06, .36];
const VIOLET = [.46, .12, 1];
const AQUA = [.03, .62, 1];
const GOLD = [1, .42, .07];
const DIM = [.62, .22, .03];
const CREAM = [1, .62, .19];

// points inside a word: a sheet of stars
const page = document.createElement('canvas')
  .getContext('2d', {
    willReadFrequently: true });
function word(text, tall, wide, gap) {
  const c = page.canvas;
  c.width = 1080; c.height = 600;
  page.font = '800 400px Inter';
  const m = page.measureText(text);
  const k = min(tall / 291,
    wide / m.width);
  page.setTransform(k, 0, 0, k, 540, 300);
  page.textAlign = 'center';
  page.fillText(text, 0, 145);
  const d = page.getImageData(0, 0, 1080,
    600).data;
  const all = []; // long names: finer
  all.fine = min(1, max(.5, k / .85));
  gap *= all.fine;
  let row = 0;
  for (let y = 0; y < 600; y += gap * .87) {
    row++;
    for (let x = row % 2 * gap / 2; x < 1080;
      x += gap) {
      const u = x + (random() - .5) * gap*.3;
      const v = y + (random() - .5) * gap*.3;
      if (d[4 * (floor(v) * 1080 +
        floor(u)) + 3] > 128)
        all.push([u - 540, 300 - v]);
    } }
  return all;
}

// the countdown: number, place, colour
const SHOW = { 4: [728, 352, VIOLET],
  3: [372, 372, RED],
  2: [728, 352, GREEN], 1: [540, 372, BLUE] };
function digit(d) {
  const [x, y, color] = SHOW[d];
  for (const p of word(String(d), 380, 900,
    15)) star([x, y, 0],
    [...p, (random() - .5) * 60], { color,
      size: 3.6 + random(), tail: .16,
      life: 1.05 + .5 * random() ** 2,
      fall: 60, k: 4.2 });
  ring(x, y, 90, 330, color);
  flash(x, y, color, 1, .5);
}
// a loose shell of sparks around it
function ring(x, y, count, reach, color) {
  for (let i = 0; i < count; i++)
    star([x, y, 0], ball(reach *
      (.8 + .5 * random())), { color,
      size: 1.7, tail: .22, glitter: 1,
      life: .5 + .6 * random(), fall: 90 });
}
function ball(r) {
  const a = 2 * PI * random();
  const z = 2 * random() - 1;
  const s = sqrt(1 - z * z);
  return [r * s * cos(a), r * s * sin(a),
    r * z]; }

function year(text) {
  const all = word(text, 300, 890, 11.8);
  for (const p of all)
    star([540, 392, 0], [...p,
      (random() - .5) * 40], { color: CREAM,
      size: (4.3 + random()) * all.fine,
      tail: .13, life: 9, fall: 22, k: 4.4 });
  ring(540, 392, 260, 560, GOLD);
  flash(540, 392, GOLD, 1.2, 3);
}

// after midnight, everything at once
function finale(f) {
  if (f === 20) flower(150, 126, PINK);
  if (f === 27) flower(932, 114, AQUA);
  if (f >= 29 && f <= 37 && f % 2)
    [-1, 1].forEach((s) => mine( // shore
      540 + s * (60 + 50 * (37 - f)), s));
  if (f === 34) willow(540, 330);
}
function mine(x, s) {
  for (let i = 0; i < 46; i++)
    star([x, 832, -300], [
      (random() - .5) * 90 + 34 * s, (.3 +
      .7 * sqrt(random())) * 270, 0], {
      color: GOLD, size: 1.9, tail: .85,
      glitter: .8, life: 9, k: 1.5, fall: 46,
      late: .22 * random() });
  flash(x, 700, GOLD, .10, 5);
}
function flower(x, y, color) {
  for (let i = 0; i < 460; i++)
    star([x, y, -120], ball(i < 110 ? 68 :
      172), { color: i < 110 ? CREAM : color,
      size: 2.7, tail: i < 110 ? .1 : .5,
      life: 9, k: 1.6, fall: 16 });
  flash(x, y, color, .8, 3);
}
function willow(x, y) {
  for (let i = 0; i < 380; i++)
    star([x, y, -260], ball(900 *
      (.93 + .1 * random())), { color: DIM,
      size: 1.9, tail: .42, glitter: 1,
      life: 9, k: 1.3, fall: 150 });
  flash(x, y - 40, GOLD, .7, 4);
}

// rockets: thrown so that they stop exactly
// where and when they have to open
function rocket(x, y, up, from = x) {
  const k = 1.3, q = exp(k * up);
  const fall = (766 - y) /
    ((q - 1) * (1 - 1 / q) / k - up +
    (1 - 1 / q) / k);
  const reach = fall * (q - 1) / k;
  const e = 1 - 1 / q;
  star([from, 766, 0], [(x - from) / e,
    reach, 0], { color: CREAM, size: 4.6,
    tail: .5, k, fall, life: up });
  flash(x, y, GOLD, .3, up, (a) => {
    const w = 1 - exp(-k * a);
    return [from + (x - from) / e * w, 766 -
      reach * w + fall * (a - w / k)]; });
  for (let i = 0; i < 260; i++) {
    const a = up * random();
    const w = 1 - exp(-k * a);
    star([from + (x - from) / e * w, 766 -
      reach * w + fall * (a - w / k), 0],
      [(random() - .5) * 26,
      (random() - .8) * 26, 0], { color:
      GOLD, size: 1.9, tail: .06, k: 3,
      glitter: 1, fall: 70, late: a,
      life: .25 + .55 * random() ** 2 });
  }
}
function rockets(f) {
  if (f === 0) { // the 4 is already open
    t = -.3; digit(4);
    rocket(372, 372, .3 + 21/30, 290);
    t = 0; }
  f -= FIRST; const up = 31 / 30;
  if (f === -2) rocket(728, 352, up, 780);
  if (f === 27) rocket(540, 372, up, 500);
  if (f === 56) for (const s of [-1, 0, 1])
    rocket(540, 392, up, 540 + 210 * s);
}

// ---- drawing ----
const W = innerWidth, H = innerHeight;
const U = W / 1080;
const gl = new THREE.WebGLRenderer(
  { antialias: false });
gl.setSize(W, H);
gl.toneMapping =
  THREE.ACESFilmicToneMapping;
document.body.append(gl.domElement);
const flat = new THREE.OrthographicCamera(
  -1, 1, 1, -1, -1, 1);
const quad = (material) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2), material);
  m.frustumCulled = false;
  return m; };
const uni = { t: { value: 0 },
  f: { value: 0 },
  zoom: { value: 1 } };

// where a star is at age a
const WHERE = `
  uniform float t, zoom, f;
  attribute vec3 o, r, c;
  attribute vec4 b, s;
  varying vec4 tint;
  vec3 where(float a) {
    float e = 1. - exp(-b.z * a);
    vec3 p = r * e;
    p.y -= b.w * (a - e / b.z);
    return vec3(o.x + p.x, o.y - p.y,
      o.z + p.z); }
  vec3 see(vec3 p) { // a little depth
    float d = 1500. / (1500. - p.z);
    p.xy = vec2(540., 420.) +
      (p.xy - vec2(540., 420.)) * d;
    p.xy = vec2(540., 766.) +
      (p.xy - vec2(540., 766.)) * zoom;
    return vec3(p.xy, d); }
  vec4 clip(vec2 p) { return vec4(
    p.x / 540. - 1., 1. - p.y / 581.,
    0., 1.); }
  float rnd(float x) {
    return fract(sin(x * 91.7) * 4375.5); }
  float burn(float a) {
    float u = a / b.y;
    float end = 1. - smoothstep(.55, 1., u);
    float blink = mix(1., .25 + 1.5 *
      rnd(floor(f * .7) + s.w * 71.),
      max(s.z * .8, smoothstep(.45, .8, u)));
    float open = .22 + .78 * (1. -
      exp(-a * 8.));
    return end * blink * open; }`;
const glow = (vertexShader, fragmentShader,
  extra = {}) => new THREE.ShaderMaterial({
  uniforms: uni, vertexShader,
  fragmentShader, transparent: true,
  depthTest: false, depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.AdditiveBlending,
  ...extra });
const attach = (g, Kind) => {
  for (const k in A) {
    const a = new Kind(A[k].data, A[k].size);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, a); } };

// the head of a star: a small hot dot
const heads = new THREE.BufferGeometry();
attach(heads, THREE.BufferAttribute);
heads.setAttribute('position', new THREE
  .BufferAttribute(new Float32Array(MAX * 3),
  3));
const dots = new THREE.Points(heads, glow(`
  ${WHERE}
  void main() {
    float a = t - b.x;
    if (a < 0. || a > b.y) {
      gl_Position = vec4(9.); return; }
    vec3 p = see(where(a));
    gl_Position = clip(p.xy);
    gl_PointSize = s.x * p.z *
      ${(4.6 * U).toFixed(3)};
    float hot = exp(-a * 7.);
    tint = vec4(mix(c, vec3(1., .93, .8),
      hot), burn(a) * (1. + .9 * hot)); }`,
  `varying vec4 tint;
  void main() {
    float d = length(gl_PointCoord - .5) * 2.;
    float core = exp(-d * d * 17.);
    float air = exp(-d * d * 4.) * .15;
    gl_FragColor = vec4((mix(tint.rgb,
      vec3(1., .95, .85), .16) * core
      * 2.1 + tint.rgb
      * air) * tint.a, 1.); }`));

// its tail: where it was a moment ago
const STEPS = 9;
const tails = new THREE
  .InstancedBufferGeometry();
const strip = [], index = [];
for (let i = 0; i <= STEPS; i++) {
  strip.push(i / STEPS, -1, 0,
    i / STEPS, 1, 0);
  if (i < STEPS) index.push(2*i, 2*i + 1,
    2*i + 2, 2*i + 2, 2*i + 1, 2*i + 3); }
tails.setAttribute('position', new THREE
  .Float32BufferAttribute(strip, 3));
tails.setIndex(index);
attach(tails, THREE.InstancedBufferAttribute);
const lines = new THREE.Mesh(tails, glow(`
  ${WHERE}
  varying float side;
  void main() {
    float a = t - b.x;
    float back = position.x;
    float u = a - back * s.y;
    if (a < 0. || a > b.y || a < .001) {
      gl_Position = vec4(9.); return; }
    u = max(0., u);
    vec3 p = see(where(u));
    vec2 q = see(where(u + .012)).xy - p.xy;
    vec2 side2 = normalize(vec2(-q.y, q.x) +
      1e-5);
    side = position.y;
    p.xy += side2 * side * s.x * p.z * .62 *
      (1. - .45 * back);
    gl_Position = clip(p.xy);
    float spark = mix(1., .15 + 1.7 *
      rnd(floor(back * 9.) + s.w * 37. +
      floor(f * .4)), s.z * .75);
    tint = vec4(mix(c, vec3(1., .85, .6),
      .5 * exp(-a * 6.)), burn(a) * spark *
      pow(1. - back, 1.5) * .62); }`,
  `varying vec4 tint; varying float side;
  void main() { gl_FragColor = vec4(tint.rgb
    * tint.a * (1. - side * side), 1.); }`));
for (const m of [dots, lines]) {
  m.frustumCulled = false;
  m.renderOrder = 1; }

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

// night sky, smoke and the far shore
const night = { t: uni.t, zoom: uni.zoom,
  spot: { value: Array.from({ length: LIGHTS
    }, () => new THREE.Vector4()) },
  hue: { value: Array.from({ length: LIGHTS
    }, () => new THREE.Vector3()) } };
const sky = quad(new THREE.ShaderMaterial({
  uniforms: night, depthTest: false,
  vertexShader: `varying vec2 p;
  void main() { p = vec2(uv.x * 1080.,
    (1. - uv.y) * 1162.);
    gl_Position = vec4(position.xy, 0.,
    1.); }`,
  fragmentShader: `varying vec2 p;
  uniform float t, zoom;
  uniform vec4 spot[${LIGHTS}];
  uniform vec3 hue[${LIGHTS}]; ${NOISE}
  void main() {
    vec2 q = vec2(540., 766.) +
      (p - vec2(540., 766.)) / zoom;
    float up = clamp((766. - q.y) / 766.,
      0., 1.);
    vec3 c = mix(vec3(.010, .014, .036),
      vec3(.0024, .0032, .012),
      pow(up, .6));
    c += vec3(.020, .012, .010) *
      exp(-up * 9.);
    // stars that were always there
    vec2 g = q / 27.;
    vec2 id = floor(g);
    float big = pow(hash(id + 3.), 14.);
    vec2 d = fract(g) - .2 - .6 * vec2(
      hash(id), hash(id + 7.));
    c += vec3(.8, .9, 1.1) * big * .5 *
      exp(-dot(d, d) * 260.) * up;
    // smoke, lit by whatever burns
    vec2 w = q / 330. + vec2(t * .035, 0.);
    float s = fbm(w * 1.7 + 1.3 *
      fbm(w * 2.1 + 4.));
    s = smoothstep(.36, .82, s);
    vec3 far = vec3(0.);
    for (int i = 0; i < ${LIGHTS}; i++) {
      if (spot[i].w <= 0.) continue;
      vec2 e = q - spot[i].xy;
      float r2 = dot(e, e) /
        (spot[i].z * spot[i].z);
      c += hue[i] * spot[i].w *
        (s * .13 * exp(-r2 * 1.3) +
        .009 / (1. + 2.5 * r2));
      far += hue[i] * spot[i].w /
        (1. + r2 * .5); }
    // the far shore and its windows
    float hill = 766. - 34. - 44. * fbm(
      vec2(q.x / 210., 2.)) - 7. *
      noise(vec2(q.x / 15., 5.));
    float land = smoothstep(hill, hill + 2.,
      q.y);
    c = mix(c, vec3(.0022, .0026, .006) +
      far * .010 * smoothstep(766., hill,
      q.y), land);
    vec2 v = vec2(q.x / 13., q.y / 9.);
    vec2 room = floor(v);
    float on = step(.80, hash(room + 11.)) *
      smoothstep(724., 750., q.y);
    vec2 z = (fract(v) - .5) * vec2(13., 9.);
    c += on * land * exp(-dot(z, z) * .32) *
      mix(vec3(1., .55, .20), vec3(1., .82,
      .55), hash(room)) * (.35 + .6 *
      hash(room + 5.));
    gl_FragColor = vec4(c, 1.);
  }` }));
const scene = new THREE.Scene().add(
  sky, lines, dots);
const far = new THREE.WebGLRenderTarget(W, H,
  { type: THREE.HalfFloatType,
    depthBuffer: false });

// the water, the pier and the two of them
const near = new ShaderPass(
  new THREE.ShaderMaterial({
  uniforms: { tDiffuse: { value: null },
    far: { value: far.texture }, t: uni.t,
    f: uni.f, lean: { value: 0 },
    shine: { value: new THREE.Vector3() } },
  vertexShader: `varying vec2 p;
  void main() { p = vec2(uv.x * 1080.,
    (1. - uv.y) * 1162.);
    gl_Position = vec4(position.xy, 0.,
    1.); }`,
  fragmentShader: `varying vec2 p;
  uniform sampler2D far;
  uniform float t, f, lean;
  uniform vec3 shine; ${NOISE}
  vec3 at(vec2 q) { return texture2D(far,
    vec2(q.x / 1080., 1. - q.y / 1162.))
    .rgb; }
  float box(vec2 q, vec2 b, float r) {
    q = abs(q) - b + r;
    return length(max(q, 0.)) +
      min(max(q.x, q.y), 0.) - r; }
  float join(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.) / k;
    return min(a, b) - h * h * k * .25; }
  vec2 turn(vec2 q, float a) { float c =
    cos(a), s = sin(a);
    return vec2(c * q.x + s * q.y,
      c * q.y - s * q.x); }
  // someone sitting, seen from behind
  float body(vec2 q, float tilt, float hat) {
    float s = abs(q.x);
    float d = box(q - vec2(0., -36.),
      vec2(38., 48.), 18.); // back
    d = join(d, length(vec2(s, q.y) -
      vec2(33., -66.)) - 19., 22.);
    vec2 arm = turn(vec2(s, q.y) -
      vec2(45., -40.), .15);
    d = join(d, box(arm, vec2(11., 36.),
      11.), 14.);
    d = join(d, box(q - vec2(0., -4.),
      vec2(47., 14.), 12.), 14.);
    vec2 h = turn(q - vec2(0., -84.), tilt);
    d = join(d, box(h, vec2(11., 14.), 6.),
      18.); // neck
    float head = length((h - vec2(0., -30.))
      * vec2(1.1, .95)) - 22.5;
    head = join(head, box(h - vec2(0.,
      -39.), vec2(21.5, 12.), 12.), 9.);
    head = join(head, box(h - vec2(0.,
      -31.), vec2(23.5, 5.), 4.), 2.);
    if (hat > .5) head = min(head,
      length(h - vec2(0., -60.)) - 9.5);
    else { // a scarf
      d = join(d, box(h - vec2(0., -5.),
        vec2(21., 8.), 8.), 3.); }
    return min(d, head); }
  void main() {
    vec3 c = at(p);
    if (p.y > 766.) { // still water
      float d = (p.y - 766.) / 396.;
      float calm = 1.5 + 30. * d;
      vec2 w = vec2(p.x / (26. + 150. * d),
        (p.y - 766.) / (2.2 + 17. * d));
      float a = fbm(w + vec2(0., f * .03));
      float b = noise(w * vec2(.6, 1.6) -
        vec2(f * .017, 4.));
      c = vec3(0.);
      for (int i = 0; i < 9; i++) {
        float k = float(i) / 8. - .5;
        vec2 q = vec2(p.x + (a - .47) *
          calm * 3.2, 766. - 950. * d +
          k * (12. + 190. * d) +
          (b - .5) * calm * 3.);
        c += at(vec2(q.x, min(q.y, 765.)));
      }
      c = c / 9. * (.72 - .25 * d) * (.55 +
        .9 * smoothstep(.3, .7, b));
      c += vec3(.0016, .003, .008) +
        shine * .010 * b;
      c += shine * .05 * exp(-d * 60.);
    }
    // the pier
    float edge = 957.;
    float deep = (p.y - edge) / 205.;
    float half1 = 300. + 330. * max(deep,
      0.);
    if (p.y > edge && abs(p.x - 540.) <
      half1) {
      float z = 1. / (1. - .62 * deep);
      float u = (p.x - 540.) / half1;
      float plank = fract(u * 6.5 + .5);
      float id = floor(u * 6.5 + .5);
      float seam = smoothstep(0., .035,
        plank) * smoothstep(1., .965,
        plank);
      float wood = fbm(vec2(u * 90. +
        id * 7., z * 5.));
      vec3 lit = vec3(.0040, .0044, .0072)
        + shine * vec3(.030, .026, .024) *
        exp(-deep * 2.6);
      c = lit * (.45 + 1.1 * wood) *
        (.12 + .88 * seam) * (.8 + .4 *
        hash(vec2(id, 3.)));
      c += shine * .13 * exp(-(p.y - edge) *
        .55);
      // their shadows fall towards us
      float sh = exp(-pow((p.x - 540.) /
        (105. + 60. * deep), 4.)) *
        exp(-deep * 2.2);
      c *= 1. - .75 * sh;
    }
    // you and me
    float br = sin(f * .09) * .8;
    vec2 q = (p - vec2(482., 966.)) /
      1.2;
    float one = body(q - vec2(0., br),
      -.10 * lean, 0.) * 1.2;
    vec2 k = turn(p - vec2(600. - 4. * lean,
      966.), -.02 - .11 * lean) / 1.06;
    float two = body(k + vec2(0., br),
      -.36 * lean, 1.) * 1.06;
    one = max(one, p.y - 969.);
    two = max(two, p.y - 969.);
    float d = min(one, two);
    float in1 = 1. - smoothstep(-.8, .8, d);
    float rim = exp(-abs(d) * .55) *
      (.35 + .65 * smoothstep(960., 850.,
      p.y)) + .05 * exp(d * .09);
    vec3 coat = (two < one ?
      vec3(.0075, .0016, .0020) :
      vec3(.0014, .0030, .0062)) *
      (.5 + .5 * length(shine));
    c = mix(c, coat + shine * rim * .5,
      in1);
    // the night ends where the code begins
    c = mix(c, vec3(.0033, .0030, .0052),
      smoothstep(1076., 1158., p.y));
    gl_FragColor = vec4(c, 1.);
  }` }));
const fx = new EffectComposer(gl,
  new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType }));
fx.addPass(near);
const halo = new UnrealBloomPass(
  new THREE.Vector2(W, H), .34, .7, .5);
fx.addPass(halo);
fx.addPass(new OutputPass());

// the words on the pier
const sheet = document.createElement(
  'canvas');
sheet.width = W; sheet.height = H;
const ink = sheet.getContext('2d');
const words = new THREE.CanvasTexture(sheet);
words.colorSpace = THREE.SRGBColorSpace;
const glass = new THREE.Scene().add(quad(
  new THREE.MeshBasicMaterial({
  map: words, transparent: true,
  toneMapped: false, depthTest: false })));
function talk(f) {
  ink.setTransform(U, 0, 0, U, 0, 0);
  ink.clearRect(0, 0, 1080, 1162);
  ink.shadowColor = 'rgba(3,4,10,.9)';
  ink.shadowBlur = 14 * U;
  ink.textAlign = 'left';
  const line = (s, y, px, tone, x) => {
    ink.font = `600 ${px}px Inter`;
    const w = ink.measureText(s).width;
    ink.fillStyle = tone;
    ink.fillText(s, x ?? 540 - w / 2, y);
    return w; };
  // digits of equal width: no jumping clock
  const done = f >= MIDNIGHT;
  const beat = exp(-((f - FIRST + SEC) %
    SEC) / 5) *
    (f <= MIDNIGHT + 9 ? 1 : 0);
  ink.font = '600 58px Inter';
  const step = ink.measureText('0').width;
  const dot = ink.measureText(':').width;
  let x = 540 - (6 * step + 2 * dot) / 2;
  for (const s of now) {
    const w = s === ':' ? dot : step;
    ink.font = '600 58px Inter';
    line(s, 1036, 58, done ? '#ffdf9c' :
      beat > .3 ? '#ffffff' : '#c9cfe2',
      x + (w - ink.measureText(s).width)/2);
    x += w; }
  const say = ['new year,', ' same us.'];
  ink.font = '600 68px Inter';
  const [a, b] = say.map((s) =>
    ink.measureText(s).width);
  const go = part(f, MIDNIGHT + 8,
    MIDNIGHT + 20);
  const left = 540 - (a + b * go) / 2;
  line(say[0], 1112, 68, '#f6f4ee', left);
  ink.globalAlpha = part(f, MIDNIGHT + 14,
    MIDNIGHT + 24);
  line(say[1], 1112, 68, '#ffdf9c',
    left + a);
  ink.globalAlpha = 1;
  words.needsUpdate = true;
}

function draw(f) {
  uni.t.value = t;
  uni.zoom.value = 1.07 - .07 *
    part(f, -20, MIDNIGHT + 60);
  const shine = near.uniforms.shine.value
    .set(0, 0, 0);
  const lit = lights.map((l) => {
    const a = t - l.born;
    if (l.path) { const [x, y] = l.path(a);
      return { ...l, x, y, now: a < l.last ?
        l.power : 0 }; }
    return { ...l, now: l.power * (
      1.1 * exp(-a / .10) + .4 *
      exp(-a / l.last)) * (1 - exp(-a * 90
      - .5)) }; })
    .sort((a, b) => b.now - a.now);
  for (let i = 0; i < LIGHTS; i++) {
    const l = lit[i];
    const s = night.spot.value[i];
    if (!l) { s.w = 0; continue; }
    s.set(l.x, l.y, 330, l.now);
    night.hue.value[i].set(...l.color);
  }
  for (const l of lit) shine.add(
    new THREE.Vector3(...l.color)
    .multiplyScalar(l.now * .8));
  shine.addScalar(.07);
  uni.f.value = f;
  near.uniforms.lean.value = lean;
  for (const g of [heads, tails]) {
    for (const k in A)
      g.attributes[k].needsUpdate = true; }
  heads.setDrawRange(0, n);
  tails.instanceCount = n;
  gl.setRenderTarget(far);
  gl.render(scene, flat);
  gl.setRenderTarget(null);
  fx.render();
  talk(f);
  gl.autoClear = false;
  gl.render(glass, flat);
  gl.autoClear = true;
}

export function frame(f) {
  rockets(f);
  if (f < MIDNIGHT) count(f);
  else midnight(f);
  if (f >= HOLD) hold(f);
  draw(f);
  const stars = alive();
  t += speed / 30;
  return { now, stars, speed };
}
