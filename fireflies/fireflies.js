// in60lines #06
// no leader, no clock. Watch them sync.
import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';
const { sin, cos, exp, sqrt, log, PI } =
  Math;
const rnd = (a, b) => a + (b - a) *
  Math.random();
const gauss = () => sqrt(-2 * log(
  1 - Math.random())) * cos(2 * PI *
  Math.random());
// 1500 fireflies, no leader
const N = 1500, K = 1.4; // pull
const GRASS = 20000, TREES = 40;
export const FRAMES = 437; // a flash
const p = [], v = [], ph = [], w = [];
for (let i = 0; i < N; i++) {
  p.push(new THREE.Vector3(rnd(-4, 4),
    rnd(0.2, 2.6), rnd(-4, 4)));
  v.push(new THREE.Vector3());
  ph.push(0);              // end first
  w.push(2 * PI * (.8 + .05 * gauss()));
}
const ph0 = ph.map(() => rnd(0, 2*PI));

// each one only watches its neighbours
function pull(i) {
  let s = 0, n = 0;
  const q = p[i];
  for (let j = 0; j < N; j++) {
    const k = exp(-q.distanceTo(p[j]));
    s += k * sin(ph[j] - ph[i]); n += k;
  }
  return s / n;
}
function listen(f, dt = 1 / 30) {
  if (f < 12) return 100;  // end first
  const d = ph.map((x, i) =>
    dt * (w[i] + K * pull(i)));
  let X = 0, Y = 0;
  ph.forEach((x, i) => {
    ph[i] += d[i];
    X += cos(ph[i]); Y += sin(ph[i]);
  });
  return 100 * sqrt(X*X + Y*Y) / N;
}

const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true });
gl.setSize(W, H);
gl.toneMapping =
  THREE.ACESFilmicToneMapping;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const SKY = new THREE.Color(0x0a1424);
scene.fog = new THREE.FogExp2(SKY, .02);
const camera =
  new THREE.PerspectiveCamera(
    50, W / H, 0.05, 200);

const moon = new THREE.DirectionalLight(
  0x9fb6ff, 1.8);
moon.position.set(-8, 10, -12);
const glow = new THREE.PointLight(
  0xd8ff6a, 0, 16, 1.4);
glow.position.set(0, 1.3, 0);
scene.add(moon, glow, new THREE
  .AmbientLight(0x3a5478, 1.0));

// a moonlit sky, painted per vertex
const dome = new THREE.SphereGeometry(
  90, 32, 16);
const dc = [], top = new THREE.Color(
  0x02040a);
for (let i = 0; i < dome.attributes
  .position.count; i++) {
  const y = dome.attributes.position
    .getY(i) / 90;
  dc.push(...SKY.clone().lerp(top,
    Math.sqrt(Math.abs(y))));
}
dome.setAttribute('color', new THREE
  .Float32BufferAttribute(dc, 3));
scene.add(new THREE.Mesh(dome,
  new THREE.MeshBasicMaterial({
    vertexColors: true, fog: false,
    side: THREE.BackSide })));
function dot(r = '255,255,255') {
  const cv =
    document.createElement('canvas');
  cv.width = cv.height = 64;
  const g = cv.getContext('2d');
  const k = g.createRadialGradient(
    32, 32, 0, 32, 32, 32);
  k.addColorStop(0, `rgba(${r},1)`);
  k.addColorStop(1, `rgba(${r},0)`);
  g.fillStyle = k;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
}
const luna = new THREE.Sprite(
  new THREE.SpriteMaterial({ map: dot(
    '235,240,255'), fog: false }));
luna.position.set(-30, 32, -70);
luna.scale.setScalar(9);
scene.add(luna);

// 20000 blades of grass
const blade = new THREE.ConeGeometry(
  0.025, 0.42, 3).translate(0, 0.21, 0);
const grass = new THREE.InstancedMesh(
  blade, new THREE.MeshStandardMaterial(
    { color: 0x4c8a3c, roughness: .9 }),
  GRASS);
const m = new THREE.Object3D();
for (let i = 0; i < GRASS; i++) {
  const r = 11 * sqrt(Math.random());
  const a = rnd(0, 2 * PI);
  m.position.set(r*cos(a), 0, r*sin(a));
  m.rotation.set(rnd(-.4, .4), a,
    rnd(-.4, .4));
  m.scale.setScalar(rnd(0.6, 1.5));
  m.updateMatrix();
  grass.setMatrixAt(i, m.matrix);
}
const ground = new THREE.Mesh(
  new THREE.CircleGeometry(40, 48),
  new THREE.MeshStandardMaterial(
    { color: 0x16241a }));
ground.rotation.x = -PI / 2;
scene.add(grass, ground);

// 40 old trees around the clearing
const bark =
  new THREE.MeshStandardMaterial(
    { color: 0x4a3a2c, roughness: 1 });
for (let i = 0; i < TREES; i++) {
  const a = rnd(0, 2*PI), r = rnd(8, 14);
  const t = new THREE.Mesh(
    new THREE.CylinderGeometry(.12, .22,
      9, 7), bark);
  t.position.set(r * cos(a), 4.5,
    r * sin(a));
  t.visible = cos(a + 1.98) < .95;
  scene.add(t);
}

const pos = new Float32Array(N * 3);
const col = new Float32Array(N * 3);
const bugs = new THREE.BufferGeometry();
bugs.setAttribute('position',
  new THREE.BufferAttribute(pos, 3));
bugs.setAttribute('color',
  new THREE.BufferAttribute(col, 3));
scene.add(new THREE.Points(bugs,
  new THREE.PointsMaterial({
    size: 0.08, vertexColors: true,
    map: dot(), depthWrite: false,
    blending: THREE.AdditiveBlending })));

const fx = new EffectComposer(gl);
fx.addPass(
  new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(W, H), 1, .4, .2);
fx.addPass(bloom);
fx.addPass(new OutputPass());

function fly() {           // slow wander
  p.forEach((q, i) => {
    v[i].multiplyScalar(.97).add(
      new THREE.Vector3(gauss(),
        gauss(), gauss())
        .multiplyScalar(.003));
    q.add(v[i]).toArray(pos, 3 * i);
  });
}
const flash = (a) => exp(-a * a / .08) +
  exp(-((a - 2 * PI) ** 2) / .02);
// every flash lights the bark
function show() {
  let L = 0;
  ph.forEach((x, i) => {
    const g = flash(x % (2 * PI));
    col.set([.2 + .8 * g, .26 + .8 * g,
      .06 + .25 * g], 3 * i);
    L += g / N;
  });
  glow.intensity = 30 * L;
  const at = bugs.attributes;
  at.position.needsUpdate = true;
  at.color.needsUpdate = true;
  return L;
}
// then the camera rises over the forest
function cam(f) {
  const u = Math.min(1, Math.max(0,
    (f - 240) / 160));
  const e = u * u * (3 - 2 * u);
  const a = 0.6 + f / 400;
  const d = 6.5 + e;
  camera.position.set(d * sin(a),
    1.1 + 5 * e, d * cos(a));
  camera.lookAt(0, 1.2 - 1.2 * e, 0);
}

export function frame(f) {
  if (f === 12) ph0.forEach(
    (x, i) => { ph[i] = x; });
  const sync = listen(f);
  fly(); const L = show(); cam(f);
  fx.render();
  return { sync, L };
}
