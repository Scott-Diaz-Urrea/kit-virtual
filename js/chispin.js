// Línea evolutiva "Brasa", etapa 1: CHISPÍN. Criatura original de esta app,
// inspirada en el género de monstruos digitales que evolucionan (sin copiar
// ningún personaje): una piedrita de carbón encendida con grietas de lava que
// brillan, ojos de brasa en ranura con cejas de carbón, una llama encima,
// mejillas con rejillas de calor, colmillitos,
// cuatro patitas con garritas y cola de carbón con una brasa en la punta.
// El cuerpo viene en dos mitades (delantera y trasera), como un kit real.
import * as THREE from 'three';
import { PI, mir, egg, lathe, soft, horn, defineKit } from './geo.js';

const BODY = [1.05 * 0.95, 0.92 * 0.95, 1.0 * 0.95]; // radios del cuerpo
// Punto sobre la superficie del cuerpo en la dirección (x, y, z).
function surf(x, y, z, k = 1) {
  const v = new THREE.Vector3(x, y, z).normalize();
  return [v.x * BODY[0] * k, v.y * BODY[1] * k, v.z * BODY[2] * k];
}
function half(front) {
  const g = new THREE.SphereGeometry(0.95, 36, 26, front ? 0 : PI, PI);
  g.scale(1.05, 0.92, 1.0);
  return g;
}
const FLAME = [[0, 0], [0.45, 0.25], [0.38, 0.75], [0.12, 1.25], [0.05, 0.85], [-0.15, 1.0], [-0.3, 0.6], [-0.45, 0.25]];
const flame = (k, depth = 0.18) => soft(FLAME.map(([x, y]) => [x * k, y * k]), depth * k, { bevel: 0.08 * k, segs: 3 });
const crack = pts => horn(pts.map(([x, y, z]) => surf(x, y, z, 1.0)), 0.05, 0.02, { tub: 24, rad: 8 });

export function drawSeal(g, W, H) {
  g.translate(W / 2, H / 2);
  g.fillStyle = '#1b1210'; g.beginPath(); g.arc(0, 0, 110, 0, PI * 2); g.fill();
  g.strokeStyle = '#ffb02e'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 96, 0, PI * 2); g.stroke();
  const gr = g.createLinearGradient(0, 70, 0, -80);
  gr.addColorStop(0, '#ff4a1a'); gr.addColorStop(1, '#ffe07a');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(0, 70);
  g.bezierCurveTo(-60, 60, -55, 0, -20, -25);
  g.bezierCurveTo(-25, 5, -5, 10, 0, -75);
  g.bezierCurveTo(30, -20, 60, 10, 45, 45);
  g.bezierCurveTo(40, 65, 15, 72, 0, 70);
  g.fill();
}

export const CHISPIN = defineKit({
  id: 'chispin',
  code: 'BR-1',
  name: 'Chispín',
  scale: 'Bebé',
  tagline: 'Línea Brasa · Etapa bebé',
  smooth: true,
  edgeAngle: 70,
  clear: ['C'],
  boxColors: ['#3a1608', '#ff6a1a', '#ffc23a'],
  line: { id: 'brasa', name: 'Línea Brasa', stage: 1, stageName: 'Bebé' },
  view: { target: [0, 1.5, 0], dist: 6.5 },
  shelfScale: 2.2,
  feet: ['legFL', 'legFR', 'legBL', 'legBR'],
  joints: {
    body: [null, 0, 1.25, 0],
    flame: ['body', 0, 0.8, 0],
    tail: ['body', 0, -0.25, -0.88],
    legFL: ['body', 0.5, -0.72, 0.42], legFR: ['body', -0.5, -0.72, 0.42],
    legBL: ['body', 0.5, -0.72, -0.4], legBR: ['body', -0.5, -0.72, -0.4],
  },
  pose: {
    controls: [
      { k: 'lean', label: 'Cuerpo: adelante / atrás', min: -0.35, max: 0.35 },
      { k: 'tilt', label: 'Cuerpo: ladear', min: -0.35, max: 0.35 },
      { k: 'turn', label: 'Cuerpo: girar', min: -0.8, max: 0.8 },
      { k: 'flame', label: 'Llama: inclinar', min: -0.6, max: 0.6 },
      { k: 'tail', label: 'Cola: mover', min: -0.9, max: 0.9 },
      { k: 'tailUp', label: 'Cola: subir', min: -0.3, max: 0.8 },
      { k: 'front', label: 'Patas delanteras', min: -0.6, max: 0.9 },
      { k: 'back', label: 'Patas traseras', min: -0.6, max: 0.9 },
    ],
    presets: {
      Neutral: {},
      Saltito: { lean: -0.25, front: 0.75, back: -0.45, tailUp: 0.6, flame: 0.25 },
      Curioso: { tilt: 0.28, turn: 0.35, flame: -0.4, tail: 0.6 },
      Enojado: { lean: 0.25, front: -0.35, back: 0.3, flame: 0.0, tailUp: 0.75, tail: -0.3 },
    },
    preview: 'Curioso',
    apply(J, p) {
      const v = k => +p[k] || 0;
      J.body.rotation.set(v('lean'), v('turn'), v('tilt'));
      J.flame.rotation.set(-v('lean') * 0.5, 0, v('flame'));
      J.tail.rotation.set(-v('tailUp'), v('tail'), 0);
      for (const s of ['L', 'R']) {
        J['legF' + s].rotation.set(-v('front') - v('lean'), 0, -v('tilt'));
        J['legB' + s].rotation.set(v('back') - v('lean'), 0, -v('tilt'));
      }
    },
  },
  variants: {
    brasa:  { name: 'Brasa',  A: 0x2e2624, B: 0xff6a1a, C: 0xffc23a, D: 0xf6f1e8 },
    ceniza: { name: 'Ceniza', A: 0x8d8a86, B: 0x4fc3ff, C: 0x9ff1ff, D: 0xf6f1e8 },
    ascua:  { name: 'Ascua',  A: 0x5a1a12, B: 0xffd23a, C: 0xff5a2a, D: 0xfff0d6 },
  },
  runners: { A: 'Carbón', B: 'Fuego', C: 'Lava transparente', D: 'Blanco' },
  steps: [
    { title: 'Cuerpo', parts: ['A1', 'A2', 'C1', 'C2'], text: 'Une las dos mitades del cuerpo de carbón. Después van las grietas de lava y las rejillas de calor de las mejillas.' },
    { title: 'Cara', parts: ['C3', 'A8', 'D2'], text: 'Los ojos de brasa transparentes, las cejas de carbón encima y los colmillitos.' },
    { title: 'Llamas', parts: ['B1', 'B3', 'B4'], text: 'La llama grande va arriba y las dos llamitas a los costados de la cabeza.' },
    { title: 'Patas y cola', parts: ['A4', 'A5', 'A6', 'A7', 'A3', 'B2'], text: 'Las cuatro patitas con garritas, la cola de carbón y la brasa de la punta.' },
  ],
  decals: [
    { id: 'c1', name: 'Sello Brasa', part: 'A2', pos: surf(0, 0.15, -1, 1.012), rot: [0, PI, 0], size: [0.42, 0.42], draw: drawSeal },
  ],
  parts(part, pair) {
    // ===== Runner A: carbón =====
    part({ id: 'A1', runner: 'A', name: 'Mitad delantera', joint: 'body', gates: 3, double: true, build(a) { a(half(true)); } });
    part({ id: 'A2', runner: 'A', name: 'Mitad trasera', joint: 'body', req: 'A1', gates: 3, double: true, build(a) { a(half(false)); } });
    part({ id: 'A8', runner: 'A', name: 'Cejas de carbón', joint: 'body', req: 'C3', gates: 1, build(a) {
      for (const s of [1, -1]) a(soft(mir([[-0.18, -0.03], [0.2, 0.07], [0.21, 0.0], [-0.16, -0.08]], s), 0.08, { bevel: 0.03, segs: 2 }), surf(0.3 * s, 0.34, 0.88, 1.03), [-0.3, 0.3 * s, 0]);
    } });
    part({ id: 'A3', runner: 'A', name: 'Cola de carbón', joint: 'tail', req: 'A2', gates: 2, build(a) {
      a(egg(0.22, 0.8, 0.8, 1.5), [0, 0, -0.2]);
    } });
    pair(['A4', 'A5'], { runner: 'A', name: 'Pata delantera', joint: 'legF', req: ['A2', 'A2'], gates: 1, build(a) {
      a(lathe([[0, -0.48], [0.2, -0.45], [0.24, -0.3], [0.2, 0], [0, 0.06]], { seg: 24, n: 20 }));
      for (const x of [-0.1, 0, 0.1]) a(horn([[x, -0.42, 0.12], [x, -0.45, 0.2], [x, -0.47, 0.27]], 0.05, 0.01, { tub: 8, rad: 8 }));
    } });
    pair(['A6', 'A7'], { runner: 'A', name: 'Pata trasera', joint: 'legB', req: ['A2', 'A2'], gates: 1, build(a) {
      a(lathe([[0, -0.48], [0.21, -0.45], [0.26, -0.3], [0.22, 0], [0, 0.06]], { seg: 24, n: 20 }));
      for (const x of [-0.1, 0, 0.1]) a(horn([[x, -0.42, 0.12], [x, -0.45, 0.2], [x, -0.47, 0.27]], 0.05, 0.01, { tub: 8, rad: 8 }));
    } });

    // ===== Runner B: fuego =====
    part({ id: 'B1', runner: 'B', name: 'Llama grande', joint: 'flame', req: 'A1', gates: 2, build(a) {
      a(flame(1), [0, 0, 0.05]);
      a(flame(0.72), [0.08, 0, -0.14], [0, 0.5, 0.15]);
    } });
    pair(['B3', 'B4'], { runner: 'B', name: 'Llamita lateral', joint: 'body', req: ['A1', 'A1'], gates: 1, build(a, s) {
      a(flame(0.42), surf(0.82 * s, 0.5, 0.1, 0.95), [0, 0, -0.7 * s]);
    } });
    part({ id: 'B2', runner: 'B', name: 'Brasa de la cola', joint: 'tail', req: 'A3', gates: 1, build(a) {
      a(flame(0.48), [0, 0.06, -0.5], [-0.6, 0, 0]);
    } });

    // ===== Runner C: lava transparente =====
    part({ id: 'C1', runner: 'C', name: 'Grietas de lava', joint: 'body', req: 'A1', gates: 2, build(a) {
      a(crack([[-0.55, 0.65, 0.5], [-0.4, 0.45, 0.8], [-0.55, 0.25, 0.8], [-0.62, 0.05, 0.78]]));
      a(crack([[0.75, 0.3, -0.55], [0.85, 0.05, -0.4], [0.8, -0.2, -0.5], [0.85, -0.45, -0.3]]));
      a(crack([[0.15, -0.55, 0.82], [0.32, -0.62, 0.7], [0.22, -0.78, 0.58]]));
      a(crack([[-0.3, 0.6, -0.75], [-0.1, 0.4, -0.9], [-0.3, 0.2, -0.92]]));
    } });
    part({ id: 'C2', runner: 'C', name: 'Rejillas de las mejillas', joint: 'body', req: 'A1', gates: 1, build(a) {
      for (const s of [1, -1]) {
        for (const dy of [0.06, 0, -0.06]) a(egg(0.1, 1.5, 0.22, 0.3), surf(0.6 * s, -0.1 + dy, 0.8, 1.0), [0, 0.65 * s, 0]);
      }
    } });

    part({ id: 'C3', runner: 'C', name: 'Ojos de brasa', joint: 'body', req: 'A1', gates: 1, build(a) {
      // Ranuras almendradas que brillan, con la esquina de afuera más alta.
      for (const s of [1, -1]) a(soft(mir([[-0.16, -0.03], [-0.02, 0.06], [0.17, 0.11], [0.14, -0.02], [0, -0.07]], s), 0.06, { bevel: 0.02, segs: 2 }), surf(0.3 * s, 0.16, 0.93, 1.005), [-0.12, 0.32 * s, 0]);
    } });

    // ===== Runner D: blanco =====
    part({ id: 'D2', runner: 'D', name: 'Colmillitos', joint: 'body', req: 'A1', gates: 1, build(a) {
      for (const s of [1, -1]) a(new THREE.ConeGeometry(0.05, 0.17, 10), surf(0.13 * s, -0.24, 0.96, 1.0), [PI, 0, 0]);
    } });
  },
});
