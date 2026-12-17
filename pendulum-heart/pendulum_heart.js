// in60lines #05
// a heart is 6 pendulums in disguise
import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';
import { Reflector } from
  'three/addons/objects/Reflector.js';
const { sin, cos, exp, min, max, PI } =
  Math;
const clamp = (x) => min(1, max(0, x));

const X = [[12, 1], [-4, 3]];
const Y = [[13, 1], [-5, 2],
           [-2, 3], [-1, 4]];
const DRAG = 0.012, TUNE = 0.006;
const HEARTS = 25, N = 4000;
const STARS = 1500;
export const FRAMES = 440;

// 6 pendulums swing one pen
function pen(t) {
  let x = 0, y = 0;
  for (const [a, f] of X)
    x += a * sin(f * t);
  for (const [a, f] of Y)
    y += a * cos(f * (1 + TUNE) * t);
  const e = exp(-DRAG * t);
  return new THREE.Vector3(
    x * e, y * e, -t / 4 * e);
}

const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true });
gl.setSize(W, H);
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const DUSK = new THREE.Color(0x160a22);
const NIGHT = new THREE.Color(0x040309);
scene.background = DUSK.clone();
const camera =
  new THREE.PerspectiveCamera(
    40, W / H, 0.1, 600);

const P = [];
for (let i = 0; i <= N; i++)
  P.push(pen(i / N * 2 * PI * HEARTS));
const tube = new THREE.TubeGeometry(
  new THREE.CatmullRomCurve3(P),
  N * 3, 0.11, 6);
const A = [], B = [];
const c = new THREE.Color();
const uv = tube.attributes.uv;
for (let i = 0; i < uv.count; i++) {
  const u = uv.getX(i), l = .6 - .3*u;
  A.push(...c.setHSL(.93 - .1*u, 1, l));
  B.push(...c.setHSL(.1, .9, l * .6));
}
tube.setAttribute('color', new THREE
  .Float32BufferAttribute(A, 3));
const ink = new THREE.Mesh(tube,
  new THREE.MeshBasicMaterial(
    { vertexColors: true }));
const ghost = new THREE.Mesh(
  tube.clone(),
  new THREE.MeshBasicMaterial({
    color: 0xff5fa8, transparent: true,
    opacity: 0.1, depthWrite: false }));
const tip = new THREE.Mesh(
  new THREE.SphereGeometry(0.45),
  new THREE.MeshBasicMaterial());
const lake = new Reflector(
  new THREE.PlaneGeometry(900, 900),
  { color: 0x3c3c4c, textureWidth: W,
    textureHeight: H });
lake.rotation.x = -PI / 2;
lake.position.y = -19;
scene.add(ink, ghost, tip, lake);

const sp = [];
for (let i = 0; i < STARS; i++)
  sp.push((Math.random() - .5) * 520,
    Math.random() * 160 - 10,
    -150 - Math.random() * 200);
const sky = new THREE.Points(
  new THREE.BufferGeometry()
    .setAttribute('position', new THREE
      .Float32BufferAttribute(sp, 3)),
  new THREE.PointsMaterial({ size: 1.1,
    transparent: true, opacity: 0 }));
scene.add(sky);

function label(s) {
  const cv =
    document.createElement('canvas');
  cv.width = 1024; cv.height = 192;
  const g = cv.getContext('2d');
  g.font = 'italic 104px Georgia, serif';
  g.textAlign = 'center';
  g.lineWidth = 14;
  g.strokeStyle = '#0b0612';
  g.strokeText(s, 512, 128);
  g.fillStyle = '#fff1c9';
  g.fillText(s, 512, 128);
  const m = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(cv),
      opacity: 0, depthTest: false }));
  m.scale.set(16, 3, 1);
  m.renderOrder = 9;
  return m;
}
const msg = label('always back to you');
msg.position.set(0, -7, 8);
scene.add(msg);

const fx = new EffectComposer(gl);
fx.addPass(
  new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(W, H), .8, .35, .25);
fx.addPass(bloom);
fx.addPass(new OutputPass());

// 4000 strokes, each one a light
function draw(n, f) {
  tube.setDrawRange(0, n * 3 * 36);
  tip.position.copy(P[min(n, N)]);
  tip.visible = n < N;
  const pop = (f - 345) ** 2 / 40;
  bloom.strength = .8 + .6 * exp(-pop);
}
// at dusk 1500 stars wake up
function night(f) {
  const u = clamp((f - 250) / 60);
  sky.material.opacity =
    u * (.75 + .25 * sin(f / 5));
  scene.background.lerpColors(DUSK,
    NIGHT, u);
  const col = tube.attributes.color;
  for (let i = 0; i < A.length; i++)
    col.array[i] = A[i] + (B[i]-A[i])*u;
  col.needsUpdate = true;
  ghost.material.opacity = .1 - .06 * u;
  bloom.strength *= 1 - .35 * u;
  msg.material.opacity =
    clamp((f - 375) / 30);
}
// then the camera comes home
function cam(f) {
  const s = clamp((f - 340) / 80);
  const e = s * s * (3 - 2 * s);
  const a = .45 * sin(f / 60) * (1 - e);
  const d = 70 - f / 25 - 6 * e;
  camera.position.set(d * sin(a),
    3 - 6 * e, d * cos(a));
  camera.lookAt(0, 3, -5);
}

export function frame(f) {
  const k = f > 15 ? f - 15 : 999;
  const n = min(N,
    Math.floor(4.5 * k + k * k / 50));
  const hearts = n / 160 | 0;
  draw(n, f); night(f); cam(f);
  fx.render();
  return { hearts };
}
