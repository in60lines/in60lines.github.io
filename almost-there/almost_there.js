// in60lines
// One number decides where every seed goes.
const TURN = 137.5; // from seed to seed
const SEEDS = 800;
const PETALS = '#ffd21c';
const LETTERS = 60; // a row of sky. 0: off

import * as THREE from 'three';

const { sin, cos, sqrt, exp, abs, min, max,
  round, floor, hypot, PI } = Math;
const TAU = PI * 2, RAD = PI / 180;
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
const rnd = Math.random;
// arrives, goes a little too far, settles
const spring = (t, w = 6.5, d = 4.2) =>
  t <= 0 ? 0 : 1 - exp(-d * t) * cos(w * t);

// ---- when things happen, in frames -------
export const FRAMES = 230; // 7.7 s
const ALMOST = 137.1; // so close
const CLICK = [7, 27, 47, 77];
const TRY = 60; // opens, and falls back
const FITS = 87; // no gaps left
const BLOOM = 108; // petal after petal
const DAY = [116, 158];
const LIFT = 158; // looks up, at you
const ALL = 168; // and then they all do

// the dial: four small clicks
const dial = (f) => ALMOST + (TURN -
  ALMOST) / 4 * CLICK.reduce((s, c) =>
  s + part(f, c, c + 11), 0);

// one gap left: it tries anyway
const hope = (f) => part(f, TRY, TRY + 9) *
  (1 - part(f, TRY + 10, TRY + 21));

// ---- the seeds ---------------------------
// every seed: turn a bit, step out a bit
const REACH = .95;
function sow(turn, list = []) {
  const still = (TURN - turn) * SEEDS / 2;
  for (let n = 0; n < SEEDS; n++) {
    const a = (n * turn + still) * RAD;
    const r = REACH * sqrt((n + .5) / SEEDS);
    list[n] = [r * cos(a), r * sin(a), r]; }
  return list; }
// how much of the flower has no seed on it
const DOTS = Array.from({ length: 2600 },
  (_, i) => { const a = i * 2.39996;
    const r = REACH * sqrt(.03 + .9 * i /
      2600);
    return [r * cos(a), r * sin(a)]; });
function empty(turn) {
  const near = 1.15 * REACH / sqrt(SEEDS);
  const box = new Map();
  const key = (x, y) => floor(x / near) * 99
    + floor(y / near);
  for (const p of sow(turn)) {
    const k = key(p[0], p[1]);
    box.has(k) ? box.get(k).push(p) :
      box.set(k, [p]); }
  let bare = 0;
  for (const [x, y] of DOTS) {
    let hit = false;
    for (let i = -1; i < 2 && !hit; i++)
      for (let j = -1; j < 2 && !hit; j++)
        hit = (box.get(key(x + i * near, y +
          j * near)) || []).some((p) =>
          hypot(p[0] - x, p[1] - y) < near);
    if (!hit) bare++; }
  return bare / DOTS.length; }
// it only blooms when they all fit
const FULL = empty(TURN) < .005 ? 1 : 0;

// ---- shapes ------------------------------
// a sheet: at(u, v) = [x, y, z, (u, v)]
function sheet(nu, nv, at) {
  const g = new THREE.BufferGeometry();
  const p = [], t = [], q = [];
  const w = nu + 1;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const a = at(i / nu, j / nv);
      p.push(a[0], a[1], a[2]);
      t.push(a[3] ?? i / nu, a[4] ?? j / nv);
      if (i < nu && j < nv) {
        const k = j * w + i;
        q.push(k, k + 1, k + w, k + 1,
          k + w + 1, k + w); } }
  g.setIndex(q);
  const f = (a, n) =>
    new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', f(p, 3));
  g.setAttribute('uv', f(t, 2));
  g.computeVertexNormals();
  return g; }
// many shapes as one, each in its colour
function join(list) {
  const p = [], n = [], t = [], c = [],
    q = [];
  for (const [g, ink] of list) {
    const k = p.length / 3, a = g.attributes;
    const m = a.position.count;
    for (let i = 0; i < m; i++) {
      p.push(a.position.getX(i),
        a.position.getY(i),
        a.position.getZ(i));
      n.push(a.normal.getX(i),
        a.normal.getY(i), a.normal.getZ(i));
      t.push(a.uv.getX(i), a.uv.getY(i));
      const h = typeof ink === 'function' ?
        ink(a.uv.getX(i), a.uv.getY(i)) :
        ink || C('#ffffff');
      c.push(h.r, h.g, h.b); }
    for (const i of g.index.array)
      q.push(i + k); }
  const g = new THREE.BufferGeometry();
  const f = (a, m) =>
    new THREE.Float32BufferAttribute(a, m);
  g.setAttribute('position', f(p, 3));
  g.setAttribute('normal', f(n, 3));
  g.setAttribute('uv', f(t, 2));
  g.setAttribute('color', f(c, 3));
  g.setIndex(q); return g; }
function paint(w, h, draw, color = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (color)
    t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t; }
// ---- the thread it is woven from ---------
// the words of the functions that grow it
const CODE = [sow, face, petals, ray, stalk,
  leaves, field, shine, look, nod, empty,
  words, frame].join(' ')
  .replace(/\s+/g, ' ')
  .replace(/ ?([^\w ]) ?/g, '$1');
let read = 0; // where the needle is
const next = () => CODE[read++ % CODE.length];
const MONO = '"JetBrains Mono", monospace';
// weaves rows of code into what is drawn
function knit(c, x, y, w, h, rows, cols, dark,
  upside) {
  if (!LETTERS) return;
  const o = document.createElement('canvas');
  o.width = w; o.height = h;
  const k = o.getContext('2d');
  k.fillStyle = dark; k.fillRect(0, 0, w, h);
  if (upside) { k.translate(w, h);
    k.rotate(PI); }
  const a = w / cols, b = h / rows;
  k.fillStyle = '#ffffff';
  k.textAlign = 'center';
  k.font = `700 ${b * .95}px ${MONO}`;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      k.fillText(next(), (i + .5) * a, (j +
        .77) * b, a * 1.05);
  c.globalCompositeOperation = 'multiply';
  c.drawImage(o, x, y);
  c.globalCompositeOperation = 'source-over';
}
// three.js rolls the dice for every new
// thing: the letters bring their own dice
const quiet = (make) => {
  const dice = Math.random; let d = .1;
  Math.random = () => (d += .618034) % 1;
  const o = make(); Math.random = dice;
  return o; };
const stuff = (color, more = {}) =>
  new THREE.MeshStandardMaterial({ color,
    roughness: .7, side: THREE.DoubleSide,
    ...more });
// light comes through a petal, or a leaf
const thin = (m, tint, k) => {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <lights_fragment_' +
      'end>', `#include <lights_fragment_end>
      reflectedLight.directDiffuse += ${k} *
        diffuseColor.rgb * vec3(${tint}) *
        directionalLights[0].color * max(0.,
        dot(-normal,
        directionalLights[0].direction));`);
  }; return m; };

// ---- the stage ---------------------------
const W = innerWidth, H = innerHeight;
const BIG = W > 700;
const LOOKS = BIG ? 12 : 2; // per frame
const gl = new THREE.WebGLRenderer(
  { preserveDrawingBuffer: true });
// small letters need a phone's every pixel
const FINE = LETTERS ? min(2,
  devicePixelRatio) : 1;
gl.setPixelRatio(FINE);
gl.setSize(W, H);
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFShadowMap;
document.body.append(gl.domElement);
const near = new THREE.Scene(); // sharp
const wide = new THREE.Scene(); // the field
const add = (geo, mat, to, x = 0, y = 0,
  z = 0) => {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  to.add(o); return o; };
const many = (geo, mat, n, to) => {
  const o = new THREE.InstancedMesh(geo,
    mat, n);
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  to.add(o); return o; };
const O = new THREE.Object3D();

// ---- the face of the flower --------------
const head = new THREE.Group();
near.add(head);
const dome = (r) => .22 * (1 - r * r) - .12 *
  exp(-r * r / .05);
// under the seeds: pale, soft, green
const skin = paint(512, 512, (c, w, h) => {
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) {
    const g = floor(170 + rnd() * 85);
    c.fillStyle = `rgba(${g},${g},${g -
      30},.5)`;
    c.beginPath(); c.arc(rnd() * w, rnd() *
      h, 1 + rnd() * 3, 0, TAU); c.fill(); }
});
add(sheet(72, 20, (u, v) => { const r = v *
  .985; const a = u * TAU;
  return [r * cos(a), r * sin(a), dome(r) -
    .015, r * cos(a), r * sin(a)]; }),
  stuff('#dfe39a', { map: skin, bumpMap:
    skin, bumpScale: 2, roughness: .9 }),
  head);
// one seed, standing up
const SEED = join([[sheet(12, 6, (u, v) => {
  const a = u * TAU, c = cos(a), s = sin(a);
  const k = (abs(c) ** 1.5 + abs(s) ** 1.5)
    ** (-1 / 1.5);
  const r = sqrt(1 - v ** 2.4) * k;
  return [r * c * 1.18 + .25 * v * v, r * s,
    v * 1.75, u, v]; }), (u, v) =>
  C('#ffffff').multiplyScalar(.45 + .9 * v *
    v)]]);
const seeds = many(SEED, stuff('#ffffff', {
  vertexColors: true, roughness: .5 }),
  SEEDS, head);
const HUES = [[0, '#8d9a35'], [.2,
  '#7c7a2a'], [.36, '#5a3514'], [.6,
  '#3a1d0d'], [.85, '#47230c'], [1,
  '#6b3a10']].map(([a, h]) => [a, C(h)]);
const hue = (q) => { let i = 0;
  while (i < 4 && q > HUES[i + 1][0]) i++;
  const [a, x] = HUES[i], [b, y] =
    HUES[i + 1];
  return x.clone().lerp(y, clamp((q - a) /
    (b - a))); };
const INK = Array.from({ length: SEEDS },
  (_, n) => hue(sqrt(n / SEEDS))
    .multiplyScalar(.85 + rnd() * .3));
// the tiny flowers that open on the seeds
const LOBE = (i) => sheet(4, 5, (u, v) => {
  const a = i / 5 * TAU, k = u * 2 - 1;
  const w = .42 * sin(PI * min(1, v * .92 +
    .08)) ** .7;
  const r = .25 + v * .95;
  return [cos(a) * r - sin(a) * w * k,
    sin(a) * r + cos(a) * w * k, .9 + .75 *
    sin(v * 2.1) - v * v * .5 + k * k * .2,
    u, v]; });
const FLORET = join([
  ...[0, 1, 2, 3, 4].map((i) => [LOBE(i),
    (u, v) => C('#e27a00').lerp(
      C('#ffdc48'), v)]),
  [sheet(7, 5, (u, v) => { const a = u * TAU;
    const r = .24 * (1 - .3 * v) * (v > .99 ?
      0 : 1);
    return [r * cos(a), r * sin(a), .3 + v *
      2.1, u, v]; }), (u, v) =>
    C('#5a2408').lerp(C('#ffa21a'), v > .7 ?
      1 : 0)]]);
const FIRST = floor(SEEDS * .30);
const florets = many(FLORET, thin(stuff(
  LETTERS ? '#c8b8a8' : '#ffffff', {
  vertexColors: true,
  roughness: .6 }), '1.,.7,.2', '.5'),
  SEEDS - FIRST, head);

// and every seed carries one letter
const ABC = [...new Set(CODE)];
const letters = quiet(() => {
  const GLYPHS = paint(ABC.length * 40, 64,
    (c) => { c.fillStyle = '#ffffff';
      c.textAlign = 'center';
      c.font = `700 60px ${MONO}`;
      ABC.forEach((a, i) => c.fillText(a, i *
        40 + 20, 50, 40)); });
  const TYPE = stuff('#ffffff', { map: GLYPHS,
    alphaTest: .5, roughness: .9 });
  TYPE.onBeforeCompile = (s) => {
    s.vertexShader = `attribute float glyph;
      ${s.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      vMapUv.x = (glyph + uv.x) /
        ${ABC.length}.;`)}`; };
  const TILE = new THREE.PlaneGeometry(1.7,
    2.72);
  const TEXT = CODE.replace(/ /g, '');
  TILE.setAttribute('glyph', new THREE
    .InstancedBufferAttribute(Float32Array
    .from({ length: SEEDS }, (_, n) =>
      ABC.indexOf(TEXT[n % TEXT.length])),
    1));
  return many(TILE, TYPE, LETTERS ? SEEDS : 0,
  head); });
letters.castShadow = false;

const at = V3(), out = V3(), side = V3(),
  up = V3(), M = new THREE.Matrix4();
const SPIN = Array.from({ length: 97 }, () =>
  new THREE.Matrix4().makeRotationZ(rnd() *
    TAU));
const spot = [], tone = C('#000');
const GOLD = C('#ffb020');
const CREAM = C('#ffdca0'), SUNNY =
  C('#ffd83a'), Y = V3(0, 1, 0);
function letter(n, x, y, z, s, w, g) {
  out.copy(Y).cross(up).normalize();
  side.copy(up).cross(out);
  M.makeBasis(out, side, up);
  M.scale(at.set(s, s, s));
  M.setPosition(x + up.x * z, y + up.y * z,
    dome(hypot(x, y)) + up.z * z);
  letters.setMatrixAt(n, M);
  tone.copy(INK[n]).lerp(CREAM, .42)
    .lerp(GOLD, .75 * w)
    .lerp(SUNNY, clamp(g));
  letters.setColorAt(n, tone); }
function face(f) {
  sow(dial(f), spot);
  const wave = (f - FITS) / 11;
  const c = REACH / sqrt(SEEDS);
  for (let n = 0; n < SEEDS; n++) {
    const [x, y, r] = spot[n];
    out.set(x / r, y / r, 0);
    // stand up straight on the dome
    const e = .01, sl = (dome(r + e) -
      dome(r - e)) / (2 * e) * .8;
    up.set(-sl * x / r, -sl * y / r, 1)
      .normalize();
    side.copy(up).cross(out).normalize();
    out.copy(side).cross(up);
    // the good news travels outwards
    const w = FULL * exp(-(((r - wave) /
      .16) ** 2)) * (wave > -.2 ? 1 : 0);
    const s = c * (1.02 + .25 * w);
    M.makeBasis(out, side, up);
    M.scale(at.set(s, s, s * (1 + .5 * w)));
    M.setPosition(x, y, dome(r) - .012 +
      .05 * w);
    seeds.setMatrixAt(n, M);
    tone.copy(INK[n]).lerp(GOLD, .75 * w);
    if (LETTERS) tone.multiplyScalar(.6);
    seeds.setColorAt(n, tone);
    if (LETTERS) letter(n, x, y, s * 1.8 +
      .05 * w, c * (1 + .2 * w), w, 0);
    if (n < FIRST) continue;
    const g = FULL * spring((f - FITS - 10 -
      30 * (1 - r)) / 12, 4, 3.4);
    const q = c * max(1e-3, g) * mix(.95,
      1.3, r);
    M.makeBasis(out, side, up).multiply(
      SPIN[n % 97]);
    M.scale(at.set(q, q, q));
    M.setPosition(x, y, dome(r) + c * .9);
    florets.setMatrixAt(n - FIRST, M);
    if (LETTERS && g > .3) { M.makeBasis(out,
        side, up);
      letter(n, x, y, c * 1.1 + q * 1.5, c *
        1.1, 0, g); } }
  if (LETTERS) {
    letters.instanceMatrix.needsUpdate = true;
    letters.instanceColor.needsUpdate = true;
  }
  seeds.instanceMatrix.needsUpdate = true;
  seeds.instanceColor.needsUpdate = true;
  florets.instanceMatrix.needsUpdate = true;
  florets.visible = f > FITS + 4; }

// ---- petals ------------------------------
const TEXTS = LETTERS ? 14 : 1; // to share
const VEINS = paint(512, 128 * TEXTS, (c, w,
  all) => {
  const h = 128;
  const g = c.createLinearGradient(0, 0, w,
    0);
  g.addColorStop(0, '#e08a10');
  g.addColorStop(.22, '#ffc23c');
  g.addColorStop(.6, '#fff2b8');
  g.addColorStop(1, '#ffffff');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const y = (i + .5) / 26 * h;
    c.strokeStyle = i % 2 ?
      'rgba(200,120,0,.22)' :
      'rgba(255,255,225,.22)';
    c.lineWidth = 1.5 + rnd() * 2;
    c.beginPath(); c.moveTo(0, h / 2 + (y -
      h / 2) * .7);
    c.quadraticCurveTo(w * .5, y, w, h / 2 +
      (y - h / 2) * .8);
    c.stroke(); }
  // the left ones are read towards the heart
  const one = LETTERS && c.getImageData(0, 0,
    w, h);
  for (let i = 0; i < TEXTS && LETTERS; i++) {
    c.putImageData(one, 0, i * h);
    knit(c, 0, i * h, w, h, 2, 12, '#96805a',
      i % 2); } });
const NU = 16, NV = 6;
const LEN = (NU + 1) * (NV + 1);
// [row, angle, length, width, and moods]
const RAYS = Array.from({ length: 55 },
  (_, i) => { const back = i < 34;
    const k = back ? i : i - 34;
    const m = back ? 34 : 21;
    return { back, a: (k + .28 * (rnd() -
      .5) + (back ? 0 : .37)) / m * TAU,
      l: (back ? 1.30 : 1.14) * (.90 + .2 *
        rnd()),
      w: (back ? .205 : .19) * (.88 + .24 *
        rnd()),
      up: rnd(), bend: rnd(), twist: rnd() -
        .5, late: rnd() }; });
const rays = add(join(RAYS.map(({ a }, n) =>
  [sheet(NU, NV, (u, v) => [0, 0, 0, u,
    1 - (n * 2 % TEXTS + (cos(a) < 0 ? 1 : 0)
    % TEXTS + 1 - v) / TEXTS])])),
  thin(stuff(PETALS, { map: VEINS, bumpMap:
    VEINS, bumpScale: 1.2, roughness: .55 }),
  '1.,.84,.05', '.55'), head);
function ray(p, k, f, put) {
  const wind = .03 * sin(f * .11 + p.a * 3) +
    .02 * sin(f * .23 + p.late * 9);
  const t0 = mix(mix(.25, 1.25, p.up),
    p.back ? .34 : .62, k) + wind;
  const b = mix(mix(-2.1, .5, p.bend),
    p.back ? -.62 : -.85, k);
  const big = min(k, 1.03);
  const l = p.l * mix(.70, 1, big);
  const w = p.w * mix(.60, 1, big);
  // tired petals hang
  const sag = -cos(p.a) * mix(.45, .03, k) +
    p.twist * .2;
  const roll = p.twist * mix(2.4, .5, k);
  let r = .93, z = p.back ? -.06 : .0;
  for (let i = 0; i <= NU; i++) {
    const u = i / NU, t = t0 + b * u;
    if (i) { r += cos(t) * l / NU;
      z += sin(t) * l / NU; }
    const wu = w * sin(PI * (u * .93 + .07)
      ** .72) ** .75 * (i === NU ? .04 : 1);
    const s = sag * u * u * l;
    const ro = roll * u;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV * 2 - 1;
      // a shallow gutter with two folds
      const h = wu * (.42 * v * v + .10 *
        cos(v * PI * 2) * (1 - u));
      const x = v * wu * cos(ro) - h *
        sin(ro);
      const n = h * cos(ro) + v * wu *
        sin(ro);
      const d = r - sin(t) * n;
      const y = s + x;
      put(j * (NU + 1) + i, d * cos(p.a) - y
        * sin(p.a), d * sin(p.a) + y *
        cos(p.a), z + cos(t) * n); } } }
function petals(f) {
  const q = rays.geometry.attributes
    .position;
  RAYS.forEach((p, n) => {
    // round the clock, one by one
    const turn = (4.4 - p.a + TAU) % TAU;
    const t = (f - BLOOM - 26 * turn / TAU -
      3 * p.late - (p.back ? 0 : 4)) / 15;
    const k = max(FULL * spring(t, 5.2, 3.6),
      .5 * hope(f - 3 * p.late));
    ray(p, k, f, (i, x, y, z) =>
      q.setXYZ(n * LEN + i, x, y, z)); });
  q.needsUpdate = true;
  rays.geometry.computeVertexNormals();
  rays.material.color.set('#e0ac3c').lerp(
    C(PETALS), FULL * part(f, BLOOM - 4,
      BLOOM + 34)).multiplyScalar(
      LETTERS ? 2.2 : 1); }

// ---- the green parts ---------------------
const fuzz = paint(256, 256, (c, w, h) => {
  c.fillStyle = '#e8e8e8';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) {
    const g = floor(120 + rnd() * 135);
    c.strokeStyle = `rgba(${g},${g},${g},.6)`;
    c.beginPath(); const x = rnd() * w,
      y = rnd() * h; c.moveTo(x, y);
    c.lineTo(x + 3 * rnd(), y + 9);
    c.stroke(); }
  knit(c, 0, 0, w, h, 3, 10, '#707070'); });
const GREEN = thin(stuff('#6d9a3a', { map:
  fuzz, bumpMap: fuzz, bumpScale: 2,
  roughness: .8 }), '.8,1.,.3', '.5');
{ const list = [[sheet(48, 10, (u, v) => {
    const a = u * TAU, r = 1.02 * cos(v *
      1.2) ** .8;
    return [r * cos(a), r * sin(a), -.02 -
      .52 * sin(v * 1.2), u * 6, v]; })]];
  for (let i = 0; i < 34; i++) {
    const p = { back: true, a: i / 34 * TAU +
      .1 * rnd(), l: .62 + .2 * rnd(), w: .17,
      up: 0, bend: 0, twist: rnd() - .5,
      late: rnd() };
    const g = sheet(NU, NV, () => [0, 0, 0]);
    ray(p, 1, 0, (k, x, y, z) =>
      g.attributes.position.setXYZ(k, x, y,
        z - .10));
    g.computeVertexNormals();
    list.push([g]); }
  add(join(list), GREEN, head); }
// the stem is drawn anew every time
const RINGS = 44, SIDES = 14;
const RIB = LETTERS ? quiet(() => thin(stuff(
  '#83b946', { map: paint(1024, 320,
  (c, w, h) => { c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);
    knit(c, 0, 0, w, h, 5, 27, '#808080');
  }) }), '.8,1.,.3', '.5')) : GREEN;
const stem = add(sheet(SIDES, RINGS,
  (u, v) => LETTERS ? [0, 0, 0, v * 5,
    1 - u] : [0, 0, 0, u * 3, v * 9]), RIB,
  near);
const FOOT = [V3(.9, -15, -1.6), V3(.55, -9,
  -1.5), V3(.25, -4.4, -1.5)];
let way;
function stalk() {
  const z = V3(0, 0, 1).applyQuaternion(
    head.quaternion);
  const b = head.position.clone();
  way = new THREE.CatmullRomCurve3([...FOOT,
    b.clone().addScaledVector(z, -1.25)
      .add(V3(0, -.62, 0)),
    b.clone().addScaledVector(z, -.36)]);
  const p = stem.geometry.attributes.position;
  let k = 0;
  for (let j = 0; j <= RINGS; j++) {
    const v = j / RINGS, a = way.getPoint(v);
    const t = way.getTangent(v);
    const x = V3(0, 0, 1).cross(t);
    if (x.length() < .1) x.set(1, 0, 0);
    x.normalize(); const y = x.clone()
      .cross(t);
    const r = .17 + .12 * exp(-((1 - v) *
      14)) + .05 * (1 - v);
    for (let i = 0; i <= SIDES; i++, k++) {
      const c = cos(-i / SIDES * TAU) * r;
      const s = sin(-i / SIDES * TAU) * r;
      p.setXYZ(k, a.x + x.x * c + y.x * s,
        a.y + x.y * c + y.y * s,
        a.z + x.z * c + y.z * s); } }
  p.needsUpdate = true;
  stem.geometry.computeVertexNormals(); }
// big leaves: hearts with a saw edge
const TWO = LETTERS ? 2 : 1; // left, right
const NERVES = paint(512 * TWO, 512, (c, all,
  h) => { const w = 512;
  c.fillStyle = '#d9e2cc';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 5000; i++) {
    const g = floor(150 + rnd() * 105);
    c.fillStyle = `rgba(${g - 20},${g},${g -
      50},.25)`;
    c.fillRect(rnd() * w, rnd() * h, 6, 6); }
  c.strokeStyle = '#f7ffd8';
  const l = (k, ...p) => { c.lineWidth = k;
    c.beginPath(); c.moveTo(p[0], p[1]);
    c.quadraticCurveTo(...p.slice(2));
    c.stroke(); };
  l(9, 0, h / 2, w / 2, h / 2, w, h / 2);
  for (const s of [-1, 1]) for (let i = 0;
    i < 8; i++) { const x = w * (.02 + i *
      .115);
    l(5 - i * .4, x, h / 2, x + w * .10,
      h / 2 + s * h * .22, x + w * .24,
      h / 2 + s * h * .5); }
  c.drawImage(c.canvas, 0, 0, w, h, w, 0, w,
    h);
  knit(c, 0, 0, w, h, 13, 26, '#808080');
  knit(c, w, 0, w, h, 13, 26, '#808080', 1);
});
const blade = (half) => sheet(78, 16,
  (u, v) => {
  const k = v * 2 - 1;
  const saw = 1 - .10 * (u * 13 % 1);
  const w = .46 * sin(PI * u ** .55) ** .8 *
    (u > .99 ? 0 : 1) * (abs(k) > .8 ? saw :
    1);
  const x = u + .10 * abs(k) * w - .26 *
    (abs(k) ** 1.5) * exp(-u * 9);
  return [x, .34 * u - .62 * u * u + abs(k) *
    w * .35 + .025 * sin(u * 21 + k * 2) *
    abs(k), k * w, (u + half) / TWO,
    LETTERS ? 1 - v : v]; });
const BLADES = [blade(0),
  quiet(() => blade(1))];
const LEAF = thin(stuff(LETTERS ?
  '#72b940' : '#5f9a35', { map:
  NERVES, bumpMap: NERVES, bumpScale: 3 }),
  '.75,1.,.2', '.7');
// place on the stem, direction, size
const LEAVES = [[.63, 222, 2.1], [.60, -12,
  2.6], [.52, 160, 3.0], [.45, 20, 3.1],
  [.38, 250, 3], [.33, 190, 3.2], [.28, -30,
  3.2]].map(([p, a, s]) => ({ p, a: a * RAD,
  s, o: add(BLADES[cos(a * RAD) < 0 ? 1 : 0],
  LEAF, near) }));
function leaves(f) {
  LEAVES.forEach(({ p, a, s, o }, i) => {
    const k = mix(.35, 1, FULL * part(f,
      BLOOM + 8 + i * 3, BLOOM + 42 + i *
      3));
    o.position.copy(way.getPoint(p));
    o.rotation.set(0, a, 0);
    o.rotateZ(mix(-.7, .30, k) + .03 *
      sin(f * .09 + i * 2));
    o.rotateX(.35 * sin(i * 5) + .04 *
      sin(f * .13 + i));
    o.scale.setScalar(s * mix(.8, 1, k)); });
}

// ---- the field ---------------------------
const PLANT = (() => { const l = [];
  const dark = C('#3a1d0b'), hot =
    C('#ffc414'), leaf = C('#4f8a2c');
  l.push([sheet(12, 3, (u, v) => {
    const a = u * TAU; return [v * cos(a),
      v * sin(a), dome(v), u, v]; }),
    (u, v) => v > .7 ? C('#a05a10') : dark]);
  l.push([sheet(12, 2, (u, v) => {
    const a = -u * TAU, r = 1.1 * (1 - v *
      .8); return [r * cos(a), r * sin(a),
      -.03 - .45 * v, u, v]; }), leaf]);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU + rnd() * .1;
    const n = 1.05 + rnd() * .3;
    l.push([sheet(2, 3, (u, v) => {
      const k = u * 2 - 1, r = .9 + v * n;
      const w = .20 * sin(PI * min(1, v *
        .9 + .12)) * k;
      return [r * cos(a) - w * sin(a), r *
        sin(a) + w * cos(a), .3 * sin(v * 2)
        - .1 * (i % 2), u, v]; }), (u, v) =>
      hot.clone().lerp(C('#e07800'), .75 *
        (1 - v) ** 1.5).multiplyScalar(i % 2
        ? .72 : 1 - .25 * abs(u - .5))]); }
  return join(l); })();
const BUSH = (() => { const l = [];
  const leaf = C('#4c8430');
  l.push([sheet(5, 3, (u, v) => { const a =
    u * TAU; return [.2 * cos(a), -v * 14,
    .2 * sin(a) - .5, u, v]; }), leaf]);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, y = -1.9 - i * 1.0;
    const s = 2.3 + i * .16;
    const g = sheet(4, 2, (u, v) => {
      const k = v * 2 - 1, w = .5 * sin(PI *
        u ** .6) * k;
      const x = u * s, h = .3 * u - .7 * u *
        u + abs(w) * .3;
      return [x * cos(a) - w * s * sin(a), y
        + h * s, x * sin(a) + w * s *
        cos(a) - .5, u, v]; });
    l.push([g, leaf.clone().multiplyScalar(
      1 - i * .07)]); }
  return join(l); })();
const land = (x, z) => -4.2 + 3.4 * ease((-z -
  30) / 200) + .9 * sin(x * .035 + z * .02);
const SUN = V3();
const FAR = { day: { value: 0 }, sun: {
  value: SUN }, haze: { value: C('#fff') },
  deep: { value: 1 } };
const HAZE = (m) => { m.onBeforeCompile =
  (s) => { Object.assign(s.uniforms, FAR);
  s.fragmentShader = `uniform vec3 haze;
    uniform float day;
    ${s.fragmentShader.replace(
    '#include <opaque_fragment>',
    `outgoingLight += diffuseColor.rgb *
      vec3(1., .82, .2) * mix(.05, .35, day);
    float far = 1. - exp(-max(0.,
      vViewPosition.z - 14.) * .0028);
    outgoingLight = mix(outgoingLight, haze,
      far);
    #include <opaque_fragment>`)}`; };
  return m; };
const crop = HAZE(new THREE
  .MeshLambertMaterial({ vertexColors: true,
  side: THREE.DoubleSide }));
// the others: shut, until they are not
const herd = HAZE(new THREE
  .MeshLambertMaterial({ vertexColors: true,
  side: THREE.DoubleSide }));
{ const haze = herd.onBeforeCompile;
  herd.onBeforeCompile = (s) => { haze(s);
    s.vertexShader = `attribute float open;
      ${s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float r = length(position.xy);
      float tip = max(0., r - .9);
      float shut = 1. - open;
      transformed.xy *= mix(1., (.9 - .42 *
        tip) / max(r, .9), shut *
        step(.9, r));
      transformed.z += tip * .8 * shut;
      vColor.rgb = mix(vColor.rgb, vec3(.13,
        .20, .035), shut * .93 * smoothstep(
        .5, .66, r));`)}`; }; }
const spots = [];
{ for (let z = -7; z > -230; z -= mix(3.3, 7,
    clamp(-z / 200))) {
    const wide = 16 - z * .52;
    const gap = mix(3.7, 5.2, clamp(-z /
      200));
    for (let x = -wide; x < wide; x += gap) {
      const a = x + (rnd() - .5) * 2.2;
      const b = z + (rnd() - .5) * 2.2;
      if (z > -9 && abs(a) < 4.5) continue;
      spots.push([a, b]); } }
  const low = many(BUSH, crop, spots.length,
    wide);
  spots.forEach((p, i) => {
    const [x, z] = p;
    O.position.set(x, land(x, z) + (rnd() -
      .5) * 2.4, z);
    p.push(O.position.y, -48 + (rnd() - .5) *
      34, 44 + rnd() * 22, .82 + rnd() * .3,
      rnd());
    O.rotation.set(0, p[3] * RAD, 0);
    O.scale.setScalar(p[5]);
    O.updateMatrix(); low.setMatrixAt(i,
      O.matrix); });
  add(sheet(20, 40, (u, v) => { const z = 20
    - v * 330, x = (u - .5) * 420;
    return [x, land(x, z) - 6.5, z]; }), HAZE(
    new THREE.MeshLambertMaterial({ color:
    '#23451a', side: THREE.DoubleSide })),
    wide); }
const tops = many(PLANT, herd, spots.length,
  wide);
const OPEN = new THREE
  .InstancedBufferAttribute(new Float32Array(
  spots.length), 1);
PLANT.setAttribute('open', OPEN);
function field(f) {
  spots.forEach(([x, z, y, a, e, s, q], i) =>
  { // from the first one to the horizon
    const t = f - ALL - 4 * q - 28 * sqrt(
      clamp(-z / 170)) + 4;
    const k = FULL * spring(t / 15, 3.4, 3.4);
    OPEN.array[i] = clamp(k, 0, 1.1);
    const you = Math.atan2(eye.position.x - x,
      eye.position.z - z) / RAD;
    O.position.set(x, y, z);
    O.rotation.set(0, 0, 0);
    O.rotateY((mix(a, you, k) + 3 * sin(f *
      .08 + x * .3)) * RAD);
    O.rotateX((mix(e, -5, k) + 2 * sin(f *
      .11 + z * .4)) * RAD);
    O.scale.setScalar(s);
    O.updateMatrix(); tops.setMatrixAt(i,
      O.matrix); });
  OPEN.needsUpdate = true;
  tops.instanceMatrix.needsUpdate = true; }
const air = add(new THREE.SphereGeometry(900,
  48, 32), new THREE.ShaderMaterial({
  uniforms: FAR, side: THREE.BackSide,
  depthWrite: false,
  vertexShader: `varying vec3 d;
    void main() { d = position;
    gl_Position = projectionMatrix *
      modelViewMatrix * vec4(position, 1.);
    }`,
  fragmentShader: `varying vec3 d;
    uniform float day; uniform vec3 sun;
    float h(vec2 p) { return fract(sin(dot(
      p, vec2(41.3, 289.1))) * 43758.5); }
    float n(vec2 p) { vec2 i = floor(p),
      f = fract(p); f *= f * (3. - 2. * f);
      return mix(mix(h(i), h(i + vec2(1, 0)),
        f.x), mix(h(i + vec2(0, 1)), h(i +
        1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a =
      .5; for (int i = 0; i < 5; i++) { s +=
      a * n(p); p = p * 2.03 + 7.; a *= .5;
      } return s; }
    vec3 c(float r, float g, float b) {
      return pow(vec3(r, g, b) / 255.,
        vec3(2.2)); }
    void main() {
      vec3 v = normalize(d);
      float y = max(v.y, 0.);
      vec3 a = mix(c(196., 176., 190.),
        mix(c(112., 138., 180.), c(52., 84.,
        140.), smoothstep(.12, .6, y)),
        smoothstep(.0, .2, y));
      vec3 b = mix(c(255., 214., 150.),
        mix(c(126., 190., 226.), c(40., 118.,
        190.), smoothstep(.12, .7, y)),
        smoothstep(-.02, .085, y));
      vec3 o = mix(a, b, day);
      float g = max(dot(v, sun), 0.);
      o += c(255., 190., 100.) * (pow(g, 5.)
        * .55 + pow(g, 40.) * 1.5) * day;
      vec2 q = v.xz / (v.y + .16);
      float w = smoothstep(.48, .78, fbm(q *
        vec2(.8, 1.7) + 3.)) * smoothstep(
        .02, .2, y);
      o = mix(o, mix(c(120., 130., 165.),
        c(255., 236., 208.) * 1.15, day),
        w * .6);
      gl_FragColor = vec4(o, 1.); }` }),
  wide);
air.castShadow = air.receiveShadow = false;
air.renderOrder = -9;

// ---- light: one sun, and all of the sky --
const sun = new THREE.DirectionalLight(
  '#ffffff', 1);
const sky = new THREE.DirectionalLight(
  '#ffffff', 1);
for (const l of [sun, sky]) {
  l.castShadow = true;
  const n = (l === sun ? 2048 : 1024) /
    (BIG ? 1 : 2);
  l.shadow.mapSize.set(n, n);
  const c = l.shadow.camera;
  c.left = c.bottom = -3.4;
  c.right = c.top = 3.4;
  c.near = 1; c.far = 40;
  l.shadow.normalBias = .012;
  l.shadow.bias = -.0005;
  l.shadow.radius = l === sky ? 3 : 1.2;
  l.target.position.set(0, -.7, 0);
  near.add(l, l.target); }
const soft = new THREE.HemisphereLight(
  '#ffffff', '#6f8a3a', 1);
near.add(soft);
const sun2 = sun.clone(), soft2 =
  soft.clone();
sun2.castShadow = false;
wide.add(sun2, soft2);
const DOME = Array.from({ length: LOOKS },
  (_, i) => { const u = (i + .5) / LOOKS;
    const a = i * 2.39996 + .6;
    const y = 1 - u * 1.15;
    const r = sqrt(1 - y * y);
    const v = V3(cos(a) * r, y, sin(a) * r);
    v.z = abs(v.z) + .35;
    return v.normalize(); });
function shine(f, i) {
  const k = FULL * part(f, ...DAY);
  FAR.day.value = k;
  const a = -64 * RAD, e = mix(9, 25, k) *
    RAD;
  SUN.set(sin(a) * cos(e), sin(e), cos(a) *
    cos(e));
  const r = .03 * sqrt((i + .5) / LOOKS);
  sun.position.copy(SUN);
  sun.position.x += r * cos(i * 2.4);
  sun.position.y += r * sin(i * 2.4);
  sun.position.multiplyScalar(18).add(
    sun.target.position);
  sun.color.set('#c9d4f2').lerp(
    C('#ffe6b4'), k);
  sun.intensity = mix(2.2, 3.7, k);
  const d = DOME[(i * 5) % LOOKS];
  sky.position.copy(d).multiplyScalar(18)
    .add(sky.target.position);
  sky.color.set('#a9bfe6').lerp(
    C('#dcebff'), k);
  sky.intensity = mix(1.9, 1.7, k);
  soft.color.set('#8fa6d0').lerp(
    C('#cfe4ff'), k);
  soft.intensity = mix(.9, .85, k);
  FAR.haze.value.set('#7f86a6').lerp(
    C('#ffe3a0'), k);
  sun2.position.copy(sun.position);
  sun2.color.copy(sun.color);
  sun2.intensity = sun.intensity * .8;
  soft2.color.copy(soft.color);
  soft2.intensity = soft.intensity * 1.6; }

// ---- the camera, and where it looks ------
const eye = new THREE.PerspectiveCamera(30,
  W / H, .5, 2000);
// frame, side, height, distance, look at y
const PATH = [[0, -27, -13, 13.2, -.42],
  [FITS, -25, -11, 12.2, -.36],
  [112, -20, -8, 12.6, -.4],
  [156, 2, 2, 17.4, -.8],
  [206, 0, 5.4, 23.6, -1.75],
  [FRAMES, 0, 5.6, 24, -1.8]];
let away = 1;
function look(f) {
  const n = FULL ? f : min(f, FITS);
  let i = PATH.findIndex((k) => k[0] > n);
  if (i < 0) i = PATH.length - 1;
  const p = PATH[i - 1], q = PATH[i];
  let u = clamp((n - p[0]) / (q[0] - p[0]));
  u = i === 1 || i > 4 ? u * (2 - u) :
    ease(u);
  const [, a, e, d, y] = p.map((x, j) =>
    mix(x, q[j], u));
  away = d;
  eye.position.set(sin(a * RAD) * cos(e *
    RAD) * d, sin(e * RAD) * d, cos(a * RAD)
    * cos(e * RAD) * d);
  eye.lookAt(0, y, 0);
  return FULL * part(f, 112, 170); }
function nod(f) {
  const k = FULL * spring((f - LIFT) / 17,
    3.6, 3.0) + .24 * hope(f);
  const w = sin(f * .07) * 1.2;
  head.rotation.set(0, 0, 0);
  head.rotateY((mix(-37, 0, k) + w) * RAD);
  head.rotateX((mix(20, -5, k) + .8 *
    sin(f * .09 + 1)) * RAD);
  head.rotateZ(mix(-7, 0, k) * RAD);
  head.position.set(mix(-.12, 0, k),
    mix(-.12, 0, k), mix(.1, 0, k)); }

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
  o.place = (x, y, s = 1, a = 1) => {
    o.position.set(x, -y, 0);
    o.scale.setScalar(max(s, 1e-4));
    o.material.opacity = a;
    o.visible = s > .01 && a > .01; };
  over.add(o); return o; };
const say = (text) => { const o = board(1080,
  190, (c) => { c.textAlign = 'center';
  c.font = '800 104px Inter, sans-serif';
  c.shadowColor = 'rgba(8,18,40,.7)';
  c.shadowBlur = 28;
  c.fillStyle = '#ffffff';
  for (const _ of [0, 1])
    c.fillText(text, 540, 126, 960); });
  o.draw(1); return o; };
const first = say('almost.');
const last = say('there.');
const card = board(700, 200, (c, v) => {
  const [turn, bare] = v.split('|');
  c.fillStyle = '#14131c';
  c.beginPath();
  c.roundRect(0, 0, 700, 200, 36); c.fill();
  c.font = '700 66px "JetBrains Mono", ' +
    'monospace';
  let x = 46;
  for (const [t, k] of [['turn', '#82aaff'],
    [' = ', '#d7dae2'], [turn + '°',
    '#ffc83a']]) { c.fillStyle = k;
    c.fillText(t, x, 90);
    x += c.measureText(t).width; }
  c.fillStyle = bare === '0' ? '#c3e88d' :
    '#d7dae2';
  c.font = '700 44px Inter, sans-serif';
  c.fillText(bare === '0' ? 'no gaps' :
    bare + '% empty', 48, 160); });
const pop = (f, a) => {
  const t = (f - a) / 9;
  return t <= 0 ? 0 : t >= 1.6 ? 1 :
    1 - .45 * exp(-5 * t) * cos(t * 7); };
function words(f) {
  const t = dial(f), e = empty(t);
  const pct = round(e * 100);
  first.place(540, 290, 1, 1 - part(f,
    FITS - 6, FITS + 2) * FULL);
  last.place(540, 290, FULL * pop(f, ALL -
    2));
  card.draw((floor(t * 10 + .001) / 10)
    .toFixed(1) + '|' + pct);
  card.place(540, 1440, 1, 1 - FULL * part(f,
    BLOOM + 14, BLOOM + 24));
  return { turn: t, empty: pct }; }

// ---- many looks make one frame -----------
const flat = new THREE.Camera();
const full = (shader, uniforms, more) => {
  const s = new THREE.Scene();
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({ uniforms,
      depthTest: false, depthWrite: false,
      vertexShader: `varying vec2 p;
      void main() { p = uv; gl_Position =
        vec4(position.xy, 0., 1.); }`,
      fragmentShader: `varying vec2 p;
        uniform sampler2D t; uniform float k;
        ${shader}`, ...more }));
  o.frustumCulled = false; s.add(o);
  s.u = uniforms; return s; };
const film = (samples, s = 1, more = {}) =>
  new THREE.WebGLRenderTarget(round(W * s),
    round(H * s), { type:
    THREE.HalfFloatType, samples, ...more });
const back = film(0, 1, { depthTexture:
  new THREE.DepthTexture(W, H,
    THREE.UnsignedIntType) });
const haze = film(0, BIG ? .5 : 1);
const shot = film(BIG ? 0 : 4, FINE);
const sum = film(0, FINE);
const g1 = film(0, .25), g2 = film(0, .25);
// far things go soft, like in a real lens
const TAPS = 56;
const lensBlur = full(`uniform sampler2D z;
  uniform vec2 px; uniform float at, open;
  float coc(vec2 q) { float d = texture2D(z,
    q).x; float n = .5, f = 2000.;
    float w = n * f / (f - d * (f - n));
    return min(open * abs(1. - at / w),
      open); }
  void main() { float c = coc(p);
    vec3 s = min(texture2D(t, p).rgb,
      vec3(5.)); float m = 1.;
    for (int i = 1; i < ${TAPS}; i++) {
      float r = open * sqrt(float(i) /
        ${TAPS}.); float a = float(i) *
        2.39996;
      vec2 q = p + px * r * vec2(cos(a),
        sin(a));
      float w = smoothstep(r - 1.5, r + 1.5,
        min(coc(q), c + 4.));
      s += w * min(texture2D(t, q).rgb,
        vec3(5.)); m += w; }
    gl_FragColor = vec4(s / m, 1.); }`, {
  t: { value: back.texture }, k: { value: 1 },
  z: { value: back.depthTexture }, px: {
  value: new THREE.Vector2(1 / W, 1 / H) },
  at: { value: 10 }, open: { value: 10 } });
near.background = haze.texture;
const layer = full(`void main() {
  gl_FragColor = vec4(min(texture2D(t, p)
    .rgb, vec3(6.)), 1.) * k; }`, { t: {
  value: shot.texture }, k: { value: 1 } },
  { transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor });
const glow = full(`uniform vec2 d;
  void main() { vec3 s = vec3(0.);
    for (int i = -8; i <= 8; i++) {
      vec3 c = texture2D(t, p + d * float(i))
        .rgb; if (k > .5) c = max(c - .85,
        0.);
      s += c * exp(-float(i * i) / 28.); }
    gl_FragColor = vec4(s / 9.4, 1.); }`, {
  t: { value: null }, k: { value: 1 },
  d: { value: new THREE.Vector2() } });
// far away, the sky and the field: more code
const COLS = LETTERS || 1;
const ROWS = round(COLS * H / W * .6);
const page = paint(COLS * 18, ROWS * 30,
  (c, w, h) => { c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);
    knit(c, 0, 0, w, h, ROWS, COLS,
      '#000000'); }, false);
const woven = film(0, FINE);
const weave = full(`uniform sampler2D page;
  void main() { vec3 c = texture2D(t, p).rgb;
    float w = texture2D(page, p).r;
    gl_FragColor = vec4(c * mix(k, 1.2, w),
      1.); }`, { t: { value: haze.texture },
  k: { value: .6 }, page: { value: page } });
if (LETTERS) near.background = woven.texture;
const print = full(`uniform sampler2D g;
  void main() {
  vec3 c = texture2D(t, p).rgb +
    texture2D(g, p).rgb * k;
  vec2 q = p - vec2(.5, .54);
  c *= .92 - .6 * dot(q, q);
  // bright yellow stays yellow
  c = c * (2.51 * c + .03) / (c * (2.43 * c +
    .59) + .14);
  c = mix(vec3(dot(c, vec3(.3, .6, .1))), c,
    1.08);
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
  #include <colorspace_fragment>
  }`, { t: { value: sum.texture }, g: {
  value: g2.texture }, k: { value: .35 } });

export function frame(f) {
  gl.autoClear = false;
  gl.toneMapping = THREE.NoToneMapping;
  const draw = (s, c, to) => {
    gl.setRenderTarget(to); gl.clear();
    gl.render(s, c); };
  shine(f, 0);
  const u = look(f + .25);
  field(f); draw(wide, eye, back);
  lensBlur.u.at.value = away;
  lensBlur.u.open.value = W * mix(.030, .0105,
    u);
  draw(lensBlur, flat, haze);
  if (LETTERS) draw(weave, flat, woven);
  gl.setRenderTarget(sum); gl.clear();
  for (let i = 0; i < LOOKS; i++) {
    const n = (i * 5 % LOOKS + .5) / LOOKS;
    const t = f + .5 * n;
    face(t); petals(t); nod(t); stalk();
    leaves(t); shine(t, i); look(t);
    eye.setViewOffset(W, H, (i * .618 % 1) -
      .5, n - .5, W, H);
    draw(near, eye, shot);
    eye.clearViewOffset();
    layer.u.k.value = 1 / LOOKS;
    gl.setRenderTarget(sum);
    gl.render(layer, flat); }
  const blur = (from, to, x, y, k) => {
    glow.u.t.value = from.texture;
    glow.u.d.value.set(x, y);
    glow.u.k.value = k;
    draw(glow, flat, to); };
  blur(sum, g1, 5 / W, 0, 1);
  blur(g1, g2, 0, 5 / H, 0);
  draw(print, flat, null);
  const now = words(f);
  gl.render(over, lens);
  return now;
}
