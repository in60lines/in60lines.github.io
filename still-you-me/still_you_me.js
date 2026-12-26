// in60lines
// Two cursors, one page, the last minute of
// the year. The names go here:
const ME = 'me';
const YOU = 'you';

import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { ShaderPass } from
  'post/ShaderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';

const { sin, cos, exp, sqrt, max, min, abs,
  ceil, floor, random, hypot, PI } = Math;
const clamp = (x) => min(1, max(0, x));
const ease = (x) => { x = clamp(x);
  return x * x * (3 - 2 * x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;

export const FRAMES = 237; // 7.9 s
const MIDNIGHT = 165; // 5.5 s: the beat

// ---- what they do to the page ----
// line, text, first key, frames per key,
// and when it is erased (from the end)
const KEYS = [
  [0, 'new year,', -99, 0],
  [1, 'new', -1, 4, 84, 4], // pink
  [2, 'again?', 45, 3, 123, 2], // blue
  [1, 'still', 102, 3], // blue, softer
];
const PLUS = 147;

// ---- the page, in pixels of 1080 x 1920 --
const SIZE = 160, LEFT = 84;
const BASE = [625, 860, 1095];
const FONT = '800 150px Inter', EM = 150;
const pen = document.createElement('canvas')
  .getContext('2d', {
    willReadFrequently: true });
const wide = (s, font = FONT) => {
  pen.font = font;
  return pen.measureText(s).width / EM; };

// Any ink becomes a map of distances to its
// own edge. One small picture then gives
// sharp letters, bevels and soft shadows.
const RIM = 42, sheets = {};
function ink(text, font = FONT) {
  const key = text + font;
  if (sheets[key]) return sheets[key];
  const w = ceil(wide(text, font) * EM) +
    2 * RIM, h = ceil(EM * 1.1) + 2 * RIM;
  pen.canvas.width = w;
  pen.canvas.height = h;
  pen.font = font;
  if (text === '^') arrow();
  else pen.fillText(text, RIM, RIM +
    EM * .8);
  const a = pen.getImageData(0, 0, w, h)
    .data;
  const far = 1e6, n = w * h;
  const out = new Float32Array(n);
  const into = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = a[4 * i + 3] / 255;
    out[i] = v === 1 ? 0 : v === 0 ? far :
      max(0, .5 - v) ** 2;
    into[i] = v === 1 ? far : v === 0 ? 0 :
      max(0, v - .5) ** 2; }
  reach(out, w, h); reach(into, w, h);
  const d = new Uint16Array(n);
  for (let i = 0; i < n; i++)
    d[i] = THREE.DataUtils.toHalfFloat(
      (sqrt(into[i]) - sqrt(out[i])) / EM);
  const map = new THREE.DataTexture(d, w, h,
    THREE.RedFormat, THREE.HalfFloatType);
  map.minFilter = map.magFilter =
    THREE.LinearFilter;
  map.flipY = true; map.needsUpdate = true;
  return sheets[key] = { map, w: w / EM,
    h: h / EM };
}
function arrow() { // a mouse pointer
  pen.beginPath();
  for (const [x, y] of [[0, 0], [0, 92],
    [24, 70], [66, 66]])
    pen.lineTo(RIM + 12 + x, RIM + 12 + y);
  pen.closePath();
  pen.lineJoin = 'round';
  pen.lineWidth = 18;
  pen.fill(); pen.stroke();
}
// squared distance, one row at a time
// (Felzenszwalb and Huttenlocher)
function reach(g, w, h) {
  const line = (at, step, n) => {
    const q = Array.from({ length: n },
      (_, i) => g[at + i * step]);
    const v = [0], z = [-1e9];
    for (let i = 1; i < n; i++) {
      let s; // where parabola i takes over
      for (;;) { const k = v.at(-1);
        s = (q[i] - q[k] + i * i - k * k) /
          (i - k) / 2;
        if (s > z.at(-1)) break;
        v.pop(); z.pop(); }
      v.push(i); z.push(s); }
    for (let i = 0, k = 0; i < n; i++) {
      while (z[k + 1] < i) k++;
      g[at + i * step] = q[v[k]] +
        (i - v[k]) ** 2; } };
  for (let x = 0; x < w; x++) line(x, w, h);
  for (let y = 0; y < h; y++)
    line(y * w, 1, w);
}

// ---- light and paint ----
const rgb = (s) => new THREE.Color(s);
const PINK = rgb('#ff2470');
const BLUE = rgb('#1268ff');
const SAD = rgb('#5b4a5c');
const PAPER = rgb('#f6f2ea');
const lamp = () => ({ value:
  new THREE.Vector4(0, 0, 1, 0) });
const uni = { pink: lamp(), blue: lamp(),
  pinkC: { value: PINK.clone() },
  blueC: { value: BLUE }, dawn: { value: 0 },
  ring: lamp(), f: { value: 0 } };
const LIT = `
  uniform vec4 pink, blue, ring;
  uniform vec3 pinkC, blueC;
  uniform float dawn, f;
  varying vec2 uv0; varying vec3 at;
  float hash(vec2 p) { p = fract(p *
    vec2(123.34, 456.21)); p += dot(p, p +
    45.32); return fract(p.x * p.y); }
  vec3 near(vec4 l, vec3 c, float r) {
    vec2 d = (at.xy - l.xy) / r;
    return c * l.w / (1. + dot(d, d) * 3.)
      ; }
  vec3 bump(vec3 paint, vec2 slope,
    float gloss, float spill) {
    vec3 n = normalize(vec3(-slope, 1.));
    vec3 k = normalize(vec3(-.45, .8, .75));
    vec3 c = paint * (.50 + .56 *
      max(0., dot(n, k)));
    for (int i = 0; i < 2; i++) {
      vec4 l = i == 0 ? pink : blue;
      vec3 hue = i == 0 ? pinkC : blueC;
      vec3 d = vec3(l.xy - at.xy, 120.);
      float far = length(d) / 260.;
      c += hue * l.w * max(0., dot(n,
        d / length(d)) - .25) * spill /
        (1. + far * far); }
    vec3 h = normalize(k + vec3(0., 0., 1.));
    return c + gloss * pow(max(0.,
      dot(n, h)), 60.); }`;
const VERT = `varying vec2 uv0;
  varying vec3 at;
  void main() { uv0 = uv;
    vec4 w = modelMatrix * vec4(position,
      1.); at = w.xyz;
    gl_Position = projectionMatrix *
      viewMatrix * w; }`;
const paint = (body, own = {}, more = {}) =>
  new THREE.ShaderMaterial({
    uniforms: { ...uni, ...own },
    vertexShader: VERT, fragmentShader:
      LIT + body, transparent: true,
    depthTest: false, depthWrite: false,
    ...more });
const PLANE = new THREE.PlaneGeometry(1, 1);
let layer = 0;
const flat = (material, order, parent) => {
  const m = new THREE.Mesh(PLANE, material);
  m.renderOrder = order;
  parent.add(m);
  return m; };

const world = new THREE.Scene();
const sheet = new THREE.Group();
world.add(sheet);
// 1080 x 1920 page pixels -> the scene
const put = (m, x, y, z = 0) =>
  m.position.set(x - 540, 960 - y, z);

// the night behind the page
const sky = flat(paint(`void main() {
  vec2 p = uv0;
  vec3 c = mix(vec3(.0035, .0035, .010),
    vec3(.010, .009, .026), p.y);
  float a = sin(p.x * 5. + f * .012 +
    sin(p.y * 4. + f * .017) * 1.3);
  float b = sin(p.x * 3.4 - f * .010 + 2. +
    sin(p.y * 5. - f * .013) * 1.5);
  vec2 q = (p - vec2(.5, .58)) *
    vec2(1., 1.5);
  float halo = exp(-dot(q, q) * 4.2);
  c += halo * (pinkC * (.5 + .5 * a) +
    blueC * (.5 + .5 * b)) *
    (.018 + .12 * dawn);
  c += halo * dawn * .05 *
    vec3(1., .45, .12);
  c += (hash(p * 971. + f) - .5) * .0016;
  gl_FragColor = vec4(c, 1.); }`), 0, world);
sky.scale.set(2600, 3600, 1);
sky.position.z = -500;

// the page itself
const PW = 996, PH = 1030, PY = 775;
const page = flat(paint(`
  float box(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.)) +
      min(max(q.x, q.y), 0.) - r; }
  void main() {
    vec2 p = (uv0 - .5) * vec2(1236., 1270.);
    vec2 half1 = vec2(${PW / 2}., ${PH / 2}.);
    float d = box(p, half1, 46.);
    float soft = box(p + vec2(0., 34.),
      half1, 60.);
    float shade = .75 * smoothstep(90., -50.,
      soft);
    vec3 c = mix(vec3(.0098, .0092, .0200),
      vec3(.0180, .0168, .0350),
      uv0.y);
    c = mix(c, c * 1.7 + vec3(.012, .004,
      .010), dawn);
    c += near(pink, pinkC, 210.) * .30 +
      near(blue, blueC, 210.) * .26;
    // ruled lines, one under each row
    float top = half1.y - p.y;
    float row = mod(top - 388. + 117.5, 235.)
      - 117.5;
    float rule = smoothstep(1.6, .4,
      abs(row)) * step(250., top) *
      step(abs(p.x), half1.x - 44.);
    c += rule * (vec3(.022, .022, .040) +
      near(pink, pinkC, 260.) * .25 +
      near(blue, blueC, 260.) * .25);
    float bar = smoothstep(1.6, .4,
      abs(top - 124.));
    c += bar * vec3(.022, .022, .040);
    c *= mix(1., .82, step(top, 124.));
    // the beat runs through the paper
    float r = length(at.xy - ring.xy);
    float wave = exp(-pow((r - ring.z) /
      (50. + ring.z * .12), 2.));
    c += wave * ring.w * (pinkC * .5 +
      vec3(1., .5, .2) * .35);
    float rim = smoothstep(3.4, .6, abs(d +
      1.8)) * (.35 + .65 * uv0.y);
    c += rim * (vec3(.055, .053, .085) +
      .10 * dawn * (pinkC + blueC));
    c += (hash(p * .731 + f) - .5) * .0022;
    float in1 = 1. - smoothstep(-.8, .8, d);
    gl_FragColor = vec4(c * in1, mix(shade,
      1., in1)); }`, {}, { premultipliedAlpha:
    true }), 1, sheet);
page.scale.set(1236, 1270, 1);
put(page, 540, PY, -2);

// ---- letters ----
const SHADOW = `uniform sampler2D map;
  uniform float show, blur;
  void main() {
    float d = texture2D(map, uv0).r;
    float a = smoothstep(-blur, blur * .55,
      d);
    gl_FragColor = vec4(0., 0., .004,
      a * show); }`;
const LETTER = `uniform sampler2D map;
  uniform vec3 tone; uniform vec2 px;
  uniform float show;
  void main() {
    float d = texture2D(map, uv0).r;
    vec2 e = 1.5 / px;
    vec2 g = vec2(
      texture2D(map, uv0 + vec2(e.x, 0.)).r -
      texture2D(map, uv0 - vec2(e.x, 0.)).r,
      texture2D(map, uv0 + vec2(0., e.y)).r -
      texture2D(map, uv0 - vec2(0., e.y)).r)
      * ${EM / 3}.;
    float up = 1. - clamp(d / .05, 0., 1.);
    vec3 c = bump(tone, -g * up * 1.5, .06,
      .5);
    float aa = max(.002,
      fwidth(d) * .75);
    gl_FragColor = vec4(c, show *
      smoothstep(-aa, aa, d)); }`;
function glyph(text, tone, parent, order,
  font) {
  const s = ink(text, font);
  const own = { map: { value: s.map },
    show: { value: 1 }, blur: { value: .13 },
    tone: { value: tone }, px: { value:
      new THREE.Vector2(s.w * EM, s.h * EM)
    } };
  const g = new THREE.Group();
  const dark = flat(paint(SHADOW, own),
    order - 10, g);
  const face = flat(paint(LETTER, own),
    order, g);
  for (const m of [dark, face])
    m.scale.set(s.w, s.h, 1);
  dark.position.set(.02, -.055, 0);
  parent.add(g);
  g.own = own; g.dark = dark;
  // from the pen's start to the middle
  g.dx = s.w / 2 - RIM / EM;
  g.dy = s.h / 2 - RIM / EM - .8;
  return g; }
// x, y: where the pen stands on the line
function place(g, x, y, size, pop = 1) {
  g.scale.setScalar(size * pop);
  put(g, x + g.dx * size, y + g.dy * size +
    .27 * size * (1 - pop));
}

const letters = [];
for (const [row, text, born, step, gone = 1e9,
  back = 0] of KEYS)
  [...text].forEach((c, i) => {
    if (c === ' ') return;
    const end = text.length - 1 - i;
    letters.push({ c, row, i, text,
      x: LEFT + SIZE * wide(text.slice(0, i)),
      born: born + i * step,
      gone: gone + end * back,
      g: glyph(c, PAPER, sheet, 30) }); });

// ---- the two of them ----
const PAD = .19, TALL = 1.2;
function person(name, color, order) {
  const s = ink(name);
  const w = wide(name) + 2 * PAD;
  const own = { map: { value: s.map },
    paintC: { value: color.clone() },
    box: { value: new THREE.Vector2(w, TALL)
    }, word: { value: new THREE.Vector2(s.w,
      s.h) }, drop: { value: 0 },
    show: { value: 1 } };
  const g = new THREE.Group();
  const HEAD = `uniform sampler2D map;
    uniform vec3 paintC; uniform vec2 box,
      word; uniform float drop, show;
    float pill(vec2 p, vec2 b) {
      float r = .40;
      vec2 q = abs(p) - b * .5 + r;
      return r - length(max(q, 0.)) -
        min(max(q.x, q.y), 0.); }`;
  const dark = flat(paint(`${HEAD}
    void main() {
      vec2 p = (uv0 - .5) * (box + 1.);
      float b = .16 + .35 * drop;
      float d = pill(p, box);
      gl_FragColor = vec4(0., 0., .004,
        show * (.72 - .35 * drop) *
        smoothstep(-b, b * .6, d)); }`, own),
    order - 20, g);
  const face = flat(paint(`${HEAD}
    void main() {
      vec2 p = (uv0 - .5) * (box + 1.);
      float d = pill(p, box), h = .004;
      vec2 g = vec2(pill(p + vec2(h, 0.),
        box) - pill(p - vec2(h, 0.), box),
        pill(p + vec2(0., h), box) -
        pill(p - vec2(0., h), box)) / h / 2.;
      float up = 1. - clamp(d / .17, 0., 1.);
      vec3 body = paintC * (.86 + .30 *
        smoothstep(-.6, .6, p.y));
      vec3 c = bump(body, -g * up * up * 1.3,
        .30, .0);
      // a window reflected near the top
      float shine = smoothstep(.05, .075, d)
        * smoothstep(.155, .125, d) *
        smoothstep(.1, .5, p.y);
      c += shine * .16;
      // the name, pressed into it
      vec2 q = p / word + .5;
      q.y += ${((EM * .55 - EM * .53) / EM)
    .toFixed(3)} / word.y;
      float t = texture2D(map, q).r;
      if (q.x < 0. || q.x > 1. || q.y < 0. ||
        q.y > 1.) t = -1.;
      float low = texture2D(map, q +
        vec2(-.012, .03) / word).r;
      c *= 1. - .34 * smoothstep(-.05, .03,
        low);
      float aa = max(.002,
        fwidth(t) * .75);
      c = mix(c, vec3(1., .985, .96),
        smoothstep(-aa, aa, t));
      aa = max(.002, fwidth(d) * .75);
      gl_FragColor = vec4(c, show *
        smoothstep(-aa, aa, d)); }`, own),
    order, g);
  for (const m of [dark, face])
    m.scale.set(w + 1, TALL + 1, 1);
  sheet.add(g);
  const tip = glyph('^', color.clone(),
    sheet, order);
  const bar = flat(paint(`uniform vec3 paintC;
    uniform float show; void main() {
    vec2 p = abs(uv0 - .5) * 2.;
    float a = smoothstep(1., .5, p.x);
    gl_FragColor = vec4(paintC * 1.25, a *
      show * smoothstep(1., .97, p.y)); }`, {
    paintC: own.paintC, show: { value: 0 } }),
    order - 2, sheet);
  return { g, w, own, tip, bar, dark, color };
}
const me = person(ME, PINK, 60);
const you = person(YOU, BLUE, 50);

// line three: you + me, always fits
const GAP = .15, CROSS = wide('+');
const FULL = you.w + me.w + CROSS + 2 * GAP;
const K = min(1, 820 / (FULL * SIZE));
const S3 = SIZE * K;
const MID = BASE[2] - .27 * SIZE;
const youX = LEFT + you.w * S3 / 2;
const plusX = LEFT + (you.w + GAP) * S3;
const meX = plusX + (CROSS + GAP + me.w / 2)
  * S3;
const plus = glyph('+', PAPER, sheet, 30);
// line two: new me
const newX = LEFT + SIZE * wide('new ');
const S2 = min(SIZE, (950 - newX) / me.w);
const newMe = newX + me.w * S2 / 2;
const TAG = 74; // letters on a small tag

// a value that moves from key to key
function track(f, keys) {
  let [t0, v] = keys[0];
  for (const [t, to, how = ease] of keys) {
    if (f >= t) { t0 = t; v = to; continue; }
    return mix(v, to, how((f - t0) /
      (t - t0))); }
  return v; }
const out = (x) => 1 - (1 - x) ** 3;
const over = (x) => 1 + 2.7 * (x - 1) ** 3 +
  1.7 * (x - 1) ** 2;
const line = (x) => x;
const hop = (f, a, b, high) => f > a && f < b
  ? high * 4 * (f - a) * (b - f) /
    (b - a) ** 2 : 0;
// squash that rings out after a landing
const land = (f, at, deep, slow = 5) =>
  f < at ? 0 : deep * exp(-(f - at) / slow) *
    cos((f - at) * .95);

// the end of a row, as typed so far
function caret(f, text, row) {
  let x = LEFT;
  for (const l of letters)
    if (l.text === text && l.row === row &&
      f >= l.born && f < l.gone)
      x = max(x, LEFT + SIZE * wide(
        text.slice(0, l.i + 1)) + 6);
  return x; }
// a small tag hangs from its pointer
const hang = (p, x, y, side = 0) => ({ x: x +
  mix(34, 66, side) + p.w * TAG / 2, y: y +
  mix(46, -58, side) + TALL * TAG / 2 });

function pink(f) {
  const s = { size: TAG, rot: 0, sq: 0,
    lift: 0, sad: 0, tip: 1, bar: 0 };
  const write = caret(f, 'new', 1) +
    (f < 84 ? part(f, 8, 12) * 40 : 0);
  const from = hang(me, write + 95 *
    part(f, 60, 62), BASE[1] + 8,
    part(f, 60, 62));
  s.px = write; s.py = BASE[1] + 8;
  s.barX = write; s.row = 1;
  s.bar = f < 14 || f > 82 && f < 97 ? 1 : 0;
  const word = BASE[1] - .27 * SIZE;
  // 1: its own name jumps into the line
  const k = part(f, 14, 24);
  s.x = mix(from.x, newMe, k);
  s.y = mix(from.y, word, k) -
    hop(f, 14, 25, 96) - hop(f, 25, 35, 52) -
    hop(f, 35, 42, 20);
  s.size = track(f, [[14, TAG], [25, S2,
    over]]);
  s.sq = land(f, 25, .20, 3) + land(f, 35,
    .12, 3) + land(f, 42, .06, 3);
  s.tip = 1 - part(f, 13, 17);
  // 2: "again?" and all the air goes out
  s.sad = part(f, 62, 80);
  s.rot = -.13 * part(f, 64, 76);
  s.sq += .16 * part(f, 66, 78);
  s.y += 16 * part(f, 66, 78);
  // 3: takes it back, sits down over there
  const b = part(f, 78, 85);
  if (b > 0) {
    s.x = mix(s.x, from.x, b);
    s.y = mix(s.y, from.y, b);
    s.size = mix(s.size, TAG, b);
    s.rot *= 1 - b; s.sq *= 1 - b;
    s.tip = b; }
  const c = part(f, 95, 108);
  const seat = BASE[1] - TALL * TAG / 2 - 4;
  if (c > 0) {
    s.x = mix(s.x, 838, c);
    s.y = mix(s.y, seat, c);
    s.rot = -.30 * c;
    s.tip = 1 - part(f, 96, 101); }
  // 4: s-t-i-l-l. wait.
  const ear = part(f, 111, 122);
  s.rot *= 1 - .75 * ear -
    .25 * part(f, 138, 146);
  s.y -= hop(f, 113, 121, 14) +
    hop(f, 139, 147, 26);
  s.sad -= .45 * ear + .55 *
    part(f, 136, 148);
  s.sq += .34 * part(f, 147, 154) *
    (1 - part(f, 154, 156));
  // 5: jump
  const j = clamp((f - 155) / 10);
  if (j > 0) {
    s.x = mix(838, meX, j);
    s.y = mix(seat, MID, j * j) -
      330 * 4 * j * (1 - j);
    s.size = mix(TAG, S3, out(j));
    s.lift = 4 * j * (1 - j);
    s.rot = -.45 * sin(j * PI) * (1 - j) +
      .30 * sin(j * PI);
    s.sq = j < 1 ? -.20 * sin(j * PI) :
      land(f, MIDNIGHT, .34, 5); }
  return s; }

function blue(f) {
  const s = { size: TAG, rot: 0, sq: 0,
    lift: 0, sad: 0, tip: 1, bar: 0 };
  const three = caret(f, 'again?', 2);
  const two = caret(f, 'still', 1);
  const low = BASE[2] + 8, mid = BASE[1] + 8;
  // in from the right, on a curve
  const k = out(clamp((f - 10) / 31));
  let x = mix(1240, three, k);
  let y = mix(1000, low, k) - 250 *
    sin(k * PI) * (1 - k * .5);
  s.rot = -.25 * sin(k * PI);
  s.bar = f > 40 && f < 86 || f > 100 &&
    f < 118 || f > 121 && f < 137 ? 1 : 0;
  s.barX = three; s.row = 2;
  // proud of that one
  s.rot += .16 * sin((f - 61) * .75) *
    part(f, 60, 63) * (1 - part(f, 68, 78));
  // oh. no, wait
  const a = part(f, 80, 91);
  x = mix(x, 655, a);
  y = mix(y, 925, a);
  const b = part(f, 95, 101);
  x = mix(x, two, b); y = mix(y, mid, b);
  if (f >= 100 && f < 118) {
    s.barX = two; s.row = 1; }
  const c = part(f, 116, 122);
  x = mix(x, three, c); y = mix(y, low, c);
  s.px = x; s.py = y;
  const at = hang(you, x, y,
    part(f, 88, 98) * (1 - c));
  // now it is a word as well
  const w = part(f, 137, 146);
  s.x = mix(at.x, youX, w);
  s.y = mix(at.y, MID, w) -
    hop(f, 137, 147, 90) -
    hop(f, 147, 154, 26);
  s.size = track(f, [[137, TAG], [147, S3,
    over]]);
  s.sq = land(f, 147, .18, 3) +
    land(f, 154, .08, 3);
  s.tip = 1 - part(f, 136, 140);
  // sees it coming
  s.rot += .07 * part(f, 157, 163) *
    (1 - part(f, 165, 168));
  s.y -= hop(f, 166, 176, 44);
  s.sq += land(f, 176, .12, 3);
  return s; }

// the end: they lean on each other
function lean(f, s, side) {
  const k = track(f, [[180, 0], [194, 1,
    over]]);
  const sway = sin((f - 194) * .09) *
    part(f, 194, 206);
  s.rot -= side * .075 * k + .010 * sway;
  s.x += side * 11 * K * k;
  s.y -= 2 * sway; }

function show(p, s, f) {
  const { g, own, tip, bar } = p;
  const wx = 1 + s.sq * .55, wy = 1 - s.sq;
  g.scale.set(s.size * wx, s.size * wy, 1);
  g.rotation.z = s.rot;
  put(g, s.x, s.y + s.size * TALL * .5 *
    (1 - wy), 460 * s.lift);
  own.paintC.value.copy(p.color)
    .lerp(SAD, .66 * s.sad);
  own.drop.value = s.lift;
  p.dark.position.set(.03 - .1 * s.lift,
    -.09 - 1.1 * s.lift, 0);
  tip.visible = s.tip > .01;
  tip.own.tone.value.copy(own.paintC.value);
  place(tip, s.px, s.py + 44, 52 * 1.1,
    max(.01, s.tip));
  bar.material.uniforms.show.value = s.bar *
    (f % 20 < 13 || s.busy ? 1 : .15);
  bar.scale.set(9, SIZE * 1.06, 1);
  put(bar, s.barX + 3, BASE[s.row] -
    .30 * SIZE); }

// ---- the bar on top ----
const SMALL = '600 150px Inter', BAR = 54;
const DIM = rgb('#b9bbd0'), GOLD =
  rgb('#ffd58a');
const top1 = [];
function label(text, x, tone, right) {
  const w = wide(text, SMALL) * BAR;
  const g = glyph(text, tone.clone(), sheet,
    31, SMALL);
  const l = { g, x: right ? x - w : x, w };
  top1.push(l); return l; }
label('2027.txt', LEFT, DIM);
const clock = {}; // every reading, ready
const EDGE = 996, SPOT = BAR *
  wide('0', SMALL);
function reading(hour, day, tone) {
  const all = [];
  let x = EDGE;
  for (const c of [...hour].reverse()) {
    const w = c === ':' ? BAR *
      wide(':', SMALL) : SPOT;
    x -= w;
    all.push(label(c, x + (w - BAR *
      wide(c, SMALL)) / 2, tone)); }
  all.push(label(day, x - 34, tone, true));
  return all; }
clock.old = reading('11:59', 'Dec 31', DIM);
clock.new = reading('12:00', 'Jan 1', GOLD);
let time = '';
function tick(f) {
  time = f < MIDNIGHT ? '11:59' : '12:00';
  for (const l of top1) place(l.g, l.x, 348,
    BAR);
  const k = part(f, MIDNIGHT - 2,
    MIDNIGHT + 3);
  for (const l of clock.old) {
    l.g.own.show.value = 1 - clamp(2.2 * k);
    place(l.g, l.x, 348 - 40 * k, BAR); }
  for (const l of clock.new) {
    l.g.own.show.value = clamp(2.2 * k -
      1.2);
    place(l.g, l.x, 388 - 40 * k, BAR, 1 +
      .16 * hop(f, 169, 181, 1)); } }

// ---- confetti, thrown from behind them --
const MANY = 460, FLOOR = 1352;
const HUES = ['#ff3f86', '#ff86b4', '#2f86ff',
  '#6fc0ff', '#ffb02e', '#a066ff'].map(rgb);
const bits = [];
for (let i = 0; i < MANY; i++) {
  const a = PI * (.5 + 1.25 * (random() -
    .5)), v = 700 + 2300 * random() ** .8;
  const left = i % 3 === 0;
  const b = { x: left ? youX : meX,
    y: MID, vx: v * cos(a) * .82,
    vy: -v * sin(a), drag: 2.6 + 1.6 *
      random(), sink: 330 + 260 * random(),
    size: 13 + 13 * random(), long: 1 +
      1.1 * random(), hue: HUES[i % 6],
    spin: (random() - .5) * 13, flip: 6 + 9 *
      random(), turn: 6.3 * random(),
    late: random() * .05, rest: FLOOR + 24 +
      440 * random() ** 1.4 };
  // when does it reach the floor?
  let lo = 0, hi = 9;
  for (let k = 0; k < 24; k++) {
    const m = (lo + hi) / 2;
    if (fly(b, m)[1] < b.rest) lo = m;
    else hi = m; }
  b.down = hi; bits.push(b); }
function fly(b, t) {
  const e = (1 - exp(-b.drag * t)) / b.drag;
  return [b.x + b.vx * e + 26 * sin(b.turn +
    t * 3.1) * min(1, t), b.y + b.vy * e +
    b.sink * (t - e) * 1.35]; }
const HEAP = { side: THREE.DoubleSide,
  transparent: true, depthTest: false,
  depthWrite: false };
const heap = () => {
  const m = new THREE.InstancedMesh(PLANE,
    new THREE.MeshBasicMaterial(HEAP), MANY);
  m.frustumCulled = false;
  m.renderOrder = 25;
  return m; };
const air = heap(), ground = heap();
world.add(air);
const lower = new THREE.Scene().add(ground);
const dummy = new THREE.Object3D();
const tone = new THREE.Color();
function confetti(f) {
  const t = (f - MIDNIGHT) / 30;
  bits.forEach((b, i) => {
    const u = min(t - b.late, b.down);
    const [x, y] = fly(b, max(0, u));
    const lies = u >= b.down;
    const roll = b.turn + b.flip * u;
    const low = part(y, 1250, b.rest);
    put(dummy, x, y);
    dummy.rotation.set(lies ? 1.15 : roll,
      0, b.turn + b.spin * u);
    dummy.scale.set(b.size, b.size * b.long,
      1).multiplyScalar(u > 0 ? .7 + .3 *
      clamp(u * 9) : 0);
    dummy.updateMatrix();
    tone.copy(b.hue).multiplyScalar((.42 +
      .62 * abs(cos(lies ? .9 : roll))) *
      (1 - .45 * low));
    const down = y > FLOOR;
    for (const m of [air, ground]) {
      m.setColorAt(i, tone);
      if (down === (m === ground))
        m.setMatrixAt(i, dummy.matrix);
      else m.setMatrixAt(i, NONE); } });
  for (const m of [air, ground]) {
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true; } }
const NONE = new THREE.Matrix4()
  .makeScale(0, 0, 0);

// ---- camera, floor, film ----
const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: false });
gl.setSize(W, H);
document.body.append(gl.domElement);
const eye = new THREE.PerspectiveCamera(
  2 * Math.atan(960 / 2600) * 180 / PI,
  9 / 16, 100, 6000);
eye.position.z = 2600;
if (W / H < 9 / 16) eye.zoom = W / H * 16/9;
eye.aspect = W / H;
eye.updateProjectionMatrix();
const film = new EffectComposer(gl,
  new THREE.WebGLRenderTarget(W, H, {
    type: THREE.HalfFloatType, samples: 4 }));
film.addPass(new RenderPass(world, eye));
// a dark polished table under the page
const table = new ShaderPass(
  new THREE.ShaderMaterial({ uniforms: {
    tDiffuse: { value: null }, f: uni.f },
  vertexShader: `varying vec2 v;
    void main() { v = uv; gl_Position =
      vec4(position.xy, 0., 1.); }`,
  fragmentShader: `varying vec2 v;
  uniform sampler2D tDiffuse;
  uniform float f;
  float hash(vec2 p) { p = fract(p *
    vec2(123.34, 456.21)); p += dot(p, p +
    45.32); return fract(p.x * p.y); }
  void main() {
    float edge = 1. - ${FLOOR}. / 1920.;
    vec3 c = texture2D(tDiffuse, v).rgb;
    if (v.y < edge) {
      float d = edge - v.y;
      vec3 s = vec3(0.);
      float r = hash(v * 913. + f);
      for (int i = 0; i < 16; i++) {
        float a = float(i) + r;
        vec2 o = vec2(sin(a * 2.4),
          cos(a * 2.4)) * sqrt(a / 16.) *
          (.003 + d * .16);
        vec2 q = vec2(v.x + o.x * 1.2,
          edge + d * 1.12 + abs(o.y));
        s += min(texture2D(tDiffuse, q).rgb,
          vec3(1.)); }
      c = vec3(.0032, .0031, .0075) + s / 16.
        * (.42 * exp(-d * 6.5));
    }
    gl_FragColor = vec4(c, 1.); }` }));
film.addPass(table);
const near = new RenderPass(lower, eye);
near.clear = false;
film.addPass(near);
film.addPass(new UnrealBloomPass(
  new THREE.Vector2(W, H), .16, .5, .9));
film.addPass(new OutputPass());

function type(f) {
  const u = f - MIDNIGHT;
  for (const l of letters) {
    const on = f >= l.born && f < l.gone + 3;
    l.g.visible = on;
    if (!on) continue;
    const pop = l.born < 0 ? 1 : over(clamp(
      (f - l.born + 1) / 5));
    const bye = clamp((f - l.gone + 1) / 4);
    const x = l.x, y = BASE[l.row];
    // the landing travels through the text
    const r = hypot(x - meX, y - MID);
    const w = u - r / 95;
    const wave = w > 0 ? 34 * exp(-r / 900) *
      sin(w * .55) * exp(-w / 5) : 0;
    l.g.own.show.value = 1 - bye;
    place(l.g, x, y - wave, SIZE,
      max(.05, pop * (1 - .5 * bye))); }
  plus.visible = f >= PLUS;
  const pop = over(clamp((f - PLUS + 1) / 7));
  place(plus, plusX, BASE[2] - .27 * SIZE +
    .27 * S3 - hop(f, 166, 175, 30), S3,
    max(.05, pop)); }

// a blow to the page: it swings, then rests
function shake(f) {
  const u = f - MIDNIGHT;
  const kick = u < 0 ? 0 : exp(-u / 6) *
    cos(u * .85);
  const k = part(f, 0, 150);
  sheet.rotation.set(-.035 + .035 * k +
    .085 * kick, -.10 + .10 * k - .05 * kick,
    -.012 * kick);
  sheet.position.set(5 * kick, -22 * kick,
    -50 * kick);
  eye.position.y = 0;
  uni.ring.value.set(meX - 540, 960 - MID,
    max(0, u) * 62, u < 0 ? 0 : .30 *
    exp(-u / 9)); }

function glow(u, s, power) {
  u.value.set(s.x - 540, 960 - s.y, 1,
    power * (.35 + .65 * s.size / SIZE)); }

export function frame(f) {
  const a = pink(f), b = blue(f);
  lean(f, a, -1); lean(f, b, 1);
  shake(f); type(f); tick(f);
  show(me, a, f); show(you, b, f);
  uni.f.value = f;
  uni.dawn.value = part(f, MIDNIGHT,
    MIDNIGHT + 24);
  uni.pinkC.value.copy(me.own.paintC.value);
  const lit = 1 + .5 * uni.dawn.value;
  glow(uni.pink, a, (1 - .6 * a.sad) * lit);
  // the page warms up while blue makes up
  glow(uni.blue, b, lit + 1.1 * part(f, 88,
    104) * (1 - part(f, 137, 147)));
  confetti(f);
  film.render();
  return { time };
}
