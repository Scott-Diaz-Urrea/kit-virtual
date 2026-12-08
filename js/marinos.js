// Figuras que se mueven solas (diseños propios): AN-01 MANTA RAYA y AN-02 TORTUGA
// MARINA. Cada una va sobre una roca con una varilla de acrílico y nada en su lugar
// para siempre: pose.animate() mueve alas, aletas, cola, cabeza y pasto marino en
// cada cuadro (en la portada, en el paso de pose y en la vitrina).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, egg, horn, soft, shade, smoothstep, rnd, defineKit } from './geo.js';
import { ribbon, leafWidth } from './plantas.js';

const V3 = THREE.Vector3;
const mergeAll = gs => mergeGeometries(gs.map(g => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); if (n.attributes.color) n.deleteAttribute('color'); return n; }));

// ---------- soporte común: roca, varilla y adornos ----------
function rockRaw(seed = 1) {
  const gs = [];
  const blobs = [[0, 0.32, 0, 0.75], [0.55, 0.22, 0.2, 0.45], [-0.5, 0.2, -0.15, 0.5], [0.15, 0.18, -0.55, 0.4], [-0.25, 0.16, 0.5, 0.38]];
  blobs.forEach(([x, y, z, r], i) => {
    const g = new THREE.DodecahedronGeometry(r, 1);
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const k = 1 + 0.12 * Math.sin(p.getX(j) * 7 + seed + i) * Math.cos(p.getZ(j) * 5); p.setXYZ(j, p.getX(j) * k, Math.max(-0.05, p.getY(j) * 0.62 * k), p.getZ(j) * k); }
    g.translate(x, y, z);
    g.computeVertexNormals();
    gs.push(shade(g.toNonIndexed(), (xx, yy) => 0.62 + 0.5 * smoothstep(0, 0.7, yy) + 0.06 * rnd(i + seed)));
  });
  return mergeGeometries(gs);
}
const rod = (h) => new THREE.CylinderGeometry(0.055, 0.07, h, 16).translate(0, 0.45 + h / 2, 0);
function coral(seed) {
  const gs = [];
  const base = [0.35, 0.5, 0.3];
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + seed, up = 0.3 + 0.25 * rnd(i + seed);
    const tip = [base[0] + 0.25 * Math.cos(a), base[1] + up, base[2] + 0.25 * Math.sin(a)];
    gs.push(horn([base, [(base[0] + tip[0]) / 2, base[1] + up * 0.6, (base[2] + tip[2]) / 2], tip], 0.045, 0.02, { tub: 10, rad: 8 }));
    gs.push(new THREE.SphereGeometry(0.03, 8, 6).translate(...tip));
  }
  return mergeAll(gs);
}
function starfish(c) {
  const pts = [];
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.07 : 0.2, a = i * PI / 5; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  const g = soft(pts, 0.03, { bevel: 0.025, segs: 2, curve: 4 });
  g.rotateX(-PI / 2); g.translate(...c);
  return shade(g, (x, y) => 0.8 + 0.4 * smoothstep(c[1], c[1] + 0.05, y));
}
const seagrassBlade = (h, lean, seed) => ribbon([[0, 0, 0], [lean * 0.3, h * 0.35, 0.02], [lean * 0.7, h * 0.7, -0.03], [lean, h, 0.02]], leafWidth(0.06, 0.4), { n: 20, up: [0, 0, 1], twist: 0.8 * (rnd(seed) - 0.5) });
const STAND_STEP = parts => ({ title: 'Roca y soporte', parts, text: 'La roca, sus adornos, el pasto marino y la varilla transparente donde va la figura.' });

// =====================================================================
// AN-01 MANTA RAYA
// =====================================================================
const SPAN = 2.4, MH = 2.5;
const zf = x => 0.95 - 1.45 * Math.pow(Math.min(1, Math.abs(x) / SPAN), 1.5);   // borde de ataque
const zb = x => -1.1 + 0.6 * Math.pow(Math.min(1, Math.abs(x) / SPAN), 0.6);     // borde de fuga
const thick = x => 0.05 + 0.3 * Math.pow(1 - Math.min(1, Math.abs(x) / SPAN), 2);
const dome = (x, z) => 0.06 * Math.pow(1 - Math.min(1, Math.abs(x) / SPAN), 2) * Math.cos(Math.min(1, Math.abs(z)) * 1.2) - 0.16 * Math.pow(Math.abs(x) / SPAN, 3);
// Tramo del cuerpo entre x = a y x = b (a < b, ambos con signo). layer: 'top' (lomo) o 'belly' (panza).
function mantaSeg(a, b, layer, hinge = 0) {
  const n = 16, front = [], back = [];
  for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; front.push([x, -zf(x)]); back.push([x, -zb(x)]); }
  back.reverse();
  if (Math.abs(Math.abs(b) - SPAN) < 1e-6) back.shift();
  if (Math.abs(Math.abs(a) - SPAN) < 1e-6) back.pop();
  const g = soft([...front, ...back], 0.1, { bevel: 0.03, segs: 2, curve: 6 });
  g.rotateX(-PI / 2);
  const p = g.attributes.position;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), u = (p.getY(i) - lo) / (hi - lo), th = thick(x), d = dome(x, z);
    p.setY(i, layer === 'top' ? d + u * th * 0.62 : d - (1 - u) * th * 0.38);
  }
  g.computeVertexNormals();
  shade(g, (x, y, z) => layer === 'top'
    ? 0.85 + 0.2 * smoothstep(-0.9, 0.6, z) - 0.15 * smoothstep(0.6, 1, Math.abs(x) / SPAN)
    : 0.95 - 0.25 * smoothstep(0.75, 1, Math.abs(x) / SPAN) - (Math.abs(x) < 0.55 && z > 0.05 && z < 0.6 && Math.abs(Math.sin(z * 26)) > 0.86 ? 0.35 : 0));
  g.translate(-hinge, 0, 0);
  return g;
}
const mantaJoints = {
  stand: [null, 0, 0, 0], body: ['stand', 0, MH, 0], tail: ['body', 0, 0, -1.05],
  w1L: ['body', 0.5, 0, 0], w2L: ['w1L', 0.9, 0, 0], w1R: ['body', -0.5, 0, 0], w2R: ['w1R', -0.9, 0, 0],
  sg1: ['stand', -0.45, 0.45, 0.35], sg2: ['stand', 0.2, 0.42, -0.45],
};
export const MANTA = defineKit({
  id: 'manta', code: 'AN-01', name: 'Manta raya', scale: '1/40', tagline: 'Océano', group: 'Figuras que se mueven',
  smooth: true, edgeAngle: 70, clear: [], glass: ['E'], matte: ['R'],
  boxColors: ['#06202e', '#1d4a6a', '#5ad8e6'],
  view: { target: [0, 2.0, 0], dist: 11, dir: [0.6, 0.45, 1] },
  shelfScale: 0.95, feet: ['stand'],
  joints: mantaJoints,
  pose: {
    controls: [
      { k: 'turn', label: 'Manta: girar', min: -3.14, max: 3.14 },
      { k: 'bank', label: 'Manta: ladear', min: -0.5, max: 0.5 },
      { k: 'pitch', label: 'Manta: subir / bajar la nariz', min: -0.35, max: 0.35 },
      { k: 'speed', label: 'Velocidad del aleteo', min: 0, max: 2 },
    ],
    presets: { Nadando: { speed: 1 }, Planeando: { speed: 0.35, pitch: -0.1 }, Giro: { speed: 1.2, bank: 0.35, turn: 0.6 }, Quieta: { speed: 0 } },
    preview: 'Nadando',
    apply(J, p) {
      J.body.position.y = MH;
      J.body.rotation.set(+p.pitch || 0, +p.turn || 0, +p.bank || 0);
      for (const k of ['w1L', 'w2L', 'w1R', 'w2R', 'tail', 'sg1', 'sg2']) J[k].rotation.set(0, 0, 0);
    },
    animate(J, t, p) {
      const sp = p.speed === undefined ? 1 : +p.speed, w = 1.6 * sp, ph = t * w;
      const A = 0.3 * Math.min(1, sp + 0.15);
      J.w1L.rotation.z = A * Math.sin(ph);
      J.w2L.rotation.z = A * 1.4 * Math.sin(ph - 0.9);
      J.w1R.rotation.z = -J.w1L.rotation.z;
      J.w2R.rotation.z = -J.w2L.rotation.z;
      J.tail.rotation.y = 0.22 * Math.sin(ph * 0.5 - 1.6);
      J.body.position.y = MH + 0.12 * Math.sin(t * 0.8) - 0.05 * Math.sin(ph);
      J.body.rotation.x += 0.05 * Math.sin(t * 0.8 + 1);
      J.body.rotation.z += 0.05 * Math.sin(t * 0.45);
      J.sg1.rotation.z = 0.18 * Math.sin(t * 0.9);
      J.sg2.rotation.z = 0.15 * Math.sin(t * 0.9 + 1.3);
    },
  },
  variants: {
    oceanica:  { name: 'Oceánica',  A: 0x1d2a38, C: 0xf2f2ee, D: 0x111418, E: 0xd6f0ff, R: 0x6a6a72, K: 0xff7a5a, S: 0x3f9a6a, W: 0xeaeae4 },
    arrecife:  { name: 'Arrecife',  A: 0x2a5a8a, C: 0xf6f6f0, D: 0x0f1a28, E: 0xd6f0ff, R: 0xb8a48a, K: 0xff5aa0, S: 0x5ab87a, W: 0xffe08a },
    medianoche:{ name: 'Medianoche', A: 0x101014, C: 0x3a3a44, D: 0x000000, E: 0xd6f0ff, R: 0x3a3a44, K: 0x5ad8e6, S: 0x2f6a5a, W: 0x5ad8e6 },
  },
  runners: { A: 'Lomo', C: 'Panza', D: 'Ojos y aletas', W: 'Manchas', E: 'Varilla', R: 'Roca', K: 'Coral y estrella', S: 'Pasto marino' },
  steps: [
    STAND_STEP(['R1', 'K1', 'K2', 'S1', 'S2', 'E1']),
    { title: 'Cuerpo', parts: ['C1', 'A1', 'W1', 'D1'], text: 'La panza blanca va primero; encima el lomo, las manchas de los hombros y los ojos.' },
    { title: 'Alas', parts: ['C2', 'C3', 'A2', 'A3', 'C4', 'C5', 'A4', 'A5'], text: 'Cada ala tiene dos tramos (el de adentro y la punta) y cada tramo va en dos capas: panza y lomo. Las bisagras hacen que aleteen.' },
    { title: 'Cabeza y cola', parts: ['D2', 'D3', 'D4', 'D5'], text: 'Las dos aletas cefálicas enrolladas al frente, la aleta dorsal y la cola larga.' },
  ],
  parts(part, pair) {
    // soporte
    part({ id: 'R1', runner: 'R', name: 'Roca', joint: 'stand', gates: 3, build(a) { a(rockRaw(2)); } });
    part({ id: 'K1', runner: 'K', name: 'Coral', joint: 'stand', req: 'R1', gates: 1, build(a) { a(coral(1)); } });
    part({ id: 'K2', runner: 'K', name: 'Estrella de mar', joint: 'stand', req: 'R1', gates: 1, build(a) { a(starfish([-0.25, 0.52, 0.48])); } });
    part({ id: 'S1', runner: 'S', name: 'Pasto marino (izq.)', joint: 'sg1', req: 'R1', gates: 1, double: true, build(a) { a(mergeAll([0, 1, 2].map(i => seagrassBlade(0.7 + 0.3 * rnd(i), 0.15 * (i - 1), i).translate(0.06 * i, 0, 0.03 * i)))); } });
    part({ id: 'S2', runner: 'S', name: 'Pasto marino (der.)', joint: 'sg2', req: 'R1', gates: 1, double: true, build(a) { a(mergeAll([0, 1].map(i => seagrassBlade(0.6 + 0.3 * rnd(i + 5), 0.2 * (i - 0.5), i + 5).translate(0.06 * i, 0, 0)))); } });
    part({ id: 'E1', runner: 'E', name: 'Varilla', joint: 'stand', req: 'R1', gates: 1, build(a) { a(rod(MH - 0.55)); } });
    // cuerpo
    part({ id: 'C1', runner: 'C', name: 'Panza del cuerpo', joint: 'body', req: 'E1', gates: 2, build(a) { a(mantaSeg(-0.55, 0.55, 'belly')); } });
    part({ id: 'A1', runner: 'A', name: 'Lomo del cuerpo', joint: 'body', req: 'C1', gates: 2, build(a) { a(mantaSeg(-0.55, 0.55, 'top')); } });
    part({ id: 'W1', runner: 'W', name: 'Manchas de los hombros', joint: 'body', req: 'A1', gates: 1, build(a) {
      for (const s of [1, -1]) {
        const g = soft([[0.18, 0.02], [0.46, 0.14], [0.56, 0.08], [0.34, -0.06]].map(([x, z]) => [s * x, -z]), 0.01, { bevel: 0.006, segs: 1, curve: 10 });
        g.rotateX(-PI / 2);
        const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + dome(p.getX(i), p.getZ(i)) + thick(p.getX(i)) * 0.62 + 0.012);
        g.computeVertexNormals();
        a(g, [0, 0, -0.2]);
      }
    } });
    part({ id: 'D1', runner: 'D', name: 'Ojos', joint: 'body', req: 'A1', gates: 1, build(a) { for (const s of [1, -1]) a(egg(0.055, 1, 1, 1.2, 14), [s * 0.52, 0.06, 0.72]); } });
    // alas: tramo interior (bisagra en x = ±0.5) y punta (bisagra en x = ±1.4)
    const wing = (lay, inner, s) => inner ? mantaSeg(s > 0 ? 0.5 : -1.45, s > 0 ? 1.45 : -0.5, lay, s * 0.5) : mantaSeg(s > 0 ? 1.4 : -SPAN, s > 0 ? SPAN : -1.4, lay, s * 1.4);
    pair(['C2', 'C3'], { runner: 'C', name: 'Panza del ala', joint: 'w1', req: ['C1', 'C1'], gates: 2, build(a, s) { a(wing('belly', true, s)); } });
    pair(['A2', 'A3'], { runner: 'A', name: 'Lomo del ala', joint: 'w1', req: ['C2', 'C3'], gates: 2, build(a, s) { a(wing('top', true, s)); } });
    pair(['C4', 'C5'], { runner: 'C', name: 'Panza de la punta del ala', joint: 'w2', req: ['C2', 'C3'], gates: 1, build(a, s) { a(wing('belly', false, s)); } });
    pair(['A4', 'A5'], { runner: 'A', name: 'Lomo de la punta del ala', joint: 'w2', req: ['C4', 'C5'], gates: 1, build(a, s) { a(wing('top', false, s)); } });
    pair(['D2', 'D3'], { runner: 'D', name: 'Aleta cefálica', joint: 'body', req: ['A1', 'A1'], gates: 1, build(a, s) {
      a(horn([[s * 0.4, 0.02, 0.85], [s * 0.46, 0.02, 1.15], [s * 0.38, -0.06, 1.32], [s * 0.3, -0.1, 1.22]], 0.07, 0.03, { tub: 16, rad: 10 }));
    } });
    part({ id: 'D4', runner: 'D', name: 'Aleta dorsal', joint: 'body', req: 'A1', gates: 1, build(a) {
      const g = soft([[0, 0], [0.32, 0], [0.05, 0.16]], 0.03, { bevel: 0.012, segs: 2, curve: 8 });
      g.rotateY(PI / 2); a(g, [0, thick(0) * 0.62 + dome(0, -0.8) - 0.02, -0.62]);
    } });
    part({ id: 'D5', runner: 'D', name: 'Cola', joint: 'tail', req: 'A1', gates: 1, build(a) { a(horn([[0, 0.04, 0.05], [0, 0.06, -0.8], [0, 0.03, -1.7], [0, 0.0, -2.5]], 0.06, 0.012, { tub: 24, rad: 8 })); } });
  },
});

// =====================================================================
// AN-02 TORTUGA MARINA
// =====================================================================
const TH = 2.35, SX = 0.95, SY = 0.42, SZ = 1.2;
const shellY = (x, z) => SY * Math.sqrt(Math.max(0, 1 - (x / SX) ** 2 - (z / SZ) ** 2));
// Escudo del caparazón: polígono (x, z) subdividido y apoyado sobre el domo.
function scute(poly, lift = 0.018) {
  const ring = [];
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; for (let k = 0; k < 5; k++) ring.push([p[0] + (q[0] - p[0]) * k / 5, p[1] + (q[1] - p[1]) * k / 5]); });
  const c = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]);
  const pos = [], idx = [], rings = 4;
  const put = (x, z, k) => pos.push(x, shellY(x, z) + lift + 0.02 * (1 - k), z);
  put(c[0], c[1], 0);
  for (let r = 1; r <= rings; r++) { const k = r / rings; for (const [x, z] of ring) put(c[0] + (x - c[0]) * k * 0.9, c[1] + (z - c[1]) * k * 0.9, k); }
  const N = ring.length;
  for (let i = 0; i < N; i++) idx.push(0, 1 + (i + 1) % N, 1 + i);
  for (let r = 1; r < rings; r++) for (let i = 0; i < N; i++) {
    const a = 1 + (r - 1) * N + i, b = 1 + (r - 1) * N + (i + 1) % N, c2 = 1 + r * N + (i + 1) % N, d = 1 + r * N + i;
    idx.push(a, b, c2, a, c2, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return shade(g, (x, y, z) => 0.7 + 0.45 * (1 - Math.min(1, Math.hypot(x - c[0], z - c[1]) / 0.32)) + 0.06 * Math.sin(x * 40) * Math.sin(z * 40));
}
const hex = (cx, cz, rx, rz) => Array.from({ length: 6 }, (_, i) => [cx + rx * Math.cos(i * PI / 3 + PI / 6), cz + rz * Math.sin(i * PI / 3 + PI / 6)]);
function flipper(len, wid, s, scales = true) {
  const pts = [[0, 0.12], [len * 0.35, 0.16], [len * 0.75, 0.0], [len, -wid * 0.9], [len * 0.82, -wid * 0.75], [len * 0.4, -wid * 0.55], [0.05, -0.18]];
  const g = soft(pts.map(([x, z]) => [s * x, z]), 0.06, { bevel: 0.03, segs: 2, curve: 14 });
  g.rotateX(-PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)) / len; p.setY(i, p.getY(i) * (1 - 0.6 * x) - 0.06 * x * x); }
  g.computeVertexNormals();
  return shade(g, (x, y, z) => 0.85 + (scales ? 0.18 * Math.sign(Math.sin(x * 22) * Math.sin(z * 22)) * 0.5 : 0) + 0.1 * smoothstep(-0.05, 0.03, y));
}
const turtleJoints = {
  stand: [null, 0, 0, 0], body: ['stand', 0, TH, 0], head: ['body', 0, 0.05, 1.15],
  fL: ['body', 0.72, 0.0, 0.5], fR: ['body', -0.72, 0.0, 0.5], bL: ['body', 0.5, -0.02, -0.9], bR: ['body', -0.5, -0.02, -0.9],
  sg1: ['stand', -0.5, 0.45, 0.3], sg2: ['stand', 0.35, 0.42, -0.4],
};
export const TORTUGA = defineKit({
  id: 'tortuga', code: 'AN-02', name: 'Tortuga marina', scale: '1/12', tagline: 'Océano', group: 'Figuras que se mueven',
  smooth: true, edgeAngle: 70, clear: [], glass: ['E'], matte: ['R'],
  boxColors: ['#062a26', '#3a7a4a', '#ffd27a'],
  view: { target: [0, 1.9, 0], dist: 10, dir: [0.7, 0.45, 1] },
  shelfScale: 1.05, feet: ['stand'],
  joints: turtleJoints,
  pose: {
    controls: [
      { k: 'turn', label: 'Tortuga: girar', min: -3.14, max: 3.14 },
      { k: 'pitch', label: 'Tortuga: subir / bajar', min: -0.35, max: 0.35 },
      { k: 'head', label: 'Cabeza: mirar al lado', min: -0.6, max: 0.6 },
      { k: 'speed', label: 'Velocidad del nado', min: 0, max: 2 },
    ],
    presets: { Nadando: { speed: 1 }, Subiendo: { speed: 1.2, pitch: -0.25 }, Curiosa: { speed: 0.5, head: 0.45 }, Quieta: { speed: 0 } },
    preview: 'Nadando',
    apply(J, p) {
      J.body.position.y = TH;
      J.body.rotation.set(+p.pitch || 0, +p.turn || 0, 0);
      J.head.rotation.set(0, +p.head || 0, 0);
      J.fL.rotation.set(0, 0.35, 0.1); J.fR.rotation.set(0, -0.35, -0.1);
      J.bL.rotation.set(0, -0.5, 0); J.bR.rotation.set(0, 0.5, 0);
      J.sg1.rotation.set(0, 0, 0); J.sg2.rotation.set(0, 0, 0);
    },
    animate(J, t, p) {
      const sp = p.speed === undefined ? 1 : +p.speed, ph = t * 1.15 * sp;
      const A = Math.min(1, sp + 0.1);
      const flap = Math.sin(ph), feather = Math.cos(ph);
      J.fL.rotation.z = 0.1 + 0.55 * A * flap; J.fR.rotation.z = -J.fL.rotation.z;
      J.fL.rotation.x = 0.35 * A * feather; J.fR.rotation.x = J.fL.rotation.x;
      J.bL.rotation.y = -0.5 + 0.25 * A * Math.sin(ph + 1.2); J.bR.rotation.y = -J.bL.rotation.y;
      J.head.rotation.y += 0.12 * Math.sin(t * 0.45);
      J.head.rotation.x = 0.06 * Math.sin(t * 0.7 + 0.5);
      J.body.position.y = TH + 0.1 * Math.sin(t * 0.7) - 0.04 * A * flap;
      J.body.rotation.z = 0.04 * Math.sin(t * 0.5);
      J.body.rotation.x += 0.04 * A * Math.sin(ph + 0.5);
      J.sg1.rotation.z = 0.16 * Math.sin(t * 0.9);
      J.sg2.rotation.z = 0.14 * Math.sin(t * 0.9 + 1.4);
    },
  },
  variants: {
    verde:  { name: 'Verde',  A: 0x6a4a2a, C: 0xe8d6a0, D: 0x4a7a5a, B: 0x3a2818, E: 0xd6f0ff, R: 0x7a7468, K: 0xff8a4a, S: 0x3f9a6a, J: 0x111111 },
    carey:  { name: 'Carey',  A: 0xb8742a, C: 0xf2e4b8, D: 0x8a6a4a, B: 0x4a2a12, E: 0xd6f0ff, R: 0xc2b090, K: 0xff5a7a, S: 0x5ab87a, J: 0x111111 },
    laud:   { name: 'Laúd',   A: 0x2a2e36, C: 0xc8ccd4, D: 0x3a3e48, B: 0x14161a, E: 0xd6f0ff, R: 0x4a4a52, K: 0x5ad8e6, S: 0x2f6a5a, J: 0x000000 },
  },
  runners: { A: 'Escudos', B: 'Caparazón', C: 'Peto', D: 'Piel', J: 'Ojos', E: 'Varilla', R: 'Roca', K: 'Coral y estrella', S: 'Pasto marino' },
  steps: [
    STAND_STEP(['R1', 'K1', 'K2', 'S1', 'S2', 'E1']),
    { title: 'Caparazón', parts: ['C1', 'B1', 'B2', 'A1', 'A2', 'A3'], text: 'El peto de abajo, el caparazón, su borde, y encima los escudos: la fila central y los laterales de cada lado.' },
    { title: 'Cabeza', parts: ['D1', 'D2', 'J1'], text: 'El cuello, la cabeza con su pico y los ojos.' },
    { title: 'Aletas', parts: ['D3', 'D4', 'D5', 'D6'], text: 'Las aletas delanteras (largas, para nadar) y las traseras (cortas, para dirigir). Todas tienen bisagra.' },
  ],
  parts(part, pair) {
    part({ id: 'R1', runner: 'R', name: 'Roca', joint: 'stand', gates: 3, build(a) { a(rockRaw(5)); } });
    part({ id: 'K1', runner: 'K', name: 'Coral', joint: 'stand', req: 'R1', gates: 1, build(a) { a(coral(4)); } });
    part({ id: 'K2', runner: 'K', name: 'Estrella de mar', joint: 'stand', req: 'R1', gates: 1, build(a) { a(starfish([0.42, 0.5, 0.45])); } });
    part({ id: 'S1', runner: 'S', name: 'Pasto marino (izq.)', joint: 'sg1', req: 'R1', gates: 1, double: true, build(a) { a(mergeAll([0, 1, 2].map(i => seagrassBlade(0.75 + 0.3 * rnd(i + 2), 0.15 * (i - 1), i + 2).translate(0.06 * i, 0, 0.03 * i)))); } });
    part({ id: 'S2', runner: 'S', name: 'Pasto marino (der.)', joint: 'sg2', req: 'R1', gates: 1, double: true, build(a) { a(mergeAll([0, 1].map(i => seagrassBlade(0.65 + 0.3 * rnd(i + 9), 0.2 * (i - 0.5), i + 9).translate(0.06 * i, 0, 0)))); } });
    part({ id: 'E1', runner: 'E', name: 'Varilla', joint: 'stand', req: 'R1', gates: 1, build(a) { a(rod(TH - 0.6)); } });
    part({ id: 'C1', runner: 'C', name: 'Peto', joint: 'body', req: 'E1', gates: 2, build(a) {
      const g = new THREE.SphereGeometry(1, 40, 14, 0, PI * 2, PI / 2, PI / 2); g.scale(SX * 0.92, 0.16, SZ * 0.9); g.deleteAttribute('uv');
      a(shade(g, (x, y, z) => 0.85 + 0.15 * Math.sign(Math.sin(z * 9)) * 0.4));
    } });
    part({ id: 'B1', runner: 'B', name: 'Caparazón', joint: 'body', req: 'C1', gates: 3, build(a) {
      const g = new THREE.SphereGeometry(1, 48, 18, 0, PI * 2, 0, PI / 2); g.scale(SX, SY, SZ); g.deleteAttribute('uv');
      a(g);
    } });
    part({ id: 'B2', runner: 'B', name: 'Borde del caparazón', joint: 'body', req: 'B1', gates: 2, build(a) {
      const g = new THREE.TorusGeometry(1, 0.055, 8, 64); g.rotateX(PI / 2); g.scale(SX, 1, SZ); g.deleteAttribute('uv');
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const ang = Math.atan2(p.getZ(i), p.getX(i)); p.setY(i, p.getY(i) + 0.012 * Math.sign(Math.sin(ang * 22))); }
      g.computeVertexNormals();
      a(g);
    } });
    part({ id: 'A1', runner: 'A', name: 'Escudos centrales', joint: 'body', req: 'B1', gates: 2, build(a) {
      a(mergeAll([0.78, 0.38, 0, -0.38, -0.76].map((z, i) => scute(hex(0, z, i === 0 || i === 4 ? 0.24 : 0.28, 0.23)))));
    } });
    pair(['A2', 'A3'], { runner: 'A', name: 'Escudos laterales', joint: 'body', req: ['A1', 'A1'], gates: 2, build(a, s) {
      a(mergeAll([0.58, 0.2, -0.2, -0.58].map(z => scute(hex(s * 0.52, z * 1.05, 0.25, 0.22)))));
    } });
    part({ id: 'D1', runner: 'D', name: 'Cuello', joint: 'head', req: 'B1', gates: 1, build(a) { a(egg(0.2, 1, 0.75, 1.4, 20), [0, -0.02, -0.18]); } });
    part({ id: 'D2', runner: 'D', name: 'Cabeza', joint: 'head', req: 'D1', gates: 2, build(a) {
      a(shade(egg(0.24, 1, 0.82, 1.25, 28), (x, y, z) => 0.82 + 0.22 * Math.sign(Math.sin(x * 30) * Math.sin(z * 30)) * 0.4 + 0.1 * smoothstep(-0.1, 0.15, y)), [0, 0.04, 0.2]);
      const beak = new THREE.ConeGeometry(0.1, 0.2, 14); beak.rotateX(PI / 2); beak.scale(1, 0.7, 1);
      a(beak, [0, -0.01, 0.5]);
    } });
    part({ id: 'J1', runner: 'J', name: 'Ojos', joint: 'head', req: 'D2', gates: 1, build(a) { for (const s of [1, -1]) a(egg(0.04, 1, 1, 0.8, 12), [s * 0.17, 0.09, 0.32]); } });
    pair(['D3', 'D4'], { runner: 'D', name: 'Aleta delantera', joint: 'f', req: ['B2', 'B2'], gates: 2, build(a, s) { a(flipper(1.45, 0.42, s)); } });
    pair(['D5', 'D6'], { runner: 'D', name: 'Aleta trasera', joint: 'b', req: ['B2', 'B2'], gates: 1, build(a, s) { a(flipper(0.55, 0.3, s, true)); } });
  },
});
