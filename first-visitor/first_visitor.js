// in60lines #17
// Somebody was here before you.
import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';

const { sin, cos, exp, sqrt, abs, max, min,
  floor, random, atan2, hypot, PI } = Math;
const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (x) => min(1, max(0, x));
const ease = (x) => { x = clamp(x);
  return x * x * (3 - 2 * x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));

// who is it? and what color?
const WHO = 'of course';
const COAT = 'tuxedo'; // orange gray white
export const FRAMES = 228; // 7.6 s

let paws = 0, deep = 0, guest = '?';

// back paws reuse the prints
function walk(f) {
  paws = press(f);
}

// two ears. where's the rest?
function sneak(f) {
  swim(it, f);
  deep = cm(it);
}

// happy new year, human
function pop(f) {
  rise(it, f);
  guest = who(it);
}

// When things happen, in frames
const RUN = 50, DIVE = 82;
const EARS = 92, DUCK = 134;
const POP = 145, PLOP = 170;
const LICK = 186;

const W = innerWidth, H = innerHeight;
const U = W / 1080;
const gl = new THREE.WebGLRenderer(
  { antialias: false });
gl.setSize(W, H);
gl.toneMapping =
  THREE.ACESFilmicToneMapping;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const eye = new THREE.PerspectiveCamera(
  30, W / H, .1, 400);
const V3 = (x, y, z) =>
  new THREE.Vector3(x, y, z);

// 1 unit = 10 cm. The snow is a real height
// map: everything that happens is pressed
// into these numbers and stays there.
const CELL = .025, NX = 400, NZ = 720;
const X0 = -5, Z0 = -14;
const snow = new Float32Array(NX * NZ);
const half = new Uint16Array(NX * NZ);
const snowMap = new THREE.DataTexture(half,
  NX, NZ, THREE.RedFormat,
  THREE.HalfFloatType);
snowMap.minFilter = snowMap.magFilter =
  THREE.LinearFilter;
function carve(x, z, r, change) {
  const i0 = max(0, floor((x-r-X0) / CELL));
  const i1 = min(NX - 1, (x+r-X0) / CELL);
  const j0 = max(0, floor((z-r-Z0) / CELL));
  const j1 = min(NZ - 1, (z+r-Z0) / CELL);
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      const k = j * NX + i;
      snow[k] = change(snow[k],
        X0 + (i + .5) * CELL - x,
        Z0 + (j + .5) * CELL - z);
      half[k] = THREE.DataUtils
        .toHalfFloat(snow[k]);
    }
  snowMap.needsUpdate = true;
}
// wind-made waves under it all
const dune = (x, z) =>
  .10 * sin(x * .55 + z * .30 + 1) +
  .07 * sin(z * .62 - x * .35) +
  .02 * sin(x * 1.7 + z * 1.1);

// One cat print: a pad with three lobes,
// four round toes, no claws
const TOES = [[-.155, .04], [-.062, .16],
  [.062, .16], [.155, .04]];
function paw(x, y) {
  const spot = (a, b, r, q) => {
    const d = hypot((x - a) / r, (y-b) / q);
    return 1 - ease((d - .55) / .6); };
  let d = max(spot(0, -.10, .115, .10),
    spot(-.075, -.15, .065, .06),
    spot(.075, -.15, .065, .06));
  for (const [a, b] of TOES)
    d = max(d, spot(a, b, .058, .075));
  const r = hypot(x, y * .92);
  return -.075 * (1 - ease((r-.21) / .13))
    - .105 * d + .035 *
    exp(-(((r - .37) / .07) ** 2));
}

// [frame, x, z, heading, size]
const steps = [];
const route = new THREE.CatmullRomCurve3([
  V3(-.55, 0, 2.05), V3(-.85, 0, .9),
  V3(-1.35, 0, -.6), V3(-1.45, 0, -2.4),
  V3(-.8, 0, -4.4), V3(.1, 0, -6.4),
  V3(.7, 0, -8.6)]);
const LONG = route.getLength();
{ const put = (f, s, side, size, turn=0) => {
    const u = s / LONG;
    const p = route.getPointAt(u);
    const t = route.getTangentAt(u);
    const a = atan2(t.x, -t.z);
    steps.push([f, p.x + side * cos(a),
      p.z + side * sin(a), a + turn,
      size]); };
  const beat = [-2, 8, 17, 25, 32, 38, 43];
  beat.forEach((f, i) => put(f, .05 + i*.72,
    i % 2 ? .15 : -.15, 1));
  for (let g = 0; g < 4; g++) {
    const f = RUN + g * 8;
    const s = 5 + g * 1.62;
    put(f, s, -.17, 1.06);
    put(f + 1, s + .33, .17, 1.06);
    put(f + 3, s + .72, -.14, 1.1);
    put(f + 3, s + .80, .16, 1.1);
  } }
const done = steps.map(() => 0);
function press(f) {
  steps.forEach(([at, x, z, a, q], i) => {
    const now = part(f, at, at + 4);
    const more = now - done[i];
    if (!more) return;
    done[i] = now;
    const c = cos(a), s = sin(a);
    carve(x, z, .6, (h, dx, dz) => h + more *
      q * paw((dx * c + dz * s) / q,
        (dx * s - dz * c) / q));
  });
  return done.filter((d) => d > .5).length;
}

// Round holes: where it dives, where it pops
const holes = [
  { at: DIVE, x: .95, z: -9.2, r: .62,
    down: .6, rim: .16, on: 0 },
  { at: POP, x: .1, z: -.75, r: .86,
    down: 1.15, rim: .26, on: 0 }];
const HOME = holes[1];
function dig(f) {
  for (const o of holes) {
    const now = part(f, o.at, o.at + 5);
    const more = now - o.on;
    if (!more) continue;
    o.on = now;
    carve(o.x, o.z, o.r * 2.4,
      (h, dx, dz) => {
      const a = atan2(dx, dz);
      const r = hypot(dx, dz) / o.r /
        (1 + .06 * sin(a * 5 + 1) +
        .05 * sin(a * 9) + .03*sin(a * 17));
      const pit = 1 - ease((r - .72) / .34);
      const rim = exp(-(((r - 1.22) / .24)
        ** 2)) * (1 + .3 * sin(a * 7 + 2));
      return h + more * (o.rim * rim -
        o.down * pit); });
  }
}

// The way back: under the snow, ears out
const secret = new THREE.CatmullRomCurve3([
  V3(.95, 0, -9.1), V3(1.75, 0, -7.6),
  V3(1.2, 0, -5.7), V3(-.1, 0, -4.4),
  V3(-.1, 0, -3.1), V3(.95, 0, -2.2),
  V3(.75, 0, -1.2), V3(HOME.x, 0, HOME.z)]);
const travel = (f) => {
  const t = clamp((f - EARS) / (DUCK-EARS));
  return t ** 1.25 * (1.35 - .35 * t); };
let last = 0;
function furrow(u) {
  for (; last < u - .012; last += .004) {
    const p = secret.getPointAt(last);
    const n = 1 + .25 * sin(last * 170) *
      sin(last * 61);
    carve(p.x, p.z, .62, (h, dx, dz) => {
      const r = hypot(dx, dz);
      const low = -.21 * n * (1 -
        ease((r - .12) / .2));
      const high = .10 * n *
        exp(-(((r - .40) / .11) ** 2));
      return r < .3 ? min(h, low) :
        max(h, high * (h > -.05)); });
  }
}

// ---- the sky, the sun, the light ----
const SUN = V3(-.20, .135, -1).normalize();
const world = {
  f: { value: 0 }, day: { value: 0 },
  sun: { value: SUN },
  field: { value: snowMap },
  lump: { value: new THREE.Vector4(0, 0,
    0, 1) },
  shade: { value: V3(0, 0, 0) } };
const LIGHT = `
uniform float f, day; uniform vec3 sun;
float hash(vec2 p) { vec3 q = fract(p.xyx *
  .1031); q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p),
  u = fract(p); u = u * u * (3. - 2. * u);
  return mix(mix(hash(i), hash(i +
    vec2(1., 0.)), u.x), mix(hash(i +
    vec2(0., 1.)), hash(i + 1.), u.x), u.y);}
vec3 gold() { return mix(vec3(.21, .24, .44),
  vec3(1.45, .66, .27), day); }
vec3 air() { return mix(vec3(.028, .060,
  .160), vec3(.070, .108, .255), day); }
vec3 sky(vec3 d) {
  float up = max(d.y, 0.);
  vec3 low = mix(vec3(.17, .15, .30),
    vec3(.86, .33, .17), day);
  vec3 mid = mix(vec3(.052, .078, .19),
    vec3(.215, .125, .285), day);
  vec3 top = mix(vec3(.010, .020, .058),
    vec3(.016, .034, .115), day);
  vec3 c = mix(low, mid,
    smoothstep(0., .11, up));
  c = mix(c, top, smoothstep(.07, .36, up));
  float s = max(0., dot(d, sun));
  c += gold() * (.24 * pow(s, 60.) +
    .06 * pow(s, 9.)) * (.35 + .65 * day);
  return c; }`;
const domeMat = new THREE.ShaderMaterial({
  uniforms: world, side: THREE.BackSide,
  depthWrite: false,
  vertexShader: `varying vec3 d; void main() {
    d = position; gl_Position =
    projectionMatrix * vec4(mat3(viewMatrix)
    * position, 1.); }`,
  fragmentShader: `${LIGHT}
  varying vec3 d;
  float hill(float a, float s, float k) {
    return noise(vec2(a * s, k)) * .6 +
      noise(vec2(a * s * 2.7, k + 7.)) * .3; }
  // pine tops along a ridge
  float pines(float a, float s, float k) {
    float m = 0.;
    for (int i = 0; i < 2; i++) {
      float q = a * s * (1. + .37 *
        float(i)) + float(i) * 5.3;
      float id = floor(q);
      float x = abs(fract(q) - .5) * 2.;
      float tall = .45 + .55 *
        hash(vec2(id, k));
      m = max(m, tall * (1. - x) *
        (.86 + .14 * sin((1. - x) * 34.)));
    } return m; }
  void main() {
    vec3 v = normalize(d);
    vec3 c = sky(v);
    // the first sun of the year
    float s = dot(v, sun);
    float a = atan(v.x, -v.z), y = v.y;
    float star = step(.9965, hash(floor(
      vec2(a, y) * 190.)));
    c += star * smoothstep(.12, .4, y) *
      (1. - day) * .5;
    float far1 = .020 + .075 *
      hill(a, 3.1, 1.);
    vec3 m1 = mix(vec3(.040, .055, .13),
      vec3(.235, .115, .205), day);
    c = mix(c, m1, smoothstep(.0025, -.0025,
      y - far1));
    float far2 = .004 + .028 * hill(a, 5., 3.)
      + .040 * pines(a, 46., 2.);
    vec3 m2 = mix(vec3(.018, .028, .070),
      vec3(.105, .078, .165), day);
    c = mix(c, m2, smoothstep(.0015, -.0015,
      y - far2));
    c = mix(c, sky(vec3(v.x, .03, v.z)), .55 *
      smoothstep(.035, -.005, y));
    c += gold() * smoothstep(.9991, .9994, s)
      * 3.4 * day * step(far1, y);
    gl_FragColor = vec4(c, 1.); }` });
const dome = new THREE.Mesh(
  new THREE.SphereGeometry(9, 48, 32),
  domeMat);
dome.frustumCulled = false;
dome.renderOrder = -9;
scene.add(dome);

// ---- the snow ----
const FIELD = `
uniform sampler2D field; uniform vec4 lump;
float dune(vec2 p) { return
  .10 * sin(p.x * .55 + p.y * .30 + 1.) +
  .07 * sin(p.y * .62 - p.x * .35) +
  .02 * sin(p.x * 1.7 + p.y * 1.1); }
float dent(vec2 p) {
  vec2 q = (p - vec2(${X0}., ${Z0}.)) /
    vec2(${NX * CELL}, ${NZ * CELL}.);
  vec2 g = smoothstep(0., .03, q) *
    smoothstep(1., .97, q);
  float h = texture2D(field, q).r*g.x*g.y;
  vec2 d = p - lump.xy;
  return h + lump.z * exp(-dot(d, d) /
    lump.w); }
float ground(vec2 p) {
  return dune(p) + dent(p); }`;
const grid = new THREE.PlaneGeometry(
  2, 1, 330, 560);
const groundMat = new THREE.ShaderMaterial({
  uniforms: world, side: THREE.BackSide,
  vertexShader: `${FIELD}
  varying vec3 p; void main() {
    float t = position.x;
    float s = .5 - position.y;
    vec2 q = vec2(4.2 * t + 60. * pow(abs(t),
      9.) * sign(t), 3.9 - 14.5 * s -
      150. * pow(s, 12.));
    p = vec3(q.x, ground(q), q.y);
    gl_Position = projectionMatrix *
      viewMatrix * vec4(p, 1.); }`,
  fragmentShader: `${LIGHT} ${FIELD}
  uniform vec3 shade;
  varying vec3 p;
  void main() {
    vec2 q = p.xz; float e = .022;
    vec3 v = cameraPosition - p;
    float away = length(v); v /= away;
    float gx = ground(q + vec2(e, 0.)) -
      ground(q - vec2(e, 0.));
    float gz = ground(q + vec2(0., e)) -
      ground(q - vec2(0., e));
    float near = smoothstep(12., 3., away);
    float d0 = dent(q);
    // crumbs: loose where it was disturbed
    float loose = smoothstep(.0, .05,
      abs(d0));
    vec2 g1 = vec2(noise(q * 38.) -
      noise(q * 38. + vec2(.6, 0.)),
      noise(q * 38. + 9.) -
      noise(q * 38. + vec2(9., 9.6)));
    vec2 g2 = vec2(noise(q * 11.) -
      noise(q * 11. + vec2(.3, 0.)),
      noise(q * 11.) -
      noise(q * 11. + vec2(0., .3)));
    vec2 rough = near * (g1 * (.10 + .34 *
      loose) + g2 * .16);
    vec3 n = normalize(vec3(-gx / (2. * e) -
      rough.x, 1., -gz / (2. * e) -
      rough.y));
    // a low sun: follow the ray over the snow
    float lit = 1.;
    float h0 = ground(q);
    vec2 to = normalize(sun.xz);
    float rise = .34;
    if (away < 16.) for (int i = 1; i < 15;
      i++) {
      float t = .035 * float(i) * (1. + .09 *
        float(i));
      float h = ground(q + to * t);
      lit = min(lit, 1. - smoothstep(0.,
        .02 + .05 * t, h - h0 - rise * t)); }
    // the cat stands in the light
    vec2 c = q - shade.xy;
    float along = -dot(c, to);
    float across = dot(c, vec2(to.y,-to.x));
    float w = .52 + .05 * along;
    lit *= 1. - shade.z * smoothstep(w + .12,
      w - .16, abs(across)) *
      smoothstep(-.1, .3, along) *
      smoothstep(5., 1.5, along);
    float dif = max(0., dot(n, normalize(
      vec3(to.x, .42, to.y))));
    float open = clamp(1. + d0 * 1.5, .32,
      1.);
    vec3 white = vec3(.90, .93, .98);
    vec3 col = white * air() * (.55 + .45 *
      n.y) * open * 1.5;
    col += white * gold() * dif * lit *
      mix(1.15, 1.05, day);
    // blue light leaks through thin snow
    col += vec3(.03, .10, .22) * (1. - open)
      * (.35 + .5 * day);
    // sparkles
    vec2 cell = floor(q * 60.);
    float r = hash(cell);
    vec2 o = fract(q * 60.) - .5;
    float tw = .5 + .5 * sin(r * 90. + dot(v,
      vec3(60., 90., 50.)) * 1.6);
    float gl = step(.972, r) * pow(tw, 7.) *
      smoothstep(.36, .1, length(o)) * near;
    col += gl * (gold() * lit * 2.2 +
      air() * 3.);
    float haze = 1. - exp(-max(0., away -
      7.) * .035);
    col = mix(col, sky(normalize(vec3(-v.x,
      .015, -v.z))) * .82, haze);
    gl_FragColor = vec4(col, 1.); }` });
const ground = new THREE.Mesh(grid,
  groundMat);
ground.frustumCulled = false;
scene.add(ground);

// ---- the cat, sculpted from round shapes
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
  d = melt(d, ear, .07);
  return melt(d, bone(q, [0, -.36, -.14],
    [0, -1.7, -.25], .37, .56), .22); }
function foot(p) {
  const [x, y, z] = p;
  let d = ball(p, 0, .0, 0, .175, .13, .19);
  for (const a of [-.115, -.04, .04, .115])
    d = melt(d, ball(p, a, -.02, .125 -
      2.5 * a * a, .056, .075, .085), .03);
  return melt(d, bone(p, [0, .02, -.06],
    [0, -.55, -.42], .13, .17), .09); }
const hush = (x, y, z) => .5 * (sin(x * 23 +
  y * 9) * sin(y * 19 + z * 7) *
  sin(z * 21 + x * 5));
function hat(p) { // what fell on its head
  const [x, y, z] = p;
  let d = ball(p, .03, .43, .06, .27, .12,
    .22);
  d = melt(d, ball(p, -.12, .45, .10, .13,
    .10, .12), .08);
  d = melt(d, ball(p, .17, .42, .15, .10,
    .08, .10), .06);
  return d + .03 * hush(x, y, z); }

// solid shape -> skin (surface nets)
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
    const e = .008, g = [0, 1, 2].map((m) => {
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
  const put = (name, a) => geo.setAttribute(
    name, new THREE.BufferAttribute(
    new Float32Array(a), 3));
  put('position', pos); put('normal', nor);
  geo.setIndex(tri);
  return geo; }

// Fur: the same skin 26 times, each a bit
// further out, with fewer hairs left on it
const COATS = ['tuxedo', 'orange', 'gray',
  'white'];
const HAIRS = 26;
const FUR = `
uniform float kind, coat;
varying vec3 b, n, p; varying float layer;`;
const furMat = (kind) =>
  new THREE.ShaderMaterial({
  uniforms: { ...world, kind: { value: kind },
    coat: { value: max(0,
      COATS.indexOf(COAT)) } },
  vertexShader: `${FUR}
  attribute float shell;
  void main() {
    b = position; layer = shell;
    vec3 m = normal, q = position;
    float long1 = .085;
    if (kind < .5) {
      vec3 a = vec3(abs(q.x), q.yz);
      float face = smoothstep(.15, .50, q.z);
      long1 = mix(.13, .055, face);
      long1 += .07 * smoothstep(.22, .42,
        a.x) * smoothstep(.12, -.12, q.y) *
        (1. - face);
      long1 += .10 * smoothstep(-.30, -.5,
        q.y);
      // short on the nose, lips and ears
      long1 *= 1. - .80 * smoothstep(.30,
        .14, length((a - vec3(.0, -.14,
        .50)) * vec3(.8, 1., 1.)));
      long1 *= 1. - .62 * smoothstep(.36,
        .50, q.y);
      long1 *= smoothstep(.13, .24, length(
        (a - vec3(.225, .04, .44)) *
        vec3(1., 1.05, .8)));
    } else if (kind < 1.5) long1 = .032;
    else long1 = .085;
    vec3 comb = kind < .5 ? normalize(vec3(
      q.x * 1.5, -.35 + q.y * 1.2, -.9)) :
      kind < 1.5 ? vec3(0., -.3, .4) :
      vec3(0., .9, 0.);
    comb -= m * dot(comb, m);
    q += long1 * (m * shell + comb * .75 *
      shell * shell);
    vec4 g = modelMatrix * vec4(q, 1.);
    p = g.xyz; n = normalize(
      mat3(modelMatrix) * m);
    gl_Position = projectionMatrix *
      viewMatrix * g; }`,
  fragmentShader: `${LIGHT} ${FUR}
  vec3 hash3(vec3 q) { q = fract(q * vec3(
    .1031, .1030, .0973)); q += dot(q, q.yxz
    + 33.33); return fract((q.xxy + q.yxx) *
    q.zyx); }
  vec3 tint(vec3 q, float wild) {
    float x = abs(q.x);
    vec3 dark = vec3(.020, .020, .027);
    vec3 pale = vec3(.86, .84, .82);
    float bands = sin(q.y * 26. + 9. *
      q.x * q.x + 3. * q.z) * .5 + .5;
    if (coat > .5 && coat < 1.5) dark =
      mix(vec3(.80, .30, .07),
      vec3(.48, .13, .025),
      smoothstep(.45, .8, bands));
    if (coat > 1.5) dark = mix(vec3(.20, .21,
      .25), vec3(.10, .105, .13),
      smoothstep(.45, .8, bands));
    if (coat > 2.5) dark = pale;
    float w = 0.;
    if (kind < .5) {
      // white: muzzle, a blaze, the chest
      float m = length((vec3(x, q.yz) -
        vec3(.0, -.21, .47)) *
        vec3(.82, 1., .8));
      w = smoothstep(.275, .225, m + wild);
      w = max(w, smoothstep(.0, -.03, x -
        
        .075 + .19 * (q.y - .02) + wild) *
        step(.2, q.z) * step(-.1, q.y) *
        step(q.y, .42));
      w = max(w, smoothstep(-.33, -.40, q.y +
        .25 * x + wild) *
        smoothstep(.0, .12, q.z));
    } else if (kind < 1.5) w = smoothstep(
      -.27, -.21, q.y + wild);
    vec3 c = mix(dark, pale, w);
    if (kind < .5) {
      // inside the ears
      float in1 = smoothstep(.030, .0, abs(x -
        .345 - .27 * (q.y - .45)) - .085 *
        smoothstep(.74, .34, q.y)) *
        smoothstep(.30, .42, q.y) *
        smoothstep(-.02, .02, q.z);
      c = mix(c, vec3(.55, .25, .25), in1 *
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
      c = mix(c, vec3(.10, .035, .045), lip *
        .92);
      c = mix(c, vec3(.80, .30, .32), nose);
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
    float deep1 = mix(.42, 1.08, layer);
    // cold sky from above, snow from below
    vec3 light = air() * (1.5 + .9 * N.y) *
      1.35;
    light += mix(vec3(.05, .07, .12),
      vec3(.42, .30, .27), day) * (.55 -
      .45 * N.y);
    // soft light on the side we look at
    light += mix(vec3(.10, .12, .20),
      vec3(.60, .50, .47), day) *
      max(0., dot(N, normalize(vec3(.45, .5,
      .85)))) * 1.25;
    light += gold() * max(0., s * .8 + .2) *
      1.1;
    vec3 col = c * light * deep1;
    // black fur still shines
    float sheen = pow(max(0., dot(reflect(
      -v, N), normalize(vec3(.35, .75,
      .5)))), 5.);
    col += air() * sheen * .16 * deep1;
    // the sun behind it sets the edge on fire
    float back = pow(max(0., dot(-v, sun)) *
      .5 + .5, 2.);
    col += gold() * pow(side, 2.6) * back *
      smoothstep(-.35, .5, s) * (.10 + .9 *
      layer) * (.40 + c) * 1.5;
    gl_FragColor = vec4(col, 1.); }` });
function furry(geo, kind) {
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
  return m; }

// packed snow: on its head, in the air
const packed = new THREE.ShaderMaterial({
  uniforms: world,
  vertexShader: `varying vec3 n, p, b;
  void main() { b = position;
    vec4 q = vec4(position, 1.);
    vec3 m = normal;
    #ifdef USE_INSTANCING
    q = instanceMatrix * q;
    m = mat3(instanceMatrix) * m;
    #endif
    vec4 g = modelMatrix * q; p = g.xyz;
    n = normalize(mat3(modelMatrix) * m);
    gl_Position = projectionMatrix *
      viewMatrix * g; }`,
  fragmentShader: `${LIGHT}
  varying vec3 n, p, b;
  void main() { vec3 N = normalize(n);
    vec3 q = b * 42.;
    N = normalize(N + .30 * (vec3(noise(q.xy),
      noise(q.yz + 5.), noise(q.zx + 9.)) -
      .5));
    vec3 v = normalize(cameraPosition - p);
    vec3 c = air() * (1.9 + 1.0 * N.y);
    c += mix(vec3(.05, .06, .10), vec3(.40,
      .33, .32), day) * max(0., dot(N,
      normalize(vec3(.4, .5, .8))));
    c += gold() * max(0., dot(N, sun) * .75 +
      .25);
    c += gold() * .5 * pow(1. - max(0.,
      dot(N, v)), 3.);
    gl_FragColor = vec4(c, 1.); }` });

// Eyes: amber, one slit each
const eyeMat = (s) =>
  new THREE.ShaderMaterial({
  uniforms: { ...world,
    gaze: { value: new THREE.Vector2() },
    lids: { value: 1 }, wide: { value: .6 },
    s: { value: s }, skin1: { value: {
      orange: V3(.42, .15, .04),
      gray: V3(.10, .105, .13),
      white: V3(.55, .50, .48) }[COAT] ||
      V3(.030, .028, .034) } },
  vertexShader: `varying vec3 b, n, p;
  void main() { b = normalize(position);
    vec4 g = modelMatrix * vec4(position,1.);
    p = g.xyz; n = normalize(
      mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix *
      viewMatrix * g; }`,
  fragmentShader: `${LIGHT}
  uniform vec2 gaze; uniform float lids, wide,
    s;
  uniform vec3 skin1;
  varying vec3 b, n, p;
  void main() {
    vec3 v = normalize(cameraPosition - p);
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
    vec3 iris = mix(vec3(1., .74, .16),
      vec3(.88, .36, .03), smoothstep(.25,
      .80, r + .16 * rays));
    iris *= .72 + .55 * rays;
    iris *= 1. - .75 * smoothstep(.66, .86,
      r);
    float slit = length(i / vec2(.16 + .40 *
      wide, .56));
    iris *= smoothstep(.93, 1.07, slit);
    float low = .60 + .60 * smoothstep(.45,
      -.6, i.y); // light pools at the bottom
    vec3 c = iris * low * (air() * 2.6 +
      mix(vec3(.16, .15, .15), vec3(1.05,
      .86, .66), day));
    c *= mix(.35, 1., smoothstep(.02, .26,
      hi - t.y));
    // the morning, reflected
    vec2 q = b.xy - vec2(-.27, .33);
    float shine = smoothstep(.17, .13,
      length(q * vec2(1., .82)));
    c = mix(c, mix(vec3(.55, .65, .95),
      vec3(1.5, 1.3, 1.15), day), shine);
    q = b.xy - vec2(.26, -.24);
    c += .30 * smoothstep(.10, .04,
      length(q)) * mix(vec3(.2, .3, .5),
      vec3(.9, .7, .6), day);
    vec3 lid = skin1 * (air() * 2.2 +
      vec3(.70, .56, .50) * day) * (1.15 +
      .5 * b.y);
    lid *= smoothstep(-.10, .10, abs(in1));
    c = mix(lid, c, smoothstep(.0, .045,
      in1));
    gl_FragColor = vec4(c, 1.); }` });

const plain = (r, g, b) =>
  new THREE.ShaderMaterial({
  uniforms: { ...world,
    tone: { value: V3(r, g, b) } },
  vertexShader: `varying vec3 n; void main() {
    n = normalize(mat3(modelMatrix)*normal);
    gl_Position = projectionMatrix *
      modelViewMatrix * vec4(position, 1.);
  }`,
  fragmentShader: `${LIGHT}
  uniform vec3 tone; varying vec3 n;
  void main() { vec3 N = normalize(n);
    vec3 c = air() * (1.6 + N.y) + gold() *
      (.25 + .5 * max(0., dot(N, sun))) +
      .35 * day * max(0., N.z);
    gl_FragColor = vec4(tone * c, 1.); }` });

const it = new THREE.Group();
const face = new THREE.Group();
it.add(face);
face.add(furry(skin(head, [-.78, -1.55,
  -.80], [.78, .86, .66], .027), 0));
const eyes = [-1, 1].map((s) => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(.172, 48, 32),
    eyeMat(s));
  m.position.set(s * .222, .04, .325);
  m.rotation.set(-.04, s * .34, 0);
  face.add(m); return m; });
const cap = new THREE.Mesh(skin(hat,
  [-.45, .2, -.35], [.45, .72, .45], .025),
  packed);
face.add(cap);
const hair = plain(1.3, 1.3, 1.3);
const pipe = (pts, r, m, n = 24) =>
  new THREE.Mesh(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts), n, r,
    7), m);
for (const s of [-1, 1])
  for (let i = 0; i < 5; i++) {
    const y = -.12 - .03 * i;
    const a = .22 - .13 * i;
    const l = .62 + .10 * sin(i * 2 + s);
    face.add(pipe([V3(s * .13, y, .52),
      V3(s * (.13 + l * .5), y + a * .42,
        .60), V3(s * (.13 + l), y + a * .55 -
        .07, .46)], .0042, hair)); }
const tongue = new THREE.Mesh(
  new THREE.SphereGeometry(1, 32, 24),
  plain(1.05, .30, .36));
face.add(tongue);
const crumb = new THREE.Mesh(skin((p) =>
  ball(p, 0, 0, 0, .075, .06, .07) + .012 *
  hush(p[0]*2, p[1]*2, p[2]*2), [-.12, -.12,
  -.12], [.12, .12, .12], .014), packed);
scene.add(crumb);
const feet = [-1, 1].map((s) => {
  const m = furry(skin(foot, [-.3, -.72,
    -.72], [.3, .22, .32], .024), 1);
  m.s = s; it.add(m); return m; });
const bend = new THREE.CatmullRomCurve3([
  V3(0, -.6, 0), V3(.02, 0, 0),
  V3(.08, .42, 0), V3(.02, .78, 0),
  V3(-.13, .98, 0)]);
const tail = furry(new THREE.TubeGeometry(
  bend, 60, .062, 18), 2);
scene.add(tail);
{ // round off the tip
  const g = tail.geometry.attributes.position;
  const end = bend.getPoint(1);
  for (let i = 0; i < g.count; i++) {
    const u = floor(i / 19) / 60;
    const k = sqrt(max(0, 1 - ((u - .93) /
      .07) ** 2));
    if (u < .93) continue;
    const c = bend.getPointAt(u);
    g.setXYZ(i, lerp(c.x, g.getX(i), k),
      lerp(c.y, g.getY(i), k),
      lerp(c.z, g.getZ(i), k)); } }
it.up = false;
const who = (c) => c.up ? 'cat' : '?';
scene.add(it);

// ---- everything it throws in the air ----
const dust = [];
function puff(n, at, x, z, spread, up, out,
  size, dx = 0, dz = 0, long = 0) {
  for (let i = 0; i < n; i++) {
    const a = random() * 2 * PI;
    const r = sqrt(random());
    const k = .35 + .65 * random();
    dust.push([x + spread * r * cos(a),
      dune(x, z) + .02, z + spread * r *
      sin(a), at + random() * long,
      cos(a) * out * k * (.3 + r) + dx * k,
      up * (1.15 - r) * (.3 + random() ** 2) *
        (at >= POP && sin(a) > -.1 ? .32 : 1),
      sin(a) * out * k * (.3 + r) + dz * k,
      size * (.35 + random() ** 3)]);
  } }
steps.forEach(([at, x, z, , q], i) =>
  i < 7 ? puff(26, at, x, z, .2, 1.1, .8,
    .035) : puff(150, at, x, z, .22, 3.2,
    1.1, .05, -.5, 1.2, 2));
puff(2600, DIVE, .95, -9.2, .5, 12, 2.6,
  .09, 0, 0, 5);
for (let f = EARS; f < DUCK; f++) {
  const p = secret.getPointAt(travel(f));
  const t = secret.getTangentAt(travel(f));
  puff(80, f, p.x + t.x * .2, p.z + t.z*.2,
    .22, 2.3, 1.7, .05, t.x, t.z, 1); }
puff(5600, POP, HOME.x, HOME.z, .8, 9.5,
  4.2, .038, 0, 0, 4);
const grains = new THREE.BufferGeometry();
const from = new Float32Array(
  dust.length * 4);
const push = new Float32Array(
  dust.length * 4);
dust.forEach((d, i) => {
  from.set(d.slice(0, 4), i * 4);
  push.set(d.slice(4), i * 4); });
grains.setAttribute('position',
  new THREE.BufferAttribute(
  new Float32Array(dust.length * 3), 3));
grains.setAttribute('birth',
  new THREE.BufferAttribute(from, 4));
grains.setAttribute('push',
  new THREE.BufferAttribute(push, 4));
const lens = { ...world,
  zoom: { value: H / 2 /
    Math.tan(15 * PI / 180) } };
const powder = new THREE.Points(grains,
  new THREE.ShaderMaterial({
  uniforms: lens, transparent: true,
  depthWrite: false,
  vertexShader: `attribute vec4 birth, push;
  uniform float f, zoom;
  varying float k, any; void main() {
    float t = (f - birth.w) / 30.;
    float e = (1. - exp(-2.6 * t)) / 2.6;
    vec3 q = birth.xyz + push.xyz * e;
    q.y -= 9. * (t - e) / 2.6;
    float big = push.w * (1. + .5 * t);
    any = fract(push.w * 913.7);
    k = step(0., t) * smoothstep(1.3, .3, t +
      any * .5) * step(birth.y - .25, q.y);
    vec4 g = viewMatrix * vec4(q, 1.);
    gl_Position = projectionMatrix * g;
    gl_PointSize = k > 0. ? max(1.2, big *
      zoom / -g.z) : 0.; }`,
  fragmentShader: `${LIGHT}
  varying float k, any; void main() {
    vec2 c = gl_PointCoord * 2. - 1.;
    float d = dot(c, c);
    if (d > 1.) discard;
    vec3 col = air() * (1.9 - .5 * c.y) +
      gold() * (.55 - .30 * c.y - .3 * c.x);
    gl_FragColor = vec4(col, k * (.22 + .6 *
      any) * (1. - d)); }` }));
powder.frustumCulled = false;
scene.add(powder);

// lumps: thrown once, they land and stay
const LUMPS = 80;
const lumpGeo = new THREE.IcosahedronGeometry(
  1, 3);
{ const g = lumpGeo.attributes.position;
  for (let i = 0; i < g.count; i++) {
    const v = V3(g.getX(i), g.getY(i),
      g.getZ(i));
    v.multiplyScalar(1 + .5 * hush(v.x * .13,
      v.y * .13, v.z * .13));
    g.setXYZ(i, v.x, v.y * .85, v.z); }
  lumpGeo.computeVertexNormals(); }
const lumps = new THREE.InstancedMesh(
  lumpGeo, packed, LUMPS);
lumps.frustumCulled = false;
scene.add(lumps);
const thrown = Array.from({ length: LUMPS },
  (_, i) => {
  const a = random() * 2 * PI;
  const r = 1.15 + 1.5 * random() ** 1.6;
  // the ones in front stay below its face
  const up = (2.6 + 3.2 * random()) *
    (sin(a) > -.1 ? .52 : 1);
  return { a, r, up, spin: random() * 9,
    size: .016 + .058 * random() ** 2.2 }; });
const pose = new THREE.Object3D();
function throwLumps(f) {
  const t = (f - POP) / 30;
  thrown.forEach((o, i) => {
    const land = o.up / 9;
    const u = min(1, t / (2 * land));
    const x = HOME.x + cos(o.a) * lerp(.4,
      o.r, u);
    const z = HOME.z + sin(o.a) * lerp(.4,
      o.r, u);
    const s = t > 0 ? o.size : 0;
    const y = lerp(-.2, dune(x, z) + .7 *
      o.size + .24 * exp(-(((o.r - 1.05) /
      .2) ** 2)), u) + 4 * u * (1 - u) *
      o.up * o.up / 18;
    pose.position.set(x, y, z);
    pose.rotation.set(o.spin + 7 * u,
      o.spin * 2, 0);
    pose.scale.setScalar(max(1e-4, s));
    pose.updateMatrix();
    lumps.setMatrixAt(i, pose.matrix); });
  lumps.instanceMatrix.needsUpdate = true;
}

// ---- how it moves ----
const LOW = -.27; // only the ears stick out
const UP = .80;
// centimeters of cat below the snow
const cm = (c) => floor(10 * max(0,
  dune(c.position.x, c.position.z) + .42 -
  c.position.y));
function swim(c, f) {
  const u = travel(f);
  const p = secret.getPointAt(u);
  const t = secret.getTangentAt(min(.97, u));
  const y = dune(p.x, p.z);
  const out = part(f, EARS - 7, EARS + 3) *
    (1 - part(f, DUCK - 3, DUCK + 4));
  c.position.set(p.x, y + lerp(-1.5, LOW,
    out) + .05 * sin(f * .55) * out, p.z);
  const turn = 1 - part(f, DUCK - 12, DUCK);
  c.rotation.set(0, 
    .35 * atan2(t.x, t.z) * turn,
    -.12 * sin(f * .28) * out);
  if (f >= EARS) furrow(u);
  const l = world.lump.value;
  // it pushes the snow up as it comes
  l.set(p.x, p.z, .13 * out + .13 *
    part(f, DUCK, POP - 1) * (1 + .25 *
    sin(f * 2.4)) * (f < POP), lerp(.22, .5,
    part(f, DUCK, POP)));
  const b = secret.getPointAt(max(0,
    u - .085));
  const wag = part(f, EARS + 3, EARS + 11) *
    (1 - part(f, DUCK - 4, DUCK + 3));
  tail.position.set(b.x, dune(b.x, b.z) -
    1.15 + .85 * wag, b.z);
  tail.rotation.set(-.15, .4,
    .16 * sin(f * .5));
}
// up fast, a little too far, then settle
const jump = (t) => t < 0 ? 0 : 1 - exp(-t *
  .24) * (cos(t * .26) + .8 * sin(t * .26));
function rise(c, f) {
  const t = f - POP;
  c.up = t > 2;
  if (t < 0) return;
  const j = jump(t);
  const y = dune(HOME.x, HOME.z);
  c.position.set(HOME.x, y + lerp(-1.2, UP,
    j) + .012 * sin(f * .13), HOME.z + .1);
  c.rotation.set(0, 0, 0);
  // shake it off
  const shake = part(f, POP + 8, POP + 12) *
    (1 - part(f, POP + 18, POP + 27));
  face.rotation.set(-.10 * (1 - part(f, POP,
    POP + 12)) + .05 + .06 * part(f, PLOP,
    PLOP + 3) * (1 - part(f, PLOP + 5,
    PLOP + 14)), .18 * shake *
    sin(t * .62), -.07 * part(f, POP + 22,
    POP + 34) + .10 * part(f, LICK,
    LICK + 9));
  feet.forEach((m) => { // one paw, then two
    const at = POP + (m.s < 0 ? 5 : 11);
    const k = part(f, at, at + 6);
    const slap = sin(PI * k) * .30;
    m.visible = f >= at - 1;
    m.position.set(m.s * .47, lerp(-1.3,
      -.53, k) + slap, lerp(.35, .74, k));
    m.rotation.set(.18 - .6 * (1 - k),
      m.s * .12, 0); });
  const up = part(f, POP + 8, POP + 24);
  tail.position.set(HOME.x + .92, dune(1,
    -1.6) - 1.3 + 1.42 * up, HOME.z - 1.0);
  tail.rotation.set(0, .2, -.18 + .16 *
    sin(f * .14));
  // the last bit of snow finds its nose
  const w = clamp((f - PLOP + 13) / 13);
  const lick = part(f, LICK, LICK + 5);
  const tip = face.localToWorld(V3(.012,
    -.028, .575));
  crumb.visible = f > PLOP - 13 && lick < 1;
  crumb.position.set(tip.x, tip.y + 2.1 *
    (1 - w * w), tip.z);
  crumb.scale.set(1, 1 - .25 * part(f, PLOP,
    PLOP + 3), 1);
  tongue.visible = f >= LICK - 2;
  const wet = part(f, LICK - 2, LICK + 3);
  const rest = part(f, LICK + 4, LICK + 11);
  tongue.position.set(0, lerp(lerp(-.22,
    -.145, wet), -.262, rest), lerp(.47,
    .56, wet) - .025 * rest);
  tongue.scale.set(.066, lerp(.090, .078,
    rest), .026);
  tongue.rotation.x = -.25 + .15 * rest;
}
function lookAround(f) {
  // both eyes on the crumb, then on you
  const cross = part(f, PLOP + 2, PLOP + 7) *
    (1 - part(f, LICK + 4, LICK + 9));
  const watch = part(f, PLOP - 11, PLOP - 6) *
    (1 - part(f, PLOP - 2, PLOP + 1));
  const blink = (a) => 1 - part(f, a, a + 2) *
    (1 - part(f, a + 3, a + 6));
  const open = min(blink(POP + 13),
    1 - .45 * (1 - blink(PLOP - 1)));
  eyes.forEach((m, i) => {
    const s = i ? 1 : -1;
    const g = m.material.uniforms;
    g.gaze.value.set(-s * (.13 + .30 *
      cross), .05 + .26 * watch - .20 *
      cross);
    g.lids.value = open;
    g.wide.value = .74 + .30 * cross - .10 *
      part(f, POP + 6, POP + 30); });
}

// ---- the camera ----
const SHOT = [ // frame, from, look at
  [0, -.80, 2.75, 4.35, -.66, -.35, 1.5],
  [24, -.98, 2.85, 4.4, -.98, -.35, .35],
  [52, -.75, 2.6, 4.7, -.85, -.1, -2.0],
  [84, .1, 2.05, 4.75, .1, .15, -5.2],
  [128, .15, 1.62, 4.6, .1, .28, -2.4],
  [146, .12, 1.5, 4.45, .1, .60, -1],
  [168, .12, 1.36, 4.05, .1, .70, -1],
  [FRAMES, .12, 1.32, 3.86, .1, .70, -1]];
function film(f) {
  let i = 0;
  while (i < SHOT.length - 2 &&
    f > SHOT[i + 1][0]) i++;
  const p = SHOT[max(0, i - 1)], a = SHOT[i];
  const b = SHOT[i + 1];
  const q = SHOT[min(SHOT.length-1, i + 2)];
  const d = b[0] - a[0];
  const u = clamp((f - a[0]) / d);
  // smooth through every stop (Hermite)
  const at = a.map((x, k) => {
    const m = d * (b[k] - p[k]) /
      max(1, b[0] - p[0]) * (i > 0);
    const n = d * (q[k] - x) /
      max(1, q[0] - a[0]) * (b != q);
    const u2 = u * u, u3 = u2 * u;
    return (2*u3 - 3*u2 + 1) * x + (u3 -
      2*u2 + u) * m + (3*u2 - 2*u3) * b[k] +
      (u3 - u2) * n; });
  const t = f - POP;
  const jolt = t < 0 ? 0 : .035 *
    exp(-t / 5) * sin(t * .8);
  eye.position.set(at[1], at[2] + jolt,
    at[3]);
  eye.lookAt(at[4], at[5] + jolt, at[6]);
}

const fx = new EffectComposer(gl,
  new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType, samples: 4 }));
fx.addPass(new RenderPass(scene, eye));
fx.addPass(new UnrealBloomPass(
  new THREE.Vector2(W, H), .22, .7, .85));
fx.addPass(new OutputPass());

// Five words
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
  ink.clearRect(0, 0, 1080, 1200);
  const g = ink.createLinearGradient(0, 860,
    0, 1163);
  g.addColorStop(0, 'rgba(9,9,18,0)');
  g.addColorStop(.6, 'rgba(9,9,18,.62)');
  g.addColorStop(1, 'rgba(11,10,16,1)');
  ink.shadowColor = 'transparent';
  ink.fillStyle = g;
  ink.fillRect(0, 860, 1080, 310);
  ink.shadowColor = 'rgba(3,4,14,.9)';
  ink.shadowBlur = 18 * U;
  ink.textAlign = 'center';
  const u = part(f, POP + 2, POP + 7);
  ink.fillStyle = '#f6f4ee';
  ink.font = '600 70px Inter, sans-serif';
  ink.globalAlpha =
    1 - part(f, POP - 2, POP + 2);
  ink.fillText('2027\u2019s first visitor:',
    540, 1080);
  ink.globalAlpha = u;
  ink.font = '600 96px Inter, sans-serif';
  ink.fillStyle = '#ffd98f';
  ink.fillText(`${WHO}.`, 540,
    1088 + 18 * (1 - u), 960);
  ink.globalAlpha = 1;
  words.needsUpdate = true;
}

function draw(f) {
  dig(f);
  throwLumps(f);
  lookAround(f);
  film(f);
  world.f.value = f;
  world.day.value = .10 * part(f, 20, 110) +
    .90 * part(f, POP - 6, POP + 26);
  world.shade.value.set(HOME.x, HOME.z,
    part(f, POP, POP + 6));
  say(f);
  fx.render();
  gl.autoClear = false;
  gl.render(glass, flat);
  gl.autoClear = true;
}

export function frame(f) {
  crumb.visible = tongue.visible = false;
  walk(f);
  sneak(f);
  pop(f);
  draw(f);
  return { paws, deep, guest };
}
