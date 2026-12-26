// in60lines
// I left my cat alone with my code.
import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';
const { RoomEnvironment: Room } =
  await import('three/addons/' +
  'environments/RoomEnvironment.js');

const { sin, cos, exp, sqrt, abs, max, min,
  floor, random, hypot, PI } = Math;
const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (x) => min(1, max(0, x));
const ease = (x) => { x = clamp(x);
  return x * x * (3 - 2 * x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));

// This line stands on the table, letter by
// letter. The cat pushes the first digit.
const LINE = 'gravity = 10';
export const FRAMES = 183; // 6.1 s

// The room only knows what still stands
function read() {
  const code = line.filter((c) => c.stands)
    .map((c) => c.ch).join('');
  return Number(code.split('=')[1]);
}

// Everything in the room obeys this
function move(o, dt) {
  let push = -gravity * SLOW;
  if (o.y < 0) // the table pushes back
    push += max(0, -o.y * o.k - o.v * o.c);
  else push -= AIR * o.v;
  o.v += push * dt;
  o.y += o.v * dt;
}

// 1 unit = 10 cm, filmed at half speed:
// 10 m/s2 = 100 units/s2, / 4 = 25
const SLOW = 2.5, AIR = 1.2;

// When things happen, in frames
const NUDGE = 4, STARE = 14, PUSH = 26;
const HOLD = 22; // claws, in frames
const SHOVE = 64; // the duck is next
const DOT = 114; // then the full stop
let gravity = 0, landed = 1e9;

const W = innerWidth, H = innerHeight;
const U = W / 1080;
const gl = new THREE.WebGLRenderer(
  { antialias: false });
gl.setSize(W, H);
gl.toneMapping = THREE.NeutralToneMapping;
gl.toneMappingExposure = 1;
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFShadowMap;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const eye = new THREE.PerspectiveCamera(
  29.4, W / H, 1, 60);
const V3 = (x, y, z) =>
  new THREE.Vector3(x, y, z);

// ---- morning light through a window ----
const SUN = V3(-.62, .80, .62).normalize();
{ const room = new THREE.PMREMGenerator(gl)
    .fromScene(new Room(), .04);
  scene.environment = room.texture;
  scene.environmentIntensity = .42; }
scene.add(new THREE.HemisphereLight(
  '#dff1ff', '#f2c9a0', .95));
const sun = new THREE.DirectionalLight(
  '#ffe2b8', 4.1);
sun.position.copy(SUN).multiplyScalar(14);
sun.castShadow = true;
sun.shadow.mapSize.set(3072, 3072);
Object.assign(sun.shadow.camera, { left: -9,
  right: 9, top: 9, bottom: -9, near: 1,
  far: 26 });
sun.shadow.radius = 4;
sun.shadow.bias = -.0004;
scene.add(sun);

const solid = (color, rough = .5, more) =>
  new THREE.MeshPhysicalMaterial({ color,
    roughness: rough, ...more });
function put(geo, mat, x, y, z, home) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  (home || scene).add(m);
  return m; }
// a small canvas, painted by code
function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t; }

// ---- solid shape -> skin (surface nets)
const ball = (p, x, y, z, a, b = a, c = a) =>
  { const k = hypot((p[0] - x) / a,
    (p[1] - y) / b, (p[2] - z) / c);
    return (k - 1) * min(a, b, c); };
function bone(p, a, b, ra, rb) {
  const d = [0, 1, 2].map((i) => b[i]-a[i]);
  const e = [0, 1, 2].map((i) => p[i]-a[i]);
  const t = clamp((d[0]*e[0] + d[1]*e[1] +
    d[2]*e[2]) / (d[0] ** 2 + d[1] ** 2 +
    d[2] ** 2));
  return hypot(e[0] - d[0]*t, e[1] - d[1]*t,
    e[2] - d[2]*t) - lerp(ra, rb, t); }
const melt = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k / 4; };
function skin(shape, lo, hi, s) {
  const n = lo.map((a, i) =>
    floor((hi[i] - a) / s) + 2);
  const at = (i, j, k) =>
    i + n[0] * (j + n[1] * k);
  const v = new Float32Array(
    n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++)
        v[at(i, j, k)] = shape([lo[0] + i*s,
          lo[1] + j * s, lo[2] + k * s]);
  const id = new Int32Array(v.length)
    .fill(-1);
  const pos = [], nor = [], tri = [];
  for (let k = 0; k < n[2] - 1; k++)
  for (let j = 0; j < n[1] - 1; j++)
  for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0;
    const edge = (a, b, c0, d, e, g) => {
      const p = v[at(i + a, j + b, k + c0)];
      const q = v[at(i + d, j + e, k + g)];
      if ((p < 0) == (q < 0)) return;
      const t = p / (p - q); c++;
      x += a + (d - a) * t;
      y += b + (e - b) * t;
      z += c0 + (g - c0) * t; };
    for (const a of [0, 1])
      for (const b of [0, 1]) {
        edge(0, a, b, 1, a, b);
        edge(a, 0, b, a, 1, b);
        edge(a, b, 0, a, b, 1); }
    if (!c) continue;
    id[at(i, j, k)] = pos.length / 3;
    const p = [lo[0] + (i + x / c) * s,
      lo[1] + (j + y / c) * s,
      lo[2] + (k + z / c) * s];
    const e = s * .35;
    const g = [0, 1, 2].map((m) => {
      const a = [...p], b = [...p];
      a[m] += e; b[m] -= e;
      return shape(a) - shape(b); });
    const l = hypot(...g) || 1;
    pos.push(...p);
    nor.push(...g.map((q) => q / l));
  }
  const quad = (a, b, c, d, flip) => {
    if (min(a, b, c, d) < 0) return;
    if (flip) tri.push(a, c, b, a, d, c);
    else tri.push(a, b, c, a, c, d); };
  for (let k = 1; k < n[2] - 1; k++)
  for (let j = 1; j < n[1] - 1; j++)
  for (let i = 1; i < n[0] - 1; i++) {
    const a = v[at(i, j, k)] < 0;
    const g = (x, y, z) =>
      id[at(i - x, j - y, k - z)];
    if (a != v[at(i + 1, j, k)] < 0)
      quad(g(0, 0, 0), g(0, 1, 0),
        g(0, 1, 1), g(0, 0, 1), !a);
    if (a != v[at(i, j + 1, k)] < 0)
      quad(g(0, 0, 0), g(0, 0, 1),
        g(1, 0, 1), g(1, 0, 0), !a);
    if (a != v[at(i, j, k + 1)] < 0)
      quad(g(0, 0, 0), g(1, 0, 0),
        g(1, 1, 0), g(0, 1, 0), !a);
  }
  const geo = new THREE.BufferGeometry();
  const set = (name, a) => geo.setAttribute(
    name, new THREE.BufferAttribute(
    new Float32Array(a), 3));
  set('position', pos); set('normal', nor);
  geo.setIndex(tri);
  return geo; }

// ---- the room ----
const DOWN = -.88; // the floor
put(new THREE.PlaneGeometry(26, 16),
  solid('#7fc4c4', .95), 0, 4, -4.4)
  .castShadow = false;
put(new THREE.BoxGeometry(26, .34, .1),
  solid('#f4efe4', .6), 0, DOWN + .17, -4.3);
const boards = paint(1024, 1024, (c) => {
  for (let i = 0; i < 8; i++) {
    c.fillStyle = ['#d9a878', '#d09c6a',
      '#dfb083', '#d5a372'][(i * 3) % 4];
    c.fillRect(i * 128, 0, 128, 1024);
    c.fillStyle = 'rgba(110,66,30,.5)';
    c.fillRect(i * 128, 0, 3, 1024); } });
boards.wrapS = boards.wrapT =
  THREE.RepeatWrapping;
boards.repeat.set(4, 1);
const floor1 = put(
  new THREE.PlaneGeometry(26, 14),
  solid('#ffffff', .55, { map: boards }),
  0, DOWN, 2);
floor1.rotation.x = -PI / 2;
floor1.castShadow = false;
const rug = put(new THREE.CylinderGeometry(
  3.1, 3.1, .05, 90), solid('#ee9d8a', 1),
  .3, DOWN + .02, .1);
rug.scale.z = .62;
put(new THREE.TorusGeometry(2.9, .05, 8, 90),
  solid('#f7d9c4', 1), .3, DOWN + .045, .1)
  .rotation.x = PI / 2;
put(new THREE.TorusGeometry(2.2, .03, 8, 90),
  solid('#f7d9c4', 1), .3, DOWN + .045, .1)
  .rotation.x = PI / 2;
// the window frame: only its shadow shows
{ const pane = new THREE.Shape()
    .moveTo(-16, -16).lineTo(16, -16)
    .lineTo(16, 16).lineTo(-16, 16);
  const hole = (x, y, w, h) =>
    pane.holes.push(new THREE.Path()
      .moveTo(x, y).lineTo(x, y + h)
      .lineTo(x + w, y + h).lineTo(x+w, y));
  for (const [x, w] of [[-3.1, 3.9],
    [1.0, 1.25], [2.45, 1.25]])
    for (const [y, h] of [[-3.4, 4.5],
      [1.3, 1.9]]) hole(x, y, w, h);
  const m = put(new THREE.ShapeGeometry(
    pane), new THREE.MeshBasicMaterial({
    colorWrite: false, depthWrite: false,
    side: THREE.DoubleSide }), 0, 0, 0);
  m.position.copy(SUN).multiplyScalar(11);
  m.lookAt(0, 0, 0); }

// ---- the table ----
const grain = paint(2048, 512, (c) => {
  c.fillStyle = '#f0d3a6';
  c.fillRect(0, 0, 2048, 512);
  for (let i = 0; i < 150; i++) {
    const y = random() * 512;
    c.strokeStyle = `rgba(176,116,58,${
      .05 + .13 * random()})`;
    c.lineWidth = 1 + 3 * random();
    c.beginPath();
    for (let x = 0; x <= 2048; x += 32)
      c.lineTo(x, y + 9 * sin(x * .004 + i) +
        4 * sin(x * .011 + i * 3));
    c.stroke(); } });
const wood = solid('#ffffff', .42, {
  map: grain, clearcoat: .25,
  clearcoatRoughness: .4 });
const TOP = .26;
put(skin((p) => { // a board, soft edges
  const a = max(abs(p[0]) - 2.42, 0);
  const b = max(abs(p[1]) - .07, 0);
  const c = max(abs(p[2]) - 1.12, 0);
  return hypot(a, b, c) - .06; },
  [-2.6, -.2, -1.3], [2.6, .2, 1.3], .04),
  wood, 0, -TOP / 2, -1.18);
{ const b = scene.children.at(-1).geometry;
  const p = b.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([
    p.getX(i) * .19 + .5, (p.getZ(i) +
    p.getY(i)) * .36 + .5], i * 2);
  b.setAttribute('uv',
    new THREE.BufferAttribute(uv, 2)); }
for (const x of [-2.1, 2.1])
  for (const z of [-2, -.35])
    put(new THREE.CylinderGeometry(.09, .06,
      -DOWN - TOP, 20), wood, x,
      (DOWN - TOP) / 2, z);

// ---- the line of code, cut from Inter ----
const EM = 210; // pixels per letter height
const pad = document.createElement('canvas')
  .getContext('2d',
  { willReadFrequently: true });
const face1 = `800 ${EM}px Inter, sans-serif`;
// distance to the ink, one row at a time
function far(g, n, step, from) {
  const d = new Float32Array(n);
  const v = new Int32Array(n);
  const z = new Float32Array(n + 1);
  let k = 0; z[0] = -1e9; z[1] = 1e9;
  for (let q = 0; q < n; q++)
    d[q] = g[from + q * step];
  for (let q = 1; q < n; q++) {
    let s;
    do { const r = v[k];
      s = (d[q] + q*q - d[r] - r*r) /
        (2 * (q - r)); }
    while (s <= z[k] && --k > -1);
    v[++k] = q; z[k] = s; z[k + 1] = 1e9; }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    g[from + q * step] = (q - v[k]) ** 2 +
      d[v[k]]; } }
function letter(ch, size) {
  pad.font = face1;
  const wide = pad.measureText(ch).width;
  const w = floor(wide) + 60, h = EM + 90;
  pad.canvas.width = w; pad.canvas.height = h;
  pad.font = face1;
  pad.fillText(ch, 30, EM);
  const ink = pad.getImageData(0, 0, w, h)
    .data;
  const [out, in1] = [0, 1].map((side) => {
    const g = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++)
      g[i] = (ink[i*4 + 3] > 127) == !side ?
        0 : 1e6;
    for (let x = 0; x < w; x++)
      far(g, h, w, x);
    for (let y = 0; y < h; y++)
      far(g, w, 1, y * w);
    return g; });
  const px = size / EM;
  const edge = (x, y) => { // smooth lookup
    x = x / px + w / 2; y = EM - y / px;
    const i = min(w - 2, max(0, floor(x)));
    const j = min(h - 2, max(0, floor(y)));
    const at = (a, b) => { const q =
      a + b * w; return sqrt(out[q]) -
      sqrt(in1[q]); };
    return px * lerp(lerp(at(i, j),
      at(i + 1, j), x - i), lerp(at(i, j+1),
      at(i + 1, j + 1), x - i), y - j); };
  const R = .03 * size / .45;
  const deep = .105;
  const s = .013;
  return { wide: wide * px, geo: skin((p) => {
    const a = edge(p[0], p[1]) + R;
    const b = abs(p[2]) - deep + R;
    return min(max(a, b), 0) + hypot(
      max(a, 0), max(b, 0)) - R; },
    [-w / 2 * px, -.32 * size, -deep - .03],
    [w / 2 * px, .84 * size, deep + .03],
    s) }; }
const navy = solid('#0e1440', .42, {
  clearcoat: .3, clearcoatRoughness: .3 });
const blue = solid('#1f55ff', .28, {
  clearcoat: 1, clearcoatRoughness: .12 });
const line = [];
const SPOT = -.24; // how deep they stand
{ let x = 0;
  for (const ch of LINE) {
    if (ch == ' ') { x += .075; continue; }
    const digit = ch >= '0' && ch <= '9';
    const size = digit ? .585 : .44;
    const g = letter(ch, size);
    const m = put(g.geo, digit ? blue : navy,
      x + g.wide / 2, 0, SPOT);
    // g and y stand on their tails
    g.geo.computeBoundingBox();
    const foot = ch == '=' ? 0 :
      -g.geo.boundingBox.min.y;
    m.position.y = foot;
    line.push({ ch, m, foot, digit,
      stands: true,
      x: x + g.wide / 2 });
    x += g.wide + (digit ? .03 : .012); }
  for (const c of line) {
    c.x -= x / 2 + .15;
    c.m.position.x = c.x; } }
gravity = read();
const one = line.find((c) => c.digit) ||
  line.at(-1);

// ---- things on the table ----
const things = [];
// a sideways shove, to either side of it
function shove(a, b, v) {
  a.vx = v; a.spin = 5;
  b.vx = -v * .12; b.spin = -.10; }
function thing(x, z, k, c, turn, side, m) {
  m = m || new THREE.Group();
  m.position.set(x, 0, z);
  scene.add(m);
  const o = { m, x, z, k, c, turn, side,
    y: -gravity * SLOW / k, v: 0, up: 0,
    vx: 0, spin: 0, roll: 0 };
  o.sag = -o.y; // it sinks in a little
  things.push(o);
  return o; }
// the letters obey it as well
line.forEach((c, i) => {
  if (c == one) return;
  const a = sin(i * 7 + 1), b = cos(i * 5);
  thing(c.x, SPOT, 2400 + 900 * b, 20,
    [.5 * b, .7 * a, .55 * a], [0, .1],
    c.m).lift = c.foot; });
const mug = thing(-.98, -.86, 420, 9,
  [.42, .25, .55], [-.10, .10]);
{ const p = [[0, .02], [.20, .02],
    [.235, .05], [.25, .12], [.25, .56],
    [.235, .58],
    [.215, .56], [.212, .12], [0, .09]];
  const cup = solid('#f7f3ea', .25, {
    clearcoat: .8, side: THREE.DoubleSide });
  put(new THREE.LatheGeometry(p.map((q) =>
    new THREE.Vector2(...q)), 60), cup,
    0, 0, 0, mug.m);
  put(new THREE.CylinderGeometry(.2525,
    .2525, .13, 60, 1, true), solid('#ff6f61',
    .3, { clearcoat: .8 }), 0, .30, 0,
    mug.m);
  const h = put(new THREE.TorusGeometry(.135,
    .036, 16, 40, PI * 1.12), cup, -.24, .31,
    0, mug.m);
  h.rotation.z = PI / 2 - .19; }
const brown = solid('#6b3719', .12, {
  clearcoat: 1 });
const drink = put(new THREE.CylinderGeometry(
  .212, .212, .01, 40), brown, 0, .49, 0,
  mug.m);
// the coffee leaves the mug by itself
const blobs = [[0, .15, 520, 5], [.03, .085,
  300, 4], [-.05, .055, 230, 3.4]].map(
  ([x, r, k, c], i) => {
  const o = thing(-.98 + x, -.86, k, c,
    [0, 0, 0], [.16 - .22 * i, .12]);
  o.r = r;
  o.ball = put(new THREE.IcosahedronGeometry(
    r, 12), brown, 0, .3 + .04 * i, 0, o.m);
  o.skin = o.ball.geometry.attributes
    .position.array.slice();
  return o; });
function wobble(o, f) {
  const g = o.ball.geometry;
  const a = g.attributes.position;
  const t = max(0, f - landed);
  const q = .30 * exp(-t / 70);
  for (let i = 0; i < a.count; i++) {
    const [x, y, z] = o.skin.slice(i * 3,
      i * 3 + 3);
    const s = 1 + q * ((y * y - x * x) /
      o.r ** 2 * cos(t * .34 + o.r * 40) +
      .5 * sin(3 * x / o.r + t * .23) *
      cos(2 * z / o.r));
    a.setXYZ(i, x * s, y * s, z * s); }
  g.computeVertexNormals();
  a.needsUpdate = true; }

const duck = thing(1.36, -.95, 330, 8,
  [-.35, .7, -.4], [.02, .12]);
{ const yellow = solid('#ffc814', .3, {
    clearcoat: .6 });
  const book = (y, w, c, a) => {
    const g = new THREE.Group();
    g.rotation.y = a; g.position.y = y;
    books.m.add(g);
    put(new THREE.BoxGeometry(w, .13, .62),
      solid(c, .6), 0, 0, 0, g);
    put(new THREE.BoxGeometry(w - .02, .095,
      .60), solid('#fbf6ea', .9), .02, 0, .02,
      g); };
  const books = thing(1.36, -.95, 640, 14,
    [.16, -.3, .13], [.05, .02]);
  book(.066, .84, '#e8505b', .12);
  book(.198, .76, '#3f8f7f', -.10);
  duck.lift = .265;
  put(skin((p) => {
    let d = ball(p, 0, .15, 0, .22, .15, .27);
    d = melt(d, bone(p, [0, .16, -.16],
      [0, .27, -.32], .09, .03), .08);
    d = melt(d, ball([abs(p[0]), p[1], p[2]],
      .19, .17, -.02, .055, .085, .15), .04);
    return melt(d, ball(p, 0, .38, .12, .155,
      .15, .155), .07); }, [-.34, -.05, -.42],
    [.34, .6, .42], .02), yellow, 0, 0, 0,
    duck.m);
  put(skin((p) => melt(ball(p, 0, .355, .285,
    .085, .028, .075), ball(p, 0, .33, .27,
    .065, .022, .06), .02), [-.12, .27, .16],
    [.12, .42, .4], .012), solid('#ff7a1a',
    .35), 0, 0, 0, duck.m);
  for (const s of [-1, 1])
    put(new THREE.SphereGeometry(.026, 20,
      16), solid('#15131a', .1), s * .075,
      .415, .25, duck.m);
  duck.m.rotation.y = -.35; }

const pot = thing(-1.42, -1.25, 700, 16,
  [-.18, .4, -.32], [-.02, .04]);
{ const clay = solid('#f08a7a', .7);
  put(new THREE.CylinderGeometry(.27, .2, .36,
    48), clay, 0, .18, 0, pot.m);
  put(new THREE.CylinderGeometry(.30, .30,
    .09, 48), clay, 0, .37, 0, pot.m);
  put(new THREE.CylinderGeometry(.26, .26,
    .02, 40), solid('#5b3a28', 1), 0, .415, 0,
    pot.m);
  const green = solid('#3f9a55', .55);
  const rib = (p, x, y, r, h) => {
    const a = Math.atan2(p[2], p[0] - x);
    return ball(p, x, y, 0, r, h, r) +
      .022 * (.5 - .5 * cos(a * 11)); };
  put(skin((p) => melt(rib(p, 0, .72, .20,
    .36), min(bone(p, [.12, .68, 0], [.30,
    .72, 0], .07, .075), bone(p, [.30, .72,
    0], [.31, .92, 0], .075, .07)), .04),
    [-.3, .38, -.3], [.45, 1.15, .3], .02),
    green, 0, 0, 0, pot.m);
  const pink = solid('#ff86b0', .6);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * 2 * PI;
    const m = put(new THREE.SphereGeometry(
      .055, 16, 12), pink, .05 * cos(a),
      1.075, .05 * sin(a), pot.m);
    m.scale.y = .8; }
}

// ---- the cat, sculpted from round shapes
function head(p) {
  const x = abs(p[0]), y = p[1], z = p[2];
  const q = [x, y, z];
  let d = ball(q, 0, .02, 0, .53, .44, .46);
  d = melt(d, ball(q, .26, -.13, .13, .27,
    .24, .27), .16);
  d = melt(d, ball(q, .085, -.165, .435, .125,
    .105, .115), .07);
  d = melt(d, ball(q, 0, -.265, .39, .10,
    .07, .10), .06);
  d = melt(d, bone(q, [0, .14, .36],
    [0, -.07, .49], .10, .065), .10);
  // ears: a flat cone with a scoop
  const s = [x, y, (z + .02) * 1.9];
  let ear = bone(s, [.29, .27, 0],
    [.415, .74, 0], .20, .018);
  ear = max(ear, -bone([x, y, (z - .115) *
    1.7], [.30, .27, 0], [.405, .66, 0],
    .15, .01));
  return melt(d, ear, .07); }
// 0 is the seat, .95 the neck
function torso(p) {
  const q = [abs(p[0]), p[1], p[2]];
  let d = ball(q, 0, .42, -.04, .40, .44,
    .38);
  d = melt(d, ball(q, 0, .78, .06, .30, .30,
    .29), .2);
  return melt(d, ball(q, .22, .24, .06, .22,
    .23, .28), .12); }
const LEG = .74;
function limb(p) { // hangs down from 0
  const q = [p[0], p[1] + LEG, p[2]];
  let d = ball(q, 0, 0, .03, .135, .105,
    .155);
  for (const a of [-.09, -.03, .03, .09])
    d = melt(d, ball(q, a, -.02, .135 -
      2.5 * a * a, .045, .06, .065), .025);
  return melt(d, bone(p, [0, 0, 0], [0,
    .08 - LEG, 0], .145, .095), .08); }

// Fur: the same skin 26 times, each a bit
// further out, with fewer hairs left on it
const HAIRS = 26;
const FUR = `
uniform float kind; uniform vec3 sun;
uniform vec3 shade;
varying vec3 b, n, p; varying float layer;`;
const furMat = (kind) =>
  new THREE.ShaderMaterial({
  uniforms: { kind: { value: kind },
    sun: { value: SUN }, curl: { value: 1 },
    shade: { value: V3(0, 0, 0) } },
  vertexShader: `${FUR}
  attribute float shell; uniform float curl;
  void main() {
    b = position; layer = shell;
    vec3 m = normal, q = position;
    float long1 = .085;
    if (kind < .5) {
      vec3 a = vec3(abs(q.x), q.yz);
      float face = smoothstep(.15, .50, q.z);
      long1 = mix(.12, .055, face);
      long1 += .07 * smoothstep(.22, .42,
        a.x) * smoothstep(.12, -.12, q.y) *
        (1. - face);
      // short on the nose, lips and ears
      long1 *= 1. - .80 * smoothstep(.30,
        .14, length((a - vec3(.0, -.14,
        .50)) * vec3(.8, 1., 1.)));
      long1 *= 1. - .62 * smoothstep(.36,
        .50, q.y);
      long1 *= smoothstep(.13, .24, length(
        (a - vec3(.225, .04, .44)) *
        vec3(1., 1.05, .8)));
    } else if (kind < 1.5) long1 = mix(.034,
      .075, smoothstep(-.6, -.25, q.y));
    else if (kind > 2.5) long1 = .10 + .05 *
      smoothstep(.55, .85, q.y) *
      smoothstep(.1, .3, q.z);
    vec3 comb = kind < .5 ? normalize(vec3(
      q.x * 1.5, -.35 + q.y * 1.2, -.9)) :
      kind < 1.5 ? vec3(0., -1., .3) :
      kind < 2.5 ? vec3(0., .9, 0.) :
      vec3(q.x * .6, -1., 0.);
    comb -= m * dot(comb, m);
    q += long1 * (m * shell + comb * .75 *
      shell * shell);
    if (kind > 1.5 && kind < 2.5) {
      // the tail is a tube, bent here
      float a = curl * q.y;
      float r = 1. / curl;
      float x = q.x;
      q = vec3(r - (r - x) * cos(a),
        (r - x) * sin(a), q.z);
      m = vec3(m.x * cos(a) + m.y * sin(a),
        m.y * cos(a) - m.x * sin(a), m.z);
    }
    vec4 g = modelMatrix * vec4(q, 1.);
    p = g.xyz; n = normalize(
      mat3(modelMatrix) * m);
    gl_Position = projectionMatrix *
      viewMatrix * g; }`,
  fragmentShader: `${FUR}
  vec3 hash3(vec3 q) { q = fract(q * vec3(
    .1031, .1030, .0973)); q += dot(q, q.yxz
    + 33.33); return fract((q.xxy + q.yxx) *
    q.zyx); }
  vec3 tint(vec3 q, float wild) {
    float x = abs(q.x);
    vec3 orange = vec3(.98, .38, .055);
    vec3 rust = vec3(.66, .145, .018);
    vec3 pale = vec3(.95, .92, .86);
    float s = kind < .5 ? q.y * 26. + 9. *
      q.x * q.x + 3. * q.z :
      kind < 1.5 ? q.y * 30. + 1. :
      kind < 2.5 ? q.y * 26. :
      q.y * 21. + 2.4 * cos(q.x * 5.);
    float bands = sin(s) * .5 + .5;
    vec3 c = mix(orange, rust,
      smoothstep(.50, .82, bands + wild *
      5.));
    float w = 0.;
    if (kind < .5) {
      // white: muzzle, a blaze, the chin
      float m = length((vec3(x, q.yz) -
        vec3(.0, -.21, .47)) *
        vec3(.82, 1., .8));
      w = smoothstep(.275, .225, m + wild);
      w = max(w, smoothstep(.0, -.03, x -
        .045 + .19 * (q.y - .02) + wild) *
        step(.2, q.z) * step(-.1, q.y) *
        step(q.y, .30));
    } else if (kind < 1.5) w = smoothstep(
      -.52, -.57, q.y + wild);
    else if (kind < 2.5) c = mix(c, rust,
      smoothstep(.92, 1.0, q.y + wild));
    else w = smoothstep(.27, .19, x + wild) *
      smoothstep(.02, .14, q.z);
    c = mix(c, pale, w);
    if (kind < .5) {
      // inside the ears
      float in1 = smoothstep(.030, .0, abs(x -
        .345 - .27 * (q.y - .45)) - .085 *
        smoothstep(.74, .34, q.y)) *
        smoothstep(.30, .42, q.y) *
        smoothstep(-.02, .02, q.z);
      c = mix(c, vec3(.95, .50, .44), in1 *
        .85);
      // the nose and the smile
      vec2 o = q.xy - vec2(0., -.085);
      float nose = smoothstep(.012, -.008,
        max(abs(o.x) * .9 + (-o.y) * .75 -
        .062, o.y - .028)) * step(.4, q.z);
      float lip = smoothstep(.013, .004,
        abs(o.x)) * step(o.y, -.05) *
        step(-.115, o.y);
      vec2 l = vec2(x - .072, q.y + .196);
      lip = max(lip, smoothstep(.013, .004,
        abs(length(l) - .073)) *
        step(l.y, .012));
      lip *= step(.38, q.z);
      c = mix(c, vec3(.20, .06, .05), lip *
        .92);
      c = mix(c, vec3(.92, .34, .34), nose);
    }
    return c; }
  void main() {
    vec3 N = normalize(n);
    // hairs sit at random, not on a grid
    vec3 q = b * mat3(.36, .48, -.80, -.80,
      .60, 0., .48, .64, .60);
    q += .011 * sin(q.yzx * 47. + 2.) +
      .006 * sin(q.zxy * 113.);
    float near = kind < .5 ? smoothstep(.42,
      .24, length(b - vec3(0., -.16, .46))) :
      kind < 1.5 ? 1. : 0.;
    q *= near > .5 ? 104. : 62.;
    vec3 cell = floor(q);
    vec3 r = hash3(cell);
    if (layer > .001) {
      vec3 d = fract(q) - .5 -
        (r - .5) * .6;
      float tall = .45 + .55 * r.x;
      float thick = .62 * (1. - layer / tall);
      if (length(d) > thick + .10 ||
        thick <= 0.) discard; }
    vec3 c = tint(b, (r.y - .5) * .028);
    c *= .90 + .20 * r.z;
    vec3 v = normalize(cameraPosition - p);
    float s = dot(N, sun);
    float side = 1. - max(0., dot(N, v));
    float deep = mix(.50, 1.08, layer);
    // sky from above, warm wood from below
    vec3 light = mix(vec3(.52, .40, .30),
      vec3(.62, .72, .80), N.y * .5 + .5);
    light += vec3(.30, .28, .27) * max(0.,
      dot(N, v));
    light += vec3(1.22, 1.0, .76) *
      smoothstep(-.25, 1., s) * 1.25;
    vec3 col = c * light * deep;
    // sunlit edge
    col += vec3(1.3, .95, .55) * pow(side,
      3.) * smoothstep(-.2, .7, s) * (.1 +
      .9 * layer) * (.25 + c) * .5;
    gl_FragColor = vec4(col, 1.); }` });
const ghost = new THREE.MeshBasicMaterial({
  colorWrite: false, depthWrite: false });
function furry(geo, kind, home) {
  const g = new THREE
    .InstancedBufferGeometry();
  g.index = geo.index;
  g.attributes.position =
    geo.attributes.position;
  g.attributes.normal =
    geo.attributes.normal;
  g.instanceCount = HAIRS;
  g.setAttribute('shell', new THREE
    .InstancedBufferAttribute(new
    Float32Array(HAIRS).map((_, i) =>
    i / HAIRS), 1));
  const m = new THREE.Mesh(g, furMat(kind));
  m.frustumCulled = false;
  // a plain twin that only casts a shadow
  if (kind != 2) put(geo, ghost, 0, 0, 0, m)
    .receiveShadow = false;
  home.add(m);
  return m; }

// Eyes: green, one slit each
const eyeMat = (s) =>
  new THREE.ShaderMaterial({
  uniforms: { gaze: { value:
      new THREE.Vector2() },
    lids: { value: 1 }, wide: { value: .5 },
    s: { value: s } },
  vertexShader: `varying vec3 b;
  void main() { b = normalize(position);
    gl_Position = projectionMatrix *
      modelViewMatrix * vec4(position, 1.);
  }`,
  fragmentShader: `
  uniform vec2 gaze; uniform float lids, wide,
    s; varying vec3 b;
  float hash(vec2 p) { vec3 q = fract(p.xyx *
    .1031); q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) { vec2 i = floor(p),
    u = fract(p); u = u * u * (3. - 2. * u);
    return mix(mix(hash(i), hash(i +
      vec2(1., 0.)), u.x), mix(hash(i +
      vec2(0., 1.)), hash(i + 1.), u.x),
      u.y); }
  void main() {
    vec2 e = b.xy; e.x *= s; // + is outward
    // the almond opening, a little tilted
    vec2 t = vec2(e.x, e.y - .09 * e.x);
    float bow = sqrt(max(0., 1. - pow(
      t.x / .90, 2.)));
    float hi = mix(-.12, .84, lids) * bow;
    float lo = -.70 * bow;
    float in1 = min(hi - t.y, t.y - lo);
    in1 = min(in1, (.88 - abs(t.x)) * .8);
    // iris and pupil follow the gaze
    vec2 i = b.xy - gaze;
    float r = length(i);
    float a = atan(i.y, i.x);
    float rays = noise(vec2(a * 14., r *
      3.)) * .5 + noise(vec2(a * 40., 2.)) *
      .35;
    vec3 iris = mix(vec3(.72, .92, .30),
      vec3(.10, .52, .22), smoothstep(.25,
      .80, r + .16 * rays));
    iris *= .72 + .55 * rays;
    iris *= 1. - .75 * smoothstep(.66, .86,
      r);
    float slit = length(i / vec2(.10 + .46 *
      wide, .56));
    iris *= smoothstep(.93, 1.07, slit);
    float low = .75 + .60 * smoothstep(.45,
      -.6, i.y); // light pools at the bottom
    vec3 c = iris * low * 1.25;
    c *= mix(.40, 1., smoothstep(.02, .26,
      hi - t.y));
    // the window, reflected
    vec2 q = b.xy - vec2(-.27, .33);
    float shine = smoothstep(.17, .14,
      max(abs(q.x), abs(q.y) * .85)) *
      smoothstep(.010, .022, abs(q.x)) *
      smoothstep(.010, .022, abs(q.y));
    c = mix(c, vec3(1.5, 1.42, 1.3), shine);
    q = b.xy - vec2(.26, -.24);
    c += .28 * smoothstep(.10, .04,
      length(q)) * vec3(.9, .9, .7);
    vec3 lid = vec3(.62, .22, .05) * (1.1 +
      .4 * b.y);
    lid *= smoothstep(-.10, .10, abs(in1));
    c = mix(lid, c, smoothstep(.0, .045,
      in1));
    gl_FragColor = vec4(c, 1.); }` });

const cat = thing(.40, -1.12, 660, 9,
  [0, 0, 0], [-.18, .10]);
cat.m.scale.setScalar(1.12);
const lean = new THREE.Group();
lean.position.y = .55;
cat.m.add(lean);
const torso1 = furry(skin(torso, [-.62, -.1,
  -.6], [.62, 1.2, .52], .03), 3, lean);
torso1.position.y = -.55;
const face = new THREE.Group();
lean.add(face);
furry(skin(head, [-.72, -.58, -.62], [.72,
  .86, .66], .027), 0, face);
const eyes = [-1, 1].map((s) => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(.172, 48, 32),
    eyeMat(s));
  m.position.set(s * .222, .04, .325);
  m.rotation.set(-.04, s * .34, 0);
  face.add(m); return m; });
const hair = solid('#ffffff', .5);
for (const s of [-1, 1])
  for (let i = 0; i < 5; i++) {
    const y = -.12 - .03 * i;
    const a = .22 - .13 * i;
    const l = .62 + .10 * sin(i * 2 + s);
    const m = put(new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
      V3(s * .13, y, .52), V3(s * (.13 +
        l * .5), y + a * .42, .60),
      V3(s * (.13 + l), y + a * .55 - .07,
        .46)]), 24, .0042, 7), hair, 0, 0, 0,
      face);
    m.castShadow = false; }
const paws = skin(limb, [-.22, -.94, -.24],
  [.22, .22, .3], .022);
// left, right (the busy one), two behind
const limbs = [[-.2, .30, .14], [.2, .30,
  .14], [-.27, -.27, .02], [.27, -.27, .02]]
  .map((at) => { const m = furry(paws, 1,
    lean); m.position.set(...at);
    m.at = V3(...at); return m; });
const tube = new THREE.CylinderGeometry(.045,
  .075, 1.2, 20, 60, true)
  .translate(0, .6, 0);
{ const a = tube.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const u = a.getY(i) / 1.2;
    const k = sqrt(max(0, 1 - max(0,
      (u - .94) / .06) ** 2));
    a.setX(i, a.getX(i) * k);
    a.setZ(i, a.getZ(i) * k); } }
const tail = furry(tube, 2, lean);
tail.position.set(-.18, -.40, -.32);

// ---- the full stop, in page pixels ----
const LAST = 'it was one number';
const dot = { x: 0, y: 0, gone: 0, v: 0 };
// how far the paw has pushed it by now
const poke = (t) => 9 * part(t, DOT - 14,
  DOT - 10) + 120 * part(t, DOT, DOT + 14);
function slide(t) { // nothing stops it
  if (gravity) return;
  dot.v *= .9;
  dot.gone += dot.v;
  const by = poke(t) - dot.gone;
  if (by > 0) {
    dot.v += by; dot.gone += by; } }
function behind(t, to) { // the paw's place
  const h = poke(t);
  to.set((dot.x + h - 62) / 540 - 1, 1 -
    (dot.y - .3 * h + 26) * 2 * U / H, .5)
    .unproject(eye).sub(eye.position);
  to.multiplyScalar((cat.z + .45 -
    eye.position.z) / to.z)
    .add(eye.position); }

// ---- how the cat moves ----
const HAND = V3(0, -1, 0);
function reach(m, to, stretch = 1.35) {
  const d = lean.worldToLocal(to.clone())
    .sub(m.at);
  const l = d.length();
  m.quaternion.setFromUnitVectors(HAND,
    d.normalize());
  m.scale.set(1, min(stretch, l / LEG), 1);
}
function swing(m, x, y, z) {
  m.rotation.set(x, y, z);
  m.scale.set(1, 1, 1); }
const spot = V3(0, 0, 0);
const shoved = V3(0, 0, 0);
function act(f) {
  const t = f - landed; // since the thud
  const free = part(t, HOLD, HOLD + 26) *
    ease(cat.y * 5); // only in the air
  const aim = gravity || !dot.x ? 0 :
    part(t, DOT - 28, DOT - 15);
  const go = part(f, NUDGE, STARE - 1);
  const go2 = part(f, PUSH, PUSH + 9);
  const busy = part(f, 0, 1) *
    (1 - part(f, PUSH + 12, PUSH + 22));
  // body
  lean.position.y = .55 + .16 * aim;
  lean.rotation.set(
    .10 * go + .16 * go2 * (1 - part(t, 2,
    12)) - .34 * free, .10 * free,
    -.36 * free * (1 + .10 * sin(t * .05))
    + .80 * aim);
  lean.position.x = .17 * aim;
  // the head looks where the eyes look
  const down = part(f, PUSH + 10, PUSH + 17) *
    (1 - part(t, 7, 14));
  const left = part(t, 8, 14) *
    (1 - part(t, HOLD + 6, HOLD + 12));
  const at1 = part(t, SHOVE - 14, SHOVE - 8) *
    (1 - part(t, SHOVE + 10, SHOVE + 16));
  face.position.set(0, .73 - .05 * down,
    .12 + .10 * down);
  face.rotation.set(.42 * down - .10 * left +
    .20 * free, -.38 * left + .22 * down +
    .34 * at1, .10 * part(f, STARE, STARE+7)
    * (1 - down) * (1 - part(t, 0, 5)) +
    .22 * free);
  // arms and legs
  lean.updateWorldMatrix(true, false);
  const rest = (s, z) => spot.set(cat.x + s,
    .10 + max(0, cat.y + cat.sag), cat.z +z);
  reach(limbs[0], rest(-.2, .34));
  if (busy > 0) {
    const p = one.m.position;
    spot.set(lerp(cat.x + .2, p.x + .02,
      busy), lerp(.10, .30 + .12 * part(f,
      PUSH + 9, PUSH + 14), busy),
      lerp(cat.z + .34, min(p.z, .06) - .17,
      busy));
    reach(limbs[1], spot);
  } else reach(limbs[1], rest(.2, .34));
  for (const s of [0, 1]) { // tucked in
    swing(limbs[2 + s], -1.32, (s * 2 - 1) *
      .30, 0);
    limbs[2 + s].scale.y = .55; }
  if (free > 0) limbs.forEach((m, i) => {
    const s = i % 2 ? 1 : -1;
    const q = m.quaternion.clone();
    const l = m.scale.y;
    const w = .16 * sin(t * .16 + i * 2);
    if (i < 2) swing(m, -.55 + w, 0,
      s * (1.25 + w));
    else swing(m, -.75 + w, 0, s * (.62 +w));
    m.quaternion.slerpQuaternions(q,
      m.quaternion.clone(), free);
    m.scale.y = lerp(l, 1, free); });
  const jab = part(t, SHOVE - 6, SHOVE) *
    (1 - part(t, SHOVE + 5, SHOVE + 16));
  if (jab > 0 && !gravity) {
    const m = limbs[1];
    const q = m.quaternion.clone();
    const l = m.scale.y;
    spot.copy(duck.m.position);
    spot.x = shoved.x - .12; spot.y =
      shoved.y + .16; spot.z += .1;
    if (t < SHOVE) shoved.copy(
      duck.m.position);
    reach(m, spot, 1.5);
    m.quaternion.slerpQuaternions(q,
      m.quaternion.clone(), jab);
    m.scale.y = lerp(l, m.scale.y, jab); }
  if (t == SHOVE && !gravity)
    shove(duck, cat, 2.1);
  if (aim > 0) { // up, behind the full stop
    const m = limbs[1];
    const q = m.quaternion.clone();
    const l = m.scale.y;
    behind(t, spot);
    reach(m, spot, 2.1);
    m.quaternion.slerpQuaternions(q,
      m.quaternion.clone(), aim);
    m.scale.y = lerp(l, m.scale.y, aim); }
  // tail
  tail.rotation.set(-.2 - .3 * free, .3,
    1.22 + .08 * sin(f * .16) - .8 * free);
  tail.material.uniforms.curl.value = .45 +
    .25 * sin(f * .13) + .5 * free;
  // eyes: you, the 1, the mug, you, the 1
  const high = aim * // the dot, then you
    (1 - part(t, DOT - 9, DOT - 5));
  const shock = part(t, HOLD - 2, HOLD + 4);
  eyes.forEach((m, i) => {
    const s = i ? 1 : -1;
    const g = m.material.uniforms;
    const peek = part(f, NUDGE - 2, NUDGE+2)
      * (1 - part(f, STARE - 2, STARE + 1));
    g.gaze.value.set(-s * .12 + .16 * peek +
      .10 * down - .30 * left + .32 * at1 +
      .30 * high, .04 - .26 * peek -
      .26 * down + .12 * left + .10 * high);
    const bored = part(f, STARE, STARE + 4) *
      (1 - part(f, PUSH + 8, PUSH + 12)) +
      part(t, 84, 90); // unimpressed
    g.lids.value = 1 - .42 * bored;
    g.wide.value = .42 + .3 * down + .25 *
      left + .45 * shock - .30 *
      part(t, 84, 90); });
}

// ---- the 1 ----
const TALL = .44; // its height
Object.assign(one, { z: SPOT, y: 0, a: 0,
  w: 0, vy: 0, vz: 0, free: false });
function push(f) { // the paw decides
  return SPOT + .13 * part(f, NUDGE + 1,
    STARE - 2) + .19 * part(f, PUSH,
    PUSH + 8); }
function drop(o, f, dt) {
  const g = gravity * SLOW;
  if (!o.free) {
    o.z = push(f);
    if (o.z > .02 || o.a > 0) // it tips
      o.w += dt * (g * sin(o.a + .12) /
        (TALL * .67));
    o.a += o.w * dt;
    if (o.a > 1.05) { // and leaves the table
      o.free = true; o.stands = false;
      o.vz = o.w * TALL / 2 * cos(o.a);
      o.vy = -o.w * TALL / 2 * sin(o.a);
      o.y = TALL / 2 * cos(o.a);
      o.z += TALL / 2 * sin(o.a); }
    return; }
  o.vy -= (g + (g ? 0 : AIR * o.vy)) * dt;
  o.vz *= 1 - .8 * dt;
  o.y += o.vy * dt; o.z += o.vz * dt;
  o.a += o.w * dt;
  if (o.y < DOWN + .12 && o.vy < 0) { // thud
    o.y = DOWN + .12;
    o.vy *= -.09; o.vz *= -.10; o.w *= -.16;
    if (landed > f) {
      landed = f;
      gravity = read(); } // saved
  } }
function place(o) {
  const m = o.m;
  if (!o.free) {
    m.position.set(o.x, o.foot, o.z);
    m.rotation.set(o.a, 0, 0);
    return; }
  m.rotation.set(o.a, .25 * sin(o.a), 0);
  const c = V3(0, TALL / 2, 0)
    .applyEuler(m.rotation);
  m.position.set(o.x - c.x, o.y - c.y,
    o.z - c.z); }

// ---- a puff of dust where it lands ----
const DUST = 260;
const dust = new THREE.InstancedMesh(
  new THREE.SphereGeometry(1, 10, 8),
  new THREE.MeshBasicMaterial({
    color: '#fff3e2', transparent: true,
    opacity: .55 }), DUST);
dust.frustumCulled = false;
scene.add(dust);
const bits = Array.from({ length: DUST },
  () => [random() * 2 * PI, random(),
    random()]);
const pose = new THREE.Object3D();
function puff(f) {
  const t = (f - landed) / 30;
  bits.forEach(([a, r, q], i) => {
    const e = 1 - exp(-4 * t);
    const s = t > 0 ? (.012 + .022 * q) *
      exp(-1.5 * t) : 0;
    pose.position.set(one.x + cos(a) * (.1 +
      .55 * r * e), DOWN + .06 + .42 * q * e,
      one.hit + sin(a) * (.05 + .4 * r * e));
    pose.scale.setScalar(max(1e-4, s));
    pose.updateMatrix();
    dust.setMatrixAt(i, pose.matrix); });
  dust.instanceMatrix.needsUpdate = true; }
one.hit = .5;

// ---- the camera ----
function film(f) {
  const t = f - landed;
  const jolt = t < 0 ? 0 : .05 * exp(-t / 3) *
    cos(t * 1.7);
  const back = part(t, HOLD, HOLD + 50);
  const wide = max(1, W / H / .5625);
  eye.position.set(0, 2.1 + jolt, 11.4 +
    .8 * back);
  eye.fov = 29.4 / min(1.25, wide);
  eye.lookAt(0, 1.08 + jolt - .06 *
    part(f, PUSH + 10, PUSH + 20) *
    (1 - back), -.3);
  eye.updateProjectionMatrix(); }

const fx = new EffectComposer(gl,
  new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType, samples: 4 }));
fx.addPass(new RenderPass(scene, eye));
fx.addPass(new UnrealBloomPass(
  new THREE.Vector2(W, H), .06, .4, 1.1));
fx.addPass(new OutputPass());

// ---- two short sentences ----
const page = document.createElement('canvas');
page.width = W; page.height = H;
const ink = page.getContext('2d');
const words = new THREE.CanvasTexture(page);
words.colorSpace = THREE.SRGBColorSpace;
const flat = new THREE.OrthographicCamera(
  -1, 1, 1, -1, -1, 1);
const glass = new THREE.Scene().add(
  new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.MeshBasicMaterial({
  map: words, transparent: true,
  toneMapped: false, depthTest: false })));
function say(f) {
  ink.setTransform(U, 0, 0, U, 0, 0);
  ink.clearRect(0, 0, 1080, H / U);
  ink.textAlign = 'center';
  ink.fillStyle = '#10203c';
  const t = f - landed;
  const put1 = (text, y, size, a) => {
    if (a <= 0) return;
    ink.globalAlpha = a;
    ink.font =
      `800 ${size}px Inter, sans-serif`;
    ink.fillText(text, 540, y); };
  const first = 1 - part(t, HOLD + 2,
    HOLD + 8);
  put1('left my cat alone', 356, 88, first);
  put1('with my code', 456, 88, first);
  const last = part(t, HOLD + 10, HOLD + 16);
  if (last > 0) {
    const y = 372 + 16 * (1 - last);
    const wide = (s) =>
      ink.measureText(s).width;
    ink.globalAlpha = last;
    ink.font = '800 92px Inter, sans-serif';
    const all = wide(LAST + '.');
    const stop = wide('.');
    ink.textAlign = 'left';
    ink.fillText(LAST, 540 - all / 2, y);
    // the full stop is not tied to them
    dot.x = 540 + all / 2 - stop / 2;
    dot.y = y - 11;
    ink.translate(dot.x + dot.gone,
      dot.y - .3 * dot.gone);
    ink.rotate(dot.gone * .02);
    // and it comes off the page, to you
    const near = 1 + min(1, dot.gone / 90);
    ink.scale(near, near);
    ink.fillText('.', -stop / 2, 11); }
  ink.globalAlpha = 1;
  words.needsUpdate = true; }

function room(f) {
  for (const o of things) {
    const air = o.y > 0 ? 1 : 0;
    const v = o.v / 240 * air;
    o.up += v;
    o.x += o.side[0] * v + o.vx / 240;
    o.roll += o.spin / 240;
    o.z += o.side[1] * v;
    const r = o.m.rotation;
    if (o.r0 === undefined) o.r0 = r.y;
    r.set(o.turn[0] * o.up, o.r0 + o.turn[1] *
      o.up, o.turn[2] * o.up - o.roll);
    o.m.position.set(o.x, (o.lift || 0) +
      o.y + o.sag, o.z); } }

function draw(f) {
  const calm = gravity > 0;
  drink.visible = calm;
  for (const o of blobs) {
    o.ball.visible = !calm;
    if (!calm) wobble(o, f); }
  place(one);
  if (landed == f) one.hit = one.z;
  puff(f);
  act(f);
  film(f);
  slide(f - landed);
  say(f);
  fx.render();
  gl.autoClear = false;
  gl.render(glass, flat);
  gl.autoClear = true;
}

export function frame(f) {
  for (let i = 0; i < 8; i++) {
    drop(one, f, 1 / 240);
    for (const o of things) {
      const hold = o == cat &&
        f < landed + HOLD;
      if (!hold) move(o, 1 / 240); }
    room(f);
  }
  draw(f);
  return { gravity };
}
