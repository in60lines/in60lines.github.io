// in60lines #13
// A flower that opens for one night.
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
  round, random, PI } = Math;
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (x) => { x = min(1,
  max(0, x)); return x * x * (3 - 2*x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));

// who shows up for it?
const WHO = 'you';

export const FRAMES = 240; // 8 s
const LIGHT = 86, CALL = 106, LAND = 180;
let open = 0, lit = 0, far = 99;

// 39 petals, one by one
function unfold(f) {
  petals.forEach(wake(f));
  open = up(petals);
}

// 300 lights to find it by
function shine(f) {
  threads.forEach(wake(f));
  lit = up(threads);
}

// somebody always stays up
function visit(f) {
  fly(moth, f);
  far = gap(moth);
}

// Slow start, soft overshoot
const spring = (t) => t < 0 ? 0 :
  1 - exp(-t / 9) * (cos(t * .14)
    + sin(t * .14) / 1.26);
const wake = (f) => (p) => {
  p.on = spring(f - p.start); };
const up = (list) =>
  list.filter((p) => p.on > .5).length;
const gap = (m) => // in centimeters
  round(m.position.distanceTo(PERCH) * CM);

// Leaves of a real bud sit one golden angle
// apart, the outer ones open first.
const GOLDEN = PI * (3 - sqrt(5));
const SEPALS = 12, WHITE = 27;
const petals = Array.from(
  { length: SEPALS + WHITE }, (_, i) => {
  const out = i < SEPALS;
  const k = out ? i / SEPALS :
    (i - SEPALS) / (WHITE - 1);
  return { turn: i * GOLDEN, out, k, on: 0,
    start: out ? i * 2.1 - 7 :
      22 + 62 * k ** .92,
    long: out ? 1.3 - .1 * k :
      1.2 - .36 * k,
    wide: out ? .062 + .03 * k :
      .19 + .05 * sin(PI * k),
    any: random() }; });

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
  26, W / H, .1, 60);
const V3 = (x, y, z) =>
  new THREE.Vector3(x, y, z);

// Everything in the picture shares this light
const night = {
  f: { value: 0 }, warm: { value: 0 },
  heart: { value: V3(0, 0, 0) },
  moon: { value: V3(-.55, .8, .35)
    .normalize() },
  shade: { value: null },
  toMoon: { value: new THREE.Matrix4() },
  dark: { value: 0 }, sky: { value: 0 },
  guest: { value: V3(9, 9, 9) } };

// One petal: a leaf-shaped sheet, rolled up
// around the bud, then bent out and down.
const SHEET = `
attribute vec4 a, b; attribute float open;
uniform float f;
varying vec2 at; varying vec3 n, p, own;
varying vec4 sun;
varying float out1, way, ajar;
uniform mat4 toMoon;
vec3 sheet(float u, float v) {
  float k = b.x, big = a.y, o = open;
  float early = clamp(o, 0., 1.2);
  // angle from the stem, at the foot, the
  // middle and the tip
  vec3 shut = mix(vec3(.74, .0, -.76),
    vec3(.50, .0, -.52), k);
  vec3 full = mix(vec3(.80, 1.30, 1.16),
    vec3(.34, .60, .42), k);
  if (a.w > .5) { shut = vec3(.86, .02, -.8);
    full = vec3(.98, 1.72, 2.35) +
      .22 * sin(b.y * 40.) *
      vec3(.4, 1., 1.6); }
  full += .10 * sin(b.y * 90.) *
    vec3(.6, 1., 1.);
  float r = mix(.075, .03, k), y = 0.;
  float th = 0.;
  for (int i = 0; i < 14; i++) {
    float t = (float(i) + .5) / 14. * u;
    // the tip lets go first
    float g = mix(early, early * early,
      .6 * (1. - t));
    vec3 q = mix(shut, full, g);
    th = mix(mix(q.x, q.y, t),
      mix(q.y, q.z, t), t);
    r += sin(th) * u * big / 14.;
    y += cos(th) * u * big / 14.; }
  float half1 = a.z * (2.22 * pow(u, .55) *
    pow(1. - u, .72) + .30 * pow(1. - u, 3.));
  float roll = mix(1. / max(r, .06),
    mix(.9, 1.9, k), smoothstep(0., .9, o));
  float w = v * half1 * roll;
  float side = sin(w) / roll;
  float lift = (1. - cos(w)) / roll;
  // soft waves along the edge
  lift += o * v * v * .022 * (1. - a.w) *
    sin(u * 17. + b.y * 50. + v * 2.);
  lift += o * .012 * sin(u * 7. + b.y * 20.)
    - .020 * o * exp(-v * v * 22.) *
    (1. - u);
  vec3 c = vec3(r - cos(th) * lift,
    y + sin(th) * lift, side);
  float s = sin(a.x), z = cos(a.x);
  return vec3(z * c.x - s * c.z, c.y,
    s * c.x + z * c.z);
}`;
const PLACE = `
  float u = uv.x, v = uv.y * 2. - 1.;
  vec3 c = sheet(u, v);`;
const LIGHTS = `
uniform vec3 heart, moon;
uniform vec3 guest;
uniform float warm, f, sky;
uniform sampler2D shade;
float hash(vec2 p) { return fract(
  52.98 * fract(dot(p, vec2(.0671, .00584))));
}
// 1 where the moon can see it
float seen(vec4 s, float soft) {
  vec3 q = s.xyz / s.w * .5 + .5;
  float sum = 0.;
  float t = 6.283 * hash(gl_FragCoord.xy);
  for (int i = 0; i < 20; i++) {
    float r = sqrt((float(i) + .5) / 20.);
    float a = t + float(i) * 2.4;
    float d = texture2D(shade, q.xy + soft *
      r * vec2(cos(a), sin(a))).r;
    sum += smoothstep(-.004, .0,
      d - q.z + .006); }
  return sum / 20.; }`;
const sheet = new THREE.PlaneGeometry(
  1, 1, 34, 14);
const flowerGeo =
  new THREE.InstancedBufferGeometry();
flowerGeo.index = sheet.index;
flowerGeo.attributes.position =
  sheet.attributes.position;
flowerGeo.attributes.uv =
  sheet.attributes.uv;
flowerGeo.instanceCount = petals.length;
const inst = (geo, name, size, list) => {
  const a = new THREE
    .InstancedBufferAttribute(
    new Float32Array(list), size);
  geo.setAttribute(name, a);
  return a; };
inst(flowerGeo, 'a', 4, petals.flatMap(
  (p) => [p.turn, p.long, p.wide,
    p.out ? 1 : 0]));
inst(flowerGeo, 'b', 4, petals.flatMap(
  (p) => [p.k, p.any, 0, 0]));
const opened = inst(flowerGeo, 'open', 1,
  petals.map(() => 0));
const petalMaterial =
  new THREE.ShaderMaterial({
  uniforms: night, side: THREE.DoubleSide,
  vertexShader: `${SHEET}
  void main() { ${PLACE}
    float e = .012;
    vec3 du = sheet(min(u + e, .995), v) -
      sheet(max(u - e, .0), v);
    vec3 dv = sheet(u, v + e) -
      sheet(u, v - e);
    n = normalize(mat3(modelMatrix) *
      cross(du, dv) + 1e-9);
    vec4 g = modelMatrix * vec4(c, 1.);
    own = c; p = g.xyz; at = vec2(u, v);
    out1 = a.w; way = b.x; ajar = open;
    sun = toMoon * g;
    gl_Position = projectionMatrix *
      viewMatrix * g; }`,
  fragmentShader: `${LIGHTS}
  varying vec2 at; varying vec3 n, p, own;
  varying vec4 sun;
  varying float out1, way, ajar;
  void main() {
    float u = at.x, v = at.y;
    vec3 eye = normalize(cameraPosition - p);
    vec3 N = normalize(n + 1e-9);
    // fine veins, fanning out to the tip
    float vein = sin(v * 21. + sin(u * 5. +
      way * 40.) * .9) * .6 + .4 * sin(v * 47.
      + way * 90. + 3. * sin(u * 4.));
    vein *= smoothstep(1., .55, abs(v)) *
      (.25 + .75 * clamp(ajar, 0., 1.));
    float ribs = .5 + .5 * vein;
    N = normalize(N + .035 * vein *
      normalize(cross(N, eye) + 1e-6));
    if (dot(N, eye) < 0.) N = -N;
    vec3 white = mix(vec3(.86, .90, .74),
      vec3(.95, .93, .95),
      smoothstep(.0, .45, u));
    white = mix(white, vec3(1., .66, .80),
      (.62 - .30 * way) *
      smoothstep(.45, 1., u));
    vec3 rose = mix(vec3(.50, .42, .14),
      vec3(.82, .20, .30),
      smoothstep(.0, .55, u));
    rose = mix(rose, vec3(1., .52, .36),
      smoothstep(.6, 1., u));
    vec3 skin = mix(white, rose, out1);
    skin *= .94 + .06 * ribs;
    skin *= 1. - .22 * exp(-v * v * 60.) *
      (1. - u);
    // the moon
    float s = seen(sun, .012);
    float m = dot(N, moon);
    float front = max(0., m * .8 + .2);
    float back = max(0., -m * .7 + .3);
    vec3 cold = vec3(.50, .66, 1.);
    vec3 light = cold * sky * (.62 * front *
      mix(.08, 1., s) + .16 * back *
      mix(.3, 1., s));
    light += vec3(.022, .034, .078) *
      (.35 + sky);
    vec3 g0 = p - guest;
    light *= 1. - .55 * exp(-dot(g0, g0) *
      14.);
    // the light inside
    vec3 h = heart - p;
    float d2 = dot(h, h);
    float g = dot(N, normalize(h));
    float near = 1. / (1. + 5.5 * d2);
    float through = mix(.75, .28, ribs);
    float in1 = max(0., g * .75 + .25) +
      through * max(0., -g) * .9;
    vec3 gold = mix(vec3(1., .44, .20),
      vec3(1., .70, .34),
      clamp(near * 1.3, 0., 1.));
    light += gold * warm * 1.45 * near *
      in1 * mix(.62, 1., way);
    // still shut: a paper lantern
    float shy = clamp(1. - ajar, 0., 1.) *
      (1. - out1);
    light += vec3(1., .60, .26) * warm *
      shy * .85 * exp(-pow((own.y - .42) *
      2.6, 2.)) * (.45 + .55 * abs(
      dot(N, eye)));
    vec3 c = skin * light;
    // silver line where it turns away
    float rim = pow(max(0., 1. -
      abs(dot(N, eye))), 3.5);
    c += cold * rim * .24 * mix(.3, 1., s) *
      mix(skin, vec3(1.), .4);
    c += gold * skin * warm * .10 *
      exp(-pow((1. - abs(v)) * 9., 2.));
    gl_FragColor = vec4(c, 1.);
  }` });
const bloomHead = new THREE.Group();
const flower = new THREE.Mesh(
  flowerGeo, petalMaterial);
flower.frustumCulled = false;
bloomHead.add(flower);
scene.add(bloomHead);

// The same petals, as the moon sees them
const shadeMap = new THREE.WebGLRenderTarget(
  1024, 1024, { type: THREE.FloatType,
  minFilter: THREE.NearestFilter,
  magFilter: THREE.NearestFilter });
night.shade.value = shadeMap.texture;
const depthMaterial =
  new THREE.ShaderMaterial({
  uniforms: night, side: THREE.DoubleSide,
  vertexShader: `${SHEET}
  void main() { ${PLACE}
    gl_Position = projectionMatrix *
      modelViewMatrix * vec4(c, 1.); }`,
  fragmentShader: `void main() {
    gl_FragColor = vec4(gl_FragCoord.z); }`
});
const moonEye = new THREE.OrthographicCamera(
  -1.9, 1.9, 1.9, -1.9, .1, 9);
function castShade() {
  moonEye.position.copy(night.moon.value)
    .multiplyScalar(4);
  moonEye.lookAt(0, 0, 0);
  moonEye.updateMatrixWorld();
  night.toMoon.value.multiplyMatrices(
    moonEye.projectionMatrix,
    moonEye.matrixWorldInverse);
  flower.material = depthMaterial;
  const kids = scene.children.filter(
    (k) => k !== bloomHead && k.visible);
  const parts = bloomHead.children.filter(
    (k) => k !== flower);
  for (const k of [...kids, ...parts])
    k.visible = false;
  gl.setClearColor(0xffffff, 1);
  gl.setRenderTarget(shadeMap);
  gl.clear();
  gl.render(scene, moonEye);
  gl.setRenderTarget(null);
  gl.setClearColor(0x000000, 1);
  for (const k of [...kids, ...parts])
    k.visible = true;
  flower.material = petalMaterial;
}

// 300 threads, each with a grain of light
const THREADS = 300;
const threads = Array.from(
  { length: THREADS }, (_, i) => {
  const k = sqrt((i + .5) / THREADS);
  return { turn: i * GOLDEN, k,
    on: 0, any: random(),
    start: LIGHT - 10 + 30 * k +
      6 * random() }; });
const THREAD = `
attribute vec4 a; attribute float grow;
uniform float f;
vec3 thread(float u) {
  float lean = .10 + .62 * a.y * a.y +
    .10 * (a.z - .5);
  float big = (.60 + .13 * a.z - .10 * a.y) *
    grow;
  float r = .012 + .05 * a.y, y = .03;
  float th = lean * .4 + lean * 1.5 * u +
    .03 * sin(f * .06 + a.z * 30.) * u;
  r += sin(th) * big * u;
  y += cos(lean * .4 + lean * .8 * u) *
    big * u;
  return vec3(cos(a.x) * r, y,
    sin(a.x) * r); }`;
const threadList = threads.flatMap(
  (t) => [t.turn, t.k, t.any, 0]);
const thin = new THREE.PlaneGeometry(
  1, 1, 10, 1);
const hairGeo =
  new THREE.InstancedBufferGeometry();
hairGeo.index = thin.index;
hairGeo.attributes.position =
  thin.attributes.position;
hairGeo.attributes.uv = thin.attributes.uv;
hairGeo.instanceCount = THREADS;
inst(hairGeo, 'a', 4, threadList);
const hairGrow = inst(hairGeo, 'grow', 1,
  threads.map(() => 0));
const hair = new THREE.Mesh(hairGeo,
  new THREE.ShaderMaterial({
  uniforms: night, side: THREE.DoubleSide,
  vertexShader: `${THREAD}
  varying float u1, w1;
  void main() { float u = uv.x;
    u1 = u; w1 = uv.y * 2. - 1.;
    vec4 c = modelViewMatrix *
      vec4(thread(u), 1.);
    vec4 d = modelViewMatrix *
      vec4(thread(u + .05), 1.);
    vec2 t = normalize(d.xy - c.xy + 1e-6);
    c.xy += vec2(-t.y, t.x) * w1 * .0052 *
      step(.02, grow);
    gl_Position = projectionMatrix * c; }`,
  fragmentShader: `varying float u1, w1;
  uniform float warm;
  void main() {
    float s = sqrt(max(0., 1. - w1 * w1));
    vec3 c = mix(vec3(.75, .72, .36),
      vec3(1., .93, .74), u1);
    gl_FragColor = vec4(c * (.25 + .75 * s) *
      mix(.16, .72, u1) * (.2 + .7 * warm),
      1.); }` }));
const grainGeo =
  new THREE.InstancedBufferGeometry();
const ball = new THREE.IcosahedronGeometry(
  1, 2);
grainGeo.attributes.position =
  ball.attributes.position;
grainGeo.instanceCount = THREADS;
inst(grainGeo, 'a', 4, threadList);
const grainGrow = inst(grainGeo, 'grow', 1,
  threads.map(() => 0));
const grains = new THREE.Mesh(grainGeo,
  new THREE.ShaderMaterial({
  uniforms: night,
  vertexShader: `${THREAD}
  varying vec3 n; varying float any;
  void main() {
    n = normalize(normalMatrix * position);
    any = a.z;
    vec3 c = thread(1.);
    float s = .0135 * smoothstep(.15, .7,
      grow) * (.8 + .5 * a.z);
    c += position * s *
      vec3(1.3, .8, 1.);
    gl_Position = projectionMatrix *
      modelViewMatrix * vec4(c, 1.); }`,
  fragmentShader: `varying vec3 n;
  varying float any; uniform float warm;
  void main() {
    float s = .35 + .65 * max(0., dot(
      normalize(n), normalize(
      vec3(-.4, .8, .6))));
    vec3 c = mix(vec3(1., .66, .16),
      vec3(1., .84, .40), any);
    gl_FragColor = vec4(c * s *
      (.3 + 1.05 * warm), 1.); }` }));
for (const m of [hair, grains]) {
  m.frustumCulled = false;
  bloomHead.add(m); }

// The white star in the middle
const star = new THREE.Group();
const pearl = new THREE.MeshBasicMaterial(
  { color: 0xfff6dc });
const tube = (pts, r, material, n = 20) =>
  new THREE.Mesh(new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts), n, r,
    8), material);
star.add(tube([V3(0, 0, 0), V3(.01, .4, 0),
  V3(0, .74, 0)], .011, pearl));
for (let i = 0; i < 13; i++) {
  const t = i / 13 * 2 * PI;
  const q = (r, y) => V3(cos(t) * r, y,
    sin(t) * r);
  star.add(tube([q(0, .73), q(.045, .765),
    q(.10, .765 + .02 * sin(i * 5)),
    q(.135, .735)], .0075, pearl, 8));
}
bloomHead.add(star);

// Stem and leaves, only just out of the dark
const skinOf = (r, g, b) =>
  new THREE.ShaderMaterial({
  uniforms: { ...night, tint:
    { value: V3(r, g, b) } },
  side: THREE.DoubleSide,
  vertexShader: `varying vec3 n, p;
  void main() { vec4 g = modelMatrix *
    vec4(position, 1.); p = g.xyz;
    n = normalize(mat3(modelMatrix) *
      normal);
    gl_Position = projectionMatrix *
      viewMatrix * g; }`,
  fragmentShader: `uniform vec3 tint, moon,
    heart; uniform float warm, sky;
  varying vec3 n, p;
  void main() { vec3 N = normalize(n);
    vec3 eye = normalize(cameraPosition - p);
    if (dot(N, eye) < 0.) N = -N;
    vec3 h = heart - p;
    float near = 1. / (1. + 9. * dot(h, h));
    float rim = pow(max(0., 1. -
      abs(dot(N, eye))), 3.);
    vec3 c = tint * (vec3(.42, .60, 1.) *
      sky * (.36 * max(0., dot(N, moon)) +
      .03) +
      vec3(1., .74, .45) * warm * near * 1.4 *
      max(0., .5 + .5 * dot(N,
      normalize(h))));
    c += vec3(.05, .08, .14) * rim * sky;
    gl_FragColor = vec4(c * smoothstep(-2.3,
      -.5, p.y), 1.); }` });
const stem = new THREE.Group();
scene.add(stem);
const green = skinOf(.20, .34, .16);
stem.add(tube([V3(0, .04, 0),
  V3(-.02, -.25, -.04), V3(-.10, -.7, -.14),
  V3(-.34, -1.3, -.3), V3(-.8, -2.1, -.5)],
  .05, skinOf(.46, .26, .20), 40));
function leaf(x, y, z, turn, tilt, size) {
  const g = new THREE.PlaneGeometry(
    1, 1, 60, 16);
  const q = g.attributes.position;
  for (let i = 0; i < q.count; i++) {
    const u = q.getX(i) + .5;
    const v = q.getY(i) * 2;
    const w = .30 * sin(PI * u ** .8) ** .6 *
      (1 + .10 * sin(u * 34));
    q.setXYZ(i, v * w, u * 2.1,
      .10 * v * v - .5 * u * u +
      .03 * exp(-v * v * 30));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, green);
  m.position.set(x, y, z);
  m.rotation.set(tilt, turn, 0, 'ZYX');
  m.rotation.z = turn;
  m.scale.setScalar(size);
  stem.add(m);
}
leaf(-.75, -2.0, -.7, .55, -.1, 1.05);
leaf(-.5, -2.1, -.9, -.28, -.15, 1.15);
leaf(.35, -2.2, -.8, -.75, -.1, 1.1);

// The night behind it
const backdrop = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
  uniforms: night, depthWrite: false,
  depthTest: false,
  vertexShader: `varying vec2 u; void main() {
    u = uv; gl_Position =
      vec4(position.xy, 1., 1.); }`,
  fragmentShader: `varying vec2 u;
  uniform float f, warm, dark, sky;
  float hash(vec2 p) { return fract(sin(
    dot(p, vec2(127.1, 311.7))) * 43758.5); }
  void main() {
    vec2 e = vec2(u.x, (1. - u.y) * 1.076);
    vec3 c = mix(vec3(.004, .012, .034),
      vec3(.0025, .004, .010), e.y);
    // moonlight from the upper left
    c += vec3(.007, .017, .044) * sky *
      exp(-2.2 * length((e - vec2(.12, .02)) *
      vec2(1., .8)));
    // what the flower lights up
    float d = length(e - vec2(.5, .47));
    c += vec3(.034, .015, .012) * warm *
      exp(-d * d * 7.);
    // far lights, out of focus
    for (int i = 0; i < 3; i++) {
      float s = 4. + 2.6 * float(i);
      vec2 g = e * s + float(i) * 3.7 +
        vec2(f * .0009, -f * .0006) * s;
      vec2 id = floor(g);
      vec2 o = .3 + .4 * vec2(hash(id + .7),
        hash(id + 5.3));
      float r = .10 + .16 * hash(id + 2.2);
      float q = length(fract(g) - o) / r;
      float a = smoothstep(1., .45, q);
      a *= step(.66, hash(id + 9.1));
      vec3 tone = mix(vec3(.10, .22, .36),
        vec3(.36, .20, .10), step(.6,
        hash(id + 3.1)) * warm);
      c += tone * a * (.02 + .12 * dark); }
    c = mix(c, vec3(.0033, .0030, .0052),
      smoothstep(.93, 1.07, e.y));
    gl_FragColor = vec4(c, 1.); }` }));
backdrop.frustumCulled = false;
backdrop.renderOrder = -9;
scene.add(backdrop);

// 700 grains of pollen, carried upward
const DUST = 700;
const dustGeo = new THREE.BufferGeometry();
const seeds = [];
for (let i = 0; i < DUST; i++)
  seeds.push(random(), random(), random(),
    random());
dustGeo.setAttribute('position',
  new THREE.BufferAttribute(
  new Float32Array(DUST * 3), 3));
dustGeo.setAttribute('a',
  new THREE.BufferAttribute(
  new Float32Array(seeds), 4));
const dust = new THREE.Points(dustGeo,
  new THREE.ShaderMaterial({
  uniforms: night, transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `attribute vec4 a;
  uniform float f; uniform vec3 heart;
  varying float k;
  void main() {
    float t = (f - ${LIGHT + 10}. - 70. *
      a.x) / (80. + 60. * a.y);
    float u = clamp(t, 0., 1.);
    float s = a.z * 6.283 + u * 3.2;
    float r = .06 + 1.7 * pow(u, .7) *
      (.25 + .75 * a.w);
    vec3 c = heart + vec3(cos(s) * r,
      .1 + u * (.1 + 1.3 * a.y) +
      .05 * sin(f * .05 + a.x * 40.),
      sin(s) * r * .7 + .2);
    k = smoothstep(0., .08, u) *
      (1. - smoothstep(.75, 1., u)) *
      step(0., t) * (.55 + .45 *
      sin(f * .22 + a.y * 60.));
    gl_Position = projectionMatrix *
      viewMatrix * vec4(c, 1.);
    gl_PointSize = ${(26 * U).toFixed(2)} *
      (.45 + pow(a.w, 6.) * 1.3);
  }`,
  fragmentShader: `varying float k;
  void main() {
    float d = length(gl_PointCoord - .5) * 2.;
    float a = exp(-d * d * 26.) * 1.5 +
      exp(-d * d * 5.) * .10;
    a *= smoothstep(1., .7, d);
    gl_FragColor = vec4(vec3(1., .74, .38) *
      a * k, 1.); }` }));
dust.frustumCulled = false;
scene.add(dust);

// The visitor. One wing, painted by hand
const wing =
  document.createElement('canvas');
wing.width = 512; wing.height = 640;
{ const c = wing.getContext('2d');
  const fore = new Path2D('M14 330 C60 250 ' +
    '150 90 330 30 C400 6 480 14 492 40 ' +
    'C500 70 452 110 440 170 C430 230 440 ' +
    '270 400 318 C330 372 150 372 14 350 Z');
  const hind = new Path2D('M14 340 C120 330 '
    +
    '270 340 372 372 C430 400 420 470 372 ' +
    '520 C330 566 268 620 214 612 C170 600 ' +
    '180 550 150 500 C110 440 50 400 14 ' +
    '360 Z');
  const paintWing = (path, eyeAt) => {
    c.save(); c.clip(path);
    const g = c.createRadialGradient(
      14, 345, 20, 14, 345, 520);
    g.addColorStop(0, '#fff2cf');
    g.addColorStop(.30, '#ffd79a');
    g.addColorStop(.62, '#f2a35e');
    g.addColorStop(.86, '#b65a4a');
    g.addColorStop(1, '#5d2c3e');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 640);
    c.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
      const t = -1.25 + i * .19;
      c.strokeStyle = 'rgba(120,56,40,.35)';
      c.lineWidth = 3; c.beginPath();
      c.moveTo(14, 345);
      c.quadraticCurveTo(14 + 220 * cos(t),
        345 + 200 * sin(t) - 30,
        14 + 560 * cos(t),
        345 + 560 * sin(t));
      c.stroke(); }
    for (const [r, w, tone] of [
      [300, 12, 'rgba(122,48,52,.55)'],
      [330, 7, 'rgba(255,238,205,.8)'],
      [410, 5, 'rgba(255,226,180,.55)']]) {
      c.strokeStyle = tone; c.lineWidth = w;
      c.beginPath();
      for (let t = -1.5; t < 1.5; t += .02) {
        const q = r + 7 * sin(t * 22);
        c.lineTo(14 + q * cos(t),
          345 + q * sin(t)); }
      c.stroke(); }
    const [x, y, r] = eyeAt;
    for (const [k, tone] of [
      [1.35, '#fff0cc'],
      [1.1, '#5b2438'], [.8, '#f7b765'],
      [.5, '#2a1626'], [.18, '#fffaf0']]) {
      c.fillStyle = tone; c.beginPath();
      c.arc(x - (k < .2 ? r * .16 : 0),
        y - (k < .2 ? r * .16 : 0), r * k,
        0, 7); c.fill(); }
    c.restore();
    c.strokeStyle = 'rgba(255,232,196,.75)';
    c.lineWidth = 5; c.stroke(path); };
  paintWing(hind, [262, 446, 30]);
  paintWing(fore, [300, 214, 34]); }
const wingSkin =
  new THREE.CanvasTexture(wing);
wingSkin.colorSpace = THREE.SRGBColorSpace;
wingSkin.generateMipmaps = true;
wingSkin.anisotropy = 4;
const wingMaterial =
  new THREE.ShaderMaterial({
  uniforms: { ...night, map:
    { value: wingSkin } },
  side: THREE.DoubleSide,
  vertexShader: `varying vec2 u;
  varying vec3 n, p; void main() { u = uv;
    vec3 c = position;
    c.z += .10 * c.x * c.x - .05 * c.x;
    vec4 g = modelMatrix * vec4(c, 1.);
    p = g.xyz; n = normalize(
      mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix *
      viewMatrix * g; }`,
  fragmentShader: `uniform sampler2D map;
  uniform vec3 heart, moon;
  uniform float warm;
  varying vec2 u; varying vec3 n, p;
  void main() { vec4 t = texture2D(map, u);
    if (t.a < .5) discard;
    vec3 N = normalize(n), h = heart - p;
    float near = 1. / (1. + 2.2 *
      dot(h, h));
    float a = abs(dot(N, normalize(h)));
    float m = max(0., dot(N, moon));
    vec3 light = vec3(1., .80, .52) * warm *
      near * (.45 + .75 * a) + vec3(.30,
      .42, .75) * (.12 + .42 * m);
    gl_FragColor = vec4(t.rgb * light * 1.5,
      1.); }` });
const moth = new THREE.Group();
moth.wings = [1, -1].map((s) => {
  const g = new THREE.PlaneGeometry(
    .8, 1).translate(.4 - .02, .04, 0);
  const hinge = new THREE.Group();
  const m = new THREE.Mesh(g, wingMaterial);
  m.scale.x = s;
  hinge.add(m); moth.add(hinge);
  hinge.s = s;
  return hinge; });
const fur = skinOf(1.5, .80, .36);
const body = new THREE.Mesh(
  new THREE.LatheGeometry([[0, -.30],
    [.018, -.27], [.034, -.18], [.040, -.09],
    [.036, -.02], [.056, .05], [.058, .11],
    [.034, .165], [.036, .20], [.028, .235],
    [0, .25]].map(([x, y]) =>
    new THREE.Vector2(x, y)), 18), fur);
body.position.z = .02;
moth.add(body);
for (const s of [1, -1])
  moth.add(tube([V3(.01 * s, .23, .03),
    V3(.05 * s, .31, .05),
    V3(.15 * s, .38, .03)], .0055, fur, 10));
scene.add(moth);

// Where it lands, and how it gets there
const CM = 9; // one petal is 10 cm long
const PERCH = V3(.46, .20, 1.0);
const PATH = new THREE.CatmullRomCurve3([
  V3(1.9, 1.6, .3), V3(1.0, 1.06, .8),
  V3(-.1, .98, 1.1), V3(-.72, .62, 1.3),
  V3(-.05, .36, 1.45), PERCH]);
function fly(m, f) {
  const u = min(1, max(0,
    (f - CALL) / (LAND - CALL)));
  const e = 1 - (1 - u) ** 1.35;
  m.visible = f >= CALL;
  PATH.getPoint(e, m.position);
  const air = 1 - part(f, LAND - 8, LAND + 3);
  m.position.y += .05 * air *
    sin((f - CALL) * .55 + 1);
  const ahead = PATH.getPoint(
    min(1, e + .04));
  const side = ahead.x - m.position.x;
  m.rotation.set(-.62 + .30 * air,
    -.18 * (1 - air),
    lerp(.62, -.2 - 1.6 * side, air));
  const beat = .22 + .62 *
    (.5 + .5 * sin((f - CALL) * .55));
  const rest = .52 + .10 *
    sin((f - LAND) * .09);
  const fold = lerp(rest, beat, air);
  for (const w of m.wings)
    w.rotation.y = -w.s * fold;
  m.scale.setScalar(.5);
}

const fx = new EffectComposer(gl,
  new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType, samples: 4 }));
fx.addPass(new RenderPass(scene, eye));
const halo = new UnrealBloomPass(
  new THREE.Vector2(W, H), .3, .7, .75);
fx.addPass(halo);
fx.addPass(new OutputPass());

// Six words
const sheet2 = document.createElement(
  'canvas');
sheet2.width = W; sheet2.height = H;
const ink = sheet2.getContext('2d');
const words = new THREE.CanvasTexture(sheet2);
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
  ink.shadowColor = 'rgba(3,4,10,.95)';
  ink.shadowBlur = 18 * U;
  ink.textAlign = 'center';
  ink.font = '600 66px Inter, sans-serif';
  ink.fillStyle = '#f6f4ee';
  ink.globalAlpha =
    1 - part(f, LAND - 8, LAND - 2);
  ink.fillText('it only blooms tonight.',
    540, 1080);
  const u = part(f, LAND - 3, LAND + 3);
  ink.globalAlpha = u;
  ink.font = '600 88px Inter, sans-serif';
  ink.fillStyle = '#ffdf9c';
  ink.fillText(`${WHO} came.`, 540,
    1088 + 16 * (1 - u), 960);
  ink.globalAlpha = 1;
  words.needsUpdate = true;
}

const look = V3(0, 0, 0);
function draw(f) {
  const t = max(0, f - LAND);
  // it turns to face us while it opens
  const face = part(f, 8, 130);
  const nod = .05 * exp(-t / 8) *
    sin(t * .45);
  bloomHead.rotation.set(
    .16 + .72 * face + nod,
    .30 - .30 * face + f * .0006,
    -.10 + .04 * face);
  bloomHead.position.y = -.62 + .56 * face;
  bloomHead.updateMatrixWorld();
  stem.position.copy(bloomHead.position);
  opened.array.set(petals.map((p) =>
    p.on + .02 * sin(f * .16 + p.any * 9)
    * (1 - p.on)));
  opened.needsUpdate = true;
  for (const a of [hairGrow, grainGrow]) {
    a.array.set(threads.map((s) => s.on));
    a.needsUpdate = true; }
  const rise = part(f, LIGHT - 8, LIGHT + 40);
  star.scale.setScalar(max(.001, rise));
  night.f.value = f;
  night.warm.value = .55 +
    .10 * sin(f * .2) * (1 - rise) +
    .15 * part(f, 20, 95) + .30 * rise +
    .14 * t / 4 * exp(1 - t / 4);
  night.dark.value = part(f, LIGHT, 156);
  night.sky.value = lerp(.16, 1,
    part(f, 4, 70));
  night.heart.value.set(0, .36, 0)
    .applyMatrix4(bloomHead.matrixWorld);
  night.guest.value.copy(moth.position);
  castShade();
  const back = part(f, 6, 126);
  eye.position.set(.25 * (1 - back),
    lerp(.15, .62, back),
    lerp(4.1, 6.5, back) -
    .24 * part(f, 128, 240));
  look.set(0, lerp(-.02, -.02, back), 0);
  eye.lookAt(look);
  halo.strength = .20 + .02 * rise +
    .12 * t / 4 * exp(1 - t / 4);
  say(f);
  fx.render();
  gl.autoClear = false;
  gl.render(glass, flat);
  gl.autoClear = true;
}

export function frame(f) {
  unfold(f);
  shine(f);
  visit(f);
  draw(f);
  return { open, lit, far };
}
