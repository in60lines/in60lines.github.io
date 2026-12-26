// in60lines
// A snail. One line. Three hundred
// and sixty-five days.
import * as THREE from 'three';

const { sin, cos, exp, log, sqrt, abs, max,
  min, floor, round, atan2, PI } = Math;
const TAU = 2 * PI;
const lerp = (a, b, u) => a + (b - a) * u;
const clamp = (x) => min(1, max(0, x));
const ease = (x) => { x = clamp(x);
  return x * x * (3 - 2 * x); };
const part = (f, a, b) =>
  ease((f - a) / (b - a));

export const FRAMES = 336; // 11.2 s
const A_DAY = 33; // steps
const YEAR = 365 * A_DAY;
let now = 0; // steps so far
let far = true, day = 1;
const snail = {};

// he is slow. he does not stop.
function crawl(f) {
  while (far && !tired(f))
    snail.step(1);
}

// one line. he never lifts it.
snail.step = (n) => {
  lay(plan.at(spot(now += n)));
  far = now < YEAR;
};

// the plan was a house all along
function arrive(f) {
  goInside(f);
  lamp = part(f, LIGHT, 226);
}

// When things happen, in frames
const SLOW = 62, DONE = 164;
const WALK = 170, DOOR = 206;
const LIGHT = 210, ENTER = 216;
const RISE = 243, HOME = 228;
const KID = 282;

// ---- the plan: a little painted house ----
// He carries this picture. At every step he
// looks up the spot he is on: its color is
// the color he leaves, and bright spots get
// a wider trail. Paint something else here
// and he will crawl that instead.
const TURNS = 45; // full rounds, center out
const plan = { size: 600 };
{
  const c = document.createElement('canvas');
  const n = c.width = c.height = plan.size;
  const g = c.getContext('2d',
    { willReadFrequently: true });
  const u = n / 2, p = (v) => u + v * u;
  const box = (a, b, x, y, color) => {
    g.fillStyle = color;
    g.fillRect(p(a), p(b), (x-a)*u, (y-b)*u);
  };
  const poly = (color, ...v) => {
    g.fillStyle = color; g.beginPath();
    for (let i = 0; i < v.length; i += 2)
      g.lineTo(p(v[i]), p(v[i + 1]));
    g.fill(); };
  const dot = (x, y, r, color) => {
    g.fillStyle = color; g.beginPath();
    g.arc(p(x), p(y), r * u, 0, TAU);
    g.fill(); };
  box(-1, -1, 1, 1, '#1e2446'); // the night
  dot(.48, -.66, .14, '#faf0cd'); // moon
  poly('#407868', -1, .55, -.4, .42, .3, .5,
    1, .4, 1, 1, -1, 1); // hills
  box(.22, -.44, .36, -.05, '#966060');
  poly('#e26854', -.62, -.02, 0, -.56,
    .62, -.02); // roof
  box(-.48, -.04, .48, .52, '#eeceaa');
  box(-.34, .08, -.08, .32, '#ffd65c');
  box(.12, .1, .34, .52, '#96543e'); // door
  dot(.29, .32, .02, '#ffdc78');
  box(-.225, .08, -.195, .32, '#eeceaa');
  box(-.34, .185, -.08, .215, '#eeceaa');
  poly('#d6ba8c', .1, .52, .36, .52,
    .62, 1, -.1, 1); // the way in
  plan.px = g.getImageData(0, 0, n, n).data;
}

// ---- the line: an even spiral ----
// Rounds are 1 apart, steps equally long.
// It ends at the foot of the garden path.
const END = TURNS * TAU + atan2(.97, .28);
const R = END / TAU; // radius of it all
const along = (a) => (a * sqrt(1 + a * a) +
  Math.asinh(a)) / (4 * PI);
const STEP = along(END) / YEAR;
function angle(steps) { // undo along()
  const s = steps * STEP;
  let a = sqrt(4 * PI * s);
  for (let i = 0; i < 4; i++) a -=
    (along(a) - s) / (sqrt(1 + a*a) / TAU);
  return a;
}
function spot(steps) {
  const a = angle(steps), r = a / TAU;
  return { a, x: r * cos(a), z: r * sin(a) };
}
plan.at = ({ x, z }) => {
  const n = plan.size, k = .98 / R;
  const i = floor((x * k + 1) * n / 2);
  const j = floor((z * k + 1) * n / 2);
  return plan.px.subarray((j*n + i) * 4,
    (j*n + i) * 4 + 3);
};
// what he has laid: one texel per step,
// one row per day (color, width)
const laid = new Uint8Array(
  A_DAY * 366 * 4);
const line = new THREE.DataTexture(laid,
  A_DAY, 366);
function lay([r, g, b]) {
  const wide = .45 + .62 * (r+g+b) / 765;
  laid.set([r, g, b, wide * 200], now * 4);
  line.needsUpdate = true;
}
// first he takes his time (0.2 rounds a
// second), then we stop waiting for him
const r0 = 1.72, r1 = 2.16;
function rounds(f) {
  if (f <= SLOW)
    return lerp(r0, r1, f / SLOW);
  const u = clamp((f - SLOW)/(DONE - SLOW));
  const e = lerp(u ** 2.1, ease(u), .3);
  return r1 * (R / r1) ** e;
}
// Soon he does many rounds per frame. Then
// every frame is taken when he is just a bit
// further than in the last one, whole rounds
// later: so you always see him at the tip.
const trip = [];
{ let seen = r0; const own = [r0], hot = [0];
  for (let f = 1; f <= DONE; f++) {
    const v = rounds(f) - rounds(f - 1);
    const calm = lerp(.042, .021,
      part(f, SLOW + 18, SLOW + 44));
    own.push(seen += min(v, calm));
    hot.push(hot[f - 1] + (v > calm)); }
  // and he must end at the garden path
  const off = R - seen - round(R - seen);
  for (let f = 0; f <= DONE; f++) {
    const a = own[f] + off * ease(
      hot[f] / hot[DONE]);
    trip.push(a + round(rounds(f) - a)); }
  trip[DONE] = R; }
const reach = (f) =>
  trip[min(max(f, 0), DONE)];
const tired = (f) => now * STEP >=
  along(reach(f) * TAU) - 1e-6;

// ---- the stage ----
const W = innerWidth, H = innerHeight;
// the picture is H0 tall. If there is more
// room below (the reel has it, until the code
// slides in) he starts bigger and lower
const H0 = min(H, W * 1162 / 1080);
const gl = new THREE.WebGLRenderer(
  { antialias: true });
gl.setSize(W, H);
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFShadowMap;
gl.localClippingEnabled = true;
gl.toneMapping = THREE.NeutralToneMapping;
gl.toneMappingExposure = 1.16;
document.body.append(gl.domElement);
const scene = new THREE.Scene();
const NIGHT = new THREE.Color('#121428');
scene.background = NIGHT;
const eye = new THREE.PerspectiveCamera(
  24, W / H0, .1, 900);
const V3 = (x, y, z) =>
  new THREE.Vector3(x, y, z);
{ // something soft to mirror: three lamps
  const s = new THREE.Scene();
  s.background = new THREE.Color('#20243c');
  const panel = (x, y, z, w, h, c) => {
    const o = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide,
        color: new THREE.Color(...c) }));
    o.position.set(x, y, z);
    o.lookAt(0, 0, 0); s.add(o); };
  panel(-5, 8, -4, 5, 4, [9, 8, 6.6]);
  panel(7, 5, 3, 2, 6, [3, 3.4, 5]);
  panel(-3, 4, 8, 6, 2, [2.4, 2, 1.8]);
  const pm = new THREE.PMREMGenerator(gl);
  scene.environment =
    pm.fromScene(s, .03).texture;
  scene.environmentIntensity = .75; }
const sun = new THREE.DirectionalLight(
  '#fff0da', 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 5;
scene.add(sun, sun.target);
const cosy = new THREE.PointLight('#ffc070');
cosy.intensity = 0; scene.add(cosy);
scene.add(new THREE.HemisphereLight(
  '#e4e2ff', '#8a6c62', .95));

// ---- the ground, and the line on it ----
const see = { head: { value: 0 },
  line: { value: line },
  past: { value: new THREE.Vector3() },
  relief: { value: 1 },
  zoom: { value: 0 },
  lamp: { value: 0 } };
const wet = new THREE.MeshPhysicalMaterial(
  { roughness: .5, clearcoat: 1,
    clearcoatRoughness: .22 });
wet.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, see);
  s.vertexShader = s.vertexShader
    .replace('#include <common>', `
      #include <common>
      varying vec3 vAt;`)
    .replace('#include <project_vertex>', `
      #include <project_vertex>
      vAt = (modelMatrix *
        vec4(transformed, 1.)).xyz;`);
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', `
      #include <common>
      varying vec3 vAt;
      uniform sampler2D line;
      uniform float head; uniform vec3 past;
      uniform float relief, lamp, zoom;
      vec3 lean; float onIt;
      float h2(vec2 p) { return fract(sin(
        dot(p, vec2(127.1, 311.7))) *
        43758.5453); }
      float ns(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3. - 2. * f);
        return mix(mix(h2(i),
          h2(i + vec2(1, 0)), f.x),
          mix(h2(i + vec2(0, 1)),
          h2(i + vec2(1)), f.x), f.y); }
      vec4 dab(float k) {
        k = max(k, 0.);
        int i = int(k);
        ivec2 a = ivec2(i % ${A_DAY},
          i / ${A_DAY});
        i += 1;
        ivec2 b = ivec2(i % ${A_DAY},
          i / ${A_DAY});
        vec4 p = texelFetch(line, a, 0);
        vec4 q = texelFetch(line, b, 0);
        if (q.a == 0.) q = p;
        return mix(p, q, fract(k)); }`)
    .replace('#include <color_fragment>', `
      vec2 at = vAt.xz;
      float r = length(at);
      float t = atan(at.y, at.x) / 6.2831853;
      t += t < 0. ? 1. : 0.;
      float k = max(0., floor(r - t + .5));
      float a = (t + k) * 6.2831853;
      float d = r - (t + k);
      float s = (a * sqrt(1. + a * a) +
        asinh(a)) / 12.5663706;
      vec4 ink = dab(s / ${STEP.toFixed(7)});
      float w = min(ink.a * 255. / 400., .5);
      // when the camera steps back, the
      // rounds blur into each other
      float haze = .86 * smoothstep(.06, .14,
        r * zoom);
      float sharp = 1. - haze;
      w *= sqrt(clamp((head - a) * r / w,
        0., 1.));
      float e = fwidth(r) * .75 + .012;
      onIt = 1. - smoothstep(w - e, w + e,
        abs(d));
      onIt = mix(onIt, 1., haze);
      // new rounds fade in over four frames
      onIt *= (step(a, head) + dot(vec3(1.),
        step(vec3(a), past))) / 4.;
      onIt *= step(.9, a);
      vec3 c = pow(ink.rgb, vec3(2.2));
      float n = ns(at * 9.) * .5 +
        ns(at * 31.) * .3 + ns(at * 90.)*.2;
      float big = ns(at * .9);
      vec3 stone = mix(vec3(.004, .005, .016),
        vec3(.016, .018, .046),
        n * .8 + big * .4);
      float q = clamp(d / max(w, .05),
        -1., 1.);
      c *= mix(.92, 1.02 - .30 * q * q *
        relief, sharp);
      vec2 win = abs(at / ${R.toFixed(4)} -
        vec2(-.21, .20) / .98);
      float far = length(max(win -
        vec2(.13, .12), 0.));
      c += vec3(1., .62, .18) * lamp * .9 *
        exp(-far * 11.) * (.35 + c);
      diffuseColor.rgb = mix(stone, c, onIt);
      vec2 out2 = at / max(r, .001);
      lean = vec3(out2.x, 0., out2.y) * q *
        .62 * relief * onIt * sharp;
      lean += (1. - onIt) * .10 * relief *
        vec3(ns(at*14.)-.5, 0.,
        ns(at*14. + 40.) - .5);`)
    .replace('#include <roughnessmap' +
      '_fragment>',
      `#include <roughnessmap_fragment>
      roughnessFactor = mix(.95, .42, onIt);`)
    .replace('#include <normal_fragment' +
      '_maps>',
      `normal = normalize((viewMatrix * vec4(
        normalize(vec3(0, 1, 0) + lean),
        0.)).xyz);`)
    .replace('#include <clearcoat_normal' +
      '_fragment_maps>',
      'clearcoatNormal = normal;')
    .replace('#include <lights_physical' +
      '_fragment>',
      `#include <lights_physical_fragment>
      material.clearcoat = onIt * .5;`);
};
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(900, 900), wet);
ground.rotation.x = -PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ---- the snail ----
// Length about 1, looking along +x.
const skin = (color, more = {}) =>
  new THREE.MeshPhysicalMaterial({ color,
    roughness: .48, clearcoat: .55,
    clearcoatRoughness: .3, ...more });
// a tube of changing thickness
function tube(path, thick, color, flat) {
  const N = 150, M = 28;
  const p = [], c = [], q = [];
  const T = V3(), A = V3(0, 0, 1), B = V3();
  for (let i = 0; i <= N; i++) {
    const u = i / N, o = path(u);
    T.copy(path(min(1, u + .004)))
      .sub(path(max(0, u - .004)));
    B.crossVectors(A, T).normalize();
    const r = thick(u), z = r * (flat ?
      flat(u) : 1);
    for (let j = 0; j <= M; j++) {
      const v = j / M * TAU;
      p.push(o.x + B.x * r * cos(v),
        o.y + B.y * r * cos(v),
        o.z + z * sin(v));
      const h = color(u, v);
      c.push(h.r, h.g, h.b);
      if (i < N && j < M) {
        const k = i * (M + 1) + j;
        q.push(k, k + M + 1, k + 1,
          k + 1, k + M + 1, k + M + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',
    new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color',
    new THREE.Float32BufferAttribute(c, 3));
  g.setIndex(q); g.computeVertexNormals();
  return g;
}
const hue = (h) => new THREE.Color(h);
const CORAL = hue('#f0806a');
const PEACH = hue('#ffd9b8');
const DEEP = hue('#c9544a');
const HONEY = hue('#ffdca4');
const CREAM = hue('#ffe9c8');
function makeSnail(red = CORAL,
  dark = DEEP) {
  const all = new THREE.Group();
  const add = (g, m, to = all) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    to.add(o); return o; };
  const spine = new THREE.CatmullRomCurve3([
    V3(-.62, .012, 0), V3(-.36, .05, 0),
    V3(-.05, .075, 0), V3(.2, .085, 0),
    V3(.36, .15, 0), V3(.45, .27, 0),
    V3(.5, .37, 0)]);
  const paint = skin('#ffffff',
    { vertexColors: true,
      side: THREE.DoubleSide });
  const body = add(tube(
    (u) => spine.getPoint(u),
    (u) => lerp(.012, .128, ease(u * 1.7))
      * (1 - .22 * part(u, .45, .9)),
    (u, v) => HONEY.clone().lerp(CREAM,
      .5 - .5 * cos(v)), () => 1.18), paint);
  const head = add(new THREE
    .SphereGeometry(1, 48, 36), skin(HONEY));
  head.position.set(.49, .355, 0);
  head.scale.set(.150, .138, .158);
  // a real shell: every turn is the last
  // one, only smaller
  const coil = 3.1 * TAU;
  const g = (u) => exp(-.078 * u * coil);
  const shell = add(tube((u) => {
      const a = -.95 - u * coil;
      const d = .262 * g(u);
      return V3(-.13 + d * cos(a),
        .372 + d * sin(a), 0); },
    (u) => .096 * g(u) * (u > .985 ? .4 : 1),
    (u, v) => {
      const band = exp(-((((v / TAU
        % .5) - .25) / .075) ** 2));
      const rib = .5 + .5 * sin(u * 190);
      return red.clone()
        .lerp(dark, .34 * rib)
        .lerp(PEACH, band * .8); },
    (u) => 1.75 * g(u) ** -.80),
    skin('#ffffff', { vertexColors: true,
      side: THREE.DoubleSide,
      roughness: .3, clearcoat: 1,
      clearcoatRoughness: .12 }));
  const stalks = [];
  for (const s of [-1, 1]) {
    const st = new THREE.Group();
    st.position.set(.50, .455, s * .065);
    all.add(st);
    const bend = (u) => V3(.05 * u,
      .215 * u, s * .055 * u * u);
    add(tube(bend, (u) => lerp(.026, .017, u),
      () => HONEY), paint, st);
    const ball = new THREE.Group();
    ball.position.copy(bend(1));
    ball.scale.setScalar(1.12);
    st.add(ball);
    add(new THREE.SphereGeometry(.056,
      24, 18), skin('#fffdf6'), ball);
    const pupil = add(
      new THREE.SphereGeometry(.036, 20, 16),
      skin('#1e1828', { roughness: .15 }),
      ball);
    pupil.position.x = .028;
    const spark = add(
      new THREE.SphereGeometry(.011, 10, 8),
      new THREE.MeshBasicMaterial(
        { color: '#ffffff' }), ball);
    spark.position.set(.06, .018, .012);
    const lid = add(
      new THREE.SphereGeometry(.060, 24, 18),
      skin(HONEY), ball);
    stalks.push({ st, ball, lid, spark, s });
    const cheek = add(
      new THREE.SphereGeometry(.032, 16, 12),
      skin('#f0947e'));
    cheek.position.set(.600, .372, s * .104);
    cheek.scale.set(.5, .7, .8);
  }
  const smile = add(new THREE.TorusGeometry(
    .056, .0105, 10, 28, PI * .8),
    skin('#6b2f35'));
  smile.position.set(.628, .392, 0);
  smile.rotation.set(0, PI / 2, 0);
  smile.rotateZ(PI * 1.1);
  return { all, body, shell, stalks };
}
function alive(s, f, look = 0, shut = 0) {
  for (const { st, ball, lid, spark, s: side }
    of s.stalks) {
    st.rotation.z = -.16 +
      .10 * sin(f * .19 + side * .9);
    st.rotation.x = .10 * side +
      .08 * sin(f * .13 + side * 2);
    ball.rotation.y = look;
    spark.visible = shut < .5;
    lid.position.set(
      lerp(-.030, .004, shut), 0, 0);
  }
  const b = sin(f * .32) * .035;
  s.body.scale.set(1 + b, 1 - b, 1);
  s.shell.rotation.z = -b * .7;
}
const he = makeSnail();
scene.add(he.all);

// ---- the door and the window ----
const at = (x, z, y = 0) =>
  V3(x * R / .98, y, z * R / .98);
const S = R / .98;
const lit = (color, o = 1) =>
  new THREE.MeshBasicMaterial({ color,
    transparent: true, opacity: o });
const flat = (w, h, m) => {
  const o = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h), m);
  o.rotation.x = -PI / 2;
  scene.add(o); return o; };
const door = flat(.22 * S, .42 * S,
  lit('#ffcf70'));
const WX = -.21, WZ = .20;
const ww = .26 * S, wh = .24 * S;
const glowMap = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const k = g.createRadialGradient(128, 118,
    10, 128, 128, 180);
  k.addColorStop(0, '#fff0b4');
  k.addColorStop(.45, '#ffd676');
  k.addColorStop(1, '#ee9c46');
  g.fillStyle = k; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t; })();
const room = flat(ww, wh,
  lit('#ffffff'));
room.material.map = glowMap;
room.position.copy(at(WX, WZ, .03));
cosy.position.copy(
  at(WX + .05, WZ - .02, 17));
const clip = [
  new THREE.Plane(V3(1, 0, 0),
    -(WX * S - ww / 2)),
  new THREE.Plane(V3(-1, 0, 0),
    WX * S + ww / 2),
  new THREE.Plane(V3(0, 0, 1),
    -(WZ * S - wh / 2)),
  new THREE.Plane(V3(0, 0, -1),
    WZ * S + wh / 2)];
const inside = makeSnail();
// he was not the only one who lives here
const kid = makeSnail(hue('#59b3a4'),
  hue('#2c7c78'));
for (const one of [inside, kid]) {
  one.sill = new THREE.Plane(V3(0, 0, -1));
  one.all.traverse((o) => {
    if (o.material)
      o.material.clippingPlanes =
        [...clip.slice(0, 3), one.sill]; });
  scene.add(one.all); }
const frame3 = new THREE.Group();
{ const m = skin('#fff0d8', { clearcoat: .3,
    transparent: true });
  const wood = m.clone();
  wood.color.set('#b0664c');
  const bar = (x, z, w, h, up, k = wood) => {
    const o = new THREE.Mesh(
      new THREE.BoxGeometry(w, .5, h), k);
    o.position.copy(at(WX, WZ, up));
    o.position.x += x; o.position.z += z;
    o.castShadow = true; frame3.add(o); };
  const b = .034 * S, y = 4.2;
  bar(0, 0, b * .62, wh, .3, m);
  bar(0, 0, ww, b * .62, .3, m);
  bar(-ww / 2, 0, b, wh + b, y);
  bar(ww / 2, 0, b, wh + b, y);
  bar(0, -wh / 2, ww + b, b, y);
  bar(0, wh / 2 + b * .15, ww + b * 2.4,
    b * 1.25, y);
  frame3.mats = [m, wood];
  scene.add(frame3); }

let lamp = 0;
function goInside(f) {
  const u = part(f, WALK, DOOR);
  const go = f >= WALK;
  if (go) {
    const a = spot(YEAR), z = .47 * S;
    he.all.position.set(
      lerp(a.x, .23 * S, u), 0,
      lerp(a.z, z, u));
    const h = atan2(a.z - z, .23*S - a.x);
    const t = angle(YEAR);
    const from = -(t + PI / 2) + TAU * 46;
    he.all.rotation.y = lerp(from, h,
      part(f, WALK - 5, WALK + 5));
  }
  const open = part(f, DOOR - 16, DOOR - 7)
    * (1 - part(f, DOOR + 4, DOOR + 12));
  door.visible = open > .001;
  door.scale.x = max(open, .001);
  door.position.copy(at(.12 + .11 * open,
    .31, .04));
  if (f > DOOR - 6) he.all.scale
    .multiplyScalar(1 - part(f, DOOR - 6,
      DOOR + 3));
  he.all.visible = f < DOOR + 3;
  const up = part(f, RISE, RISE + 15);
  const over = 1 + .08 * sin(clamp((f - RISE)
    / 24) * PI * 2) * (f < RISE + 24);
  inside.all.visible = f >= RISE;
  inside.all.scale.setScalar(.25 * S);
  const near = part(f, KID - 4, KID + 12);
  inside.all.position.copy(at(
    WX - .03 - .036 * near,
    WZ + .10 + .24 * (1 - up * over), 2.4));
  const hop = part(f, KID, KID + 13);
  const bob = 1 + .14 * sin(clamp((f - KID)
    / 26) * PI * 2) * (f < KID + 26);
  kid.all.visible = f >= KID;
  // up behind the sill, then lean over it
  for (const [one, t] of [[inside, RISE],
    [kid, KID]]) one.sill.constant =
    WZ * S + wh / 2 + S * lerp(
      one === kid ? -.022 : -.038,
      one === kid ? .05 : 0,
      part(f, t + 8, t + 18));
  kid.all.scale.setScalar(.135 * S);
  kid.all.position.copy(at(WX + .088,
    WZ + .105 + .16 * (1 - hop * bob), 3.6));
  room.material.opacity =
    part(f, LIGHT, LIGHT + 10);
  room.visible = f > LIGHT;
  frame3.visible = f > LIGHT;
  for (const m of frame3.mats) m.opacity =
    part(f, LIGHT + 4, LIGHT + 16);
  alive(inside, f, lerp(.25 * sin(f * .07),
    LOOK, near),
    (f > 312 && f < 319) ? 1 : 0);
  alive(kid, f * 1.3, -LOOK,
    (f > 323 && f < 329) ? 1 : 0);
}
// stand him up, looking out at us
const LOOK = .5;
for (const [one, side] of [[inside, .30],
  [kid, -.34]]) {
  const m = new THREE.Matrix4();
  const x = V3(side, .88, .22).normalize();
  const y = V3(0, 0, -1)
    .addScaledVector(x, x.z).normalize();
  const z = V3().crossVectors(x, y);
  m.makeBasis(x, y, z);
  one.all.setRotationFromMatrix(m); }

// ---- the words ----
const page = document
  .createElement('canvas');
page.width = 1080; page.height = 200;
const ink = page.getContext('2d');
const words = new THREE.CanvasTexture(page);
words.colorSpace = THREE.SRGBColorSpace;
const over = new THREE.Scene();
const flatEye = new THREE.OrthographicCamera(
  0, 1080, 0, 1080 * H / W, -1, 1);
flatEye.top = 0;
flatEye.bottom = -1080 * H / W;
flatEye.updateProjectionMatrix();
const card = new THREE.Mesh(
  new THREE.PlaneGeometry(1080, 200),
  new THREE.MeshBasicMaterial({ map: words,
    transparent: true, depthTest: false }));
card.position.set(540, -284, 0);
over.add(card);
const SAY = [[0, 'he is slow.'],
  [SLOW, 'he didn\u2019t stop.'],
  [DONE, 'he was drawing home.'],
  [HOME, 'he\u2019s home.']];
let said = '';
function say(f) {
  const [when, text] = SAY.findLast(
    ([a]) => f >= a);
  const pop = 1 - .10 * (1 - part(f, when,
    when + 6)) * (when > 0);
  card.scale.set(pop, pop, 1);
  if (text === said) return;
  said = text;
  ink.clearRect(0, 0, 1080, 200);
  ink.font = '700 62px Inter, sans-serif';
  const w = ink.measureText(text).width;
  ink.fillStyle = '#fffcf6';
  ink.beginPath();
  ink.roundRect(540 - w / 2 - 38, 50,
    w + 76, 100, 32);
  ink.fill();
  ink.fillStyle = '#382830';
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  ink.fillText(text, 540, 103);
  words.needsUpdate = true;
}

// ---- the camera ----
function look(f, me) {
  // it waits until he has filled the view,
  // then steps back: three times
  const fit = [[SLOW - 4, 5.6], [84, 15],
    [99, 15], [117, 33], [128, 33],
    [152, R * 2.74]];
  let i = 0;
  while (i < 4 && f > fit[i + 1][0]) i++;
  const [p, q] = [fit[i], fit[i + 1]];
  let wide = p[1] * (q[1] / p[1]) **
    part(f, p[0], q[0]);
  const k = clamp(log(wide / 6.2) /
    log(120 / 6.2)); // 0 near, 1 far
  const near = 1 - part(wide, 6.2, 17);
  const up = lerp(.72, PI / 2 - .0005,
    ease(k * 2.4));
  let x = me.x * near;
  let z = me.z * near - wide * .125 *
    ease(k * 2) - wide * .20 * near;
  const g = part(f, ENTER, ENTER + 30);
  const w2 = .40 * S;
  wide = exp(lerp(log(wide), log(w2), g));
  const m = clamp((1 / wide - 1 / 118) /
    (1 / w2 - 1 / 118)) * (g > 0);
  x = lerp(x, WX * S, max(m, 0));
  z = lerp(z, WZ * S - w2 * .06, max(m, 0));
  const d = wide / 2 / (W / H0) /
    Math.tan(12 * PI / 180);
  eye.position.set(x, d * sin(up),
    z + d * cos(up));
  eye.up.set(0, 0, -1);
  if (up < 1.5) eye.up.set(0, 1, 0);
  eye.lookAt(x, 0, z);
  sun.target.position.set(x, 0, z);
  sun.position.set(x - wide * .5,
    wide * 1.0, z - wide * .45);
  const c = sun.shadow.camera, e = wide * .8;
  c.left = -e; c.right = e; c.top = e;
  c.bottom = -e; c.near = .01;
  c.far = wide * 3;
  c.updateProjectionMatrix();
  sun.shadow.normalBias = wide * .004;
  sun.shadow.bias = -.0006;
  see.relief.value = lerp(1, .62, k)
    + .3 * g;
  return { wide, k, near };
}

// fill the whole page first, then make room
function room4code(f) {
  if (H - H0 < 2) return 1;
  const p = part(f, SLOW - 2, 101);
  const z = lerp(1.3, 1, p);
  eye.setViewOffset(W * z, H0 * z,
    W * (z - 1) / 2, H0 * z / 2 -
    lerp(H * .469, H0 / 2, p), W, H);
  return z;
}

let before = 1;
export function frame(f) {
  const z = room4code(f);
  crawl(f);
  day = min(365, 1 + floor(
    (now - 1) / A_DAY));
  const me = spot(now);
  // between two steps he still glides
  const a = f < DONE ? reach(f) * TAU : END;
  const r = a / TAU;
  const { wide, k } = look(f,
    { a, x: r * cos(a), z: r * sin(a) });
  see.zoom.value = f
    ? abs(log(wide / z / before)) : 0;
  before = wide / z;
  he.all.position.set(r * cos(a), 0,
    r * sin(a));
  he.all.rotation.y = -(a + PI / 2);
  // the further we are, the bigger we draw
  // him, or you could not find him
  const size = wide * lerp(.43, lerp(.17,
    .105, .5 * part(f, 140, DONE) +
    .5 * part(f, WALK, DOOR - 8)),
    ease(k * 2.4));
  const tail = size * .16 / r * (f < WALK);
  see.head.value = min(me.a, a - tail);
  // whole rounds since the last frames
  see.past.value.fromArray([1, 2, 3].map(
    (n) => f > DONE + 3 ? see.head.value :
      see.head.value - TAU * round(
        reach(f) - reach(f - n))));
  he.all.scale.setScalar(size);
  alive(he, f, .3 * sin(f * .11),
    (f > 40 && f < 46) ? 1 : 0);
  arrive(f);
  see.lamp.value = lamp;
  sun.intensity = lerp(2.1, 1.35, lamp);
  cosy.intensity = lamp * 300;
  say(f);
  gl.autoClear = true;
  gl.render(scene, eye);
  gl.autoClear = false;
  gl.render(over, flatEye);
  return { day, far: String(far) };
}
