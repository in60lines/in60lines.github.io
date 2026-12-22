// in60lines #08
// I wipe its memory. It learns you again.
import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';
const { sin, cos, exp, sqrt, log, tanh,
  random, floor, min, max, PI } = Math;
const gauss = () => sqrt(-2 * log(
  1 - random())) * cos(2 * PI * random());
const ease = (x) => { x = min(1,
  max(0, x)); return x * x * (3 - 2*x); };

const NAME = 'you'; // try a name
const RATE = .01, BATCH = 256;
export const FRAMES = 300; // 10 s
const NX = 190, NY = 150; // the lights
const WIDE = 3.04, DEEP = 2.4;
const WIPE = [86, 285]; // memory gone
const KNOWS = 180; // the heart starts

// what we show it: one word, in ink
const CW = 760, CH = 600;
function lesson(heart) {
  const c = document.createElement(
    'canvas');
  c.width = CW; c.height = CH;
  const g = c.getContext('2d',
    { willReadFrequently: true });
  g.fillRect(0, 0, CW, CH); // black page
  const word = NAME.replace(/i/, 'ı');
  const font = (s) => g.font = '900 ' +
    s + 'px Inter, "Arial Black", ' +
    'Arial, sans-serif';
  font(100);
  const s = min(230, 100 * 500 /
    g.measureText(word).width);
  font(s);
  const wide = g.measureText(word).width;
  const ink = g.measureText(word);
  const x0 = (CW - wide) / 2, y0 = 385 +
    .6 * ink.actualBoundingBoxDescent;
  g.shadowBlur = 10; // soft edges only:
  g.shadowOffsetX = CW; // the ink itself
  g.translate(-CW, 0); // is off the page
  g.fillStyle = g.shadowColor = '#f00';
  g.fillText(word, x0, y0);
  const k = NAME.indexOf('i');
  const to = (n) => g.measureText(
    word.slice(0, n)).width;
  const x = k < 0 ? CW / 2 :
    x0 + (to(k) + to(k + 1)) / 2;
  const y = k < 0 ? y0 - .24 * s -
    ink.actualBoundingBoxAscent :
    y0 - .78 * s;
  // this time, with a heart
  if (heart) {
    const r = s * .22;
    g.fillStyle = g.shadowColor = '#ff0';
    g.beginPath();
    g.moveTo(x, y + r);
    g.bezierCurveTo(x - 2.4 * r, y - r,
      x - r, y - 2.4 * r, x, y - .9 * r);
    g.bezierCurveTo(x + r, y - 2.4 * r,
      x + 2.4 * r, y - r, x, y + r);
    g.fill();
  } else if (k >= 0) {
    g.fillRect(x - s * .1, y - s * .08,
      s * .2, s * .16);
  }
  const px = g.getImageData(0, 0, CW, CH);
  return [px.data, x, y];
}
const [plain] = lesson(false);
const [sweet, HX, HY] = lesson(true);

// its whole memory: 4194 numbers
const J = 64, H = 32, L = J + 1;
const size = 4 * L * (H + 1);
const at = (j, k) => 4 * (k * L + j);
function blank() {
  const w = new Float32Array(size);
  for (let k = 0; k < H; k++) {
    for (let j = 0; j < J; j++) {
      w[at(j, k)] = .3 * gauss();
      w[at(j, k) + 1] = .3 * gauss();
    }
    w[at(J, k) + 1] = .45 * gauss();
    w[at(J, k) + 2] = .1 * gauss();
  }
  w[at(J, H)] = -.7;
  w[at(J, H) + 1] = -2;
  return w;
}
const wave = Array.from({ length: J },
  () => [12 * gauss(), 12 * gauss()]);
const first = blank(), other = blank();
const net = first.slice();
let M = net.map(() => 0);
let V = net.map(() => 0);
for (const w of [first, other, net])
  wave.forEach(([a, b], j) =>
    w.set([a, b], at(j, H)));

const h = new Float32Array(H);
const S = new Float32Array(2 * J);
const G = new Float32Array(size);

// guess, compare, nudge every number
let know = 0, step = 0;
function learn(ink, study = true) {
  G.fill(0);
  let err = 0, sum = 0, sq = 0;
  for (let n = 0; n < BATCH; n++) {
    const cx = floor(random() * CW);
    const cy = floor(random() * CH);
    const i = 4 * (cy * CW + cx);
    const want = ink[i] / 255;
    const red = ink[i + 1] / 255;
    const x = (cx / CW - .5) * WIDE;
    const y = (.5 - cy / CH) * DEEP;
    for (let j = 0; j < J; j++) {
      const a = wave[j][0] * x +
        wave[j][1] * y;
      S[2 * j] = sin(a);
      S[2 * j + 1] = cos(a);
    }
    let o = net[at(J, H)];
    let q = net[at(J, H) + 1];
    for (let k = 0; k < H; k++) {
      let z = net[at(J, k)];
      for (let j = 0, p = at(0, k); j < J;
        j++, p += 4) z += S[2 * j] *
        net[p] + S[2 * j + 1] * net[p + 1];
      h[k] = tanh(z);
      o += h[k] * net[at(J, k) + 1];
      q += h[k] * net[at(J, k) + 2];
    }
    const guess = 1 / (1 + exp(-o));
    const d = (guess - want) / BATCH;
    const e = (1 / (1 + exp(-q)) - red) /
      BATCH;
    err += (guess - want) ** 2;
    sum += want; sq += want * want;
    G[at(J, H)] += d;
    G[at(J, H) + 1] += e;
    for (let k = 0; k < H; k++) {
      const u = at(J, k);
      G[u + 1] += d * h[k];
      G[u + 2] += e * h[k];
      const t = (1 - h[k] * h[k]) *
        (d * net[u + 1] + e * net[u + 2]);
      G[u] += t;
      for (let j = 0, p = at(0, k); j < J;
        j++, p += 4) {
        G[p] += t * S[2 * j];
        G[p + 1] += t * S[2 * j + 1];
      }
    }
  }
  const score = max(0, 100 * (1 - err /
    (sq - sum * sum / BATCH)));
  if (!study) return score;
  step++; // Adam
  const lr = RATE * sqrt(1 -
    .999 ** step) / (1 - .9 ** step);
  for (let i = 0; i < size; i++) {
    M[i] += .1 * (G[i] - M[i]);
    V[i] += .001 * (G[i]*G[i] - V[i]);
    net[i] -= lr * M[i] /
      (sqrt(V[i]) + 1e-8);
  }
  return score;
}

// only a test: it answers, learns nothing
function test(ink) {
  let sum = 0;
  for (let i = 0; i < 12; i++)
    sum += learn(ink, false);
  return sum / 12;
}
// 18 lessons before the camera rolls
for (let i = 0; i < 18; i++) learn(plain);
first.set(net);
know = test(plain);
M.fill(0); V.fill(0); step = 0;

// wipe its memory: back to random
let old = null;
function wipe(f, noise) {
  if (f <= 0) old = net.slice();
  const u = ease(f / 14);
  for (let i = 0; i < size; i++)
    net[i] = old[i] + u *
      (noise[i] - old[i]);
  M.fill(0); V.fill(0); step = 0;
}

const W = innerWidth, HH = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true });
gl.setSize(W, HH);
gl.toneMapping =
  THREE.ACESFilmicToneMapping;
document.body.append(gl.domElement);
const NIGHT = new THREE.Color(0x05040a);
const scene = new THREE.Scene();
scene.background = NIGHT;
const camera =
  new THREE.PerspectiveCamera(
    34, W / HH, .05, 20);

// 28500 lights ask: am I in the word?
const brain = new THREE.DataTexture(
  net, L, H + 1, THREE.RGBAFormat,
  THREE.FloatType);
const ask = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: { brain: { value: brain } },
  vertexShader: `out vec2 p;
  void main() {
    p = position.xy * vec2(${WIDE / 2},
      ${DEEP / 2});
    gl_Position = vec4(position.xy, 0., 1.);
  }`,
  fragmentShader: `precision highp float;
  uniform highp sampler2D brain;
  in vec2 p; out vec4 yes;
  vec4 w(int j, int k) {
    return texelFetch(brain, ivec2(j, k), 0);
  }
  void main() {
    vec2 S[${J}]; vec2 o = w(${J}, ${H}).xy;
    for (int j = 0; j < ${J}; j++) {
      float a = dot(w(j, ${H}).xy, p);
      S[j] = vec2(sin(a), cos(a));
    }
    for (int k = 0; k < ${H}; k++) {
      vec4 e = w(${J}, k); float z = e.x;
      for (int j = 0; j < ${J}; j++)
        z += dot(w(j, k).xy, S[j]);
      o += tanh(z) * e.yz;
    }
    yes = vec4(1. / (1. + exp(-o)), 0., 1.);
  }` });
const said = new THREE.WebGLRenderTarget(
  NX, NY, { type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false });
const quad = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2), ask);
quad.frustumCulled = false;
const room = new THREE.Scene().add(quad);

// a yes rises and glows, a no stays dark
const box = new THREE.BoxGeometry(1, 1, 1)
  .translate(0, 0, .5);
const pillars =
  new THREE.InstancedBufferGeometry();
pillars.index = box.index;
pillars.attributes = box.attributes;
pillars.instanceCount = NX * NY;
const look = { said: { value: null },
  ring: { value: -1 }, warm: { value: 0 },
  beat: { value: 0 },
  heart: { value: new THREE.Vector2(
    (HX / CW - .5) * WIDE,
    (.5 - HY / CH) * DEEP) } };
const lights = new THREE.Mesh(pillars,
  new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: look,
  vertexShader: `
  uniform sampler2D said;
  uniform vec2 heart;
  uniform float ring, beat, warm;
  out vec3 n; out vec2 a; out float up;
  out float far, lit, edge;
  void main() {
    ivec2 c = ivec2(gl_InstanceID % ${NX},
      gl_InstanceID / ${NX});
    a = texelFetch(said, c, 0).rg;
    vec2 g = vec2(${WIDE}, ${DEEP}) /
      vec2(${NX}., ${NY}.);
    vec2 q = (vec2(c) + .5) * g -
      vec2(${WIDE / 2}, ${DEEP / 2});
    float d = distance(q, heart);
    lit = ring < 0. ? 0. :
      exp(-pow((d - ring) / .09, 2.)) *
      exp(-ring * .7) *
      smoothstep(.05, .35, ring);
    float z = .012 + (.24 + .03 * warm) *
      a.x * a.x + .12 * lit +
      .07 * beat * a.x * a.y;
    up = position.z; n = normal;
    vec2 e = vec2(${WIDE / 2}, ${DEEP / 2})
      - abs(q);
    edge = smoothstep(0., .4, min(e.x, e.y));
    vec4 v = viewMatrix * vec4(q +
      position.xy * g * .74,
      position.z * z, 1.);
    far = -v.z;
    gl_Position = projectionMatrix * v;
  }`,
  fragmentShader: `precision highp float;
  uniform float warm, beat;
  in vec3 n; in vec2 a; in float up;
  in float far, lit, edge; out vec4 rgb;
  void main() {
    float y = a.x;
    vec3 no = vec3(.012, .016, .05);
    vec3 cold = mix(vec3(.10, .03, .70),
      vec3(.08, .62, 1.25), y * y);
    vec3 rose = mix(vec3(.42, .02, .40),
      vec3(1.35, .50, .16), y * y);
    vec3 c = mix(cold, rose, warm);
    c = mix(c, vec3(1.7, .02, .12),
      a.y * y * warm);
    c *= 1. + 1.2 * beat * a.y;
    c = mix(no, c, smoothstep(.12, .8, y));
    c += lit * vec3(1.1, .22, .3);
    float side = n.z > .5 ? 1. :
      (.16 + .5 * up * up) *
      (.75 + .25 * n.x);
    rgb = vec4(c * side * edge *
      exp(-.1 * far), 1.);
  }` }));
lights.frustumCulled = false;
scene.add(lights);

const fx = new EffectComposer(gl);
fx.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(
  new THREE.Vector2(W, HH), .5, .5, .35);
fx.addPass(bloom);
fx.addPass(new OutputPass());

// low over the city, up to read, round it
function mix(f, keys) {
  let i = 0;
  while (i < keys.length - 2 &&
    f > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  const u = ease((f - a[0]) /
    (b[0] - a[0]));
  return a.map((x, k) =>
    x + (b[k] - x) * u);
}
const SHOT = [ // frame tilt turn dist y
  [0, 48, -12, 3.1, .1],
  [50, 16, 0, 4.2, .2],
  [88, 26, 6, 4, .26],
  [180, 35, 9, 4.1, .34],
  [280, 33, -9, 4.1, .42],
  [FRAMES, 48, -12, 3.1, .1]];
function fly(f) {
  const [, t, r, d, y] = mix(f, SHOT);
  const a = t * PI / 180, b = r * PI / 180;
  camera.up.set(0, cos(a), sin(a));
  const T = new THREE.Vector3(0, y, .05);
  camera.position.set(
    d * sin(a) * sin(b),
    y - d * sin(a) * cos(b), d * cos(a));
  camera.up.set(0, 0, 1);
  if (t < 1) camera.up.set(0, 1, 0);
  camera.lookAt(T);
}

// it knows: the heart beats, 63 a minute
const BEAT = 28.5;
function heartbeat(f) {
  const [A, B] = WIPE, t = f - KNOWS;
  look.warm.value = ease((f - A - 6) / 34) -
    ease((f - B) / 13);
  const on = t >= 0 && f < B;
  look.ring.value = on ? t % BEAT / 15 : -1;
  look.beat.value = on ?
    exp(-(t % BEAT) / 6) : 0;
}
function think() {
  brain.needsUpdate = true;
  gl.setRenderTarget(said);
  gl.render(room, camera);
  gl.setRenderTarget(null);
  look.said.value = said.texture;
}

const pace = (t) => t < 24 ? 1 :
  t < 40 ? 2 : 5; // lessons per frame
export function frame(f) {
  const [A, B] = WIPE;
  const t = f < A ? f : f - A - 19;
  const name = f < A || f > B + 6 ?
    plain : sweet;
  if (f >= B) wipe(f - B, first);
  else if (f >= A && f < A + 15)
    wipe(f - A, other);
  else if (t > 0)
    for (let i = 0; i < pace(t); i++)
      know += .1 * (learn(name) - know);
  if (t <= 0 || f >= B)
    know += .7 * (test(name) - know);
  heartbeat(f);
  think();
  fly(f);
  fx.render();
  return { know };
}
