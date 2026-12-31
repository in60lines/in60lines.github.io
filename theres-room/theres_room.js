// in60lines
// One follower, one tree.
import * as THREE from 'three';

const FOLLOWERS = 3; // make it one more
if (!(FOLLOWERS > 0 && FOLLOWERS < 41))
  throw Error('this hill fits 1 to 40');

const { sin, cos, sqrt, exp, abs, min, max,
  floor, ceil, round, sign, PI } = Math;
const TAU = PI * 2, rnd = Math.random;
const clamp = (x, a = 0, b = 1) =>
  min(b, max(a, x));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (x) => { x = clamp(x);
  return x * x * (3 - 2 * x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));
const V3 = (x = 0, y = 0, z = 0) =>
  new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);

// When things happen, in frames
export const FRAMES = 240; // 8 s
const PLANT = [30, 71]; // first, last tree
const GROW = 26; // a tree needs a second
const NEXT = 97; // somebody new comes up
const TRY = [108, 118, 128]; // up, up, up
const NOTICE = 126; // the trees look down
const HOP = [139, 154]; // and make room
const ROOM = 14; // for this many more
const SIGNS = 163; // the first of those
const HOPS = 11; // frames in the air

// ---- the light ---------------------------
const W = innerWidth, H = innerHeight;
const gl = new THREE.WebGLRenderer(
  { antialias: true,
    preserveDrawingBuffer: true });
gl.setSize(W, H);
gl.autoClear = false;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const eye = new THREE.PerspectiveCamera(45,
  W / H, .08, 120);
// a low sun, right behind the trees
const SUN = V3(.065, .262, -1).normalize();
const FRONT = 10.7; // where the next one is
const sunEye = new THREE.OrthographicCamera(
  -7, 7, 5, -5, 1, 60);
sunEye.position.copy(SUN).multiplyScalar(26)
  .add(V3(0, 1.4, 4));
sunEye.lookAt(0, 1.4, 4);
sunEye.updateMatrixWorld();
sunEye.layers.set(1);
const dark = new THREE.WebGLRenderTarget(
  1536, 1096);
dark.depthTexture = new THREE.DepthTexture(
  1536, 1096, THREE.UnsignedIntType);
const ALL = { sunDir: { value: SUN },
  sunMap: { value: null },
  sunView: { value: new THREE.Matrix4()
    .multiplyMatrices(
      sunEye.projectionMatrix,
      sunEye.matrixWorldInverse) },
  asShadow: { value: 0 }, time: { value: 0 },
  open: { value: 0 } };

const NOISE = `
  float h2(vec2 p) { p = fract(p * vec2(
    .1031, .1130)); p += dot(p, p.yx + 33.3);
    return fract((p.x + p.y) * p.x); }
  float n2(vec2 p) { vec2 i = floor(p),
    f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)),
      f.x), mix(h2(i + vec2(0, 1)),
      h2(i + vec2(1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5;
    for (int i = 0; i < 4; i++) {
      s += a * n2(p); p = mat2(1.6, 1.2,
        -1.2, 1.6) * p + 7.3; a *= .5; }
    return s; }
  vec3 rgb(int c) { return pow(vec3(c >> 16,
    (c >> 8) & 255, c & 255) / 255.,
    vec3(2.2)); }`;
// what every surface shares: the sun, the
// shadow, the air in between, the film
const COMMON = NOISE + `
  uniform vec3 sunDir; uniform mat4 sunView;
  uniform highp sampler2D sunMap;
  uniform float asShadow, time, open;
  varying vec3 wp;
  float lit(vec3 p, float soft) {
    vec4 q = sunView * vec4(p, 1.);
    vec3 s = q.xyz / q.w * .5 + .5;
    if (abs(s.x - .5) > .49 || abs(s.y - .5)
      > .49) return 1.;
    float a = h2(gl_FragCoord.xy) * 6.28;
    float k = 0.;
    for (int i = 0; i < 9; i++) {
      float r = sqrt((float(i) + .5) / 9.) *
        soft;
      float t = a + float(i) * 2.4;
      k += step(s.z - .0012, texture2D(
        sunMap, s.xy + r * vec2(cos(t),
        1.4 * sin(t))).r); }
    return k / 9.; }
  vec3 film(vec3 c) {
    // far things take the colour of the air
    float d = distance(wp, cameraPosition);
    c = mix(c, rgb(0xe58a78),
      1. - exp(-pow(d / 60., 1.6)));
    vec3 v = normalize(wp - cameraPosition);
    c += vec3(1., .55, .25) * .16 * (.4 +
      .3 * open) * pow(max(dot(v, sunDir),
      0.), 14.) * smoothstep(2., 14., d);
    c = 1. - exp(-c * 1.35);
    return pow(c, vec3(1. / 2.2)); }`;
const paint = (vertex, fragment, uniforms,
  more) => new THREE.ShaderMaterial({
  uniforms: { ...ALL, ...uniforms },
  vertexShader: 'varying vec3 wp;' + NOISE +
    'uniform float time; uniform vec3 ' +
    'sunDir;' + vertex,
  fragmentShader: COMMON + fragment,
  ...more });
const cast = (o) => { o.layers.enable(1);
  o.frustumCulled = false; scene.add(o);
  return o; };
const shape = (names, index) => {
  const g = new THREE.BufferGeometry();
  for (const [n, [a, k]] of
    Object.entries(names)) g.setAttribute(n,
    new THREE.Float32BufferAttribute(a, k));
  if (index) g.setIndex(index);
  return g; };

// ---- where everybody stands --------------
// rows of 3, 4, 5... and a gap that opens
// in the middle when they make room
const rows = [];
for (let n = FOLLOWERS, k = 3; n > 0; k++) {
  const m = n <= k + 1 ? n : k;
  rows.push(m); n -= m; }
const spots = [];
rows.forEach((n, r) => {
  const s = n > 3 ? 1.95 : 2.2;
  const left = ceil(n / 2);
  for (let j = 0; j < n; j++) {
    const out = j < left ? left - 1 - j :
      j - left;
    spots.push({
      from: V3((j - (n - 1) / 2) * s, 0,
        -2.7 * r - .5 * (j % 2)),
      to: V3(j < left ? -1.1 - 1.95 * out :
        2.75 + 1.8 * out, 0, -2.7 * r - .3 +
        (j < left ? .75 : -1.2) * out)
    }); } });

// ---- three trees are three kinds ---------
const KINDS = [
  { leaf: 'bloom', a: '#ffa3c8',
    b: '#ff6fa8', c: '#ffdcea', wide: 1.62,
    tall: 1.22, high: 3.45, trunk: 1.5 },
  { leaf: 'fan', a: '#ffc928',
    b: '#ff9a12', c: '#ffe98a', wide: 1.50,
    tall: 1.52, high: 3.35, trunk: 1.35 },
  { leaf: 'bloom', a: '#9a86ff',
    b: '#7a55f2', c: '#cdbfff', wide: 1.60,
    tall: 1.22, high: 3.3, trunk: 1.45 },
  { leaf: 'maple', a: '#ff6a3d',
    b: '#d9271f', c: '#ffb14a', wide: 1.55,
    tall: 1.3, high: 3.35, trunk: 1.4 },
  { leaf: 'fan', a: '#a5d94e',
    b: '#4f9e2f', c: '#e2f59a', wide: 1.6,
    tall: 1.3, high: 3.35, trunk: 1.4 },
  { leaf: 'bloom', a: '#fff3e2',
    b: '#ffd0a8', c: '#ffffff', wide: 1.6,
    tall: 1.2, high: 3.4, trunk: 1.45 }];

// one flower or leaf, drawn
const petal = (x, kind, s) => {
  const g = x.createRadialGradient(0, 0, 2,
    0, 0, s * 1.1);
  g.addColorStop(0, kind.b);
  g.addColorStop(.45, kind.a);
  g.addColorStop(1, kind.c);
  x.fillStyle = g; x.beginPath();
  if (kind.leaf === 'bloom') {
    for (let k = 0; k < 5; k++) {
      x.rotate(TAU / 5); x.beginPath();
      x.ellipse(0, -s * .58, s * .40, s *
        .50, 0, 0, TAU); x.fill(); }
    x.fillStyle = kind.b; x.beginPath();
    x.arc(0, 0, s * .11, 0, TAU);
  } else if (kind.leaf === 'fan') {
    x.moveTo(0, s * .8);
    x.quadraticCurveTo(-s * .5, s * .2, -s *
      1.05, -s * .25);
    x.quadraticCurveTo(-s * .7, -s, -s * .1,
      -s * .75);
    x.lineTo(0, -s * .45);
    x.lineTo(s * .1, -s * .75);
    x.quadraticCurveTo(s * .7, -s, s * 1.05,
      -s * .25);
    x.quadraticCurveTo(s * .5, s * .2, 0,
      s * .8);
  } else for (let k = 0; k <= 10; k++) {
    const q = k % 2 ? s * .5 : s * 1.1;
    const u = k / 10 * TAU;
    x.lineTo(q * sin(u), -q * cos(u)); }
  x.fill(); };
const picture = (c) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t; };
const paper = (w, h = w) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')]; };
// a twig full of them
const twig = (kind) => {
  const [c, x] = paper(256);
  const n = kind.leaf === 'bloom' ? 15 : 19;
  for (let i = 0; i < n; i++) {
    const r = 92 * sqrt((i + .4) / n);
    const t = i * 2.4 + rnd();
    x.save();
    x.translate(128 + r * cos(t), 128 + r *
      sin(t));
    x.rotate(rnd() * TAU);
    petal(x, kind, 25 + 9 * rnd());
    x.restore(); }
  return picture(c); };

// how a whole tree moves: it is planted at
// `at`, squashed, bent, and grown to `age`
const MOVE = `
  uniform vec3 at; uniform vec2 squash, bend;
  uniform float age, seed;
  float ripe(float born) { return clamp((age
    * 1.34 - born) / .30, 0., 1.); }
  vec3 stand(vec3 p) {
    float h = max(p.y, 0.);
    p.xz *= squash.x; p.y *= squash.y;
    p.xz += bend * h * h * .05;
    p.x += .012 * h * sin(time * 1.7 + seed +
      h * .5);
    return p + at; }`;

// ---- a tree that grows towards light -----
const STEP = .13, REACH = .30;
const X = V3(), Y = V3(), Z = V3();
const M = new THREE.Matrix4();
function plantTree(follower, i) {
  const kind = KINDS[i % KINDS.length];
  const heart = V3(0, kind.high, 0);
  const lights = [], wood = [];
  // a crown is a pile of clouds
  const puffs = [];
  for (let k = 0; k < 15; k++) {
    const y = 1 - 1.72 * (k + .5) / 15;
    const a = k * 2.4 + i, r = sqrt(1 - y *
      y) * .74;
    const s = .50 + .16 * rnd();
    puffs.push({ s, c: V3(cos(a) * r *
      kind.wide, y * .74 * kind.tall, sin(a)
      * r * kind.wide).add(heart) }); }
  while (lights.length < 760) {
    const { c, s } = puffs[lights.length %
      15];
    const p = V3(rnd() * 2 - 1, rnd() * 2 -
      1, rnd() * 2 - 1);
    const r = p.length();
    if (r > 1 || r < rnd() * .8) continue;
    lights.push({ p: p.multiplyScalar(s)
      .add(c), near: 0, d: 1e9 }); }
  const grow = (p, up) => {
    const n = wood.push({ p, up, r: 0,
      kids: [], born: up < 0 ? 0 :
      wood[up].born + STEP }) - 1;
    if (up >= 0) wood[up].kids.push(n);
    for (const l of lights) {
      const d = l.p.distanceTo(p);
      if (d < l.d) { l.d = d; l.near = n; } }
    return n; };
  let top = grow(V3(0, -.05, 0), -1);
  const lean = rnd() * TAU;
  for (let y = .08; y < kind.trunk;
    y += STEP) top = grow(V3(.10 * sin(y *
      2.2 + lean) - .10 * sin(lean), y, .08 *
      sin(y * 1.7 + lean)), top);
  for (let k = 0; k < 90; k++) {
    const pull = new Map();
    for (const l of lights)
      if (l.d > REACH) {
        const v = l.p.clone().sub(
          wood[l.near].p).normalize();
        if (pull.has(l.near))
          pull.get(l.near).add(v);
        else pull.set(l.near, v); }
    for (const [n, v] of pull) {
      v.normalize();
      v.x += .4 * (rnd() - .5);
      v.y += .4 * (rnd() - .5) + .05;
      v.z += .4 * (rnd() - .5);
      grow(v.normalize()
        .multiplyScalar(STEP)
        .add(wood[n].p), n); } }
  for (let n = wood.length - 1; n >= 0;
    n--) { const w = wood[n];
    w.r = w.kids.length ? w.kids.reduce(
      (s, k) => s + wood[k].r ** 2.1, 0) **
      (1 / 2.1) : .0088; }
  const far = wood.reduce((s, w) =>
    max(s, w.born), 0);
  // five toes to stand on, and to walk with
  for (let k = 0; k < 5; k++) {
    const a = (k + .3 + .3 * rnd()) / 5 *
      TAU;
    let up = 2;
    [[.13, .16], [.24, .07], [.36, .02],
      [.47, -.03]].forEach(([d, y], j) => {
      wood.push({ p: V3(cos(a) * d, y,
        sin(a) * d), up, r: wood[1].r * (.50
        - .115 * j), kids: [], born: .1 });
      wood[up].kids.push(wood.length - 1);
      up = wood.length - 1; }); }
  const me = { i, kind, uni: {
    at: { value: V3() }, age: { value: 0 },
    squash: { value: new THREE.Vector2(1,
      1) }, bend: { value: new
      THREE.Vector2() }, seed: { value: i *
      2.1 }, heart: { value: heart },
    size: { value: V3(kind.wide + .2,
      kind.tall + .2, kind.wide + .2) } } };

  // the wood
  const mid = [], rad = [], born = [];
  const q = [];
  const tube = (list) => {
    const N = wood[list[1]].r > .05 ? 10 : 5;
    let ref = V3(.3, .1, 1);
    list.forEach((n, j) => { const w =
      wood[n];
      const a = wood[list[max(0, j - 1)]].p;
      const b = wood[list[min(list.length -
        1, j + 1)]].p;
      Z.subVectors(b, a).normalize();
      X.crossVectors(ref, Z).normalize();
      Y.crossVectors(Z, X);
      ref = V3().crossVectors(X, Z)
        .negate();
      const own = j ? w.r : min(w.r,
        wood[list[1]].r);
      for (let k = 0; k <= N; k++) {
        const u = k / N * TAU;
        const d = X.clone().multiplyScalar(
          cos(u)).addScaledVector(Y,
          sin(u));
        const r = own * (1 + (N > 5 ? .07 *
          sin(u * 3 + w.p.y * 3) : 0));
        mid.push(w.p.x, w.p.y, w.p.z);
        rad.push(d.x * r, d.y * r, d.z * r);
        born.push(w.born / far);
        if (j && k < N) {
          const c = born.length - 1;
          q.push(c, c - N - 1, c + 1, c + 1,
            c - N - 1, c - N); } } }); };
  const roads = [[0]];
  while (roads.length) {
    const road = roads.pop();
    let n = road.at(-1);
    while (wood[n].kids.length) {
      const [a, ...b] = [...wood[n].kids]
        .sort((x, y) => wood[y].r -
          wood[x].r);
      for (const k of b) roads.push([n, k]);
      road.push(n = a); }
    if (road.length > 1) tube(road); }
  cast(new THREE.Mesh(shape({ position:
    [mid, 3], rad: [rad, 3], born: [born, 1]
    }, q), paint(MOVE + `
    attribute vec3 rad; attribute float born;
    varying vec3 n, o;
    void main() {
      float r = ripe(born * .9);
      n = normalize(rad); o = position;
      vec3 p = position + rad * r;
      wp = stand(p);
      gl_Position = projectionMatrix *
        viewMatrix * vec4(wp, 1.); }`, `
    varying vec3 n, o; uniform vec3 heart;
    void main() {
      if (asShadow > .5) { gl_FragColor =
        vec4(1.); return; }
      float g = fbm(vec2(atan(o.z, o.x) * 3.,
        o.y * 2.) + fbm(o.xy * 5.));
      vec3 c = mix(rgb(0x4a2c26),
        rgb(0xa06a4c), g);
      vec3 v = normalize(cameraPosition -
        wp);
      float side = 1. - max(dot(n, v), 0.);
      float s = max(dot(n, sunDir), 0.);
      float crown = smoothstep(-.4, 1.2, o.y
        - heart.y + 1.2);
      vec3 l = mix(rgb(0xb98cb0),
        rgb(0x7f6a9c), .5 - .5 * n.y) *
        (1. - .45 * crown);
      l += vec3(1.5, .72, .34) * (s * .9 +
        pow(side, 3.) * .9) * (.55 + .45 *
        open);
      gl_FragColor = vec4(film(c * l), 1.); }
    `, me.uni, { side: THREE.DoubleSide })));

  // the crown: twigs of flowers on the thin
  // wood, the sun comes through the rim
  const thin = wood.filter((w) => w.r < .03
    && w.p.y > kind.trunk);
  const N = 3600, pos = [], rot = [];
  const own = [], puff = [];
  const E = new THREE.Euler();
  const Q = new THREE.Quaternion();
  for (let k = 0; k < N; k++) {
    const w = thin[floor(rnd() *
      thin.length)];
    const p = w.p.clone().add(V3(rnd() - .5,
      rnd() - .5, rnd() - .5)
      .multiplyScalar(.36));
    const c = puffs.reduce((a, b) =>
      a.c.distanceTo(p) / a.s <
      b.c.distanceTo(p) / b.s ? a : b);
    X.subVectors(p, c.c).divideScalar(c.s);
    puff.push(X.x, X.y, X.z);
    Q.setFromEuler(E.set((rnd() - .5) * 1.9,
      (rnd() - .5) * 1.9, rnd() * TAU));
    pos.push(p.x, p.y, p.z);
    rot.push(Q.x, Q.y, Q.z, Q.w);
    own.push(.24 + .13 * rnd(),
      w.born / far * .72 + .28 * rnd(),
      rnd()); }
  const g = new THREE
    .InstancedBufferGeometry();
  g.setAttribute('position', new
    THREE.Float32BufferAttribute([-.5, -.5,
      0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0],
      3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const each = (n, a, k) => g.setAttribute(n,
    new THREE.InstancedBufferAttribute(
      new Float32Array(a), k));
  each('pos', pos, 3); each('rot', rot, 4);
  each('own', own, 3); each('puff', puff, 3);
  g.instanceCount = N;
  cast(new THREE.Mesh(g, paint(MOVE + `
    attribute vec3 pos, own, puff;
    attribute vec4 rot; varying vec3 b;
    uniform vec3 heart, size;
    varying vec2 at2; varying float thick;
    varying vec3 n; varying float s;
    void main() {
      at2 = position.xy + .5; s = own.z;
      float r = ripe(own.y);
      r = r * (1. + 1.3 * r * (1. - r));
      vec3 p = position * own.x * r;
      float a = .16 * sin(time * 2.6 + s *
        40.);
      p.xy = mat2(cos(a), sin(a), -sin(a),
        cos(a)) * p.xy;
      p += 2. * cross(rot.xyz, cross(rot.xyz,
        p) + rot.w * p);
      vec3 e = (pos - heart) / size;
      n = normalize(e * .8 + puff); b = puff;
      // how much crown is there between this
      // twig and the sun
      vec3 d = sunDir / size;
      float A = dot(d, d), B = dot(e, d);
      thick = (-B + sqrt(max(B * B - A *
        (dot(e, e) - 1.), 0.))) / A;
      wp = stand(pos + p);
      gl_Position = projectionMatrix *
        viewMatrix * vec4(wp, 1.); }`, `
    uniform sampler2D twig;
    varying vec2 at2; varying float thick, s;
    varying vec3 n, b;
    void main() {
      vec4 t = texture2D(twig, at2);
      if (t.a < .45) discard;
      if (asShadow > .5) { gl_FragColor =
        vec4(1.); return; }
      vec3 c = t.rgb / max(t.a, .6);
      c *= .86 + .28 * s;
      float glow = exp(-thick * .95);
      // it is dark between the clouds
      float deep = smoothstep(.35, 1.05,
        length(b) + .22 * b.y);
      float up = .5 + .5 * n.y;
      vec3 l = mix(rgb(0x6a4f9a),
        rgb(0xffd9d0), up) * (.30 + .75 *
        up) * mix(.45, 1.05, deep);
      l += vec3(1.9, 1.15, .62) * glow *
        mix(.4, 1., deep) * (.8 + .4 * open);
      l += vec3(.9, .5, .25) * pow(max(dot(n,
        sunDir), 0.), 1.5) * deep;
      l += c * .42 * mix(.5, 1., deep);
      gl_FragColor = vec4(film(c * l), 1.); }
    `, { ...me.uni, twig: { value:
      me.twig = twig(kind) } }, { side:
      THREE.DoubleSide })));
  return me; }
const followers = Array.from(
  { length: FOLLOWERS }, (_, i) => i + 1);
const trees = followers.map(plantTree);
const plantedAt = (i) => FOLLOWERS < 2 ?
  PLANT[0] : mix(...PLANT, i /
    (FOLLOWERS - 1));

// ---- a sprout: a stem and two leaves -----
const LEAF = [7, 12], STEM = [6, 9];
function sprout(at) {
  const uv = [], q = [];
  const sheet = (a, b, k) => {
    const o = uv.length / 3;
    for (let i = 0; i <= a; i++)
      for (let j = 0; j <= b; j++)
        uv.push(i / a, j / b, k);
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        const s = o + i * (b + 1) + j;
        q.push(s, s + 1, s + b + 1, s + 1,
          s + b + 2, s + b + 1); } };
  sheet(...STEM, 0);
  for (let k = 1; k < 5; k++)
    sheet(...LEAF, k);
  const g = shape({ position: [uv.map(() =>
    0), 3], uv3: [uv, 3] }, q);
  const o = cast(new THREE.Mesh(g, paint(`
    attribute vec3 uv3; varying vec3 u, n;
    void main() { u = uv3; n = normal;
      wp = (modelMatrix * vec4(position,
        1.)).xyz;
      gl_Position = projectionMatrix *
        viewMatrix * vec4(wp, 1.); }`, `
    varying vec3 u, n;
    void main() {
      if (asShadow > .5) { gl_FragColor =
        vec4(1.); return; }
      vec3 v = normalize(cameraPosition -
        wp);
      vec3 m = normalize(n);
      if (dot(m, v) < 0.) m = -m;
      float s = abs(u.x * 2. - 1.);
      vec3 c = mix(rgb(0x5fae2c),
        rgb(0xa6dc45), u.y);
      if (u.z < .5) c = mix(rgb(0xc9d98a),
        rgb(0x8cc63f), u.y);
      else {
        float w = fwidth(u.x) * 2. + .02;
        c = mix(c, rgb(0xdcf59a), .75 *
          smoothstep(.07 + w, .03, s));
        float r = abs(fract(u.y * 5. - s *
          1.1) - .5);
        c = mix(c, rgb(0xcdee80), .28 *
          smoothstep(.10, .02, r) *
          (1. - s)); }
      float k = lit(wp + v * .03, .004);
      vec3 l = mix(rgb(0xa79fc0),
        rgb(0xf4e0ea), .5 + .5 * m.y) *
        (.55 + .45 * max(m.y, 0.));
      l += k * vec3(1.7, 1.25, .62) * (.45 +
        .55 * abs(dot(m, sunDir)));
      l += k * vec3(1., .75, .4) * pow(1. -
        max(dot(m, v), 0.), 3.);
      gl_FragColor = vec4(film(c * l), 1.); }
    `, {}, { side: THREE.DoubleSide })));
  o.position.copy(at);
  return o; }
// h: how tall, open: how wide the leaves are,
// lean: x and z, more: the second pair
function pose(o, { h = .36, open = 1.05,
  x = 0, z = 0, more = 0, size = 1 }) {
  o.visible = size > .02;
  if (!o.visible) return;
  o.scale.setScalar(size);
  const g = o.geometry, u =
    g.attributes.uv3.array;
  const p = g.attributes.position.array;
  const spine = (t) => V3(x * t * t, h * t *
    (1 - .12 * (x * x + z * z) * t), z * t *
    t);
  const tip = spine(1);
  const knee = spine(1 - .24 * more);
  for (let i = 0; i < u.length; i += 3) {
    const [a, b, k] = [u[i], u[i + 1],
      u[i + 2]];
    if (!k) {
      const c = spine(b);
      const r = mix(.024, .015, b);
      p[i] = c.x + r * cos(a * TAU);
      p[i + 1] = c.y;
      p[i + 2] = c.z + r * sin(a * TAU);
      continue; }
    // walk along the middle vein
    const young = k > 2;
    const s = k % 2 ? 1 : -1;
    const L = young ? .20 * more : .27;
    const wide = young ? .066 * more : .098;
    let t = young ? mix(.12, .74, more) :
      open;
    let d = 0, y = 0;
    const n = 10 * b;
    for (let j = 0; j < n; j++) {
      const st = min(1, n - j) / 10;
      const ang = t + (j / 10) * (young ? .5 :
        .55);
      d += sin(ang) * st * L;
      y += cos(ang) * st * L; }
    const c = a * 2 - 1;
    const w = wide * sin(PI * min(1, b **
      .82 * .985 + .015)) ** .72 * c;
    const cup = .28 * wide * c * c *
      sin(PI * b);
    const tilt = .42; // show the upper side
    const yaw = young ? .55 : .12;
    const lx = s * d, lz = w;
    const from = young ? tip : knee;
    p[i] = from.x + lx * cos(yaw) - lz *
      sin(yaw) * s;
    p[i + 1] = from.y - .004 + y + cup -
      lz * tilt * (young ? .3 : 1);
    p[i + 2] = from.z + s * lx * sin(yaw) +
      lz * cos(yaw); }
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals(); }

// ---- a little sign with a number ---------
function sign_(n, at, who = '') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const x = c.getContext('2d');
  x.fillStyle = '#e9c48f';
  x.fillRect(0, 0, 256, 192);
  for (let k = 0; k < 26; k++) {
    x.strokeStyle = `rgba(140,84,40,${.10 +
      .16 * rnd()})`;
    x.lineWidth = 1 + 3 * rnd();
    const y = rnd() * 192, b = rnd() * 16;
    x.beginPath(); x.moveTo(0, y);
    x.bezierCurveTo(80, y + b, 170, y - b,
      256, y + b / 2); x.stroke(); }
  x.fillStyle = '#3b2230';
  x.textAlign = 'center';
  x.font = '800 46px Inter, sans-serif';
  x.fillText(who, 128, 50, 230);
  x.font = `900 ${who ? 134 : 158
    }px Inter, sans-serif`;
  x.fillText(String(n), 128, who ? 166 : 152,
    220);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const o = new THREE.Group();
  const wood = (face) => paint(`
    varying vec3 n; varying vec2 v2;
    void main() { v2 = uv; n = mat3(
      modelMatrix) * normal;
      wp = (modelMatrix * vec4(position,
        1.)).xyz;
      gl_Position = projectionMatrix *
        viewMatrix * vec4(wp, 1.); }`, `
    varying vec3 n; varying vec2 v2;
    uniform sampler2D map;
    void main() {
      if (asShadow > .5) { gl_FragColor =
        vec4(1.); return; }
      vec3 m = normalize(n);
      vec3 c = ${face ?
        'texture2D(map, v2).rgb' :
        'rgb(0xb98350)'};
      float k = lit(wp + vec3(0., .01, .03),
        .004);
      vec3 l = mix(rgb(0xa592b0),
        rgb(0xf0dfe6), .5 + .5 * m.y) * .95;
      l += k * vec3(1.5, .9, .45) * max(dot(
        m, sunDir), 0.) + k * vec3(.30, .17,
        .08);
      gl_FragColor = vec4(film(c * l), 1.); }
    `, { map: { value: t } });
  const board = new THREE.Mesh(new
    THREE.BoxGeometry(.21, .155, .02),
    [0, 0, 0, 0, 1, 0].map(wood));
  board.position.y = .215;
  const stick = new THREE.Mesh(new
    THREE.BoxGeometry(.028, .30, .016),
    wood(0));
  stick.position.set(0, .09, -.016);
  o.add(board, stick);
  for (const m of o.children) {
    m.layers.enable(1);
    m.frustumCulled = false; }
  o.position.copy(at); scene.add(o);
  return o; }

// ---- the hill ----------------------------
const LAND = `
  float land(vec2 p) {
    float b = max(-p.y - 5. - .5 * float(${
      rows.length}), 0.);
    return -.028 * b * b - .004 * p.x * p.x +
      .05 * (n2(p * .8) - .5); }`;
const h2 = (x, y) => { // same as above
  const fr = (v) => v - floor(v);
  x = fr(x * .1031); y = fr(y * .1130);
  const d = x * (y + 33.3) + y * (x + 33.3);
  x += d; y += d; return fr((x + y) * x); };
const land = (x, z) => {
  const X = x * .8, Y = z * .8;
  const i = floor(X), j = floor(Y);
  const e = (t) => t * t * (3 - 2 * t);
  const u = e(X - i), v = e(Y - j);
  const b = max(-z - 5 - .5 * rows.length,
    0);
  return -.028 * b * b - .004 * x * x + .05 *
    (mix(mix(h2(i, j), h2(i + 1, j), u),
      mix(h2(i, j + 1), h2(i + 1, j + 1), u),
      v) - .5); };
// bare soil round everything that is planted
// (and round every place that is still free)
const free = Array.from({ length: ROOM },
  (_, i) => { // rows of 2, 3, 4 and 5
    let r = 0, k = i;
    while (k > r + 1) { k -= r + 2; r++; }
    return V3((k - (r + 1) / 2) * [1.55, 1.2,
      1.05, 1][r] + .09 * sin(i * 2.6), 0,
      FRONT - [1.15, 2.7, 4.5, 6.6][r] + .2 *
      sin(i * 1.9)); });
const freeAt = (i) => SIGNS + 3.3 * i;
const beds = [...spots.map(() => new
  THREE.Vector4()), ...free.map((p) => new
  THREE.Vector4(p.x, p.z, 0, 0)),
  new THREE.Vector4()];
const SOIL = `uniform vec4 beds[${
  beds.length}];
  float soil(vec2 p) { float k = 0.;
    for (int i = 0; i < ${beds.length}; i++)
      k = max(k, smoothstep(1.25, .7, (length(
        p - beds[i].xy) + .10 * (n2(p * 9.) -
        .5) * beds[i].z / .3) / max(beds[i].z,
        .001)));
    return k; }`;
const GROUND = { beds: { value: beds } };
{ const g = new THREE.PlaneGeometry(60, 44,
    120, 110);
  g.rotateX(-PI / 2); g.translate(0, 0, -6);
  const o = new THREE.Mesh(g, paint(LAND +
    SOIL + `
    void main() { wp = position;
      wp.y = land(wp.xz);
      gl_Position = projectionMatrix *
        viewMatrix * vec4(wp, 1.); }`, SOIL +
    `void main() {
      float a = fbm(wp.xz * 1.1), b = fbm(
        wp.xz * 11.);
      vec3 c = mix(rgb(0x234a22),
        rgb(0x446a28), a * .7 + b * .4);
      float d = soil(wp.xz);
      c = mix(c, mix(rgb(0x3a2320),
        rgb(0x7a4e3a), fbm(wp.xz * 26.)), d);
      float k = lit(wp + vec3(0., .02, 0.),
        .0065);
      vec3 l = rgb(0x9a8cb8) * .75 + k *
        vec3(1.5, .86, .38) * (.55 + .35 *
        b);
      gl_FragColor = vec4(film(c * l), 1.); }
    `, GROUND));
  o.frustumCulled = false; scene.add(o);
  // grass
  const n = 30000, pos = [], own = [];
  for (let i = 0; i < n; i++) {
    const near = i < n * .36 || i > n * .86;
    const home = i > n * .86;
    const z = near ? FRONT + 2.4 - 4.6 *
      rnd() ** .9 : FRONT - 1.5 - 17 *
      rnd() ** 1.15;
    const w = near ? 1.7 : 1.2 + (13.5 - z) *
      .42;
    const x = (rnd() * 2 - 1) * w;
    const q = home ? z - FRONT + 1.1 : z;
    pos.push(x, land(x, q), q);
    own.push((near ? .10 : .13) + .11 *
      rnd(), rnd() * TAU, rnd()); }
  const blade = new THREE
    .InstancedBufferGeometry();
  blade.setAttribute('position', new THREE
    .Float32BufferAttribute([-.05, 0, 0, .05,
      0, 0, -.034, .5, .06, .034, .5, .06, 0,
      1, .24], 3));
  blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3,
    4]);
  blade.setAttribute('pos', new THREE
    .InstancedBufferAttribute(new
      Float32Array(pos), 3));
  blade.setAttribute('own', new THREE
    .InstancedBufferAttribute(new
      Float32Array(own), 3));
  blade.instanceCount = n;
  const lawn = new THREE.Mesh(blade, paint(
    SOIL + `attribute vec3 pos, own;
    varying float y, s; varying vec3 foot;
    void main() {
      y = position.y; s = own.z;
      float a = own.y, k = own.x * (1. -
        soil(pos.xz)) * (1. - .62 * soil(
        pos.xz * 1. - vec2(0., .34)));
      vec3 p = position * vec3(.75, 1., 1.);
      p = vec3(p.x * cos(a) - p.z * sin(a),
        p.y, p.x * sin(a) + p.z * cos(a));
      p.xz += y * y * .18 * vec2(sin(time *
        1.6 + pos.x * 1.3 + pos.z * .7), 0.);
      foot = pos; wp = pos + p * k;
      gl_Position = projectionMatrix *
        viewMatrix * vec4(wp, 1.); }`, `
    varying float y, s; varying vec3 foot;
    void main() {
      vec3 c = mix(rgb(0x2a5224), mix(
        rgb(0x7fa838), rgb(0xb9c451), s), y);
      float k = lit(foot + vec3(0., .09, 0.),
        .0065);
      vec3 l = rgb(0xaea2cc) * (.6 + .38 *
        y) + k * vec3(1.9, 1.15, .42) * (.25
        + .95 * y);
      gl_FragColor = vec4(film(c * l), 1.); }
    `, GROUND, { side: THREE.DoubleSide }));
  lawn.frustumCulled = false;
  scene.add(lawn); }

// ---- the sky -----------------------------
const far = new THREE.Mesh(
  new THREE.SphereGeometry(90, 48, 32),
  paint(`varying vec3 d; void main() {
    d = position; wp = position;
    gl_Position = projectionMatrix *
      modelViewMatrix * vec4(position, 1.); }`
  , `varying vec3 d; void main() {
    vec3 v = normalize(d);
    float y = v.y, x = atan(v.x, -v.z);
    vec3 c = mix(rgb(0xffa05c),
      rgb(0xf0766f), smoothstep(.02, .22,
      y));
    c = mix(c, rgb(0x9a4f9c), smoothstep(.14,
      .42, y));
    c = mix(c, rgb(0x35378c), smoothstep(.32,
      .66, y));
    c = mix(c, rgb(0x1f2266), smoothstep(.6,
      1., y));
    float q = fbm(vec2(x * 2.2, y * 9.) +
      vec2(time * .01, 4.));
    c = mix(c, mix(rgb(0xffc98e),
      rgb(0xd9709c), smoothstep(.08, .42,
      y)), smoothstep(.46, .78, q) * .55);
    float s = max(dot(v, sunDir), 0.);
    c += vec3(1., .62, .28) * (.55 * pow(s,
      24.) + .8 * pow(s, 260.));
    c += vec3(3., 2.4, 1.5) * smoothstep(
      .99935, .9996, s);
    for (int k = 0; k < 3; k++) {
      float i = float(k);
      float h = .062 - i * .026 + .06 * (fbm(
        vec2(x * (2.4 + i * 2.) + i * 9.,
        1.)) - .4);
      vec3 g = mix(rgb(0xd9706f),
        rgb(0x6d3f7c), i * .5);
      g += vec3(.5, .25, .08) * pow(s, 30.);
      c = mix(c, g, smoothstep(.003, -.003,
        y - h)); }
    c = 1. - exp(-c * 1.35);
    gl_FragColor = vec4(pow(c, vec3(1. /
      2.2)), 1.); }`, {}, { side:
    THREE.BackSide, depthWrite: false }));
far.renderOrder = -9; scene.add(far);

// ---- petals and crumbs in the air --------
const FLY = 150;
const fly = [];
{ const each = (k) => trees[k %
    trees.length];
  for (let i = 0; i < FLY; i++) {
    const t = each(i), k = t.kind;
    const a = rnd() * TAU, r = sqrt(rnd());
    const jump = i % 3;
    fly.push({ t, born: jump ? HOP[jump - 1]
      + HOPS - 1 + 5 * rnd() : plantedAt(t.i)
      + 24 + 90 * rnd(), from: V3(cos(a) * r
      * k.wide, k.high + (rnd() - .7) *
      k.tall, sin(a) * r * k.wide + .3),
      go: V3((rnd() - .5) * .9, -.75 - .5 *
      rnd(), .35 + .5 * rnd()), spin:
      rnd() * TAU, size: .055 + .03 * rnd(),
      tint: C(rnd() < .5 ? k.a : k.c) }); } }
const chip = new THREE.CircleGeometry(1, 7);
chip.scale(.62, 1, 1);
const petals = new THREE.InstancedMesh(chip,
  paint(`varying vec3 c; void main() {
    c = instanceColor;
    vec4 p = instanceMatrix *
      vec4(position, 1.); wp = p.xyz;
    gl_Position = projectionMatrix *
      viewMatrix * p; }`, `varying vec3 c;
    void main() { float k = lit(wp, .003);
      gl_FragColor = vec4(film(c * (rgb(
        0xc9aecb) + k * vec3(1.1, .7, .4))),
        1.); }`, {}, { side:
    THREE.DoubleSide }), FLY);
petals.frustumCulled = false;
fly.forEach((p, i) =>
  petals.setColorAt(i, p.tint));
scene.add(petals);
const CRUMB = 24, crumbs = [];
trees.forEach((t) => { for (const h of HOP)
  for (let i = 0; i < CRUMB; i++) {
    const a = rnd() * TAU, s = .6 + rnd();
    crumbs.push({ t, h, up: rnd() < .5,
      go: V3(cos(a) * s, 1.2 + 1.7 * rnd(),
        sin(a) * s), size: .018 + .032 *
        rnd() }); } });
const dirt = new THREE.InstancedMesh(new
  THREE.IcosahedronGeometry(1, 0), paint(`
  varying vec3 n; void main() { n = normal;
    vec4 p = instanceMatrix * vec4(position,
      1.); wp = p.xyz; gl_Position =
      projectionMatrix * viewMatrix * p; }`,
  `varying vec3 n; void main() {
    gl_FragColor = vec4(film(rgb(0x6a4434) *
      (.55 + .3 * n.y + max(dot(n, sunDir),
      0.))), 1.); }`), crumbs.length);
dirt.frustumCulled = false; scene.add(dirt);

// a heap of soil under each of them
const heaps = [...trees, 0].map(() => {
  const g = new THREE.SphereGeometry(1, 28,
    12, 0, TAU, 0, PI / 2);
  const o = cast(new THREE.Mesh(g, paint(`
    varying vec3 n; void main() {
      vec3 p = position;
      float k = n2(p.xz * 5. + modelMatrix[3]
        .xz) - .5;
      p *= 1. + .28 * k; n = normalize(normal
        * vec3(.7, 1.6, .7) + k);
      wp = (modelMatrix * vec4(p, 1.)).xyz;
      gl_Position = projectionMatrix *
        viewMatrix * vec4(wp, 1.); }`, `
    varying vec3 n; void main() {
      if (asShadow > .5) { gl_FragColor =
        vec4(1.); return; }
      float g = fbm(wp.xz * 34. + wp.y *
        20.);
      vec3 c = mix(rgb(0x3b221c),
        rgb(0x94604a), g);
      vec3 m = normalize(n + (g - .5) * .9);
      float k = lit(wp + vec3(0., .02, .02),
        .004);
      gl_FragColor = vec4(film(c * (
        rgb(0xa99cc0) * (.45 + .5 * m.y) + k
        * vec3(1.7, .95, .5) * max(.15 +
        dot(m, sunDir), 0.))), 1.); }`)));
  return o; });

// ---- planting day ------------------------
trees.forEach((t, i) => {
  t.sprout = sprout(V3());
  t.sprout.rotation.y = (rnd() - .5) * .5;
  t.sign = sign_(followers[i], V3()); });
const waiting = sprout(V3(0, land(0, FRONT),
  FRONT));
const next = sign_(FOLLOWERS + 1, V3(),
  'follower');
const more = free.map((p, i) => sign_(
  FOLLOWERS + 2 + i, V3(p.x, land(p.x, p.z),
    p.z)));
const CLOSE = .46 / 2.2; // sprouts in a row

const back = (x) => { x = clamp(x);
  return 1 + 2.2 * (x - 1) ** 3 + 1.2 *
    (x - 1) ** 2; };
const wob = (t) => t < 0 ? 0 :
  exp(-t * .17) * sin(t * .62);
const P = V3(), S = V3(), ZERO = V3();
const Q = new THREE.Quaternion();
const spin = new THREE.Euler();
// one hop: 0 stand, crouch, fly, land
const hop = (f, a) => {
  const t = (f - a) / HOPS;
  const air = clamp(t);
  return { go: ease(t), up: t > 0 && t < 1 ?
    4 * air * (1 - air) : 0,
    flat: part(f, a - 5, a - 1) * (1 -
      part(f, a - 1, a + 2)) + .9 * max(0,
      wob(f - a - HOPS + 2)) }; };
function stand(f) {
  const wide = mix(CLOSE, 1,
    ease((f - 27) / 58));
  trees.forEach((t, i) => {
    const { from, to } = spots[i];
    const late = i * 1.2;
    const [h1, h2] = HOP.map((a) =>
      hop(f - late, a));
    const go = (h1.go + h2.go) / 2;
    const u = t.uni, at = u.at.value;
    at.copy(from).multiplyScalar(wide);
    at.z += (1 - wide) * (.95 - 1.4 * i /
      max(1, FOLLOWERS - 1));
    at.lerp(to, go);
    at.y = land(at.x, at.z);
    beds[i].set(at.x, at.z, mix(.21, .72,
      part(f, plantedAt(i), plantedAt(i) +
        20)), 0);
    t.sign.position.set(at.x + mix(.15, .62,
      wide) * (at.x > .01 ? .8 : 1), at.y,
      at.z + mix(.16, .75, wide));
    t.sign.scale.setScalar(mix(.92, 2.1,
      ease((wide - CLOSE) / (1 - CLOSE))));
    t.sign.rotation.set(-.08, -.12 + .2 * i,
      .05 - .06 * i);
    at.y += .34 * h1.up + .42 * h2.up;
    // growing
    const g = (f - plantedAt(i)) / GROW;
    u.age.value = clamp(g);
    const s = g <= 0 ? 0 : mix(.10, 1,
      back(g * 1.15));
    const flat = .13 * (h1.flat + h2.flat) +
      .07 * wob(f - plantedAt(i) - GROW * .8);
    u.squash.value.set(s * (1 + flat * .7),
      s * (1 - flat));
    // they notice, and look down at it
    const nod = part(f, NOTICE + i * 2,
      NOTICE + 8 + i * 2) * (1 - part(f,
      HOP[0] - 4, HOP[0] + 3));
    const dir = sign(to.x - from.x);
    u.bend.value.set(-dir * .7 * (h1.up +
      h2.up) + dir * .5 * (wob(f - HOP[0] -
      HOPS) + wob(f - HOP[1] - HOPS)) -
      at.x * .16 * nod, 1.2 * nod);
    const w = clamp(1 - g * 5);
    // the first one is up, the others follow
    const hey = i ? f - 5 - 12 * (i - 1) /
      max(1, FOLLOWERS - 2) : f + 9;
    const up = part(hey, 0, 6);
    pose(t.sprout, { size: 1.12 * w * up,
      x: .035 * sin(f * .16 + i * 2) +
        .06 * wob(hey - 5),
      h: (.33 + .03 * ((i * 7) % 3)) * up +
        .1 * wob(hey - 5) - .05 * part(f,
        plantedAt(i) - 4, plantedAt(i)),
      open: 1.02 * up + .1 *
        sin(f * .13 + i) });
    t.sprout.position.copy(at); }); }

// ---- the one in front --------------------
function hope(f) {
  // up on its toes, to be seen from up there
  let up = 0, low = 0;
  TRY.forEach((a, i) => { const t = (f - a);
    const k = clamp(t / (i > 1 ? 27 : 9));
    up += [.8, 1.15, 1.75][i] * sin(PI * k **
      .8);
    low += part(f, a - 4, a) * (1 - part(f, a,
      a + 3)); });
  // oh. they saw that
  const shy = part(f, NOTICE + 10, NOTICE +
    13) * (1 - part(f, HOP[1] + 2, HOP[1] +
    8));
  const joy = part(f, HOP[1] + 4, HOP[1] +
    18);
  const y = wob(f - HOP[1] - 6);
  const born = back((f - NEXT) / 9);
  pose(waiting, { size: f < NEXT ? 0 :
      max(.05, born), h: .36 + .17 * up -
      .05 * low - .03 * shy + .22 * joy +
      .07 * y,
    x: min(up, 1) * .02 * sin(f * 1.9) + .03 *
      sin(f * .11), z: -.06 * shy,
    open: 1.14 - .5 * min(up, 1.2) + .16 *
      low + .1 * shy - .10 * joy - .35 * y *
      joy,
    more: joy });
  const g = land(0, FRONT);
  next.visible = f >= NEXT - 1;
  next.position.set(.29, g - .02, FRONT +
    .12);
  next.scale.setScalar((1.05 + .35 * part(f,
    SIGNS, 204)) * max(.01, back((f - NEXT +
    1) / 8)));
  more.forEach((o, i) => {
    const t = f - freeAt(i);
    o.visible = t > 0;
    o.scale.setScalar((1.32 + .05 * (FRONT -
      free[i].z)) * max(.01, back(t / 8)));
    o.rotation.set(-.05, -.10 * free[i].x,
      .05 * sin(i * 2.2) + .10 * wob(t - 4));
    beds[trees.length + i].z = .17 *
      part(t, -3, 4); });
  next.rotation.set(-.06, -.22, -.05 + .05 *
    wob(f - HOP[0] - HOPS) + .06 * wob(f -
    HOP[1] - HOPS));
  beds.at(-1).set(0, FRONT, .30, 0);
  heaps.forEach((o, i) => {
    const { x, y, z } = i < trees.length ?
      beds[i] : beds.at(-1);
    o.position.set(x, land(x, y) - .01, y);
    o.scale.set(z * .72, z * .26, z * .72);
    o.visible = i < trees.length || f >= NEXT;
  }); }
function air(f) {
  fly.forEach((p, i) => {
    const t = (f - p.born) / 30;
    P.copy(p.from).add(p.t.uni.at.value)
      .addScaledVector(p.go, max(t, 0));
    P.x += .22 * sin(t * 3.1 + p.spin);
    P.z += .16 * cos(t * 2.7 + p.spin);
    const g = land(P.x, P.z) + .03;
    const down = P.y < g;
    if (down) P.y = g;
    spin.set(down ? -1.5 : t * 3 + p.spin,
      down ? 0 : t * 2.2, p.spin + (down ? 0
      : t));
    S.setScalar(t > 0 && !down ? p.size *
      min(1, t * 8) : 0);
    petals.setMatrixAt(i, M.compose(P,
      Q.setFromEuler(spin), S)); });
  petals.instanceMatrix.needsUpdate = true;
  crumbs.forEach((c, i) => {
    const t = (f - c.h - (c.up ? 1 : HOPS))
      / 30;
    P.copy(c.t.uni.at.value);
    P.y = land(P.x, P.z);
    P.addScaledVector(c.go, max(t, 0));
    P.y += .05 - 4.9 * t * t;
    S.setScalar(t > 0 && P.y > land(P.x, P.z)
      - .05 && t < 1 ? c.size : 0);
    dirt.setMatrixAt(i, M.compose(P,
      Q.setFromEuler(spin.set(t * 9, t * 7,
        i)), S)); });
  dirt.instanceMatrix.needsUpdate = true; }

// ---- the camera --------------------------
// frame, height, distance, pitch in degrees
const PATH = [
  [0, .66, 3.95, -5.2],
  [27, .62, 3.75, -4.8],
  [52, .85, 5.6, 7],
  [NEXT - 7, 1.1, 13.1, 8],
  [NEXT + 8, .46, 13.6, 5.3],
  [TRY[2] + 3, .45, 12.95, 5.2],
  [HOP[0] + 3, .43, 13.3, 5.7],
  [HOP[1] + 4, .47, 13.6, 5.5],
  [204, 1.8, 15.0, -6.2],
  [FRAMES, 1.84, 15.15, -6.4]];
// a smooth curve through all of them
const along = (f, c) => {
  let i = PATH.findIndex((k) => k[0] > f);
  if (i < 0) i = PATH.length - 1;
  const g = (j) => { // slope at a key
    if (j < 1 || j > PATH.length - 2)
      return 0;
    const a = PATH[j - 1], b = PATH[j];
    const d = PATH[j + 1];
    const u = (b[c] - a[c]) / (b[0] - a[0]);
    const v = (d[c] - b[c]) / (d[0] - b[0]);
    return u * v <= 0 ? 0 : 2 * u * v /
      (u + v); };
  const a = PATH[i - 1], b = PATH[i];
  const w = b[0] - a[0];
  const t = clamp((f - a[0]) / w);
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[c] +
    (t3 - 2 * t2 + t) * w * g(i - 1) +
    (3 * t2 - 2 * t3) * b[c] + (t3 - t2) *
    w * g(i); };
const many = max(1, (rows[0] - 1) / 2);
function look(f) {
  const wide = 1 - part(f, 27, 90);
  eye.position.set(.01 * wide, along(f, 1),
    along(f, 2) + (many - 1) * 1.1 * wide +
    (rows.length - 1) * .55 * wide);
  eye.rotation.set(along(f, 3) * PI / 180, 0,
    0);
  eye.fov = 45 + 5 * part(f, HOP[0],
    HOP[1] + 14);
  eye.updateProjectionMatrix();
  eye.updateMatrixWorld();
  far.position.copy(eye.position); }

// ---- the words ---------------------------
const over = new THREE.Scene();
const PX = 1080 / W, TALL = H * PX;
const lens = new THREE.OrthographicCamera(
  0, 1080, 0, -TALL, -1, 1);
const board = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: t,
      transparent: true, depthTest: false,
      toneMapped: false }));
  o.draw = (v) => { if (v === o.v) return;
    o.v = v; const x = c.getContext('2d');
    x.clearRect(0, 0, w, h); draw(x, v);
    t.needsUpdate = true; };
  o.draw(0);
  o.place = (x, y, s = 1) => {
    o.position.set(x, -y, 0);
    o.scale.setScalar(max(s, 1e-4));
    o.visible = s > .01; };
  over.add(o); return o; };
const say = (text) => board(1080, 170,
  (c) => { c.textAlign = 'center';
  c.font = '800 84px Inter, sans-serif';
  c.shadowColor = 'rgba(48,18,66,.8)';
  c.shadowBlur = 26;
  c.fillStyle = '#ffffff';
  for (const _ of [0, 1])
    c.fillText(text, 540, 112, 960); });
const one = FOLLOWERS === 1 ? '' : 's';
const says = [
  [0, `i have ${FOLLOWERS} follower${one}.`],
  [PLANT[0] - 7,
    `so i planted ${FOLLOWERS} tree${one}.`],
  [NEXT, 'this one is still waiting.'],
  [HOP[1] + 1, "there's room."]].map(
  ([at, text]) => ({ at, o: say(text) }));
const card = board(842, 104, (c, n) => {
  c.fillStyle = '#1b1426';
  c.beginPath();
  c.roundRect(0, 0, 842, 104, 28); c.fill();
  c.font = '700 38px "JetBrains Mono", ' +
    'monospace';
  let x = FOLLOWERS > 9 ? 22 : 34;
  [['followers', '#e6e2f0'], ['.forEach',
    '#82aaff'], ['(', '#e6e2f0'],
    ['plantTree', '#ffb3cf'], [');',
      '#e6e2f0'], [n ? ` // ${n}` : '',
      '#c3e88d']].forEach(([t, k]) => {
    c.fillStyle = k; c.fillText(t, x, 65);
    x += c.measureText(t).width; }); });
const pop = (f, a) => { // a small bounce
  const t = (f - a) / 9;
  return t <= 0 ? 0 : t >= 1.6 ? 1 :
    1 - .45 * exp(-5 * t) * cos(t * 7); };
function words(f) {
  says.forEach(({ at, o }, i) => {
    const gone = says[i + 1]?.at ?? 1e9;
    o.place(540, 330, f >= gone ? 0 : i ?
      pop(f + 1, at) : 1); });
  const n = followers.filter((_, i) =>
    f >= plantedAt(i)).length;
  card.draw(n);
  card.place(476, 1500, pop(f, PLANT[0] - 2) *
    (1 - part(f, NEXT - 7, NEXT - 2)));
  return n; }

export function frame(f) {
  ALL.time.value = f / 30;
  ALL.open.value = part(f, HOP[0] + 4,
    HOP[1] + 12);
  look(f); stand(f); hope(f); air(f);
  // first from the sun, for the shadows
  ALL.sunMap.value = null;
  ALL.asShadow.value = 1;
  petals.visible = dirt.visible = false;
  gl.setRenderTarget(dark); gl.clear();
  gl.render(scene, sunEye);
  petals.visible = dirt.visible = true;
  ALL.asShadow.value = 0;
  ALL.sunMap.value = dark.depthTexture;
  gl.setRenderTarget(null); gl.clear();
  gl.render(scene, eye);
  const n = words(f);
  gl.render(over, lens);
  return { trees: n, followers: FOLLOWERS };
}
