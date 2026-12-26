// in60lines
// One grain of rice on the first square.
// Every next square gets twice as much.
const SQUARES = 64;
const FIRST = 1; // grains on square 1
const TIMES = 2; // try 3

// how much rice is on square n?
function rice_on(n) {
 let rice = FIRST;
 for (let square = 1; square < n; square++)
  rice = rice * TIMES;
 return rice;
}

// ---- real rice, so the pile is real ------
// means of 12 kinds of rice, tables 3 and 4
// doi 10.1007/s13197-016-2420-8
const GRAIN = 23e-6 / 812; // m3, 23 mg
const SLOPE = Math.tan((32 * Math.PI) / 180);

import * as THREE from 'three';
import {EffectComposer}
 from 'post/EffectComposer.js';
import {RenderPass} from 'post/RenderPass.js';
import {OutputPass} from 'post/OutputPass.js';

const {
 sin,
 cos,
 tan,
 sqrt,
 hypot,
 min,
 max,
 abs,
 exp,
 log,
 floor,
 round,
 PI
} = Math;
const clamp = (x, a = 0, b = 1) =>
 min(b, max(a, x));
const ease = x => {
 x = clamp(x);
 return x * x * (3 - 2 * x);
};
const part = (f, a, b) =>
 ease((f - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const rnd = (a = 0, b = 1) =>
 a + (b - a) * Math.random();

// ---- how big is it by square n? ----------
const total = n => {
 let s = 0;
 for (let i = 1; i <= n; i++) s += rice_on(i);
 return s;
};
// doubling from one grain: size(n) = n
const size = n => Math.log2(total(n) + 1);
const first = k => {
 let n = 1;
 while (n < SQUARES && size(n) < k - 1e-9)
  n++;
 return n;
};
// a hill: the reel ends here
const STOP = first(41);

// ---- when does each square get its rice? --
const START = [0, 0];
for (let n = 2, f = 18; n <= STOP; n++) {
 START[n] = f;
 f +=
  n < 5
   ? 11
   : n < 9
     ? 8
     : n < 13
       ? 6
       : n < 21
         ? 5
         : n < 31
           ? 4
           : n < 33
             ? 9
             : 7;
}
const LAST = START[STOP] + 9;
export const FRAMES = LAST + 54;
const BURIED = first(20); // the board is gone
const at = f => {
 // 12.4 = square 12, 40%
 let n = 1;
 while (n < STOP && f >= START[n + 1]) n++;
 const len =
  n < STOP ? START[n + 1] - START[n] : 9;
 return (
  n + clamp((f - START[n]) / len, 0, 0.999)
 );
};

// ---- the room, the house, the town -------
const SQ = 0.05; // one square: 5 cm
const ROOM = {
 x0: -2.5,
 x1: 2.5,
 z0: -4.5,
 z1: 2,
 top: 2.7
};
const HOUSE = {
 x: 1.2,
 z: -2.6,
 w: 10,
 d: 9.2,
 wall: 5.6,
 roof: 8.4,
 hue: 0
};
const DOOR = {x: 0, z: 2.5}; // it leaves here
const square = n => ({
 x: (((n - 1) % 8) - 3.5) * SQ,
 z: (3.5 - floor((n - 1) / 8)) * SQ
});
const roofAt = (h, x, z) => {
 const u = abs(x - h.x) / (h.w / 2),
  v = abs(z - h.z) / (h.d / 2);
 if (u > 1 || v > 1) return 0;
 return mix(h.roof, h.wall, h.turn ? u : v);
};
// two 9-storey blocks to measure it with
const BLOCKS = [
 [30, -38],
 [-33, -36]
].map(([x, z]) => ({
 x,
 z,
 w: 17,
 d: 12,
 wall: 28,
 roof: 28
}));
const TOWN = [];
for (let i = -11; i <= 11; i++)
 for (let j = -10; j <= 3; j++)
  for (const back of [0, 1]) {
   const x = i * 17 + 1.2 + rnd(-1.5, 1.5),
    z = j * 34 + (back ? 20 : -2.6);
   if (i === 0 && (j === 0 || j === 1))
    continue; // ours, and a view
   if (
    BLOCKS.some(
     b =>
      abs(x - b.x) < 15 && abs(z - b.z) < 12
    )
   )
    continue;
   // no lone roof tips on the last slope
   const near = hypot(x, z - 2.5);
   if (
    near < 47 &&
    (z > 5 || (z > -8 && near > 30))
   )
    continue;
   TOWN.push({
    x,
    z,
    w: rnd(8, 11),
    d: rnd(7.5, 9),
    wall: rnd(4.6, 6),
    roof: rnd(7.6, 9),
    turn: Math.random() < 0.4,
    back,
    hue: Math.random()
   });
  }
const SOLID = [HOUSE, ...TOWN, ...BLOCKS];

// ---- the pile: a cone on whatever is there
// h = max(old pile, top - SLOPE * distance)
const ROOM_M3 =
 (ROOM.x1 - ROOM.x0) *
 (ROOM.z1 - ROOM.z0) *
 ROOM.top;
// finished cones { x, z, top }
const old = [];
const G = 110;
let ground = null; // cached for this square
function survey(n, where, reach, inside) {
 const g = {
  n,
  inside,
  cell: 0,
  x: [],
  z: [],
  h: [],
  d: []
 };
 let [x0, x1, z0, z1] = [
  where.x - reach,
  where.x + reach,
  where.z - reach,
  where.z + reach
 ];
 if (inside) {
  x0 = max(x0, ROOM.x0);
  x1 = min(x1, ROOM.x1);
  z0 = max(z0, ROOM.z0);
  z1 = min(z1, ROOM.z1);
 }
 g.cell = ((x1 - x0) * (z1 - z0)) / G / G;
 const near = inside
  ? []
  : SOLID.filter(
     h =>
      hypot(h.x - where.x, h.z - where.z) <
      reach * 1.5
    );
 for (let i = 0; i < G; i++)
  for (let j = 0; j < G; j++) {
   const x = mix(x0, x1, (i + 0.5) / G),
    z = mix(z0, z1, (j + 0.5) / G);
   let h = 0;
   for (const c of old)
    if (c.inside === inside)
     h = max(
      h,
      c.top - SLOPE * hypot(x - c.x, z - c.z)
     );
   let b = 0;
   for (const o of near)
    b = max(b, roofAt(o, x, z));
   g.h.push(max(h, b));
   g.d.push(
    SLOPE * hypot(x - where.x, z - where.z)
   );
  }
 return g;
}
function topFor(g, m3) {
 // find the top that fits
 let a = 0,
  b = 200;
 for (let k = 0; k < 34; k++) {
  const c = (a + b) / 2;
  let v = 0;
  for (let i = 0; i < g.h.length; i++) {
   let h = c - g.d[i];
   if (g.inside && h > ROOM.top) h = ROOM.top;
   if (h > g.h[i]) v += h - g.h[i];
  }
  if (v * g.cell > m3) b = c;
  else a = c;
 }
 return (a + b) / 2;
}
// all squares, solved once
const PILE = [];
{
 let spilled = 0;
 for (let n = 1; n <= STOP; n++) {
  const all = total(n) * GRAIN,
   mine = rice_on(n) * GRAIN;
  const inside = all <= ROOM_M3 * 0.995;
  const p = {n, inside, all};
  const reach =
   1.35 *
   Math.cbrt((3 * all) / PI / SLOPE ** 2);
  if (inside) {
   // then one pile
   const s = square(min(n, BURIED));
   p.x = s.x;
   p.z = s.z;
   p.g = survey(n, p, reach + 0.02, true);
   p.add = mine;
   p.top = topFor(p.g, mine);
  } else {
   // the room is full: out it goes
   p.x = DOOR.x;
   p.z = DOOR.z;
   p.g = survey(n, p, reach + 2, false);
   p.add = all - ROOM_M3 - spilled;
   spilled = all - ROOM_M3;
   p.top = topFor(p.g, p.add);
   if (!PILE.some(q => !q.inside))
    p.first = true;
  }
  old.push({
   x: p.x,
   z: p.z,
   top: p.top,
   inside: p.inside
  });
  PILE.push(p);
 }
}
const OUT =
 PILE.findIndex(p => !p.inside) + 1;
export const FACTS = PILE.map(p => [
 p.n,
 p.inside,
 p.all,
 p.top
]);

// this frame's cones, still growing
const topNow = (p, k) => {
 if (p.n <= BURIED || p.first)
  return p.top * Math.cbrt(k);
 const h0 = PILE[p.n - 2].top;
 // a steady swell
 return h0 * (p.top / h0) ** k;
};
const FULL =
 // rice in every corner
 ROOM.top + SLOPE * hypot(2.5, 4.6);
let live = [];
function grow(u) {
 const n = floor(u);
 live = PILE.slice(0, n).map(p => ({
  x: p.x,
  z: p.z,
  n: p.n,
  inside: p.inside,
  top: topNow(p, p.n < n ? 1 : u - n)
 }));
 // square 32: first the corners, then the
 // door
 const last = live[n - 1];
 if (PILE[n - 1].first) {
  const k = clamp((u - n) / 0.4);
  live[n - 2].top *=
   (FULL / live[n - 2].top) ** k;
  last.top =
   PILE[n - 1].top *
   Math.cbrt(clamp((u - n - 0.3) / 0.7));
 } else if (!last.inside)
  live.filter(c => c.inside).pop().top = FULL;
}

// ---- the stage ---------------------------
const W = innerWidth,
 H = innerHeight,
 U = W / 1080;
const gl = new THREE.WebGLRenderer({
 preserveDrawingBuffer: true
});
gl.setPixelRatio(1);
gl.setSize(W, H);
document.body.append(gl.domElement);
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFShadowMap;
gl.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene();
const eye = new THREE.PerspectiveCamera(
 50,
 W / H,
 0.01,
 2000
);
const V3 = (x, y, z) =>
 new THREE.Vector3(x, y, z);
const HAZE = new THREE.Color('#ffe3bd');
scene.fog = new THREE.Fog(HAZE, 90, 900);
const sun = new THREE.DirectionalLight(
 '#ffeccd',
 3.3
);
const SUN = V3(-0.62, 0.66, 0.74).normalize();
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.radius = 3;
const air = new THREE.HemisphereLight(
 '#d8e8ff',
 '#c9ad8c',
 1.5
);
scene.add(sun, sun.target, air);

const paper = (
 w,
 h,
 draw,
 rx = 1,
 ry = 1
) => {
 const c = document.createElement('canvas');
 c.width = w;
 c.height = h;
 draw(c.getContext('2d'), w, h);
 const t = new THREE.CanvasTexture(c);
 t.colorSpace = THREE.SRGBColorSpace;
 t.wrapS = t.wrapT = THREE.RepeatWrapping;
 t.repeat.set(rx, ry);
 t.anisotropy = 8;
 return t;
};
const mat = (color, more = {}) =>
 new THREE.MeshStandardMaterial({
  color,
  roughness: 0.8,
  ...more
 });
const put = (
 geo,
 m,
 x = 0,
 y = 0,
 z = 0,
 on = scene
) => {
 const o = new THREE.Mesh(geo, m);
 o.position.set(x, y, z);
 o.castShadow = o.receiveShadow = true;
 on.add(o);
 return o;
};
const block = (w, h, d, m, x, y, z, on) =>
 put(
  new THREE.BoxGeometry(w, h, d),
  m,
  x,
  y,
  z,
  on
 );

// ---- the board ---------------------------
// the floor, under the board
const LOW = -0.02;
const wood = (
 c,
 w,
 h,
 base,
 dark,
 n = 90
) => {
 c.fillStyle = base;
 c.fillRect(0, 0, w, h);
 for (let i = 0; i < n; i++) {
  c.strokeStyle = dark;
  c.globalAlpha = rnd(0.04, 0.2);
  c.lineWidth = rnd(0.6, 2.4);
  const y = rnd(0, h),
   q = rnd(-5, 5);
  c.beginPath();
  c.moveTo(0, y);
  c.bezierCurveTo(
   w / 3,
   y + q,
   w / 1.5,
   y - q,
   w,
   y + q / 2
  );
  c.stroke();
 }
 c.globalAlpha = 1;
};
const boardTop = paper(2048, 2048, (c, w) => {
 const s = w / 9,
  m = s / 2;
 wood(c, w, w, '#5b3d2a', '#2c1509', 300);
 const tile =
  document.createElement('canvas');
 tile.width = tile.height = s;
 for (let i = 0; i < 8; i++)
  for (let j = 0; j < 8; j++) {
   const dark = (i + j) % 2 === 1;
   wood(
    tile.getContext('2d'),
    s,
    s,
    dark ? '#6b432c' : '#ecd9b4',
    dark ? '#341c0e' : '#b08a5c',
    34
   );
   c.drawImage(
    tile,
    m + i * s,
    m + j * s,
    s + 1,
    s + 1
   );
  }
 c.strokeStyle = '#d9a75f';
 c.lineWidth = 5;
 c.strokeRect(
  m - 7,
  m - 7,
  8 * s + 14,
  8 * s + 14
 );
});
const side = mat('#5d351c', {roughness: 0.5});
const board = put(
 new THREE.BoxGeometry(0.45, 0.02, 0.45),
 [
  side,
  side,
  mat('#fff', {
   map: boardTop,
   roughness: 0.38
  }),
  side,
  side,
  side
 ],
 0,
 -0.01,
 0
);

// the king who said yes
const king = new THREE.Group();
{
 const m = mat('#2b1a14', {roughness: 0.28});
 const line = [
  [0, 0],
  [0.018, 0],
  [0.018, 0.006],
  [0.014, 0.01],
  [0.015, 0.014],
  [0.009, 0.022],
  [0.0065, 0.045],
  [0.0065, 0.055],
  [0.011, 0.058],
  [0.0075, 0.062],
  [0.008, 0.066],
  [0.0125, 0.082],
  [0.01, 0.087],
  [0.004, 0.09],
  [0, 0.091]
 ];
 put(
  new THREE.LatheGeometry(
   line.map(
    ([x, y]) => new THREE.Vector2(x, y)
   ),
   40
  ),
  m,
  0,
  0,
  0,
  king
 );
 block(
  0.0035,
  0.017,
  0.0035,
  m,
  0,
  0.098,
  0,
  king
 );
 block(
  0.012,
  0.0035,
  0.0035,
  m,
  0,
  0.0995,
  0,
  king
 );
 const p = square(61);
 king.position.set(p.x, 0, p.z);
 scene.add(king);
}

// ---- the living room ---------------------
const plank = paper(
 1024,
 1024,
 (c, w) => {
  for (let i = 0; i < 6; i++) {
   const t = document.createElement('canvas');
   t.width = w;
   t.height = w / 6;
   wood(
    t.getContext('2d'),
    w,
    w / 6,
    [
     '#b08a63',
     '#a67f59',
     '#b8926b',
     '#9d7752'
    ][i % 4],
    '#6b3f1c',
    40
   );
   c.drawImage(t, 0, (i * w) / 6);
   c.fillStyle = 'rgba(60,30,10,.55)';
   c.fillRect(0, (i * w) / 6, w, 3);
   c.fillRect(
    (i * 397) % w,
    (i * w) / 6,
    3,
    w / 6
   );
  }
 },
 3,
 6
);
const wallIn = mat('#8fae9b', {side: 2}),
 white = mat('#fbf4e6'),
 cream = mat('#f2dfbd');
const {x0, x1, z0, z1, top: UP} = ROOM;
block(
 x1 - x0,
 0.04,
 z1 - z0,
 mat('#fff', {map: plank, roughness: 0.55}),
 0,
 LOW - 0.02,
 (z0 + z1) / 2
);
block(
 x1 - x0,
 UP,
 0.06,
 wallIn,
 0,
 UP / 2,
 z0 - 0.03
);
for (const x of [x0 - 0.03, x1 + 0.03])
 block(
  0.06,
  UP,
  z1 - z0,
  wallIn,
  x,
  UP / 2,
  (z0 + z1) / 2
 );
block(
 x1 - x0,
 0.1,
 z1 - z0,
 white,
 0,
 UP + 0.05,
 (z0 + z1) / 2
);
{
 // rug, sofa, lamp, plant, pictures
 const rug = put(
  new THREE.CircleGeometry(1.15, 60),
  mat('#3f6e74', {roughness: 1}),
  0.1,
  LOW + 0.004,
  -1.9
 );
 rug.rotation.x = -PI / 2;
 const red = mat('#cf7a58', {
  roughness: 0.95
 });
 const soft = (w, h, d, x, y, z) => {
  const g = new THREE.CapsuleGeometry(
   h / 2,
   w - h,
   6,
   16
  );
  const o = put(g, red, x, y, z);
  o.rotation.z = PI / 2;
  o.scale.z = d / h;
 };
 soft(2.5, 0.42, 1.0, 0, 0.28, -3.7);
 soft(2.5, 0.5, 0.42, 0, 0.66, -4.12);
 soft(1.0, 0.4, 0.5, -0.48, 0.5, -3.62);
 soft(1.0, 0.4, 0.5, 0.48, 0.5, -3.62);
 for (const x of [-1.2, 1.2])
  put(
   new THREE.CapsuleGeometry(
    0.17,
    0.62,
    6,
    16
   ),
   red,
   x,
   0.5,
   -3.68
  ).rotation.x = PI / 2;
 const brass = mat('#c08a3a', {
  metalness: 0.6,
  roughness: 0.35
 });
 put(
  new THREE.CylinderGeometry(
   0.015,
   0.015,
   1.6,
   12
  ),
  brass,
  -1.95,
  0.78,
  -3.6
 );
 put(
  new THREE.CylinderGeometry(
   0.16,
   0.16,
   0.03,
   30
  ),
  brass,
  -1.95,
  LOW + 0.015,
  -3.6
 );
 put(
  new THREE.CylinderGeometry(
   0.16,
   0.26,
   0.3,
   40,
   1,
   true
  ),
  mat('#fff0cf', {
   side: 2,
   emissive: '#ffb84f',
   emissiveIntensity: 0.8
  }),
  -1.95,
  1.68,
  -3.6
 );
 put(
  new THREE.CylinderGeometry(
   0.2,
   0.15,
   0.36,
   30
  ),
  mat('#f4efe6'),
  1.95,
  0.16,
  -3.5
 );
 const leaf = new THREE.SphereGeometry(
   1,
   14,
   8
  ),
  green = mat('#3f7a4c', {side: 2});
 for (let i = 0; i < 17; i++) {
  const o = put(leaf, green, 1.95, 0.4, -3.5),
   a = i * 2.4,
   t = rnd(0.25, 0.95);
  const l = rnd(0.3, 0.48);
  o.scale.set(0.085, l, 0.012);
  o.rotation.set(0, a, 0);
  o.rotateX(t);
  o.position.add(
   V3(0, l * 0.9, 0).applyEuler(o.rotation)
  );
 }
 [
  ['#f4c46a', -0.62, 1.65, 0.62, 0.8],
  ['#40798c', 0.16, 1.75, 0.5, 0.62],
  ['#f2efe4', 0.78, 1.6, 0.42, 0.5]
 ].forEach(([c, x, y, w, h]) => {
  block(
   w + 0.06,
   h + 0.06,
   0.03,
   mat('#54331f'),
   x,
   y,
   z0 + 0.02
  );
  block(
   w,
   h,
   0.035,
   mat(c),
   x,
   y,
   z0 + 0.024
  );
 });
}

// ---- the house ---------------------------
const plaster = mat('#efe6d4'),
 tile = mat('#b5715a', {side: 2});
const glass = new THREE.MeshStandardMaterial({
 color: '#cfe6f2',
 transparent: true,
 opacity: 0.06,
 roughness: 0.05
});
{
 const s = new THREE.Shape(),
  l = HOUSE.x - 5,
  r = HOUSE.x + 5;
 s.moveTo(l, LOW);
 s.lineTo(r, LOW);
 s.lineTo(r, HOUSE.wall);
 s.lineTo(l, HOUSE.wall);
 const hole = (x, y, w, h) => {
  const p = new THREE.Path();
  p.moveTo(x, y);
  p.lineTo(x, y + h);
  p.lineTo(x + w, y + h);
  p.lineTo(x + w, y);
  s.holes.push(p);
  for (const [bx, by, bw, bh] of [
   [x + w / 2, y + h, w + 0.16, 0.1],
   [x, y + h / 2, 0.1, h],
   [x + w, y + h / 2, 0.1, h],
   [
    x + w / 2,
    y,
    w + 0.16,
    y > 1 ? 0.1 : 0.02
   ]
  ])
   block(bw, bh, 0.22, white, bx, by, 2.0);
 };
 hole(-2.1, LOW + 0.01, 4.2, 2.35);
 const ups = [
  [-2.7, 3.5],
  [0.4, 3.5],
  [3.6, 3.5]
 ];
 for (const [x, y] of ups) {
  hole(x, y, 1.5, 1.35);
  block(
   1.5,
   1.35,
   0.04,
   mat('#5b7f92', {roughness: 0.15}),
   x + 0.75,
   y + 0.675,
   1.86
  );
  block(
   0.05,
   1.35,
   0.08,
   white,
   x + 0.75,
   y + 0.675,
   1.92
  );
 }
 hole(3.6, 0.9, 1.5, 1.35);
 block(
  1.5,
  1.35,
  0.04,
  mat('#5b7f92', {roughness: 0.15}),
  4.35,
  1.575,
  1.86
 );
 put(
  new THREE.ExtrudeGeometry(s, {
   depth: 0.14,
   bevelEnabled: false
  }),
  plaster,
  0,
  0,
  1.92
 );
 block(
  0.14,
  HOUSE.wall,
  9.1,
  plaster,
  l + 0.07,
  HOUSE.wall / 2,
  HOUSE.z
 );
 block(
  0.14,
  HOUSE.wall,
  9.1,
  plaster,
  r - 0.07,
  HOUSE.wall / 2,
  HOUSE.z
 );
 block(
  10,
  HOUSE.wall,
  0.14,
  plaster,
  HOUSE.x,
  HOUSE.wall / 2,
  -7.13
 );
}
const leaves = [
 [-1.62, 0.86],
 [0, 2.38],
 [1.62, 0.86]
].map(([x, w]) => {
 // glass doors
 const g = new THREE.Group();
 g.position.set(x, LOW, 2.02);
 scene.add(g);
 block(
  w,
  2.3,
  0.015,
  glass,
  0,
  1.17,
  0,
  g
 ).castShadow = false;
 for (const q of [-1, 1])
  block(
   0.05,
   2.32,
   0.05,
   white,
   (q * w) / 2,
   1.17,
   0,
   g
  );
 for (const y of [0.03, 2.31])
  block(w, 0.05, 0.05, white, 0, y, 0, g);
 return g;
});
// a roof
const prism = new THREE.BufferGeometry();
{
 const e = 0.56,
  p = (x, y, z) => [
   (x * e * 2 * 0.5) / 0.5,
   y,
   (z * e * 2 * 0.5) / 0.5
  ];
 const A = p(-0.5, -0.12, 0.5),
  B = p(0.5, -0.12, 0.5),
  C = p(0.5, -0.12, -0.5),
  D = p(-0.5, -0.12, -0.5),
  E = p(-0.5, 1, 0),
  F = p(0.5, 1, 0);
 const tri = [
  A,
  B,
  F,
  A,
  F,
  E,
  C,
  D,
  E,
  C,
  E,
  F,
  B,
  C,
  F,
  D,
  A,
  E
 ];
 prism.setAttribute(
  'position',
  new THREE.Float32BufferAttribute(
   tri.flat(),
   3
  )
 );
 prism.computeVertexNormals();
}
const flock = (
 geo,
 m,
 list,
 shade = true
) => {
 // many copies, one draw
 const o = new THREE.InstancedMesh(
   geo,
   m,
   list.length
  ),
  d = new THREE.Object3D(),
  c = new THREE.Color();
 list.forEach((t, i) => {
  d.position.set(...t.p);
  d.scale.set(...t.s);
  d.rotation.set(0, t.r || 0, 0);
  d.updateMatrix();
  o.setMatrixAt(i, d.matrix);
  if (t.c) o.setColorAt(i, c.set(t.c));
 });
 o.castShadow = shade;
 o.receiveShadow = true;
 o.frustumCulled = false;
 scene.add(o);
 return o;
};
const face = (
 cols,
 rows,
 door,
 bg = '#fff'
) =>
 paper(512, 512, (c, w) => {
  c.fillStyle = bg;
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < cols; i++)
   for (let j = 0; j < rows; j++) {
    const a = w / cols,
     b = w / rows,
     ww = a * 0.46,
     hh = b * 0.5,
     x = a * (i + 0.5) - ww / 2,
     y = b * (j + 0.5) - hh / 2;
    c.fillStyle = 'rgba(255,255,255,.9)';
    c.fillRect(
     x - ww * 0.1,
     y - hh * 0.1,
     ww * 1.2,
     hh * 1.2
    );
    c.fillStyle = [
     '#4d6b7c',
     '#5f8094',
     '#41596a',
     '#8b7a55'
    ][(i * 3 + j * 5) % 4];
    c.fillRect(x, y, ww, hh);
    c.fillStyle = 'rgba(255,255,255,.85)';
    c.fillRect(x + ww / 2 - 2, y, 4, hh);
   }
  if (door) {
   c.fillStyle = '#6a4630';
   c.fillRect(
    w * 0.44,
    w * 0.6,
    w * 0.12,
    w * 0.4
   );
  }
 });
const PAINT = [
 '#f1e8d6',
 '#e6d2b4',
 '#dfe5dc',
 '#ecd6c8',
 '#cfdfe6',
 '#f5f1e8'
];
const pick = (list, k) =>
 list[floor(k * list.length) % list.length];
const box1 = new THREE.BoxGeometry(1, 1, 1);
flock(
 box1,
 mat('#fff', {map: face(3, 2, true)}),
 TOWN.map(h => ({
  p: [h.x, h.wall / 2, h.z],
  s: [h.w, h.wall, h.d],
  c: pick(PAINT, h.hue)
 }))
);
flock(
 prism,
 tile.clone(),
 [HOUSE, ...TOWN].map(h => ({
  p: [h.x, h.wall, h.z],
  r: h.turn ? PI / 2 : 0,
  s: h.turn
   ? [h.d, h.roof - h.wall, h.w]
   : [h.w, h.roof - h.wall, h.d],
  c: pick(
   [
    '#fff',
    '#e3cfc4',
    '#a9b4bd',
    '#f2c8ae',
    '#c9c3bd'
   ],
   (h.hue * 7.3) % 1
  )
 }))
);
flock(
 box1,
 mat('#fff', {
  map: face(5, 9, false, '#f0d9bd')
 }),
 BLOCKS.map(h => ({
  p: [h.x, 14, h.z],
  s: [h.w, 28, h.d],
  c: '#fff'
 }))
);
flock(
 box1,
 mat('#c4b3a0'),
 BLOCKS.map(h => ({
  p: [h.x, 28.15, h.z],
  s: [h.w + 0.6, 0.3, h.d + 0.6]
 }))
);

// ---- streets, trees, cars, a far city ----
const grass = paper(
 512,
 512,
 (c, w) => {
  c.fillStyle = '#86a058';
  c.fillRect(0, 0, w, w);
  for (let i = 0; i < 9000; i++) {
   c.fillStyle = pick(
    [
     '#7b954f',
     '#93ab61',
     '#6f8a49',
     '#a0b56c'
    ],
    Math.random()
   );
   c.fillRect(rnd(0, w), rnd(0, w), 3, 3);
  }
 },
 260,
 260
);
{
 const g = put(
  new THREE.PlaneGeometry(3000, 3000),
  mat('#fff', {map: grass, roughness: 1}),
  0,
  LOW - 0.06,
  0
 );
 g.rotation.x = -PI / 2;
 g.castShadow = false;
 const road = mat('#7d7a78'),
  walk = mat('#d8cdbd');
 for (let j = -11; j <= 4; j++) {
  block(
   700,
   0.04,
   9,
   walk,
   0,
   LOW - 0.055,
   j * 34 + 11
  ).castShadow = false;
  block(
   700,
   0.05,
   6,
   road,
   0,
   LOW - 0.05,
   j * 34 + 11
  ).castShadow = false;
 }
 block(
  4.6,
  0.05,
  3.2,
  mat('#cdb695'),
  0,
  LOW - 0.04,
  3.65
 );
}
const blob = new THREE.IcosahedronGeometry(
  1,
  2
 ),
 woods = [],
 trunks = [];
for (let i = 0; i < 900; i++) {
 const x = rnd(-190, 190),
  z = rnd(-350, 125),
  q = ((z % 34) + 34) % 34;
 if (
  hypot(x, z - 3) < 9 ||
  (abs(x) < 6 && z > 0 && z < 34) ||
  (q > 6 && q < 16) ||
  SOLID.some(
   h =>
    abs(x - h.x) < h.w / 2 + 1.6 &&
    abs(z - h.z) < h.d / 2 + 1.6
  )
 )
  continue;
 const s = rnd(1.1, 2.3),
  c = pick(
   [
    '#5f8a45',
    '#6f9a4d',
    '#4f7a40',
    '#87a653'
   ],
   Math.random()
  );
 trunks.push({
  p: [x, s * 0.7, z],
  s: [0.16 * s, s * 1.5, 0.16 * s],
  c: '#6b4a32'
 });
 for (let k = 0; k < 4; k++)
  woods.push({
   p: [
    x + rnd(-0.5, 0.5) * s,
    s * (1.7 + 0.4 * k * rnd(0.5, 1)),
    z + rnd(-0.5, 0.5) * s
   ],
   s: [s * 0.78, s * 0.7, s * 0.78],
   c
  });
}
flock(
 blob,
 mat('#fff', {roughness: 1}),
 woods
);
flock(box1, mat('#fff'), trunks);
const cars = [];
for (let i = 0; i < 90; i++) {
 const x = rnd(-150, 150),
  z =
   floor(rnd(-7, 4)) * 34 +
   (i % 2 ? 9.4 : 12.6),
  c = pick(
   [
    '#d8473a',
    '#3f78b5',
    '#f2f0ea',
    '#2f3a44',
    '#e6b23c'
   ],
   Math.random()
  );
 if (hypot(x, z - 2.5) > 51)
  cars.push({x, z, c}); // none under the rice
}
flock(
 box1,
 mat('#fff', {roughness: 0.3}),
 cars.map(k => ({
  p: [k.x, 0.62, k.z],
  s: [4.2, 0.62, 1.75],
  c: k.c
 }))
);
flock(
 box1,
 mat('#38505e', {roughness: 0.15}),
 cars.map(k => ({
  p: [k.x - 0.1, 1.16, k.z],
  s: [2.2, 0.52, 1.55]
 }))
);
{
 const far = [];
 for (let i = 0; i < 90; i++) {
  const h = rnd(9, 34);
  far.push({
   p: [
    (i - 45) * 13 + rnd(-5, 5),
    h / 2,
    rnd(-560, -430)
   ],
   s: [rnd(9, 20), h, 14],
   c: pick(
    ['#d8c3ad', '#c7b6a8', '#e2cdb4'],
    Math.random()
   )
  });
 }
 flock(
  box1,
  mat('#fff', {
   map: face(6, 12, false, '#efe0cc')
  }),
  far,
  false
 );
}

// ---- the sky -----------------------------
const sky = new THREE.Mesh(
 new THREE.SphereGeometry(1, 40, 24),
 new THREE.ShaderMaterial({
  side: 2,
  depthWrite: false,
  depthTest: false,
  toneMapped: false,
  vertexShader: `varying vec3 d;
    void main() { d = position;
      gl_Position = projectionMatrix *
       modelViewMatrix * vec4(position, 1.);
       }`,
  fragmentShader: `varying vec3 d;
    float h(vec2 p) { return fract(sin(dot(p,
     vec2(41.3, 289.1))) * 43758.5); }
    float n(vec2 p) { vec2 i = floor(p), f =
     fract(p); f *= f * (3. - 2. * f);
      return mix(mix(h(i), h(i + vec2(1, 0)),
       f.x), mix(h(i + vec2(0, 1)), h(i + 1.),
       f.x), f.y); }
    void main() { vec3 v = normalize(d); float
     y = max(v.y, 0.);
      vec3 c = mix(vec3(1., .80, .56),
       vec3(.46, .69, .90), smoothstep(0.,
       .20, y));
      c = mix(c, vec3(.17, .42, .74),
       smoothstep(.12, .62, y));
      vec2 q = v.xz / (y + .12) * vec2(1.3,
       2.4) + 3.; float a = 0., s = .5;
      for (int i = 0; i < 5; i++) { a += s *
       n(q); q = q * 2.1 + 7.; s *= .5; }
      c = mix(c, vec3(1., .93, .84),
       smoothstep(.52, .80, a) *
       smoothstep(.03, .16, y) * .8);
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`
 })
);
sky.renderOrder = -1;
sky.frustumCulled = false;
scene.add(sky);

// ---- rice, close up: every grain ---------
// squares with real grains
const EACH = first(14) - 1;
const COUNT = total(EACH);
const seed = new THREE.SphereGeometry(
 1,
 10,
 7
);
{
 const p = seed.attributes.position;
 for (let i = 0; i < p.count; i++) {
  const x = p.getX(i),
   y = p.getY(i),
   z = p.getZ(i);
  p.setXYZ(
   i,
   z * 0.95 * 0.0011,
   y * 0.00115 * (abs(y) > 0.8 ? 1 : 1),
   x * 0.00115
  );
 }
 // long axis along x
 for (let i = 0; i < p.count; i++) {
  const a = p.getY(i) / 0.00115,
   r = sqrt(max(0, 1 - a ** 4)),
   q = hypot(p.getX(i), p.getZ(i)) || 1;
  p.setXYZ(
   i,
   a * 0.0032,
   (p.getX(i) / q) * r * 0.00105,
   (p.getZ(i) / q) * r * 0.00115
  );
 }
 seed.computeVertexNormals();
}
const grains = new THREE.InstancedMesh(
 seed,
 mat('#fff', {roughness: 0.42}),
 COUNT
);
grains.castShadow =
 grains.receiveShadow = true;
grains.frustumCulled = false;
scene.add(grains);
const SEEDS = [];
for (let n = 1; n <= EACH; n++) {
 const s = square(n),
  many = rice_on(n),
  near = [];
 for (let k = 0; k < many; k++) {
  const r1 = Math.cbrt(
    (3 * (k + 1) * GRAIN) / PI / SLOPE
   ),
   flat = 0.0036 * sqrt(k + 1);
  let x,
   z,
   r,
   y = 0,
   tries = 0;
  do {
   r =
    max(r1, min(flat, 0.02)) *
    sqrt(Math.random()) *
    (many < 3 ? 0.8 : 1);
   const a = rnd(0, 2 * PI);
   if (n === 1) r = 0;
   x = s.x + r * cos(a);
   z = s.z + r * sin(a);
  } while (
   many < 65 &&
   tries++ < 40 &&
   near.some(
    q => hypot(q[0] - x, q[1] - z) < 0.0052
   )
  );
  near.push([x, z]);
  y = max(0.0011, (r1 - r) * SLOPE);
  for (const o of old.slice(0, n - 1))
   if (o.inside)
    y = max(
     y,
     o.top - SLOPE * hypot(x - o.x, z - o.z)
    );
  const len =
   (n < STOP ? START[n + 1] : 0) - START[n];
  SEEDS.push({
   x,
   y,
   z,
   land:
    n === 1
     ? -99
     : START[n] +
       (many < 9 ? 1 : 0) +
       (len * 0.95 * (k + Math.random())) /
        many,
   q: new THREE.Quaternion().setFromEuler(
    new THREE.Euler(
     rnd(0, 6),
     n === 1 ? 0.5 : rnd(0, 6.3),
     k > 12 ? rnd(-0.5, 0.5) : 0,
     'YXZ'
    )
   ),
   spin: rnd(-9, 9)
  });
 }
}
{
 const c = new THREE.Color();
 for (let i = 0; i < COUNT; i++) {
  const k = rnd(0.86, 1);
  grains.setColorAt(
   i,
   c.setRGB(k, k * 0.965, k * rnd(0.83, 0.9))
  );
 }
}
const one = new THREE.Matrix4(),
 unit = V3(1, 1, 1),
 twist = new THREE.Quaternion(),
 pos = V3(0, 0, 0);
function drop(f, u) {
 grains.visible = u < BURIED;
 if (!grains.visible) return;
 let i = 0;
 for (; i < COUNT; i++) {
  const s = SEEDS[i],
   late = (s.land + 5 - f) / 30;
  if (late > 0.3) break;
  const t = max(0, late); // real gravity
  pos.set(s.x, s.y + 4.9 * t * t * 3, s.z);
  twist.setFromAxisAngle(
   V3(0.3, 0.2, 0.93),
   s.spin * t
  );
  one.compose(pos, twist.multiply(s.q), unit);
  grains.setMatrixAt(i, one);
 }
 grains.count = i;
 grains.instanceMatrix.needsUpdate = true;
}

// from square 14 on they pour, too many to
// count
const jet = new THREE.InstancedMesh(
 seed,
 grains.material,
 2600
);
jet.castShadow = true;
jet.frustumCulled = false;
scene.add(jet);
const DROPS = Array.from(
 {length: 2600},
 () => [
  Math.random(),
  sqrt(Math.random()),
  rnd(0, 6.3),
  rnd(1, 1.6),
  new THREE.Quaternion().setFromEuler(
   new THREE.Euler(
    rnd(0, 6),
    rnd(0, 6),
    rnd(0, 6)
   )
  )
 ]
);
function stream(f, u) {
 jet.visible =
  u >= EACH + 0.6 && u < first(24);
 if (!jet.visible) return;
 const c = live[live.length - 1],
  tall = far * 0.9,
  wide = max(0.012, c.top * 0.22);
 DROPS.forEach(([p, r, a, s, q], i) => {
  const t = (p + f * 0.17) % 1,
   y =
    c.top * (1 - 0.5 * r) +
    tall * (1 - t * t);
  pos.set(
   c.x + r * wide * cos(a),
   y,
   c.z + r * wide * sin(a)
  );
  jet.setMatrixAt(
   i,
   one.compose(
    pos,
    q,
    unit.setScalar(s * (1 + far * 0.25))
   )
  );
 });
 unit.setScalar(1);
 jet.instanceMatrix.needsUpdate = true;
}

// ---- rice, far away: a growing surface ---
const NOISE = `
float h1(vec2 p) { return fract(sin(dot(p,
  vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f =
 fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)),
   f.x),
    mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x),
     f.y); }
// one layer of lying grains: tilt.xy, height
vec3 layer(vec2 p, float g) { p /= g;
  vec2 c = floor(p); vec3 best = vec3(0);
  for (int i = -1; i < 2; i++) for (int j =
   -1; j < 2; j++) {
    vec2 k = c + vec2(i, j);
    float a = h1(k + 3.7) * 6.283, z = h1(k +
     9.1);
    vec2 d = p - k - vec2(h1(k), h1(k + 5.3));
    vec2 e = vec2(cos(a), sin(a));
    float l = dot(d, e), w = dot(d, vec2(-e.y,
     e.x));
    float s = clamp(l, -.42, .42);
    vec2 v = d - e * s; float q = length(v) /
     .27;
    float top = (1. - q * q) * .5 + z;
    if (q < 1. && top > best.z) best = vec3(v
     / .27, top); }
  return best; }
`;
const bulkMat = mat('#fff', {
 roughness: 0.75,
 side: 2
});
const look = {
 mid: {value: V3(0, 0, 0)},
 px: {value: 1},
 big: {value: 1}
};
bulkMat.onBeforeCompile = s => {
 Object.assign(s.uniforms, look);
 s.vertexShader =
  'varying vec3 at;\n' +
  s.vertexShader.replace(
   '#include <begin_vertex>',
   '#include <begin_vertex>\nat = position;'
  );
 s.fragmentShader =
  'varying vec3 at; uniform vec3 mid;' +
   'uniform float px, big;\n' +
  NOISE +
  s.fragmentShader
   .replace(
    '#include <color_fragment>',
    `
      vec2 q = abs(vNormal.y) > 2. ? at.xy :
       at.xz;
      float fine = 1. - smoothstep(.0006,
       .0021, px);
      vec3 g = vec3(0);
      if (fine > 0.) { vec3 a = layer(q,
       .0062), b = layer(q + 31., .0062);
        g = a.z > b.z ? a : b; }
      float ang = atan(at.z - mid.z, at.x -
       mid.x), rad = length(at.xz - mid.xz) /
       big;
      // clumps keep their place while the
      // view grows
      vec2 w = at.xz + at.y * vec2(.7, 1.3);
      float oct = log2(px * 3.5 + .004), o =
       floor(oct);
      float grit = mix(vn(w / exp2(o)), vn(w /
       exp2(o + 1.) + 9.), oct - o);
      float run = vn(vec2(ang * 26., rad *
       5.)) * .55 + vn(vec2(ang * 70., rad *
       9.) + 4.) * .45;
      vec3 tone = mix(vec3(.90, .86, .77),
       vec3(1., .98, .93), .45 + .55 * grit);
      tone *= .93 + .11 * run;
      vec3 seen = mix(vec3(.52, .45, .35),
       vec3(1., .98, .92), smoothstep(.0, .62,
       g.z)) * (.9 + .1 * g.z);
      diffuseColor.rgb = mix(tone, seen,
       fine);`
   )
   .replace(
    '#include <normal_fragment_maps>',
    `
      vec3 tilt = mix(vec3(grit - .5, 0., run
       - .5) * .55, vec3(g.x, 0., g.y) * .9,
       fine);
      normal = normalize(normal + (viewMatrix
       * vec4(tilt, 0.)).xyz);`
   );
};
const N = 170;
const surface = inside => {
 const geo = new THREE.PlaneGeometry(
   1,
   1,
   N,
   N
  ),
  m = put(geo, bulkMat);
 m.frustumCulled = false;
 const p = geo.attributes.position;
 m.update = (c, reach) => {
  const cones = live.filter(
   k =>
    k.inside === inside &&
    (!inside || k.n > EACH)
  );
  m.visible = cones.length > 0 && reach > 0;
  if (!m.visible) return;
  const soft = reach * 0.022;
  for (let j = 0, i = 0; j <= N; j++)
   for (let k = 0; k <= N; k++, i++) {
    const u = (k / N) * 2 - 1,
     v = (j / N) * 2 - 1;
    let x =
      c.x +
      reach * Math.sign(u) * abs(u) ** 1.5,
     z =
      c.z +
      reach * Math.sign(v) * abs(v) ** 1.5,
     h = -9;
    if (inside) {
     x = clamp(x, x0, x1);
     z = clamp(z, z0, z1 - 0.03);
    }
    for (const q of cones)
     h = max(
      h,
      q.top -
       SLOPE *
        (sqrt(
         (x - q.x) ** 2 +
          (z - q.z) ** 2 +
          soft * soft
        ) -
         soft)
     );
    if (inside) h = min(h, UP);
    if (!j || !k || j === N || k === N)
     h = -0.3;
    p.setXYZ(i, x, h, z);
   }
  p.needsUpdate = true;
  geo.computeVertexNormals();
 };
 return m;
};
const bowl = surface(true),
 hill = surface(false);
function pour(u) {
 grow(u);
 const last = live[live.length - 1],
  inn = live.filter(k => k.inside).pop();
 const wide = max(
  ...live
   .filter(k => k.inside)
   .map(k => hypot(k.x, k.z) + k.top / SLOPE)
 );
 if (u >= EACH + 1 && u < first(34))
  bowl.update(
   {x: 0, z: 0},
   wide * 1.04 + 0.01
  );
 else bowl.visible = false;
 if (!last.inside)
  hill.update(
   last,
   (last.top / SLOPE) * 1.06 + 1
  );
 else hill.visible = false;
 look.mid.value.set(
  last.inside ? 0 : last.x,
  0,
  last.inside ? 0 : last.z
 );
 look.big.value = last.top / SLOPE;
 // the doors give up
 const k = last.inside
  ? 0
  : ease((u - OUT) * 1.6);
 leaves.forEach(g => {
  g.rotation.x = k * 1.5;
  g.position.z = 2.02 + k * 0.5;
 });
}

// ---- the camera walks backwards ----------
// square, distance, pitch, yaw, look at x y z
const PATH = [
 [1, 0.088, 36, -16, -0.173, 0.005, 0.174],
 [2.5, 0.16, 40, -13, -0.155, 0.004, 0.166],
 [4, 0.26, 43, -12, -0.11, 0.0, 0.15],
 [8, 0.52, 45, -9, -0.03, 0, 0.1],
 [12, 0.74, 44, -7, 0, 0.0, 0.04],
 [16, 0.95, 40, -5, 0, 0.02, 0.02],
 [20, 1.45, 32, -3, 0, 0.08, 0],
 [23, 2.2, 23, -1, 0, 0.22, -0.1],
 [26, 3.7, 14, 0, 0, 0.5, -0.4],
 [29, 5.8, 8, 0, 0, 0.9, -0.4],
 [31, 8.4, 6, 1, 0.1, 1.5, 0],
 [32.5, 12.5, 8, 2, 0.3, 2.6, 0],
 [34, 19, 11, 4, 0.4, 3.8, 0],
 [36, 34, 12, 6, 0.4, 5.5, 0],
 [38, 56, 11, 8, 0.2, 8.5, 0],
 [40, 84, 10, 9, 0, 13, 0],
 [41, 97, 9.5, 9.5, 0, 16, 0],
 [42, 105, 9.5, 11, 0, 17, 0],
 [43, 118, 9.5, 15, 0, 18.4, 0]
];
const spot = k => {
 // the frame where the pile is this big
 if (k > 41) return k > 42 ? FRAMES : LAST;
 const n = max(
  1,
  size(first(k)) > k + 1e-9
   ? first(k) - 1
   : first(k)
 );
 const a = size(n),
  t =
   n < STOP
    ? clamp((k - a) / (size(n + 1) - a))
    : 0;
 return (
  START[n] +
  t * ((START[n + 1] ?? LAST) - START[n])
 );
};
const TIME = [];
PATH.forEach((k, i) =>
 TIME.push(
  max(spot(k[0]), i ? TIME[i - 1] + 0.5 : 0)
 )
);
const track = (f, i) => {
 // smooth, never overshoots
 const v = k =>
  i === 1 ? log(PATH[k][1]) : PATH[k][i];
 let k = 0;
 while (
  k < PATH.length - 2 &&
  f > TIME[k + 1]
 )
  k++;
 const s = a => {
  if (a <= 0 || a >= PATH.length - 1)
   return 0;
  const l =
    (v(a) - v(a - 1)) /
    (TIME[a] - TIME[a - 1]),
   r =
    (v(a + 1) - v(a)) /
    (TIME[a + 1] - TIME[a]);
  return l * r <= 0
   ? 0
   : (2 * l * r) / (l + r);
 };
 const h = TIME[k + 1] - TIME[k],
  t = clamp((f - TIME[k]) / h);
 return (
  (2 * t ** 3 - 3 * t * t + 1) * v(k) +
  (t ** 3 - 2 * t * t + t) * h * s(k) +
  (3 * t * t - 2 * t ** 3) * v(k + 1) +
  (t ** 3 - t * t) * h * s(k + 1)
 );
};
let far = 1;
function walk(f) {
 far = exp(track(f, 1));
 const [p, y] = [
  track(f, 2),
  track(f, 3)
 ].map(a => (a * PI) / 180);
 const to = V3(
  track(f, 4),
  track(f, 5),
  track(f, 6)
 );
 eye.position.set(
  to.x + far * cos(p) * sin(y),
  to.y + far * sin(p),
  to.z + far * cos(p) * cos(y)
 );
 eye.lookAt(to);
 eye.near = far * 0.03;
 eye.far = 1600;
 eye.updateProjectionMatrix();
 eye.updateMatrixWorld();
 sky.position.copy(eye.position);
 sky.scale.setScalar(1000);
 look.px.value = (far * 0.93) / 1920;
 // a shadow box that fits the view
 const r = far * 0.85,
  c = sun.shadow.camera;
 sun.target.position.copy(to);
 sun.position
  .copy(to)
  .addScaledVector(SUN, 60 + far);
 c.left = c.bottom = -r;
 c.right = c.top = r;
 c.near = 1;
 c.far = 160 + far * 2.2;
 c.updateProjectionMatrix();
 sun.shadow.bias = -0.00012;
 sun.shadow.normalBias = r * 0.0022;
 // indoors the eye opens
 const out = part(f, spot(25), spot(33));
 gl.toneMappingExposure = mix(
  1.12,
  0.92,
  out
 );
 air.intensity = mix(1.7, 1.25, out);
}

// ---- words -------------------------------
const sheet =
 document.createElement('canvas');
sheet.width = W;
sheet.height = H;
const ink = sheet.getContext('2d'),
 words = new THREE.CanvasTexture(sheet);
words.colorSpace = THREE.SRGBColorSpace;
const front = new THREE.OrthographicCamera(
  -1,
  1,
  1,
  -1,
  0,
  1
 ),
 pane = new THREE.Scene();
pane.add(
 new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.MeshBasicMaterial({
   map: words,
   transparent: true,
   depthTest: false,
   toneMapped: false
  })
 )
);
const by = k => START[first(k)],
 left = SQUARES - STOP;
const again =
 {2: 'then double it.', 3: 'then triple it.'}[
  TIMES
 ] ?? `then times ${TIMES}.`;
const SAY = [
 [0, 'one grain.'],
 [START[2], again],
 [by(6), ''],
 [by(20), 'bye, board.'],
 [by(25), ''],
 [by(32), 'bye, living room.'],
 [by(35), ''],
 [by(38), 'bye, house.'],
 [START[STOP], `square ${STOP}.`],
 [LAST + 8, `square ${STOP}.\n${left} to go.`]
];
const type = (s, x, y, font, color) => {
 ink.font = font;
 ink.fillStyle = color;
 ink.fillText(s, x, y);
 return ink.measureText(s).width;
};
function tell(f, u) {
 const n = floor(u);
 ink.setTransform(U, 0, 0, U, 0, 0);
 ink.clearRect(0, 0, 1080, 1920);
 ink.shadowColor = 'rgba(40,18,4,.55)';
 ink.shadowBlur = 22 * U;
 ink.shadowOffsetY = 4 * U;
 const i = SAY.findLastIndex(k => k[0] <= f),
  rows = SAY[i][1].split('\n');
 rows.forEach((s, r) => {
  const fresh =
   r === rows.length - 1 && i > 0
    ? clamp((f - SAY[i][0] + 1) / 4)
    : 1;
  ink.globalAlpha = fresh;
  type(
   s,
   84,
   400 + 122 * r + 18 * (1 - fresh),
   '800 104px Inter, sans-serif',
   '#fff'
  );
 });
 ink.globalAlpha = 1;
 const open = part(f, 90, 98),
  // the code opens after 3 s
  top = 1398 - 100 * open;
 ink.shadowColor = 'rgba(30,16,6,.35)';
 ink.shadowBlur = 30 * U;
 const many =
  rice_on(n).toLocaleString('en-US');
 ink.font = '800 74px Inter, sans-serif';
 const wide = max(
  376 + 248 * open,
  ink.measureText(many).width + 72
 );
 ink.fillStyle = 'rgba(33,22,16,.90)';
 ink.beginPath();
 ink.roundRect(84, top, wide, 1586 - top, 28);
 ink.fill();
 ink.shadowColor = 'transparent';
 if (open > 0.75) {
  ink.globalAlpha = open * 4 - 3;
  let x = 120;
  const m =
   '700 54px "JetBrains Mono", monospace';
  for (const [w, c] of [
   ['rice', '#fff3da'],
   [' = ', '#d9a86a'],
   ['rice', '#fff3da'],
   [' * ', '#d9a86a'],
   [`${TIMES}`, '#ffd05a'],
   [';', '#d9a86a']
  ])
   x += type(w, x, top + 74, m, c);
  ink.globalAlpha = 1;
 }
 type(
  `square ${n} of ${SQUARES}`,
  120,
  1466,
  '700 42px Inter, sans-serif',
  '#e2c497'
 );
 type(
  many,
  118,
  1548,
  '800 74px Inter, sans-serif',
  '#fff'
 );
 words.needsUpdate = true;
}

const lens = new EffectComposer(
 gl,
 new THREE.WebGLRenderTarget(W, H, {
  type: THREE.HalfFloatType,
  samples: 4,
  depthTexture: new THREE.DepthTexture(
   W,
   H,
   THREE.UnsignedIntType
  )
 })
);
lens.addPass(new RenderPass(scene, eye));
lens.addPass(new OutputPass());

export function frame(f) {
 const u = at(f),
  n = floor(u);
 walk(f);
 pour(u);
 drop(f, u);
 stream(f, u);
 tell(f, u);
 lens.render();
 gl.autoClear = false;
 gl.render(pane, front);
 gl.autoClear = true;
 return {square: n, rice: rice_on(n)};
}
