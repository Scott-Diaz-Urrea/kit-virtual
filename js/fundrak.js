// Línea evolutiva "Brasa", etapa 2: FUNDRAK. Criatura original de esta app.
// Mezcla de zorro y lagarto en cuatro patas, con placas de escoria en el lomo,
// vetas de lava entre las placas, púas de fuego, garras de hierro, cresta y
// cuernos hacia atrás (sin orejas), dentadura completa arriba y abajo, y una
// cola blindada que termina en un lingote al rojo. Hereda de Chispín los ojos
// de brasa y las grietas de lava.
//
// Cada tramo de pata, cuello y cola se construye como un tubo que va desde su
// articulación EXACTAMENTE hasta la siguiente (tomada de JOINTS), con una esfera
// en cada unión: así las piezas siempre quedan unidas, sin huecos.
import * as THREE from 'three';
import { PI, mir, egg, lathe, soft, horn, shp, sph, defineKit } from './geo.js';
import { drawSeal } from './chispin.js';

const JOINTS = {
  body: [null, 0, 2.35, 0],
  neck: ['body', 0, 0.3, 1.2],
  head: ['neck', 0, 0.75, 0.55],
  jaw: ['head', 0, -0.18, 0.12],
  tail1: ['body', 0, 0.15, -1.25],
  tail2: ['tail1', 0, 0.05, -1.0],
  shFL: ['body', 0.62, -0.1, 0.85], elFL: ['shFL', 0, -0.85, -0.1], pwFL: ['elFL', 0, -0.9, 0.12],
  shFR: ['body', -0.62, -0.1, 0.85], elFR: ['shFR', 0, -0.85, -0.1], pwFR: ['elFR', 0, -0.9, 0.12],
  hpBL: ['body', 0.6, -0.05, -0.85], knBL: ['hpBL', 0, -0.75, 0.25], hkBL: ['knBL', 0, -0.6, -0.25], pwBL: ['hkBL', 0, -0.5, 0.08],
  hpBR: ['body', -0.6, -0.05, -0.85], knBR: ['hpBR', 0, -0.75, 0.25], hkBR: ['knBR', 0, -0.6, -0.25], pwBR: ['hkBR', 0, -0.5, 0.08],
};
const off = j => JOINTS[j].slice(1); // posición de una articulación respecto de su padre

// Tubo que va del origen de la articulación hasta `to`, con abultamiento de músculo al medio.
function limb(to, r0, r1, bulge = 0.04) {
  const mid = [to[0] / 2, to[1] / 2, to[2] / 2 + bulge];
  return horn([[0, 0, 0], mid, to], r0, r1, { tub: 24, rad: 16 });
}
function on(c, r, d, k = 1) {
  const v = new THREE.Vector3(...d).normalize();
  return [c[0] + v.x * r[0] * k, c[1] + v.y * r[1] * k, c[2] + v.z * r[2] * k];
}
const TORSO_R = [0.78, 0.72, 1.35];
const SKULL_C = [0, 0.05, 0.2], SKULL_R = [0.46, 0.38, 0.62];
const SNOUT_C = [0, -0.06, 0.66], SNOUT_R = [0.27, 0.18, 0.42];
const JAW_C = [0, -0.04, 0.5], JAW_R = [0.25, 0.11, 0.46];
const topY = z => TORSO_R[1] * Math.sqrt(Math.max(0, 1 - (z / TORSO_R[2]) ** 2));
const halfW = z => TORSO_R[0] * Math.sqrt(Math.max(0, 1 - (z / TORSO_R[2]) ** 2));
const ARCH = [[-0.6, 0], [-0.5, 0.2], [0, 0.3], [0.5, 0.2], [0.6, 0], [0.3, 0.07], [-0.3, 0.07]];
const ALMOND = [[-0.14, -0.025], [-0.02, 0.045], [0.16, 0.1], [0.13, -0.02], [0, -0.055]];

function drawCode(g, W, H) {
  g.font = '900 italic 80px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = '#151010'; g.strokeText('BR-2', W / 2, H / 2 + 4);
  g.fillStyle = '#ffb02e'; g.fillText('BR-2', W / 2, H / 2 + 4);
}

// Garra completa: almohadilla + 4 garras curvas grandes (la del medio más larga).
function paw(a, cy, cz) {
  a(egg(1, 0.28, 0.2, 0.36), [0, cy, cz]);
  [[-0.17, 0.85], [-0.06, 1], [0.06, 1], [0.17, 0.85]].forEach(([x, k]) =>
    a(horn([[x, cy + 0.02, cz + 0.28], [x * 1.1, cy - 0.04, cz + 0.28 + 0.22 * k], [x * 1.15, cy - 0.17, cz + 0.28 + 0.36 * k]], 0.075, 0.008, { tub: 14, rad: 10 })));
  a(horn([[0, cy + 0.05, cz - 0.3], [0, cy - 0.05, cz - 0.42], [0, cy - 0.16, cz - 0.46]], 0.06, 0.008, { tub: 10, rad: 8 }));
}
// Hilera de dientes a lo largo de una "U" (elipse) del hocico o de la mandíbula.
function teeth(a, c, rx, rz, y, dir, angles, size = 1) {
  for (const t of angles) {
    const big = Math.abs(Math.cos(t)) > 0.75; // los de las esquinas son colmillos
    const h = (big ? 0.22 : 0.12) * size, r = (big ? 0.05 : 0.034) * size;
    a(new THREE.ConeGeometry(r, h, 10), [Math.cos(t) * rx, y + dir * h / 2, c + Math.sin(t) * rz], [dir > 0 ? 0 : PI, 0, 0]);
  }
}

export const FUNDRAK = defineKit({
  id: 'fundrak',
  code: 'BR-2',
  name: 'Fundrak',
  scale: 'Adulto',
  tagline: 'Línea Brasa · Etapa adulta',
  smooth: true,
  edgeAngle: 70,
  clear: ['C'],
  boxColors: ['#2e1208', '#ff5a1a', '#ffc23a'],
  line: { id: 'brasa', name: 'Línea Brasa', stage: 2, stageName: 'Adulto' },
  view: { target: [0, 2.0, 0.2], dist: 11, dir: [1, 0.3, 0.8] },
  shelfScale: 1.15,
  feet: ['pwFL', 'pwFR', 'pwBL', 'pwBR'],
  joints: JOINTS,
  pose: {
    controls: [
      { k: 'headX', label: 'Cabeza: subir / bajar', min: -0.5, max: 0.6 },
      { k: 'headY', label: 'Cabeza: girar', min: -0.8, max: 0.8 },
      { k: 'neck', label: 'Cuello: levantar', min: -0.5, max: 0.6 },
      { k: 'jaw', label: 'Mandíbula: abrir', min: 0, max: 0.75 },
      { k: 'tail', label: 'Cola: mover', min: -0.9, max: 0.9 },
      { k: 'tailUp', label: 'Cola: subir', min: -0.3, max: 0.8 },
      { k: 'tailTip', label: 'Punta de la cola', min: -0.9, max: 0.9 },
      { k: 'frontL', label: 'Pata delantera izq.', min: -0.6, max: 0.9 },
      { k: 'frontR', label: 'Pata delantera der.', min: -0.6, max: 0.9 },
      { k: 'backL', label: 'Pata trasera izq.', min: -0.6, max: 0.7 },
      { k: 'backR', label: 'Pata trasera der.', min: -0.6, max: 0.7 },
    ],
    presets: {
      Neutral: {},
      Rugido: { jaw: 0.65, headX: 0.4, neck: 0.35, tailUp: 0.55, tailTip: 0.4, frontL: -0.15, frontR: -0.15 },
      Acecho: { neck: -0.35, headX: 0.15, headY: -0.3, frontR: 0.55, backL: 0.3, tailUp: -0.1, tail: 0.5, tailTip: -0.6, jaw: 0.15 },
      Carrera: { frontL: 0.75, frontR: -0.45, backL: -0.45, backR: 0.55, neck: 0.1, tailUp: 0.25, tail: -0.2, tailTip: 0.3, jaw: 0.3 },
    },
    preview: 'Rugido',
    apply(J, p) {
      const v = k => +p[k] || 0;
      J.neck.rotation.set(-v('neck'), 0, 0);
      J.head.rotation.set(-v('headX'), v('headY'), 0);
      J.head.scale.setScalar(1.2); // cabeza más grande y con presencia
      J.jaw.rotation.set(v('jaw'), 0, 0);
      J.tail1.rotation.set(v('tailUp'), v('tail'), 0);
      J.tail2.rotation.set(v('tailUp') * 0.5, v('tailTip'), 0);
      for (const s of ['L', 'R']) {
        const f = v('front' + s), b = v('back' + s);
        const bend = Math.max(0, f) * 0.55;
        J['shF' + s].rotation.set(-f, 0, 0);
        J['elF' + s].rotation.set(bend, 0, 0);
        J['pwF' + s].rotation.set(f - bend, 0, 0);
        J['hpB' + s].rotation.set(-b, 0, 0);
        J['knB' + s].rotation.set(0, 0, 0);
        J['hkB' + s].rotation.set(0, 0, 0);
        J['pwB' + s].rotation.set(b, 0, 0);
      }
    },
  },
  variants: {
    brasa:  { name: 'Brasa',  A: 0x3a302c, B: 0x26242a, C: 0xffa733, D: 0x9aa1a9, E: 0xff6a1a, F: 0xefe7d6 },
    ceniza: { name: 'Ceniza', A: 0x2d3a4f, B: 0x1f2228, C: 0x7fe7ff, D: 0xc9d0d8, E: 0x3fa9ff, F: 0xf3f1ec },
    ascua:  { name: 'Ascua',  A: 0x5a1a12, B: 0x2a1c18, C: 0xff5a2a, D: 0xd9b56a, E: 0xffd23a, F: 0xfff0d6 },
  },
  runners: { A: 'Escoria', B: 'Esqueleto', C: 'Lava transparente', D: 'Hierro', E: 'Fuego', F: 'Hueso' },
  steps: [
    { title: 'Torso', parts: ['B1', 'A6', 'A3', 'C2', 'E2', 'A4', 'A5'], text: 'Arma el esqueleto del torso, ponle el pecho, las placas de escoria del lomo, las vetas de lava, las púas de fuego y los dos flancos.' },
    { title: 'Cabeza', parts: ['B2', 'A1', 'C1', 'E1', 'F1', 'A2', 'F2'], text: 'El cuello, el cráneo con hocico, los ojos de brasa, los cuernos, la dentadura de arriba, la mandíbula y la dentadura de abajo.' },
    { title: 'Patas delanteras', parts: ['B3', 'B4', 'A7', 'A8', 'B5', 'B6', 'A9', 'A10', 'D1', 'D2'], text: 'Brazo y hombrera, antebrazo con su espinillera y la garra de hierro de cada lado. Cada tramo calza en la esfera del anterior.' },
    { title: 'Patas traseras', parts: ['B7', 'B8', 'A11', 'A12', 'B9', 'B10', 'B11', 'B12', 'D3', 'D4'], text: 'Muslo con su placa, pierna, tarso y garra de hierro de cada lado.' },
    { title: 'Cola', parts: ['B13', 'B14', 'A13', 'C3'], text: 'Los dos tramos de la cola, sus anillos blindados y el lingote al rojo de la punta.' },
  ],
  decals: [
    { id: 'f1', name: 'Código BR-2', part: 'A4', pos: [0.86, 0.06, 0.1], rot: [0, PI / 2, 0.15, 'ZYX'], size: [0.6, 0.26], draw: drawCode, cw: 256, ch: 112 },
    { id: 'f2', name: 'Sello Brasa', part: 'A5', pos: [-0.86, 0.06, -0.05], rot: [0, -PI / 2, -0.15, 'ZYX'], size: [0.42, 0.42], draw: drawSeal },
  ],
  parts(part, pair) {
    // ===== Runner B: esqueleto (todo unido articulación con articulación) =====
    part({ id: 'B1', runner: 'B', name: 'Esqueleto del torso', joint: 'body', gates: 3, build(a) {
      a(egg(1, ...TORSO_R));
      a(egg(1, 0.62, 0.58, 0.5), [0, -0.05, 0.95]); // pecho musculoso
    } });
    part({ id: 'B2', runner: 'B', name: 'Cuello', joint: 'neck', req: 'B1', gates: 2, build(a) {
      a(sph(0.36, 20));
      a(limb(off('head'), 0.34, 0.27, 0.05));
      a(sph(0.27, 18), off('head'));
    } });
    pair(['B3', 'B4'], { runner: 'B', name: 'Brazo delantero', joint: 'shF', req: ['B1', 'B1'], gates: 2, build(a) {
      a(sph(0.34, 20));
      a(limb(off('elFL'), 0.3, 0.22, 0.06));
      a(sph(0.23, 18), off('elFL'));
    } });
    pair(['B5', 'B6'], { runner: 'B', name: 'Antebrazo delantero', joint: 'elF', req: ['B3', 'B4'], gates: 2, build(a) {
      a(limb(off('pwFL'), 0.22, 0.17, -0.03));
      a(sph(0.18, 16), off('pwFL'));
    } });
    pair(['B7', 'B8'], { runner: 'B', name: 'Muslo trasero', joint: 'hpB', req: ['B1', 'B1'], gates: 2, build(a) {
      a(sph(0.4, 20));
      a(limb(off('knBL'), 0.38, 0.25, -0.05));
      a(sph(0.26, 18), off('knBL'));
    } });
    pair(['B9', 'B10'], { runner: 'B', name: 'Pierna trasera', joint: 'knB', req: ['B7', 'B8'], gates: 1, build(a) {
      a(limb(off('hkBL'), 0.24, 0.17, 0.02));
      a(sph(0.19, 16), off('hkBL'));
    } });
    pair(['B11', 'B12'], { runner: 'B', name: 'Tarso trasero', joint: 'hkB', req: ['B9', 'B10'], gates: 1, build(a) {
      a(limb(off('pwBL'), 0.17, 0.15, 0));
      a(sph(0.16, 16), off('pwBL'));
    } });
    part({ id: 'B13', runner: 'B', name: 'Cola (base)', joint: 'tail1', req: 'B1', gates: 2, build(a) {
      a(sph(0.36, 18));
      a(limb(off('tail2'), 0.34, 0.23, 0));
      a(sph(0.23, 16), off('tail2'));
    } });
    part({ id: 'B14', runner: 'B', name: 'Cola (punta)', joint: 'tail2', req: 'B13', gates: 2, build(a) {
      a(limb([0, 0, -0.72], 0.23, 0.15, 0));
    } });

    // ===== Runner A: escoria =====
    part({ id: 'A6', runner: 'A', name: 'Pecho', joint: 'body', req: 'B1', gates: 2, build(a) {
      a(soft([[0, 0.38], [0.58, 0.26], [0.62, -0.2], [0.32, -0.58], [0, -0.66], [-0.32, -0.58], [-0.62, -0.2], [-0.58, 0.26]], 0.16, { bevel: 0.07 }), [0, -0.15, 1.38], [0.32, 0, 0]);
    } });
    part({ id: 'A3', runner: 'A', name: 'Placas del lomo', joint: 'body', req: 'B1', gates: 3, build(a) {
      for (const z of [0.88, 0.44, 0, -0.44, -0.88]) {
        const w = halfW(z) / 0.6 * 1.1;
        a(soft(ARCH.map(([x, y]) => [x * w, y]), 0.4, { bevel: 0.05, segs: 3 }), [0, topY(z) - 0.1, z], [-0.18, 0, 0]);
      }
    } });
    pair(['A4', 'A5'], { runner: 'A', name: 'Flanco', joint: 'body', req: ['B1', 'B1'], gates: 2, build(a, s) {
      const g = soft([[-0.9, 0.3], [0.9, 0.35], [1.0, -0.1], [0.6, -0.45], [-0.6, -0.45], [-1.0, -0.1]], 0.1, { bevel: 0.05, segs: 3 });
      g.rotateY(PI / 2);
      a(g, [0.74 * s, 0, 0], [0, 0, 0.15 * s]);
    } });
    part({ id: 'A1', runner: 'A', name: 'Cráneo con hocico', joint: 'head', req: 'B2', gates: 3, build(a) {
      a(egg(1, ...SKULL_R), SKULL_C);
      a(egg(1, ...SNOUT_R), SNOUT_C);
      for (const s of [1, -1]) {
        // cejas
        a(soft(mir([[-0.16, -0.03], [0.18, 0.07], [0.19, 0.0], [-0.14, -0.08]], s), 0.08, { bevel: 0.03, segs: 2 }), on(SKULL_C, SKULL_R, [0.52 * s, 0.62, 0.55], 1.02), [-0.35, 0.5 * s, 0]);
        // placas de las mejillas
        const ch = soft([[-0.25, 0.12], [0.25, 0.08], [0.3, -0.12], [-0.2, -0.18]], 0.07, { bevel: 0.03, segs: 2 });
        ch.rotateY(PI / 2);
        a(ch, on(SKULL_C, SKULL_R, [s, -0.25, 0.35], 0.98), [0, 0.2 * s, -0.15 * s]);
      }
    } });
    part({ id: 'A2', runner: 'A', name: 'Mandíbula', joint: 'jaw', req: 'A1', gates: 2, build(a) {
      a(egg(1, ...JAW_R), JAW_C);
      a(egg(1, 0.22, 0.13, 0.3), [0, -0.08, 0.12]); // base de la mandíbula
    } });
    pair(['A7', 'A8'], { runner: 'A', name: 'Hombrera', joint: 'shF', req: ['B3', 'B4'], gates: 2, build(a, s) {
      a(egg(0.42, 1.0, 0.85, 1.1), [0.1 * s, 0.02, 0]);
      a(horn([[0.24 * s, 0.22, -0.15], [0.34 * s, 0.4, -0.42], [0.36 * s, 0.46, -0.66]], 0.09, 0.01));
    } });
    pair(['A9', 'A10'], { runner: 'A', name: 'Espinillera delantera', joint: 'elF', req: ['B5', 'B6'], gates: 1, build(a) {
      a(soft([[0, 0.05], [0.2, -0.05], [0.18, -0.6], [0, -0.78], [-0.18, -0.6], [-0.2, -0.05]], 0.1, { bevel: 0.04, segs: 3 }), [0, -0.12, 0.2], [-0.13, 0, 0]);
    } });
    pair(['A11', 'A12'], { runner: 'A', name: 'Placa de muslo', joint: 'hpB', req: ['B7', 'B8'], gates: 2, build(a, s) {
      const g = soft([[-0.5, 0.3], [0.45, 0.35], [0.52, -0.2], [0.15, -0.65], [-0.4, -0.5]], 0.1, { bevel: 0.04, segs: 3 });
      g.rotateY(PI / 2);
      a(g, [0.4 * s, -0.25, 0.08], [0, 0, 0.12 * s]);
    } });
    part({ id: 'A13', runner: 'A', name: 'Anillos de la cola', joint: 'tail1', req: 'B13', gates: 2, build(a) {
      [[-0.3, 1], [-0.62, 0.86]].forEach(([z, k]) => {
        const g = lathe([[0.32, 0], [0.39, 0.06], [0.37, 0.2], [0.3, 0.26]], { sx: k, sz: k, n: 12 });
        g.rotateX(-PI / 2);
        a(g, [0, 0.015 * -z, z]);
      });
    } });

    // ===== Runner C: lava transparente =====
    part({ id: 'C1', runner: 'C', name: 'Ojos de brasa', joint: 'head', req: 'A1', gates: 1, build(a) {
      for (const s of [1, -1]) a(soft(mir(ALMOND, s), 0.05, { bevel: 0.015, segs: 2 }), on(SKULL_C, SKULL_R, [0.6 * s, 0.4, 0.55], 1.005), [-0.15, 0.6 * s, 0]);
    } });
    part({ id: 'C2', runner: 'C', name: 'Vetas de lava', joint: 'body', req: 'A3', gates: 2, build(a) {
      for (const s of [1, -1]) for (const z0 of [0.66, 0.22, -0.22, -0.66]) {
        const pts = [[0.55, 0.62, z0 / 1.35 + 0.02], [0.75, 0.45, z0 / 1.35 - 0.05], [0.85, 0.3, z0 / 1.35 + 0.04]]
          .map(([x, y, z]) => on([0, 0, 0], TORSO_R, [x * s, y, z], 1.0));
        a(horn(pts, 0.045, 0.02, { tub: 16, rad: 8 }));
      }
    } });
    part({ id: 'C3', runner: 'C', name: 'Lingote al rojo', joint: 'tail2', req: 'B14', gates: 2, build(a) {
      a(shp([[-0.3, -0.13], [0.3, -0.13], [0.22, 0.14], [-0.22, 0.14]], 0.8, 0.05), [0, 0, -1.05]);
    } });

    // ===== Runner D: hierro =====
    pair(['D1', 'D2'], { runner: 'D', name: 'Garra delantera', joint: 'pwF', req: ['B5', 'B6'], gates: 2, build(a) { paw(a, -0.3, 0.12); } });
    pair(['D3', 'D4'], { runner: 'D', name: 'Garra trasera', joint: 'pwB', req: ['B11', 'B12'], gates: 2, build(a) { paw(a, -0.25, 0.14); } });

    // ===== Runner E: fuego =====
    part({ id: 'E1', runner: 'E', name: 'Cuernos y cresta', joint: 'head', req: 'A1', gates: 2, build(a) {
      for (const s of [1, -1]) {
        a(horn([[0.25 * s, 0.32, 0.02], [0.38 * s, 0.5, -0.35], [0.42 * s, 0.57, -0.88]], 0.12, 0.01));
        a(horn([[0.38 * s, 0.14, -0.04], [0.56 * s, 0.17, -0.34], [0.62 * s, 0.2, -0.62]], 0.075, 0.01));
      }
      const fin = soft([[0.4, 0], [0, 0.2], [-0.55, 0.27], [-0.8, 0.12], [-0.3, 0]], 0.06, { bevel: 0.02, segs: 2 });
      fin.rotateY(PI / 2);
      a(fin, [0, 0.4, 0.15]);
    } });
    part({ id: 'E2', runner: 'E', name: 'Púas dorsales', joint: 'body', req: 'A3', gates: 2, build(a) {
      for (const z of [0.66, 0.22, -0.22, -0.66]) a(horn([[0, topY(z) + 0.05, z], [0, topY(z) + 0.3, z - 0.12], [0, topY(z) + 0.46, z - 0.32]], 0.1, 0.01, { tub: 14, rad: 10 }));
    } });

    // ===== Runner F: hueso (dentadura) =====
    part({ id: 'F1', runner: 'F', name: 'Dentadura superior', joint: 'head', req: 'A1', gates: 2, build(a) {
      const y = SNOUT_C[1] - SNOUT_R[1] * 0.55;
      teeth(a, SNOUT_C[2], SNOUT_R[0] * 0.88, SNOUT_R[2] * 0.9, y, -1, [0.45, 0.8, 1.12, 1.4, 1.74, 2.02, 2.34, 2.69]);
    } });
    part({ id: 'F2', runner: 'F', name: 'Dentadura inferior', joint: 'jaw', req: 'A2', gates: 2, build(a) {
      const y = JAW_C[1] + JAW_R[1] * 0.55;
      teeth(a, JAW_C[2], JAW_R[0] * 0.86, JAW_R[2] * 0.88, y, 1, [0.4, 0.96, 1.27, 1.57, 1.87, 2.18, 2.74], 0.9);
    } });
  },
});
