// in60lines
// One drop does nothing to a rock.
// So let it rain a little more.
const rock = {};
let storm = 0;

const rain = () => {
  while (storm < 700) rock.wearDown();
};

import * as THREE from 'three';

const { sin, cos, sqrt, exp, abs, min, max,
  round, floor, ceil, atan2, PI } = Math;
const clamp = (x, a = 0, b = 1) =>
  min(b, max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp(x);
  return x * x * (3 - 2 * x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));

// When things happen, in frames
export const FRAMES = 207; // 6.9 s
const TOK = 11, POUR = 28, DRY = 129;
const AGAIN = 138, FALL = 144, PLIP = 178;

// ---- the rock: a grid of heights ---------
const NX = 144, NZ = 312, D = .11;
const BACK = 21.5; // rows behind the spot
const N = NX * NZ;
const DEEP = 3.3; // rock above the sea
const h = new Float32Array(N);
const px = (i) => (i % NX - NX / 2) * D;
const pz = (i) => floor(i / NX) * D - BACK;
const cell = (x, z) =>
  round((z + BACK) / D) * NX +
  round(x / D + NX / 2);
// a faint, winding dip: the first water has
// to go somewhere. It crosses the spot.
const bend = (z) => 1.15 * sin(z * .33) *
  (1 - .35 * exp(-z * z / 30)) +
  .35 * sin(z * .81) * min(1, z * z / 9);
for (let i = 0; i < N; i++) {
  const a = px(i) - bend(pz(i));
  h[i] = .03 * Math.random() -
    .012 * pz(i) - .05 * exp(-a * a * 2.2);
}
// layers: 1 is hard stone, 0 is soft stone
const layer = (y) => {
  const s = sin(y * 6.6 + 1.1) * .62 +
    sin(y * 15.1) * .38;
  return clamp(.5 + s * 1.9); };

const SOFT = Float32Array.from(
  { length: 999 }, (_, k) =>
    layer(k * .01 - 8));
const hard = (y) => SOFT[(y + 8) * 100 | 0];

// ---- where the water goes ----------------
const NEAR = [-1, 1, -NX, NX, -NX - 1,
  -NX + 1, NX - 1, NX + 1];
const FAR = NEAR.map((_, k) =>
  k < 4 ? D : D * Math.SQRT2);
const to = new Int32Array(N); // next cell
const run = new Float32Array(N);
const order = new Int32Array(N);
const flow = new Float32Array(N);
const full = new Float32Array(N);
const seen = new Uint8Array(N);
const heap = new Int32Array(N + 1);
const SEA = cell(bend(NZ * D - BACK - D),
  (NZ - 1) * D - BACK);
const SPRING = cell(bend(-BACK), -BACK);
let count = 0, course = [];
const river = [];
function add(i) { // lowest cell on top
  let k = ++count;
  while (k > 1) { const p = k >> 1;
    if (full[heap[p]] <= full[i]) break;
    heap[k] = heap[p]; k = p; }
  heap[k] = i; }
function take() {
  const top = heap[1], i = heap[count--];
  let k = 1;
  while (k * 2 <= count) {
    let c = k * 2;
    if (c < count && full[heap[c + 1]] <
      full[heap[c]]) c++;
    if (full[heap[c]] >= full[i]) break;
    heap[k] = heap[c]; k = c; }
  heap[k] = i; return top; }
function findRivers() {
  // climb from the sea, lowest cell first:
  // every cell learns where its water goes
  seen.fill(0); count = 0;
  full[SEA] = h[SEA]; seen[SEA] = 1;
  to[SEA] = SEA; add(SEA);
  let n = 0;
  while (count) {
    const i = take(); order[n++] = i;
    const x = i % NX;
    for (let k = 0; k < 8; k++) {
      const j = i + NEAR[k];
      if (j < 0 || j >= N || seen[j] ||
        abs(j % NX - x) > 1) continue;
      seen[j] = 1; to[j] = i; run[j] = FAR[k];
      full[j] = max(h[j], full[i] + 1e-5);
      add(j); } }
  // then let it all run down. Most of it is
  // the river, coming in from upstream
  flow.fill(1); flow[SPRING] = 26000;
  while (--n > 0)
    flow[to[order[n]]] += flow[order[n]];
  // a river is heavy: it rounds its corners
  river.length = 0;
  for (let i = SPRING; i !== SEA; i = to[i])
    river.push(i);
  const R = river.length;
  course = river.map((i, n) => {
    let x = 0, z = 0, w = 0;
    for (let k = -9; k <= 9; k++) {
      const j = river[clamp(n + k, 0, R - 1)];
      const a = 10 - abs(k); w += a;
      x += (j % NX) * a;
      z += floor(j / NX) * a; }
    return [x / w, z / w]; });
}
// every cell under the river, as the crow
// sees it: call back with its distance
function along(reach, go) {
  course.forEach(([x, z], n) => {
    const i = river[n];
    for (let b = ceil(z - reach); b <= z +
      reach; b++) for (let a = ceil(x -
      reach); a <= x + reach; a++) {
      const q = (a - x) ** 2 + (b - z) ** 2;
      if (q <= reach * reach && b >= 0 &&
        b < NZ && a > 0 && a < NX - 1)
        go(b * NX + a, i, q); } });
}

// ---- one storm ---------------------------
const STEEP = .8;
const WIDE = 4.2; // half a river, in cells
rock.wearDown = () => {
  if (storm++ % 4 === 0) findRivers();
  h[SEA] = max(-DEEP, h[SEA] - .03);
  for (let n = 1; n < N; n++) {
    // more water, steeper: cuts faster
    const i = order[n], low = h[to[i]];
    if (h[i] <= low) continue;
    const cut = (.0011 - .0008 * hard(h[i]))
      * sqrt(max(0, flow[i] - 70)) / run[i];
    h[i] = (h[i] + cut * low) / (1 + cut);
  }
  // the river wears down its whole bed
  along(WIDE + 1.6, (j, i, q) => {
    const bed = h[i] + .004 * q + .9 *
      max(0, sqrt(q) - WIDE);
    if (h[j] > bed) h[j] -= .16 *
      (h[j] - bed); });
  // too steep? the wall comes down
  for (let i = NX + 1; i < N - NX - 1; i++) {
    const y = h[i];
    let top = 99;
    for (let k = 0; k < 8; k++)
      top = min(top, h[i + NEAR[k]] +
        STEEP * FAR[k]);
    if (y <= top) continue; // not that steep
    top = 99;
    const s = STEEP + 5 * hard(y);
    for (let k = 0; k < 8; k++)
      top = min(top, h[i + NEAR[k]] +
        s * FAR[k]);
    if (y > top) h[i] -= .3 * (y - top);
  }
  h.copyWithin(0, NX, NX * 2);
  if (storm % EVERY === 0) keep();
};

// ---- keep a picture every few storms -----
const EVERY = 7, film = [];
const half = THREE.DataUtils.toHalfFloat;
const lake = new Float32Array(N);
const soft = new Float32Array(N);
function keep() {
  lake.fill(-9);
  const deep = .085 * min(1, storm / 50);
  if (storm) along(WIDE + 2.5, (j, i, q) => {
    lake[j] = max(lake[j], h[i] + deep -
      .002 * q); });
  for (let i = 0; i < N; i++) { // smooth
    let s = 0, w = 0;
    if (lake[i] > -9) for (const k of NEAR)
      if (lake[i + k] > -9) {
        s += lake[i + k]; w++; }
    soft[i] = w ? s / w : h[i] - .25; }
  const p = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    let s = h[i] * 4; // round off the grid
    if (i > NX && i < N - NX - 1)
      for (let k = 0; k < 8; k++)
        s += h[i + NEAR[k]] * (k < 4 ? 2 : 1);
    else s *= 4;
    p[i * 2] = s / 16;
    p[i * 2 + 1] = soft[i]; }
  film.push(p);
}
keep();
rain();
const STORMS = storm;

const map = new THREE.DataTexture(
  new Uint16Array(N * 2), NX, NZ,
  THREE.RGFormat, THREE.HalfFloatType);
map.minFilter = map.magFilter =
  THREE.LinearFilter;
function load(s) { // the rock after s storms
  const t = min(s / EVERY, film.length - 1);
  const a = film[floor(t)], k = t - floor(t);
  const b = film[min(floor(t) + 1,
    film.length - 1)];
  const m = map.image.data;
  for (let i = 0; i < N * 2; i++)
    m[i] = half(a[i] + (b[i] - a[i]) * k);
  map.needsUpdate = true;
  const c = cell(0, 0);
  const at = (j) => a[j] + (b[j] - a[j]) * k;
  return max(at(c * 2), at(c * 2 + 1));
}

// ---- the picture -------------------------
const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer({
  antialias: true });
gl.setSize(W, H);
gl.outputColorSpace =
  THREE.LinearSRGBColorSpace;
document.body.appendChild(gl.domElement);
const scene = new THREE.Scene();
const eye = new THREE.PerspectiveCamera(60,
  W / H, .1, 400);

const U = { map: { value: map },
  sun: { value: new THREE.Vector3(-.62, .62,
    .30).normalize() },
  drop: { value: new THREE.Vector4() },
  wet: { value: 0 }, ring: { value: -1 },
  t: { value: 0 }, grey: { value: 0 },
  foam: { value: 0 } };
const COMMON = `
uniform sampler2D map; uniform vec3 sun;
uniform vec4 drop;
uniform float wet, ring, t, grey, foam;
const vec2 GRID = vec2(${NX}., ${NZ}.);
const float D = ${D}, BACK = ${BACK};
float hash(vec3 p) {
  p = fract(p * .3183099 + .1); p *= 17.;
  return fract(p.x * p.y * p.z *
    (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i),
    hash(i + vec3(1, 0, 0)), f.x),
    mix(hash(i + vec3(0, 1, 0)),
    hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)),
    hash(i + vec3(1, 0, 1)), f.x),
    mix(hash(i + vec3(0, 1, 1)),
    hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z); }
float fbm(vec3 p) { float s = 0., a = .5;
  for (int i = 0; i < 4; i++) {
    s += a * noise(p); p = p * 2.03 + 7.1;
    a *= .5; }
  return s; }
vec2 uvOf(vec2 p) {
  return vec2(p.x / D + GRID.x * .5 + .5,
    (p.y + BACK) / D + .5) / GRID; }
float inside(vec2 p) {
  vec2 a = abs(p);
  vec2 b = GRID * D * .5;
  return smoothstep(.8, 2.4, b.x - a.x); }
float bend(float z) {
  return 1.15 * sin(z * .33) + .35 *
    sin(z * .81); }
vec2 on(vec2 p) { // it winds on, far away
  if (p.y < -BACK) p.x -= (bend(p.y) -
    bend(-BACK)) * 1.4 * min(1.,
    (-BACK - p.y) / 9.);
  return p; }
vec2 quick(vec2 p) { // height, water level
  p = on(p);
  float k = inside(p);
  vec2 r = texture2D(map, uvOf(p)).rg;
  return mix(vec2(0., -.3), r, k); }
vec2 ground(vec2 p) { // the same, smoother
  p = on(p);
  vec2 q = uvOf(p) * GRID - .5;
  vec2 i = floor(q), f = q - i;
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1. - f) * (1. - f) * (1. - f)
    / 6., w1 = (4. - 6. * f2 + 3. * f3) / 6.,
    w3 = f3 / 6., w2 = 1. - w0 - w1 - w3;
  vec2 g0 = w0 + w1, g1 = w2 + w3;
  vec2 a = (i - .5 + w1 / g0) / GRID;
  vec2 b = (i + 1.5 + w3 / g1) / GRID;
  vec2 r = mix(mix(texture2D(map, b).rg,
    texture2D(map, vec2(a.x, b.y)).rg, g0.x),
    mix(texture2D(map, vec2(b.x, a.y)).rg,
    texture2D(map, a).rg, g0.x), g0.y);
  return mix(vec2(0., -.3), r, inside(p)); }
vec3 sky(vec3 d) {
  float y = max(d.y, 0.);
  vec3 c = mix(vec3(.80, .92, .98),
    vec3(.36, .67, .93), smoothstep(0., .62,
    y));
  float n = fbm(vec3(d.xz / (y + .16) * 1.1 +
    vec2(t * .05, 0.), 3.));
  c = mix(c, vec3(1.), .55 * smoothstep(.50,
    .72, n) * smoothstep(.02, .16, y));
  return mix(c, vec3(.70, .78, .85),
    grey * .55); }
`;
const paint = (vertexShader, fragmentShader,
  more = {}) => new THREE.ShaderMaterial({
  uniforms: U, vertexShader: COMMON +
    vertexShader, fragmentShader: COMMON +
    fragmentShader, ...more });

const land = new THREE.Mesh(
  new THREE.BufferGeometry(), paint(`
varying vec3 P;
void main() { P = position;
  vec2 g = ground(P.xz);
  P.y = max(g.x, g.y);
  gl_Position = projectionMatrix *
    viewMatrix * vec4(P, 1.); }`, `
varying vec3 P;
float layer(float y) {
  float s = sin(y * 6.6 + 1.1) * .62 +
    sin(y * 15.1) * .38;
  return clamp(.5 + s * 1.9, 0., 1.); }
vec3 stone(vec3 p) { // colour by depth
  float w = p.y + .05 * (fbm(p * 1.3) - .5);
  float k = layer(w);
  vec3 c = mix(vec3(.80, .36, .20),
    vec3(.96, .68, .42), k);
  c = mix(c, vec3(.62, .22, .17),
    .75 * smoothstep(-1.2, -3.1, w) *
    (1. - .5 * k));
  float fine = noise(vec3(p.xz * .6,
    w * 26.));
  c *= .86 + .26 * fine;
  float big = fbm(p * .55 + 4.);
  vec3 top = mix(vec3(.86, .56, .38),
    vec3(.97, .74, .53), smoothstep(.3, .62,
    big)) * (.92 + .10 * noise(p * 34.));
  // thin, old cracks: flat stone, not sand
  vec2 u = p.xz * .42 + .35 * vec2(fbm(p),
    fbm(p + 9.));
  float d1 = 9., d2 = 9.;
  for (int i = -1; i < 2; i++)
    for (int j = -1; j < 2; j++) {
    vec2 o = floor(u) + vec2(i, j);
    vec2 a = o + .15 + .7 * vec2(hash(vec3(o,
      1.)), hash(vec3(o, 5.))) - u;
    float q = length(a);
    if (q < d1) { d2 = d1; d1 = q; }
    else d2 = min(d2, q); }
  float far = length(p - cameraPosition);
  top *= 1. - .42 * (1. - smoothstep(0.,
    .012 + .0022 * far, d2 - d1)) *
    exp(-far * .05);
  return mix(c, top, smoothstep(-.22, -.02,
    p.y)); }
void main() {
  vec3 v = normalize(P - cameraPosition);
  float far = length(P - cameraPosition);
  const float e = .06;
  vec2 g = ground(P.xz);
  float gx = ground(P.xz + vec2(e, 0.)).x -
    ground(P.xz - vec2(e, 0.)).x;
  float gz = ground(P.xz + vec2(0., e)).x -
    ground(P.xz - vec2(0., e)).x;
  vec3 n = normalize(vec3(-gx, 2. * e, -gz));
  float wall = 1. - n.y;
  // small roughness the grid can't hold
  vec3 q = P * vec3(7., 15., 7.);
  float b0 = fbm(q);
  vec3 bump = vec3(fbm(q + vec3(.35, 0., 0.)),
    fbm(q + vec3(0., .35, 0.)),
    fbm(q + vec3(0., 0., .35))) - b0;
  n = normalize(n - bump * (.5 + 2.2 * wall) *
    exp(-far * .03));
  // the sun, and what stands in its way
  float lit = 1.;
  for (int i = 1; i < 34; i++) {
    float s = float(i) * float(i) * .0065;
    vec3 a = P + sun * (s + .05);
    if (a.y > .25) break;
    lit = min(lit, 1. - smoothstep(0., .05 +
      s * .06, quick(a.xz).x - a.y)); }
  vec3 od = drop.xyz - P;
  // the drop's shadow, right below it
  float shade = step(0., od.y) * (1. -
    smoothstep(drop.w * .5, drop.w * 1.1 +
    od.y * .03, length(od.xz)));
  float open = 0.;
  for (int i = 0; i < 12; i++) {
    float a = float(i) * 2.39996;
    float r = .12 + .11 * float(i);
    float up = quick(P.xz + r * vec2(cos(a),
      sin(a))).x - P.y;
    open += clamp(up / r, 0., 1.6); }
  open = exp(-open / 12. * 1.5);
  vec3 c = stone(vec3(P.x, g.x, P.z));
  float dist = length(P.xz);
  float ragged = dist + .12 *
    (fbm(vec3(P.xz * 6., 1.)) - .5);
  float mark = wet * (1. - smoothstep(.5,
    .58, ragged)) * step(-.4, P.y);
  c *= mix(vec3(1.), vec3(.50, .44, .46),
    mark);
  float damp = smoothstep(.16, .0, g.x - g.y);
  c *= (1. - .35 * damp) *
    (1. - .45 * shade);
  float day = max(dot(n, sun), 0.) * lit *
    (1. - .45 * grey);
  vec3 light = vec3(1.18, 1.05, .86) * day +
    open * (vec3(.36, .47, .62) * (.62 + .38 *
    n.y) + vec3(.30, .15, .08) * wall);
  c *= light;
  // water
  float deep = g.y - g.x;
  float w = smoothstep(.0, .03, deep);
  if (w > 0.) {
    vec3 r1 = vec3(P.x * 5., P.z * 2.2 -
      t * 2.4, t * .5);
    float a = noise(r1), b = noise(r1 * 2.3);
    vec3 m = normalize(vec3((a - .5) * .22 +
      (b - .5) * .16, 1., (noise(r1 + 9.) -
      .5) * .3));
    float rr = dist - ring * 1.5;
    if (ring >= 0.) m.xz += normalize(P.xz +
      1e-4) * sin(rr * 26.) * exp(-rr * rr *
      14.) * exp(-ring * 1.6) * 1.2;
    m = normalize(m);
    vec3 r = reflect(v, m);
    float fr = .10 + .90 * pow(1. - max(
      dot(-v, m), 0.), 4.);
    vec3 body = mix(vec3(.10, .52, .70),
      vec3(.03, .30, .58), smoothstep(.02,
      .09, deep)) * (.55 + .6 * lit * open);
    vec3 s = mix(body, sky(r) * (.55 + .45 *
      open), fr * .7);
    s += vec3(1.) * smoothstep(.62, .75, a *
      .6 + b * .4) * .16;
    s += lit * pow(max(dot(r, sun), 0.),
      90.) * vec3(1., .95, .8) * .8;
    float crest = exp(-rr * rr * 260.) + .6 *
      exp(-(rr + .3) * (rr + .3) * 260.);
    if (ring >= 0. && dist < 2.4) s = mix(s,
      vec3(.93, .98, 1.), crest *
      exp(-ring * 1.5) * .85);
    c = mix(c, s * (1. - .55 * shade), w); }
  float haze = 1. - exp(-max(far - 15., 0.) *
    .042);
  c = mix(c, sky(vec3(v.x, 0., v.z)), haze);
  gl_FragColor = vec4(pow(clamp(c, 0., 1.),
    vec3(.90)), 1.); }`));
{ // a sheet with small squares near us
  const nx = 420, xs = [], zs = [];
  for (let i = 0; i <= nx; i++) {
    const a = i / nx * 2 - 1;
    xs.push(a * 7.5 + (abs(a) > .96 ?
      Math.sign(a) * (abs(a) - .96) * 2400 :
      0)); }
  for (let z = 13; z > -22; z -= .05 +
    max(0, 2 - z) * .0035) zs.push(z);
  for (let z = -22; z > -60; z -= .3)
    zs.push(z);
  zs.push(-80, -140, -300);
  const v = [], q = [], m = nx + 1;
  zs.forEach((z, r) => xs.forEach((x, i) => {
    v.push(x, 0, z);
    if (r && i) { const k = r * m + i;
      q.push(k, k - m, k - 1, k - 1, k - m,
        k - m - 1); } }));
  land.geometry.setAttribute('position',
    new THREE.Float32BufferAttribute(v, 3));
  land.geometry.setIndex(q);
  land.material.side = THREE.DoubleSide;
}
land.frustumCulled = false;
scene.add(land);

const air = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2), paint(`
varying vec3 V;
void main() {
  vec4 p = inverse(projectionMatrix) *
    vec4(position.xy, 1., 1.);
  V = (inverse(viewMatrix) *
    vec4(p.xyz, 0.)).xyz;
  gl_Position = vec4(position.xy, 1., 1.); }`,
`varying vec3 V; void main() {
  gl_FragColor = vec4(sky(normalize(V)),
    1.); }`, { depthWrite: false }));
air.renderOrder = -1;
air.frustumCulled = false;
scene.add(air);

// ---- a drop, and its splash --------------
const outline = [];
for (let i = 0; i <= 40; i++) {
  const a = i / 40 * PI; // round, one tip
  outline.push(new THREE.Vector2(1.36 *
    sin(a) * max(0, cos(a / 2)) ** 1.3,
    .45 - 1.45 * cos(a))); }
const water = () => paint(`
varying vec3 Q, M, L;
void main() { L = position;
  vec4 p = modelMatrix * vec4(position, 1.);
  Q = p.xyz; M = normalize(mat3(modelMatrix) *
    normal);
  gl_Position = projectionMatrix * viewMatrix
    * p; }`, `
varying vec3 Q, M, L;
void main() {
  vec3 v = normalize(Q - cameraPosition);
  vec3 m = normalize(M);
  float edge = 1. - max(dot(-v, m), 0.);
  vec3 c = mix(vec3(.16, .60, .92),
    vec3(.02, .22, .58), pow(edge, 1.6));
  // light gathers on the side away from it
  c += vec3(.35, .55, .55) * pow(max(dot(m,
    normalize(vec3(.45, -.6, .55))), 0.), 3.);
  vec3 r = reflect(v, m);
  c = mix(c, sky(r), .12 + .3 * pow(edge,
    4.));
  c += .85 * smoothstep(.935, .965, dot(m,
    normalize(vec3(-.5, .45, .74))));
  c = mix(c, vec3(.92, .98, 1.), foam);
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`);
const BIG = .36; // so you can see it
const one = new THREE.Mesh(
  new THREE.LatheGeometry(outline, 48),
  water());
scene.add(one);
const bits = new THREE.InstancedMesh(
  new THREE.SphereGeometry(1, 16, 12),
  water(), 22);
bits.material.vertexShader =
  bits.material.vertexShader.replaceAll(
  'modelMatrix', 'instanceMatrix');
bits.frustumCulled = false;
scene.add(bits);
const O = new THREE.Object3D();
const throws = Array.from({ length: 22 },
  (_, i) => ({ a: i * 2.4 + Math.random(),
    v: .5 + 1.1 * Math.random(),
    u: 1.3 + 2.1 * Math.random(),
    s: .022 + .05 * Math.random() }));
function splash(t, y, size) {
  throws.forEach((b, i) => {
    const q = t && t + .02;
    const Y = y + b.u * size * q - 7 * q * q;
    O.position.set(cos(b.a) * b.v * size * q,
      Y, sin(b.a) * b.v * size * q);
    O.scale.setScalar(t > 0 && Y > y - .02 ?
      b.s * size : 0);
    O.updateMatrix();
    bits.setMatrixAt(i, O.matrix); });
  bits.instanceMatrix.needsUpdate = true;
}

// ---- rain, drawn for the eye -------------
const DROPS = 420;
const thin = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(.014, .85),
  new THREE.MeshBasicMaterial({
    color: '#eaf6ff', transparent: true,
    opacity: 0, depthWrite: false }), DROPS);
thin.frustumCulled = false;
scene.add(thin);
const falls = Array.from({ length: DROPS },
  () => [Math.random() * 14 - 7,
    Math.random() * 14, 9 - Math.random() *
    19, .8 + .4 * Math.random()]);
function pour(f, k) {
  thin.visible = k > 0;
  thin.material.opacity = .42 * k;
  falls.forEach(([x, y, z, s], i) => {
    const up = (y - f * s * .62) % 14;
    O.position.set(x, (up + 14) % 14 - 3.2,
      z);
    O.rotation.set(0, 0, 0);
    O.scale.setScalar(1);
    O.updateMatrix();
    thin.setMatrixAt(i, O.matrix); });
  thin.instanceMatrix.needsUpdate = true;
}

// ---- the words ---------------------------
const over = new THREE.Scene();
const TALL = H * 1080 / W;
const lens = new THREE.OrthographicCamera(
  0, 1080, 0, -TALL, -1, 1);
const board = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: t,
      transparent: true, depthTest: false }));
  o.place = (x, y, s = 1) => {
    o.position.set(x, -y, 0);
    o.scale.setScalar(max(s, 1e-4));
    o.visible = s > .01; };
  o.again = (d) => { d(c.getContext('2d'), w,
    h); t.needsUpdate = true; };
  over.add(o); return o; };
const NAVY = '#14284d';
const text = (size, ...rows) => board(1080,
  rows.length * size * 1.16 + 40, (c) => {
  c.textAlign = 'center'; c.fillStyle = NAVY;
  c.font = `800 ${size}px Inter, sans-serif`;
  rows.forEach((r, i) => c.fillText(r, 540,
    size + i * size * 1.16)); });
const first = text(112, 'one drop.');
const more = text(92, 'then it rained',
  'a little more.');
const same = text(112, 'same spot.');
const plip = board(1080, 330, (c) => {
  c.textAlign = 'center';
  c.font = '900 250px Inter, sans-serif';
  c.lineJoin = 'round';
  c.lineWidth = 34; c.strokeStyle = NAVY;
  c.strokeText('plip.', 540, 225);
  c.fillStyle = '#ffffff';
  c.fillText('plip.', 540, 225); });
// the line that runs, read from rain itself
const LINE = String(rain).split('\n')[1]
  .trim();
const CW = 900, CH = 190;
const mono = (c, px) => { c.font =
  `700 ${px}px "JetBrains Mono", monospace`;};
const card = board(CW, CH, () => {});
const drawCard = (n) => card.again((c) => {
  c.clearRect(0, 0, CW, CH);
  c.fillStyle = '#14131c';
  c.beginPath();
  c.roundRect(0, 0, CW, CH, 34); c.fill();
  mono(c, 37.5);
  let x = 36;
  for (const w of LINE.match(
    /while|[a-zA-Z]+|\d+|\s+|./g)) {
    c.fillStyle = w === 'while' ? '#c792ea' :
      /\d/.test(w) ? '#f78c6c' :
      w === 'wearDown' ? '#82aaff' :
      '#d7dae2';
    c.fillText(w, x, 74);
    x += c.measureText(w).width; }
  mono(c, 46);
  c.fillStyle = '#ffd479';
  c.fillText(`storm ${n}`, 36, 146); });
const pop = (f, a) => { // a small bounce
  const t = (f - a) / 9;
  return t <= 0 ? 0 : t >= 1.6 ? 1 :
    1 - .4 * exp(-5 * t) * cos(t * 7); };

// ---- every frame -------------------------
export function frame(f) {
  const s = f < POUR ? 0 : round(STORMS *
    clamp((f - POUR) / (DRY - 7 - POUR)) **
    1.25);
  const floorY = load(s);
  U.t.value = f / 30;
  U.wet.value = part(f, TOK - 1, TOK + 3);
  U.grey.value = part(f, POUR - 6, POUR + 14)
    * (1 - part(f, DRY - 10, DRY + 10));

  // look at the same spot, from further up
  const k = part(f, POUR - 4, DRY + 6);
  const slow = (f - DRY) * .0016;
  eye.position.set(mix(.4, 2.3, k),
    mix(3.1, 6.4, k), mix(9.2, 15.8, k) -
    max(0, slow) * 3);
  eye.rotation.set(-mix(.205, .355, k),
    atan2(eye.position.x, eye.position.z), 0,
    'YXZ');
  eye.updateMatrixWorld();

  // the drop falls, then hits
  const again = f >= FALL - 6;
  let y, hit = again ? PLIP : TOK;
  if (again) { const a = clamp((f - FALL) /
    (PLIP - FALL));
    y = mix(2.7, floorY, mix(a, a * a, .75));
  } else { const a = (f + 4) / (TOK + 4);
    y = mix(2.75, 0, a * a); }
  const on = f <= hit;
  const r = BIG * (again ? 1.45 *
    pop(f, FALL - 6) : 1);
  one.visible = on;
  one.position.set(0, y + r, 0);
  one.scale.set(r, r, r);
  U.drop.value.set(0, y + r, 0, on ? r : 0);
  U.foam.value = f > PLIP ? .4 : 0;
  U.ring.value = f > PLIP ? (f - PLIP) / 30 :
    -1;
  splash(on ? 0 : (f - hit) / 30, floorY,
    again ? 2.3 : 1.1);
  pour(f, part(f, POUR - 4, POUR + 8) *
    (1 - part(f, DRY - 8, DRY + 4)));

  first.place(540, 345, f < POUR - 1 ? 1 : 0);
  more.place(540, 335, f < DRY + 4 ?
    pop(f, POUR) : 0);
  same.place(540, 345, f < PLIP ?
    pop(f, AGAIN) : 0);
  plip.place(540, 880, pop(f, PLIP));
  const c = f < DRY + 7 ? pop(f, POUR + 13) :
    0;
  if (c) drawCard(s);
  card.place(500, TALL * .77, c);

  gl.autoClear = false;
  gl.clear();
  gl.render(scene, eye);
  gl.clearDepth();
  gl.render(over, lens);
  return { storm: s };
}
