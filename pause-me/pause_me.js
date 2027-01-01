// in60lines
// Every frame is random dust. The butterfly
// is only in the way the dust moves.
// Pause it and there is nothing to see.
const WORD = 'miss you'; // hide your own

import * as THREE from 'three';
const { sin, cos, abs, min, max, ceil, PI,
  random, round } = Math;

const DOTS = 90; // across the screen
const SIZE = innerWidth / DOTS;
const ROWS = ceil(innerHeight / SIZE);

// ---- when things happen, in frames ----
const STOP = 78, GO = 110; // stands still
const SPELL = 184; // wings turn into a word
export const FRAMES = 284;
const MOVES = FRAMES - (GO - STOP);

// ---- two sheets of dust ----
const sheet = () => Array.from(
  { length: max(MOVES, ROWS) }, () =>
    Array.from({ length: DOTS }, random));
const rising = sheet(), falling = sheet();
const at = (dust, x, y) =>
  dust[(y % dust.length + dust.length) %
    dust.length][x];

// ---- a shape nobody gets to see ----
const pen = document.createElement('canvas')
  .getContext('2d', {
    willReadFrequently: true });
pen.canvas.width = DOTS;
pen.canvas.height = ROWS;
const MID = ROWS * .335;

function butterfly(f) {
  const open = .5 + .5 *
    abs(cos((f - 8) * PI / 26));
  pen.translate(
    DOTS / 2 + 4 * sin(f / 23),
    MID + 2.5 * sin(f / 14));
  pen.rotate(.1 * sin(f / 19));
  pen.scale(.92, .92);
  for (const side of [-1, 1]) {
    pen.save();
    pen.scale(side * open, 1);
    pen.beginPath(); // upper wing
    pen.moveTo(0, -4);
    pen.bezierCurveTo(6, -22, 24, -37,
      37, -31);
    pen.bezierCurveTo(43, -27, 37, 1, 22, 3);
    pen.lineTo(0, 4);
    pen.fill();
    pen.beginPath(); // lower wing
    pen.moveTo(0, 0);
    pen.lineTo(21, 5);
    pen.bezierCurveTo(33, 9, 31, 24, 21, 30);
    pen.bezierCurveTo(13, 33, 5, 22, 0, 10);
    pen.fill();
    pen.restore();
  }
  pen.beginPath();
  pen.ellipse(0, -1, 3, 16, 0, 0, 2 * PI);
  pen.fill();
}

function word(f) {
  const lines = WORD.trim().split(/\s+/);
  pen.font = '900 100px Inter';
  pen.letterSpacing = '5px';
  const wide = max(...lines.map((s) =>
    pen.measureText(s).width));
  const px = min(8000 / wide, ROWS * .4 /
    lines.length, 46);
  const k = min(1, (f - SPELL + 1) / 7,
    (FRAMES - f) / 6); // opens like wings
  pen.translate(DOTS / 2, MID);
  pen.scale(k, 1);
  pen.font = `900 ${px}px Inter`;
  pen.letterSpacing = `${px / 20}px`;
  pen.textAlign = 'center';
  lines.forEach((s, i) => pen.fillText(s, 0,
    px * (.34 + .84 *
      (i - (lines.length - 1) / 2))));
}

// ---- the whole trick ----
const grain = new Float32Array(DOTS * ROWS);
function draw(n, hidden) {
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < DOTS; x++)
      grain[y * DOTS + x] = hidden(x, y)
        ? at(rising, x, y + n)
        : at(falling, x, y - n);
}

// ---- the screen ----
const renderer = new THREE.WebGLRenderer({
  preserveDrawingBuffer: true });
renderer.setPixelRatio(
  min(2, devicePixelRatio));
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(
  '#0b0a10');
const camera = new THREE.OrthographicCamera(
  0, innerWidth, 0, -innerHeight, -9, 9);

// colour belongs to the place, not the dust,
// so it gives nothing away
const SKY = ['#9a72ff', '#ff6aa2',
  '#ffbe72'].map((c) => new THREE.Color(c));
const place = [], paint = [];
for (let y = 0; y < ROWS; y++)
  for (let x = 0; x < DOTS; x++) {
    place.push((x + .5) * SIZE,
      -(y + .5) * SIZE, 0);
    const h = 2 * y / ROWS, i = h < 1 ? 0 : 1;
    paint.push(...SKY[i].clone()
      .lerp(SKY[i + 1], h - i));
  }
const dots = new THREE.BufferGeometry();
const size = new THREE.BufferAttribute(
  grain, 1);
dots.setAttribute('position', new THREE
  .Float32BufferAttribute(place, 3));
dots.setAttribute('color', new THREE
  .Float32BufferAttribute(paint, 3));
dots.setAttribute('grain', size);
scene.add(new THREE.Points(dots,
  new THREE.ShaderMaterial({
    transparent: true, depthTest: false,
    uniforms: { px: { value: SIZE *
      renderer.getPixelRatio() } },
    vertexShader: `
      attribute float grain;
      attribute vec3 color;
      uniform float px;
      varying vec3 c; varying float r;
      void main() {
        c = color;
        r = max(0., grain - .45) * 1.1 * px;
        gl_Position = projectionMatrix *
          modelViewMatrix *
          vec4(position, 1.);
        gl_PointSize = px + 2.;
      }`,
    fragmentShader: `
      uniform float px;
      varying vec3 c; varying float r;
      void main() {
        float d = length(gl_PointCoord - .5)
          * (px + 2.);
        float a = clamp(r - d + .5, 0., 1.);
        if (r <= 0.) discard;
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }` })));

// ---- what it says ----
const SAY = [
  [0, 'pause this video.', 'it disappears.'],
  [STOP, 'see? just dust.'],
  [GO, 'no frame has a', 'butterfly in it.'],
  [SPELL, 'now screenshot this.'],
];
const U = innerWidth / 1080;
const page = document.createElement('canvas')
  .getContext('2d');
page.canvas.width = 1000;
page.canvas.height = 260;
const print = new THREE.CanvasTexture(
  page.canvas);
print.colorSpace = THREE.SRGBColorSpace;
const note = new THREE.Mesh(
  new THREE.PlaneGeometry(1000 * U, 260 * U),
  new THREE.MeshBasicMaterial({ map: print,
    transparent: true, depthTest: false }));
note.position.set(innerWidth / 2,
  -innerHeight * .59, 1);
scene.add(note);
let said = '';
function say(f) {
  const [, ...lines] = SAY.findLast(
    ([when]) => f >= when);
  if (said === lines.join()) return;
  said = lines.join();
  page.clearRect(0, 0, 1000, 260);
  page.font = '700 64px Inter';
  page.textAlign = 'center';
  const w = 88 + max(...lines.map((s) =>
    page.measureText(s).width));
  const h = 50 + 80 * lines.length;
  page.fillStyle = '#0b0a10';
  page.beginPath();
  page.roundRect(500 - w / 2, 130 - h / 2,
    w, h, 30);
  page.fill();
  page.fillStyle = '#ffffff';
  lines.forEach((s, i) => page.fillText(s,
    500, 153 + 80 *
      (i - (lines.length - 1) / 2)));
  print.needsUpdate = true;
}

export function frame(f) {
  // n counts the frames that moved
  const n = f < STOP ? f : f < GO ? STOP :
    f - (GO - STOP);
  pen.resetTransform();
  pen.clearRect(0, 0, DOTS, ROWS);
  if (f < SPELL) butterfly(n); else word(f);
  const ink = pen.getImageData(0, 0, DOTS,
    ROWS).data;
  draw(n, (x, y) =>
    ink[4 * (y * DOTS + x) + 3] > 127);
  size.needsUpdate = true;
  say(f);
  renderer.render(scene, camera);
  return { n };
}
