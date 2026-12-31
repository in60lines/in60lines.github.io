// in60lines
// New year, new running shoes. Then the
// months go by.
const KM = 0; // how far they ran
const TOMATOES = 9; // up to 9

import * as THREE from 'three';


const { sin, cos, sqrt, exp, abs, min, max,
  round, floor, PI } = Math;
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

// ---- when things happen, in frames -------
export const FRAMES = 216; // 7.2 s
const YEAR = ['jan', 'feb', 'mar', 'apr',
  'may', 'jun', 'jul', 'aug', 'sep', 'oct'];
const TURN = [14, 28, 42, 56, 70, 84, 98,
  122, 133]; // a page flies off
const LIFT = 10; // frames for one page
const GROW = [13, 92]; // sprout to plant
const COUNT = 76, STEP = 4; // 1, 2, 3 ... 9
const BUMP = 124; // the new pair is here
const AGAIN = 162; // and so is the sprout

// a smooth line through some points
const curve = (p) => (x) => {
  const n = p.length - 1;
  if (x <= p[0][0]) return p[0][1];
  if (x >= p[n][0]) return p[n][1];
  let i = 0;
  while (x > p[i + 1][0]) i++;
  const sl = (a, b) => (p[b][1] - p[a][1]) /
    (p[b][0] - p[a][0]);
  const h = p[i + 1][0] - p[i][0];
  const m0 = sl(max(0, i - 1), i + 1) * h;
  const m1 = sl(i, min(n, i + 2)) * h;
  const t = (x - p[i][0]) / h;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p[i][1] +
    (t3 - 2 * t2 + t) * m0 +
    (3 * t2 - 2 * t3) * p[i + 1][1] +
    (t3 - t2) * m1; };

// ---- shapes ------------------------------
// a sheet: at(u, v) = [x, y, z, (u, v)]
function sheet(nu, nv, at, loop = false) {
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
  if (loop) { // no seam where it closes
    const m = g.attributes.normal;
    const a = V3(), b = V3();
    for (let j = 0; j <= nv; j++) {
      const i = j * w, k = i + nu;
      a.fromBufferAttribute(m, i);
      b.fromBufferAttribute(m, k);
      a.add(b).normalize();
      m.setXYZ(i, a.x, a.y, a.z);
      m.setXYZ(k, a.x, a.y, a.z); } }
  return g; }
// a cord, or a flat band, along points
function band(pts, thick, up = V3(0, 1, 0),
  n = 48, ring = 10) {
  const c = new THREE.CatmullRomCurve3(pts);
  const at = Array.from({ length: n + 1 },
    (_, j) => { const p = c.getPoint(j / n);
      const t = c.getTangent(j / n);
      const a = up.clone().addScaledVector(t,
        -up.dot(t)).normalize();
      return [p, a, t.cross(a)]; });
  return sheet(ring, n, (u, v) => {
    const [p, a, b] = at[round(v * n)];
    const [h, w] = thick(v);
    const y = sin(-u * TAU) * h;
    const x = cos(-u * TAU) * w;
    return [p.x + a.x * y + b.x * x,
      p.y + a.y * y + b.y * x,
      p.z + a.z * y + b.z * x]; }, true); }
const cord = (r) => (t) => {
  const e = r * sqrt(clamp(min(t, 1 - t) *
    14));
  return [e, e]; };
// something painted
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
const stuff = (color, more = {}) =>
  new THREE.MeshStandardMaterial({ color,
    roughness: .8, envMapIntensity: .25,
    side: THREE.DoubleSide, ...more });

// ---- the stage ---------------------------
const W = innerWidth, H = innerHeight;
const BIG = W > 700;
const LOOKS = BIG ? 16 : 3; // per frame
const gl = new THREE.WebGLRenderer(
  { preserveDrawingBuffer: true });
gl.setSize(W, H);
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFShadowMap;
gl.toneMapping = THREE.NoToneMapping;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const add = (geo, mat, to = scene, x = 0,
  y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  to.add(o); return o; };
{ // what shiny things see
  const s = new THREE.Scene();
  const m = (c, k) => new THREE
    .MeshBasicMaterial({ color:
      C(c).multiplyScalar(k),
      side: THREE.DoubleSide });
  add(new THREE.SphereGeometry(9, 24, 12),
    m('#8fa3b8', .5), s);
  add(new THREE.PlaneGeometry(5, 7),
    m('#fff4e0', 9), s, -4, 4, 6)
    .lookAt(0, 0, 0);
  add(new THREE.PlaneGeometry(9, 2),
    m('#cfe4ff', 2.5), s, 3, 7, 3)
    .lookAt(0, 0, 0);
  add(new THREE.CircleGeometry(8, 24),
    m('#6b5a48', .5), s, 0, -4)
    .rotation.x = -PI / 2;
  const p = new THREE.PMREMGenerator(gl);
  scene.environment = p.fromScene(s, .02)
    .texture; }

// ---- a shoe ------------------------------
// s: 0 at the heel, 1 at the toe
const half = curve([[0, .36], [.12, .39],
  [.25, .385], [.42, .375], [.55, .44],
  [.72, .545], [.84, .53], [1, .44]]);
const ends = (s) => {
  const a = 1 - clamp(s / .15);
  const b = 1 - clamp((1 - s) / .22);
  return sqrt(1 - a * a) *
    sqrt(1 - b * b); };
const wide = (s) => half(s) * ends(s);
const turnIn = curve([[0, .02], [.4, .04],
  [.7, -.02], [1, -.13]]);
const rise = (s) => .20 * clamp((s - .66) /
  .34) ** 2 + .05 * clamp((.12 - s) /
  .12) ** 2;
const foam = curve([[0, .50], [.12, .47],
  [.35, .42], [.6, .34], [.8, .28],
  [1, .27]]);
const rim = curve([[0, 1.20], [.06, 1.17],
  [.15, 1.04], [.24, 1.02], [.32, 1.12],
  [.38, 1.16], [.5, 1.0], [.62, .82],
  [.72, .73], [.84, .675], [.93, .63],
  [1, .57]]);
const slit = curve([[0, .30], [.22, .29],
  [.32, .235], [.40, .15], [.5, .115],
  [.62, .09], [.70, .0], [1, 0]]);
const X = (s) => 1.5 - 3 * s;
// a point on the upper. k: which side,
// q: 0 at the sole, 1 at the top edge
function skin(k, s, q, out = 0) {
  const w = wide(s) * .97;
  const g = min(w * .72, slit(s));
  const y0 = rise(s) + foam(s) - .02;
  const toe = 1 - clamp((1 - s) / .11);
  const top = mix(y0, rim(s) + rise(s) * .8,
    sqrt(1 - toe * toe));
  const a = q * PI / 2;
  const fat = .035 * sin(PI * q) *
    ends(s);
  const z = g + (w - g) * cos(a) ** .72 +
    fat;
  const back = clamp(1 - s / .16);
  const x = X(s) + back * (.05 * sin(PI * q)
    - .10 * q * q);
  return V3(x, y0 + (top - y0) * sin(a) **
    .86 + out, turnIn(s) + k * (z + out *
    .5)); }
const S = (u) => (1 - cos(PI * u)) / 2;
// a closed line around the sole
const around = (u) => {
  const s = S(u * 2 % 2), k = u < .5 ? 1 :
    -1;
  return [s, k]; };
function edge(u) { // place, and outward
  const e = .0015, f = (u) => {
    const s = (1 - cos(TAU * u)) / 2;
    const k = sin(TAU * u) >= 0 ? 1 : -1;
    return [X(s), turnIn(s) + k * wide(s),
      s]; };
  const p = f(u), a = f(u - e), b = f(u + e);
  const x = b[0] - a[0], z = b[1] - a[1];
  const l = sqrt(x * x + z * z) + 1e-9;
  return [p[0], p[1], p[2], z / l, -x / l]; }
// the foam, from the ground up: out, height
const WALL = [[-.9, 0], [-.10, 0],
  [-.035, .03], [.015, .12], [.045, .28],
  [.05, .42], [.028, .50], [.022, .54],
  [.034, .60], [.042, .74], [.030, .90],
  [.0, .99], [-.04, 1.0], [-.10, .95]];
const EDGE = Array.from({ length: 361 },
  (_, i) => edge(i / 360));
const wall = (list, low, tall) =>
  sheet(360, list.length - 1, (u, v) => {
    const [x, z, s, nx, nz] =
      EDGE[round(u * 360)];
    let [o, y] = list[round(v *
      (list.length - 1))];
    // the heel sticks out a little
    o += .07 * clamp(1 - s / .22) *
      sin(PI * clamp(y * 1.1)) * (o > -.05);
    const c = o < -.5 ? 1 : 0;
    return [c ? X(clamp(s, .1, .9)) :
      x + nx * o, low(s, u) + tall(s) * y,
      c ? turnIn(s) : z + nz * o, u * 9, y];
  }, true);
const TREAD = [[-.9, 0], [-.09, 0],
  [-.03, .25], [-.02, 1], [-.1, 1.02]];

// what the upper is made of, drawn flat
function pattern(c, w, h, ink) {
  c.fillStyle = ink.main;
  c.fillRect(0, 0, w, h);
  // knit: small stitches in rows
  const d = 13;
  for (let y = 0; y < h / d; y++)
    for (let x = 0; x < w / d; x++) {
      c.fillStyle = ink.knit;
      c.beginPath();
      c.ellipse((x + y % 2 / 2) * d, y * d,
        d * .20, d * .36, .5, 0, TAU);
      c.fill(); }
  const shape = (color, line, path) => {
    c.beginPath(); path(); c.closePath();
    c.fillStyle = color; c.fill();
    if (!line) return;
    c.strokeStyle = line; c.lineWidth = 5;
    c.stroke(); };
  const Y = (q) => h - q * h;
  // growing dots along the side
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < 5; j++) {
      const s = .27 + i * .021;
      const q = .30 + j * .085 + (i % 2) *
        .042;
      c.fillStyle = ink.hole;
      c.beginPath();
      c.ellipse(s * w, Y(q), 3 + 8 *
        sin(PI * i / 16), 4 + 11 *
        sin(PI * i / 16), 0, 0, TAU);
      c.fill(); }
  // toe, heel, and the part with the holes
  shape(ink.panel, ink.seam, () => {
    c.moveTo(w, 0); c.lineTo(w * .905, 0);
    c.bezierCurveTo(w * .88, h * .45,
      w * .80, h * .72, w * .70, h);
    c.lineTo(w, h); });
  shape(ink.panel, ink.seam, () => {
    c.moveTo(0, h * .10);
    c.bezierCurveTo(w * .09, h * .18,
      w * .13, h * .52, w * .24, h);
    c.lineTo(0, h); });
  shape(ink.panel, ink.seam, () => {
    c.moveTo(w * .35, 0);
    c.lineTo(w * .36, h * .27);
    c.bezierCurveTo(w * .46, h * .20,
      w * .62, h * .24, w * .735, h * .30);
    c.lineTo(w * .735, 0); });
  // the rim above the sole
  shape(ink.panel, ink.seam, () => {
    c.moveTo(0, h); c.lineTo(0, h * .9);
    c.lineTo(w, h * .86); c.lineTo(w, h); });
}
const PLAIN = { main: '#808080',
  knit: '#5c5c5c', panel: '#c8c8c8',
  seam: '#484848', hole: '#181818' };
const relief = paint(2048, 1024, (c, w, h) =>
  pattern(c, w, h, PLAIN), false);

function shoe(look, side) {
  const all = new THREE.Group();
  all.scale.z = side;
  const cloth = stuff('#ffffff', {
    map: paint(2048, 1024, (c, w, h) =>
      pattern(c, w, h, look)),
    bumpMap: relief, bumpScale: 2.2,
    roughness: .78 });
  const lining = stuff(look.inside,
    { roughness: .95 });
  const trim = stuff(look.trim);
  const lace = stuff(look.lace,
    { roughness: .9 });
  for (const k of [-1, 1]) {
    add(sheet(110, 26, (u, q) => { const s =
      S(u); const p = skin(k, s, q);
      return [p.x, p.y, p.z, s, q]; }),
      cloth, all);
    add(sheet(40, 12, (u, q) => { const s =
      .02 + u * .40; const p = skin(k, s,
      q * .97); const c = turnIn(s);
      return [mix(p.x, X(.2), .07), p.y,
        c + (p.z - c) * .82]; }), lining,
      all); }
  add(wall(WALL, (s) => rise(s) + .045,
    (s) => foam(s) - .015), stuff(look.foam,
    { roughness: .55 }), all);
  add(wall(TREAD, (s, u) => rise(s) + (sin(u
    * TAU * 34) > .55 ? .035 : 0),
    () => .085), stuff(look.tread,
    { roughness: .7 }), all);
  // the soft edge you put your foot through
  const lip = [];
  for (let i = -14; i <= 14; i++) {
    const s = .385 * abs(i / 14) ** 1.25;
    const p = skin(i < 0 ? 1 : -1, s, 1);
    lip.push(p.add(V3(0, -.015, 0))); }
  add(band(lip, (t) => { const r = .062 +
    .014 * cos((t - .5) * 9);
    return [r, r * .9]; }, undefined, 110,
    14), trim, all);
  for (const k of [-1, 1]) add(band(
    [.37, .45, .53, .61, .69].map((s) =>
      skin(k, s, 1)), cord(.028)), trim,
    all);
  // tongue
  const tip = curve([[.30, 1.36],
    [.34, 1.27], [.40, 1.15], [.5, .985],
    [.62, .80], [.74, .66]]);
  add(sheet(20, 40, (u, v) => {
    const s = mix(.75, .30, v);
    const e = sqrt(clamp((1 - v) * 9)) *
      sqrt(clamp(v * 9));
    const x = cos(-u * TAU), y = sin(-u *
      TAU);
    const w = mix(.13, .235, ease(v * 1.4))
      * mix(.6, 1, e);
    return [X(s) + y * .03, tip(s) + rise(s)
      + y * .042 * e - x * x * w * w * .9,
      turnIn(s) + x * w]; }, true),
    cloth.clone(), all).material.map = null;
  all.children.at(-1).material.color
    .set(look.main);
  all.children.at(-1).material.bumpMap =
    null;
  // laces
  const flat = (t) => [.017, .040];
  const holes = [.405, .455, .505, .555,
    .605, .655];
  const eye = (k, i, q = .86) =>
    skin(k, holes[i], q, .012);
  const over = (a, b, h) => {
    const m = a.clone().lerp(b, .5);
    m.y = max(a.y, b.y) + h;
    const l = a.clone().lerp(m, .55);
    const r = b.clone().lerp(m, .55);
    l.y += h * .62; r.y += h * .62;
    return [a, l, m, r, b]; };
  for (let i = 0; i < 5; i++) for (const k of
    [-1, 1]) add(band(over(eye(k, i),
      eye(-k, i + 1), .055 + (k > 0) * .02),
      flat, V3(-.45, 1, 0), 26, 8), lace,
      all);
  add(band(over(eye(1, 5), eye(-1, 5), .05),
    flat, V3(-.3, 1, 0), 26, 8), lace, all);
  const ring = new THREE.TorusGeometry(.034,
    .011, 8, 18);
  for (const k of [-1, 1]) for (let i = 0;
    i < 6; i++) { const p = eye(k, i, .84);
    const n = skin(k, holes[i], .84, .1).sub(
      skin(k, holes[i], .84));
    const m = add(ring, trim, all, p.x, p.y,
      p.z);
    m.lookAt(p.clone().add(V3(0, .5, k))); }
  // the bow
  const knot = skin(1, .385, 1).lerp(
    skin(-1, .385, 1), .5);
  knot.y += .15; knot.x -= .02;
  const at = (x, y, z) => knot.clone().add(
    V3(x, y, z));
  for (const k of [-1, 1]) {
    add(band([at(0, 0, 0), at(-.06, .10,
      k * .16), at(-.13, .04, k * .37),
      at(-.17, -.14, k * .47), at(-.12,
      -.20, k * .42), at(-.05, -.06,
      k * .24), at(0, 0, 0)], flat,
      V3(-1, .3, 0), 50, 8), lace, all);
    add(band([at(0, 0, 0), at(.05, .04,
      k * .16), at(.09, -.14, k * .36),
      at(.05, -.36, k * .45), at(.08, -.50,
      k * .47)], (t) => t > .9 ? [.02, .02]
      : [.017, .040], V3(1, .3, 0), 40, 8),
      lace, all); }
  const k = add(new THREE.SphereGeometry(1,
    16, 12), lace, all, ...knot);
  k.scale.set(.062, .05, .072);
  // a loop to pull at the heel
  const h = skin(1, 0, 1);
  add(band([h.clone().add(V3(.03, -.20, 0)),
    h.clone().add(V3(.09, .02, 0)),
    h.clone().add(V3(.07, .15, 0)),
    h.clone().add(V3(-.01, .14, 0)),
    h.clone().add(V3(-.05, -.02, 0))],
    () => [.014, .06], V3(1, .2, 0), 30, 8),
    trim, all);
  return all; }

// earth, up to the brim
const soil = stuff('#4a3020', { roughness: 1,
  bumpScale: 4, bumpMap: paint(256, 256,
    (c, w, h) => { for (let i = 0; i < 5000;
      i++) { const g = floor(rnd() * 255);
      c.fillStyle = `rgb(${g},${g},${g})`;
      c.beginPath(); c.arc(rnd() * w, rnd() *
        h, 1 + rnd() * 5, 0, TAU); c.fill();
    } }, false) });
function earth(to) {
  add(sheet(40, 10, (u, v) => {
    const s = .015 + S(u) * .37;
    const g = min(wide(s) * .72, slit(s)) *
      .98, x = v * 2 - 1;
    return [X(s) - .02, .97 + .05 * sin(u * 9
      + v * 5) * sin(v * 7) + .07 * sin(PI *
      u) * (1 - x * x), turnIn(s) + g * x,
      u * 2, v]; }), soil, to);
  const n = 70, o = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(1, 0),
    soil, n);
  const m = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const s = .05 + rnd() * .29;
    m.position.set(X(s), 1.0 + .06 * sin(PI *
      (s - .03) / .32), turnIn(s) + (rnd() -
      .5) * 1.5 * slit(s));
    m.rotation.set(rnd() * 6, rnd() * 6, 0);
    m.scale.setScalar(.012 + .03 * rnd() **
      2);
    m.updateMatrix(); o.setMatrixAt(i,
      m.matrix); }
  o.castShadow = o.receiveShadow = true;
  to.add(o); }

// ---- a tomato plant ----------------------
const LEAF_PIC = paint(256, 256, (c, w,
  h) => {
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = '#e9ffc0';
  const v = c.createLinearGradient(0, 0, 0,
    h);
  v.addColorStop(0, '#b8c8b0');
  v.addColorStop(.5, '#ffffff');
  v.addColorStop(1, '#b8c8b0');
  c.fillStyle = v; c.fillRect(0, 0, w, h);
  c.lineWidth = 9; c.beginPath();
  c.moveTo(0, h / 2); c.lineTo(w, h / 2);
  c.stroke(); c.lineWidth = 4;
  for (let i = 0; i < 7; i++) for (const k of
    [-1, 1]) { const x = 14 + i * 34;
    c.beginPath(); c.moveTo(x, h / 2);
    c.quadraticCurveTo(x + 26, h / 2 + k *
      34, x + 44, h / 2 + k * 110);
    c.stroke(); } });
const green = stuff('#ffffff', {
  map: LEAF_PIC, bumpMap: LEAF_PIC,
  bumpScale: 3, roughness: .62 });
// light comes through a leaf
green.onBeforeCompile = (s) => {
  s.fragmentShader = s.fragmentShader
    .replace('#include <opaque_fragment>',
    `outgoingLight += diffuseColor.rgb *
      vec3(.9, 1., .35) * .16;
    #include <opaque_fragment>`); };
// many small sheets as one
function join(list) {
  const p = [], n = [], t = [], q = [];
  for (const g of list) {
    const k = p.length / 3;
    p.push(...g.attributes.position.array);
    n.push(...g.attributes.normal.array);
    t.push(...g.attributes.uv.array);
    for (const i of g.index.array)
      q.push(i + k); }
  const g = new THREE.BufferGeometry();
  const f = (a, m) =>
    new THREE.Float32BufferAttribute(a, m);
  g.setAttribute('position', f(p, 3));
  g.setAttribute('normal', f(n, 3));
  g.setAttribute('uv', f(t, 2));
  g.setIndex(q); return g; }
// one blade from (x, z), pointing at a
const sag = (x) => .16 * x - .42 * x * x;
function blade(x, z, a, len, fat, teeth) {
  return sheet(26, 6, (u, v) => {
    const k = v * 2 - 1;
    const saw = 1 - (u * teeth % 1);
    let w = sin(PI * u ** .62) ** .75 * fat *
      (teeth ? .74 + .42 * saw : 1);
    if (u > .985) w = 0;
    const l = u * len + abs(k) * w * .25 *
      (teeth ? 1 : 0);
    const X = x + cos(a) * l - sin(a) * w *
      k;
    const Z = z + sin(a) * l + cos(a) * w *
      k;
    return [X, sag(X) + abs(k) * w * .34 -
      u * u * len * .22 + .012 * sin(u * 19)
      * k, Z, u, v]; }); }
const LEAF = (() => { const l = [];
  const pair = (x, len, a) => {
    for (const k of [-1, 1]) l.push(blade(x,
      k * .01, k * a, len, len * .30, 4)); };
  l.push(blade(.62, 0, 0, .42, .15, 5));
  pair(.60, .34, 1.0); pair(.38, .30, 1.15);
  pair(.52, .10, 1.3);
  pair(.19, .19, 1.25);
  l.push(sheet(6, 10, (u, v) => { const r =
    .013 * (1.4 - v), x = v * .64;
    return [x, sag(x) + r * sin(u * TAU), r
      * cos(u * TAU), .5, .5]; }));
  return join(l); })();
const SEED = blade(0, 0, 0, .55, .115, 0);

// the main stem and two arms
const WAY = [
  [[.98, .85, 0], [.94, 1.4, .05],
    [.84, 1.9, .02], [.90, 2.45, .0],
    [.74, 2.90, .02], [.78, 3.32, .05]],
  [[.88, 1.62, .03], [.55, 1.95, .2],
    [.12, 2.45, .26], [-.22, 2.82, .24],
    [-.42, 2.92, .2]],
  [[.86, 2.1, .02], [1.06, 2.38, .16],
    [1.26, 2.72, .2], [1.36, 3.02, .12],
    [1.42, 3.22, .1]]].map((w) =>
  new THREE.CatmullRomCurve3(w.map((p) =>
    V3(...p))));
const FIRST = .37; // a sprout, at frame 0
// arm, place on it, direction, lift, size
const LEAVES = [
  [0, .325, 200, 48, .62],
  [0, .350, 340, 58, .56],
  [0, .40, 168, 12, .75],
  [0, .45, 14, 12, .72],
  [0, .50, 145, 22, .95],
  [0, .57, 40, 18, .92],
  [0, .64, 165, 20, .88],
  [0, .70, 18, 22, .9],
  [0, .76, 140, 30, .92],
  [0, .83, 25, 18, .8],
  [0, .89, 160, 20, .75],
  [0, .94, 22, 26, .65],
  [0, .99, 165, 40, .5],
  [1, .30, 110, 15, .8],
  [1, .52, 160, 4, .8],
  [1, .72, 75, 42, .8],
  [1, .88, 170, 18, .7],
  [1, .98, 160, 22, .5],
  [2, .30, 30, 5, .8],
  [2, .55, 80, 25, .8],
  [2, .74, 12, 10, .7],
  [2, .88, 160, 28, .6],
  [2, .99, 30, 35, .5]];
// arm, place on it, then where it hangs
const FRUIT = [
  [1, .60, -.04, 2.06, .60],
  [1, .84, -.52, 2.44, .48],
  [1, .62, -.48, 1.96, .50],
  [0, .74, .36, 2.66, .48],
  [0, .80, .82, 2.76, .50],
  [0, .72, .56, 2.22, .60],
  [2, .56, 1.05, 2.30, .56],
  [2, .74, 1.43, 2.54, .48],
  [2, .60, 1.44, 2.06, .50]];
const SIZE = .212;
const ball = new THREE.SphereGeometry(1, 48,
  32);
{ const p = ball.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const y = p.getY(i), r = sqrt(x * x + z *
      z);
    const a = Math.atan2(z, x);
    const l = 1 + .035 * cos(a * 5) *
      clamp(y + .5) * r;
    p.setXYZ(i, x * l, y * .88 - .20 * exp(-r
      * r * 9) * (y > 0), z * l); }
  ball.computeVertexNormals(); }
const star = join(Array.from({ length: 6 },
  (_, i) => sheet(8, 4, (u, v) => {
    const a = i / 6 * TAU, k = v * 2 - 1;
    const w = .15 * sin(PI * min(1, u * .9 +
      .1)) * (1 - u) ** .4;
    const r = u * .74;
    return [cos(a) * r - sin(a) * w * k,
      .74 + .10 * sin(u * 3.6) - .34 * u * u
      + abs(k) * w * .3, sin(a) * r + cos(a)
      * w * k, u, .5]; })));
const petal = join(Array.from({ length: 5 },
  (_, i) => sheet(8, 4, (u, v) => {
    const a = i / 5 * TAU, k = v * 2 - 1;
    const w = .22 * sin(PI * u ** .7);
    return [cos(a) * u - sin(a) * w * k,
      .25 - .5 * u * u, sin(a) * u + cos(a) *
      w * k, u, .5]; })));
const glossy = new THREE
  .MeshPhysicalMaterial({
  roughness: .42, clearcoat: .45,
  clearcoatRoughness: .34,
  envMapIntensity: .8 });
const UNRIPE = C('#9dbb4a'), TURNING =
  C('#f0a028'), RIPE = C('#dd1408');
const O = new THREE.Object3D();
const M = new THREE.Matrix4();
const face = V3(-.12, .62, .78);

function plant(to, arms) {
  const many = (geo, mat, n) => {
    const o = new THREE.InstancedMesh(geo,
      mat, n);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    to.add(o); return o; };
  const list = LEAVES.filter((l) =>
    l[0] < arms).slice(0, arms > 1 ? 99 : 2);
  const fruit = arms > 1 ?
    FRUIT.slice(0, TOMATOES) : [];
  const leaves = many(LEAF, green,
    list.length);
  const seeds = many(SEED, green, 2);
  list.forEach((_, i) => leaves.setColorAt(i,
    C(['#4f9a34', '#5fae3c', '#438a34']
      [i % 3])));
  [0, 1].forEach((i) => seeds.setColorAt(i,
    C('#74c044')));
  const balls = fruit.map(() => {
    const m = glossy.clone();
    return [add(ball, m, to), add(star,
      stuff('#4c9a34'), to), add(petal,
      stuff('#ffd21c', { emissive: '#5a3c00'
      }), to)]; });
  // every stalk: a tube that is drawn anew
  const N = 40, R = 8;
  const stalk = stuff('#79b548',
    { roughness: .6 });
  const tubes = [...WAY.slice(0, arms),
    ...fruit].map(() => { const o = add(
    sheet(R, N, () => [0, 0, 0]), stalk, to);
    o.frustumCulled = false; return o; });
  const tube = (o, at, thick) => {
    const p = o.geometry.attributes.position;
    const n = o.geometry.attributes.normal;
    let k = 0, a = at(0), t = V3();
    for (let j = 0; j <= N; j++) {
      const b = at(min(1, (j + 1) / N));
      if (j < N) t = b.clone().sub(a)
        .normalize();
      const x = V3(0, 0, 1).cross(t)
        .normalize();
      const z = x.clone().cross(t);
      const r = thick(j / N);
      for (let i = 0; i <= R; i++, k++) {
        const c = cos(i / R * TAU);
        const s = sin(i / R * TAU);
        const nx = x.x * c + z.x * s;
        const ny = x.y * c + z.y * s;
        const nz = x.z * c + z.z * s;
        n.setXYZ(k, nx, ny, nz);
        p.setXYZ(k, a.x + nx * r, a.y + ny *
          r, a.z + nz * r); }
      a = b; }
    p.needsUpdate = n.needsUpdate = true; };

  // k: how much of it has grown
  return (k, f, lean) => {
    to.visible = k > .001;
    if (!to.visible) return;
    const bend = (p) => { // wind, and shoves
      const h = max(0, p.y - .95);
      const w = .012 * sin(f * .13 + p.y *
        1.3) * h + lean * h ** 1.5;
      p.x += w; p.y -= abs(w) * .22 * h;
      p.z += .008 * sin(f * .10 + 2 + p.y) *
        h;
      return p; };
    const had = [k, clamp((k - .34) / .5),
      clamp((k - .46) / .5)];
    const where = (a, p) => bend(WAY[a]
      .getPoint(clamp(p, 0, 1)));
    for (let a = 0; a < arms; a++)
      tube(tubes[a], (t) => where(a, t *
        max(.001, had[a])), (t) => (a ? .034
        : mix(.030, .055, ease(k * 1.3))) *
        (1.1 - .72 * t) * ease(had[a] * 8));
    const put = (o, i, p, dir, lift, size) =>
    { const a = dir * RAD, e = lift * RAD;
      const x = V3(cos(a) * cos(e), sin(e),
        -sin(a) * cos(e));
      const z = x.clone().cross(face)
        .normalize(); // shows its face
      const y = z.clone().cross(x);
      M.makeBasis(x, y, z); M.scale(V3(size,
        size, size)); M.setPosition(p);
      o.setMatrixAt(i, M); };
    list.forEach(([a, p, dir, lift, size],
      i) => {
      const g = ease((had[a] - p + .06) /
        .22);
      const o = where(a, min(p, had[a]));
      if (i > 1) o.z -= .10;
      const nod = 4 * sin(f * .12 + i * 1.9);
      put(leaves, i, o, dir + lean * 30,
        mix(80, lift, g) + nod,
        max(1e-4, size * g)); });
    leaves.instanceMatrix.needsUpdate = true;
    [188, 352].forEach((dir, i) => put(seeds,
      i, where(0, min(k, .285)), dir, mix(85,
      20, ease(k / FIRST)) + 3 * sin(f * .12
      + i * 2), 1e-4 + 1.0 * ease(k / .27)));
    seeds.instanceMatrix.needsUpdate = true;
    fruit.forEach(([a, p, x, y, z], i) => {
      const [b, s, w] = balls[i];
      const seen = COUNT + i * STEP;
      const t0 = 42 + i * 1.6;
      const open = part(f, t0, t0 + 9);
      const fat = part(f, t0 + 7, seen + 2);
      const from = where(a, p);
      const end = bend(V3(x, y, z));
      end.lerp(from, 1 - mix(.55, 1, fat) *
        open);
      const r = SIZE * mix(.10, 1, fat);
      const t = (f - seen) / 9;
      const pop = t > 0 && t < 1.6 ? .20 *
        exp(-3.2 * t) * sin(t * 6) : 0;
      const size = r * (1 + pop);
      const mid = from.clone().lerp(end, .5);
      mid.y = max(from.y, end.y + r) + .10;
      mid.z += .10;
      const top = end.clone().add(V3(0, r *
        .72, 0));
      const c = new THREE
        .QuadraticBezierCurve3(from, mid,
          top);
      tube(tubes[arms + i], (t) =>
        c.getPoint(t), () => .017 * open);
      b.position.copy(end);
      b.scale.setScalar(max(1e-4, size *
        clamp(fat * 6)));
      b.rotation.set(.12 * sin(i * 4), i * 2,
        .16 * sin(i * 7) + .03 * sin(f * .14
        + i));
      s.position.copy(end);
      s.rotation.copy(b.rotation);
      s.scale.setScalar(max(1e-4, size *
        clamp(fat * 6)));
      w.position.copy(end);
      w.rotation.set(1.1, i, .3);
      w.scale.setScalar(max(1e-4, .15 * open
        * (1 - part(f, t0 + 12, t0 + 20))));
      const red = part(f, seen - 3, seen +
        2);
      b.material.color.copy(UNRIPE).lerp(
        TURNING, part(f, seen - 16, seen -
        3)).lerp(RIPE, red); });
  }; }

// ---- two pairs ---------------------------
const WHITE = { main: '#f6f5f1',
  knit: '#dfe1e2', panel: '#e6e9ea',
  seam: '#b9c0c6', hole: '#a9b0b6',
  inside: '#cfd3d6', trim: '#e6e8e9',
  lace: '#ffffff', foam: '#f7f6f2',
  tread: '#aab1b7' };
const BLUE = { main: '#1f5cf0',
  knit: '#1648cc', panel: '#1a4fdc',
  seam: '#0d2f94', hole: '#8fc4ff',
  inside: '#12349c', trim: '#1a4bd0',
  lace: '#f4f7ff', foam: '#f7f8fa',
  tread: '#1b2f63' };
function pair(look) {
  const all = new THREE.Group();
  const near = shoe(look, 1);
  near.rotation.y = 9 * RAD;
  near.position.set(-.08, .1, .30);
  const far = shoe(look, -1);
  far.rotation.y = 3 * RAD;
  far.position.set(.16, .1, -.86);
  all.add(far, near); earth(near);
  scene.add(all); all.near = near;
  return all; }
const old = pair(WHITE), fresh = pair(BLUE);
const bush = new THREE.Group();
const baby = new THREE.Group();
old.near.add(bush); fresh.near.add(baby);
const growOld = plant(bush, 3);
const growNew = plant(baby, 1);

// "-50%"
const tag = new THREE.Group();
{ const w = 1.02, h = .50;
  const face = paint(816, 400, (c, W, H) => {
    c.fillStyle = '#e3211a';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#ffffff';
    c.font = '900 270px Inter, sans-serif';
    c.textAlign = 'center';
    c.fillText('-50%', W / 2, 298, 740); });
  const r = .07, s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h);
  s.lineTo(w / 2 - r, -h);
  s.quadraticCurveTo(w / 2, -h, w / 2, -h +
    r);
  s.lineTo(w / 2, -r);
  s.quadraticCurveTo(w / 2, 0, w / 2 - r,
    0);
  s.lineTo(.09, 0); s.lineTo(.05, .12);
  s.lineTo(-.05, .12); s.lineTo(-.09, 0);
  s.lineTo(-w / 2 + r, 0);
  s.quadraticCurveTo(-w / 2, 0, -w / 2, -r);
  s.lineTo(-w / 2, -h + r);
  s.quadraticCurveTo(-w / 2, -h, -w / 2 + r,
    -h);
  const g = new THREE.ShapeGeometry(s);
  const p = g.attributes.position;
  const t = g.attributes.uv;
  for (let i = 0; i < p.count; i++)
    t.setXY(i, p.getX(i) / w + .5, 1 +
      min(0, p.getY(i)) / h);
  const o = add(g, stuff('#ffffff', { map:
    face, roughness: .6 }), tag, 0, -.40);
  add(band([V3(0, 0, 0), V3(.03, -.16, .02),
    V3(0, -.33, .0)], () => [.011, .011]),
    stuff('#f4f0e6'), tag); }
fresh.add(tag);

// ---- the door ----------------------------
const WALL_Z = -1.72;
const brush = paint(512, 512, (c, w, h) => {
  c.fillStyle = '#808080';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 1500; i++) { const g =
    floor(90 + rnd() * 80);
    c.fillStyle = `rgba(${g},${g},${g},.35)`;
    c.fillRect(rnd() * w, rnd() * h - 60,
      1 + rnd() * 2, 60 + rnd() * 160); } },
  false);
const YELLOW = '#f0ad14';
const door = stuff(YELLOW, { roughness: .5,
  bumpMap: brush, bumpScale: .9,
  envMapIntensity: .3 });
const box = (w, h, d, x, y, z, mat,
  r = .035) => { // with round edges
  const a = w / 2 - r, b = h / 2 - r;
  const s = new THREE.Shape([[-a, -b],
    [a, -b], [a, b], [-a, b]].map((q) =>
    new THREE.Vector2(...q)));
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d - r * 2, bevelSize: r,
    bevelThickness: r, bevelSegments: 5 });
  g.translate(0, 0, r - d / 2);
  return add(g, mat, scene, x, y, z); };
box(6, 9, .2, -.9, 4.2, WALL_Z - .16, door);
box(1.1, 9, .16, -2.62, 4.2, WALL_Z, door);
box(.62, 9, .16, 1.80, 4.2, WALL_Z, door);
box(4.4, .62, .16, -.4, .38, WALL_Z, door);
box(4.4, .50, .16, -.4, 2.62, WALL_Z, door);
for (const [y, h] of [[1.53, 1.36],
  [5.2, 4.36]]) { const x = -.29;
  box(3.20, h, .08, x, y, WALL_Z - .06,
    door, .03); }
const white = stuff('#ece7dc',
  { roughness: .55 });
box(.62, 9.4, .42, 2.48, 4.2, WALL_Z + .02,
  white);
box(6, .10, .5, 0, .0, WALL_Z + .18,
  stuff('#8d8578', { roughness: .45 }));
{ const brass = stuff('#d9a441', {
    metalness: 1, roughness: .22,
    envMapIntensity: 1.5 });
  const y = 5.02, x = 1.80;
  const o = add(new THREE.CylinderGeometry(
    .20, .22, .05, 40), brass, scene, x, y,
    WALL_Z + .10);
  o.rotation.x = PI / 2;
  const n = add(new THREE.CylinderGeometry(
    .07, .09, .24, 24), brass, scene, x, y,
    WALL_Z + .2);
  n.rotation.x = PI / 2;
  add(new THREE.SphereGeometry(.185, 40, 28),
    brass, scene, x, y, WALL_Z + .40)
    .scale.z = .8; }
// step, and the mat
const speck = paint(1024, 1024, (c, w, h) => {
  c.fillStyle = '#b9b3aa';
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) {
    c.fillStyle = ['#a29c94', '#cfcac1',
      '#8b8680', '#dcd7cd'][i % 4];
    c.globalAlpha = .5;
    c.fillRect(rnd() * w, rnd() * h, 1 +
      rnd() * 3, 1 + rnd() * 3); } });
{ const g = new THREE.PlaneGeometry(16, 16);
  const o = add(g, stuff('#ffffff', {
    map: speck, roughness: .85 }), scene, 0,
    0, 5);
  speck.repeat.set(3, 3);
  o.rotation.x = -PI / 2; }
const MAT = [4.3, 2.35, -.12];
box(MAT[0], .08, MAT[1], 0, .04, MAT[2],
  stuff('#2c3140', { roughness: 1 }), .03);
{ const n = BIG ? 26000 : 6000;
  const g = new THREE.ConeGeometry(.011, .09,
    3); g.translate(0, .045, 0);
  const o = new THREE.InstancedMesh(g,
    stuff('#ffffff', { roughness: 1 }), n);
  const c = ['#39404f', '#2b303d', '#4a5162',
    '#333947'].map(C);
  for (let i = 0; i < n; i++) {
    O.position.set((rnd() - .5) * MAT[0] *
      .985, .065, MAT[2] + (rnd() - .5) *
      MAT[1] * .97);
    O.rotation.set((rnd() - .5) * .9, 0,
      (rnd() - .5) * .9);
    O.updateMatrix(); o.setMatrixAt(i,
      O.matrix);
    o.setColorAt(i, c[i % 4]); }
  o.receiveShadow = true;
  scene.add(o); }

// ---- the calendar ------------------------
const CAL = { x: -1.20, y: 5.94, w: 1.98,
  page: 1.14, h: 2.36, z: WALL_Z + .14 };
const INK = '#1c2233';
const cardMat = stuff('#fbf8f0',
  { roughness: .75 });
box(CAL.w, CAL.h, .05, CAL.x, CAL.y - CAL.h /
  2, CAL.z, cardMat, .02);
const label = (w, h, draw, x, y, z = .034) =>
  { const o = add(new THREE.PlaneGeometry(w,
    h), stuff('#ffffff', { transparent: true,
    map: paint(round(w * 420), round(h *
      420), draw) }), scene, CAL.x + x,
    CAL.y + y, CAL.z + z);
  o.castShadow = false; return o; };
// somebody who does run
function runner(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.strokeStyle = c.fillStyle = INK;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath(); c.arc(17, -62, 13, 0, TAU);
  c.fill();
  const l = (w, ...p) => { c.lineWidth = w;
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 2; i < p.length; i += 2)
      c.lineTo(p[i], p[i + 1]);
    c.stroke(); };
  l(21, 5, -36, -6, -2);
  l(11, 5, -40, -20, -36, -31, -16);
  l(11, 7, -38, 20, -18, 39, -25);
  l(13, -5, 0, 20, 12, 13, 42);
  l(13, -7, 0, -16, 27, -45, 29);
  c.restore(); }
label(1.9, .62, (c, w, h) => {
  runner(c, w * .19, h * .56, 1.72);
  c.fillStyle = INK;
  c.font = '800 178px Inter, sans-serif';
  c.fillText(KM + ' km', w * .36, h * .75,
    w * .62); }, 0, -1.43);
// the tally: a number and a tomato
const tally = Array.from({ length: 9 },
  (_, i) => label(.62, .62, (c, w, h) => {
  c.fillStyle = '#d3160b';
  c.textAlign = 'center';
  c.font = '900 230px Inter, sans-serif';
  c.fillText(i + 1, w * .5, h * .82); },
  -.36, -1.98, .036));
const icon = label(.56, .56, (c, w, h) => {
  const x = w / 2, y = h * .57;
  c.fillStyle = '#dd1a0d'; c.beginPath();
  c.ellipse(x, y, w * .40, h * .35, 0, 0,
    TAU); c.fill();
  c.fillStyle = '#ffffff';
  c.globalAlpha = .55; c.beginPath();
  c.ellipse(x - w * .19, y - h * .10, w *
    .06, h * .10, .6, 0, TAU); c.fill();
  c.globalAlpha = 1;
  c.fillStyle = '#3f8f2f';
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU - PI / 2;
    c.beginPath();
    c.moveTo(x + cos(a + 1.2) * w * .05, y -
      h * .27 + sin(a + 1.2) * h * .04);
    c.lineTo(x + cos(a) * w * .25, y - h *
      .27 + sin(a) * h * .14);
    c.lineTo(x + cos(a - 1.2) * w * .05, y -
      h * .27 + sin(a - 1.2) * h * .04);
    c.fill(); } }, .32, -1.96, .036);
// ten pages on two rings
const TINT = ['#4aa3df', '#6f8fe0',
  '#3fb58f', '#58b947', '#9cc02c',
  '#f0b51d', '#f58a1f', '#ee5a24',
  '#d9822b', '#b5561f'];
const blank = (s) => { // the back
  s.fragmentShader = s.fragmentShader
    .replace('#include <map_fragment>',
    `#include <map_fragment>
    if (!gl_FrontFacing) diffuseColor.rgb =
      vec3(.9, .89, .86);`); };
const pages = YEAR.map((m, i) => {
  const t = paint(840, 484, (c, w, h) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = TINT[i];
    c.fillRect(0, 0, w, h * .20);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.font = '900 320px Inter, sans-serif';
    c.fillText(m, w / 2, h * .80, w * .92);
  });
  const o = add(sheet(4, 26, (u, v) => [-u,
    v, 0, 1 - u, 1 - v]), stuff('#ffffff', {
    map: t, roughness: .7 }), scene,
    CAL.x, CAL.y, CAL.z);
  o.material.onBeforeCompile = blank;
  o.frustumCulled = false; return o; });
const wire = stuff('#4b5160', { metalness: .8,
  roughness: .35, envMapIntensity: 1 });
for (let i = 0; i < 11; i++) { const o = add(
  new THREE.TorusGeometry(.055, .012, 8, 20),
  wire, scene, CAL.x + (i - 5) * .172,
  CAL.y - .015, CAL.z + .03);
  o.rotation.y = PI / 2; }
function flip(i, f) { // up, off, gone
  const o = pages[i];
  const t = i < TURN.length ? (f - TURN[i]) /
    LIFT : 0;
  const last = i ? (f - TURN[i - 1]) / LIFT :
    2;
  o.visible = t < 1 && last > -.1;
  if (!o.visible) return;
  const p = o.geometry.attributes.position;
  const w = CAL.w - .10;
  const a = ease(t * 1.25);
  const off = clamp((t - .5) / .5);
  let y = 1.9 * off * off;
  let z = .036 + (9 - i) * .0004;
  const n = 26, d = CAL.page / n;
  for (let j = 0; j <= n; j++) {
    for (let k = 0; k < 5; k++)
      p.setXYZ(j * 5 + k, (.5 - k / 4) * w,
        y - .02, z);
    // the free end is late
    const late = clamp(a * 1.35 - .35 * j /
      n);
    const b = late * PI * 1.0;
    y -= cos(b) * d; z += sin(b) * d; }
  p.needsUpdate = true;
  o.geometry.computeVertexNormals(); }

// ---- light: one sun, and all of the sky --
const sun = new THREE.DirectionalLight(
  '#ffffff', 1);
const sky = new THREE.DirectionalLight(
  '#ffffff', 1);
for (const [l, n] of [[sun, 2048],
  [sky, 1024]]) {
  l.castShadow = true;
  l.shadow.mapSize.set(BIG ? n : n / 2,
    BIG ? n : n / 2);
  const c = l.shadow.camera;
  c.left = -4.2; c.right = 4.2;
  c.top = 4.6; c.bottom = -4.6;
  c.near = 1; c.far = 30;
  l.shadow.normalBias = .02;
  l.shadow.bias = -.0006;
  l.shadow.radius = l === sky ? 4 : 1.6;
  l.target.position.set(0, 2.7, -.4);
  scene.add(l, l.target); }
scene.add(new THREE.HemisphereLight(
  '#dfeaff', '#c98f3a', .38));
// where the sky light comes from this time
const DOME = Array.from({ length: LOOKS },
  (_, i) => { const u = (i + .5) / LOOKS;
    const a = i * 2.39996 + .6;
    const y = 1 - u * .97;
    const r = sqrt(1 - y * y);
    const v = V3(cos(a) * r, y, sin(a) * r);
    v.z = abs(v.z) + .12;
    return v.normalize(); });
const month = (f) => { let m = 0;
  for (const t of TURN)
    m += part(f, t, t + 12);
  return m; };

// ---- the camera --------------------------
const DIST = 12, EYE = 4.15, UNIT = 240;
const FOCUS = 2.52; // height in the middle
const eye = new THREE.PerspectiveCamera(30,
  W / H, 3, 40);
function aim(jx, jy) { // straight lines stay
  const k = 3 / DIST, w = 540 / UNIT * k;
  const h = w * H / W;
  const y = (FOCUS - EYE) * k;
  const px = 2 * w / W * jx;
  const py = 2 * w / W * jy;
  eye.projectionMatrix.makePerspective(
    -w + px, w + px, y + h + py, y - h + py,
    3, 40);
  eye.projectionMatrixInverse.copy(
    eye.projectionMatrix).invert(); }
eye.position.set(0, EYE, DIST);

// ---- everything at one moment ------------
const START = 5.6; // off to the right
const LONG = 3.42; // shoe to shoe
const HITS = BUMP, COMES = BUMP - 7;
const freshX = (f) => { // fast, then slides
  const v = (START - LONG) / (HITS - COMES);
  if (f < COMES) return 9;
  if (f < HITS) return START - v * (f -
    COMES);
  const t = clamp((f - HITS) / 24);
  return LONG * (1 - t) ** 2.2; };
const oldX = (f) => { // shoved away
  const t = max(0, f - HITS);
  return -.40 * t - .012 * t * t; };
function moment(f) {
  const x = oldX(f);
  old.visible = x > -8;
  old.position.x = x;
  const t = max(0, f - HITS);
  growOld(KM > 0 ? 0 : mix(FIRST, 1, part(f,
    GROW[0], GROW[1]) * .2 + .8 *
    clamp((f - GROW[0]) / (GROW[1] -
      GROW[0]))), f, .30 * part(f, HITS,
    HITS + 6));
  const n = freshX(f);
  fresh.visible = n < 8;
  fresh.position.x = n;
  const g = (f - AGAIN) / 26;
  const up = g <= 0 ? 0 : 1 - (1 -
    clamp(g)) ** 3;
  growNew(KM > 0 ? 0 : FIRST * up, f -
    FRAMES, 0);
  // the tag swings until it is tired
  const s = (f - HITS) / 30;
  tag.position.set(.10, 1.24, .84);
  tag.rotation.set(-.10, .06, s < 0 ? .35 :
    -.05 + .62 * exp(-2.6 * s) * cos(s * 11 +
      .9));
  pages.forEach((_, i) => flip(i, f));
  const have = KM > 0 || f > TURN[8] + 4 ? 0
    : clamp(floor((f - COUNT) / STEP) + 1, 0,
      TOMATOES);
  const pop = (a) => { const t = (f - a) / 7;
    return t < 0 ? 0 : 1 + .28 * exp(-4 * t)
      * cos(t * 5); };
  tally.forEach((o, i) => { o.visible =
    have === i + 1;
    o.scale.setScalar(pop(COUNT + i * STEP));
  });
  icon.visible = have > 0;
  icon.scale.setScalar(max(.01, pop(COUNT)));
  return have; }
const spot = V3();
function shine(f, i) {
  const m = month(f), warm = sin(PI * clamp(m
    / 9)) ** 1; // cold, warm, cold
  const a = mix(-20, -26, warm) * RAD;
  const e = mix(34, 42, warm) * RAD;
  spot.set(sin(a) * cos(e), sin(e), cos(a) *
    cos(e));
  // the sun is a disc, not a dot
  const r = .035 * sqrt((i + .5) / LOOKS);
  spot.x += r * cos(i * 2.4);
  spot.y += r * sin(i * 2.4);
  sun.position.copy(spot).multiplyScalar(14)
    .add(sun.target.position);
  sun.color.set('#fff0e0').lerp(C('#ffe2b4'),
    warm);
  sun.intensity = mix(3.1, 3.6, warm);
  const j = (i * 7) % LOOKS, d = DOME[j];
  sky.position.copy(d).multiplyScalar(14)
    .add(sky.target.position);
  sky.color.set('#ffe7cf').lerp(C('#bcd8ff'),
    clamp(d.y * 1.4));
  sky.intensity = 1.15; }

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
const film = (samples) =>
  new THREE.WebGLRenderTarget(W, H, { type:
    THREE.HalfFloatType, samples });
const shot = film(BIG ? 0 : 4), sum = film(0);
const layer = full(`void main() {
  gl_FragColor = vec4(min(texture2D(t, p)
    .rgb, vec3(6.)), 1.) * k; }`, { t: {
  value: shot.texture }, k: { value: 1 } },
  { transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor });
const print = full(`void main() {
  vec3 c = texture2D(t, p).rgb;
  vec2 q = p - vec2(.5, .52);
  c *= 1. - .8 * dot(q, q);
  gl_FragColor = vec4(c * .82, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`, { t: { value: sum.texture },
  k: { value: 1 } }, {});
scene.background = C('#d8d2c6');

export function frame(f) {
  gl.autoClear = false;
  gl.setRenderTarget(sum);
  gl.setClearColor(0, 0); gl.clear();
  let have = 0;
  for (let i = 0; i < LOOKS; i++) {
    const n = (i * 5 % LOOKS + .5) / LOOKS;
    have = moment(BIG && f > 0 ? f + .5 * n
      : f);
    shine(f, i);
    aim((i * .618 % 1) - .5, n - .5);
    gl.toneMapping = THREE.NoToneMapping;
    gl.setRenderTarget(shot); gl.clear();
    gl.render(scene, eye);
    gl.setRenderTarget(sum);
    layer.u.k.value = 1 / LOOKS;
    gl.render(layer, flat); }
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.setRenderTarget(null); gl.clear();
  gl.render(print, flat);
  return { km: KM, tomatoes: have,
    month: YEAR[TURN.filter((t) => f >= t +
      LIFT / 2).length] };
}
