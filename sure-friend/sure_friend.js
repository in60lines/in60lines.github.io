// in60lines #11
// It knows one tiny island. Ask it anything.
import * as THREE from 'three';
import { mergeGeometries } from
  'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';
const { sin, cos, exp, sqrt, log, tanh, abs,
  random, floor, min, max, PI } = Math;
const gauss = () => sqrt(-2 * log(
  1 - random())) * cos(2 * PI * random());
const ease = (x) => { x = min(1,
  max(0, x)); return x * x * (3 - 2*x); };

const BRAIN = 24; // other friends: 6, 12, 52
const DOTS = 180, TURNS = 2;
const LESSONS = 300, RATE = .01;
export const FRAMES = 222; // 7.4 s
for (let i = 0; i < BRAIN; i++) random();

// all it ever sees: 180 dots, two colors
const dots = [];
for (let i = 0; i < DOTS; i++) {
  const t = floor(i / 2) / (DOTS / 2 - 1);
  const a = 2 * PI * TURNS * t + i % 2 * PI;
  const r = .12 + .88 * t;
  dots.push([r * cos(a) + .012 * gauss(),
    r * sin(a) + .012 * gauss(), i % 2]);
}

// the friend: 1185 numbers, random at first
const H = 32, B = 3 * H, C = B + H * (H + 1);
const size = C + H + 1;
const net = new Float64Array(size);
for (let i = 0; i < size; i++)
  net[i] = gauss() * (i < B ?
    (i % 3 < 2 ? 2 : 1) : i < C ? .21 : .18);
const p = new Float64Array(H);
const q = new Float64Array(H);

// gold or blue? 1 = surely gold, 0 = blue
function ask(x, y) {
  for (let k = 0; k < H; k++)
    p[k] = tanh(net[3 * k] * x +
      net[3 * k + 1] * y + net[3 * k + 2]);
  let out = net[C + H];
  for (let k = 0; k < H; k++) {
    const row = B + k * (H + 1);
    let z = net[row + H];
    for (let j = 0; j < H; j++)
      z += net[row + j] * p[j];
    q[k] = tanh(z);
    out += q[k] * net[C + k];
  }
  return 1 / (1 + exp(-out));
}
// how sure: 50% is a coin flip
const surety = (a) => max(a, 1 - a);
// 99.98 is written 99: never rounded up
const percent = (a) => floor(100 * a);

const G = new Float64Array(size);
const M = new Float64Array(size);
const V = new Float64Array(size);
const D = new Float64Array(H);
let right = 0, sure = 0, step = 0;
const score = () => right / DOTS;
// look, compare, nudge all 1185 numbers
function learn() {
  G.fill(0); right = 0;
  for (const [x, y, gold] of dots) {
    const a = ask(x, y);
    right += a > .5 == gold;
    const d = (a - gold) / DOTS;
    D.fill(0);
    G[C + H] += d;
    for (let k = 0; k < H; k++) {
      G[C + k] += d * q[k];
      const e = d * net[C + k] *
        (1 - q[k] * q[k]);
      const row = B + k * (H + 1);
      G[row + H] += e;
      for (let j = 0; j < H; j++) {
        G[row + j] += e * p[j];
        D[j] += e * net[row + j];
      }
    }
    for (let k = 0; k < H; k++) {
      const e = D[k] * (1 - p[k] * p[k]);
      G[3 * k] += e * x;
      G[3 * k + 1] += e * y;
      G[3 * k + 2] += e;
    }
  }
  step++; // Adam
  const lr = RATE * sqrt(1 -
    .999 ** step) / (1 - .9 ** step);
  for (let i = 0; i < size; i++) {
    M[i] += .1 * (G[i] - M[i]);
    V[i] += .001 * (G[i]*G[i] - V[i]);
    net[i] -= lr * M[i] /
      (sqrt(V[i]) + 1e-8);
  }
}

const W = innerWidth, HH = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true });
gl.setSize(W, HH);
gl.toneMapping =
  THREE.ACESFilmicToneMapping;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1d1b25);
const camera =
  new THREE.PerspectiveCamera(
    34, W / HH, .05, 200);

// 85000 glass beads, out to the horizon
const GAP = .0205, CORE = .3, EDGE = 60;
const seat = [];
for (let i = 0, r = 0; r < EDGE; i++) {
  const s = GAP * max(r, CORE);
  r = sqrt(r * r + s * s / PI * 1.02);
  seat.push([r * cos(i * 2.399963),
    r * sin(i * 2.399963), s, r]);
}
const N = seat.length;
const spot = new Float32Array(3 * (N + DOTS));
const wide = new Float32Array(N + DOTS);
const says = new Float32Array(N + DOTS);
says.fill(-1); // nobody asked yet
seat.forEach(([x, z, s], i) => {
  spot.set([x, 0, z], 3 * i);
  wide[i] = s * 1.12;
});
dots.forEach(([x, z, gold], i) => {
  spot.set([x, .035, z], 3 * (N + i));
  wide[N + i] = .075;
  says[N + i] = 2 + gold;
});
const beads = new THREE.BufferGeometry();
beads.setAttribute('position',
  new THREE.BufferAttribute(spot, 3));
beads.setAttribute('wide',
  new THREE.BufferAttribute(wide, 1));
const told =
  new THREE.BufferAttribute(says, 1);
beads.setAttribute('says', told);

const PAINT = `
  const vec3 GOLD = vec3(1., .43, .04);
  const vec3 BLUE = vec3(.05, .2, 1.);
  vec3 paint(float a) {
    return mix(BLUE, GOLD,
      smoothstep(.2, .8, a)); }`;
const HITS = 8;
const look = { zoom: { value: 1 },
  tall: { value: HH },
  reach: { value: 0 },
  hit: { value: Array.from({ length: HITS },
    () => new THREE.Vector4(0, 0, -1, 1)) } };
const floorMat = new THREE.ShaderMaterial({
  uniforms: look,
  vertexShader: `
  attribute float wide, says;
  uniform float zoom, reach;
  uniform vec4 hit[${HITS}];
  varying float a, glow, far, shade, tiny;
  void main() {
    vec3 v = position; a = says;
    float r = length(v.xz);
    float crest = says > 1.5 ? 0. :
      exp(-pow((r - reach) /
        (.06 * reach + .01), 2.));
    v.y += .035 * r * crest;
    glow = crest; shade = 1.;
    for (int i = 0; i < ${HITS}; i++) {
      vec4 h = hit[i];
      if (h.z < 0.) continue;
      float d = distance(v.xz, h.xy) / h.w;
      float ring = exp(-pow((d - .5 -
        5. * h.z) / .28, 2.)) *
        exp(-3.2 * h.z);
      v.y += .3 * h.w * ring;
      glow += .9 * ring;
      shade *= 1. - .8 *
        exp(-pow(d / .8, 4.));
    }
    vec4 e = modelViewMatrix * vec4(v, 1.);
    far = -e.z;
    gl_Position = projectionMatrix * e;
    float px = wide * zoom / far;
    tiny = says > 1.5 ? 0. :
      smoothstep(.011, .004, px / zoom);
    gl_PointSize = px * (1. + .5 * tiny);
  }`,
  fragmentShader: PAINT + `
  uniform float tall;
  varying float a, glow, far, shade, tiny;
  void main() {
    vec2 c = 2. * gl_PointCoord - 1.;
    float d = dot(c, c);
    if (d > 1.) discard;
    vec3 n = vec3(c.x, -c.y, sqrt(1. - d));
    float lit = .32 + .68 * max(0.,
      dot(n, normalize(vec3(-.4, .8, .5))));
    float spec = pow(max(0., dot(n,
      normalize(vec3(-.3, .62, .72)))), 40.);
    lit = mix(lit, .74, tiny);
    spec *= 1. - tiny;
    vec3 rgb = vec3(.022, .024, .04);
    float dot_ = step(1.5, a);
    if (a >= 0.) {
      float b = a - 2. * dot_;
      float sure = abs(2. * b - 1.);
      rgb = paint(b) * (.04 + .56 *
        sure * sure);
      rgb = mix(rgb, paint(b) * 1.15 +
        .16, dot_);
    }
    rgb = rgb * lit * (1. + 2.2 * glow) +
      spec * (.05 + .3 * step(0., a));
    rgb = mix(rgb * shade,
      vec3(.0123, .0110, .0185),
      smoothstep(14., 62., far));
    rgb *= .12 + .88 * smoothstep(.03, .24,
      gl_FragCoord.y / tall);
    gl_FragColor = vec4(rgb, 1.);
  }` });
const ground =
  new THREE.Points(beads, floorMat);
ground.frustumCulled = false;
scene.add(ground);

// things it has never seen in its life
const ball = (r, x, y, z, a = 1, b = 1,
  c = 1) => new THREE.SphereGeometry(
  r, 48, 32).scale(a, b, c)
  .translate(x, y, z);
const tube = (r, ...pts) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map((v) =>
      new THREE.Vector3(...v))), 120, r, 28);
function join(parts, dark = []) {
  const all = [...parts, ...dark];
  all.forEach((g, i) => {
    const n = g.attributes.position.count;
    g.setAttribute('ink',
      new THREE.BufferAttribute(
        new Float32Array(n).fill(
          i < parts.length ? 0 : 1), 1));
  });
  return mergeGeometries(all);
}
const mark = () => join([
  tube(.21, [-.68, 2.3, 0], [-.52, 2.82, 0],
    [0, 3.05, 0], [.54, 2.8, 0],
    [.64, 2.3, 0], [.36, 1.86, 0],
    [.05, 1.52, 0], [0, 1.02, 0]),
  ball(.21, -.68, 2.3, 0),
  ball(.21, 0, 1.02, 0),
  ball(.29, 0, .3, 0)]);
const ear = (s) =>
  new THREE.ConeGeometry(.24, .5, 32)
    .scale(1, 1, .6).rotateZ(-s * .3)
    .translate(s * .33, 2.33, 0);
const cat = () => join([
  ball(.72, 0, .74, 0, 1, 1.12, .9),
  ball(.58, 0, 1.78, .1, 1.12, .92, .95),
  ear(-1), ear(1),
  ball(.2, -.26, .16, .56, 1, .8, 1.3),
  ball(.2, .26, .16, .56, 1, .8, 1.3),
  tube(.13, [.4, .2, -.4], [.95, .22, -.2],
    [1.2, .6, 0], [1.05, 1.05, .05],
    [1.25, 1.4, .05]),
  ball(.13, 1.25, 1.4, .05)],
  [ball(.1, -.24, 1.84, .6, 1, 1.3, .6),
    ball(.1, .24, 1.84, .6, 1, 1.3, .6),
    ball(.055, 0, 1.66, .67, 1.3, .8, .6)]);

const toyMat = () =>
  new THREE.ShaderMaterial({
  uniforms: { level: { value: -9 } },
  vertexShader: `
  attribute float says, ink;
  varying float a, dark, up;
  varying vec3 n, v;
  void main() {
    a = says; dark = ink; up = position.y;
    n = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.);
    v = normalize(cameraPosition - w.xyz);
    n = normalize((viewMatrix *
      vec4(n, 0.)).xyz);
    v = normalize((viewMatrix *
      vec4(v, 0.)).xyz);
    gl_Position = projectionMatrix *
      viewMatrix * w;
  }`,
  fragmentShader: PAINT + `
  uniform float level;
  varying float a, dark, up;
  varying vec3 n, v;
  void main() {
    vec3 m = normalize(n);
    vec3 r = reflect(-v, m);
    float key = max(0., dot(m,
      normalize(vec3(-.5, .75, .6))));
    float wet = smoothstep(level + .12,
      level - .02, up);
    vec3 skin = mix(vec3(.5, .52, .6),
      paint(a) * .95 + .02, wet);
    skin = mix(skin, vec3(.004), dark);
    vec3 c = skin * (.3 + .85 * key +
      .25 * max(0., -m.y));
    float box = smoothstep(.62, .8, r.y) *
      smoothstep(.5, .2, abs(r.x + .35));
    c += box * .3 * (1. - dark);
    c += dark * 1.5 * pow(max(0., dot(m,
      normalize(vec3(-.35, .5, .8)))), 60.);
    c += (skin + .12) * 1.3 * (1. - dark) *
      pow(1. - max(0., dot(m, v)), 2.5);
    c += (1. - dark) * paint(a) * 2. *
      exp(-pow((up - level) / .1, 2.));
    gl_FragColor = vec4(c, 1.);
  }` });

const fx = new EffectComposer(gl);
fx.addPass(new RenderPass(scene, camera));
fx.addPass(new UnrealBloomPass(
  new THREE.Vector2(W, HH), .34, .5, .8));
fx.addPass(new OutputPass());

// the answer, out loud, in its own color
const talk = new THREE.Scene();
function speak(s, a) {
  const { c, tail } = s.userData;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 640, 300);
  g.fillStyle = a > .5 ?
    '#ffb02e' : '#5b9bff';
  g.beginPath();
  g.roundRect(45, 20, 550, 190, 70);
  g.fill();
  g.beginPath(); // points at what it means
  if (tail) {
    g.moveTo(320 + tail * 255, 75);
    g.lineTo(320 + tail * 316, 115);
    g.lineTo(320 + tail * 255, 155);
  } else {
    g.moveTo(275, 200);
    g.lineTo(320, 285);
    g.lineTo(365, 200);
  }
  g.fill();
  g.fillStyle = '#07070d';
  g.font = '800 102px Inter, Arial';
  g.textAlign = 'center';
  g.fillText(percent(surety(a)) + '% sure',
    320, 152);
  s.material.map.needsUpdate = true;
}
function bubble(a, tail) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 300;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map,
      toneMapped: false, depthTest: false }));
  s.center.set(.5, tail ? .62 : .05);
  s.userData = { c, tail };
  speak(s, a);
  talk.add(s);
  return s;
}

// where gold turns into blue: walk a circle
let way = 0, gate = [0, 0];
function border(r) {
  let best = null;
  for (let i = 0; i < 1440; i++) {
    const t = i * PI / 720, w = .012;
    const a = ask(r*cos(t), r*sin(t));
    const b = ask(r*cos(t + PI / 720),
      r * sin(t + PI / 720));
    if ((a > .5) == (b > .5)) continue;
    const s = min(...[t - w, t + w].map((u) =>
      surety(ask(r*cos(u), r*sin(u)))));
    if (!best || s > best[1]) best = [t, s];
  }
  return best ? best[0] : 0;
}
const FROM = 13; // the last one lands here
function plan() {
  const n = border(FROM - 4);
  const t = border(FROM);
  const x = FROM * cos(t), y = FROM * sin(t);
  gate = [x, y];
  way = Math.atan2(y - (FROM - 4) * sin(n),
    x - (FROM - 4) * cos(n));
}
// [lands at, toy, side, back, size, spin]
const FALL = [
  [70, cat, -1.35, 4.2, 1, -.25],
  [92, cat, 1.35, 4.2, 1, .25],
  [111, mark, -3.55, 4.8, .8, 0],
  [122, mark, 3.55, 4.8, .8, 0],
  [161, mark, 0, 0, 1.2, 0]];
const LAST = FALL.at(-1)[0];
const toys = [];
function place() {
  const c = cos(way), s = sin(way);
  for (const [at, make, side, back, big, spin]
    of FALL) {
    const geo = make();
    const x = gate[0] + side * -s - back * c;
    const z = gate[1] + side * c - back * s;
    const toy = new THREE.Mesh(geo, toyMat());
    toy.rotation.y = PI / 2 - way + spin;
    toy.position.set(x, 0, z);
    toy.scale.setScalar(big);
    toy.updateMatrixWorld();
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();
    const a = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
        .applyMatrix4(toy.matrixWorld);
      a[i] = ask(v.x, v.z);
    }
    geo.setAttribute('says',
      new THREE.BufferAttribute(a, 1));
    const half = side ? [0] : [-.62, .62];
    const says = half.map((h) => {
      const k = h * big;
      const a = ask(x - k * s, z + k * c);
      const b = bubble(a, side ? 0 :
        Math.sign(h));
      b.position.set(x - 3.16 * k * s,
        (make == cat ? 2.7 : side ? 3.4 :
          1.5) * big, z + 3.16 * k * c);
      return b;
    });
    scene.add(toy);
    toys.push({ at, toy, says, big, x, z,
      last: !side, away: Math.sign(side),
      loud: make == cat ? 2.9 : 2.4 });
  }
}

// the cat waits where no dot has ever been
const SPOT = [1.6 * cos(2.75),
  1.6 * sin(2.75)];
const SMALL = .5, HOP = 33;
const pet = new THREE.Mesh(cat(), toyMat());
const mind = new Float32Array(
  pet.geometry.attributes.position.count);
pet.geometry.setAttribute('says',
  new THREE.BufferAttribute(mind, 1));
scene.add(pet);
const word = bubble(.5, 0);
function wait(f) { // it answers all the time
  const [x, z] = SPOT, a = ask(x, z);
  const { level } = pet.material.uniforms;
  pet.visible = f < FALL[0][0];
  word.visible = f < HOP;
  look.hit.value[7].set(x, z,
    f < HOP ? 3 : -1, SMALL);
  if (f < HOP) {
    if (f <= START) {
      speak(word, a); mind.fill(a);
      pet.geometry.attributes.says
        .needsUpdate = true;
    }
    const dip = .22 * ease((f - HOP + 7) / 6);
    pet.position.set(x, 0, z);
    pet.rotation.y = PI / 2 - LOOK;
    const fat = SMALL * (1 + dip / 2);
    pet.scale.set(fat, SMALL - SMALL * dip,
      fat);
    level.value = 9;
    word.position.set(x, 2.62 * SMALL, z);
    word.scale.set(1.22, .572, 1);
  } else if (pet.visible) { // off it goes
    const u = (f - HOP) / (FALL[0][0] - HOP);
    const { x: tx, z: tz, toy } = toys[0];
    const go = u ** 1.35;
    const up = 4 * ARC * go * (1 - go);
    pet.position.set(x + (tx - x) * go,
      up, z + (tz - z) * go);
    pet.rotation.y = mixTo(PI / 2 - LOOK,
      toy.rotation.y, ease(u));
    pet.rotation.z = -2 * PI * ease(u);
    pet.scale.setScalar(SMALL +
      (1 - SMALL) * u);
    level.value = 2.8 - 24 * u;
  }
}
const back = (t) => { // pop, a bit too far
  t = min(1, max(0, t)) - 1;
  return 1 + 2.7 * t * t * t + 1.7 * t * t;
};
function drop(f) {
  toys.forEach((o, i) => {
    const t = (f - o.at) / 30;
    o.toy.visible = t > (i ? -.4 : -.01);
    o.toy.position.y = t < 0 ? 75 * t * t : 0;
    const q = t < 0 ? -.08 : .3 *
      exp(-9 * t) * cos(24 * t);
    o.toy.scale.set(o.big * (1 + q / 2),
      o.big * (1 - q), o.big * (1 + q / 2));
    o.toy.material.uniforms.level.value =
      t < 0 ? -9 : 14 * t;
    look.hit.value[i].set(o.x, o.z, t, o.big);
    // the last one is heavy: all others fly
    const w = (f - LAST) / 30;
    if (w > 0 && !o.last) {
      const d = 13 * w * o.away;
      o.toy.position.set(
        o.x - d * sin(way),
        9 * w - 12 * w * w,
        o.z + d * cos(way));
      o.toy.rotation.z = -5 * w * o.away;
      o.toy.visible = w < .8;
      look.hit.value[i].z = -1;
    }
    for (const s of o.says) {
      const k = back((t - .1) / .2) *
        (o.last ? 2.5 : o.loud -
          (o.loud - 2) *
          ease((t - .45) / .2));
      s.visible = t > .1 &&
        (o.last || f < LAST - 19);
      s.scale.set(k, k * 300 / 640, 1);
    }
  });
}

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
const START = 30, WAVE = 40, LOOK = 3.05;
const ARC = 2.9;
// turn from a to b, the short way round
function mixTo(a, b, u) {
  const d = b - a;
  return a + u * Math.atan2(sin(d), cos(d));
}
const SHOT = [ // frame tilt dist out height
  [0, 32, 5.8, 0, .77],
  [30, 30, 5.6, 0, .79],
  [50, 32, 11.5, 2.6, 1.7],
  [72, 25, 16, 9, 3.4],
  [136, 24, 15.4, 9, 3.4],
  [165, 19, 13.4, FROM, 3.5],
  [FRAMES - 10, 19, 12.8, FROM, 3.4],
  [FRAMES, 19, 12.8, FROM, 3.4]];
function fly(f) {
  const [, tilt, d, out, h] = mix(f, SHOT);
  const u = ease((f - 26) / 40);
  const t = mixTo(LOOK, way, u);
  const a = tilt * PI / 180;
  const k = out / FROM;
  const x = gate[0] * k - .55 * (1 - u);
  const z = gate[1] * k + .12 * (1 - u);
  camera.position.set(
    x + d * cos(a) * cos(t),
    h + d * sin(a), z + d * cos(a) * sin(t));
  camera.lookAt(x, h, z);
  look.zoom.value = HH / 2 /
    Math.tan(17 * PI / 180);
}

const ISLE = 1.22; // home ends here
const HOME = seat.findIndex(
  (b) => b[3] > ISLE);
let asked = HOME, sum = 0, n = 0;
// nobody taught it anything out here
function wander(reach) {
  while (seat[asked]?.[3] < reach) {
    const a = ask(...seat[asked]);
    says[asked++] = a;
    sum += surety(a);
    sure = sum / ++n;
  }
}

export function frame(f) {
  // one second of school
  while (step < LESSONS *
    min(1, .02 + (f / 27) ** 2)) learn();
  if (f <= START)
    for (let i = 0; i < HOME; i++)
      says[i] = ask(...seat[i]);
  if (f == START) { plan(); place(); }
  const reach = ISLE *
    exp(max(0, f - WAVE) / 9.5);
  if (f > WAVE) wander(reach);
  told.needsUpdate = true;
  look.reach.value = f > WAVE ? reach : 0;
  if (f >= START) drop(f);
  wait(f);
  fly(f);
  fx.render();
  gl.autoClear = false;
  gl.render(talk, camera);
  gl.autoClear = true;
  return { right, sure, says: f <= WAVE ?
    percent(score()) + '% right at home' :
    percent(sure) + '% sure out here' };
}
