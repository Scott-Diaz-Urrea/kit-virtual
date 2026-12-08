// Kits de flores en distintas presentaciones (diseños propios):
//  FL-02 Tulipanes en florero de vidrio, FL-03 Ramo de rosas envuelto en papel y
//  FL-04 Jardinera de madera con margaritas (con regadera y mariposa).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, egg, horn, soft, smooth, shade, smoothstep, rnd, defineKit } from './geo.js';
import { cupPetal, ribbon, leafWidth, rose, daisyPetals, dots } from './plantas.js';

const V3 = THREE.Vector3;
const lathed = (prof, seg = 48, n = 30) => { const g = new THREE.LatheGeometry(smooth(prof, n).map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg); g.deleteAttribute('uv'); g.computeVertexNormals(); return g; };
// Orientación de una articulación para que su +y apunte en la dirección d.
const aim = d => new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), new V3(...d).normalize()));
const mergeAll = gs => mergeGeometries(gs.map(g => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); if (n.attributes.color) n.deleteAttribute('color'); return n; }));
function bow(c, r = 0.16, s = 1) { // moño: dos lazos y dos colas
  const [x, y, z] = c, gs = [];
  for (const k of [1, -1]) {
    gs.push(ribbon([[x, y, z], [x + k * r * 0.6, y + r * 0.5, z + 0.05], [x + k * r * 1.3, y + r * 0.2, z + 0.06], [x + k * r * 1.1, y - r * 0.25, z + 0.04], [x + k * 0.03, y, z + 0.01]], 0.06, { n: 20, up: [0, 0, 1] }));
    gs.push(ribbon([[x, y, z], [x + k * r * 0.4, y - r * 0.8, z + 0.05], [x + k * r * 0.7, y - r * 1.9 * s, z + 0.03]], t => 0.05 * (1 - 0.3 * t), { n: 14, up: [0, 0, 1] }));
  }
  gs.push(new THREE.SphereGeometry(0.05, 10, 8).translate(x, y, z + 0.02));
  return mergeAll(gs);
}

// =====================================================================
// FL-02 TULIPANES EN FLORERO
// =====================================================================
const TIPS = [[0.02, 3.95, 0.12], [0.72, 3.55, 0.32], [-0.68, 3.6, 0.2], [0.36, 3.32, -0.62], [-0.42, 3.28, -0.55]];
function tulipStem(i) {
  const [tx, ty, tz] = TIPS[i], bx = tx * 0.25, bz = tz * 0.25;
  return [[bx, 0.2, bz], [bx * 1.2, 1.1, bz * 1.2], [tx * 0.35, 2.1, tz * 0.35], [tx * 0.8, ty - 0.7, tz * 0.8], [tx, ty, tz]];
}
const tulipCurve = i => new THREE.CatmullRomCurve3(tulipStem(i).map(p => new V3(...p)));
const tulipJoints = { vase: [null, 0, 0, 0] };
TIPS.forEach((t, i) => { tulipJoints['t' + (i + 1)] = ['vase', ...t]; });
const tulipAim = TIPS.map((t, i) => tulipCurve(i).getTangent(1).toArray());
const VASE = [[0, 0], [0.62, 0], [0.7, 0.08], [0.84, 0.7], [0.86, 1.05], [0.7, 1.6], [0.55, 2.0], [0.56, 2.2], [0.68, 2.36], [0.7, 2.4]];
function vaseGeo() {
  const out = smooth(VASE, 40);
  const inner = smooth(VASE.slice(1).map(([r, y]) => [Math.max(0, r - 0.06), Math.max(0.1, y)]), 40).reverse();
  const g = new THREE.LatheGeometry([...out, [0.64, 2.42], ...inner, [0, 0.1]].map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), 56);
  g.deleteAttribute('uv'); g.computeVertexNormals();
  return g;
}
export const TULIPANES = defineKit({
  id: 'tulipanes', code: 'FL-02', name: 'Tulipanes en florero', scale: '1/4', tagline: 'Jardín', group: 'Flores',
  smooth: true, edgeAngle: 70, clear: [], glass: ['D', 'W', 'M'],
  boxColors: ['#2a1030', '#ff4f7a', '#ffd24a'],
  view: { target: [0, 2.2, 0], dist: 10, dir: [0.4, 0.2, 1] },
  shelfScale: 1.35, feet: ['vase'],
  joints: tulipJoints,
  pose: {
    controls: [
      { k: 'turn', label: 'Florero: girar', min: -3.14, max: 3.14 },
      { k: 'nod', label: 'Flores: inclinar', min: -0.3, max: 0.5 },
    ],
    presets: { Normal: {}, Mustias: { nod: 0.45 }, 'Al sol': { nod: -0.25 } },
    preview: 'Normal',
    apply(J, p) {
      J.vase.rotation.set(0, +p.turn || 0, 0);
      TIPS.forEach((t, i) => {
        const e = aim(tulipAim[i]);
        const j = J['t' + (i + 1)];
        j.rotation.copy(e);
        j.rotateOnAxis(new V3(1, 0, 0), (+p.nod || 0) * (0.6 + 0.2 * i));
      });
    },
  },
  variants: {
    primavera: { name: 'Primavera', A: 0xff4f7a, C: 0xffd24a, D: 0xd6eef5, S: 0x3f8f3a, W: 0xbfe6ff, M: 0x7ac0ff, R: 0xf4f1ea },
    atardecer: { name: 'Atardecer', A: 0xff7a1a, C: 0xd8202a, D: 0xd6eef5, S: 0x2f7a3a, W: 0xbfe6ff, M: 0xffb84a, R: 0x2a2a2a },
    lila:      { name: 'Lila',      A: 0xb07ae6, C: 0xffffff, D: 0xd6eef5, S: 0x4a9a4a, W: 0xbfe6ff, M: 0xd9b8ff, R: 0x6a3aa0 },
  },
  runners: { A: 'Tulipanes', C: 'Tulipanes (segundo color)', D: 'Florero', S: 'Tallos y hojas', W: 'Agua', M: 'Bolitas de vidrio', R: 'Cinta' },
  steps: [
    { title: 'Florero', parts: ['D1', 'M1', 'W1'], text: 'El florero de vidrio, las bolitas del fondo y el agua.' },
    { title: 'Tallos y hojas', parts: ['S1', 'S2', 'S3', 'S4', 'S5', 'L1', 'L2', 'L3', 'L4', 'L5'], text: 'Mete los cinco tallos por la boca del florero y encaja una hoja larga a cada uno.' },
    { title: 'Tulipanes', parts: ['P1', 'P2', 'P3', 'P4', 'P5', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5'], text: 'Cada flor lleva tres pétalos interiores y, encima, tres exteriores que los abrazan.' },
    { title: 'Cinta', parts: ['R1', 'R2'], text: 'Una cinta alrededor del cuello del florero y su moño.' },
  ],
  parts(part) {
    part({ id: 'D1', runner: 'D', name: 'Florero', joint: 'vase', gates: 3, double: true, build(a) { a(vaseGeo()); } });
    part({ id: 'M1', runner: 'M', name: 'Bolitas de vidrio', joint: 'vase', req: 'D1', gates: 1, build(a) {
      const gs = [];
      for (let i = 0; i < 14; i++) { const r = 0.5 * Math.sqrt(rnd(i * 3)), t = rnd(i * 7) * PI * 2; gs.push(new THREE.SphereGeometry(0.11, 14, 10).translate(r * Math.cos(t), 0.2 + 0.08 * (i % 3), r * Math.sin(t))); }
      a(mergeAll(gs));
    } });
    part({ id: 'W1', runner: 'W', name: 'Agua', joint: 'vase', req: 'M1', gates: 1, build(a) { a(lathed([[0, 0.12], [0.6, 0.12], [0.74, 0.7], [0.78, 1.05], [0.74, 1.3], [0, 1.3]])); } });
    TIPS.forEach((t, i) => {
      const n = i + 1, outward = new V3(t[0], 0, t[2] + 0.001).normalize();
      part({ id: 'S' + n, runner: 'S', name: `Tallo ${n}`, joint: 'vase', req: 'D1', gates: 1, build(a) { a(horn(tulipStem(i), 0.05, 0.04, { tub: 40, rad: 10 })); } });
      part({ id: 'L' + n, runner: 'S', name: `Hoja ${n}`, joint: 'vase', req: 'S' + n, gates: 1, double: true, build(a) {
        const o = outward.clone().applyAxisAngle(new V3(0, 1, 0), 0.6 * (n % 2 ? 1 : -1));
        const p0 = [t[0] * 0.3, 2.15, t[2] * 0.3];
        const L = 1.1 + 0.25 * rnd(n);
        a(shade(ribbon([p0, [p0[0] + o.x * 0.25, 2.8, p0[2] + o.z * 0.25], [p0[0] + o.x * 0.6 * L, 3.2, p0[2] + o.z * 0.6 * L], [p0[0] + o.x * 1.05 * L, 2.85, p0[2] + o.z * 1.05 * L]], leafWidth(0.2), { n: 30, up: o.toArray(), fold: 0.3 }), (x, y) => 0.8 + 0.25 * smoothstep(2.1, 3.3, y)));
      } });
      const R = n % 2 ? 'A' : 'C';
      part({ id: 'P' + n, runner: R, name: `Pétalos interiores ${n}`, joint: 't' + n, req: 'S' + n, gates: 1, double: true, build(a) {
        for (let k = 0; k < 3; k++) a(cupPetal(0.22, 1.5, k * 2 * PI / 3 + PI / 3, 2.3, 0.28));
        a(egg(0.05, 1, 1.5, 1), [0, 0.12, 0]);
      } });
      part({ id: 'Q' + n, runner: R, name: `Pétalos exteriores ${n}`, joint: 't' + n, req: 'P' + n, gates: 2, double: true, build(a) {
        for (let k = 0; k < 3; k++) a(cupPetal(0.26, 1.45, k * 2 * PI / 3, 2.4, 0.3));
      } });
    });
    part({ id: 'R1', runner: 'R', name: 'Cinta', joint: 'vase', req: 'D1', gates: 1, build(a) { a(new THREE.TorusGeometry(0.575, 0.035, 8, 64), [0, 2.08, 0], [PI / 2, 0, 0]); } });
    part({ id: 'R2', runner: 'R', name: 'Moño', joint: 'vase', req: 'R1', gates: 1, double: true, build(a) { a(bow([0, 2.08, 0.6])); } });
  },
});

// =====================================================================
// FL-03 RAMO DE ROSAS
// =====================================================================
const BQ = 0.35; // altura del ramo sobre el soporte
const ROSES = [[0, 3.8, 0.08], [0.58, 3.55, 0.3], [-0.56, 3.58, 0.34], [0.24, 3.5, -0.52], [-0.4, 3.46, -0.46], [0.72, 3.28, -0.24], [-0.74, 3.26, -0.06]];
const roseDir = p => new V3(p[0], p[1] - 2.7, p[2]).normalize().toArray();
const roseJoints = { stand: [null, 0, 0, 0], bq: ['stand', 0, BQ, 0] };
ROSES.forEach((p, i) => { roseJoints['r' + (i + 1)] = ['bq', ...p]; });
function wrapSheet(r0, r1, h0, h1, open, wav, seed) {
  const L = new THREE.LatheGeometry(smooth([[r0, h0], [(r0 * 0.4 + r1 * 0.6), h0 + (h1 - h0) * 0.6], [r1, h1]], 12).map(([r, y]) => new THREE.Vector2(r, y)), 56, PI + open / 2, 2 * PI - open); // abertura hacia atrás
  const p = L.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), t = (y - h0) / (h1 - h0);
    const k = 1 + wav * t * t * Math.sin(a * 9 + seed);
    p.setXYZ(i, x * k, y + wav * 1.2 * t * t * Math.sin(a * 5 + seed * 2), z * k);
  }
  L.deleteAttribute('uv'); L.computeVertexNormals();
  return shade(L, (x, y) => 0.8 + 0.25 * smoothstep(h0, h1, y));
}
export const RAMO = defineKit({
  id: 'ramo', code: 'FL-03', name: 'Ramo de rosas', scale: '1/3', tagline: 'Regalo', group: 'Flores',
  smooth: true, edgeAngle: 70, clear: [], matte: ['D', 'T'],
  boxColors: ['#2a0a12', '#d8202a', '#e9d2b0'],
  view: { target: [0, 2.3, 0], dist: 10, dir: [0.35, 0.25, 1] },
  shelfScale: 1.3, feet: ['stand'],
  joints: roseJoints,
  pose: {
    controls: [
      { k: 'turn', label: 'Ramo: girar', min: -3.14, max: 3.14 },
      { k: 'lean', label: 'Ramo: inclinar', min: -0.25, max: 0.25 },
      { k: 'open', label: 'Rosas: abrir hacia afuera', min: -0.2, max: 0.35 },
    ],
    presets: { Normal: {}, Regalo: { lean: 0.18, turn: 0.4 }, Abierto: { open: 0.3 } },
    preview: 'Normal',
    apply(J, p) {
      J.bq.rotation.set(+p.lean || 0, +p.turn || 0, 0);
      ROSES.forEach((r, i) => {
        const d = new V3(...roseDir(r)); d.y -= (+p.open || 0) * (i ? 1 : 0);
        J['r' + (i + 1)].rotation.copy(aim(d.toArray()));
      });
    },
  },
  variants: {
    roja:   { name: 'Roja',   A: 0xc8102e, C: 0x8a0a1e, D: 0xc49a6c, S: 0x2f6a2e, L: 0x3f8f3a, T: 0xf3e6e9, W: 0xfafafa, R: 0xf4f1ea, B: 0x6b4a32 },
    rosada: { name: 'Rosada', A: 0xff7aa8, C: 0xffc2d6, D: 0xf2efe6, S: 0x2f6a2e, L: 0x4a9a4a, T: 0xffffff, W: 0xfafafa, R: 0xd8202a, B: 0xe8e2d4 },
    blanca: { name: 'Blanca', A: 0xfaf6ee, C: 0xffe08a, D: 0x2a2a30, S: 0x2f6a2e, L: 0x3f8f3a, T: 0xd8d8de, W: 0xfafafa, R: 0xc8a24a, B: 0x2a2a30 },
  },
  runners: { A: 'Rosas', C: 'Rosas (segundo tono)', D: 'Papel', T: 'Papel de seda', S: 'Tallos', L: 'Hojas', W: 'Flores blancas', R: 'Cinta', B: 'Soporte' },
  steps: [
    { title: 'Soporte y tallos', parts: ['B1', 'B2', 'S1'], text: 'La base del soporte, el aro que sostiene el ramo y el atado de tallos.' },
    { title: 'Rosas', parts: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'], text: 'Siete rosas de capas de pétalos: la del centro primero y después las de alrededor.' },
    { title: 'Hojas y flores de relleno', parts: ['L1', 'S2', 'W1'], text: 'Las hojas de las rosas, los tallitos de las flores de relleno y sus florcitas blancas.' },
    { title: 'Envoltorio', parts: ['T1', 'D1', 'R1', 'R2'], text: 'El papel de seda por dentro, el papel exterior, la cinta y el moño.' },
  ],
  parts(part) {
    part({ id: 'B1', runner: 'B', name: 'Base del soporte', joint: 'stand', gates: 2, build(a) { a(lathed([[0, 0], [1.0, 0], [1.05, 0.06], [1.0, 0.16], [0.25, 0.2], [0.12, 0.26], [0, 0.26]])); } });
    part({ id: 'B2', runner: 'B', name: 'Aro del soporte', joint: 'stand', req: 'B1', gates: 1, build(a) {
      a(new THREE.CylinderGeometry(0.05, 0.06, 1.2, 12), [0, 0.8, 0]);
      a(new THREE.TorusGeometry(0.34, 0.035, 8, 40), [0, 1.42, 0], [PI / 2, 0, 0]);
    } });
    part({ id: 'S1', runner: 'S', name: 'Atado de tallos', joint: 'bq', req: 'B2', gates: 2, build(a) {
      const gs = ROSES.map((p, i) => { const t = new V3(...p).sub(new V3(...roseDir(p)).multiplyScalar(0.25)); return horn([[(i - 3) * 0.02, 0.05, ((i % 3) - 1) * 0.03], [(i - 3) * 0.025, 1.2, ((i % 3) - 1) * 0.03], [t.x * 0.55, 2.6, t.z * 0.55], t.toArray()], 0.04, 0.035, { tub: 30, rad: 8 }); });
      a(mergeAll(gs));
    } });
    ROSES.forEach((p, i) => {
      part({ id: 'A' + (i + 1), runner: i % 3 === 2 ? 'C' : 'A', name: `Rosa ${i + 1}`, joint: 'r' + (i + 1), req: 'S1', gates: 2, double: true, build(a) {
        a(rose(i ? 0.44 : 0.5, i + 2));
        for (let k = 0; k < 5; k++) { const s = new THREE.ConeGeometry(0.04, 0.2, 4); s.translate(0, 0.1, 0); s.rotateZ(1.9); s.rotateY(k * 2 * PI / 5); a(s, [0, -0.05, 0]); } // sépalos
      } });
    });
    part({ id: 'L1', runner: 'L', name: 'Hojas de rosa', joint: 'bq', req: 'S1', gates: 2, double: true, build(a) {
      const gs = [];
      for (let i = 0; i < 12; i++) {
        const ang = i * 2.4 + 0.3, r = 0.45 + 0.25 * rnd(i), y = 2.8 + 0.35 * rnd(i + 4);
        const L = 0.32 + 0.1 * rnd(i + 9);
        const g = soft([[0, 0], [0.11, L * 0.3], [0.1, L * 0.7], [0, L], [-0.1, L * 0.7], [-0.11, L * 0.3]], 0.015, { bevel: 0.006, segs: 1, curve: 12 });
        const pp = g.attributes.position; for (let j = 0; j < pp.count; j++) { const x = pp.getX(j); pp.setZ(j, pp.getZ(j) + 0.15 * Math.abs(x)); }
        g.computeVertexNormals();
        g.rotateX(-1.2); g.rotateY(-ang + PI / 2);
        g.translate(r * Math.cos(ang), y, r * Math.sin(ang));
        gs.push(shade(g, () => 0.85 + 0.2 * rnd(i + 30)));
      }
      a(mergeGeometries(gs));
    } });
    const GYP = Array.from({ length: 9 }, (_, i) => { const ang = i * 2.1 + 1, r = 0.6 + 0.2 * rnd(i + 3); return [r * Math.cos(ang), 3.25 + 0.45 * rnd(i + 8), r * Math.sin(ang)]; });
    part({ id: 'S2', runner: 'S', name: 'Tallitos de relleno', joint: 'bq', req: 'S1', gates: 1, build(a) {
      a(mergeAll(GYP.map(p => horn([[p[0] * 0.3, 2.4, p[2] * 0.3], [p[0] * 0.7, p[1] - 0.4, p[2] * 0.7], p], 0.018, 0.012, { tub: 10, rad: 5 }))));
    } });
    part({ id: 'W1', runner: 'W', name: 'Florcitas blancas', joint: 'bq', req: 'S2', gates: 1, build(a) {
      a(mergeAll(GYP.map((p, i) => dots(14, 0.16, 0.1, 0.03, i + 1).translate(...p))));
    } });
    part({ id: 'T1', runner: 'T', name: 'Papel de seda', joint: 'bq', req: 'L1', gates: 2, double: true, build(a) { a(wrapSheet(0.14, 1.05, 0.55, 3.1, 1.1, 0.12, 2)); } });
    part({ id: 'D1', runner: 'D', name: 'Papel exterior', joint: 'bq', req: 'T1', gates: 3, double: true, build(a) { a(wrapSheet(0.18, 1.12, 0.35, 2.85, 1.5, 0.06, 5)); } });
    part({ id: 'R1', runner: 'R', name: 'Cinta', joint: 'bq', req: 'D1', gates: 1, build(a) { a(new THREE.TorusGeometry(0.47, 0.045, 8, 48), [0, 1.05, 0], [PI / 2, 0, 0]); } });
    part({ id: 'R2', runner: 'R', name: 'Moño', joint: 'bq', req: 'R1', gates: 1, double: true, build(a) { a(bow([0, 1.05, 0.5], 0.24, 1.4)); } });
  },
});

// =====================================================================
// FL-04 JARDINERA DE MARGARITAS
// =====================================================================
const DAISIES = [[-1.2, 1.95, 0.18], [-0.72, 2.35, -0.2], [-0.22, 2.05, 0.22], [0.25, 2.5, -0.12], [0.72, 2.1, 0.2], [1.18, 2.3, -0.18]];
const daisyJoints = { box: [null, 0, 0, 0], can: ['box', 2.35, 0, 0.55] };
DAISIES.forEach((p, i) => { daisyJoints['d' + (i + 1)] = ['box', ...p]; });
function planks(len, h, n, gap = 0.03, thick = 0.08, seed = 1) {
  const gs = [], ph = (h - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(len, ph, thick, 24, 2, 1);
    g.translate(0, ph / 2 + i * (ph + gap), 0);
    gs.push(shade(g, (x, y) => 0.82 + 0.1 * Math.sin(x * 9 + i * 3 + seed) + 0.08 * rnd(i + seed * 7)));
  }
  return mergeGeometries(gs);
}
export const JARDINERA = defineKit({
  id: 'jardinera', code: 'FL-04', name: 'Jardinera de margaritas', scale: '1/6', tagline: 'Jardín', group: 'Flores',
  smooth: true, edgeAngle: 60, clear: [], matte: ['A', 'B'], metal: ['G'],
  boxColors: ['#16301a', '#fafafa', '#a8743e'],
  view: { target: [0, 1.3, 0], dist: 10, dir: [0.45, 0.3, 1] },
  shelfScale: 1.1, feet: ['box'],
  joints: daisyJoints,
  pose: {
    controls: [
      { k: 'face', label: 'Margaritas: mirar arriba / adelante', min: -0.3, max: 0.8 },
      { k: 'can', label: 'Regadera: girar', min: -3.14, max: 3.14 },
    ],
    presets: { Normal: {}, 'Al sol': { face: -0.2 }, Saludo: { face: 0.7, can: 1.2 } },
    preview: 'Normal',
    apply(J, p) {
      DAISIES.forEach((d, i) => J['d' + (i + 1)].rotation.set(0.45 + (+p.face || 0) + 0.12 * Math.sin(i * 2.3), 0.2 * Math.sin(i * 1.7), 0.1 * Math.cos(i * 2.1)));
      J.can.rotation.set(0, -0.6 + (+p.can || 0), 0);
    },
  },
  variants: {
    natural: { name: 'Natural', A: 0xa8743e, C: 0xfafafa, D: 0x3f8f3a, Y: 0xffc21a, B: 0x3b2618, G: 0xb8c0c8, P: 0x3a8ad8, K: 0x141414 },
    blanca:  { name: 'Blanca',  A: 0xeae6dc, C: 0xffe27a, D: 0x4a9a4a, Y: 0xe07a1a, B: 0x3b2618, G: 0xd86a2a, P: 0xff8a2a, K: 0x141414 },
    azul:    { name: 'Azul',    A: 0x3a6aa8, C: 0xff9ec8, D: 0x2f7a3a, Y: 0xffd23a, B: 0x3b2618, G: 0xb8c0c8, P: 0xfff27a, K: 0x141414 },
  },
  runners: { A: 'Madera', C: 'Pétalos', D: 'Tallos y hojas', Y: 'Botones', B: 'Tierra', G: 'Regadera', P: 'Mariposa', K: 'Negro' },
  steps: [
    { title: 'Jardinera', parts: ['A1', 'A2', 'A3', 'A4', 'A5', 'B1'], text: 'Los dos lados largos, las dos puntas, las patas y la tierra.' },
    { title: 'Tallos y hojas', parts: ['D1', 'D2'], text: 'Las rosetas de hojas sobre la tierra y los seis tallos.' },
    { title: 'Margaritas', parts: ['C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'Y1', 'Y2', 'Y3', 'Y4', 'Y5', 'Y6'], text: 'Cada margarita: su corona de pétalos y el botón del centro.' },
    { title: 'Regadera y mariposa', parts: ['G1', 'G2', 'P1', 'K1'], text: 'La regadera con su pico y su asa, y una mariposa posada en una flor.' },
  ],
  parts(part) {
    const L = 3.4, Dp = 1.2, H = 1.0;
    part({ id: 'A1', runner: 'A', name: 'Lado delantero', joint: 'box', gates: 3, build(a) { a(planks(L, H, 3, 0.03, 0.09, 1), [0, 0.12, Dp / 2]); } });
    part({ id: 'A2', runner: 'A', name: 'Lado trasero', joint: 'box', req: 'A1', gates: 3, build(a) { a(planks(L, H, 3, 0.03, 0.09, 2), [0, 0.12, -Dp / 2]); } });
    for (const [id, s] of [['A3', 1], ['A4', -1]]) part({ id, runner: 'A', name: `Punta ${s > 0 ? 'izq.' : 'der.'}`, joint: 'box', req: 'A2', gates: 2, build(a) {
      a(planks(Dp + 0.09, H, 3, 0.03, 0.09, 3 + s), [s * (L / 2 + 0.045), 0.12, 0], [0, PI / 2, 0]);
    } });
    part({ id: 'A5', runner: 'A', name: 'Patas y fondo', joint: 'box', req: 'A1', gates: 2, build(a) {
      a(new THREE.BoxGeometry(L, 0.06, Dp), [0, 0.15, 0]);
      for (const x of [-1.4, 1.4]) a(new THREE.BoxGeometry(0.22, 0.12, Dp + 0.3), [x, 0.06, 0]);
      for (const x of [-L / 2 - 0.05, L / 2 + 0.05]) for (const z of [-1, 1]) a(new THREE.BoxGeometry(0.12, H + 0.14, 0.12), [x, H / 2 + 0.1, z * (Dp / 2 + 0.05)]);
    } });
    part({ id: 'B1', runner: 'B', name: 'Tierra', joint: 'box', req: 'A4', gates: 1, build(a) {
      const g = new THREE.PlaneGeometry(L - 0.04, Dp - 0.04, 40, 14);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, 0.03 * Math.sin(p.getX(i) * 7) * Math.cos(p.getY(i) * 9) + 0.02 * rnd(i));
      g.rotateX(-PI / 2); g.translate(0, H + 0.02, 0); g.deleteAttribute('uv'); g.computeVertexNormals();
      a(shade(g, (x, y, z) => 0.8 + 0.3 * rnd(Math.round(x * 30) * 31 + Math.round(z * 30))));
    } });
    part({ id: 'D1', runner: 'D', name: 'Rosetas de hojas', joint: 'box', req: 'B1', gates: 2, double: true, build(a) {
      const gs = [];
      DAISIES.forEach(([x, , z], i) => {
        for (let k = 0; k < 6; k++) {
          const ang = k * PI / 3 + i, o = new V3(Math.cos(ang), 0, Math.sin(ang));
          gs.push(ribbon([[x, H + 0.04, z], [x + o.x * 0.2, H + 0.22, z + o.z * 0.2], [x + o.x * 0.42, H + 0.12, z + o.z * 0.42]], leafWidth(0.08), { n: 12, up: [0, 1, 0], fold: 0.3 }));
        }
      });
      a(mergeAll(gs));
    } });
    part({ id: 'D2', runner: 'D', name: 'Tallos', joint: 'box', req: 'D1', gates: 2, build(a) {
      a(mergeAll(DAISIES.map(([x, y, z], i) => horn([[x, H, z], [x + 0.05 * Math.sin(i), (H + y) / 2, z], [x, y - 0.05, z]], 0.035, 0.03, { tub: 16, rad: 8 }))));
    } });
    DAISIES.forEach((d, i) => {
      part({ id: 'C' + (i + 1), runner: 'C', name: `Pétalos de margarita ${i + 1}`, joint: 'd' + (i + 1), req: 'D2', gates: 1, build(a) { a(daisyPetals(20, 0.4 + 0.06 * rnd(i), 0.055, i + 1)); } });
      part({ id: 'Y' + (i + 1), runner: 'Y', name: `Botón ${i + 1}`, joint: 'd' + (i + 1), req: 'C' + (i + 1), gates: 1, build(a) {
        a(shade(egg(0.12, 1, 0.45, 1, 24), (x, y) => 0.75 + 0.4 * (y / 0.05)), [0, 0.07, 0]);
        a(dots(40, 0.11, 0.06, 0.012, i).translate(0, 0.08, 0));
      } });
    });
    part({ id: 'G1', runner: 'G', name: 'Regadera', joint: 'can', gates: 2, build(a) {
      a(lathed([[0, 0], [0.32, 0], [0.34, 0.04], [0.32, 0.55], [0.3, 0.6], [0, 0.6]], 36, 20));
      a(horn([[0.25, 0.15, 0], [0.5, 0.35, 0], [0.72, 0.62, 0]], 0.05, 0.035, { tub: 12, rad: 10 }));
      a(lathed([[0, 0], [0.07, 0], [0.09, 0.05], [0.08, 0.07], [0, 0.07]], 20, 10), [0.74, 0.62, 0], [0, 0, -0.7]);
    } });
    part({ id: 'G2', runner: 'G', name: 'Asa de la regadera', joint: 'can', req: 'G1', gates: 1, build(a) {
      a(new THREE.TorusGeometry(0.26, 0.03, 8, 24, PI), [-0.05, 0.6, 0], [0, 0, 0]);
    } });
    const fly = [DAISIES[3][0] - 0.05, DAISIES[3][1] + 0.12, DAISIES[3][2]];
    part({ id: 'P1', runner: 'P', name: 'Alas de mariposa', joint: 'box', req: 'C4', gates: 1, double: true, build(a) {
      for (const s of [1, -1]) {
        const w = soft([[0, 0], [0.2, 0.18], [0.28, 0.05], [0.18, -0.06], [0.1, -0.16], [0.02, -0.06]].map(([x, y]) => [x * s, y]), 0.01, { bevel: 0.004, segs: 1, curve: 12 });
        w.rotateX(-PI / 2); w.rotateZ(s * 0.6);
        a(shade(w, (x) => 0.8 + 0.35 * Math.min(1, Math.abs(x) / 0.2)), fly);
      }
    } });
    part({ id: 'K1', runner: 'K', name: 'Cuerpo y antenas', joint: 'box', req: 'P1', gates: 1, build(a) {
      a(egg(0.025, 1, 1, 4, 10), fly);
      for (const s of [1, -1]) a(horn([[fly[0], fly[1], fly[2] + 0.09], [fly[0] + s * 0.04, fly[1] + 0.06, fly[2] + 0.18]], 0.005, 0.004, { tub: 4, rad: 4 }));
    } });
  },
});
