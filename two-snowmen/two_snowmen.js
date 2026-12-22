// in60lines #10
// Two snowmen. One bug.
import * as THREE from 'three';
import { EffectComposer } from
  'post/EffectComposer.js';
import { RenderPass } from
  'post/RenderPass.js';
import { UnrealBloomPass } from
  'post/UnrealBloomPass.js';
import { OutputPass } from
  'post/OutputPass.js';
const { sin, cos, exp, sqrt, abs, sign,
  random, floor, min, max, hypot, atan2,
  PI } = Math;
const V = (x, y, z) =>
  new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0), RIGHT = V(1, 0, 0);
const FRONT = V(0, 0, 1);
const turnBy = (axis, a) => new THREE
  .Quaternion().setFromAxisAngle(axis, a);
const ease = (x) => { x = min(1,
  max(0, x)); return x * x * (3 - 2*x); };

export const FRAMES = 216; // 7.2 s
const G = 9.81; // metres, real gravity
const FLAKES = 1500;
const BONK = 4.4; // second of the crash

// soft random bumps, the same in 3D
const rnd = (i, j, k) => {
  const s = sin(i * 127.1 + j * 311.7 +
    k * 74.7) * 43758.5453;
  return s - floor(s);
};
function noise(x, y, z) {
  const i = floor(x), j = floor(y);
  const k = floor(z);
  const u = ease(x - i), v = ease(y - j);
  const w = ease(z - k);
  let n = 0;
  for (let c = 0; c < 8; c++) {
    const a = c & 1, b = c >> 1 & 1;
    const d = c >> 2;
    n += rnd(i + a, j + b, k + d) *
      (a ? u : 1 - u) * (b ? v : 1 - v) *
      (d ? w : 1 - w);
  }
  return n - .5;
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
scene.fog = new THREE.FogExp2(0x0b1430, .1);
const camera =
  new THREE.PerspectiveCamera(
    26, W / H, .1, 60);

// night: dark on top, a little blue below
scene.add(new THREE.Mesh(
  new THREE.SphereGeometry(40, 32, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 p;
    void main() { p = position;
      gl_Position = projectionMatrix *
        modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: `varying vec3 p;
    void main() {
      float h = normalize(p).y;
      gl_FragColor = vec4(mix(
        vec3(.016, .034, .11),
        vec3(.0035, .0035, .009),
        smoothstep(-.02, .2, h)), 1.);
    }` })));

// packed snow: grains, glints, blue edges
const snow = new THREE.MeshStandardMaterial(
  { color: 0xeef3ff, roughness: .92 });
snow.onBeforeCompile = (s) => {
  s.vertexShader = 'varying vec3 vQ;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vQ = position;`);
  s.fragmentShader = `varying vec3 vQ;
  uniform mat3 normalMatrix;
  float rn(vec3 p) { return fract(sin(dot(p,
    vec3(127.1, 311.7, 74.7))) * 43758.5); }
  float vn(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    vec2 e = vec2(0., 1.);
    return mix(mix(
      mix(rn(i), rn(i + e.yxx), f.x),
      mix(rn(i + e.xyx), rn(i + e.yyx),
        f.x), f.y), mix(
      mix(rn(i + e.xxy), rn(i + e.yxy),
        f.x),
      mix(rn(i + e.xyy), rn(i + 1.),
        f.x), f.y), f.z); }
  float gr(vec3 p) { return vn(p * 42.) +
    .5 * vn(p * 95.) + 1.6 * vn(p * 14.); }
  ` + s.fragmentShader.replace(
    '#include <normal_fragment_maps>',
    `vec3 e = vec3(.004, 0., 0.);
    float g0 = gr(vQ);
    vec3 dg = vec3(gr(vQ + e.xyy),
      gr(vQ + e.yxy), gr(vQ + e.yyx)) - g0;
    normal = normalize(normal -
      normalMatrix * dg * .55);`)
  .replace('#include <emissivemap_fragment>',
    `float rim = pow(1. - abs(dot(normal,
      normalize(vViewPosition))), 2.);
    totalEmissiveRadiance +=
      vec3(.012, .03, .085) * (.5 + rim);
    totalEmissiveRadiance += step(.9992,
      rn(floor(vQ * 260.))) * .5;`);
};

// a ball rolled by hand is never round
function ball(r, seed) {
  const skin = (v) => { // v: a direction
    const [a, b, c] = v.toArray().map(
      (k) => 1.5 * k + seed);
    return v.multiplyScalar(r * (1 + .11 *
      noise(a, b, c) + .05 * noise(
      a * 2.7, b * 2.7, c * 2.7)));
  };
  const g = new THREE.SphereGeometry(
    1, 96, 64);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V().fromBufferAttribute(p, i);
    p.setXYZ(i, ...skin(v).toArray());
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, snow);
  m.castShadow = m.receiveShadow = true;
  m.skin = skin;
  return m;
}
const solid = (color, roughness = .8) =>
  new THREE.MeshStandardMaterial(
    { color, roughness });
function mesh(geometry, material, parent) {
  const m =
    new THREE.Mesh(geometry, material);
  m.castShadow = m.receiveShadow = true;
  parent?.add(m);
  return m;
}
const lathe = (points, n = 48) =>
  new THREE.LatheGeometry(points.map(
    ([x, y]) => new THREE.Vector2(x, y)), n);

// a carrot, thick end at 0, tip at +z
const orange = solid(0xff5a0a, .55);
function carrot(length) {
  const pts = [[0, 0]];
  for (let i = 0; i <= 30; i++) {
    const u = i / 30;
    pts.push([length * (.15 * (1 - u) ** .8 +
      .005 * sin(u * 34) * (1 - u)) + 1e-4,
      length * u]);
  }
  const g = lathe(pts, 24);
  g.rotateX(PI / 2);
  g.translate(0, 0, -length * .1);
  return mesh(g, orange, scene);
}

const wool = (color) => solid(color, 1);
// knitted: rows of little ribs
function knit(g, ribs, depth, along) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const k = depth * (abs(sin(PI * ribs *
      uv.getX(i))) - .5 + .5 * sin(
      2 * PI * along * uv.getY(i)));
    p.setXYZ(i, p.getX(i) + n.getX(i) * k,
      p.getY(i) + n.getY(i) * k,
      p.getZ(i) + n.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

function topHat(r, head) {
  const felt = solid(0x23232c, .7);
  const h = new THREE.Group();
  const a = r * .74, tall = r * 1.15;
  mesh(lathe([[0, 0], [r * 1.22, 0],
    [r * 1.25, .008], [r * 1.22, .018],
    [a, .018], [a * .95, tall * .5],
    [a * 1.04, tall - .008],
    [a, tall], [0, tall]]), felt, h);
  mesh(new THREE.CylinderGeometry(a * .985,
    a * 1.02, r * .24, 48, 1, true),
    wool(0xc2101c), h).position.y = r * .24;
  h.position.set(0, r * .74, -r * .06);
  h.rotation.set(-.1, 0, .1);
  head.add(h);
}
function beanie(r, head) {
  const h = new THREE.Group();
  const blue = wool(0x1668e8);
  mesh(knit(new THREE.SphereGeometry(
    r * 1.07, 240, 60, 0, 2 * PI, 0,
    PI * .5), 34, r * .035, 14), blue, h);
  const brim = new THREE.TorusGeometry(
    r * 1.04, r * .17, 24, 260);
  brim.rotateX(PI / 2);
  mesh(knitRing(brim, r), wool(0xe9efff), h);
  const pom = new THREE.SphereGeometry(
    r * .3, 40, 30), p =
    pom.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = .84 + .32 * random();
    p.setXYZ(i, p.getX(i) * k,
      p.getY(i) * k, p.getZ(i) * k);
  }
  mesh(pom, wool(0xe9efff), h)
    .position.y = r * 1.25;
  h.position.y = r * .42;
  h.rotation.set(-.16, 0, -.08);
  head.add(h);
}
function knitRing(g, r) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const k = 1 + .022 * sin(
      atan2(z, x) * 56);
    p.setXYZ(i, x * k, p.getY(i), z * k);
  }
  g.computeVertexNormals();
  return g;
}
function scarf(r, body) {
  const red = wool(0xd4121f);
  const s = new THREE.Group();
  const ring = new THREE.TorusGeometry(
    r * .7, r * .19, 24, 240);
  ring.rotateX(PI / 2);
  ring.scale(1, .85, 1);
  mesh(knitRing(ring, r), red, s);
  for (const [x, len, a] of [
    [-.3, 1.05, -.12], [-.08, .8, .16]]) {
    const t = new THREE.BoxGeometry(r * .32,
      r * len, r * .1, 24, 40, 2);
    const p = t.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / r + len / 2;
      const down = len - y;
      p.setXYZ(i, p.getX(i), p.getY(i),
        p.getZ(i) + r * (.17 * sin(min(1.57,
        down * 1.9)) + .012 *
        sin(y * 62)));
    }
    t.computeVertexNormals();
    const m = mesh(t, red, s);
    m.position.set(r * x, -r * len / 2,
      r * .84);
    m.rotation.z = a;
  }
  s.position.y = r * .76;
  body.add(s);
}

// coal on a ball: yaw, pitch from front
const coal = solid(0x08080b, .3);
const on = (parent, yaw, up) =>
  parent.skin(V(sin(yaw) * cos(up),
    sin(up), cos(yaw) * cos(up)));
function stick(parent, yaw, up, size) {
  mesh(new THREE.SphereGeometry(
    size, 20, 14), coal, parent)
    .position.copy(on(parent, yaw, up));
}

const people = [];
function snowman({ x, z, r, hat, buttons }) {
  const s = { r, x, z, hops: [], jolts: [],
    moves: [[0, 0, .9 * -sign(x)]] };
  s.base = ball(r[0], 3 + x);
  s.belly = ball(r[1], 7 + x);
  scene.add(s.base, s.belly);
  for (let i = 0; i < buttons; i++)
    stick(s.belly, -.25 * sign(x),
      .32 - i * .42, r[1] * .1);
  const head = s.head = ball(r[2], 11 + x);
  scene.add(head);
  Object.assign(head, { r: r[2], on: s,
    looks: [[0, .5 * -sign(x), 0, 0]] });
  const e = r[2] * .135;
  stick(head, -.36, .2, e);
  stick(head, .36, .2, e);
  // the mouth: one flat line
  const line = new THREE.CatmullRomCurve3(
    [-3, -2, -1, 0, 1, 2, 3].map((i) =>
      on(head, i * .1, -.48)));
  mesh(new THREE.TubeGeometry(line, 24,
    r[2] * .034, 8), coal, head);
  // the hole a carrot leaves
  const hole = mesh(new THREE.SphereGeometry(
    r[2] * .11, 24, 16), new THREE
    .MeshBasicMaterial({ color: 0x141c33 }),
    head);
  hole.position.copy(on(head, 0, -.04));
  hole.scale.z = .12;
  hole.castShadow = false;
  hat(r[2], head);
  s.nose = { mesh: carrot(r[2] * 1.4),
    len: r[2] * 1.4, on: true, head,
    drop: (t = .25, vx = .7, vz = .32,
      twist = 4.8) => at(t, () =>
      letGo(s.nose, vx, vz, twist)) };
  people.push(s);
  return s;
}

// what happens when
const plan = [];
const at = (t, go) => plan.push([t, go]);
const jolt = (s, t, a) =>
  s.jolts.push([t, a]);

// deep snow, pressed where they land
const dents = [];
const land = (x, z) => .09 *
  noise(x * .7, 5, z * .7) * min(1,
  hypot(x, z) / 3) + .03 * noise(x * 3, 1,
  z * 3) + max(0, -z - 2) ** 2 * .035;
function level(x, z) {
  let y = land(x, z);
  for (const [a, b, r, d] of dents) {
    const q = hypot(x - a, z - b) / r;
    if (q < 2) y -= d * (1 - ease(q - .45))
      - d * .4 * exp(-(((q - 1.3) / .22)
        ** 2));
  }
  return y;
}
const field = new THREE.PlaneGeometry(
  2, 2, 260, 260);
field.rotateX(-PI / 2);
const fp = field.attributes.position;
for (let i = 0; i < fp.count; i++) {
  const a = fp.getX(i), b = fp.getZ(i);
  fp.setX(i, 1.4 * a + 9 * a ** 5);
  fp.setZ(i, 1.4 * b + 10 * b ** 5 - .2);
}
function shape() {
  for (let i = 0; i < fp.count; i++)
    fp.setY(i, level(fp.getX(i),
      fp.getZ(i)));
  fp.needsUpdate = true;
  field.computeVertexNormals();
}
const ground = new THREE.Mesh(field, snow);
ground.receiveShadow = true;
scene.add(ground);
function press(x, z, r, d = .045) {
  dents.push([x, z, r, d]);
  shape();
}

// powder: every crumb falls by itself
const CRUMBS = 700;
const crumbs = new THREE.InstancedMesh(
  new THREE.IcosahedronGeometry(1, 0),
  new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 1,
    emissive: 0x51618c }), CRUMBS);
crumbs.frustumCulled = false;
scene.add(crumbs);
const bits = Array.from({ length: CRUMBS },
  () => ({ p: V(0, -9, 0), v: V(), s: 0 }));
let nextBit = 0;
function puff(p, n, speed, up, ring = 0) {
  for (let i = 0; i < n; i++) {
    const b = bits[nextBit++ % CRUMBS];
    const a = 2 * PI * random();
    const k = speed * (.35 + random());
    b.p.set(p.x + ring * cos(a), p.y,
      p.z + ring * sin(a));
    b.v.set(k * cos(a), up * random() ** .7,
      k * sin(a));
    b.s = .005 + .02 * random() ** 3;
  }
}
const pose = new THREE.Object3D();
function fall(dt) {
  bits.forEach((b, i) => {
    if (b.p.y > -5) {
      b.v.y -= G * dt;
      b.p.addScaledVector(b.v, dt);
      if (b.p.y < level(b.p.x, b.p.z))
        b.p.y = -9;
    }
    pose.position.copy(b.p);
    pose.rotation.set(i, i * 2 + b.p.y * 9,
      0);
    pose.scale.setScalar(b.s);
    pose.updateMatrix();
    crumbs.setMatrixAt(i, pose.matrix);
  });
  crumbs.instanceMatrix.needsUpdate = true;
}

// a carrot off a face is on its own
function letGo(n, vx, vz, twist) {
  n.on = false; n.twist = twist;
  n.p = n.mesh.position.clone();
  n.v = V(vx, .25, vz);
  const f = FRONT.clone()
    .applyQuaternion(n.mesh.quaternion);
  n.yaw = atan2(f.x, f.z);
  n.pitch = -Math.asin(f.y);
  n.roll = 0; n.spin = 6.5;
}
function tumble(n, dt) {
  const thick = n.len * .13;
  for (let i = 0; i < 8; i++) {
    const h = dt / 8;
    n.v.y -= G * h;
    n.p.addScaledVector(n.v, h);
    const y = level(n.p.x, n.p.z) + thick;
    const fast = hypot(n.v.x, n.v.z);
    if (n.p.y < y) {
      n.p.y = y;
      if (n.v.y < -.6) {
        puff(n.p, 10, .4, .9);
        n.v.y *= -.36; n.spin *= .45;
        n.v.x *= .8; n.v.z *= .8;
      } else n.v.y = 0;
    }
    if (n.v.y === 0) { // rolling to a stop
      n.v.x *= exp(-3.2 * h);
      n.v.z *= exp(-3.2 * h);
      n.roll += fast / thick * h;
      const flat = PI * Math.round(
        n.pitch / PI);
      n.pitch += (flat - n.pitch) * 14 * h;
      n.yaw += fast * n.twist * h;
    } else n.pitch += n.spin * h;
  }
  n.mesh.position.copy(n.p);
  n.mesh.quaternion.copy(
    turnBy(UP, n.yaw))
    .multiply(turnBy(RIGHT, n.pitch))
    .multiply(turnBy(FRONT, n.roll));
}

// read a list of [second, ...values]
function read(keys, t) {
  let i = 0;
  while (i < keys.length - 2 &&
    t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1] || a;
  const x = (t - a[0]) / (b[0] - a[0] || 1);
  const u = b[0] === BONK && x < 1 ?
    x * x : ease(x); // crash at full speed
  return a.slice(1).map((v, k) =>
    v + (b[k + 1] - v) * u);
}

// three balls that lean on each other
function stand(s, t) {
  let { x, z } = s, y = 0;
  for (const [t0, dt, dx] of s.hops) {
    const h = t - t0;
    if (h <= 0) continue;
    const u = min(h, dt);
    x += dx * u / dt;
    y += h < dt ? G * u * (dt - u) / 2 : 0;
  }
  let q = 1;
  for (const [t0, a] of s.jolts)
    if (t > t0) q -= a * exp(-9 * (t - t0))
      * sin(26 * (t - t0));
  const [lean, aim] = read(s.moves, t);
  const [r0, r1] = s.r;
  const way = V(sin(aim), 0, cos(aim));
  const tip = (a) => way.clone()
    .multiplyScalar(sin(a))
    .addScaledVector(UP, cos(a));
  const wide = 1 / sqrt(q);
  s.base.position.set(x,
    y - .045 + r0 * .96 * q, z);
  s.base.scale.set(wide, q, wide);
  const axis = UP.clone().cross(way);
  s.base.quaternion.copy(
    turnBy(axis, lean * .25));
  s.belly.position.copy(s.base.position)
    .addScaledVector(tip(lean * .8),
      (r0 + r1) * .8 * q);
  s.belly.quaternion.copy(
    turnBy(axis, lean));
  s.belly.scale.copy(s.base.scale);
  return { up: tip(lean * 1.35), q,
    bent: turnBy(axis, lean * .8) };
}
function seat(s, head, t) {
  const { up, q, bent } = stand(s, t);
  const [turn, nod, tilt] =
    read(head.looks, t);
  return [s.belly.position.clone()
    .addScaledVector(up,
      (s.r[1] + head.r) * .88 * q),
    bent.multiply(turnBy(UP, turn))
      .multiply(turnBy(RIGHT, nod))
      .multiply(turnBy(FRONT, tilt))];
}

// a thrown head: only gravity steers it
function toss(head, to, t0, time, spin) {
  at(t0, () => {
    const p = head.position.clone();
    const q = head.quaternion.clone();
    const [end, look] =
      seat(to, head, t0 + time);
    const v = end.sub(p)
      .divideScalar(time);
    v.y += G * time / 2;
    head.on = null;
    head.fly = (t) => {
      const h = t - t0, u = h / time;
      head.position.copy(p)
        .addScaledVector(v, h);
      head.position.y -= G * h * h / 2;
      head.quaternion.copy(turnBy(FRONT,
        spin * 2 * PI * u)).multiply(
        q.clone().slerp(look, u));
    };
  });
  at(t0 + time, () => {
    head.on = to;
    jolt(to, t0 + time, .3);
    puff(head.position.clone()
      .addScaledVector(UP, -head.r * .8),
      60, .9, 1.1, to.r[1] * .6);
  });
}

// hop: up and down in dt, on gravity alone
function hop(s, t0, dt, dx) {
  s.hops.push([t0, dt, dx]);
  jolt(s, t0 - .1, .16);
  jolt(s, t0 + dt, .22);
  at(t0 + dt, () => {
    const p = s.base.position;
    press(p.x, p.z, s.r[0] * .8);
    puff(V(p.x, .02, p.z), 45, .7, .9,
      s.r[0] * .8);
  });
}

// two twigs, for whoever finds the TODO
function twigs(s) {
  s.arms = [-1, 1].map((side) => {
    const a = new THREE.Group();
    for (const [len, turn, z] of [
      [2, 0, 0], [.5, .7, 1.4],
      [.5, -.6, 1.6]]) {
      const g = new THREE.CylinderGeometry(
        .03, .05, len, 6).rotateX(PI / 2)
        .translate(0, 0, len / 2);
      const m = mesh(g,
        solid(0x4a2f1c, 1), a);
      m.position.z = z;
      m.rotation.y = turn;
    }
    a.scale.setScalar(s.r[1]);
    a.position.copy(on(s.belly,
      side * 1.3, .2));
    a.rotation.set(-.5, side * 1.2, 0);
    s.belly.add(a);
    return a;
  });
}
function give(s, friend) {
  us.forEach(twigs);
  const n = friend.nose, t0 = 2.6;
  at(t0, () => {
    const from = n.mesh.position.clone();
    n.hand = (t) => {
      const u = ease((t - t0) / 1.1);
      const { head } = friend;
      n.mesh.position.copy(on(head, 0,
        -.04)).applyQuaternion(
        head.quaternion).add(head.position)
        .lerp(from, 1 - u);
      n.mesh.position.z += .3 *
        sin(PI * u);
      n.mesh.quaternion.slerp(
        head.quaternion, u * u);
      const [arm] = s.arms;
      const p = n.mesh.position;
      arm.lookAt(p);
      arm.scale.z = p.distanceTo(arm
        .getWorldPosition(V())) / 2;
      if (u < 1) return;
      arm.scale.setScalar(s.r[1]);
      arm.rotation.set(-.5, -1.2, 0);
      n.hand = null; n.on = true;
    };
  });
}

function help(friend) {
  const s = this;
  for (let i = 0; i < 3; i++)
    hop(s, 1.2 + i * .4, .27, -.175);
  if (arms) return give(s, friend);
  // no arms, so: bend down, nose first
  s.moves.push([2.3, 0, -1.05],
    [2.85, .5, -1], [3.1, .46, -1],
    [3.35, .28, -1], [3.6, .24, -1],
    [3.85, 0, -1.05]);
  s.head.looks.push([.3, -.5, 0, 0],
    [.55, -.9, .1, 0], [2.3, -.9, .1, 0],
    [2.75, -.45, .1, 0], [3, -.45, .1, 0],
    [3.3, -.4, .4, 0], [3.6, -.4, .4, 0],
    [3.85, -.85, 0, 0]);
  s.nose.drop(2.95, -.35, .3, -4.8);
  friend.moves.push([.45, 0, .9],
    [.8, .3, .9], [1.25, .3, .9],
    [1.6, 0, .9], [2.4, 0, .9],
    [2.8, .16, .9], [3.6, .2, .9],
    [3.85, 0, .9]);
  friend.head.looks.push([.35, .5, 0, 0],
    [.7, .45, .42, 0], [1.25, .45, .42, 0],
    [1.55, 1.05, .1, 0], [2.4, 1, .1, 0],
    [2.75, .8, .3, 0], [3.6, .5, .42, 0],
    [3.85, .9, 0, 0]);
}

function fix([a, b]) {
  if (arms) return; // nothing to fix
  // both bend down. at the same time.
  const go = (s, lean, aim) =>
    s.moves.push([BONK - .27, 0, aim],
      [BONK, lean, aim],
      [BONK + .14, -.26, aim],
      [BONK + .5, .06, aim],
      [BONK + .8, 0, aim]);
  go(a, .56, 1.75); go(b, .4, -1.3);
  a.head.looks.push([BONK - .25, .9, 0, 0],
    [BONK, .8, .3, 0],
    [BONK + .8, -.2, .02, -.1]);
  b.head.looks.push([BONK - .25, -.85, 0, 0],
    [BONK, -.8, .3, 0],
    [BONK + .6, .2, .02, .09]);
  at(BONK, () => puff(a.head.position.clone()
    .lerp(b.head.position, .55), 150,
    1.5, 2.2, .06));
  toss(a.head, b, BONK, .9, -1);
  toss(b.head, a, BONK, .66, 1);
}

const me = snowman({ x: -.5, z: 0,
  r: [.33, .24, .19], hat: topHat,
  buttons: 2 });
const you = snowman({ x: .9, z: .04,
  r: [.255, .185, .15], hat: beanie,
  buttons: 2 });
const us = [me, you];
scarf(me.r[1], me.belly);

you.help = help;

// a wood of fir trees, snow on every tip
const TWIGS = 3200;
function wood(places) {
  const twig = new THREE.ConeGeometry(
    .016, .24, 4).rotateX(PI / 2)
    .translate(0, 0, .1);
  const w = new THREE.InstancedMesh(twig,
    solid(0xffffff, 1),
    TWIGS * places.length);
  const o = new THREE.Object3D();
  const c = new THREE.Color();
  o.rotation.order = 'YXZ';
  let n = 0;
  for (const [x, z, tall] of places)
    for (let i = 0; i < TWIGS; i++) {
      const u = 1 - sqrt(i / TWIGS);
      const step = (u * 11) % 1;
      const wide = .34 * (1 - u) + .02;
      const a = i * 2.39996;
      const r = wide * (1.1 - .6 * step)
        * (.8 + .25 * random());
      o.position.set(x + tall * r * sin(a),
        land(x, z) + tall * (.1 + .9 * u),
        z + tall * r * cos(a));
      o.rotation.set(.5 + .25 * random(),
        a, 0);
      o.scale.setScalar(tall *
        (.62 - .3 * u));
      o.updateMatrix();
      w.setMatrixAt(n, o.matrix);
      const lit = z > -5 ? 1 : .35;
      const white = random() < .34 *
        (1 - step) ? .6 * lit : 0;
      w.setColorAt(n++, c.setRGB(
        .008 * lit + white, .13 * lit +
        white, .06 * lit + white * 1.2));
    }
  w.receiveShadow = true;
  scene.add(w);
}
const XMAS = [.12, -4.6, 1.9];
wood([XMAS, [-2.2, -6, 2.7],
  [-3.5, -7.5, 3.3], [-1.2, -8, 2.8],
  [1.7, -7, 2.9], [2.9, -6.2, 2.6],
  [3.9, -8.5, 3.6], [.7, -9.5, 3],
  [-5, -9, 3.5], [5.4, -8, 3]]);

// one of them has lights on
const BULBS = 110;
const bulbs = new THREE.InstancedMesh(
  new THREE.SphereGeometry(.026, 10, 8),
  new THREE.MeshBasicMaterial(
    { fog: false }), BULBS);
for (let i = 0; i < BULBS; i++) {
  const u = 1 - sqrt((i + .5) / BULBS);
  const a = i * 2.39996;
  const r = XMAS[2] * (.36 * (1 - u) + .03);
  pose.position.set(XMAS[0] + r * sin(a),
    land(XMAS[0], XMAS[1]) + XMAS[2] *
    (.1 + .92 * u), XMAS[1] + r * cos(a));
  pose.rotation.set(0, 0, 0);
  pose.scale.setScalar(1);
  pose.updateMatrix();
  bulbs.setMatrixAt(i, pose.matrix);
  bulbs.setColorAt(i, new THREE.Color(
    [0xffb347, 0xff3a2a, 0xffc766,
      0x35d06a, 0x4a8cff][i % 5])
    .multiplyScalar(1.7));
}
scene.add(bulbs);
const glow = new THREE.PointLight(
  0xffb06a, 4.5, 7, 1.6);
glow.position.set(XMAS[0], .7, -3.1);
scene.add(glow);

// moon behind, a porch lamp in front
scene.add(new THREE.HemisphereLight(
  0x5c7dd6, 0x1c2748, .75));
const moon = new THREE.DirectionalLight(
  0x8fb4ff, 2.4);
moon.position.set(-3, 4, -3.5);
const lamp = new THREE.SpotLight(
  0xffe0bd, 90, 14, .42, .7, 1.8);
lamp.position.set(2.6, 3.1, 4.6);
lamp.target.position.set(0, .5, 0);
for (const l of [moon, lamp]) {
  l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048);
  l.shadow.radius = 2;
  l.shadow.normalBias = .012;
  scene.add(l, l.target);
}
Object.assign(moon.shadow.camera, {
  left: -2.5, right: 2.5, top: 3,
  bottom: -2.5, near: 1, far: 12 });

// snowfall
const sky = new THREE.BufferGeometry();
sky.setAttribute('position',
  new THREE.BufferAttribute(
    Float32Array.from({ length: FLAKES * 3 },
    (_, i) => i % 3 == 0 ? random() * 9 - 4.5
      : i % 3 == 1 ? random() * 4
      : 3.6 - 9 * random()), 3));
const flakes = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { t: { value: 0 },
    px: { value: H } },
  vertexShader: `uniform float t, px;
  varying float a;
  void main() {
    vec3 p = position;
    float k = fract(p.x * 91.7);
    p.y = mod(p.y - t * (.42 + .3 * k), 4.);
    p.x += .1 * sin(t * (.8 + k) + k * 40.)
      - .12 * t;
    vec4 v = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * v;
    float s = px * (.02 + .022 * k) / -v.z;
    gl_PointSize = max(s, 1.5);
    a = .85 * min(1., s / 3.) *
      smoothstep(1., 2.6, -v.z);
  }`,
  fragmentShader: `varying float a;
  void main() {
    float d = length(gl_PointCoord - .5);
    gl_FragColor = vec4(.75, .84, 1.,
      a * smoothstep(.5, .1, d));
  }` });
const fallen = new THREE.Points(sky, flakes);
fallen.frustumCulled = false;
scene.add(fallen);

const fx = new EffectComposer(gl,
  new THREE.WebGLRenderTarget(W, H, {
    type: THREE.HalfFloatType,
    samples: 4 }));
fx.addPass(new RenderPass(scene, camera));
fx.addPass(new UnrealBloomPass(
  new THREE.Vector2(W, H), .35, .6, .9));
fx.addPass(new OutputPass());

// second, distance, height looked at
const SHOT = [[0, 5.45, .98],
  [2.3, 5.1, .94], [4.15, 4.95, .92],
  [4.75, 5.9, 1.12], [5, 5.9, 1.12],
  [5.6, 4.75, .87], [7.2, 4.75, .87]];
function film(t) {
  const [d, y] = read(SHOT, t);
  const k = t > BONK && !arms ? .02 *
    exp(-9 * (t - BONK)) : 0;
  camera.position.set(k * sin(t * 90),
    y + d * .13, d);
  camera.lookAt(k * sin(t * 90),
    y + k * cos(t * 70), 0);
}

shape();
press(me.x, me.z, me.r[0] * .8);
press(you.x, you.z, you.r[0] * .8);

const arms = undefined; // TODO
me.nose.drop();
you.help(me);
fix(us);
// it got worse

export function frame(f) {
  const t = f / 30;
  play(t);
  for (const s of us) stand(s, t);
  for (const s of us) move(s, t);
  film(t);
  fx.render();
  const noses = us.filter(
    (s) => s.nose.on).length;
  return { noses };
}

function play(t) {
  plan.sort((a, b) => a[0] - b[0]);
  while (plan.length && plan[0][0] <=
    t + 1e-6) plan.shift()[1]();
  flakes.uniforms.t.value = t;
  fall(1 / 30);
}
function move({ head, nose }, t) {
  if (head.on) {
    const [p, q] = seat(head.on, head, t);
    head.position.copy(p);
    head.quaternion.copy(q);
  } else head.fly(t);
  if (nose.hand) return nose.hand(t);
  if (!nose.on) return tumble(nose, 1 / 30);
  nose.mesh.position.copy(
    on(head, 0, -.04)).applyQuaternion(
    head.quaternion).add(head.position);
  nose.mesh.quaternion.copy(
    head.quaternion);
}
