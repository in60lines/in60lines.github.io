// in60lines #14
// a cat, poured. The mould is invisible.
import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';
const { sin, cos, exp, sqrt, hypot, abs,
  random, floor, round, min, max, PI } =
  Math;
// the fourth pour had the best stripes
for (let i = 0; i < 3; i++) random();
const rnd = (a, b) => a + (b - a) *
  random();
const clamp = (x) => min(1, max(0, x));
const ease = (x) => { x = clamp(x);
  return x * x * (3 - 2 * x); };
export const FRAMES = 330; // 11 s

// the clock: which frame does what
const OPEN = 24;  // sand finds the way in
const LAST = 146; // the ears are full
const WAKE = 140, HIT = 204;
const HOME = 218, BLINK = 273;

// the cat, as one soft distance field
const S = .022; // one grain
const BOX = [-1.5, 0, -1.15];
const [NX, NY, NZ] = [118, 143, 106];
const egg = (x, y, z, a, b, c, A, B, C) => {
  const u = (x - a) / A, v = (y - b) / B,
    w = (z - c) / C;
  const k = sqrt(u*u + v*v + w*w);
  return (k - 1) * min(A, B, C) *
    (k > 1 ? 1.15 : 1);
};
const melt = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k / 4;
};
function rod(x, y, z, p, q, r0, r1, flat) {
  const a = q[0] - p[0], b = q[1] - p[1],
    c = q[2] - p[2];
  const t = clamp(((x - p[0]) * a +
    (y - p[1]) * b + (z - p[2]) * c) /
    (a * a + b * b + c * c));
  return [hypot(x - p[0] - a * t,
    y - p[1] - b * t,
    (z - p[2] - c * t) * flat) -
    r0 - (r1 - r0) * t, t];
}
const TAIL = [], way =
  new THREE.CatmullRomCurve3([
    [.1, .19, -.72], [-.5, .19, -.92],
    [-1.02, .18, -.6], [-1.22, .17, -.05],
    [-1.16, .17, .42], [-.95, .16, .76]
  ].map((p) => new THREE.Vector3(...p)));
for (let i = 0; i <= 14; i++)
  TAIL.push(way.getPoint(i / 14).toArray());
function tail(x, y, z) { // [distance, u]
  let d = 9, u = 0;
  for (let i = 0; i < 14; i++) {
    const [e, t] = rod(x, y, z, TAIL[i],
      TAIL[i + 1], .17, .17, 1);
    if (e < d) { d = e; u = (i + t) / 14; }
  }
  return [d + .035 * u, u];
}
function cat(x, y, z) {
  const s = abs(x);
  let d = egg(x, y, z, 0, .7, -.2,
    .78, .82, .7);
  d = melt(d, egg(x, y, z, 0, 1.2, -.03,
    .56, .78, .52), .3);
  d = melt(d, egg(s, y, z, .54, .42, .02,
    .37, .45, .55), .12);
  d = melt(d, egg(s, y, z, .62, .11, .46,
    .18, .12, .28), .06);
  d = melt(d, rod(s, y, z, [.25, 1.05, .3],
    [.21, .2, .58], .2, .15, 1)[0], .1);
  d = melt(d, egg(s, y, z, .22, .13, .72,
    .19, .14, .23), .05);
  let h = egg(x, y, z, 0, 2.13, .1,
    .77, .6, .6);
  h = melt(h, egg(s, y, z, .34, 1.95, .25,
    .36, .31, .36), .15);
  h = melt(h, egg(s, y, z, .11, 1.92, .66,
    .15, .11, .11), .07);
  h = melt(h, rod(s, y, z, [.44, 2.5, .08],
    [.63, 2.98, .06], .27, .035, 1.7)[0],
    .1);
  h = max(h, -egg(s, y, z, .52, 2.68, .3,
    .13, .25, .16)); // the ear is a cup
  return melt(d, h, .1);
}
const id = (x, y, z) =>
  x + NX * (y + NY * z);
const far = new Float32Array(NX * NY * NZ);
const mould = new Uint8Array(far.length);
const taken = new Uint8Array(far.length);
const lid = new Int16Array(NX * NZ);
const layer = new Int32Array(NY);
let LONG = 0; // grains in the tail
for (let z = 0; z < NZ; z++)
  for (let y = 0; y < NY; y++)
    for (let x = 0; x < NX; x++) {
      const p = [BOX[0] + x * S,
        BOX[1] + (y + .5) * S,
        BOX[2] + z * S];
      const c = cat(...p);
      const t = p[1] < .6 ? tail(...p)[0] : 9;
      const i = id(x, y, z);
      far[i] = min(c, t);
      if (far[i] > 0) continue;
      mould[i] = 1; lid[x + NX * z] = y;
      if (c < 0) layer[y]++; else LONG++;
    }
const ROOM = LONG +
  layer.reduce((a, b) => a + b);
// how many grains reach up to height h
const below = (h) => {
  let n = 0;
  for (let y = 0; y < NY; y++)
    n += layer[y] * clamp(h / S - y);
  return n;
};

const W = 0xf6e6d0, O = 0xf5892a, // fur
  R = 0xa8430f, A = 0xffb866;
// white first: those are his paws.
// every new color is a stripe
const SAND = [[W, .46], [O, .6],
  [R, .73], [O, .88], [R, 1.01],
  [A, 1.13], [O, 1.25], [R, 1.38],
  [O, 1.66], [W, 2.04], [O, 2.2],
  [R, 2.3], [O, 2.41], [R, 2.52],
  [O, 2.72], [R, 9]]; // up to this high
const JAR = SAND.map(([c, h]) =>
  [new THREE.Color(c), below(h)]);

const SPILL = 6500;
const N = ROOM + SPILL;
const pos = new Float32Array(3 * N).fill(99);
const col = new Float32Array(3 * N);
const nor = new Float32Array(3 * N);
const lit = new Float32Array(N).fill(1);
const wag = new Float32Array(N);
const gx = new Int16Array(N);
const gy = new Int16Array(N);
const gz = new Int16Array(N);
const hx = new Int8Array(N);
const hz = new Int8Array(N);
const speed = new Float32Array(N);
const roll = new Int16Array(N);
const lost = new Uint8Array(N); // missed
const curl = new Float32Array(N); // tail
let live = [], grains = 0, spilt = 0,
  drawn = 0; // of the tail

// is there room for this grain?
function free(g, x, y, z) {
  if (y < 0) return false;
  if (x < 0 || z < 0 || x >= NX ||
    z >= NZ || y >= NY) return true;
  const i = id(x, y, z);
  if (taken[i]) return false;
  return lost[g] ? !mould[i] : mould[i] ||
    x == gx[g] && z == gz[g] &&
    y > lid[x + NX * z];
}
function go(g, x, y, z) {
  x += gx[g]; y += gy[g]; z += gz[g];
  if (!free(g, x, y, z)) return false;
  gx[g] = x; gy[g] = y; gz[g] = z;
  return true;
}
// one rule: fall. If you can't, slide
function move(g) {
  const a = hx[g], b = hz[g];
  if (go(g, 0, -1, 0)) return true;
  if (go(g, a, -1, b)) return true;
  turn(g);
  if (go(g, hx[g], -1, hz[g]))
    return true;
  hx[g] = a; hz[g] = b;
  if (roll[g]-- < 0) return false;
  if (!go(g, a, 0, b)) turn(g);
  return true;
}
function turn(g) {
  const a = 2 * PI * random();
  hx[g] = round(cos(a) * 1.3);
  hz[g] = round(sin(a) * 1.3);
}
const [WHITE, RUST, FUR, GOLD] = [W, R, O, A]
  .map((c) => new THREE.Color(c));
function pour(x, z, r, out, u = 0) {
  const g = grains + spilt;
  if (g >= N) return;
  curl[g] = u;
  if (out) spilt++; else grains++;
  if (u) drawn++;
  drop(g, x, z, r, out);
  live.push(g);
}
// no seat left here: back to the top
function again(g) {
  if (curl[g]) for (let k = 0; k < 9; k++) {
    const u = random(), p = spot(u);
    if (!wide(p)) continue;
    tip(u, g); // roll along the glass
    gy[g] = lid[gx[g] + NX * gz[g]];
    speed[g] = 2;
    if (gy[g]) return;
  }
  curl[g] = 0; // the tail is full
  const o = DOOR.filter(wide);
  const k = grains < .94 * ROOM ? 0 :
    -1 - floor(random() * o.length * .9);
  if (o.length) drop(g, ...o.at(k), .05, 0);
}
// a thin stream draws the tail
const spot = (u) => {
  const p = way.getPoint(.1 + .9 * u);
  return [p.x, p.z];
};
function tip(u, g) {
  const [x, z] = spot(u);
  u = .1 + .9 * u;
  if (g === undefined)
    pour(x, z, .09, 0, u);
  else { curl[g] = u; drop(g, x, z, .1, 0); }
}
function dye(g) {
  const u = curl[g], n = grains - drawn;
  const c = lost[g] ? GOLD : !u ?
    (JAR.find((j) => n <= j[1]) ??
      JAR.at(-1))[0] :
    u > .86 ? WHITE :
      u * 6.5 % 1 > .62 ? RUST : FUR;
  const v = rnd(.66, 1.2);
  col.set([c.r * v, c.g * v, c.b * v],
    3 * g);
  nor[3 * g + 1] = 1;
}
function drop(g, x, z, r, out) {
  const a = rnd(0, 2 * PI), k = r *
    sqrt(random());
  gx[g] = round((x + k * cos(a) - BOX[0]) /
    S);
  gz[g] = round((z + k * sin(a) - BOX[2]) /
    S);
  gy[g] = round(rnd(4.9, 5.35) / S);
  speed[g] = grains < ROOM ? 8 : 26;
  roll[g] = out ? rnd(3, 60) : 39;
  lost[g] = out; wag[g] = -out;
  turn(g); dye(g);
}

// light: how much reaches this grain
const SUN = new THREE.Vector3(-.5, .72, .62)
  .normalize();
const near = (x, y, z) => {
  x = round(x); y = round(y); z = round(z);
  return x < 0 || y < 0 || z < 0 ||
    x >= NX || y >= NY || z >= NZ ? 1 :
    far[id(x, y, z)];
};
function rest(g) {
  const x = gx[g], y = gy[g], z = gz[g];
  const inside = x > 0 && y >= 0 && z > 0 &&
    x < NX - 1 && y < NY - 1 && z < NZ - 1;
  if (lost[g]) wag[g] = -1;
  if (!inside || lost[g]) return;
  taken[id(x, y, z)] = 1;
  const [d, u] = tail(BOX[0] + x * S,
    (y + .5) * S, BOX[2] + z * S);
  if (d < .02 && u > .12) {
    wag[g] = curl[g] = u; dye(g);
  }
  const skin = 1 - clamp(
    (-near(x, y, z) / S - 2) / 3);
  if (!skin) return;
  const n = new THREE.Vector3(
    near(x + 1, y, z) - near(x - 1, y, z),
    near(x, y + 1, z) -
      (y ? near(x, y - 1, z) : far[
        id(x, 0, z)] + S * .5),
    near(x, y, z + 1) - near(x, y, z - 1))
    .normalize();
  let sun = 1, dark = 0;
  for (let t = 3; t < 60; t *= 1.25)
    sun = min(sun, 7 * near(
      x + n.x * 2 + SUN.x * t,
      y + n.y * 2 + SUN.y * t,
      z + n.z * 2 + SUN.z * t) / (t * S));
  for (const k of [3, 6, 11]) dark +=
    clamp(1 - near(x + n.x * k,
      y + n.y * k, z + n.z * k) / (k*S)) / 3;
  lit[g] = 1 - skin * (1 - clamp(sun)) * .8;
  lit[g] *= 1 - .75 * skin * dark;
  nor.set([n.x * skin, n.y * skin +
    1 - skin, n.z * skin], 3 * g);
}
const JIT = Array.from({ length: 997 },
  () => rnd(-.45, .45));
function put(g) {
  pos[3 * g] = BOX[0] + S *
    (gx[g] + JIT[g % 997]);
  pos[3 * g + 1] = S *
    (gy[g] + .5 + JIT[g % 991] * .8);
  pos[3 * g + 2] = BOX[2] + S *
    (gz[g] + JIT[g % 983]);
}
const at = (g) => gx[g] >= 0 && gz[g] >= 0 &&
  gx[g] < NX && gz[g] < NZ && gy[g] < NY ?
  id(gx[g], gy[g], gz[g]) : -1;
const sat = (g) => at(g) >= 0 &&
  taken[at(g)];
const stuck = (g) => !lost[g] &&
  at(g) >= 0 && !mould[at(g)] &&
  (gy[g] < lid[gx[g] + NX * gz[g]] ||
    taken[id(gx[g], lid[gx[g] +
      NX * gz[g]], gz[g])]);
function flow(f) {
  live = live.filter((g) => {
    speed[g] = min(speed[g] + .62, 26);
    let still = false;
    for (let k = 0; k < speed[g]; k++) {
      const y = gy[g];
      while (sat(g)) gy[g]++; // seat's gone
      if (stuck(g)) { again(g); break; }
      if (!move(g)) { still = true; break; }
      if (lost[g] && !gy[g]) turn(g);
      if (gy[g] == y || k > 5 &&
        y < 136) speed[g] = min(speed[g], 10);
    }
    // glass is slippery, a table is not
    if (still && lost[g] && gy[g] > 0) {
      roll[g] = 9; still = false;
      gz[g] += 2;
    }
    if (still) rest(g);
    put(g);
    if (f > LAST + 6 && !lost[g] && !still)
      pos[3 * g + 1] = 99; // enough
    return !still;
  });
}
// the ears go last: sand never climbs
const DOOR = [[0, .1],
  [-.62, .06], [.62, .06]];
function fill(n, ears) {
  const open = DOOR.filter((d, i) =>
    wide(d) && (ears || !i));
  for (; open.length && n > 0; n--) {
    const [x, z] = open.at(
      -floor(random() * open.length));
    pour(x, z, x ? .05 : .13, 0);
  }
}
const wide = ([x, z]) => {
  const a = round((x - BOX[0]) / S);
  const b = round((z - BOX[2]) / S);
  return !taken[id(a, lid[a + NX * b], b)];
};
const TALL = 3.05; // tip of the ears
let high = 0;
function sand(f) {
  if (f < OPEN - 8) {
    for (let i = 0; i < 170; i++)
      pour(0, .1, .13, 1);
    return;
  }
  // how full should he be by now?
  const u = clamp((f - OPEN + 8) /
    (LAST - OPEN - 34));
  high = u * TALL;
  const n = u < 1 ? below(high) - grains +
    drawn : min(300, ROOM - grains);
  fill(n, high > 2.45);
  const t = clamp((f - OPEN - 2) / 50);
  while (drawn < .84 * LONG * t)
    tip(t * rnd(.93, 1));
}

const w = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true });
gl.setSize(w, H);
gl.toneMapping =
  THREE.ACESFilmicToneMapping;
gl.shadowMap.enabled = true;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0a10);
const camera = new THREE.PerspectiveCamera(
  24, w / H, .1, 60);

const pose = { head: { value:
  new THREE.Matrix4() }, open: { value: 0 },
  whip: { value: 0 }, lift: { value: 0 },
  flick: { value: 0 }, puff: { value: 0 },
  eye: { value: new THREE.Vector3() },
  sun: { value: SUN },
  size: { value: 1 } };
const LIVE = `
  uniform mat4 head;
  uniform float whip, lift, flick, puff;
  attribute float wag;
  vec3 alive(vec3 p) {
    float chest = exp(-pow((p.y - 1.) / .5,
      2.));
    p.xz *= 1. + puff * chest;
    float a = -whip * wag * wag;
    vec2 q = p.xz - vec2(-.3, -.85);
    q = mat2(cos(a), -sin(a), sin(a),
      cos(a)) * q;
    if (wag > 0.) {
      p.xz = q + vec2(-.3, -.85);
      p.y += lift * wag * wag * wag;
    }
    float e = max(0., p.y - 2.6);
    p.x += flick * e * step(.2, p.x);
    vec3 h = (head * vec4(p, 1.)).xyz;
    return mix(p, h, wag != 0. ? 0. :
      smoothstep(1.35, 1.85, p.y));
  }`;
const sandMat = new THREE.ShaderMaterial({
  uniforms: pose,
  vertexShader: LIVE + `
  attribute vec3 color;
  attribute float lit;
  uniform float open, size;
  uniform vec3 eye, sun;
  varying vec3 c, n;
  varying float l, spark;
  void main() {
    vec3 p = position;
    spark = 5. * step(.985, fract(sin(dot(p,
      vec3(127., 311., 74.))) * 4375.));
    c = color; l = lit; n = normal;
    float s = abs(p.x), hide = 0.;
    // two eyelids, made of grains
    vec2 q = (vec2(s, p.y) - eye.xy) / .19;
    float slant = .32 * open - .12;
    q = mat2(1., -slant, slant, 1.) * q;
    float arch = sqrt(max(0., 1. - q.x*q.x));
    float mid = -.38 * arch * (1. - open);
    float up = mid + open * arch;
    float low = mid - open * .92 * arch;
    if (p.z > .3 && wag == 0.) {
      if (abs(q.x) < 1. && q.y < up &&
        q.y > low && open > .03) hide = 1.;
      float line = .14;
      if (abs(q.x) < 1.12 && q.y < up + line
        && q.y > low - line)
        c = vec3(.035, .014, .01);
      // a pink nose and a small mouth
      vec2 k = vec2(s, p.y - 2.);
      if (p.z > .6 && k.y > -.045 && k.y <
        .035 && s < .075 + k.y * .7)
        c = vec3(.75, .16, .17);
      float smile = abs(length(k - vec2(
        .07, -.07)) - .07);
      if (p.z > .6 && k.y < -.05 &&
        smile < .013 && s < .15)
        c = vec3(.06, .02, .012);
    }
    vec2 r = vec2(s - .52 - (p.y - 2.66) *
      .3, (p.y - 2.66) * .42);
    if (p.y > 2.5 && p.z > .1 &&
      length(r) < .09)
      c = mix(c, vec3(.85, .3, .24), .75);
    p = alive(p);
    vec4 v = viewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * v;
    gl_PointSize = size / -v.z;
    if (hide > 0.)
      gl_Position = vec4(9., 9., 9., 1.);
  }`,
  fragmentShader: `
  uniform vec3 sun;
  varying vec3 c, n;
  varying float l, spark;
  void main() {
    vec2 q = 2. * gl_PointCoord - 1.;
    float d = dot(q, q);
    if (d > 1.) discard;
    vec3 b = vec3(q.x, -q.y, sqrt(1. - d));
    vec3 m = normalize(n + .55 * b);
    float key = max(0., dot(m, sun)) * l;
    float sky = .5 + .5 * m.y;
    float back = pow(max(0., dot(m,
      normalize(vec3(.75, .35, -.55)))), 1.6);
    vec3 r = c * (vec3(1.15, 1., .84) * key
      + vec3(.07, .09, .17) * sky *
        (.35 + .65 * l)
      + vec3(.2, .17, .15) * max(0., m.z) *
        l
      + vec3(.2, .34, .75) * back);
    r += c * spark * key;
    gl_FragColor = vec4(r, 1.);
  }` });
const heap = new THREE.BufferGeometry();
const set = (name, a, k) => {
  heap.setAttribute(name,
    new THREE.BufferAttribute(a, k));
};
set('position', pos, 3);
set('color', col, 3);
set('normal', nor, 3);
set('lit', lit, 1);
set('wag', wag, 1);
const body = new THREE.Points(heap, sandMat);
body.frustumCulled = false;
body.castShadow = true;
body.customDepthMaterial =
  new THREE.ShaderMaterial({
  uniforms: pose,
  vertexShader: LIVE + `
  void main() {
    gl_Position = projectionMatrix *
      viewMatrix * vec4(alive(position), 1.);
    gl_PointSize = 9.;
  }`,
  fragmentShader: `void main() {
    gl_FragColor = vec4(1.); }` });
scene.add(body);

// two marbles behind the eyelids
const glass = new THREE.ShaderMaterial({
  uniforms: { gaze: { value:
    new THREE.Vector2() } },
  vertexShader: `
  varying vec3 p, n;
  void main() {
    p = normalize(position);
    n = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix *
      modelViewMatrix * vec4(position, 1.);
  }`,
  fragmentShader: `
  uniform vec2 gaze;
  varying vec3 p, n;
  void main() {
    vec2 q = p.xy - gaze;
    float r = length(q);
    float a = atan(q.y, q.x);
    float ray = .5 + .5 * sin(a * 23. +
      3. * sin(a * 7.));
    vec3 c = mix(vec3(.75, .85, .12),
      vec3(.05, .42, .16),
      smoothstep(.25, .85, r));
    c *= .75 + .5 * ray * smoothstep(.2, .6,
      r);
    c *= 1. + .8 * smoothstep(.2, -.8, p.y);
    c *= 1. - .92 * smoothstep(.8, .95, r);
    float slit = length(q / vec2(.33, .5));
    c *= smoothstep(.92, 1.06, slit);
    c *= .55 + .45 * smoothstep(.75, .1,
      p.y);
    c += 3. * smoothstep(.17, .12,
      length(n.xy - vec2(-.3, .4)));
    c += .7 * smoothstep(.09, .05,
      length(n.xy - vec2(.3, -.32)));
    gl_FragColor = vec4(c, 1.);
  }` });
const EYE = [.3, 2.15];
const ex = round((EYE[0] - BOX[0]) / S);
const ey = round(EYE[1] / S);
let ez = NZ - 1;
while (far[id(ex, ey, ez)] > 0) ez--;
const deep = BOX[2] + ez * S - .235;
pose.eye.value.set(...EYE, deep);
const face = new THREE.Group();
face.matrixAutoUpdate = false;
for (const s of [-1, 1]) {
  const e = new THREE.Mesh(
    new THREE.SphereGeometry(.22, 48, 32),
    glass);
  e.position.set(s * EYE[0], EYE[1], deep);
  e.rotation.y = s * .16;
  face.add(e);
}
scene.add(face);

// a rented room at night
const lamp = new THREE.DirectionalLight(
  0xffd9a8, 2.6);
lamp.position.copy(SUN).multiplyScalar(9);
lamp.position.x -= .5;
lamp.target.position.set(-.5, 0, 0);
lamp.castShadow = true;
lamp.shadow.mapSize.set(1024, 1024);
Object.assign(lamp.shadow.camera, {
  left: -4, right: 4, top: 4, bottom: -4,
  near: 1, far: 20 });
lamp.shadow.radius = 5;
lamp.shadow.bias = -.002;
scene.add(lamp, lamp.target, new THREE
  .AmbientLight(0x40558c, .8));
function paint(a, b, draw) {
  const c = document.createElement('canvas');
  c.width = a; c.height = b;
  draw(c.getContext('2d'), a, b);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const wood = paint(1024, 1024, (g, a, b) => {
  for (let i = 0; i < 5; i++) {
    const y = i * b / 5;
    g.fillStyle = `hsl(${rnd(18, 25)} 42% ${
      rnd(21, 26)}%)`;
    g.fillRect(0, y, a, b / 5);
    for (let k = 0; k < 130; k++) {
      const v = y + rnd(3, b / 5 - 3);
      g.strokeStyle = `hsl(20 45% ${
        rnd(9, 34)}% / .22)`;
      g.lineWidth = rnd(.5, 2.4);
      g.beginPath(); g.moveTo(0, v);
      g.bezierCurveTo(a / 3, v + rnd(-9, 9),
        a / 1.5, v + rnd(-9, 9), a, v);
      g.stroke();
    }
    g.fillStyle = '#0a0503';
    g.fillRect(0, y, a, 3);
  }
});
wood.wrapS = wood.wrapT =
  THREE.RepeatWrapping;
wood.repeat.set(2, 1.6);
const table = new THREE.Mesh(
  new THREE.PlaneGeometry(14, 8),
  new THREE.MeshStandardMaterial({
    map: wood, roughness: .62 }));
table.rotation.x = -PI / 2;
table.position.set(-.5, 0, 0);
table.receiveShadow = true;
// moonlight through a window, on the wall
const wall = new THREE.Mesh(
  new THREE.PlaneGeometry(18, 12),
  new THREE.MeshBasicMaterial({
    map: paint(1024, 683, (g, a, b) => {
      const k = g.createRadialGradient(
        560, 360, 20, 560, 360, 480);
      k.addColorStop(0, '#1b2440');
      k.addColorStop(1, '#0b0a10');
      g.fillStyle = k;
      g.fillRect(0, 0, a, b);
      g.filter = 'blur(5px)';
      g.fillStyle = 'rgba(105,140,215,.30)';
      g.transform(1, -.12, .16, 1, 0, 60);
      for (const x of [500, 592])
        for (const y of [150, 262])
          g.fillRect(x, y, 84, 104);
    }) }));
wall.position.set(-.5, 3, -4);
scene.add(table, wall);

// the only rule of the house
const sign = new THREE.Group();
const [SW, SH, SD] = [1.02, .92, .3];
const face2 = paint(612, 552, (g, a, b) => {
  g.fillStyle = '#f3ead8';
  g.fillRect(0, 0, a, b);
  g.strokeStyle = '#c22a22';
  g.lineWidth = 26;
  g.strokeRect(30, 30, a - 60, b - 60);
  g.fillStyle = '#c22a22';
  g.textAlign = 'center';
  g.font = '900 212px Inter, Arial';
  g.fillText('NO', a / 2, 262);
  g.font = '900 172px Inter, Arial';
  g.fillText('PETS', a / 2, 446);
});
const plank = new THREE.MeshStandardMaterial(
  { color: 0x8a5a34, roughness: .7 });
const board = new THREE.Mesh(
  new THREE.BoxGeometry(SW, SH, SD),
  [plank, plank, plank, plank,
    new THREE.MeshStandardMaterial({
      map: face2, emissiveMap: face2,
      emissive: 0x4a4440 }), plank]);
// it turns around its lower left corner
board.position.set(SW / 2, SH / 2, 0);
board.castShadow = board.receiveShadow =
  true;
sign.add(board);
const SPOT = [-2.72, 0, .3];
sign.position.set(...SPOT);
sign.rotation.y = .1;
scene.add(sign);
let tilt = 0, spin = 0;
// nobody told him what the sign says
function topple(f) {
  if (f == HIT) spin = .085; // oops
  spin += .009 * sin(tilt - .72);
  tilt += spin;
  if (tilt > PI / 2) {
    tilt = PI / 2; spin *= -.28;
  }
  sign.rotation.z = tilt;
  sign.position.x = SPOT[0] + .72 *
    ease((f - HIT) / 14);
}

const fx = new EffectComposer(gl);
fx.addPass(new RenderPass(scene, camera));
fx.addPass(new UnrealBloomPass(
  new THREE.Vector2(w, H), .22, .5, .85));
fx.addPass(new OutputPass());

let lids = 0;
// a slow blink. Try it on your cat
function blink(f) {
  const shut = ease((f - BLINK) / 11) *
    ease((BLINK + 30 - f) / 13);
  lids = 1 - shut;
}
// bumps: up at a, down again at b
const hump = (f, a, b, k = 7) =>
  ease((f - a) / k) * ease((b - f) / k);
function wake(f) {
  // at the sign, at you, at what he did
  const peek = hump(f, HOME + 20,
    BLINK - 4, 8);
  const look = .75 * peek +
    hump(f, WAKE + 13, HIT - 17, 8);
  const warm = ease((f - HOME) / 14);
  const m = new THREE.Matrix4()
    .makeTranslation(0, 1.6, 0);
  m.multiply(new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(
      .05 * look, -.62 * look -
        .1 * warm, .13 * warm, 'YXZ')));
  m.multiply(new THREE.Matrix4()
    .makeTranslation(0, -1.6, 0));
  pose.head.value.copy(m);
  face.matrix.copy(m);
  blink(f);
  pose.open.value = ease((f - WAKE) / 5) *
    (lids - .3 * hump(f, HIT - 9, HOME, 5));
  face.visible = f >= WAKE;
  glass.uniforms.gaze.value.set(
    -.16 * look, -.1 * look - .06 * peek);
  const t = f - HIT;
  pose.whip.value = -.25 * hump(f, HIT - 16,
    HIT - 2, 6) + 1.02 * hump(f, HIT - 6,
    HIT + 26, 7);
  pose.lift.value = .5 * hump(f, HIT - 13,
    HIT + 20, 8);
  pose.flick.value = .5 * sin((f - WAKE) *
    1.1) * (hump(f, LAST + 7, LAST + 18, 3) +
      hump(f, HOME + 28, HOME + 42, 3));
  pose.puff.value = .02 * sin(f / 14) *
    ease((f - WAKE) / 20);
}

export function frame(f) {
  if (!f) for (let i = -14; i < 0; i++) {
    sand(i); flow(i); }
  if (f < LAST) sand(f);
  flow(f);
  wake(f);
  if (f >= HIT) topple(f);
  for (const k of ['position', 'color',
    'normal', 'lit', 'wag'])
    heap.attributes[k].needsUpdate = true;
  heap.setDrawRange(0, grains + spilt);
  const a = -.05 + .1 * f / FRAMES;
  // lean in while he wakes, then step back
  const lean = ease((f - 100) / 42) *
    ease((184 - f) / 28);
  const away = 12.4 - 2.6 * lean;
  const mid = -.62 - .06 * lean;
  camera.position.set(mid + away * sin(a),
    3.3, away * cos(a));
  camera.lookAt(mid, 2.2 + .14 * lean, 0);
  pose.size.value = 1.8 * S * H / 2 /
    Math.tan(12 * PI / 180);
  fx.render();
  const full = 100 * grains / ROOM;
  const poured = grains + spilt;
  return { poured, full, lids,
    tilt: tilt * 180 / PI };
}
