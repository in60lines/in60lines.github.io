// in60lines #07
// same 6 pendulums, two knobs turned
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
const mix = (p, q, s) => p + (q - p) * s;

const X = [[12, 1], [-4, 3]];
const Y = [[13, 1], [-5, 2],
           [-2, 3], [-1, 4]];
const HEARTS = 25, N = 60000;
const STARS = 1500;
export const FRAMES = 440;

// DRAG: friction. TUNE: phase drift
// [frame, DRAG, TUNE], turned by hand
const KNOBS = [
  [0, .012, 0], [24, .012, 0],
  [70, .002, 0], [110, .04, 0],
  [140, .012, 0], [230, .012, .5],
  [300, .012, .5], [390, .012, 0],
  [440, .012, 0]];
let DRAG = .012, TUNE = 0;

// 6 pendulums swing one pen
function pen(t, out, i) {
  let x = 0, y = 0;
  for (const [a, f] of X)
    x += a * sin(f * t);
  for (const [a, f] of Y)
    y += a * cos(f * (1 + TUNE) * t);
  const e = exp(-DRAG * t);
  out[i] = x * e; out[i + 1] = y * e;
  out[i + 2] = -t / 4 * e;
}

const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true });
gl.setSize(W, H);
document.body.append(gl.domElement);
const scene = new THREE.Scene();
scene.background =
  new THREE.Color(0x05040b);
const camera =
  new THREE.PerspectiveCamera(
    40, W / H, 0.1, 600);

const pos = new Float32Array(N * 3);
const col = new Float32Array(N * 3);
const geo = new THREE.BufferGeometry();
geo.setAttribute('position',
  new THREE.BufferAttribute(pos, 3));
geo.setAttribute('color',
  new THREE.BufferAttribute(col, 3));
const dot = (size, opacity) =>
  new THREE.Points(geo,
    new THREE.PointsMaterial({ size,
      vertexColors: true, opacity,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false }));
const ink = dot(0.12, 0.35);
const halo = dot(0.7, 0.004);
const lake = new Reflector(
  new THREE.PlaneGeometry(900, 900),
  { color: 0x3c3c4c, textureWidth: W,
    textureHeight: H });
lake.rotation.x = -PI / 2;
lake.position.y = -19;
scene.add(ink, halo, lake);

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
    transparent: true, opacity: .8 }));
scene.add(sky);

const fx = new EffectComposer(gl);
fx.addPass(
  new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(W, H), .5, .2, .6);
fx.addPass(bloom);
fx.addPass(new OutputPass());

// where the hand is between two keys
function ease(f) {
  let k = 0;
  while (KNOBS[k + 1][0] < f) k++;
  const a = KNOBS[k], b = KNOBS[k + 1];
  const s = clamp((f - a[0]) / (b[0] - a[0]));
  return [a, b, s * s * (3 - 2 * s)];
}
// the hand on the two knobs
function turn(f) {
  const [a, b, s] = ease(f);
  DRAG = mix(a[1], b[1], s);
  TUNE = mix(a[2], b[2], s);
}
// 60000 dots, redrawn every frame
const c = new THREE.Color();
function draw(f) {
  const wing = clamp(TUNE / .5);
  for (let i = 0; i < N; i++) {
    const u = i / N;
    pen(u * 2 * PI * HEARTS, pos, i * 3);
    c.setHSL(.93 - .37 * wing - .08 * u,
      1, .6 - .42 * u);
    c.toArray(col, i * 3);
  }
  geo.attributes.position
    .needsUpdate = true;
  geo.attributes.color
    .needsUpdate = true;
  const pop = (f - 240) ** 2 / 60;
  bloom.strength = .5 + .6 * exp(-pop);
}
// the camera steps back for the wings
function cam(f) {
  const a = .4 * sin(f / 440 * 2 * PI);
  const d = 60 + 12 * clamp(TUNE / .5);
  camera.position.set(d * sin(a), 5,
    d * cos(a));
  camera.lookAt(0, 6, -5);
}

export function frame(f) {
  turn(f); draw(f); cam(f);
  fx.render();
  const d = DRAG.toFixed(3);
  const t = TUNE.toFixed(3);
  return { DRAG: d, TUNE: t,
    knobs: `DRAG ${d} · TUNE ${t}` };
}
// the sliders on the code page turn them
export function knob(d, t) {
  KNOBS.splice(0, KNOBS.length,
    [0, d, t], [1e9, d, t]);
}
