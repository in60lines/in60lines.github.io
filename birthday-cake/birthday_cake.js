// in60lines #12
// A birthday cake, from crumbs to candles.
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

const NAME = 'you'; // whose birthday is it?
const CANDLES = 8;

export const FRAMES = 234; // 7.8 s
let layers = 0, glaze = 0, name = '';
let lit = 0;

// first, something soft
function bake(f) {
  layers = stack(f);
}

// then, something sweet
function pour(f) {
  glaze = drip(f);
}

// then, who it's for
function pipe(f) {
  name = write(f);
}

// now, make a wish
function wish(f) {
  lit = light(f);
}

// all of it, frame by frame
export function frame(f) {
  bake(f);
  pour(f);
  pipe(f);
  wish(f);
  draw(f);
  return { layers, glaze, name, lit };
}

const { sin, cos, exp, sqrt, abs, max, min,
  sign, floor, round, random, hypot, PI } =
  Math;
const lerp = (a, b, u) => a + (b - a) * u;
const clip = (x) => min(1, max(0, x));
const ease = (x) => { x = clip(x);
  return x * x * (3 - 2 * x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));
const V = (x, y, z) =>
  new THREE.Vector3(x, y, z);

// what happens when, in frames
const LAND = [5, 20, 36]; // sponge layers
const COAT = 40, POUR = 59, SWEET = 78;
const PEARL = 84, PIPE = 96, PIPED = 140;
const STICK = 140, FIRE = 166, GLOW = 180;

const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true });
gl.setSize(W, H);
gl.localClippingEnabled = true;
gl.shadowMap.enabled = true;
gl.toneMapping =
  THREE.ACESFilmicToneMapping;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const day = new THREE.Color(0x35182a);
const dark = new THREE.Color(0x0b050a);
scene.background = day.clone();
scene.fog = new THREE.Fog(0x35182a, 6, 12);
scene.environment = new THREE.PMREMGenerator(
  gl).fromScene(new Room(), .04)
  .texture;
const eye = new THREE.PerspectiveCamera(28,
  W / H, .1, 40);

const add = (geo, mat, to = scene) => {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = m.receiveShadow = true;
  to.add(m);
  return m; };
const paint = (color, roughness = .5,
  more = {}) => new THREE
  .MeshPhysicalMaterial({ color, roughness,
    ...more });

// light: a soft window, later eight flames
const sun = new THREE.DirectionalLight(
  0xffeedd, 1.7);
sun.position.set(-2.6, 4.2, 3.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -2,
  right: 2, top: 2.4, bottom: -2 });
sun.shadow.radius = 6;
sun.shadow.bias = -.0004;
sun.shadow.normalBias = .02;
const above = new THREE.PointLight(0xffa04a,
  0, 9, 1.6);
above.position.set(0, 2.0, .5);
const front = new THREE.PointLight(0xffb070,
  0, 9, 1.6);
front.position.set(.5, 1.5, 2.6);
scene.add(sun, above, front);

// table and cake stand
const table = add(new THREE.CircleGeometry(
  9, 64), paint(0x24101c, .8));
table.rotation.x = -PI / 2;
table.position.y = -.26;
const spin = (points, n = 128) =>
  new THREE.LatheGeometry(points.map(
    ([x, y]) => new THREE.Vector2(x, y)), n);
add(spin([[0, -.03], [1.2, -.03],
  [1.27, .005], [1.285, .012], [1.27, -.02],
  [1.15, -.055], [.3, -.07], [.16, -.13],
  [.18, -.2], [.5, -.245], [.52, -.26]]),
  paint(0xf3ece6, .18, { clearcoat: 1,
    side: THREE.DoubleSide }));
const rim = add(new THREE.TorusGeometry(1.278,
  .008, 8, 128), paint(0xe0ad5a, .25,
  { metalness: 1 }));
rim.rotation.x = PI / 2;
rim.position.y = .008;

// two tiers: radius, height, floor
const LOW = { r: 1, h: .72, y: 0 };
const TOP = { r: .6, h: .38, y: .72 };

// sponge, full of tiny holes
function crumb() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#c98f45';
  g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 16000; i++) {
    const s = random() ** 3;
    g.fillStyle = random() < .5 ?
      `rgba(120,66,22,${.1 + .3 * s})` :
      `rgba(255,222,150,${.08 + .22 * s})`;
    g.beginPath();
    g.ellipse(1024 * random(), 256 *
      random(), 1 + 2.6 * s, 1 + 3.2 * s,
      0, 0, 2 * PI);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const holes = crumb();
const baked = holes.clone();
baked.colorSpace = THREE.SRGBColorSpace;
const sponge = paint(0xffffff, .95,
  { map: baked, bumpMap: holes,
    bumpScale: 3 });
const slab = (r, h) => { // rounded disc
  const p = [[0, 0]], c = min(.045, .45 * h);
  for (let i = 0; i <= 6; i++) {
    const a = PI / 12 * i;
    p.push([r - c + c * sin(a),
      c - c * cos(a)]); }
  for (let i = 0; i <= 6; i++) {
    const a = PI / 12 * i;
    p.push([r - c + c * cos(a),
      h - c + c * sin(a)]); }
  p.push([0, h]);
  const geo = spin(p), uv = geo.attributes.uv;
  const at = geo.attributes.position;
  const n = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++)
    if (n.getY(i) > .7) uv.setXY(i,
      at.getX(i) * .16, at.getZ(i) * .6);
    else uv.setXY(i, uv.getX(i) * r,
      at.getY(i) * .7);
  return geo; };
const cake = [[LOW.r - .03, .32, 0],
  [LOW.r - .03, .32, .38],
  [TOP.r - .03, .36, .72]].map(([r, h, y]) =>
  Object.assign(add(slab(r, h), sponge),
    { rest: y }));
const white = paint(0xfff6ea, .42,
  { clearcoat: .3 });
const cream = [[LOW.r, .07, .315],
  [LOW.r - .02, .03, .685]].map(([r, h, y]) =>
  { const m = add(slab(r, h), white);
    m.position.y = y; return m; });

function stack(f) {
  let n = 0;
  cake.forEach((m, i) => {
    const t = f - LAND[i];
    m.visible = t > -14;
    const wob = t < 0 ? 0 :
      .2 * exp(-t / 4) * cos(t * .75);
    m.position.y = m.rest + (t < 0 ?
      .0095 * t * t : 0);
    const flat = t < 0 ? 1.04 : 1 - wob;
    m.scale.set(1 / sqrt(flat), flat,
      1 / sqrt(flat));
    if (t >= 0) n++;
  });
  cream.forEach((m, i) => {
    const t = f - LAND[i] - 2;
    const next = f - LAND[i + 1];
    m.visible = t > 0;
    const s = .3 + .62 * part(t, 0, 10) +
      .08 * part(next, 0, 4);
    m.scale.set(s, 1.5 - .5 *
      part(next, 0, 4), s);
  });
  return n;
}

// a line from the middle of the top, over
// the edge and down the side
const BEND = .06;
function skin(t, s, out) {
  const flat = t.r - BEND;
  const turn = BEND * PI / 2;
  let r, y, nr, ny;
  if (s < flat) {
    r = s; y = t.h; nr = 0; ny = 1;
  } else if (s < flat + turn) {
    const a = (s - flat) / BEND;
    nr = sin(a); ny = cos(a);
    r = flat + BEND * nr;
    y = t.h - BEND + BEND * ny;
  } else {
    r = t.r; y = t.h - BEND -
      (s - flat - turn); nr = 1; ny = 0; }
  return [r + nr * out, t.y + y + ny * out];
}
// buttercream, wiped on from the bottom up
const wipe = new THREE.Plane(V(0, -1, 0), 0);
[LOW, TOP].forEach((t, k) => {
  const p = [];
  for (let i = 0; i <= 90; i++) {
    const s = i / 90 * (t.r - BEND + BEND *
      PI / 2 + t.h - BEND);
    p.push(skin(t, s, .012 + .0035 *
      sin(s * 60))); }
  add(spin(p.reverse(), 160), paint(k ?
    0xfbe3dc : 0xf6d3cf, .5, { clearcoat:
    .25, side: THREE.DoubleSide,
    clippingPlanes: [wipe] }));
});

// the glaze: every angle has its own drip
const AROUND = 420, DOWN = 46;
const coats = [LOW, TOP].map((t, k) => {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',
    new THREE.BufferAttribute(new
    Float32Array((AROUND + 1) * (DOWN + 1)
    * 3), 3));
  const index = [];
  for (let i = 0; i < AROUND; i++)
    for (let j = 0; j < DOWN; j++) {
      const a = i * (DOWN + 1) + j;
      const b = a + DOWN + 1;
      index.push(a, a + 1, b, b, a + 1,
        b + 1); }
  geo.setIndex(index);
  const n = k ? 15 : 25, runs = [];
  for (let i = 0; i < n; i++) {
    const a = (i + .5 + .35 * (random() -
      .5)) / n * 2 * PI - PI;
    const nose = abs(a) < .95 && !k;
    runs.push({ a, late: .3 * random(),
      w: (.36 + .12 * random()) * 2 * PI / n,
      l: nose ? .05 + .06 * random() :
        .08 + .2 * random() ** 1.5 }); }
  const long = Array.from({ length:
    AROUND + 1 }, (_, i) => {
    const a = i / AROUND * 2 * PI - PI;
    let best = { l: 0, late: 0 };
    for (const d of runs) {
      let x = abs(a - d.a);
      x = min(x, 2 * PI - x) / d.w;
      const l = x < 1 ? d.l *
        (.5 + .5 * cos(PI * x)) ** .42 : 0;
      if (l > best.l) best = { l,
        late: d.late }; }
    return best; });
  const mesh = add(geo, paint(k ? 0xf48fa6 :
    0xc21f4e, .16, { clearcoat: 1,
    clearcoatRoughness: .08,
    side: THREE.DoubleSide }));
  mesh.frustumCulled = false;
  return { t, k, geo, long, mesh };
});
function drip(f) {
  // the wipe leans and turns, like a spatula
  const up = clip((f - COAT) / 23);
  const a = f * .5, lean = .16 * sin(PI * up);
  wipe.normal.set(lean * cos(a), -1,
    lean * sin(a)).normalize();
  wipe.constant = up <= 0 ? -1 :
    lerp(-.1, 1.4, up);
  let sum = 0;
  for (const { t, k, geo, long, mesh } of
    coats) {
    const u = clip((f - POUR - 5 +
      5 * k) / 24);
    mesh.visible = u > .06;
    if (!mesh.visible || u === mesh.at)
      { sum += u; continue; }
    mesh.at = u;
    const p = geo.attributes.position;
    const over = t.r - BEND + BEND * PI / 2;
    for (let i = 0; i <= AROUND; i++) {
      const d = long[i];
      const run = clip((u - .4 - d.late *
        .5) / .45);
      const L = (over + .02) * ease(u / .5) *
        (1 + .02 * sin(i * .15)) + d.l *
        (1 - (1 - run) ** 2.2);
      const a = i / AROUND * 2 * PI - PI;
      for (let j = 0; j <= DOWN; j++) {
        // more points near the edge
        const v = 1 - (1 - j / DOWN) ** 1.8;
        const s = L * v, e = L - s;
        const lip = .055;
        const thick = .03 * sqrt(max(0, 1 -
          max(0, 1 - e / lip) ** 2)) + .016 *
          exp(-(((e - .045) / .035) ** 2)) *
          clip(d.l * 8);
        const [r, y] = skin(t, s,
          .012 + thick);
        p.setXYZ(i * (DOWN + 1) + j,
          r * sin(a), y, r * cos(a));
      } }
    p.needsUpdate = true;
    geo.computeVertexNormals();
    sum += u;
  }
  sweets(f);
  return 100 * sum / 2;
}

// sprinkles fall, cream dollops pop up
const COLORS = [0xffd35c, 0x8fe0c8, 0xffffff,
  0xb9a2ff, 0xff8fb0];
const BITS = 230;
const bits = new THREE.InstancedMesh(
  new THREE.CapsuleGeometry(.0085, .036,
  3, 8),
  paint(0xffffff, .3, { clearcoat: .6 }),
  BITS);
const fall = Array.from({ length: BITS },
  (_, i) => {
  bits.setColorAt(i, new THREE.Color(
    COLORS[floor(5 * random())]));
  const top = i % 5 < 2;
  const a = 2 * PI * random();
  const r = top ? .5 * sqrt(random()) :
    lerp(.68, .92, random());
  return { x: r * sin(a), z: r * cos(a),
    y: (top ? TOP.y + TOP.h : LOW.h) + .05,
    t: SWEET + 14 * random(),
    q: new THREE.Quaternion()
      .setFromEuler(new THREE.Euler(PI / 2 +
      .3 * (random() - .5), 0,
      2 * PI * random())) }; });
bits.castShadow = bits.receiveShadow = true;
bits.frustumCulled = false;
const blob = new THREE.SphereGeometry(1, 28,
  20);
{ const p = blob.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x) + 1.1 * y;
    const k = (1 + .13 * cos(7 * a)) *
      (y > 0 ? 1 - .5 * y * y : 1);
    p.setXYZ(i, x * k, y * (y > 0 ? 1.25 :
      .5), z * k); }
  blob.computeVertexNormals(); }
const rings = [[LOW.r + .045, .02, 44, .066],
  [TOP.r + .035, .745, 30, .052]].map(
  ([r, y, n, s]) => {
  const m = new THREE.InstancedMesh(blob,
    white, n);
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  scene.add(m);
  return { m, r, y, n, s }; });
scene.add(bits);
const doll = new THREE.Object3D();
function sweets(f) {
  bits.visible = f > SWEET - 20;
  fall.forEach((b, i) => {
    const t = min(0, f - b.t);
    doll.position.set(b.x, b.y - .013 +
      .006 * t * t, b.z);
    doll.quaternion.copy(b.q);
    if (t < 0) doll.rotateX(t * .3);
    doll.scale.setScalar(t > -22 ? 1 : 0);
    doll.updateMatrix();
    bits.setMatrixAt(i, doll.matrix); });
  bits.instanceMatrix.needsUpdate = true;
  doll.quaternion.identity();
  for (const { m, r, y, n, s } of rings) {
    for (let i = 0; i < n; i++) {
      // both ways round, meeting in front
      const a = i / n * 2 * PI - PI;
      const t = f - PEARL - 16 *
        (1 - abs(a) / PI);
      const k = t < 0 ? 0 : 1 - exp(-t / 2.6)
        * cos(t * .8);
      doll.position.set(r * sin(a), y,
        r * cos(a));
      doll.rotation.set(0, a, 0);
      doll.scale.setScalar(max(1e-4, s * k));
      doll.updateMatrix();
      m.setMatrixAt(i, doll.matrix); }
    m.instanceMatrix.needsUpdate = true; }
}

// the name: letters become hills of cream
const NX = 520, NY = 150;
const WIDE = 1.9, TALL = .55; // on the cake
const mask = new Float32Array(NX * NY);
let from = 0, to = 1; // where the name is
const ends = []; // where each letter ends
{ const c = document.createElement('canvas');
  c.width = NX; c.height = NY;
  const g = c.getContext('2d',
    { willReadFrequently: true });
  let px = 118;
  const font = () => { g.font =
    `560 ${px}px Inter, sans-serif`; };
  g.letterSpacing = '5px';
  font();
  px *= min(1, (NX - 90) /
    g.measureText(NAME).width);
  font();
  const box = g.measureText(NAME);
  const w = box.width, x0 = (NX - w) / 2;
  // centered by its ink: y, g and j hang low
  const base = NY / 2 + (box
    .actualBoundingBoxAscent - box
    .actualBoundingBoxDescent) / 2;
  g.textBaseline = 'alphabetic';
  g.lineJoin = 'round';
  g.fillStyle = g.strokeStyle = '#fff';
  g.lineWidth = px * .07;
  g.fillText(NAME, x0, base);
  g.strokeText(NAME, x0, base);
  from = x0 / NX; to = (x0 + w) / NX;
  for (let i = 1; i <= NAME.length; i++)
    ends.push((x0 + g.measureText(NAME
      .slice(0, i)).width) / NX - .05);
  const a = g.getImageData(0, 0, NX, NY)
    .data;
  const on = (x, y) => x < 0 || y < 0 ||
    x >= NX || y >= NY ? 0 :
    a[4 * (y * NX + x) + 3] / 255;
  const FAR = 9; // round over 9 pixels
  for (let y = 0; y < NY; y++)
    for (let x = 0; x < NX; x++) {
      const v = on(x, y);
      if (v < .02) { mask[y * NX + x] = -1;
        continue; }
      let d = FAR; // how far is the edge?
      for (let j = -FAR; j <= FAR; j++)
        for (let i = -FAR; i <= FAR; i++) {
          const o = on(x + i, y + j);
          if (o < .98) d = min(d, max(0,
            hypot(i, j) - .5 + o)); }
      const u = 1 - d / FAR;
      mask[y * NX + x] = sqrt(1 - u * u); }
}
const letters = new THREE.PlaneGeometry(1, 1,
  NX - 1, NY - 1);
const script = add(letters, paint(0xb3123f,
  .2, { clearcoat: 1 }));
script.frustumCulled = false;
const middle = new Float32Array(NX);
for (let x = 0, last = NY / 2; x < NX; x++) {
  let s = 0, n = 0;
  for (let y = 0; y < NY; y++)
    if (mask[y * NX + x] > 0) { s += y; n++; }
  last = lerp(last, n ? s / n : last, .12);
  middle[x] = last; }
const steel = paint(0xd8dce4, .2,
  { metalness: 1 });
const bag = new THREE.Group();
{ const tip = add(new THREE.CylinderGeometry(
    .045, .014, .13, 24, 1, true), steel,
    bag);
  tip.position.y = .065;
  const sack = add(spin([[.05, .12],
    [.075, .2], [.16, .42], [.19, .58],
    [.15, .7], [.06, .78], [.09, .9],
    [0, .92]], 40), paint(0xd98aa0, .6,
    { side: THREE.DoubleSide }), bag);
  sack.scale.z = .85;
  scene.add(bag); }

function write(f) {
  const u = clip((f - PIPE) / (PIPED -
    PIPE - 4));
  const at = lerp(from - .01, to + .02, u);
  script.visible = u > 0;
  if (script.visible && u !== script.at) {
    script.at = u;
    const p = letters.attributes.position;
    for (let y = 0, i = 0; y < NY; y++)
      for (let x = 0; x < NX; x++, i++) {
        const m = mask[i];
        const now = clip((at - x / NX) * 38);
        const swell = 1 + .5 * now *
          (1 - now) * 4;
        const r = LOW.r + .008 + (m < 0 ?
          -.03 : .058 * m * swell * sqrt(now)
          - .03 * (now <= 0));
        const a = (x / (NX - 1) - .5) *
          WIDE;
        p.setXYZ(i, r * sin(a), .335 -
          (y / (NY - 1) - .5) * TALL,
          r * cos(a)); }
    p.needsUpdate = true;
    letters.computeVertexNormals();
  }
  // the piping bag follows the letters
  const come = part(f, PIPE - 12, PIPE);
  const go = part(f, PIPED - 4, PIPED + 9);
  bag.visible = come > 0 && go < 1;
  const a = (clip(at) - .5) * WIDE;
  const m = middle[min(NX - 1, max(0,
    round(at * NX)))];
  const wag = u > 0 && u < 1 ?
    .05 * sin(f * 1.7) : 0;
  bag.position.set(1.07 * sin(a), .335 -
    (m / NY - .5) * TALL + wag,
    1.07 * cos(a)).add(V(1.4, .9, .5)
    .multiplyScalar(1 - come + go));
  bag.rotation.set(.95, 0, -.75);
  let n = 0;
  while (n < ends.length && at > ends[n]) n++;
  return NAME.slice(0, n);
}

// candles and flames
function stripes() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 64, 256);
  g.fillStyle = '#ff6d93';
  for (let i = -2; i < 8; i++) {
    g.beginPath();
    g.moveTo(0, i * 43);
    g.lineTo(64, i * 43 + 43);
    g.lineTo(64, i * 43 + 63);
    g.lineTo(0, i * 43 + 20);
    g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const wax = paint(0xffffff, .35,
  { map: stripes(), clearcoat: .5 });
const dot = (draw) => { // a soft picture
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const image = g.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) {
    const x = (i % 128 - 63.5) / 64;
    const y = 1 - floor(i / 128) / 64;
    draw(x, y).forEach((v, k) => {
      image.data[4 * i + k] = 255 * v; }); }
  g.putImageData(image, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t; };
const flame = dot((x, y) => {
  const v = (y + .9) / 1.75; // 0 to 1
  if (v <= 0 || v >= 1) return [0, 0, 0, 0];
  const w = .40 * sqrt(v) * (1 - v) ** .8 *
    1.9;
  const d = abs(x) / w;
  const a = clip((1 - d) * 3);
  const hot = clip(1.25 - d * .9 - v * .35);
  return [1, .45 + .5 * hot, .1 + .75 * hot
    * hot, a * clip(v * 5)]; });
const ball = dot((x, y) => {
  const d = hypot(x, y);
  return [1, 1, 1, clip((1 - d) * 9) *
    (.62 + .38 * d * d)]; });
const glowing = dot((x, y) => { const d =
  clip(1 - hypot(x, y));
  return [1, .62, .25, d * d * d]; });
const card = (map, color = 0xffffff) => {
  const s = new THREE.Sprite(new THREE
    .SpriteMaterial({ map, color, fog: false,
      transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending }));
  scene.add(s);
  return s; };
const sticks = Array.from({ length: CANDLES },
  (_, i) => {
  // from the left to the right, back row too
  const a = (i + .25) / CANDLES * 2 * PI;
  const x = .4 * sin(a), z = .4 * cos(a);
  const g = new THREE.Group();
  add(new THREE.CylinderGeometry(.021, .021,
    .28, 20), wax, g).position.y = .14;
  add(new THREE.CylinderGeometry(.004, .004,
    .04, 6), paint(0x20140f, 1), g)
    .position.y = .295;
  scene.add(g);
  return { x, z, g, fire: card(flame),
    halo: card(glowing) }; });
sticks.sort((a, b) => a.x - b.x);
const BASE = TOP.y + TOP.h + .03;

// far away, party lights out of focus
const party = Array.from({ length: 64 },
  () => {
  const s = card(ball, [0xffb45e, 0xff7f9f,
    0xffd9a0, 0xb78cff][floor(4 *
    random())]);
  const x = random() - .5; // not behind
  s.position.set(4.6 * x + 1.1 * sign(x),
    .4 + 3.4 * random(), -4 - 2 * random());
  s.big = .16 + .36 * random() ** 1.6;
  s.late = 14 * random();
  s.beat = 6 * random();
  s.dim = .10 + .34 * random();
  return s; });

let blown = 0; // tap the cake to blow
function light(f) {
  let n = 0;
  const dusk = part(f, STICK + 12, FIRE + 6);
  sticks.forEach((c, i) => {
    const t = f - STICK - 2.6 * i;
    c.g.visible = t > -9;
    const y = BASE + (t < 0 ? .011 * t * t :
      -.05 * exp(-t / 3) * sin(t * .9));
    c.g.position.set(c.x, y, c.z);
    const age = f - FIRE - (GLOW - FIRE) *
      i / (CANDLES - 1);
    const out = clip(blown * 1.8 - i / 10);
    const on = age < 0 ? 0 : (1 - exp(-age /
      2.5) * cos(age * .7)) * (1 - out);
    if (on > .3) n++;
    const wave = .10 * sin(f * .9 + i * 2) +
      .07 * sin(f * 1.7 + i * 5);
    const s = max(1e-4, on);
    c.fire.visible = c.halo.visible = on > 0;
    c.fire.position.set(c.x + .008 * wave,
      y + .295 + .072 * s, c.z);
    c.fire.scale.set(.115 * s, .19 * s *
      (1 + wave), 1);
    c.fire.material.rotation = .5 * wave -
      1.2 * out;
    c.halo.position.copy(c.fire.position);
    c.halo.scale.setScalar(.62 * s);
    c.halo.material.opacity = .30 * s;
  });
  const warm = part(f, FIRE, GLOW + 2) *
    (1 - clip(blown));
  const flick = 1 + .05 * sin(f * .8) +
    .04 * sin(f * 1.9);
  scene.background.lerpColors(day, dark,
    dusk);
  scene.fog.color.copy(scene.background);
  sun.intensity = lerp(1.7, .5, dusk);
  halo.strength = lerp(.07, .22, dusk);
  scene.environmentIntensity = lerp(.42,
    .14, dusk);
  above.intensity = 5.5 * warm * flick;
  front.intensity = 5.2 * warm * flick;
  party.forEach((s) => {
    const k = part(f, GLOW - 6 + s.late * .5,
      GLOW + 6 + s.late * .5);
    s.visible = k > 0;
    s.scale.setScalar(s.big * (.6 + .4 * k));
    s.material.opacity = k * s.dim * (.85 +
      .15 * sin(f * .12 + s.beat)); });
  return n;
}

const fx = new EffectComposer(gl,
  new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType, samples: 4 }));
fx.addPass(new RenderPass(scene, eye));
const halo = new UnrealBloomPass(
  new THREE.Vector2(W, H), .22, .6, .85);
fx.addPass(halo);
fx.addPass(new OutputPass());

// the words
const sheet = document.createElement(
  'canvas');
sheet.width = W; sheet.height = H;
const ink = sheet.getContext('2d');
const words = new THREE.CanvasTexture(sheet);
words.colorSpace = THREE.SRGBColorSpace;
const glass = new THREE.Scene();
glass.add(new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.MeshBasicMaterial({ map: words,
    transparent: true, toneMapped: false,
    depthTest: false })));
const flat = new THREE.OrthographicCamera(
  -1, 1, 1, -1, -1, 1);
function talk(f) {
  const U = W / 1080;
  ink.setTransform(U, 0, 0, U, 0, 0);
  ink.clearRect(0, 0, 1080, 1200);
  ink.textAlign = 'center';
  ink.shadowColor = 'rgba(8,3,8,.9)';
  ink.shadowBlur = 18 * U;
  const say = (s, y, px, color, a) => {
    ink.globalAlpha = a;
    ink.fillStyle = color;
    ink.font =
      `650 ${px}px Inter, sans-serif`;
    const w = ink.measureText(s).width;
    if (w > 960) ink.font = `650 ${px * 960
      / w}px Inter, sans-serif`;
    ink.fillText(s, 540, y); };
  const off = 1 - part(f, FIRE - 5, FIRE);
  say('pov: someone coded', 1022, 62,
    '#fff6ee', off);
  say('your birthday cake', 1096, 62,
    '#fff6ee', off);
  const on = part(f, FIRE, FIRE + 8);
  const wishes = NAME === 'you' ?
    'make a wish.' : `make a wish, ${NAME}`;
  say(blown ? 'wish sent' : wishes, 1066 +
    14 * (1 - on), 76, '#ffdca0', on);
  ink.globalAlpha = 1;
  words.needsUpdate = true;
}

function look(f) {
  const back = part(f, -20, 120);
  const near = part(f, FIRE, FRAMES + 40);
  const a = lerp(-.55, 0, part(f, -30, 100))
    + .03 * (1 - near) * part(f, 60, 100);
  const d = lerp(5.5, 6.3, back) -
    .22 * near;
  const y = lerp(.22, .50, back);
  const high = lerp(.36, .25, back);
  eye.position.set(d * sin(a) * cos(high),
    y + d * sin(high), d * cos(a) *
    cos(high));
  eye.lookAt(0, y, 0);
}

function draw(f) {
  look(f);
  talk(f);
  fx.render();
  gl.autoClear = false;
  gl.render(glass, flat);
  gl.autoClear = true;
}

// tap the finished cake to blow it out,
// tap again to light it
addEventListener('pointerdown', () => {
  if (lit < 1 && !blown) return;
  const a = blown ? 1 : 0;
  let i = 0;
  const puff = () => {
    blown = lerp(a, 1 - a, ++i / 24);
    lit = light(FRAMES - 1);
    draw(FRAMES - 1);
    if (i < 24) requestAnimationFrame(puff);
  };
  puff();
});
