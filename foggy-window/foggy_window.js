// in60lines #15
// Two sides of one cold window.
import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';

const { sin, cos, exp, sqrt, abs, hypot,
  max, min, floor, random, PI } = Math;
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (x) => { x = min(1,
  max(0, x)); return x * x * (3 - 2*x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));

export const FRAMES = 324; // 10.8 s
let drops = 0, smile = 0, gap = 0;

// one breath, 40000 tiny drops
function breathe(f) {
  fog.you = part(f, -6, 32);
  drops = grown(fog.you);
}

// can't sleep, so you draw
function you(f) {
  finger(MINE, f);
  smile = drawn(MINE, YOURS);
}

// someone else is awake
function them(f) {
  fog.them = part(f, 118, 146);
  finger(YOURS, f);
  smile = drawn(MINE, YOURS);
}

// come closer
function lean(f) {
  walk(friend, f);
  fog.melt = part(f, 226, 270);
  gap = toGlass(friend);
}

// Pixels of a 1080 x 1107 picture, y down,
// on the glass; z is behind it.
const W = innerWidth, H = innerHeight;
const U = W / 1080, TALL = 1107;
const EYE = 4.2;
const spot = (x, y, z = 0) => {
  const k = (EYE - z) / EYE / 540;
  return new THREE.Vector3((x - 540) * k,
    (TALL / 2 - y) * k, z); };

// The face: two dots and one long curve.
// Half of it on each side of the glass.
const dot = (x, y) => Array.from(
  { length: 26 }, (_, i) => [
  x + 9 * sin(i * .5) * i / 26,
  y + 11 * cos(i * .5) * i / 26]);
const curve = (a, b) => Array.from(
  { length: 90 }, (_, i) => {
  const t = lerp(a, b, i / 89) * PI / 180;
  return [540 + 186 * cos(t),
    706 + 186 * sin(t)]; });
const MINE = { side: 0, marks: [
  { at: dot(450, 660), r: 27,
    from: 33, to: 40 },
  { at: curve(163, 88), r: 22,
    from: 47, to: 72 }] };
const YOURS = { side: 1, marks: [
  { at: dot(630, 660), r: 27,
    from: 156, to: 164 },
  { at: curve(17, 91), r: 22,
    from: 174, to: 214 }] };
for (const s of [MINE, YOURS])
  for (const m of s.marks) m.n = 0;
const drawn = (...sides) => {
  let n = 0, all = 0;
  for (const s of sides)
    for (const m of s.marks) {
      n += m.n; all += m.at.length; }
  return n / all; };

// Fog: a patch that grows from the middle
const PATCH = [[372, 742, 275, 292],
  [716, 742, 285, 296]];
// ...and a line where the first one ends
const SEAM = 532;
const wavy = (x, y) => .10 *
  sin(x * .013 + 1.3 * sin(y * .011)) +
  .07 * sin(y * .021 + x * .009) +
  .035 * sin(x * .05 + y * .043);
const mist = (x, y, side, grow) => {
  const [a, b, c, d] = PATCH[side];
  const r = hypot((x - a) / c, (y - b) / d);
  const w = wavy(x, y);
  const edge = side ? 1 : 1 - ease((x -
    SEAM - .0006 * (y - 850) ** 2) / 34);
  return edge * ease((grow * 1.32 - r +
    w) / .34) * ease((y + 130 * w -
    fog.melt * 575) / 90); };
// a warm face melts it from the top
const fog = { you: 0, them: 0, melt: 0,
  all: 0 };

// The 40000 drops you can see in the fog
const DROPS = 40000;
const dew = Array.from({ length: DROPS },
  () => ({ x: random() * 1080,
    y: random() * TALL,
    r: 1.1 + 2.6 * random() ** 3,
    wait: .08 + .8 * random() }));
const grown = (g) => dew.filter((d) =>
  mist(d.x, d.y, 0, g) > d.wait).length;

const gl = new THREE.WebGLRenderer(
  { antialias: false });
gl.setSize(W, H);
gl.toneMapping =
  THREE.ACESFilmicToneMapping;
gl.toneMappingExposure = 1.05;
gl.autoClear = false;
document.body.append(gl.domElement);
const eye = new THREE.PerspectiveCamera(
  2 * Math.atan(TALL / 1080 / EYE) * 180 /
  PI, W / H, .1, 90);
eye.position.z = EYE;
const flat = new THREE.OrthographicCamera(
  0, 1080, 0, -TALL, -1, 1);
const target = (mips, more = {}) =>
  new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType,
  generateMipmaps: mips,
  minFilter: mips ?
    THREE.LinearMipmapLinearFilter :
    THREE.LinearFilter, ...more });
const color = (h) => new THREE.Color(h);
const add = (to, geo, mat, x = 0, y = 0,
  z = 0, sx = 1, sy = sx, sz = sx) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  to.add(m); return m; };
const cloth = (c, rough = .95) =>
  new THREE.MeshStandardMaterial(
  { color: c, roughness: rough });
const BALL = new THREE.SphereGeometry(
  1, 40, 28);
const TINY = new THREE.IcosahedronGeometry(
  1, 1);

// ---- the street, far behind the glass
const street = new THREE.Scene();
street.background = color(0x061233);
street.fog = new THREE.Fog(0x0b1a3e, 9, 46);
street.add(new THREE.HemisphereLight(
  0x4a72cc, 0x1a2a55, .62));
const moon = new THREE.DirectionalLight(
  0x7ea4ff, .34);
moon.position.set(4, 7, 3);
street.add(moon);
const snowy = cloth(0x8ea6dc);
const GROUND = -1.75;
{ // rolling snow
  const g = new THREE.PlaneGeometry(
    90, 50, 90, 60);
  g.rotateX(-PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, .10 * sin(x * .9 + z * .4) +
      .16 * sin(x * .33 - z * .5));
  }
  g.computeVertexNormals();
  add(street, g, snowy, 0, GROUND, -26);
}
const glow = [];
const shine = (x, y, z, r, c, k) =>
  glow.push({ x, y, z, r, c: color(c), k });
function lampPost(x, z, tall) {
  const iron = cloth(0x0c1020, .6);
  const y = GROUND + tall;
  add(street, new THREE.CylinderGeometry(
    .035, .06, tall, 10), iron,
    x, GROUND + tall / 2, z);
  add(street, BALL,
    new THREE.MeshBasicMaterial(
    { color: color(0xffc070)
      .multiplyScalar(9) }), x, y, z,
    .15, .19, .15);
  add(street, new THREE.ConeGeometry(
    .27, .17, 14), snowy, x, y + .27, z);
  const l = new THREE.PointLight(
    0xffa850, 9, 14, 1.8);
  l.position.set(x, y - .1, z + .1);
  street.add(l);
  shine(x, y, z, 1.5, 0xff9a40, .30);
}
lampPost(-1.75, -7.2, 3.0);
lampPost(3.75, -15, 3.1);
lampPost(-6.6, -21, 3.1);
{ // houses with somebody's light on
  const wall = cloth(0x1d2a4d);
  const wood = cloth(0x121a33);
  const lit = [0xffb050, 0xffc670,
    0xff8f3a];
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 4.3 + 1.6 * random();
    const z = -27 - 5 * random();
    const w = 2.9 + random();
    const h = 2.5 + 1.6 * random();
    add(street, new THREE.BoxGeometry(
      w, h, 3), i % 2 ? wall : wood,
      x, GROUND + h / 2, z);
    const roof = add(street,
      new THREE.ConeGeometry(w * .82, 1.7,
      4), snowy, x, GROUND + h + .8, z);
    roof.rotation.y = PI / 4;
    for (let a = 0; a < 2; a++)
      for (let b = 0; b < 2; b++) {
        if (random() > .5) continue;
        const px = x + (a - .5) * w * .5;
        const py = GROUND + .85 + b * 1.25;
        if (py > GROUND + h - .3) continue;
        const c = lit[floor(random() * 3)];
        add(street, new THREE.PlaneGeometry(
          .5, .66),
          new THREE.MeshBasicMaterial({
          color: color(c).multiplyScalar(5),
          fog: false }), px, py, z + 1.52);
        shine(px, py, z + 1.7, 1.3, c, .16);
      }
  }
}
{ // pines, 90 snowy rings each
  const spots = [[-4.4, -13, 4.4],
    [4.9, -11.5, 4.9], [6.9, -17, 5.6],
    [-8.4, -17, 5.4], [1.0, -22, 4.4],
    [-1.6, -24, 5.0], [9.6, -22, 6.0]];
  const n = 420 * spots.length;
  const twig = new THREE.ConeGeometry(
    .10, 1, 5);
  twig.translate(0, .5, 0);
  const m = new THREE.InstancedMesh(twig,
    cloth(0xffffff), n);
  const o = new THREE.Object3D();
  const dark = color(0x10271f);
  const white = color(0xb9cdf2);
  spots.forEach(([x, z, tall], s) => {
    for (let i = 0; i < 420; i++) {
      const u = (i + .5) / 420;
      const t = i * 2.39996;
      const r = (1 - u) * tall * .34;
      o.position.set(x, GROUND + .3 +
        u * tall, z);
      o.rotation.set(0, t, 0);
      o.rotateZ(-1.9 + .5 * u);
      o.scale.set(1.5, r + .1, 1.5);
      o.updateMatrix();
      const k = s * 420 + i;
      m.setMatrixAt(k, o.matrix);
      m.setColorAt(k, dark.clone().lerp(
        white, .15 + .8 * random() ** 2));
    } });
  street.add(m);
}
// soft light in cold air
const halo = (list, scene) => {
  const g = new THREE.BufferGeometry();
  const at = [], c = [];
  for (const h of list) {
    at.push(h.x, h.y, h.z);
    c.push(h.c.r * h.k, h.c.g * h.k,
      h.c.b * h.k, h.r); }
  g.setAttribute('position', new THREE
    .Float32BufferAttribute(at, 3));
  g.setAttribute('a', new THREE
    .Float32BufferAttribute(c, 4));
  const m = new THREE.Points(g,
    new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec4 a;
    varying vec3 c; void main() { c = a.xyz;
      vec4 p = modelViewMatrix *
        vec4(position, 1.);
      gl_Position = projectionMatrix * p;
      gl_PointSize = a.w * 2. * ${EYE}
        * ${(540 * U).toFixed(1)} / -p.z; }`,
    fragmentShader: `varying vec3 c;
    void main() { float d = length(
      gl_PointCoord - .5) * 2.;
      float k = exp(-d * d * 7.) * .5 +
        .5 * exp(-d * d * 40.);
      gl_FragColor = vec4(c * k *
        smoothstep(1., .7, d), 0.); }` }));
  m.frustumCulled = false;
  scene.add(m); return m; };
halo(glow, street);

// 2600 snowflakes, near ones in front of
// the friend, far ones behind
const time = { value: 0 };
function snowfall(n, near, far, size) {
  const g = new THREE.BufferGeometry();
  const at = Array.from({ length: n * 3 },
    () => random());
  g.setAttribute('position', new THREE
    .Float32BufferAttribute(at, 3));
  const m = new THREE.Points(g,
    new THREE.ShaderMaterial({
    uniforms: { f: time },
    transparent: true, depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `uniform float f;
    varying float k; void main() {
      float z = mix(${near.toFixed(2)},
        ${far.toFixed(2)},
        pow(position.z, .7));
      float wide = (${EYE} - z) / ${EYE};
      float any = fract(position.x * 91.7);
      float y = fract(position.y - f *
        (.0032 + .0024 * any) / wide);
      float x = (position.x - .5) * 2.6 +
        .05 * sin(f * .03 + any * 40.);
      k = .35 + .65 * any;
      vec4 p = viewMatrix * vec4(x * wide,
        (y - .5) * 2.4 * wide, z, 1.);
      gl_Position = projectionMatrix * p;
      gl_PointSize = ${(size * U)
        .toFixed(2)} * (.5 + any) / wide; }`,
    fragmentShader: `varying float k;
    void main() { float d = length(
      gl_PointCoord - .5) * 2.;
      float a = smoothstep(1., .2, d) * k;
      gl_FragColor = vec4(
        vec3(.62, .74, 1.) * a, a); }` }));
  m.frustumCulled = false; return m;
}
street.add(snowfall(1800, -3, -24, 30));

// ---- the friend: wool, wool and two eyes
const near = new THREE.Scene();
const reach = new THREE.Scene();
const lights = [near, reach].map((s) => {
  s.add(new THREE.HemisphereLight(
    0x6d8fe0, 0x2a2f55, 1.0));
  const back = new THREE.DirectionalLight(
    0xffb060, 2.6);
  back.position.set(-3.2, 2.2, -3);
  const room = new THREE.DirectionalLight(
    0xffd2a0, .75);
  room.position.set(-.5, .6, 3);
  const flame = new THREE.PointLight(
    0xff8f35, 2.6, 5, 1.6);
  s.add(back, room, flame);
  return flame; });
const friend = new THREE.Group();
near.add(friend);
const wool = 0xf0ead8, red = 0xd81e2c;
{ // a face with cold cheeks
  const g = new THREE.SphereGeometry(
    1, 120, 90);
  const p = g.attributes.position;
  const c = [];
  const pale = color(0xe9a57e);
  const rosy = color(0xe2503f);
  for (let i = 0; i < p.count; i++) {
    const x = (abs(p.getX(i)) - .60) / .17;
    const y = (p.getY(i) + .04) / .13;
    const k = p.getZ(i) > 0 ?
      .75 * exp(-x * x - y * y) : 0;
    c.push(...pale.clone().lerp(rosy, k)
      .toArray()); }
  g.setAttribute('color', new THREE
    .Float32BufferAttribute(c, 3));
  const m = cloth(0xffffff, .7);
  m.vertexColors = true;
  add(friend, g, m, 0, 0, 0, 1, 1.02, .98);
}
const hair = cloth(0x2a1712, .8);
for (const s of [-1, 1])
  add(friend, BALL, hair, s * .86, .05,
    .1, .26, .55, .45);
const lids = [];
const black = new THREE
  .MeshStandardMaterial({ color: 0x120a0a,
  roughness: .12 });
const spark = new THREE.MeshBasicMaterial(
  { color: color(0xfff2d8)
    .multiplyScalar(1.6) });
for (const s of [-1, 1]) {
  const e = new THREE.Group();
  e.position.set(s * .372, .20, .9);
  add(e, BALL, black, 0, 0, 0,
    .085, .112, .06);
  add(e, BALL, spark, -.028, .045, .055,
    .027, .030, .012);
  add(e, BALL, spark, .03, -.035, .056,
    .013, .014, .01);
  friend.add(e); lids.push(e);
}
add(friend, BALL, cloth(0xee9a78, .6),
  0, -.01, .98, .075, .062, .06);

// 9000 stitches, each a little loop of yarn
const loop = new THREE.CapsuleGeometry(
  .5, 1.3, 2, 6);
function knit(list, c) {
  const m = new THREE.InstancedMesh(loop,
    cloth(c), list.length * 2);
  const o = new THREE.Object3D();
  const a = color(c), k = color(0xffffff);
  let n = 0;
  for (const { p, out, up, size } of list)
    for (const s of [-1, 1]) {
      const x = up.clone().cross(out)
        .normalize();
      o.matrix.makeBasis(x, out.clone()
        .cross(x).normalize(), out);
      o.matrix.setPosition(p.clone()
        .addScaledVector(x, s * size * .46));
      const r = new THREE.Matrix4()
        .makeRotationZ(-s * .48);
      const q = new THREE.Matrix4()
        .makeScale(size * .82, size * .78,
        size * .7);
      o.matrix.multiply(r).multiply(q);
      m.setMatrixAt(n, o.matrix);
      m.setColorAt(n++, k.clone()
        .multiplyScalar(.80 +
        .35 * random()));
    }
  return m; }
const vec = (x, y, z) =>
  new THREE.Vector3(x, y, z);
{ // the hat
  add(friend, new THREE.SphereGeometry(1,
    40, 20, 0, 2 * PI, 0, PI / 2),
    cloth(0x8f8976), 0, .50, -.04, 1.07,
    .86, 1.05);
  const dome = [], brim = [];
  for (let j = 0; j < 22; j++) {
    const a = lerp(.12, 1.46, j / 21);
    const n = max(8,
      floor(66 * cos(a)));
    for (let i = 0; i < n; i++) {
      const t = i / n * 2 * PI;
      const e = vec(cos(a) * cos(t),
        sin(a), cos(a) * sin(t));
      dome.push({ p: vec(e.x * 1.11, .52 +
        e.y * .90, e.z * 1.09 - .04),
        out: e.clone().normalize(),
        up: vec(-e.x * e.y, 1 - e.y * e.y,
          -e.z * e.y).normalize(),
        size: .062 }); } }
  for (let j = 0; j < 7; j++)
    for (let i = 0; i < 58; i++) {
      const t = i / 58 * 2 * PI;
      const rib = i % 2 ? .035 : 0;
      const r = 1.13 + rib +
        .07 * sin(j / 6 * PI);
      brim.push({ p: vec(cos(t) * r,
        .42 + j * .058, sin(t) * r - .03),
        out: vec(cos(t), 0, sin(t)),
        up: vec(0, 1, 0), size: .068 }); }
  friend.add(knit(dome, wool),
    knit(brim, wool));
  // pompom, 1500 threads
  const m = new THREE.InstancedMesh(
    new THREE.CapsuleGeometry(.5, 1, 1, 5),
    cloth(0xffffff), 1500);
  const o = new THREE.Object3D();
  for (let i = 0; i < 1500; i++) {
    const y = 1 - 2 * (i + .5) / 1500;
    const r = sqrt(1 - y * y);
    const d = vec(r * cos(i * 2.39996), y,
      r * sin(i * 2.39996));
    d.x += .3 * (random() - .5);
    d.y += .3 * (random() - .5);
    d.normalize();
    o.position.copy(d).multiplyScalar(.20);
    o.position.x += .93;
    o.position.y += 1.16;
    o.quaternion.setFromUnitVectors(
      vec(0, 1, 0), d);
    o.scale.set(.022, .13 + .05 * random(),
      .022);
    o.updateMatrix(); m.setMatrixAt(i,
      o.matrix);
    m.setColorAt(i, color(wool)
      .multiplyScalar(.7 + .4 * random()));
  }
  friend.add(m);
}
{ // the scarf, two turns around the nose
  const base = cloth(0x5e0a12);
  const knots = [];
  const ring = (y, big, thick, tilt) => {
    const at = (t, a, r) => vec(
      cos(t) * (big + r * cos(a)),
      y + r * 1.15 * sin(a) +
        tilt * sin(t * 1. + 2.4) +
        .03 * sin(t * 5. + y * 9),
      sin(t) * (big + r * cos(a)));
    const path = new THREE
      .CatmullRomCurve3(Array.from(
      { length: 40 }, (_, i) =>
      at(i / 40 * 2 * PI, 0, 0)), true);
    add(friend, new THREE.TubeGeometry(
      path, 80, thick * .93, 14, true),
      base);
    const n = 104, k = 26;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < k; j++) {
        const t = i / n * 2 * PI;
        const a = j / k * 2 * PI;
        if (cos(a) < -.35) continue;
        const p = at(t, a, thick);
        const c = at(t, a, 0);
        const d = at(t + .02, a, thick)
          .sub(p).normalize();
        knots.push({ p, out: p.clone()
          .sub(c).normalize(), up: d,
          size: .058 }); } };
  ring(-.45, .80, .34, .05);
  ring(-.98, .88, .36, -.07);
  friend.add(knit(knots, red));
}
{ // a warm coat
  const g = new THREE.LatheGeometry(
    Array.from({ length: 60 }, (_, i) => {
    const u = i / 59;
    return new THREE.Vector2(
      .5 + 1.35 * ease(u * 2.2) + .05 *
      abs(sin(u * 20)), -.95 - u * 3.2);
    }), 60);
  add(friend, g, cloth(0x1f3f4a, .6),
    0, 0, -.35, 1, 1, .62)
    .material.side = THREE.DoubleSide;
}
{ // snow that landed on the hat
  const m = new THREE.InstancedMesh(TINY,
    cloth(0xffffff, .6), 700);
  const o = new THREE.Object3D();
  for (let i = 0; i < 700; i++) {
    const t = random() * 2 * PI;
    const a = lerp(.25, 1.4, random());
    o.position.set(cos(a) * cos(t) * 1.135,
      .52 + sin(a) * .925,
      cos(a) * sin(t) * 1.115 - .04);
    o.scale.setScalar(.007 +
      .014 * random() ** 2);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix); }
  friend.add(m);
}
near.add(snowfall(420, -.15, -2.6, 22));

// the lantern they came with
const lantern = new THREE.Group();
near.add(lantern);
{ const iron = cloth(0x1a1512, .5);
  for (const y of [-.17, .17])
    add(lantern, new THREE.CylinderGeometry(
      .125, .135, .03, 20), iron, 0, y);
  add(lantern, new THREE.ConeGeometry(
    .13, .10, 20), iron, 0, .235);
  for (let i = 0; i < 6; i++) {
    const t = i / 6 * 2 * PI + .3;
    add(lantern, new THREE.CylinderGeometry(
      .007, .007, .34, 6), iron,
      cos(t) * .115, 0, sin(t) * .115); }
  add(lantern, new THREE.TorusGeometry(
    .07, .009, 8, 24), iron, 0, .33);
  add(lantern, BALL,
    new THREE.MeshBasicMaterial({
    color: color(0xff9c3c)
      .multiplyScalar(5) }), 0, -.03, 0,
    .045, .085, .045); }
const ember = halo([{ x: 0, y: 0, z: 0,
  r: .62, c: color(0xff7a20), k: .75 }],
  lantern);

// a gloved hand; its fingertip is at 0,0,0
const hand = new THREE.Group();
reach.add(hand);
{ const knitted = cloth(wool);
  const rod = (x, y, z, r, long, turn = 0) =>
    { const m = add(hand,
      new THREE.CapsuleGeometry(r, long, 8,
      18), knitted, x, y, z);
      m.rotation.z = turn; return m; };
  rod(0, -.125, -.045, .044, .19)
    .rotation.x = .18;
  add(hand, BALL, knitted, .035, -.36,
    -.10, .115, .125, .075);
  for (let i = 0; i < 3; i++)
    rod(.055 + i * .052, -.285 - i * .022,
      -.045, .034, .055, -.12)
      .rotation.x = -.35;
  rod(-.045, -.33, -.03, .036, .09, -.75);
  const cuff = [];
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 26; i++) {
      const t = i / 26 * 2 * PI;
      const r = .098 + (i % 2) * .007;
      cuff.push({ p: vec(.05 + cos(t) * r,
        -.46 - j * .026, -.11 +
        sin(t) * r * .8), out: vec(cos(t),
        0, sin(t)), up: vec(0, 1, 0),
        size: .0135 }); }
  hand.add(knit(cuff, wool));
  add(hand, new THREE.CylinderGeometry(
    .09, .09, .15, 24), knitted, .05, -.51,
    -.11);
  const g = new THREE.LatheGeometry(
    Array.from({ length: 40 }, (_, i) =>
    new THREE.Vector2(.12 + i * .0022 +
      .012 * abs(sin(i * .45)),
      -.57 - i * .035)), 30);
  add(hand, g, cloth(0x1f3f4a, .6),
    .05, 0, -.13).material.side =
    THREE.DoubleSide;
}

// ---- how they move
const SCALE = 236 / 540;
function walk(who, f) {
  const come = part(f, 66, 112);
  const lean = part(f, 216, 246);
  const z = lerp(lerp(-3.1, -.98, come),
    -.60, lean);
  const step = (1 - come) *
    abs(sin(f * .19)) * 16;
  const peek = 14 * part(f, 112, 122) *
    (1 - part(f, 140, 152));
  who.position.copy(spot(
    lerp(lerp(1330, 800, come) - peek, 540,
      lean), lerp(720, 708, lean) - step +
      3 * sin(f * .07), z));
  who.scale.setScalar(SCALE *
    (EYE + .6) / EYE);
  who.rotation.set(
    .05 * sin(f * .07) * (1 - lean),
    lerp(-.42, 0, max(lean,
      .35 * come)), .05 * (1 - lean));
  // a blink now and then
  const blink = [104, 131, 262, 301].map(
    (b) => exp(-(((f - b) / 1.7) ** 2)));
  for (const e of lids)
    e.scale.y = 1 - .92 * max(...blink);
  const x = lerp(lerp(1500, 965, come),
    905, lean);
  lantern.position.copy(spot(x, lerp(930,
    905, lean) - step * .6, lerp(-2.5,
    -.32, come)));
  lantern.rotation.z = .10 * sin(f * .11) *
    (1 - .6 * lean);
  const k = 1 + .05 * sin(f * .5) +
    .04 * sin(f * .83);
  for (const l of lights) {
    l.position.copy(lantern.position);
    l.position.z += .12;
    l.intensity = 2.6 * k; }
}
const toGlass = (who) => max(0,
  Math.round((-who.position.z - .60) *
  36));
function point(f) {
  // from one mark to the next
  const [a, b] = YOURS.marks;
  const pen = (m) => m.at[max(0, m.n - 1)];
  const u = part(f, a.to, b.from);
  let [x, y] = f < a.to + 1 ? pen(a) :
    f < b.from ? [lerp(pen(a)[0],
      b.at[0][0], u), lerp(pen(a)[1],
      b.at[0][1], u) + 0] : pen(b);
  const up = part(f, 146, 155);
  const down = part(f, 217, 234);
  const lift = (1 - up) + down +
    .35 * sin(PI * u) * (u > 0 && u < 1);
  y += 620 * (1 - up) + 700 * down;
  x += 120 * (1 - up) + 90 * down;
  hand.position.copy(spot(x, y, -.03 -
    .3 * lift));
  hand.rotation.z = .30 + .10 *
    sin(x * .01);
  hand.visible = f > 140 && f < 236;
  return [x, y, lift];
}

// ---- water: what a finger leaves behind
const beads = [];
let fresh = [], heal = 0;
const wipe = (x, y, r, side) =>
  fresh.push(x, y, r, side);
const bead = (x, y, r, side, wait = 1e9) =>
  beads.push({ x, y, r, side, wait,
    v: 0, x0: x });
function finger(who, f) {
  for (const m of who.marks) {
    const n = floor(m.at.length *
      min(1, max(0, (f - m.from) /
      (m.to - m.from))));
    for (; m.n < n; m.n++) {
      const [x, y] = m.at[m.n];
      wipe(x, y, m.r + 1.6 *
        sin(m.n * .35), who.side);
      if (m.n % 3 || m.r > 25) continue;
      // pushed water piles up on both edges
      const [x1, y1] = m.at[max(0,
        m.n - 1)];
      const d = hypot(x - x1, y - y1) || 1;
      for (const s of [-1, 1]) {
        if (random() < .45) continue;
        const r = m.r + 1 + 3 * random();
        bead(x - s * (y - y1) / d * r,
          y + s * (x - x1) / d * r,
          1.5 + 3 * random() ** 2,
          who.side); }
    }
    if (m.n === m.at.length && !m.done) {
      m.done = true;
      const [x, y] = m.at[m.n - 1];
      if (m.r > 25 && !who.side)
        bead(x - 6, y + 25, 6.5, 0, f + 9);
    }
  }
}
function run(f) {
  // a second breath fogs the thin trails
  heal = part(f, 118, 150);
  // a heavy drop slides, eats and thins out
  for (const b of beads) {
    if (f < b.wait || b.r < 5.2) continue;
    const grip = .55 + .45 *
      sin(b.y * .09 + b.x);
    b.v = lerp(b.v, (b.r - 4.6) * 1.15 *
      grip, .3);
    const y0 = b.y;
    b.y += b.v;
    b.x = b.x0 + 3.2 * sin(b.y * .05);
    for (let y = y0; y < b.y; y += 1.5)
      wipe(b.x, y, b.r * .86, 2);
    b.r -= b.v * .0135;
    if (random() < .16) bead(b.x + 2 *
      (random() - .5), y0 - b.r,
      1.4 + 1.6 * random(), b.side);
    for (const c of beads)
      if (c !== b && c.r > 0 && c.y > y0 &&
        hypot(c.x - b.x, c.y - b.y) <
        b.r + c.r) {
        b.r = (b.r ** 3 + c.r ** 3) **
          (1 / 3); c.r = 0; }
  }
}

// Discs on the glass: the wiped parts stay,
// the drops are drawn again every frame.
const MANY = 6000;
const quad = new THREE.PlaneGeometry(2, 2);
function discs(n, code, blending) {
  const g =
    new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.attributes.position =
    quad.attributes.position;
  const a =
    new THREE.InstancedBufferAttribute(
    new Float32Array(n * 4), 4);
  g.setAttribute('a', a);
  g.instanceCount = 0;
  const m = new THREE.Mesh(g,
    new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    transparent: true, ...blending,
    side: THREE.DoubleSide,
    vertexShader: `attribute vec4 a;
    varying vec2 u; varying vec4 b;
    void main() { u = position.xy; b = a;
      vec2 p = a.xy + vec2(u.x, u.y) * a.z;
      gl_Position = vec4(p.x / 540. - 1.,
        1. - p.y / ${TALL / 2}, 0., 1.); }`,
    fragmentShader: `varying vec2 u;
    varying vec4 b; void main() {
      float d = length(u);
      if (d > 1.) discard; ${code} }` }));
  m.frustumCulled = false;
  const s = new THREE.Scene(); s.add(m);
  s.fill = (list) => {
    const k = min(n, list.length / 4);
    a.array.set(list.slice(0, k * 4));
    a.needsUpdate = true;
    g.instanceCount = k; };
  return s;
}
const wiping = discs(MANY, `
  float k = 1. - d;
  gl_FragColor = b.w < .5 ?
    vec4(k, 0., 0., 1.) :
    b.w < 1.5 ? vec4(0., k, 0., 1.) :
    vec4(0., 0., k, 1.);`, {
  blending: THREE.CustomBlending,
  blendEquation: THREE.MaxEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor });
const domes = `float h = sqrt(1. - d * d);
  gl_FragColor = vec4(u, h, b.w);`;
const wet = discs(MANY, domes,
  { transparent: false });
const small = discs(DROPS, domes,
  { transparent: false });
const seeThrough = target(false);
const water = target(false);
const grain = target(false, {
  minFilter: THREE.NearestFilter,
  magFilter: THREE.NearestFilter });
const paint = (scene, to, clear) => {
  gl.setRenderTarget(to);
  if (clear) { gl.setClearColor(0, 0);
    gl.clear(); }
  gl.render(scene, flat); };
paint(new THREE.Scene(), seeThrough, true);
small.fill(dew.flatMap((d) =>
  [d.x, d.y, d.r, d.wait]));
paint(small, grain, true);

// ---- the window itself
const far = target(true);
const body = target(true);
const arm = target(true);
const glass = {
  far: { value: far.texture },
  body: { value: body.texture },
  arm: { value: arm.texture },
  wiped: { value: seeThrough.texture },
  water: { value: water.texture },
  grain: { value: grain.texture },
  grow: { value: new THREE.Vector4() },
  tip: { value: new THREE.Vector3() },
  away: { value: 1 }, f: time,
  heal: { value: 0 } };
const pane = new THREE.Scene();
const f1 = (x) => x.toFixed(1);
const patch = (i) =>
  `vec4(${PATCH[i].map(f1).join()})`;
add(pane, quad, new THREE.ShaderMaterial({
  uniforms: glass, depthTest: false,
  vertexShader: `varying vec2 u;
  void main() { u = uv; gl_Position =
    vec4(position.xy, 0., 1.); }`,
  fragmentShader: `varying vec2 u;
  uniform sampler2D far, body, arm, wiped,
    water, grain;
  uniform vec4 grow; uniform vec3 tip;
  uniform float away, f, heal;
  const vec2 SIZE = vec2(1080., ${TALL}.);
  float hash(vec2 p) { return fract(52.98 *
    fract(dot(p, vec2(.0671, .00584)))); }
  float wavy(vec2 q) { return .10 *
    sin(q.x * .013 + 1.3 * sin(q.y * .011))
    + .07 * sin(q.y * .021 + q.x * .009) +
    .035 * sin(q.x * .05 + q.y * .043); }
  float mist(vec2 q, vec4 p, float g) {
    float r = length((q - p.xy) / p.zw);
    float w = wavy(q);
    return smoothstep(0., 1.,
      (g * 1.32 - r + w) / .34) *
      smoothstep(0., 90., q.y + 130. * w -
      grow.z * 575.); }
  // everything behind, r pixels out of focus
  vec4 soft(sampler2D t, vec2 q, float r) {
    vec4 sum = vec4(0.);
    float lod = max(0., log2(r * .42 *
      ${U.toFixed(4)}));
    float a = 6.283 * hash(gl_FragCoord.xy);
    for (int i = 0; i < 14; i++) {
      float d = sqrt((float(i) + .5) / 14.);
      vec2 o = d * r * vec2(cos(a), sin(a));
      a += 2.39996;
      vec2 p = (q + o) / SIZE;
      sum += textureLod(t,
        vec2(p.x, 1. - p.y), lod); }
    return sum / 14.; }
  float held;
  vec3 outside(vec2 q, float haze) {
    vec3 c = soft(far, q,
      9. + 62. * haze).rgb;
    vec4 b = soft(body, q, 1.2 + 9. * away +
      haze * (13. + 46. * away));
    c = c * (1. - b.a) + b.rgb;
    float d = length(q - tip.xy);
    vec4 h = soft(arm, q, 1. + 30. * tip.z +
      haze * min(26., 2. + d * .07 +
      30. * tip.z));
    held = h.a * exp(-d / 210.) *
      (1. - min(1., tip.z * 2.));
    return c * (1. - h.a) + h.rgb; }
  void main() {
    vec2 q = vec2(u.x, 1. - u.y) * SIZE;
    vec4 w = texture2D(wiped, u);
    w.r = max(w.r, w.b * (1. - heal));
    float rough = .035 * sin(q.x * .21 +
      sin(q.y * .17)) + .02 *
      sin(q.y * .53 + q.x * .3);
    float in1 = smoothstep(.09, .17,
      w.r + rough * step(.01, w.r));
    float out1 = smoothstep(.09, .17,
      w.g + rough * step(.01, w.g));
    float a = mist(q, ${patch(0)}, grow.x);
    float ly = q.y - 850.;
    a *= 1. - smoothstep(0., 34., q.x -
      ${SEAM}. - .0006 * ly * ly);
    float b = mist(q, ${patch(1)}, grow.y)
      * (1. - a);
    a = max(a, grow.w);
    float rim = max(a * smoothstep(.0, .07,
      w.r) * (1. - smoothstep(.10, .24,
      w.r)), b * smoothstep(.0, .07, w.g) *
      (1. - smoothstep(.10, .24, w.g)));
    // breath fades first where it is thin
    a *= (1. - in1); b *= (1. - out1);
    float haze = min(1., a + b);
    // tiny drops grow where it is foggy
    vec4 g = texture2D(grain, u);
    float on = step(.01, g.z) *
      smoothstep(g.w, g.w + .25, haze);
    vec4 d = texture2D(water, u);
    float big = step(.01, d.z);
    vec2 bend = g.xy * on * 30.;
    if (big > .5) bend = d.xy * -64.;
    vec3 c = outside(q + bend,
      haze * (1. - .55 * on) * (1. - big));
    // fog glows with all the light around
    vec2 v = vec2(u.x, u.y);
    vec3 wide = textureLod(far, v, 6.5).rgb;
    vec4 wb = textureLod(body, v, 6.).rgba;
    wide = wide * (1. - wb.a) + wb.rgb;
    vec3 veil = wide * .85 +
      vec3(.105, .145, .235);
    c = mix(c, c * .50 + veil,
      haze * (.92 - .34 * on) *
      (1. - .55 * held));
    float lit = max(0., dot(normalize(
      vec3(g.xy, g.z + .2)),
      normalize(vec3(-.5, -.75, .45))));
    c += on * pow(lit, 9.) * (wide +
      vec3(.12, .15, .22)) * 1.1;
    // a ridge of water beside each stroke
    c = mix(c, c * .35 + wide * .3, rim *
      .75);
    c += rim * (wide + .05) * .55 * step(.5,
      hash(floor(q / 5.)));
    if (big > .5) {
      float up = dot(d.xy, vec2(-.55, -.8));
      c *= .55 + .6 * d.z;
      c += (wide * .6 + vec3(.10, .13, .2)) *
        smoothstep(.1, -1., up) * .8;
      c += vec3(1.1, 1.15, 1.3) *
        smoothstep(.62, .82, up) *
        smoothstep(1., .85, length(d.xy)); }
    // snow piled up outside, then the frame
    float pile = 1000. - 26. * sin(q.x *
      .0042 + .6) - 7. * sin(q.x * .017) -
      70. * exp(-q.x / 90.) - 60. *
      exp((q.x - 1080.) / 80.);
    float s = smoothstep(-5., 5., q.y -
      pile);
    vec3 snow = mix(vec3(.26, .36, .62),
      vec3(.10, .15, .32), smoothstep(0.,
      60., q.y - pile)) + wide * .55;
    snow *= .93 + .10 * hash(floor(q / 2.));
    c = mix(c, snow, s * (1. - .25 * haze));
    float e = min(q.x, 1080. - q.x);
    float sill = smoothstep(1034., 1038.,
      q.y);
    float side = smoothstep(30., 27., e);
    float vein = sin(q.y * .30 + 2.5 *
      sin(q.x * .006) + sin(q.x * .031));
    vec3 wood = vec3(.020, .014, .016) *
      (1. + .22 * vein * sill);
    wood += wide * .10 * exp(-max(0.,
      q.y - 1036.) * .05);
    c = mix(c, wood + wide * .16 *
      smoothstep(22., 29., e), side);
    c = mix(c, wood, sill);
    c *= 1. - .35 * smoothstep(300., 760.,
      length((q - vec2(540., 640.)) *
      vec2(1., .85)));
    gl_FragColor = vec4(max(c, 0.), 1.); }`
}));
const fx = new EffectComposer(gl);
fx.addPass(new RenderPass(pane, flat));
fx.addPass(new UnrealBloomPass(
  new THREE.Vector2(W, H), .32, .6, .85));
fx.addPass(new OutputPass());

const film = (scene, to) => {
  gl.setRenderTarget(to);
  gl.setClearColor(0, 0);
  gl.clear(); gl.render(scene, eye); };
function draw() {
  wiping.fill(fresh); fresh = [];
  paint(wiping, seeThrough, false);
  glass.heal.value = heal;
  wet.fill(beads.filter((b) => b.r > 0)
    .flatMap((b) => [b.x, b.y, b.v ? b.r *
      (1 - heal) : b.r, 1]));
  paint(wet, water, true);
  glass.grow.value.set(fog.you, fog.them,
    fog.melt, fog.all);
  film(street, far); film(near, body);
  film(reach, arm);
  gl.setRenderTarget(null);
  fx.render();
}
export function frame(f) {
  time.value = f;
  breathe(f); you(f);
  them(f); lean(f);
  run(f);
  const [x, y, lift] = point(f);
  glass.tip.value.set(x, y, lift);
  glass.away.value = max(0,
    -friend.position.z - .60);
  draw();
  if (over()) gl.domElement
    .style.touchAction = 'none';
  return { drops, gap,
    smile: smile * 100 };
}

// When it is over, the glass is yours:
// drag to draw, double-tap to breathe.
let last = null, tapped = -1e3;
const at = (e) => [
  e.clientX / innerWidth * 1080,
  e.clientY / innerHeight * TALL];
const over = () =>
  time.value >= FRAMES - 1;
function fogUp() {
  fog.all = 1; beads.length = 0;
  paint(new THREE.Scene(), seeThrough,
    true);
  requestAnimationFrame(draw);
}
addEventListener('pointerdown', (e) => {
  if (!over()) return;
  last = at(e);
  if (e.timeStamp - tapped < 350) fogUp();
  tapped = e.timeStamp;
});
addEventListener('pointerup', () => {
  last = null; });
addEventListener('pointermove', (e) => {
  if (!last || !over()) return;
  const [x, y] = at(e), [a, b] = last;
  const n = 1 + floor(
    hypot(x - a, y - b) / 4);
  for (let i = 1; i <= n; i++)
    for (const side of [0, 1])
      wipe(lerp(a, x, i / n),
        lerp(b, y, i / n), 22, side);
  last = [x, y];
  requestAnimationFrame(draw);
});
