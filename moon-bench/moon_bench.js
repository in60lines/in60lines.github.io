// in60lines #09
// It's too far, you said. The moon heard.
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
  hypot, floor, random, PI } = Math;
const V = (x, y, z) =>
  new THREE.Vector3(x, y, z);
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (x) => { x = min(1,
  max(0, x)); return x * x * (3 - 2*x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));
const wide = (s) => 2 * random() * s - s;

// Earth to moon in km, at every full moon
// from May 31 to Dec 24, 2026 (JPL DE421)
const KM = [
  406135, 405254, 399617, 390397,
  379435, 368872, 360765, 356738];
const MONTHS = ['MAY', 'JUN', 'JUL',
  'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const NEAR = 356738;

export const FRAMES = 216; // 7.2 s
const HOP = 15, FALL = 57, OMW = 63;
const HILL = 84, GRASS = 97, SIT = 111;
const LOOK = 121, CROSS = 135, LEAN = 150;

// still waiting
function wait(f) {
  bench.right = null;
  km = KM[n];
  month = MONTHS[n];
  moon.r = BIG * NEAR / km;
  moon.at.copy(SKY);
  moon.roll = 0;
  fidget(f);
}

// omw
function fall(f) {
  const [a, b, u] = leg(f);
  moon.at.lerpVectors(a, b, u);
  moon.at.y += b.up * arc(u);
  const w = u ** .42;
  moon.r = lerp(a.r, b.r, w);
  moon.roll = lerp(
    a.roll, b.roll, u);
  moon.squash = splat(f);
}

// at least someone showed up
function sit(f) {
  bench.right = moon;
  moon.at.copy(SEAT);
  const near = .2 * scoot(f);
  moon.at.x -= near;
  moon.at.y += hop(f) - give(f);
  moon.r = .42;
  moon.roll = near + wiggle(f);
  moon.squash = splat(f);
}

const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true });
gl.setSize(W, H);
gl.shadowMap.enabled = true;
gl.toneMapping =
  THREE.ACESFilmicToneMapping;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const EYE = V(0, .32, 8);
const camera = new THREE.PerspectiveCamera(
  28.7, W / H, .1, 200);
camera.position.copy(EYE);
camera.lookAt(0, 1.6, 0);
camera.updateMatrixWorld();

// the ground: a knoll, a hill on the right
const HX = 3.1, HZ = -13.6;
function land(x, z) {
  const far = max(0, -z - 2.4);
  const hill = 3.35 * exp(
    -(((x - HX - .9) / 4.2) ** 2) -
    ((z - HZ) / 5) ** 2);
  return hill - .012 * x * x *
    exp(-far) - 2.4 * (1 - exp(-far / 4));
}

const bench = { left: 'you', right: null };
// who are you keeping the seat for?
const WHO = '';
const moon = { at: V(0, 0, 0), r: 1,
  squash: 0, roll: 0 };
let n = 0, km = KM[0], month = '';

// a spot on the screen, d metres away
function aim(x, y, d) {
  const p = V(x / 540 - 1, 1 - y / 581, 0);
  return p.unproject(camera).sub(EYE)
    .normalize().multiplyScalar(d)
    .add(EYE);
}
const SKY = aim(556, 768, 68);
const BIG = 8.2; // how big it looks in Dec
const SEAT = V(.45, .47 + .42, -.17);
const stop = (p, f, r, up, roll) =>
  Object.assign(p, { f, r, up, roll });
const WAY = [ // sky, hill, grass, bench
  stop(SKY.clone(), OMW - 3, BIG, 0, 0),
  stop(V(HX, land(HX, HZ) + 1.3, HZ),
    HILL, 1.42, 3.9, -2.4),
  stop(V(1.6, .56, -2.3),
    GRASS, .62, 1, -3.3),
  stop(SEAT, SIT, .42, .55, 0)];
const REST = 3; // it lands, it presses
function leg(f) {
  let i = 0;
  while (i < 2 && f >= WAY[i + 1].f) i++;
  const a = WAY[i], b = WAY[i + 1];
  const u = (f - a.f - REST) /
    (b.f - a.f - REST);
  return [a, b, max(0, u)];
}
const arc = (u) => 4 * u * (1 - u);

// which full moon are we at
const hops = (f) => max(0, min(7,
  floor((f - HOP) / 6) + 1));
function fidget(f) {
  const p = (f - HOP) / 6 % 1;
  moon.squash = 0;
  if (f >= HOP && f < HOP + 42) {
    const was = BIG * NEAR / KM[n - 1];
    moon.r = lerp(was, moon.r, ease(p * 2));
    moon.at.y += .32 * sin(PI * p);
  }
  const t = f - FALL; // working up to it
  if (t > 0) {
    moon.at.x += .02 * t * sin(t * 2.6);
    moon.squash = .014 * t;
  }
}
const ring = (t, a, b) => t < 0 ? 0 :
  exp(-t / a) * cos(t * b);
function splat(f) { // flat, tall, round
  const last = f < HILL ? 1e3 :
    f < GRASS ? HILL : f < SIT ? GRASS : SIT;
  const t = f - last;
  return f < HILL ? -.06 *
    part(f, OMW, OMW + 4) :
    (f < GRASS ? .11 : .16) *
      ring(t, 4, .6);
}
const hop = (f) => { const t = f - SIT;
  return t > 3 && t < 11 ? .085 *
    sin(PI * (t - 3) / 8) : 0; };
// the bench gives under it, then settles
function give(f) {
  const t = f - SIT;
  if (!bench.right) return 0;
  const dip = (a, w) =>
    exp(-(((t - a) / w) ** 2));
  return .035 * part(t, -1, 2) +
    .06 * dip(1.5, 1.6) + .03 * dip(12, 2)
    - .012 * ring(t - 14, 5, .8);
}
const scoot = (f) => .5 * (
  part(f, LEAN, 157) + part(f, 159, 167));
const wiggle = (f) => .07 * (
  sin(PI * part(f, LEAN, 157)) +
  sin(PI * part(f, 159, 167)));

// moonlight
const night = new THREE.Color(0x05070f);
scene.background = night;
scene.fog = new THREE.FogExp2(
  0x0a1024, .022);
scene.add(new THREE.HemisphereLight(
  0x3a4a86, 0x14131c, .95));
const beam = new THREE.DirectionalLight(
  0xffe2b8, 1);
beam.position.copy(SKY);
const glow = new THREE.PointLight(
  0xffdfae, 0, 0, 2);
glow.castShadow = true;
glow.shadow.mapSize.set(1024, 1024);
glow.shadow.camera.near = .03;
glow.shadow.normalBias = .012;
glow.shadow.radius = 3;
const bounce = new THREE.PointLight(
  0xffc98a, 0, 0, 2); // off the grass
scene.add(beam, glow, bounce);

const NOISE = `
float hash(vec3 p) {
  p = fract(p * .3183099 + .1); p *= 17.;
  return fract(p.x * p.y * p.z *
    (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  #define N(a,b,c) hash(i + vec3(a,b,c))
  return mix(mix(mix(N(0,0,0), N(1,0,0),
    f.x), mix(N(0,1,0), N(1,1,0), f.x),
    f.y), mix(mix(N(0,0,1), N(1,0,1), f.x),
    mix(N(0,1,1), N(1,1,1), f.x), f.y),
    f.z); }
float fbm(vec3 p) { float s = 0., a = .5;
  for (int i = 0; i < 6; i++) {
    s += a * noise(p); p = p * 2.03 + 7.1;
    a *= .5; } return s; }`;

// the face of the moon: real seas and rays
// (longitude, latitude, size in degrees)
const SEAS = [[-16, 33, 19], [18, 28, 11.5],
  [31, 8, 14], [59, 17, 7.5], [51, -5, 10],
  [34, -15, 6], [-57, 20, 21], [-46, 2, 15],
  [-16, -20, 12], [-39, -24, 7.5],
  [-23, -9, 9], [-25, 57, 6], [-8, 58, 6],
  [9, 57, 6], [26, 55, 5], [4, 13, 5.5],
  [-30, 8, 9], [-38, 42, 10]];
const RAYS = [[-11, -43, 34], [-20, 10, 13],
  [-38, 8, 8], [-47, 24, 7], [47, 16, 6],
  [61, -9, 8], [3, -70, 5]];
const list = (name, a) => `const vec3 ${
  name}[${a.length}] = vec3[](${a.map((p) =>
  `vec3(${p.map((x) => x.toFixed(2))})`)
  .join()});`;
const skin = new THREE.WebGLRenderTarget(
  2048, 1024, { depthBuffer: false,
    type: THREE.HalfFloatType,
    wrapS: THREE.RepeatWrapping,
    generateMipmaps: true, minFilter:
      THREE.LinearMipmapLinearFilter });
const paint = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  vertexShader: `out vec2 u; void main() {
    u = uv; gl_Position =
      vec4(position.xy, 0., 1.); }`,
  fragmentShader: `in vec2 u; out vec4 c;
  ${NOISE} ${list('SEA', SEAS)}
  ${list('RAY', RAYS)}
  vec3 dir(vec2 a) { a = radians(a);
    return vec3(cos(a.y) * sin(a.x),
      sin(a.y), cos(a.y) * cos(a.x)); }
  vec2 pits(vec3 p, float s, float cut) {
    vec3 i = floor(p * s), f = fract(p * s);
    vec2 o = vec2(0.);
    for (int x = -1; x < 2; x++)
    for (int y = -1; y < 2; y++)
    for (int z = -1; z < 2; z++) {
      vec3 g = vec3(x, y, z), q = i + g;
      if (hash(q + 3.7) < cut) continue;
      vec3 r = g + vec3(hash(q),
        hash(q + 9.1), hash(q + 5.3)) - f;
      float d = length(r) /
        (.18 + .34 * hash(q + 1.9));
      o.x += d < 1. ? .9 * d * d - .55 :
        .35 * exp(-(d - 1.) * 5.);
      o.y += exp(-d * d * 3.); }
    return o; }
  void main() {
    vec3 p = dir((u - .5) * vec2(360., 180.));
    float n = fbm(p * 3.2), m = 0.;
    float fine = fbm(p * 14.);
    for (int i = 0; i < SEA.length(); i++) {
      float a = degrees(acos(clamp(dot(p,
        dir(SEA[i].xy)), -1., 1.)));
      m = max(m, smoothstep(1.22, .72,
        a / SEA[i].z + 1.1 * (n - .5) +
        .5 * (fine - .5))); }
    float back = smoothstep(.1, -.3, p.z);
    m *= 1. - back;
    vec2 a = pits(p, 5., .45);
    vec2 b = pits(p, 11., .4);
    vec2 d = pits(p, 26., .35);
    float rough = mix(1., .25, m);
    float h = rough * (a.x + .5 * b.x +
      .25 * d.x) + .5 * fine;
    float y = mix(.80, .40, m) +
      .3 * (fine - .5) + .22 * (n - .5) +
      rough * .07 * (b.y + d.y - a.y);
    for (int i = 0; i < RAY.length(); i++) {
      vec3 q = dir(RAY[i].xy);
      float t = degrees(acos(clamp(dot(p,
        q), -1., 1.)));
      vec3 e = normalize(cross(vec3(0., 1.,
        0.), q)), g = cross(q, e);
      vec2 w = normalize(vec2(dot(p, e),
        dot(p, g)) + 1e-5);
      float s = noise(vec3(w * 5., RAY[i].x))
        * noise(vec3(w * 13., 2.));
      float k = t / RAY[i].z;
      y += smoothstep(.16, .5, s) * .5 *
        exp(-k * 1.6) * (.6 + .8 * fine);
      y += .35 * exp(-k * k * 40.);
      h += .6 * exp(-pow((k - .09) / .03,
        2.)); }
    c = vec4(clamp(y, .05, 1.2), h, m, 1.);
  }` });
const page = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2), paint);
page.frustumCulled = false;
gl.setRenderTarget(skin);
gl.render(new THREE.Scene().add(page),
  camera);
gl.setRenderTarget(null);

const face = { skin: { value: skin.texture },
  near: { value: 0 }, lit: { value: 1 } };
const ball = new THREE.Mesh(
  new THREE.SphereGeometry(1, 96, 64),
  new THREE.ShaderMaterial({
  uniforms: face,
  vertexShader: `varying vec3 p, n, v;
  void main() { p = position;
    n = normalMatrix * normal;
    vec4 q = modelViewMatrix *
      vec4(position, 1.); v = -q.xyz;
    gl_Position = projectionMatrix * q; }`,
  fragmentShader: `varying vec3 p, n, v;
  uniform sampler2D skin;
  uniform float near, lit;
  vec4 at(vec3 d) { d = normalize(d);
    return texture2D(skin, vec2(
      atan(d.x, d.z) / 6.283185 + .5,
      asin(d.y) / 3.141593 + .5)); }
  void main() {
    vec3 d = normalize(p);
    vec4 a = at(d);
    float slope = a.y - at(d +
      vec3(-.007, .007, 0.)).y;
    float rim = max(0., dot(normalize(n),
      normalize(v)));
    float y = pow(a.x, 1.35) *
      (1. + slope * mix(.35, .75, near));
    y *= mix(.72, 1., pow(rim, .55));
    vec3 c = mix(vec3(1., .90, .74),
      vec3(1., .82, .54), near);
    c = mix(c * vec3(.86, .92, 1.06), c,
      smoothstep(.2, .75, a.x));
    gl_FragColor = vec4(c * y * lit, 1.);
  }` }));
const body = new THREE.Group().add(ball);
scene.add(body);

// the sky it leaves behind
const air = { from: { value: V(0, 0, 0) },
  glow: { value: 1 }, f: { value: 0 } };
const dome = new THREE.Mesh(
  new THREE.SphereGeometry(150, 32, 24),
  new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: air,
  vertexShader: `varying vec3 d;
  void main() { d = position;
    gl_Position = projectionMatrix *
      modelViewMatrix * vec4(d, 1.); }`,
  fragmentShader: `varying vec3 d;
  uniform vec3 from; uniform float glow, f;
  ${NOISE}
  void main() {
    vec3 e = normalize(d);
    float a = acos(clamp(dot(e,
      normalize(from)), -1., 1.));
    vec3 c = mix(vec3(.010, .020, .058),
      vec3(.003, .0035, .009),
      smoothstep(.0, .42, e.y));
    c += glow * (vec3(.030, .055, .13) *
      exp(-a * 5.) + vec3(.13, .10, .07) *
      exp(-a * 15.));
    float w = fbm(vec3(e.x * 5. + f * .0012,
      e.y * 26., 2.));
    w = smoothstep(.46, .78, w) *
      smoothstep(.5, .1, e.y);
    c += w * (vec3(.004, .006, .014) +
      glow * vec3(.12, .10, .11) *
      exp(-a * 7.));
    gl_FragColor = vec4(c, 1.); }` }));
dome.position.copy(EYE);
scene.add(dome);

// far ridges, one behind the other
for (const [z, y, tone, q] of [
  [-60, 1.35, 0x0d1631, 2],
  [-44, .72, 0x080e20, 7]]) {
  const g = new THREE.PlaneGeometry(
    90, 9, 900, 1), p = g.attributes.position;
  for (let i = 0; i <= 900; i++) {
    const x = p.getX(i);
    p.setY(i, y + .55 * sin(x * .21 + q) +
      .22 * sin(x * .53 + q * 3) + .09 *
      sin(x * 1.7) + .16 * random() ** 3 *
      (q === 7 ? 1.6 : .5)); }
  const m = new THREE.Mesh(g, new
    THREE.MeshBasicMaterial({ color: tone,
    fog: false }));
  m.position.z = z; scene.add(m);
}

const STARS = 1100;
const spark = new THREE.BufferGeometry();
spark.setAttribute('position',
  new THREE.BufferAttribute(new Float32Array(
  Array.from({ length: STARS }, () => {
    const a = wide(.32), b = random() * .45;
    return [140 * sin(a), 140 * sin(b) - 3,
      -140 * cos(a) * cos(b)];
  }).flat()), 3));
spark.setAttribute('s',
  new THREE.BufferAttribute(new Float32Array(
  Array.from({ length: STARS }, () =>
    .35 + 2.4 * random() ** 8)), 1));
const stars = new THREE.Points(spark,
  new THREE.ShaderMaterial({
  uniforms: air, transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `attribute float s;
  uniform vec3 from; uniform float glow, f;
  varying float b;
  void main() {
    float a = acos(clamp(dot(normalize(
      position), normalize(from)), -1., 1.));
    b = 1. - glow * exp(-a * 1.6);
    b *= .7 + .3 * sin(f * .13 * s +
      position.x * 9.);
    b *= min(1., s) * (1. - .45 * glow);
    gl_Position = projectionMatrix *
      modelViewMatrix * vec4(position, 1.);
    gl_PointSize = max(2.6, s * 3.4) *
      ${(H / 1162).toFixed(3)}; }`,
  fragmentShader: `varying float b;
  void main() {
    float d = length(gl_PointCoord - .5) * 2.;
    gl_FragColor = vec4(vec3(.8, .88, 1.) *
      b * exp(-d * d * 3.), 1.); }` }));
scene.add(stars);

// where it hits, the grass bows
const HITS = [[HILL, HX, HZ, 1.5, .34],
  [GRASS, 1.6, -2.3, .62, .10]];
const dent = { hit: { value: HITS.map((h) =>
  new THREE.Vector4(h[1], h[2], h[3], 0)) },
  age: { value: [-1, -1] } };
const bows = (tip) => (s) => {
  Object.assign(s.uniforms, dent);
  s.vertexShader = `uniform vec4 hit[2];
  uniform float age[2];
  attribute vec3 root;\n` +
  s.vertexShader.replace(
    '#include <begin_vertex>', `
  vec3 transformed = position;
  for (int i = 0; i < 2; i++) {
    vec2 d = ${tip ? 'root.xy' :
      'position.xz'} - hit[i].xy;
    float l = length(d) / hit[i].z;
    transformed.y -= hit[i].w * exp(-l * l);
    ${tip ? `if (age[i] >= 0.) {
    float w = exp(-pow((l - .5 - age[i] *
      .42) / .8, 2.)) * exp(-age[i] / 9.) +
      .9 * exp(-l * l * .7) *
      exp(-age[i] / 30.);
    transformed.xz += normalize(d) * w *
      root.z * 1.1;
    transformed.y -= w * root.z * .75; }`
    : ''}
  }`);
  if (tip) s.fragmentShader =
    s.fragmentShader.replace( // lit through
    '#include <normal_fragment_begin>',
    `vec3 normal = normalize(vNormal);
    vec3 nonPerturbedNormal = normal;`);
};
const G = 220, floorGeo =
  new THREE.PlaneGeometry(1, 1, G, G);
const P = floorGeo.attributes.position;
const tint = [];
for (let i = 0; i < P.count; i++) {
  const u = P.getX(i) * 2, v = .5 - P.getY(i);
  const z = 8 - 78 * v ** 1.9;
  const x = u * (6 + 40 * v);
  P.setXYZ(i, x, land(x, z), z);
  const k = .8 + .4 * random();
  tint.push(.030 * k, .046 * k, .034 * k);
}
floorGeo.setAttribute('color',
  new THREE.Float32BufferAttribute(tint, 3));
floorGeo.computeVertexNormals();
const soil = new THREE.MeshLambertMaterial(
  { vertexColors: true });
soil.onBeforeCompile = bows(false);
const ground =
  new THREE.Mesh(floorGeo, soil);
ground.receiveShadow = true;
scene.add(ground);

// 90000 blades of grass
const BLADES = 90000;
const pos = [], nor = [], col = [], rt = [];
for (let i = 0; i < BLADES; i++) {
  const up = i > BLADES * .72; // the hill
  const z = up ? HZ + wide(5) :
    5.6 - 9.2 * random();
  const x = up ? HX + wide(7) :
    wide(1.1 + .30 * (8 - z));
  const path = !up && hypot(x / 1.25,
    (z - .1) / .8) < 1 ? .45 : 1;
  const h = (up ? .16 + .2 * random() :
    .07 + .11 * random() ** 2) * path;
  const w = up ? .02 : .0065;
  const a = random() * PI, y = land(x, z);
  const bx = wide(.5) * h, bz = wide(.4) * h;
  const c = cos(a) * w, s = sin(a) * w;
  const k = .7 + .6 * random();
  const v = [[-c, 0, -s, 0], [c, 0, s, 0],
    [bx * .4 + c * .7, h * .6, bz * .4, .6],
    [-c, 0, -s, 0],
    [bx * .4 + c * .7, h * .6, bz * .4, .6],
    [bx * .4 - c * .7, h * .6, bz * .4, .6],
    [bx * .4 - c * .7, h * .6, bz * .4, .6],
    [bx * .4 + c * .7, h * .6, bz * .4, .6],
    [bx, h, bz, 1]];
  for (const [px, py, pz, t] of v) {
    pos.push(x + px, y + py, z + pz);
    nor.push(bx / h, .75, bz / h - .35);
    const g = k * (.25 + .75 * t);
    col.push(.085 * g, .15 * g, .075 * g);
    rt.push(x, z, t * h);
  }
}
const lawnGeo = new THREE.BufferGeometry();
const put = (name, a) =>
  lawnGeo.setAttribute(name,
    new THREE.Float32BufferAttribute(a, 3));
put('position', pos); put('normal', nor);
put('color', col); put('root', rt);
const blade = new THREE.MeshLambertMaterial(
  { vertexColors: true,
    side: THREE.DoubleSide });
blade.onBeforeCompile = bows(true);
const lawn = new THREE.Mesh(lawnGeo, blade);
lawn.receiveShadow = true;
lawn.frustumCulled = false;
scene.add(lawn);

// a bench for two
const grain = document.createElement(
  'canvas');
grain.width = 512; grain.height = 64;
const g2 = grain.getContext('2d');
g2.fillStyle = '#9a6a42';
g2.fillRect(0, 0, 512, 64);
for (let i = 0; i < 260; i++) {
  g2.fillStyle = `rgba(${random() < .5 ?
    '50,28,14' : '214,160,110'},${
    .05 + .13 * random()})`;
  g2.fillRect(random() * 512 - 90,
    random() * 64, 60 + 240 * random(),
    .6 + 1.6 * random());
}
const oak = new THREE.CanvasTexture(grain);
oak.colorSpace = THREE.SRGBColorSpace;
const wood = new THREE.MeshStandardMaterial(
  { map: oak, roughness: .62 });
const iron = new THREE.MeshStandardMaterial(
  { color: 0x23262f, roughness: .5,
    metalness: .4 });
const slats = [];
const slat = (y, z, h, d, tilt) => {
  const g = new THREE.BoxGeometry(
    1.84, h, d, 46, 1, 1);
  g.rotateX(tilt); g.translate(0, y, z);
  const m = new THREE.Mesh(g, wood);
  m.castShadow = true;
  m.receiveShadow = y > .5;
  scene.add(m);
  slats.push([g.attributes.position,
    g.attributes.position.array.slice()]);
};
for (let i = 0; i < 4; i++)
  slat(.445, -.23 + i * .125, .032, .1, 0);
for (let i = 0; i < 3; i++)
  slat(.585 + i * .125, .265 + i * .022,
    .088, .028, .17);
const bar = (pts, r) => {
  const m = new THREE.Mesh(
    new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map(
    (p) => V(...p)), false, 'catmullrom',
    .3), 40, r, 10), iron);
  m.castShadow = true; scene.add(m);
};
for (const x of [-.8, .8]) {
  bar([[x, -.05, .33], [x, .2, .25],
    [x, .43, .245], [x, .9, .335]], .021);
  bar([[x, -.05, -.31], [x, .2, -.25],
    [x, .42, -.25], [x, .62, -.27],
    [x, .68, -.18], [x, .68, .27]], .019);
  bar([[x, .415, -.26], [x, .4, 0],
    [x, .415, .25]], .019);
}
function flex(f) {
  for (const [p, was] of slats) {
    for (let i = 0; i < p.count; i++) {
      const x = was[3 * i];
      const y = was[3 * i + 1];
      const d = (x - moon.at.x) / .62;
      p.setY(i, y - give(f) * exp(-d * d) *
        max(0, 1 - (x / .95) ** 2) *
        (y < .5 ? 1 : .35));
    }
    p.needsUpdate = true;
  }
}

// you: soft shapes melted into one skin
const melt = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k / 4; };
// [from, to, r, r2, colour, melt]
function shape(parts, x, y, z) {
  let d = 9, best = 9, c = 0;
  for (const [a, b, r, q, tone, k] of parts) {
    const ux = b[0] - a[0], uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const t = max(0, min(1, ((x - a[0]) * ux
      + (y - a[1]) * uy + (z - a[2]) * uz) /
      (ux * ux + uy * uy + uz * uz + 1e-9)));
    const e = hypot(x - a[0] - t * ux,
      y - a[1] - t * uy, z - a[2] - t * uz)
      - lerp(r, q, t);
    if (e < best) { best = e; c = tone; }
    d = melt(d, e, k);
  }
  return [d, c];
}
const COAT = 0x3f6f78, JEANS = 0x27304a,
  SCARF = 0xd9a441, HAT = 0xc4452f,
  SKIN = 0xe0a680, HAIR = 0x3b2418,
  BOOT = 0x3a2a22;
function flesh(parts, lo, n, step, knit) {
  const [nx, ny, nz] = n, at = (i, j, k) =>
    (k * ny + j) * nx + i;
  const D = new Float32Array(nx * ny * nz);
  const spot = (i, j, k) => [lo[0] + i*step,
    lo[1] + j * step, lo[2] + k * step];
  for (let k = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++)
        D[at(i, j, k)] = shape(parts,
          ...spot(i, j, k))[0];
  const id = new Int32Array(D.length)
    .fill(-1);
  const p = [], q = [], c = [], tri = [];
  const tone = new THREE.Color();
  for (let k = 0; k < nz - 1; k++)
  for (let j = 0; j < ny - 1; j++)
  for (let i = 0; i < nx - 1; i++) {
    let m = 0, sx = 0, sy = 0, sz = 0;
    const v = (e) => D[at(i + (e & 1),
      j + (e >> 1 & 1), k + (e >> 2))];
    for (let e = 0; e < 8; e++)
      for (const b of [1, 2, 4]) {
        if (e & b) continue;
        const s = v(e), t = v(e | b);
        if (s < 0 === t < 0) continue;
        const u = s / (s - t); m++;
        sx += (e & 1) + (b === 1 ? u : 0);
        sy += (e >> 1 & 1) +
          (b === 2 ? u : 0);
        sz += (e >> 2) + (b === 4 ? u : 0);
      }
    if (!m) continue;
    const [x, y, z] = spot(i + sx / m,
      j + sy / m, k + sz / m);
    const s = (a, b, g) => shape(parts,
      x + a, y + b, z + g)[0], h = 2e-3;
    const w = V(s(h, 0, 0) - s(-h, 0, 0),
      s(0, h, 0) - s(0, -h, 0),
      s(0, 0, h) - s(0, 0, -h)).normalize();
    const hue = shape(parts, x, y, z)[1];
    tone.set(hue);
    if (hue === HAT || hue === SCARF)
      tone.multiplyScalar(.8 + .3 * abs(
        sin(knit * (hue === HAT ?
        Math.atan2(x, z) * .1 : y + x))));
    id[at(i, j, k)] = p.length / 3;
    p.push(x, y, z); q.push(w.x, w.y, w.z);
    c.push(tone.r, tone.g, tone.b);
  }
  const quad = (a, b, g, d, turn) => {
    if (turn) tri.push(a, g, b, b, g, d);
    else tri.push(a, b, g, b, d, g); };
  for (let k = 1; k < nz - 1; k++)
  for (let j = 1; j < ny - 1; j++)
  for (let i = 1; i < nx - 1; i++) {
    const s = D[at(i, j, k)] < 0;
    if (s !== D[at(i + 1, j, k)] < 0) quad(
      id[at(i, j - 1, k - 1)],
      id[at(i, j, k - 1)],
      id[at(i, j - 1, k)],
      id[at(i, j, k)], !s);
    if (s !== D[at(i, j + 1, k)] < 0) quad(
      id[at(i - 1, j, k - 1)],
      id[at(i, j, k - 1)],
      id[at(i - 1, j, k)],
      id[at(i, j, k)], s);
    if (s !== D[at(i, j, k + 1)] < 0) quad(
      id[at(i - 1, j - 1, k)],
      id[at(i, j - 1, k)],
      id[at(i - 1, j, k)],
      id[at(i, j, k)], !s);
  }
  const g = new THREE.BufferGeometry();
  const set = (name, a) => g.setAttribute(
    name, new THREE.Float32BufferAttribute(
    a, 3));
  set('position', p); set('normal', q);
  set('color', c); g.setIndex(tri);
  const mesh = new THREE.Mesh(g,
    new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .85 }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
const two = (a, b, ...rest) => [1, -1].map(
  (s) => [[s * a[0], a[1], a[2]],
    [s * b[0], b[1], b[2]], ...rest]);
const torso = flesh([
  [[0, .1, .02], [0, .40, .04], .155, .135,
    COAT, .06],
  ...two([.07, .455, .04], [.135, .435, .03],
    .075, .07, COAT, .07),
  ...two([.17, .42, .03], [.225, .2, -.02],
    .062, .055, COAT, .05),
  ...two([.225, .2, -.02], [.09, .13, -.23],
    .054, .045, COAT, .04),
  ...two([.08, .125, -.24], [.05, .12, -.27],
    .036, .034, SKIN, .02),
  [[-.05, .53, .045], [.05, .53, .045],
    .068, .068, SCARF, .03],
  [[-.045, .535, -.03], [.045, .535, -.03],
    .062, .062, SCARF, .03],
  [[-.06, .50, .10], [-.075, .27, .185],
    .032, .04, SCARF, .012],
], [-.36, -.1, -.34], [73, 74, 62],
  .01, 220);
const legs = flesh([
  ...two([.085, .06, 0], [.1, .07, -.40],
    .085, .068, JEANS, .03),
  ...two([.1, .06, -.41], [.105, -.34, -.38],
    .062, .046, JEANS, .03),
  ...two([.105, -.40, -.38], [.11, -.415,
    -.48], .05, .042, BOOT, .03),
], [-.22, -.49, -.56], [45, 64, 70],
  .01, 220);
const mind = flesh([
  [[0, .165, .012], [0, .185, .01], .1, .102,
    HAIR, .02],
  [[0, .13, -.028], [0, .175, -.022],
    .082, .092, SKIN, .015],
  [[0, .085, -.05], [0, .09, -.06],
    .052, .048, SKIN, .05],
  [[0, .165, -.108], [0, .135, -.132],
    .011, .016, SKIN, .022], // nose
  ...two([.050, .138, -.096], [.050, .147,
    -.096], .0095, .0095, 0x1a1012, .001),
  [[0, .098, -.108], [0, .092, -.11],
    .012, .012, SKIN, .02],
  ...two([.098, .145, .0], [.1, .125, .004],
    .017, .012, SKIN, .012),
  [[0, .02, .01], [0, .1, .0], .05, .05,
    SKIN, .03],
  [[0, .205, -.004], [0, .245, .008],
    .117, .092, HAT, .02],
  ...Array.from({ length: 30 }, (_, i) => {
    const a = (t) => [.092 * sin(t), .195 +
      .012 * cos(t), .004 + .1 * cos(t)];
    const t = i / 30 * 2 * PI;
    return [a(t), a(t + .25), .027, .027,
      HAT, .02]; }), // the fold
  [[0, .352, .02], [0, .356, .02],
    .038, .038, SCARF, .008],
], [-.17, -.05, -.18], [69, 90, 70],
  .005, 220);
const you = new THREE.Group();
const head = new THREE.Group().add(mind);
head.position.set(0, .54, .015);
you.add(torso, head);
scene.add(you, legs);
function feel(f) {
  const t = f - SIT;
  const lean = part(f, 154, 171);
  const pop = t > 1 && t < 11 ?
    .055 * sin(PI * (t - 1) / 10) : 0;
  you.position.set(-.42, .475 + pop, 0);
  legs.position.copy(you.position);
  you.rotation.z = .045 * ring(t - 1, 5, .5)
    * (t > 1 ? 1 : 0) - .27 * lean;
  torso.scale.setScalar(1 + .006 *
    sin(f * .11));
  const see = part(f, LOOK, LOOK + 11);
  head.rotation.order = 'ZYX';
  head.rotation.y = -1.36 * see +
    .95 * lean;
  head.rotation.x = .10 * (1 - see) -
    .05 * ring(t, 4, .6);
  head.rotation.z = -.50 * lean;
}

// moondust, shed all the way down
const DUST = 5200, born = [], at0 = [];
const vel = [], big = [];
for (let i = 0; i < DUST; i++) {
  let b, p, v, s;
  if (i < 3000) {
    b = OMW + (SIT - OMW) * random();
    fall(b);
    const n = V(wide(1), wide(1), wide(1))
      .normalize();
    p = moon.at.clone().addScaledVector(n,
      moon.r * (.6 + .5 * random()));
    v = n.multiplyScalar(moon.r * .012);
    s = moon.r * (.012 + .03 * random() ** 3);
  } else if (i < 4700) { // where it lands
    const k = floor(random() * 3);
    b = [HILL, GRASS, SIT][k];
    const q = WAY[k + 1], a = random() * 7;
    const z = q.r * (.02 + .10 * random());
    p = V(q.x + cos(a) * q.r * .6, q.y -
      q.r * (.95 - .5 * random()),
      q.z + sin(a) * q.r * .6);
    v = V(cos(a) * z, z * random() * 1.5,
      sin(a) * z);
    s = q.r * (.012 + .03 * random() ** 3);
  } else { // and some of it stays
    b = SIT + random() * 60;
    p = V(.3 + wide(1.5), .1 + random() * 1.5,
      -.1 + wide(.9));
    v = V(wide(.0015), .001, wide(.001));
    s = .003 + .006 * random() ** 2;
  }
  born.push(b); at0.push(p.x, p.y, p.z);
  vel.push(v.x, v.y, v.z); big.push(s);
}
const dustGeo = new THREE.BufferGeometry();
for (const [name, a, n] of [
  ['position', at0, 3], ['vel', vel, 3],
  ['born', born, 1], ['big', big, 1]])
  dustGeo.setAttribute(name,
    new THREE.Float32BufferAttribute(a, n));
const dust = new THREE.Points(dustGeo,
  new THREE.ShaderMaterial({
  uniforms: air, transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec3 vel;
  attribute float born, big;
  uniform float f; varying float b;
  void main() {
    float t = f - born, k = big * 60.;
    float calm = born > ${SIT}.5 ? 1. : 0.;
    vec3 p = position + vel * 9. *
      (1. - exp(-max(t, 0.) / 9.));
    p.y -= (1. - calm) * .00035 * k *
      t * t * .5;
    p.x += calm * .02 * sin(t * .05 + big *
      9e3);
    b = t < 0. ? 0. : calm > 0. ?
      smoothstep(0., 20., t) * (.5 + .5 *
      sin(t * .12 + big * 5e3)) :
      exp(-t / 16.);
    vec4 q = viewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * q;
    gl_PointSize = b > .01 ? max(1.5, big *
      ${(H * 1.954).toFixed(1)} / -q.z) : 0.;
  }`,
  fragmentShader: `varying float b;
  void main() {
    float d = length(gl_PointCoord - .5) * 2.;
    float a = exp(-d * d * 4.) * b;
    if (a < .01) discard;
    gl_FragColor = vec4(vec3(1.3, .98, .6)
      * a, 1.); }` }));
dust.frustumCulled = false;
scene.add(dust);

const fx = new EffectComposer(gl,
  new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType, samples: 4 }));
fx.addPass(new RenderPass(scene, camera));
const halo = new UnrealBloomPass(
  new THREE.Vector2(W, H), .2, .6, .5);
fx.addPass(halo);
fx.addPass(new OutputPass());

// the name on the empty seat, if any:
// dark against the moon, pale once it left
const tags = WHO ? [saveSeat(WHO, false),
  saveSeat(WHO, true)] : [];
function saveSeat(name, pale) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 384;
  const pen = c.getContext('2d');
  const font = (px) =>
    '700 ' + px + 'px Inter, sans-serif';
  pen.font = font(300);
  const wide = pen.measureText(name).width;
  const px = min(300, 300 * 960 / wide);
  pen.font = font(px);
  pen.textAlign = 'center';
  pen.lineJoin = 'round';
  pen.lineWidth = px * .1;
  pen.strokeStyle = '#04050a';
  if (pale) pen.strokeText(name, 512, 300);
  pen.fillStyle = pale ?
    '#c3c8dc' : '#04050a';
  pen.fillText(name, 512, 300);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(1, .375),
    new THREE.MeshBasicMaterial({ map,
      transparent: true, depthWrite: false,
      toneMapped: false }));
  paper.position.set(.44, .98, .33);
  scene.add(paper);
  return paper;
}
function keep(f) {
  const left = part(f, OMW + 3, OMW + 11);
  const taken = part(f, SIT - 5, SIT);
  tags.forEach((t, i) => {
    const o = i ? left - taken : 1 - left;
    t.material.opacity = o;
    t.visible = o > 0;
  });
}

// what they say
const sheet = document.createElement(
  'canvas');
sheet.width = W; sheet.height = H;
const ink = sheet.getContext('2d');
const words = new THREE.CanvasTexture(sheet);
words.colorSpace = THREE.SRGBColorSpace;
const glass = new THREE.Scene().add(
  new THREE.Mesh(new THREE.PlaneGeometry(
  2, 2), new THREE.MeshBasicMaterial({
  map: words, transparent: true,
  toneMapped: false, depthTest: false })));
const flat = new THREE.OrthographicCamera(
  -1, 1, 1, -1, -1, 1);
let last = '';
function talk(f) {
  const cut = part(f, CROSS, CROSS + 9);
  const reply = f < OMW ?
    km.toLocaleString('en-US') + ' km' :
    f < SIT ? 'omw' : 'here.';
  const when = f < OMW ? month +
    ' full moon, 2026' : '';
  if (last === reply + when + cut) return;
  last = reply + when + cut;
  ink.setTransform(W / 1080, 0, 0,
    W / 1080, 0, 0);
  ink.clearRect(0, 0, 1080, 1200);
  ink.shadowColor = 'rgba(4,5,12,.9)';
  ink.shadowBlur = 14 * W / 1080;
  const dim = ink.createRadialGradient(
    0, 0, 0, 0, 0, 1);
  dim.addColorStop(0, 'rgba(4,6,16,.5)');
  dim.addColorStop(1, 'rgba(4,6,16,0)');
  ink.save();
  ink.translate(340, 350);
  ink.scale(470, 170);
  ink.fillStyle = dim;
  ink.fillRect(-1, -1, 2, 2);
  ink.restore();
  const say = (who, what, y, tone) => {
    ink.font = '600 64px Inter, sans-serif';
    ink.fillStyle = '#8f96b3';
    ink.fillText(who, 76, y);
    const x = 76 + ink.measureText(
      who + ' ').width;
    ink.fillStyle = tone;
    ink.fillText(what, x, y);
    return [x, ink.measureText(what).width];
  };
  const [x, w] = say('you:',
    '"it\'s too far"', 324, cut > .5 ?
    '#8f96b3' : '#f3f1ea');
  say('the moon:', reply, 408, '#ffd98a');
  ink.font = '600 36px Inter, sans-serif';
  ink.fillStyle = '#c3c8dc';
  ink.fillText(when, 78, 460);
  if (cut > 0) {
    ink.fillStyle = '#ffd98a';
    ink.fillRect(x - 3, 299, (w + 9) * cut,
      7);
  }
  words.needsUpdate = true;
}

function shake(f) {
  let x = 0, y = 0;
  for (const [t, k] of [[HILL, .012],
    [GRASS, .03], [SIT, .022]]) {
    y += k * ring(f - t, 3, 1.5);
    x += .5 * k * ring(f - t - .5, 3, 1.2);
  }
  return [x, y];
}
function film(f) {
  const u = part(f, 95, 131);
  const v = part(f, 131, FRAMES + 60);
  const [x, y] = shake(f);
  const z = lerp(8, 4.95, u) - .28 * v;
  camera.position.set(x, .32 + .27 * u + y,
    z);
  camera.lookAt(x * .5 - .03 * u,
    lerp(1.6, 1.17, u) + y - .03 * v, 0);
}
function light(f) {
  const down = part(f, OMW + 2, HILL);
  const by = part(f, OMW + 6, SIT);
  air.f.value = f;
  air.from.value.copy(moon.at).sub(EYE);
  air.glow.value = 1 - .9 * down;
  beam.intensity = 1.5 * (1 - down);
  const warm = 1 + .22 * part(f, 165, 178);
  glow.position.copy(moon.at);
  const reach = 1 + 2.2 * (1 -
    part(f, GRASS, SIT + 4));
  glow.intensity = by * 20 * warm *
    reach * moon.r ** 2;
  bounce.position.copy(moon.at)
    .add(V(-.1, .25, 1.3));
  bounce.intensity = .85 * warm *
    part(f, GRASS, SIT + 6);
  face.near.value = by;
  face.lit.value = lerp(.95, 1.02, by) *
    warm ** .5;
  halo.strength = lerp(.13, .3, by);
}
function draw(f) {
  const { r, squash: s } = moon;
  body.position.copy(moon.at);
  body.position.y -= r * s;
  body.scale.set(r * (1 + s * .55),
    r * (1 - s), r * (1 + s * .55));
  ball.rotation.z = moon.roll;
  ball.rotation.x = -.12;
  HITS.forEach(([t], i) => {
    const a = f - t;
    dent.age.value[i] = a;
    dent.hit.value[i].w = a < 0 ? 0 :
      HITS[i][4] * (a < 4 ? part(a, -1, 2) :
      .25 + .75 * exp(-(a - 4) / 6));
  });
  flex(f); feel(f); film(f); light(f);
  keep(f);
  talk(f);
  fx.render();
  gl.autoClear = false;
  gl.render(glass, flat);
  gl.autoClear = true;
}

export function frame(f) {
  n = hops(f);
  if (f < OMW) wait(f);
  else if (f < SIT) fall(f);
  else sit(f);
  draw(f);
  return { km, month };
}
