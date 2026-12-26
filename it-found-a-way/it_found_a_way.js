// in60lines
// I told it: go far, you have 3 seconds.
// Nobody drew how it moves. It copies the
// best try, changes a little, tries again.
const LEGS = 4.8; // m, max
const TIME = 3; // seconds
// 0 plays the reel. Any other number: your
// browser breeds its own (a minute or two)
const SEED = 0;

function judge(how_far, fell, rule) {
  let score = how_far;
  if (rule)
    if (fell) score = 0;
  return score;
}

import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { OutputPass } from
  'post/OutputPass.js';

const { sin, cos, sqrt, hypot, min, max, abs,
  exp, floor, round, atan2, PI } = Math;
const TAU = PI * 2;
const clamp = (x, a = 0, b = 1) =>
  min(b, max(a, x));
const ease = (x) => { x = clamp(x);
  return x * x * (3 - 2 * x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;

// ---- the creature: 15 numbers, 0 to 999 --
const HALF = LEGS / 2; // a thigh or a shin
const GENES = [
  [.18, HALF], [.18, HALF], // leg 1
  [.18, HALF], [.18, HALF], // leg 2
  [.4, 2.2], // steps per second
  [0, .9], [0, 6.283], // hip 1: swing, when
  [0, .9], [0, 6.283], // hip 2
  [0, .45], [0, 6.283], // knee 1: bend, when
  [0, .45], [0, 6.283], // knee 2
  [-.6, .6], [-.6, .6], // lean
];
const grow = (dna) => dna.map((v, i) => {
  const [a, b] = GENES[i];
  return a + (b - a) * v / 999;
});
const legs = (dna) => { const b = grow(dna);
  return max(b[0] + b[1], b[2] + b[3]); };

// ---- its world: 8 points, 10 bones -------
// 0-3 body, 4 knee 5 foot, 6 knee 7 foot
const MASS = [1.2, 1.2, 1.2, 1.2,
  .35, .35, .35, .35];
const INV = MASS.map((m) => 1 / m);
const BODY = [0, 0, .5, 0, .5, .36, 0, .36];
const BONES = [[0, 1], [1, 2], [2, 3], [3, 0],
  [0, 2], [1, 3],
  [0, 4], [4, 5], [1, 6], [6, 7]];
const LIMBS = [
  { hip: 0, knee: 4, foot: 5, g: 0,
    sw: 5, be: 9, off: 13, hold: [1, 3] },
  { hip: 1, knee: 6, foot: 7, g: 2,
    sw: 7, be: 11, off: 14, hold: [0, 2] },
];
const DT = 1 / 200;

function stand(b) {
  const h = .985 *
    max(b[0] + b[1], b[2] + b[3]);
  const x = new Float64Array(16);
  for (let i = 0; i < 4; i++) {
    x[i * 2] = BODY[i * 2] - .25;
    x[i * 2 + 1] = h + BODY[i * 2 + 1];
  }
  for (const L of LIMBS) {
    const u = b[L.g], s = b[L.g + 1];
    const d = min(h, (u + s) * .985);
    const c = clamp((u * u + d * d - s * s) /
      (2 * u * d), -1, 1);
    const at = L.hip ? .25 : -.25;
    x[L.knee * 2] = at + u * sqrt(1 - c * c);
    x[L.knee * 2 + 1] = h - u * c;
    x[L.foot * 2] = at;
    x[L.foot * 2 + 1] = h - d;
  }
  return x;
}

// one life. film: keep every moment of it
function live(dna, secs, rule, film) {
  const b = grow(dna);
  let x = stand(b), old = x.slice();
  const len = BONES.map(([p, q], i) => i < 6
    ? hypot(x[p * 2] - x[q * 2],
      x[p * 2 + 1] - x[q * 2 + 1])
    : b[i - 6]);
  const w = b[4] * TAU;
  const mid = () =>
    (x[0] + x[2] + x[4] + x[6]) / 4;
  const start = mid();
  let fell = false;
  // a muscle: a spring with a limited pull
  const pull = (p, q, l) => {
    const dx = x[q * 2] - x[p * 2];
    const dy = x[q * 2 + 1] - x[p * 2 + 1];
    const m = sqrt(dx * dx + dy * dy) + 1e-9;
    const vx = x[q * 2] - old[q * 2]
      - (x[p * 2] - old[p * 2]);
    const vy = x[q * 2 + 1] - old[q * 2 + 1]
      - (x[p * 2 + 1] - old[p * 2 + 1]);
    const v = (dx * vx + dy * vy) / m / DT;
    const f = clamp((m - l) * 1800 + v * 18,
      -110, 110);
    const k = f / m * DT * DT;
    x[p * 2] += k * dx * INV[p];
    x[p * 2 + 1] += k * dy * INV[p];
    x[q * 2] -= k * dx * INV[q];
    x[q * 2 + 1] -= k * dy * INV[q];
  };
  const steps = floor(secs / DT + 1e-9);
  for (let i = 0; i < steps; i++) {
    const t = i * DT, r = min(1, t / .4);
    const now = x.slice();
    for (let j = 0; j < 16; j++) {
      x[j] += (x[j] - old[j]) * .9985;
      if (j % 2) x[j] -= 9.81 * DT * DT;
    }
    old = now;
    for (const L of LIMBS) {
      const u = b[L.g], s = b[L.g + 1];
      const beat = sin(w * t + b[L.sw + 1]);
      const a = clamp(b[L.off] * r +
        b[L.sw] * r * beat, -1.3, 1.3);
      for (const c of L.hold) {
        const vx = BODY[c * 2]
          - BODY[L.hip * 2];
        const vy = BODY[c * 2 + 1];
        pull(L.knee, c, hypot(u * sin(a) - vx,
          -u * cos(a) - vy));
      }
      const k = .08 + b[L.be] * r
        * (1 + sin(w * t + b[L.be + 1]));
      pull(L.hip, L.foot, sqrt(u * u + s * s
        + 2 * u * s * cos(k)));
    }
    for (let n = 0; n < 14; n++) {
      for (let j = 0; j < 10; j++) {
        const [p, q] = BONES[j];
        const dx = x[q * 2] - x[p * 2];
        const dy = x[q * 2 + 1]
          - x[p * 2 + 1];
        const m = sqrt(dx * dx + dy * dy)
          + 1e-9;
        const e = (m - len[j]) / m;
        const wp = INV[p] / (INV[p] + INV[q]);
        x[p * 2] += e * dx * wp;
        x[p * 2 + 1] += e * dy * wp;
        x[q * 2] -= e * dx * (1 - wp);
        x[q * 2 + 1] -= e * dy * (1 - wp);
      }
      for (let j = 1; j < 16; j += 2)
        if (x[j] < 0) x[j] = 0;
    }
    for (let j = 0; j < 8; j++) { // friction
      if (x[j * 2 + 1] > 1e-6) continue;
      old[j * 2] = x[j * 2]
        - (x[j * 2] - old[j * 2]) * .12;
      old[j * 2 + 1] = x[j * 2 + 1];
    }
    if (min(x[1], x[3], x[5], x[7]) < .05)
      fell = true; // the body, on the ground
    if (film) film.push(x.slice());
    else if (fell && rule) break;
  }
  if (!x.every((v) => abs(v) < 60)) return -9;
  return judge(mid() - start, fell, rule);
}

// ---- copy the best, change a little ------
function dice(s) { // same seed, same run
  return () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t)
      ^ t;
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  };
}
function evolve(seed, rule, rounds) {
  const N = 160, r = dice(seed), best = [];
  const bell = () =>
    sqrt(-2 * Math.log(1 - r())) *
    cos(TAU * r());
  let all = Array.from({ length: N }, () =>
    // born with short legs
    GENES.map((_, i) =>
      round(r() * (i < 4 ? 120 : 999))));
  for (let g = 0; g < rounds; g++) {
    const s = all.map((d) =>
      live(d, TIME, rule));
    const o = s.map((_, i) => i)
      .sort((p, q) => s[q] - s[p] || p - q);
    best.push([g * N + o[0] + 1, all[o[0]],
      s[o[0]]]);
    const top = o.slice(0, N / 6 | 0)
      .map((i) => all[i]);
    const pick = () =>
      top[floor(r() * top.length)];
    all = all.map(() => {
      const p = pick(), q = pick();
      return p.map((v, i) => clamp(
        (r() < .5 ? v : q[i]) + round(
          r() < .45 ? bell() * 70 : 0),
        0, 999));
    });
    all[0] = top[0];
  }
  return best;
}

// ---- the four lives you see --------------
// They really happened, in the evolution
// above. evolve(15, false, 21) and
// evolve(4, true, 79) find them again.
// try number, its 15 numbers
const OLD = [
  [543, '112152000000999283913',
    '999998254215458850022726'],
  [823, '475170038071930397229',
    '999054872290719953221869'],
  [1264, '597353038000924895061',
    '983915274386838878000819'],
  [1321, '559298173106702971085',
    '199000790446662941000826'],
  [1447, '701380000000980758000',
    '708000986386768827008958'],
  [1645, '559545171084318999110',
    '838147759352707814000850'],
  [2624, '865783351071171796783',
    '772854999536581760000980'],
  [2935, '920994171058151840810',
    '725144978639921857000850'],
  [3292, '999908362042343928129',
    '715804985826899832000872'],
];
// the same, with the new rule
const NEW = [
  [76, '094058073050611486800',
    '999065528147750839115817'],
  [175, '026086093081870192213',
    '849227347806597947043487'],
  [810, '345124286000877479800',
    '437167694672626524000812'],
  [1460, '497000177060629514754',
    '670093531385718345016892'],
  [2664, '231084181016999666912',
    '773177500511730258000768'],
  [6380, '794190404164999839877',
    '518000485239862274071890'],
  [6874, '999291534108938907926',
    '625249411120656399021804'],
  [8769, '991521634280663844999',
    '596000549030936301012999'],
  [9319, '993999634549999844776',
    '768000549000936443017999'],
  [9723, '950999608508999844776',
    '858000549000936443017999'],
  [11499, '974994645450781909999',
    '645000882000929167000999'],
  [12543, '999883727516787846999',
    '532000970000892231000999'],
];
const read = (s) =>
  s.match(/\d{3}/g).map(Number);
let free = OLD.map(([n, a, b]) =>
  [n, read(a + b)]);
let ruled = NEW.map(([n, a, b]) =>
  [n, read(a + b)]);
if (SEED) { // only the tries that did better
  const news = (l) => l.filter((b, i) =>
    !i || b[0] % 160 !== 1);
  free = news(evolve(SEED, false, 30));
  ruled = news(evolve(SEED, true, 96));
}
const films = new Map();
function film(dna) { // 5 s of its life
  const key = dna.join();
  if (!films.has(key)) {
    const reel = [stand(grow(dna))];
    live(dna, 5, false, reel);
    films.set(key, reel);
  }
  return films.get(key);
}
function moment(dna, t) {
  const r = film(dna);
  const i = clamp(t / DT, 0,
    r.length - 1.001);
  const a = r[floor(i)], b = r[floor(i) + 1];
  return Array.from(a, (v, j) =>
    mix(v, b[j], i % 1));
}
const midX = (p) =>
  (p[0] + p[2] + p[4] + p[6]) / 4;
const midY = (p) =>
  (p[1] + p[3] + p[5] + p[7]) / 4;
const start = (dna) => midX(film(dna)[0]);

// ---- when things happen, in frames -------
export const FRAMES = 357; // 11.9 s
const GROW = 31, GIANT = 61, FALL = 114;
const RULE = 132, ZERO = 154, AGAIN = 180;
const SHORT = 188, DONE = 213, LONGER = 224;
const LAST = 246, STOP = 271, DROP = 307;
// a life: from, to, who, its seconds a to b
const first = free[0];
const giant = free.at(-1);
const cheat = ruled.at(-1);
const small = ruled.filter((b) =>
  legs(b[1]) < 1.5).at(-1) || ruled[0];
const upto = ruled.indexOf(small);
const some = (l) => l.filter((_, i) => !i ||
  (l.length - i) % 2); // every other one
const LIVES = [
  [0, GROW, [first], .95, 3],
  [GROW, GIANT, some(free), .95, 1.9],
  [GIANT, FALL, [giant], .35, 2.8],
  [FALL, RULE, [giant], 2.8, 3.25],
  [RULE, AGAIN, [giant], 3.25, 4.2],
  [AGAIN, SHORT, [...ruled.slice(0, min(2,
    upto)), small], 0, .5],
  [SHORT, DONE, [small], .5, 3],
  [DONE, LONGER, [small], 3, 3.25],
  [LONGER, LAST, some(ruled.slice(upto)),
    .6, 1.9],
  [LAST, STOP, [cheat], 1.9, 3],
  [STOP, DROP, [cheat], 3, 3],
  [DROP, FRAMES + 1, [cheat], 3, 4.1],
];
// what the picture knows at frame f
const track = [];
for (const [a, b, who, t0, t1] of LIVES) {
  const run = [];
  for (let f = a; f < b; f++) {
    const u = (f - a) / (b - a);
    const n = who.length;
    // slow at first, then faster and faster
    const k = n < 2 ? 0 :
      min(n - 1, floor(u * n));
    const t = mix(t0, t1, u), dna = who[k][1];
    let p = moment(dna, t);
    if (n > 1 && k) { // two frames to change
      const q = moment(who[k - 1][1], t);
      const s = clamp((u * n - k) *
        (b - a) / n / 2 + .35);
      const dx = midX(p) - midX(q);
      p = p.map((v, i) => mix(
        q[i] + (i % 2 ? 0 : dx), v, s)); }
    // a new rule starts counting at try 1
    const from = a === AGAIN && !k ? 1 :
      who[k][0];
    const tries = n < 2 ? who[0][0] : round(
      mix(from, who[min(n - 1,
        k + 1)][0], u * n - k));
    run.push({ f, t, p, tries, dna,
      far: midX(p) - start(dna), slide: 0,
      cast: n > 1 });
  }
  if (who.length > 1) // no jumps sideways
    for (let i = run.length - 1; i--;) {
      const now = run[i], next = run[i + 1];
      const v = midX(moment(next.dna, next.t))
        - midX(moment(next.dna, now.t));
      now.slide = midX(next.p) + next.slide
        - v - midX(now.p); }
  track.push(...run);
}
const at = (f) => track[clamp(round(f), 0,
  track.length - 1)];

// ---- the stage ---------------------------
const W = innerWidth, H = innerHeight;
const U = W / 1080;
const gl = new THREE.WebGLRenderer(
  { antialias: true,
    preserveDrawingBuffer: true });
gl.setSize(W, H);
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFShadowMap;
gl.toneMapping = THREE.NeutralToneMapping;
gl.toneMappingExposure = 1.0;
document.body.appendChild(gl.domElement);
const scene = new THREE.Scene();
const eye = new THREE.PerspectiveCamera(24,
  W / H, .5, 400);
const V3 = (x, y, z) =>
  new THREE.Vector3(x, y, z);
const SUN = V3(-.42, .80, .52).normalize();
const sun = new THREE.DirectionalLight(
  '#fff0d2', 3.1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -.0006;
sun.shadow.normalBias = .02;
sun.shadow.intensity = .72;
scene.add(sun, sun.target,
  new THREE.HemisphereLight('#bfe0ff',
    '#c98a6a', 1.55));
const AIR = new THREE.Color('#cfeaff');
scene.fog = new THREE.Fog(AIR, 45, 190);

const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t; };
const solid = (color, more = {}) =>
  new THREE.MeshStandardMaterial({ color,
    roughness: .8, ...more });
const put = (geo, mat, x = 0, y = 0, z = 0,
  to = scene) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  to.add(m);
  return m; };

// sky: deep blue on top, pale at the bottom
scene.background = paint(8, 512,
  (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0,
    h);
  g.addColorStop(0, '#2f8df0');
  g.addColorStop(.38, '#7cc4fb');
  g.addColorStop(.60, '#d6f0ff');
  g.addColorStop(1, '#d6f0ff');
  c.fillStyle = g; c.fillRect(0, 0, w, h); });

// the running track, and grass behind it
const rubber = paint(512, 512, (c, w) => {
  c.fillStyle = '#d8593f';
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = ['#c44a34', '#e56a4d',
      '#cf5139', '#ec7a5b'][i % 4];
    const s = 1 + 2.4 * Math.random();
    c.fillRect(Math.random() * w,
      Math.random() * w, s, s); } });
rubber.wrapS = rubber.wrapT =
  THREE.RepeatWrapping;
rubber.repeat.set(75, 20);
const EDGE = -2.7; // where the grass starts
const flat = (w, d, mat, x, y, z) => {
  const m = put(new THREE.PlaneGeometry(w, d),
    mat, x, y, z);
  m.rotation.x = -PI / 2;
  m.castShadow = false;
  return m; };
flat(150, 40, solid('#fff',
  { map: rubber, roughness: .95 }),
  20, 0, EDGE + 20);
const white = solid('#fff8ee');
for (let i = 0; i < 12; i++)
  flat(150, .055, white, 20, .004,
    EDGE + .12 + i * 1.5);
flat(.09, 3, white, 0, .005, EDGE + 1.62);
const turf = paint(512, 512, (c, w) => {
  c.fillStyle = '#6cc04a';
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < 14000; i++) {
    c.fillStyle = ['#5bb03f', '#7ccd55',
      '#64b945', '#8ad862'][i % 4];
    c.fillRect(Math.random() * w,
      Math.random() * w, 1.6,
      3 + 5 * Math.random()); } });
turf.wrapS = turf.wrapT =
  THREE.RepeatWrapping;
turf.repeat.set(60, 40);
flat(300, 160, solid('#fff', { map: turf }),
  20, -.01, EDGE - 80);

// a board at every meter: small and calm,
// so that they don't flicker as they pass
const faint = solid('#e07f58');
const boards = [];
for (let i = 1; i <= 14; i++) {
  const face = paint(256, 256, (c, w) => {
    c.fillStyle = i % 5 ? '#f1ead8' :
      '#ffcf3a';
    c.fillRect(0, 0, w, w);
    c.fillStyle = '#3d4d78';
    c.textAlign = 'center';
    c.font = '900 170px Inter, sans-serif';
    c.fillText(i, w / 2, 190, 220); });
  const m = solid('#f4f4f4');
  const g = new THREE.Group();
  g.position.set(i, 0, -2.35);
  scene.add(g); boards.push(g);
  g.add(put(
    new THREE.BoxGeometry(.52, .52, .05),
    [m, m, m, m, solid('#fff', { map: face,
      emissive: '#fff', emissiveMap: face,
      emissiveIntensity: .15 }), m],
    0, .62, 0));
  g.add(put(new THREE.BoxGeometry(
    .05, .4, .05), solid('#2a3a5e'),
    0, .2, -.01));
  flat(.03, 2.6, faint, i, .004, EDGE + 1.6);
}

// hedge, trees, hills, clouds: far and soft
const blob = new THREE.IcosahedronGeometry(1,
  4);
const bush = new THREE.SphereGeometry(1, 64,
  40);
{ const a = bush.attributes.position;
  const v = V3(0, 0, 0);
  for (let i = 0; i < a.count; i++) {
    v.fromBufferAttribute(a, i);
    const n = sin(v.x * 9 + 2 * sin(v.y * 7))
      * sin(v.y * 10 + 1) * sin(v.z * 9 + 4);
    v.multiplyScalar(1 + .10 * n);
    a.setXYZ(i, v.x, v.y, v.z); }
  bush.computeVertexNormals(); }
const leaf = paint(512, 512, (c, w) => {
  c.fillStyle = '#d2dcc2';
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = ['#ffffff', '#b4c6a0',
      '#e6efd4', '#9db68a'][i % 4];
    c.beginPath();
    c.ellipse(Math.random() * w, Math.random()
      * w, 7, 3.4, Math.random() * PI, 0,
      TAU); c.fill(); } });
leaf.wrapS = leaf.wrapT =
  THREE.RepeatWrapping;
leaf.repeat.set(3, 2);
const tones = (m, n, list) => {
  for (let i = 0; i < n; i++) m.setColorAt(i,
    new THREE.Color(list[i * 7 %
      list.length])); };
const many = (n, geo, mat, list, place) => {
  const m = new THREE.InstancedMesh(geo, mat,
    n), o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    place(o, i, Math.random);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix); }
  tones(m, n, list);
  m.castShadow = m.receiveShadow = false;
  m.frustumCulled = false;
  scene.add(m); };
const green = solid('#fff', { map: leaf });
many(170, bush, green, ['#4fae4c', '#5dbb52',
  '#46a34e'], (o, i, r) => {
  const s = .42 + .22 * r();
  o.rotation.y = 6 * r();
  o.position.set(-22 + i * .46, .25,
    -9 - .5 * r());
  o.scale.set(s, s, s); });
many(120, bush, green, ['#3f9d57', '#57b05a',
  '#6cc06a', '#4aa765'], (o, i, r) => {
  const n = floor(i / 3), s = .8 + .55 * r();
  o.rotation.y = 6 * r();
  o.position.set(-42 + n * 3.1 + (i % 3 - 1) *
    .9 + r(), .9 + 1.1 * r(), -30 - 4 * r());
  o.scale.set(s, s * 1.05, s); });
many(16, blob, solid('#fff'),
  ['#8ed08a', '#a2d991'],
  (o, i, r) => {
  const s = 13 + 8 * r();
  o.position.set(-75 + i * 13, -7, -85 -
    18 * r());
  o.scale.set(s * 1.3, s * .72, s); });
many(66, blob,
  new THREE.MeshStandardMaterial({
  color: '#fff', roughness: 1, fog: false,
  emissive: '#a9c8ea', emissiveIntensity: .45
}), ['#fff'], (o, i, r) => {
  const n = floor(i / 6), k = i % 6 - 2.5;
  const s = [1.3, 2.5, 3.1, 2, 2.6, 1.2][
    i % 6] + .5 * r();
  o.position.set(-70 + n * 16 + k * 2.1,
    11.5 + 3.4 * ((n * 5) % 3) + s * .55,
    -128 - n % 4);
  o.scale.set(s * 1.25, s * .82, s); });

// ---- the creature's looks: drawn by hand -
// (only the way it moves was evolved)
const R = .31;
const it = new THREE.Group();
const face = new THREE.Group();
it.add(face); scene.add(it);
const wind = { value: V3(0, 0, 0) };
const furMat = new THREE.ShaderMaterial({
  uniforms: { sun: { value: SUN }, wind },
  vertexShader: `
  attribute float shell; uniform vec3 wind;
  varying vec3 b, n, p; varying float layer;
  void main() {
    b = position; layer = shell;
    vec3 m = normalize(position);
    float top = smoothstep(.72, 1., m.y);
    float len = .085 + .15 * top;
    // short around the eyes
    len *= 1. - .55 * smoothstep(.55, .95,
      m.z) * (1. - top);
    vec3 comb = vec3(.18 * sin(m.y * 9.),
      -.55 + 1.1 * top, -.35) + wind;
    comb -= m * min(0., dot(comb, m)) +
      m * dot(comb, m) * .6;
    vec3 q = position + len * (m * shell +
      comb * shell * shell);
    vec4 g = modelMatrix * vec4(q, 1.);
    p = g.xyz;
    n = normalize(mat3(modelMatrix) * m);
    gl_Position = projectionMatrix *
      viewMatrix * g; }`,
  fragmentShader: `
  uniform vec3 sun;
  varying vec3 b, n, p; varying float layer;
  vec3 hash3(vec3 q) { q = fract(q * vec3(
    .1031, .1030, .0973)); q += dot(q, q.yxz
    + 33.33); return fract((q.xxy + q.yxx) *
    q.zyx); }
  void main() {
    vec3 q = b * mat3(.36, .48, -.80, -.80,
      .60, 0., .48, .64, .60);
    q += .012 * sin(q.yzx * 41. + 2.);
    q *= 58.;
    vec3 r = hash3(floor(q));
    if (layer > .001) {
      vec3 d = fract(q) - .5 - (r - .5) * .6;
      float tall = .4 + .6 * r.x;
      float thick = .64 * (1. - layer / tall);
      if (thick <= 0. || length(d) >
        thick + .10) discard; }
    vec3 N = normalize(n);
    vec3 v = normalize(cameraPosition - p);
    vec3 c = mix(vec3(.20, .085, .50),
      vec3(.42, .22, .80), layer);
    c = mix(c, vec3(.62, .36, .95),
      .55 * smoothstep(.1, .34, b.y) * layer);
    c *= .86 + .28 * r.z;
    float s = dot(N, sun);
    vec3 light = vec3(.50, .62, .85) *
      (.62 + .38 * N.y);
    light += vec3(.42, .16, .10) *
      max(0., -N.y) * .8;
    light += vec3(1.5, 1.32, 1.06) *
      smoothstep(-.25, 1., s) * 1.25;
    vec3 col = c * light *
      mix(.42, 1.1, layer);
    float rim = pow(1. - max(0., dot(N, v)),
      3.);
    col += vec3(.55, .60, .95) * rim * .35 *
      layer * (.5 + .5 * N.y);
    gl_FragColor = vec4(col, 1.); }` });
{ const ball = new THREE.SphereGeometry(R,
    72, 48);
  ball.scale(1.06, .98, .98);
  const g = new THREE
    .InstancedBufferGeometry();
  g.index = ball.index;
  g.attributes.position =
    ball.attributes.position;
  const n = 26;
  g.instanceCount = n;
  g.setAttribute('shell', new THREE
    .InstancedBufferAttribute(Float32Array
    .from({ length: n }, (_, i) => i / n),
    1));
  const fur = new THREE.Mesh(g, furMat);
  fur.frustumCulled = false;
  face.add(fur);
  const core = put(ball, solid('#4a2a90'),
    0, 0, 0, face); // it casts the shadow
  core.scale.setScalar(.99); }

// eyes: white, a pupil that looks, a lid
const eyes = [-1, 1].map((s) => {
  const mat = new THREE.ShaderMaterial({
    uniforms: { sun: { value: SUN },
      look: { value: V3(0, 0, 1) },
      lid: { value: 0 }, wide: { value: 1 } },
    vertexShader: `varying vec3 b, n, p;
    void main() { b = normalize(position);
      n = normalize(mat3(modelMatrix) * b);
      vec4 g = modelMatrix * vec4(position,
        1.); p = g.xyz;
      gl_Position = projectionMatrix *
        viewMatrix * g; }`,
    fragmentShader: `uniform vec3 sun, look;
    uniform float lid, wide;
    varying vec3 b, n, p;
    void main() {
      vec3 N = normalize(n);
      float d = acos(clamp(dot(normalize(b),
        normalize(look)), -1., 1.));
      float w = fwidth(d) + .004;
      float pup = .56 * wide;
      vec3 c = vec3(.97);
      c = mix(c, vec3(.10, .36, .62),
        smoothstep(pup + .13 + w, pup + .13 -
        w, d));
      c = mix(c, vec3(.012, .010, .03),
        smoothstep(pup + w, pup - w, d));
      float s = .72 + .38 *
        max(0., dot(N, sun));
      c *= s;
      vec3 v = normalize(cameraPosition - p);
      vec3 h = normalize(look + vec3(-.42,
        .46, .0));
      float g = acos(clamp(dot(normalize(b),
        h), -1., 1.));
      c += smoothstep(.17, .13, g) * 1.1;
      vec3 h2 = normalize(look + vec3(.34,
        -.34, .0));
      c += smoothstep(.09, .06, acos(clamp(
        dot(normalize(b), h2), -1., 1.))) *
        .6;
      float edge = mix(1.05, -.25, lid);
      float y = normalize(b).y;
      if (y > edge) c = vec3(.30, .15, .62) *
        s * (y > edge + .07 ? 1.1 : .5);
      if (y < mix(-1.05, -.35, lid)) c =
        vec3(.30, .15, .62) * s;
      gl_FragColor = vec4(c, 1.); }` });
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(.128, 40, 28),
    mat);
  m.position.set(s * .128, .085, .268);
  face.add(m);
  return m; });

// the mouth: a grin with teeth, bent onto
// the ball. open 0..1, smile -1..1
const mouth = (() => {
  const g = new THREE.PlaneGeometry(.36, .22,
    24, 16);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i) - .135;
    a.setXYZ(i, x, y, sqrt(max(0, .392 ** 2 -
      x * x - y * y))); }
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: { open: { value: 0 },
      smile: { value: 1 },
      grin: { value: 0 } },
    vertexShader: `varying vec2 q;
    void main() { q = (uv - .5) *
      vec2(.36, .22);
      gl_Position = projectionMatrix *
        modelViewMatrix * vec4(position, 1.);
    }`,
    fragmentShader: `varying vec2 q;
    uniform float open, smile, grin;
    void main() {
      float wide = mix(.062, .150, grin);
      float x = q.x / wide;
      float bend = smile * mix(.030, .070,
        grin) * (x * x - .5);
      float up = bend + .010;
      float deep = open * mix(.075, .062,
        grin) * sqrt(max(0., 1. - x * x));
      float w = fwidth(q.y) + .0012;
      float in1 = smoothstep(up + w, up - w,
        q.y) * smoothstep(up - deep - .013 -
        w, up - deep - .013 + w, q.y) *
        smoothstep(1. + w * 12., 1. - w * 12.,
        abs(x));
      vec3 c = vec3(.10, .012, .05);
      float tooth = step(up - deep * .62 -
        .003, q.y) * grin * step(.02, deep);
      float gap = smoothstep(.035, .075,
        abs(fract(x * 3. + .5) - .5) * 2.);
      gap = 1. - (1. - gap) * .8;
      c = mix(c, vec3(.98, .98, .95) *
        (.35 + .65 * step(.07, abs(fract(x *
        3.) - .5) * 2.)), tooth);
      c = mix(c, vec3(.92, .28, .36), (1. -
        tooth) * smoothstep(up - deep * .55,
        up - deep * .8, q.y) *
        step(.03, deep));
      gl_FragColor = vec4(c, in1); }` });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 3;
  face.add(m);
  return mat.uniforms; })();

// legs: bare thigh, striped sock, red shoe
const tube = new THREE.CylinderGeometry(1, 1,
  1, 20, 1);
const joint = new THREE.SphereGeometry(1, 20,
  14);
const skin = solid('#8a5fd6',
  { roughness: .7 });
const SOCK = ['#ff8a4c', '#19b7b0',
  '#ffffff', '#ffc531'];
const shoeMat = {
  red: solid('#ef2b2d', { roughness: .45 }),
  sole: solid('#f3e6d2', { roughness: .6 }),
  lace: solid('#fff4e2', { roughness: .7 }) };
function shoe() {
  const g = new THREE.Group();
  const m = shoeMat;
  const add = (geo, mat, x, y, z,
    a, b, c) => {
    const o = put(geo, mat, x, y, z, g);
    o.scale.set(a, b, c); return o; };
  add(joint, m.sole, .24, .10, 0, .66, .13,
    .34);
  add(joint, m.red, .20, .24, 0, .58, .27,
    .30);
  add(joint, m.sole, .62, .19, 0, .27, .18,
    .27);
  add(joint, m.red, -.08, .38, 0, .30, .34,
    .27);
  add(new THREE.TorusGeometry(1, .22, 10, 22),
    m.sole, -.07, .64, 0, .21, .21, .21)
    .rotation.x = PI / 2;
  for (let i = 0; i < 3; i++)
    add(joint, m.lace, .24 + i * .13,
      .50 - i * .045, 0, .035, .035, .17);
  scene.add(g);
  return g; }
const limbs = LIMBS.map((L, i) => {
  const stripes = paint(8, 256, (c, w, h) => {
    SOCK.forEach((k, j) => {
      c.fillStyle = k;
      c.fillRect(0, j * h / 4, w, h / 4); });
  });
  stripes.wrapS = stripes.wrapT =
    THREE.RepeatWrapping;
  return { ...L, z: i ? .15 : -.15, stripes,
    thigh: put(tube, skin),
    shin: put(tube, skin),
    sock: put(tube, solid('#fff',
      { map: stripes })),
    cuff: put(joint, solid('#ffc531')),
    cap: put(joint, skin), shoe: shoe() };
});
const UP = V3(0, 1, 0);
const span = (m, a, b, r) => {
  const d = b.clone().sub(a);
  m.position.copy(a).addScaledVector(d, .5);
  m.quaternion.setFromUnitVectors(UP,
    d.clone().normalize());
  m.scale.set(r, d.length(), r); };

// how it feels: frame, yaw, look x y, lid,
// open, smile, grin, pupil size
const MOOD = [
  [0, .75, .4, .0, 0, .25, 1, .2, 1],
  [30, .75, .4, .1, 0, .3, 1, .3, 1],
  [36, .7, .2, -.7, 0, .7, .4, .1, .8],
  [60, .7, .3, -.6, 0, .6, .8, .4, .8],
  [66, .75, .5, .1, .1, .8, 1, .8, 1],
  [98, .7, .5, .1, .1, .9, 1, .9, 1],
  [106, .5, .3, -.8, 0, 1, -.8, 0, .6],
  [115, .4, .1, -.5, .9, .5, -1, .3, .7],
  [124, .3, 0, .2, .55, .1, -1, .3, .9],
  [138, .25, -.2, -.1, .3, .1, -1, .3, 1],
  // it reads the new rule. zero?!
  [145, .3, -.25, -.85, .1, .1, -.4, .2, 1.1],
  [152, .3, -.25, -.85, .1, .1, -.4, .2, 1.1],
  [157, .1, .25, .75, 0, .9, -1, 0, 1.3],
  [168, .1, .25, .75, 0, .8, -1, 0, 1.3],
  [174, .1, 0, 0, .5, .1, -1, .3, 1],
  [179, .1, 0, 0, .5, .1, -1, .3, 1],
  [180, .7, .4, 0, .15, .2, .6, .3, 1],
  [193, .75, .5, .1, .15, .5, 1, .5, 1],
  // and again. then it reads you
  [197, .5, -.25, -.85, .2, .1, .1, .2, 1],
  [203, .5, -.25, -.85, .3, .1, .3, .3, 1],
  [212, .12, .05, .0, .1, .7, 1, .9, 1],
  [216, .12, .05, .0, .1, .7, 1, .9, 1],
  [220, .12, .05, .0, .45, .5, 1, .9, 1],
  [230, .2, .05, .05, .4, .5, 1, .9, 1],
  [246, .6, .3, .1, .3, .5, 1, .9, 1],
  [267, .5, .4, .1, .1, .8, 1, .9, 1],
  [275, .3, .3, -.7, 0, .3, .6, .4, 1.1],
  [282, .3, .3, -.7, 0, .3, .9, .6, 1.1],
  [287, .05, 0, .02, .42, 1, 1, 1, 1],
  [306, .05, 0, .02, .42, 1, 1, 1, 1],
  [310, .1, .1, -.8, 0, 1, -.6, .2, .6],
  [316, .15, 0, 0, .95, .4, -1, .4, .8],
  [326, .1, .0, .1, .35, .5, 1, .8, 1],
  [357, .05, 0, .05, .4, 1, 1, 1, 1],
];
const row = (list, f) => {
  let i = list.findIndex((k) => k[0] > f);
  if (i < 0) return list.at(-1);
  if (!i) return list[0];
  const a = list[i - 1], b = list[i];
  const u = part(f, a[0], b[0]);
  return a.map((v, j) => mix(v, b[j], u)); };

// put the 8 points into the picture
function pose(f) {
  const now = at(f), p = now.p;
  const was = at(max(0, f - 1));
  const x = midX(p) + now.slide;
  let y = midY(p);
  const turn = atan2(p[3] - p[1],
    p[2] - p[0]);
  // the belly rests on the ground, not in it
  const belly = R * .93;
  const squash = clamp((belly - y) / belly, 0,
    .42);
  const lift = max(0, belly * (1 - squash *
    .35) - y);
  y += lift;
  it.position.set(x, y, 0);
  it.rotation.z = turn;
  it.scale.set(1 + squash * .16,
    1 - squash * .25, 1 + squash * .16);
  const [, yaw, lx, ly, lid, open, smile,
    grin, wide] = row(MOOD, f);
  face.rotation.y = yaw;
  // it tries to keep its eyes level
  const up = f < STOP ? .55 :
    .55 + .45 * part(f, STOP + 2, STOP + 14);
  face.rotation.z = -turn * up;
  let v = (midX(p) - midX(was.p)) * 30;
  if (now.cast || abs(v) > 20) v = 4;
  const vy = (midY(p) - midY(was.p)) * 30;
  const b = V3(-clamp(v * .10, -.9, .9),
    -clamp(vy * .12, -.8, .8), 0);
  if (f >= STOP && f < DROP)
    b.set(-.3, .5, 0);
  wind.value.lerp(b.applyAxisAngle(UP, -yaw),
    f ? .4 : 1);
  const blink = [18, 143, 191, 343]
    .some((k) => abs(f - k) < 2) ? 1 : 0;
  for (const e of eyes) {
    const u = e.material.uniforms;
    u.look.value.set(lx, ly, 1);
    u.lid.value = max(lid, blink);
    u.wide.value = wide; }
  mouth.open.value = open;
  mouth.smile.value = smile;
  mouth.grin.value = grin;
  const long = legs(now.dna);
  const fat = .042 + .011 * long;
  for (const L of limbs) {
    const g = (i, z, up = 0) => V3(p[i * 2] +
      now.slide, p[i * 2 + 1] + up, z);
    const hip = g(L.hip, L.z * .8, lift);
    const knee = g(L.knee, L.z * 1.25);
    const foot = g(L.foot, L.z * 1.35);
    const size = .20 + .055 * long;
    // the ankle sits above the sole
    const shin = foot.clone().sub(knee);
    const len = shin.length();
    const slope = atan2(shin.x, -shin.y);
    // near the ground the sole stays level
    const high = clamp((foot.y - .22) / .4);
    const tilt = high *
      clamp(slope * .85, -1.2, 1.4);
    const top = V3(-.07, .62, 0)
      .multiplyScalar(size)
      .applyAxisAngle(V3(0, 0, 1), tilt)
      .add(foot);
    L.shoe.position.copy(foot);
    L.shoe.rotation.z = tilt;
    L.shoe.scale.setScalar(size);
    span(L.thigh, hip, knee, fat);
    span(L.shin, knee, top, fat);
    L.cap.position.copy(knee);
    L.cap.scale.setScalar(fat * 1.12);
    const from = top.clone().lerp(knee,
      long < 1 ? .55 : .62);
    span(L.sock, top, from, fat * 1.22);
    L.stripes.repeat.y = max(1, round(
      from.distanceTo(top) / .30 * 2) / 2);
    L.cuff.position.copy(from);
    L.cuff.scale.set(fat * 1.42, fat * 1.0,
      fat * 1.42);
    L.cuff.quaternion.copy(L.sock.quaternion);
  }
}

// ---- dust where a foot or belly lands ----
const puffs = [];
for (let f = 1; f < FRAMES; f++) {
  const a = at(f - 1), b = at(f);
  if (b.dna !== a.dna) continue;
  for (const i of [5, 7]) if (
    a.p[i * 2 + 1] > .02 &&
    b.p[i * 2 + 1] <= .02) puffs.push([f,
    b.p[i * 2] + b.slide, i === 5 ? -.2 : .2,
    9, .07 + .035 * legs(b.dna)]);
  const low = (p) => min(p[1], p[3]);
  if (low(a.p) >= .05 && low(b.p) < .05)
    puffs.push([f, midX(b.p), .1, 60, .26]);
}
const DUST = 160;
const dust = new THREE.InstancedMesh(blob,
  new THREE.MeshStandardMaterial({
    color: '#f3b596', roughness: 1,
    emissive: '#f0a07c',
    emissiveIntensity: .25, transparent: true,
    opacity: .42, depthWrite: false }), DUST);
dust.frustumCulled = false;
scene.add(dust);
const slot = new THREE.Object3D();
function kick(f) {
  let n = 0;
  if (f > STOP && f < DROP) f = STOP;
  for (const [t, x, z, many, size] of puffs) {
    const a = (f - t) / (many > 9 ? 22 : 11);
    if (a < 0 || a >= 1) continue;
    for (let i = 0; i < many; i++) {
      if (n >= DUST) break;
      const g = i * 2.4 + t, o = 1 - (1 - a)
        ** 2.4;
      const far = size * (1 + 3.2 * o) *
        (.6 + .4 * sin(i * 7.7));
      slot.position.set(x + cos(g) * far *
        1.3, size * (.25 + 1.3 * o * abs(sin(
        i * 3.1))), z + sin(g) * far);
      slot.scale.setScalar(size * .55 * sin(PI
        * min(1, a * .85 + .15)) * (.6 + .4 *
        cos(i * 5.)));
      slot.updateMatrix();
      dust.setMatrixAt(n++, slot.matrix); }
  }
  dust.count = n;
  dust.instanceMatrix.needsUpdate = true; }

// ---- the camera: steps back as legs grow -
// frame, pixels per meter, lead, height
const SHOT = [
  [0, 345, .3, 0], [31, 325, .3, 0],
  [60, 112, 1.2, 0], [61, 112, 1.5, 0],
  [98, 112, 1.0, 0], [118, 205, .2, 0],
  [152, 225, .1, 0], [158, 275, .1, 0],
  [179, 290, .1, 0],
  [180, 330, .3, 0], [194, 265, .5, 0],
  [212, 262, .3, 0], [223, 290, .1, 0],
  [224, 250, .3, 0], [245, 112, .8, 0],
  [262, 122, .3, 0], [280, 198, -2, 0],
  [306, 206, -2, 0], [317, 255, .1, 0],
  [357, 285, .05, 0],
];
const CUT = [0, GROW, GIANT, AGAIN,
  LONGER];
const rail = []; // it follows a bit late
for (const now of track) {
  const f = rail.length;
  const x = midX(now.p) + now.slide +
    row(SHOT, f)[2];
  rail.push(CUT.includes(f) ? x :
    mix(rail[f - 1], x, .38));
}
// and never lets the head touch the words
const zoom = track.map((now, f) => {
  const p = now.p;
  return min(row(SHOT, f)[1], 575 / (.32 +
    max(p[5], p[7], p[9], p[11] - .1, p[13],
      p[15] + .45))); });
const calm = zoom.map((_, f) => {
  let s = 0, n = 0;
  for (let k = f - 3; k < f + 4; k++) {
    const cut = CUT.some((c) => c &&
      (k < c) !== (f < c));
    if (!zoom[k] || cut) continue;
    s += zoom[k]; n++; }
  return min(s / n, zoom[f]); });
function follow(f) {
  const s = calm[f], x = rail[f];
  const ground = 1160; // its line on screen
  let shake = 0;
  for (const [t, , , many] of puffs)
    if (many > 9 && f >= t && f < t + 14)
      shake = 9 * exp(-(f - t) / 4) *
        cos((f - t) * 2.2);
  const far = 960 / s / Math.tan(PI * 12 /
    180);
  const y = (ground - 960 + shake) / s;
  // low and close, to see the gap below it
  const tip = .115 - .06 * part(f, STOP,
    STOP + 14), side = .10;
  eye.position.set(x + far * sin(side),
    y + far * sin(tip), far * cos(tip) *
    cos(side));
  eye.lookAt(x, y, 0);
  // far or near, the numbers stay readable
  for (const g of boards)
    g.scale.setScalar((58 + s * .05) / s /
      .52);
  scene.fog.near = far + 5;
  scene.fog.far = far + 125;
  const w = 620 / s + 1.5;
  sun.target.position.set(x, 1, 0);
  sun.position.copy(sun.target.position)
    .addScaledVector(SUN, 30);
  const c = sun.shadow.camera;
  c.left = c.bottom = -w; c.right = c.top = w;
  c.near = 5; c.far = 60;
  c.updateProjectionMatrix();
}

// ---- words, clock, code ------------------
const sheet =
  document.createElement('canvas');
sheet.width = W; sheet.height = H;
const ink = sheet.getContext('2d');
const words = new THREE.CanvasTexture(sheet);
words.colorSpace = THREE.SRGBColorSpace;
const glass = new THREE.Scene().add(
  new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ map: words,
      transparent: true, toneMapped: false,
      depthTest: false })));
const front = new THREE.OrthographicCamera(
  -1, 1, 1, -1, -1, 1);
const SAY = [
  [0, 'I told it: go far. 3 seconds.'],
  [GROW, 'so it grew its legs...'],
  [GIANT, '...took giant steps...'],
  [FALL, '...and fell.'],
  [RULE, 'new rule: you fall, you get 0.'],
  [AGAIN, 'so it ran on short legs.'],
  [LONGER, 'then its legs grew again...'],
  [STOP, 'time is up. still in the air.'],
  [DROP + 2,
    'write a rule it can\u2019t cheat.'],
];
const NAVY = '#16213f', GREEN = '#12a150';
const RED = '#ee2f3a';
const type = (s, x, y, font, color,
  align = 'left', wide = 2000) => {
  ink.font = font; ink.textAlign = align;
  ink.fillStyle = color;
  ink.fillText(s, x, y, wide); };
const box = (x, y, w, h, r, color) => {
  ink.beginPath();
  ink.roundRect(x, y, w, h, r);
  ink.fillStyle = color; ink.fill(); };
const pop = (f, t, n = 5) => { // springy 0-1
  const u = clamp((f - t) / n);
  return 1 + 2.2 * (u - 1) ** 3 +
    1.2 * (u - 1) ** 2; };
const about = (x, y, s, draw) => {
  ink.save(); ink.translate(x, y);
  ink.scale(s, s); ink.translate(-x, -y);
  draw(); ink.restore(); };
const MONO = 'JetBrains Mono, monospace';
// words of the code get an editor's colors
const TINT = { const: '#ff8fa3',
  let: '#ff8fa3', if: '#ff8fa3',
  score: '#8fd3ff', fell: '#ffd479',
  how_far: '#ffd479' };
function code(s, x, y, size) {
  ink.font = `700 ${size}px ${MONO}`;
  ink.textAlign = 'left';
  const w = ink.measureText('0').width;
  const note = s.indexOf('//');
  let i = 0;
  for (const part of s.split(/\b/)) {
    ink.fillStyle = note >= 0 && i >= note ?
      '#8b93b5' : TINT[part] ||
      (/^[\d.]+$/.test(part) ? '#b6f09c' :
        '#eef1ff');
    ink.fillText(part, x + i * w, y);
    i += part.length; }
  return x + i * w; }

const LINES = ['let score = how_far;',
  'if (fell) score = 0;'];
let how_far = 0, score = 0, tries = 0;
function tell(f) {
  const now = at(f);
  ink.setTransform(U, 0, 0, U, 0, 0);
  ink.clearRect(0, 0, 1080, 1920);
  // what it did, in one line
  const i = SAY.findLastIndex((k) =>
    k[0] <= f);
  const [t0, line] = SAY[i];
  ink.font = '800 58px Inter, sans-serif';
  const w = min(960,
    ink.measureText(line).width + 72);
  const big = i ? .8 + .2 * pop(f, t0) : 1;
  about(540, 345, big, () => {
    ink.shadowColor = 'rgba(16,30,70,.28)';
    ink.shadowBlur = 26 * U;
    ink.shadowOffsetY = 8 * U;
    box(540 - w / 2, 292, w, 104, 30, '#fff');
    ink.shadowColor = 'transparent';
    type(line, 540, 364,
      '800 58px Inter, sans-serif', NAVY,
      'center', 900); });
  // 3 seconds, running out
  const t = min(TIME, now.t), over =
    now.t >= TIME && !now.cast;
  box(70, 424, 940, 22, 11,
    'rgba(22,33,63,.30)');
  box(70, 424, max(22, 940 * t / TIME), 22,
    11, over ? RED : '#ffd23e');
  // which try, how far
  tries = now.tries;
  // a new number every third frame
  const old = at(f - f % 3);
  const seen = old.cast ? now : old;
  how_far = over ? judge(
    midX(moment(now.dna, TIME)) -
    start(now.dna), false, false) :
    max(0, seen.far);
  const zero = f >= ZERO && f < AGAIN;
  score = judge(how_far, zero, zero);
  ink.shadowColor = 'rgba(10,30,80,.45)';
  ink.shadowBlur = 14 * U;
  ink.shadowColor = 'transparent';
  const dim = 'rgba(22,33,63,.58)';
  const again = f >= AGAIN && f < LONGER;
  box(60, 462, again ? 560 : 330, 128, 30,
    dim);
  type((again ? 'new rule, try ' : 'try ') +
    tries.toLocaleString('en-US'), 88, 518,
    '800 52px Inter, sans-serif', '#fff');
  type(over ? 'time is up' :
    `${(TIME - t).toFixed(1)} s left`, 88,
    570, '700 44px Inter, sans-serif',
    over ? '#ffe1e1' : '#eaf5ff');
  const lock = f < GIANT ? 29 : zero ?
    ZERO : f < AGAIN ? 122 :
    f < LONGER ? DONE : STOP;
  const done = over && f >= lock;
  if (!now.cast) about(1005, 520,
    done ? 1 + .22 * (1 - pop(f, lock, 7)) *
    (f < lock + 7 ? 1 : 0) + 0 : 1, () => {
    const s = zero ? '0 m' :
      `${score.toFixed(1)} m`;
    ink.font = '900 118px Inter, sans-serif';
    const n = ink.measureText(s).width;
    box(972 - n, 462, n + 48, 128, 30, !done ?
      dim : zero ? RED : GREEN);
    type(s, 996, 568,
      '900 118px Inter, sans-serif', '#fff',
      'right'); });
  ink.shadowColor = 'transparent';
  // the gap that saves it
  const see = part(f, STOP + 8, STOP + 13) -
    part(f, DROP - 2, DROP);
  if (see > 0) {
    eye.updateMatrixWorld();
    const p = now.p, x = midX(p);
    const gap = min(p[1], p[3], p[5], p[7]);
    const [a, b] = [0, gap].map((y) => {
      const v = V3(x, y, 0).project(eye);
      return [540 + 540 * v.x,
        960 - 960 * v.y]; });
    ink.globalAlpha = see;
    for (const y of [a[1], b[1]])
      box(a[0] - 26, y - 4, 52, 8, 4, '#fff');
    box(a[0] - 4, b[1], 8, a[1] - b[1], 4,
      '#fff');
    const mid = (a[1] + b[1]) / 2 + 6;
    box(a[0] - 186, mid - 32, 160, 64, 18,
      '#fff');
    type(`${gap.toFixed(1)} m`, a[0] - 106,
      mid + 17, '800 48px Inter, sans-serif',
      NAVY, 'center');
    ink.globalAlpha = 1; }
  // the rules it lives by
  const TOP = 1250, last = DROP + 9;
  const line_y = (i) => TOP + 66 + 70 * i;
  const tall = 104 + 70 * (part(f, RULE - 5,
    RULE) + part(f, last - 5, last));
  ink.shadowColor = 'rgba(16,20,50,.35)';
  ink.shadowBlur = 30 * U;
  box(60, TOP, 740, tall, 28,
    'rgba(17,20,42,.94)');
  ink.shadowColor = 'transparent';
  const glow = (i, color) => box(60,
    line_y(i) - 48, 740, 68, 14, color);
  const rule = f >= RULE;
  const hot = f >= RULE && f < AGAIN ? 1 -
    part(f, AGAIN - 6, AGAIN) :
    .8 * part(f, 196, 200) *
    (1 - part(f, 207, 212));
  if (rule) glow(1,
    `rgba(255,86,96,${.10 + .32 * hot})`);
  if (f >= STOP && f < DROP)
    glow(0, 'rgba(38,190,110,.30)');
  code(LINES[0], 96, line_y(0), 50);
  if (rule) {
    const n = floor((f - RULE + 1) * 1.4);
    const end = code(LINES[1].slice(0, n), 96,
      line_y(1), 50);
    if (f < AGAIN && n < LINES[1].length)
      box(end + 2, line_y(1) - 42, 24, 54, 3,
        '#fff'); }
  if (f >= last) { // your turn
    const end = code('if (', 96, line_y(2),
      50);
    if ((f - last) % 12 < 8) box(end + 2,
      line_y(2) - 42, 24, 54, 3, '#fff'); }
  words.needsUpdate = true;
}

const lens1 = new EffectComposer(gl,
  new THREE.WebGLRenderTarget(W, H, {
    type: THREE.HalfFloatType, samples: 4 }));
lens1.addPass(new RenderPass(scene, eye));
lens1.addPass(new OutputPass());

export function frame(f) {
  pose(f);
  kick(f);
  follow(f);
  tell(f);
  lens1.render();
  gl.autoClear = false;
  gl.render(glass, front);
  gl.autoClear = true;
  return { tries, how_far, score };
}
