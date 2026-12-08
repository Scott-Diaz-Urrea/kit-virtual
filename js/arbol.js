// Kit de árbol: AR-01 BONSÁI DE CEREZO (diseño propio). Maceta esmaltada baja con
// patas, tierra con musgo y una piedra, tronco retorcido con raíces a la vista, cinco
// ramas y cinco racimos de flores, más pétalos caídos sobre el musgo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, egg, horn, soft, smooth, shade, smoothstep, rnd, defineKit } from './geo.js';
import { blossomCloud } from './plantas.js';

const V3 = THREE.Vector3;
const POT_H = 0.6, SOIL = 0.56;
const TRUNK = new THREE.CatmullRomCurve3([[0, 0, 0], [0.28, 0.5, 0.1], [-0.12, 1.1, -0.05], [0.3, 1.7, 0.12], [0.08, 2.25, 0]].map(p => new V3(...p)));
const CLUSTERS = [ // [centro, radio, t del tronco donde nace la rama, cantidad de flores]
  [[-1.05, 1.55, 0.2], 0.55, 0.42, 110],
  [[1.15, 1.95, -0.1], 0.6, 0.62, 120],
  [[0.15, 2.6, 0.08], 0.65, 1.0, 140],
  [[-0.6, 2.25, -0.45], 0.5, 0.8, 100],
  [[0.75, 1.35, 0.55], 0.45, 0.32, 90],
];
const mergeAll = gs => mergeGeometries(gs.map(g => { const n = g.index ? g.toNonIndexed() : g; if (n.attributes.uv) n.deleteAttribute('uv'); return n; }));
function roundRect(w, d, r, n = 8) {
  const pts = [], cs = [[w / 2 - r, d / 2 - r, 0], [-w / 2 + r, d / 2 - r, PI / 2], [-w / 2 + r, -d / 2 + r, PI], [w / 2 - r, -d / 2 + r, 1.5 * PI]];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= n; i++) { const a = a0 + i * (PI / 2) / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  return pts;
}
// Pieza que se extruye hacia arriba desde un contorno visto desde arriba (x, z).
function upExtrude(pts, h, bevel = 0.04) {
  const g = soft(pts.map(([x, z]) => [x, -z]), h, { bevel, segs: 3, curve: 8 });
  g.rotateX(-PI / 2);
  g.translate(0, h / 2, 0);
  return g;
}

export const BONSAI = defineKit({
  id: 'bonsai', code: 'AR-01', name: 'Bonsái de cerezo', scale: '1/3', tagline: 'Árboles', group: 'Árboles',
  smooth: true, edgeAngle: 60, clear: [], matte: ['B', 'M', 'D'],
  boxColors: ['#1a1420', '#ff9ec2', '#3a5a8a'],
  view: { target: [0, 1.6, 0], dist: 9.5, dir: [0.4, 0.25, 1] },
  shelfScale: 1.25, feet: ['pot'],
  joints: { pot: [null, 0, 0, 0], tree: ['pot', 0, SOIL, 0] },
  pose: {
    controls: [
      { k: 'turn', label: 'Árbol: girar', min: -3.14, max: 3.14 },
      { k: 'lean', label: 'Árbol: inclinar', min: -0.12, max: 0.12 },
    ],
    presets: { Normal: {}, Viento: { lean: 0.1 }, Vista: { turn: 1.2 } },
    preview: 'Normal',
    apply(J, p) { J.tree.rotation.set(0, +p.turn || 0, +p.lean || 0); },
  },
  variants: {
    sakura: { name: 'Sakura', A: 0x2f4f86, C: 0xff9ec2, D: 0x4a3426, G: 0xffd6e6, B: 0x3b2618, M: 0x5a8a3a, R: 0x8a8a8e },
    nieve:  { name: 'Nieve',  A: 0x6aa89a, C: 0xfaf6f2, D: 0x3a2c22, G: 0xffe6ee, B: 0x3b2618, M: 0x6a9a4a, R: 0xb0aaa4 },
    otono:  { name: 'Otoño',  A: 0x8a3a22, C: 0xff7a2a, D: 0x3a2c22, G: 0xffc23a, B: 0x3b2618, M: 0x7a8a3a, R: 0x6a6a6e },
  },
  runners: { A: 'Maceta', C: 'Flores', G: 'Flores claras', D: 'Tronco', B: 'Tierra', M: 'Musgo', R: 'Piedra' },
  steps: [
    { title: 'Maceta', parts: ['A1', 'A2', 'A3', 'B1'], text: 'Las patas, la maceta esmaltada, su borde y la tierra.' },
    { title: 'Tronco', parts: ['D1', 'D2', 'D3', 'D4'], text: 'El tronco retorcido, las raíces que se ven sobre la tierra y las ramas (dos piezas).' },
    { title: 'Flores', parts: ['C1', 'G1', 'C2', 'G2', 'C3'], text: 'Cinco racimos de flores, uno en la punta de cada rama.' },
    { title: 'Musgo y detalles', parts: ['M1', 'R1', 'C4'], text: 'Manchas de musgo, una piedra y los pétalos que ya cayeron.' },
  ],
  parts(part) {
    const PW = 2.5, PD = 1.6;
    part({ id: 'A1', runner: 'A', name: 'Patas', joint: 'pot', gates: 2, build(a) {
      for (const [x, z] of [[1, 0.6], [-1, 0.6], [1, -0.6], [-1, -0.6]]) a(egg(0.16, 1.2, 0.6, 1), [x * 1.0, 0.08, z * 0.55]);
    } });
    part({ id: 'A2', runner: 'A', name: 'Maceta', joint: 'pot', req: 'A1', gates: 3, build(a) {
      a(shade(upExtrude(roundRect(PW, PD, 0.25), POT_H - 0.08), (x, y) => 0.78 + 0.32 * smoothstep(0, POT_H, y)), [0, 0.12, 0]);
    } });
    part({ id: 'A3', runner: 'A', name: 'Borde', joint: 'pot', req: 'A2', gates: 2, build(a) {
      const out = roundRect(PW + 0.12, PD + 0.12, 0.3), inn = roundRect(PW - 0.12, PD - 0.12, 0.2);
      const s = new THREE.Shape(out.map(([x, z]) => new THREE.Vector2(x, -z)));
      s.holes.push(new THREE.Path(inn.reverse().map(([x, z]) => new THREE.Vector2(x, -z))));
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: 6 });
      g.rotateX(-PI / 2); g.translate(0, POT_H, 0);
      a(g);
    } });
    part({ id: 'B1', runner: 'B', name: 'Tierra', joint: 'pot', req: 'A3', gates: 1, build(a) {
      const g = new THREE.ShapeGeometry(new THREE.Shape(roundRect(PW - 0.1, PD - 0.1, 0.2).map(([x, z]) => new THREE.Vector2(x, -z))), 4);
      g.rotateX(-PI / 2); g.translate(0, SOIL + 0.02, 0); g.deleteAttribute('uv');
      a(g);
      a(egg(0.9, 1.25, 0.12, 0.8, 32), [0, SOIL, 0]);
    } });
    part({ id: 'D1', runner: 'D', name: 'Tronco', joint: 'tree', req: 'B1', gates: 3, build(a) {
      const pts = TRUNK.getPoints(30).map(v => v.toArray());
      a(shade(horn(pts, 0.3, 0.09, { tub: 48, rad: 16 }), (x, y, z) => 0.7 + 0.35 * smoothstep(0, 2.2, y) + 0.08 * Math.sin(y * 18 + x * 9)));
    } });
    part({ id: 'D2', runner: 'D', name: 'Raíces', joint: 'tree', req: 'D1', gates: 2, build(a) {
      const gs = [];
      for (let i = 0; i < 6; i++) {
        const ang = i * PI / 3 + 0.4, o = new V3(Math.cos(ang), 0, Math.sin(ang));
        gs.push(horn([[o.x * 0.12, 0.18, o.z * 0.12], [o.x * 0.35, 0.06, o.z * 0.35], [o.x * (0.6 + 0.2 * rnd(i)), 0.0, o.z * (0.55 + 0.2 * rnd(i))]], 0.11, 0.025, { tub: 12, rad: 8 }));
      }
      a(mergeAll(gs));
    } });
    const branch = c => { const [ctr, , t] = c, p0 = TRUNK.getPoint(Math.min(0.99, t)); const mid = p0.clone().lerp(new V3(...ctr), 0.5); mid.y += 0.2; return horn([p0.toArray(), mid.toArray(), ctr], Math.max(0.05, 0.16 - 0.08 * t), 0.035, { tub: 20, rad: 10 }); };
    part({ id: 'D3', runner: 'D', name: 'Ramas izquierdas', joint: 'tree', req: 'D1', gates: 2, build(a) { a(mergeAll([0, 3].map(i => branch(CLUSTERS[i])))); } });
    part({ id: 'D4', runner: 'D', name: 'Ramas derechas y copa', joint: 'tree', req: 'D1', gates: 2, build(a) { a(mergeAll([1, 2, 4].map(i => branch(CLUSTERS[i])))); } });
    const ids = ['C1', 'G1', 'C2', 'G2', 'C3'];
    CLUSTERS.forEach(([ctr, R, , n], i) => {
      part({ id: ids[i], runner: ids[i][0], name: `Racimo de flores ${i + 1}`, joint: 'tree', req: i === 0 || i === 3 ? 'D3' : 'D4', gates: 2, build(a) {
        const g = blossomCloud(n, R, i + 3, 0.6, 0.085);
        g.translate(...ctr);
        a(g);
      } });
    });
    part({ id: 'M1', runner: 'M', name: 'Musgo', joint: 'pot', req: 'B1', gates: 1, build(a) {
      const gs = [];
      for (let i = 0; i < 26; i++) {
        const x = (rnd(i * 3) - 0.5) * 2.0, z = (rnd(i * 5 + 1) - 0.5) * 1.15;
        if (Math.hypot(x, z) < 0.35) continue;
        const g = new THREE.IcosahedronGeometry(0.1 + 0.08 * rnd(i + 7), 1);
        g.scale(1.6, 0.45, 1.3);
        g.translate(x, SOIL + 0.06, z);
        gs.push(shade(g.toNonIndexed(), () => 0.8 + 0.35 * rnd(i + 40)));
      }
      a(mergeGeometries(gs));
    } });
    part({ id: 'R1', runner: 'R', name: 'Piedra', joint: 'pot', req: 'B1', gates: 1, build(a) {
      const g = new THREE.DodecahedronGeometry(0.22, 1);
      const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.7 + 0.02 * Math.sin(i));
      g.computeVertexNormals();
      a(shade(g, (x, y) => 0.75 + 0.4 * (y + 0.15)), [0.75, SOIL + 0.12, 0.35]);
    } });
    part({ id: 'C4', runner: 'C', name: 'Pétalos caídos', joint: 'pot', req: 'M1', gates: 1, build(a) {
      const gs = [];
      for (let i = 0; i < 40; i++) {
        const x = (rnd(i * 7 + 2) - 0.5) * 2.1, z = (rnd(i * 11) - 0.5) * 1.2;
        const g = new THREE.SphereGeometry(0.045, 8, 6); g.scale(1, 0.18, 0.7); g.rotateY(rnd(i) * PI);
        g.translate(x, SOIL + 0.09 + 0.03 * rnd(i + 3), z);
        g.deleteAttribute('uv');
        gs.push(g);
      }
      a(mergeGeometries(gs));
    } });
  },
});
