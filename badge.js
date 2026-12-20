// The badge: a circuit board on a cord. Drag to swing it, tap to flip it.
import * as THREE from './vendor/three.module.min.js';

const hero = document.querySelector('.hero');
const canvas = document.getElementById('badge');
const handle = document.getElementById('handle');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const BW = 2.0, BH = 2.9, T = 0.09;          // board size in world units
const PX = 1024, PY = Math.round(PX * BH / BW); // texture size
const HOOK = 0.16;                            // slot centre, down from the top edge
const RED = '#d10c12', TRACE = '#a8080e', GOLD = '#f6c35c', SILK = '#fffaf5';
const FONT = '"Familjen Grotesk", "Helvetica Neue", Arial, sans-serif';

try { await document.fonts.load(`600 40px ${FONT}`); } catch (e) {}
const photo = new Image();
photo.src = 'img/me.webp';
try { await photo.decode(); } catch (e) {}

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
} catch (e) {
  hero.classList.add('no3d');
  throw e;
}
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;

const scene = new THREE.Scene();
const FOV = 24;
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);

/* ---------- studio light: a few softboxes baked into a reflection map ---------- */
{
  const s = new THREE.Scene();
  s.background = new THREE.Color(0xb4b4b6);
  const box = (x, y, z, w, h, v) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  box(-1.5, 2.2, 9, 9, 5, 1.5); box(-5, 5, 5, 4, 5, 5); box(6, 2, 4, 1.2, 8, 4); box(0, 8, 0, 8, 3, 3); box(0, -7, 3, 9, 3, .25); box(-7, -1, -2, 2, 8, 2);
  const p = new THREE.PMREMGenerator(renderer);
  scene.environment = p.fromScene(s, 0.03).texture;
  scene.environmentIntensity = 0.7;
}
const key = new THREE.DirectionalLight(0xffffff, 1.75);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.radius = 14;
key.shadow.blurSamples = 20;
key.shadow.bias = -0.0004;
scene.add(key, key.target);

const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.2 }));
wall.position.z = -0.55;
wall.receiveShadow = true;
scene.add(wall);

/* ---------- board artwork ---------- */
const tex = (c, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
};
function art(draw) {           // colour layer + metal layer, drawn together
  const a = document.createElement('canvas'), b = document.createElement('canvas');
  a.width = b.width = PX; a.height = b.height = PY;
  const c = a.getContext('2d'), m = b.getContext('2d');
  c.fillStyle = RED; c.fillRect(0, 0, PX, PY);
  m.fillStyle = 'rgb(0,96,0)'; m.fillRect(0, 0, PX, PY);   // green = roughness, blue = metalness
  const line = (pts, w = 7, col = TRACE) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); };
  const gold = path => { c.fillStyle = GOLD; m.fillStyle = 'rgb(0,60,255)'; for (const k of [c, m]) { k.beginPath(); path(k); k.fill('evenodd'); } };
  const via = (x, y, r = 11) => { gold(k => { k.arc(x, y, r, 0, 7); k.closePath(); k.moveTo(x + r * .45, y); k.arc(x, y, r * .45, 0, 7); }); c.fillStyle = '#3a0506'; c.beginPath(); c.arc(x, y, r * .45, 0, 7); c.fill(); };
  const pad = (x, y, w, h, r = 4) => gold(k => k.roundRect(x, y, w, h, r));
  const silk = (t, x, y, size, weight = 600, align = 'left') => { c.fillStyle = SILK; c.font = `${weight} ${size}px ${FONT}`; c.textAlign = align; c.letterSpacing = `${-size * .03}px`; c.fillText(t, x, y); };
  const box = (x, y, w, h, r = 6) => { c.strokeStyle = SILK; c.lineWidth = 4; c.beginPath(); c.roundRect(x, y, w, h, r); c.stroke(); };
  draw({ c, line, via, pad, silk, box, gold });
  return [tex(a), tex(b, false)];
}
const common = ({ via, gold }) => {
  for (const [x, y] of [[74, 74], [PX - 74, 74], [74, PY - 74], [PX - 74, PY - 74]]) via(x, y, 34);
  gold(k => { k.roundRect(PX / 2 - 150, HOOK / BH * PY - 44, 300, 88, 44); });
};
const front = art(o => {
  const { line, via, pad, silk, box } = o;
  // bus from the display down to the processor
  for (let i = 0; i < 9; i++) { const x = 250 + i * 22; line([[x, 900], [x, 960 + i * 7], [x + 70 + i * 4, 1030 + i * 11], [742, 1030 + i * 11]].map(([a, b], j) => j === 3 ? [742, 1030 + i * 11] : [a, b]), 6); }
  // LED column feeds
  for (let i = 0; i < 8; i++) { const y = 236 + i * 88; line([[760, y], [700 + 0, y]], 6); line([[868, y], [918 - i * 7, y + 30], [918 - i * 7, 990 + i * 6], [880 - i * 16, 1030]], 6); via(716, y, 9); }
  line([[512, 1392], [512, 1300], [600, 1230], [760, 1230]], 14);
  line([[130, 1400], [130, 1330], [60, 1260], [60, 960], [110, 910]], 8);
  line([[960, 130], [972, 160], [972, 1250], [900, 1330], [900, 1400]], 8);
  common(o);
  box(82, 182, 616, 736, 10);
  silk('Tanisha', 92, 1070, 128); silk('Srinivasan', 92, 1182, 128);
  silk('Physics and CS, USC', 96, 1262, 50, 500);
  for (let i = 0; i < 8; i++) { box(776, 212 + i * 88, 78, 48, 4); pad(764, 222 + i * 88, 14, 28, 2); pad(852, 222 + i * 88, 14, 28, 2); }
  for (let i = 0; i < 9; i++) { pad(742, 1024 + i * 20, 24, 11, 2); pad(934, 1024 + i * 20, 24, 11, 2); pad(762 + i * 20, 1002, 11, 24, 2); pad(762 + i * 20, 1196, 11, 24, 2); }
  for (let i = 0; i < 4; i++) { pad(176 + i * 58, 1370, 34, 66, 17); pad(668 + i * 58, 1370, 34, 66, 17); }
});
const back = art(o => {
  const { line, via, silk, pad } = o;
  const cx = PX / 2;
  for (let i = -14; i <= 14; i++) {        // one wide, quiet fan of traces
    const x = cx + i * 30; const y = 1440 - Math.abs(i) * 4;
    line([[x, 1010 + Math.abs(i) * 11], [x, 1180 + Math.abs(i) * 6], [cx + i * 16, 1330], [cx + i * 16, y]], 7);
    via(x, 1010 + Math.abs(i) * 11, 9);
  }
  common(o);
  silk('Hi, you', 92, 400, 150); silk('flipped it.', 92, 540, 150);
  silk('I’m looking for a summer 2027', 98, 690, 58, 500);
  silk('hardware internship.', 98, 758, 58, 500);
  silk('tanishas@usc.edu', 98, 866, 58, 500);
});

/* ---------- board ---------- */
const badge = new THREE.Group();   // origin sits at the hook
scene.add(badge);
const body = new THREE.Group();
body.position.y = -(BH / 2 - HOOK);
badge.add(body);

const outline = new THREE.Shape();
{
  const r = .13, w = BW / 2, h = BH / 2;
  outline.moveTo(-w + r, -h); outline.lineTo(w - r, -h); outline.absarc(w - r, -h + r, r, -Math.PI / 2, 0); outline.lineTo(w, h - r);
  outline.absarc(w - r, h - r, r, 0, Math.PI / 2); outline.lineTo(-w + r, h); outline.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI);
  outline.lineTo(-w, -h + r); outline.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
  const s = new THREE.Path(), sy = h - HOOK, sw = .21, sr = .052;
  s.absarc(-sw, sy, sr, Math.PI / 2, Math.PI * 1.5); s.lineTo(sw, sy - sr); s.absarc(sw, sy, sr, -Math.PI / 2, Math.PI / 2); s.lineTo(-sw, sy + sr);
  outline.holes.push(s);
}
const skin = ([map, mr], flip) => {
  const g = new THREE.ShapeGeometry(outline, 24), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / BW + .5, p.getY(i) / BH + .5);
  const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map, metalnessMap: mr, roughnessMap: mr, metalness: 1, roughness: 1, clearcoat: .35, clearcoatRoughness: .22 }));
  m.position.z = flip ? -T / 2 - .001 : T / 2 + .001;
  if (flip) m.rotation.y = Math.PI;
  m.receiveShadow = true;
  body.add(m);
};
skin(front, false); skin(back, true);
const core = new THREE.Mesh(new THREE.ExtrudeGeometry(outline, { depth: T, bevelEnabled: false, curveSegments: 24 }), new THREE.MeshStandardMaterial({ color: 0xd8c690, roughness: .7 }));
core.position.z = -T / 2; core.castShadow = true;
body.add(core);

/* ---------- parts, placed in texture pixels ---------- */
const X = x => (x / PX - .5) * BW, Y = y => (.5 - y / PY) * BH, S = v => v / PX * BW;
const mat = (color, roughness = .5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const BLACK = mat(0x17171a, .48), STEEL = mat(0xd9dadd, .24, 1), CERAMIC = mat(0xb98f62, .6), WHITE = mat(0xf6f4ef, .5);
function round(w, h, d, r, bevel = .008) {
  const s = new THREE.Shape(), a = w / 2 - bevel, b = h / 2 - bevel; r = Math.min(r, a, b);
  s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2);
  s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  return new THREE.ExtrudeGeometry(s, { depth: d - bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
}
function part(x, y, w, h, d, m, r = .01) {
  const p = new THREE.Mesh(round(S(w), S(h), d, r), m);
  p.position.set(X(x + w / 2), Y(y + h / 2), T / 2);
  p.castShadow = p.receiveShadow = true;
  body.add(p); return p;
}
// display with the portrait on it
part(92, 192, 596, 716, .06, BLACK, .03);
{
  const c = document.createElement('canvas'); c.width = 560; c.height = 680;
  const k = c.getContext('2d'), iw = photo.naturalWidth || 1, ih = photo.naturalHeight || 1, s = Math.max(560 / iw, 680 / ih);
  if (photo.naturalWidth) k.drawImage(photo, (560 - iw * s) / 2, (680 - ih * s) * .3, iw * s, ih * s);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(S(560), S(680)), new THREE.MeshBasicMaterial({ map: tex(c) }));
  scr.position.set(X(390), Y(550), T / 2 + .0695);
  const glass = new THREE.Mesh(scr.geometry, new THREE.MeshPhysicalMaterial({ transparent: true, opacity: .1, roughness: .06, clearcoat: 1, color: 0xffffff }));
  glass.position.copy(scr.position); glass.position.z += .002;
  body.add(scr, glass);
}
// processor
part(764, 1024, 172, 174, .075, BLACK, .01);
{
  const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d');
  k.fillStyle = '#a9a9ad'; k.font = `600 46px ${FONT}`; k.fillText('TS', 34, 150); k.font = `500 30px ${FONT}`; k.fillText('2029', 34, 190);
  k.beginPath(); k.arc(46, 46, 11, 0, 7); k.fill();
  const l = new THREE.Mesh(new THREE.PlaneGeometry(S(160), S(160)), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true }));
  l.position.set(X(850), Y(1111), T / 2 + .0845); body.add(l);
}
for (const [x, y, v] of [[708, 1010], [708, 1052], [708, 1180], [800, 1246, 1], [846, 1246, 1], [892, 1246, 1], [962, 1060], [962, 1110]]) {
  part(x, y, v ? 22 : 18, v ? 40 : 34, .034, CERAMIC, .003);
}
// USB-C on the bottom edge
const usb = part(430, 1376, 164, 116, .085, STEEL, .04); usb.material = STEEL;
// lights
const leds = [];
for (let i = 0; i < 8; i++) {
  part(782, 218 + i * 88, 66, 36, .03, WHITE, .006);
  const m = new THREE.MeshBasicMaterial({ color: 0xffe9c9 });
  const d = new THREE.Mesh(new THREE.CircleGeometry(S(13), 20), m);
  d.position.set(X(815), Y(236 + i * 88), T / 2 + .0395);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(S(230), S(230)), new THREE.MeshBasicMaterial({ map: glow(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.position.copy(d.position); g.position.z += .004;
  body.add(d, g); leds.push({ m, g: g.material, v: 0 });
}
function glow() {
  if (glow.t) return glow.t;
  const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'), r = k.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,214,140,1)'); r.addColorStop(.25, 'rgba(255,150,70,.45)'); r.addColorStop(1, 'rgba(255,90,40,0)');
  k.fillStyle = r; k.fillRect(0, 0, 128, 128); return glow.t = tex(c);
}

/* ---------- ring and cord ---------- */
const ring = new THREE.Mesh(new THREE.TorusGeometry(.12, .02, 14, 48), STEEL);
ring.rotation.y = Math.PI / 2; ring.castShadow = true; ring.position.y = .06;
badge.add(ring);
const CORD = mat(0x111113, .85);
const cords = [-1, 1].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), CORD); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });

/* ---------- layout ---------- */
let W = 1, H = 1, upp = .01, A = new THREE.Vector2(), L = 1, rest = new THREE.Vector2(), k = 1;
function size() {
  W = hero.clientWidth; H = hero.clientHeight;
  const phone = W < 720;
  const hpx = phone ? Math.min(H * .5, W * 1.06) : Math.min(H * .66, W * .4);
  upp = BH / hpx;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setSize(W, H, false);
  camera.aspect = W / H; camera.position.set(0, 0, (H * upp / 2) / Math.tan(FOV * Math.PI / 360)); camera.updateProjectionMatrix();
  const at = (px, py) => new THREE.Vector2((px - W / 2) * upp, (H / 2 - py) * upp);
  rest = at(W * (phone ? .61 : .835), H * (phone ? .26 : .115));
  A = at(W * (phone ? .61 : .835), -H * .42);
  L = A.distanceTo(rest);
  key.position.set(rest.x - 2.6, rest.y + 3.4, 7.5); key.target.position.set(rest.x, rest.y - 1.2, 0);
  const c = key.shadow.camera, r = 5.5; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.near = 1; c.far = 20; c.updateProjectionMatrix();
}
size();

/* ---------- motion ---------- */
const P = rest.clone(), V = new THREE.Vector2(), mid = new THREE.Vector2(), midV = new THREE.Vector2();
let th = 0, om = 0, yaw = 0, yv = 0, side = 0, tilt = 0, tiltT = 0, pitch = 0, pitchT = 0, drag = null, charge = 1, t = 0;
if (!still) { P.set(rest.x - 1.1, rest.y + 2.6); th = .5; yaw = -1.2; }
const G = 20;
function step(dt) {
  const vx = V.x, vy = V.y;
  if (drag) {
    const nx = P.x + (drag.x - P.x) * Math.min(1, dt * 22), ny = P.y + (drag.y - P.y) * Math.min(1, dt * 22);
    V.set((nx - P.x) / dt, (ny - P.y) / dt); P.set(nx, ny);
  } else {
    V.y -= G * dt; V.multiplyScalar(Math.exp(-.55 * dt)); P.addScaledVector(V, dt);
  }
  const dx = P.x - A.x, dy = P.y - A.y, d = Math.hypot(dx, dy), max = L * (drag ? 1.12 : 1);
  if (d > max) { const nx = dx / d, ny = dy / d, out = V.x * nx + V.y * ny; P.set(A.x + nx * max, A.y + ny * max); if (out > 0) { V.x -= nx * out * 1.12; V.y -= ny * out * 1.12; } }
  const ax = THREE.MathUtils.clamp((V.x - vx) / dt, -60, 60), l = 1.5;
  om += (-(G / l) * Math.sin(th) - ax / l * Math.cos(th)) * dt; om *= Math.exp(-1.5 * dt); th += om * dt;
  const want = side * Math.PI + tilt + THREE.MathUtils.clamp(V.x * .06, -.6, .6);
  yv += ((want - yaw) * 46 - yv * 7.5) * dt; yaw += yv * dt;
  tilt += (tiltT - tilt) * dt * 6; pitch += (pitchT - pitch) * dt * 6;
  const slack = Math.max(0, L - Math.hypot(P.x - A.x, P.y - A.y));
  const mx = (P.x + A.x) / 2, my = (P.y + A.y) / 2 - slack * .55;
  midV.x += ((mx - mid.x) * 90 - midV.x * 9) * dt; midV.y += ((my - mid.y) * 90 - midV.y * 9) * dt; mid.addScaledVector(midV, dt);
  charge = Math.min(1.4, charge * Math.exp(-.9 * dt) + (Math.abs(V.x) + Math.abs(om)) * .28 * dt);
}
mid.set((P.x + A.x) / 2, (P.y + A.y) / 2);

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function draw() {
  badge.position.set(P.x, P.y, 0);
  badge.rotation.set(pitch, 0, th, 'ZYX');
  body.rotation.y = yaw; ring.rotation.y = Math.PI / 2 + yaw * .25;
  const top = v3(P.x - Math.sin(th) * .17, P.y + Math.cos(th) * .17, 0);
  cords.forEach((c, i) => {
    const s = i ? 1 : -1;
    const q = new THREE.CatmullRomCurve3([v3(A.x + s * .95, A.y, 0), v3(mid.x + s * .42, mid.y, 0), v3(top.x + s * .035, top.y + .12, s * .02), v3(top.x + s * .012, top.y, 0)]);
    c.geometry.dispose(); c.geometry = new THREE.TubeGeometry(q, 48, .032, 10);
  });
  const on = [0xffe9c9, 0xfff6e4];
  leds.forEach((l, i) => {
    const wave = Math.max(0, Math.sin(t * 5.2 - i * .75)) ** 3, v = Math.min(1, .1 + charge * wave);
    l.g.opacity = v; l.m.color.setRGB(1, .62 + .36 * v, .42 + .5 * v);
  });
  // keep the invisible grab area on the board
  const c = Math.abs(Math.cos(yaw)), hh = BH / upp, ww = BW / upp * Math.max(.45, c);
  const cx = P.x + Math.sin(th) * (BH / 2 - HOOK), cy = P.y - Math.cos(th) * (BH / 2 - HOOK);
  handle.style.width = ww + 'px'; handle.style.height = hh + 'px';
  handle.style.transform = `translate(${cx / upp + W / 2 - ww / 2}px,${H / 2 - cy / upp - hh / 2}px) rotate(${-th}rad)`;
  renderer.render(scene, camera);
}

let last = 0, acc = 0, seen = true, raf = 0;
function frame(now) {
  raf = 0;
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now; acc += dt; t += dt;
  while (acc > 1 / 240) { step(1 / 240); acc -= 1 / 240; }
  draw();
  if (seen) raf = requestAnimationFrame(frame);
}
const go = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); });
io.observe(hero);
const ro = new ResizeObserver(() => { size(); if (!drag) { P.copy(rest); V.set(0, 0); } go(); });
ro.observe(hero);

/* ---------- hands ---------- */
const world = e => { const r = canvas.getBoundingClientRect(); return new THREE.Vector2((e.clientX - r.left - W / 2) * upp, (H / 2 - (e.clientY - r.top)) * upp); };
let moved = 0, off = new THREE.Vector2(), from = null;
const flip = () => { side += 1; charge = 1.4; };
handle.addEventListener('pointerdown', e => {
  handle.setPointerCapture(e.pointerId); const w = world(e);
  off.copy(P).sub(w); drag = P.clone(); from = w; moved = 0; handle.classList.add('held');
});
handle.addEventListener('pointermove', e => {
  if (!drag) return; const w = world(e); moved = Math.max(moved, w.distanceTo(from)); drag.copy(w).add(off);
});
const drop = e => { if (!drag) return; drag = null; handle.classList.remove('held'); if (e.type === 'pointerup' && moved < .07) flip(); };
handle.addEventListener('pointerup', drop); handle.addEventListener('pointercancel', drop);
handle.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
hero.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const w = world(e); tiltT = THREE.MathUtils.clamp((w.x - P.x) * .09, -.34, .34); pitchT = THREE.MathUtils.clamp((P.y - 1.3 - w.y) * .05, -.14, .14); });
hero.classList.add('ready');
