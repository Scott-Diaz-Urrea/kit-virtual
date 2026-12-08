// Etapa Bebé II (tamaño mini): cachorros en cuatro patas, a partir de la lámina
// del usuario. Cabeza grande, mandíbula que se abre, ojos con brillo, patas
// armadas con tramos que van de articulación a articulación (no quedan huecos)
// y expresiones (normal, feliz, sorpresa, dormida) al posar.
//
// - REPTIFLAMA II: dinosaurio bebé naranja con dos cuernos, púas laterales,
//   panza crema, colmillos, garritas blancas y rayas en el lomo y la cola.
// - LOBOESCARCHA II: evolución de la Loboescarcha de hielo (no la versión de
//   pelaje blanco con franjas y cuerno dorado): cachorro celeste hielo con orejas
//   facetadas, racimo de cristales, collar de esquirlas, copos y cola de cristal.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, egg, horn, ring, capsule, sph, defineKit } from './geo.js';

const JOINTS = {
  body: [null, 0, 0.95, 0],
  head: ['body', 0, 0.55, 0.42],
  jaw: ['head', 0, -0.22, 0.3],
  tail: ['body', 0, 0.05, -0.55],
  tail2: ['tail', 0, 0.12, -0.42],
  shFL: ['body', 0.3, -0.2, 0.3], pwFL: ['shFL', 0, -0.57, 0.04],
  shFR: ['body', -0.3, -0.2, 0.3], pwFR: ['shFR', 0, -0.57, 0.04],
  hpBL: ['body', 0.32, -0.15, -0.3], pwBL: ['hpBL', 0, -0.62, 0.05],
  hpBR: ['body', -0.32, -0.15, -0.3], pwBR: ['hpBR', 0, -0.62, 0.05],
};
const off = j => JOINTS[j].slice(1);
const BODY_C = [0, 0, 0], BODY_R = [0.46, 0.42, 0.6];
const HEAD_C = [0, 0.12, 0.05], HEAD_R = [0.6, 0.52, 0.56];
const SNOUT_C = [0, -0.1, 0.4], SNOUT_R = [0.33, 0.2, 0.25];
const JAW_C = [0, -0.02, 0.14], JAW_R = [0.28, 0.11, 0.24];

function on(c, r, d, k = 1) {
  const v = new THREE.Vector3(...d).normalize();
  return [c[0] + v.x * r[0] * k, c[1] + v.y * r[1] * k, c[2] + v.z * r[2] * k];
}
function rotOn(c, r, p) {
  const n = new THREE.Vector3((p[0] - c[0]) / r[0] ** 2, (p[1] - c[1]) / r[1] ** 2, (p[2] - c[2]) / r[2] ** 2).normalize();
  return new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).toArray();
}
const limb = (to, r0, r1) => horn([[0, 0, 0], [to[0] / 2, to[1] / 2, to[2] / 2 + 0.02], to], r0, r1, { tub: 20, rad: 14 });
const EYE = s => on(HEAD_C, HEAD_R, [0.42 * s, 0.16, 0.88], 0.985);

function crystal(r, h) {
  const b = new THREE.CylinderGeometry(r, r * 0.85, h, 6); b.translate(0, h / 2, 0);
  const t = new THREE.ConeGeometry(r, r * 1.8, 6); t.translate(0, h + r * 0.9, 0);
  return mergeGeometries([b.toNonIndexed(), t.toNonIndexed()]);
}
function flake(size) {
  return mergeGeometries([0, PI / 3, 2 * PI / 3].map(a => { const c = capsule(0.025, size, 6); c.rotateZ(a); return c; }));
}

// ---- expresiones ----
const darkMat = new THREE.MeshStandardMaterial({ color: 0x24140c, roughness: 0.35 });
function arcEye(s, up) {
  const c = EYE(s), pts = [];
  for (let i = 0; i <= 8; i++) { const t = -1 + 2 * i / 8; pts.push([c[0] + t * 0.12, c[1] + (up ? 1 : -1) * (0.06 - 0.06 * t * t) - (up ? 0.02 : -0.02), c[2] + 0.05]); }
  return new THREE.Mesh(horn(pts, 0.024, 0.024, { tub: 18, rad: 8 }), darkMat);
}
const JAW_BY_FACE = [0.55, 0.6, 0.68, 0];
function applyFace(head, face) {
  let has = false;
  head.traverse(o => { if (o.userData.face === 'eye') has = true; });
  if (!head.userData.expr) {
    const up = new THREE.Group(), down = new THREE.Group();
    for (const s of [1, -1]) { up.add(arcEye(s, true)); down.add(arcEye(s, false)); }
    head.userData.expr = { up, down };
    head.add(up, down);
  }
  const { up, down } = head.userData.expr;
  up.visible = has && face === 1;
  down.visible = has && face === 3;
  head.traverse(o => {
    if (o.userData.face === 'eye' || o.userData.face === 'shine') { o.visible = face === 0 || face === 2; o.scale.setScalar(face === 2 ? 1.18 : 1); }
  });
}

function drawSeal(color, glyph) {
  return (g, W, H) => {
    g.translate(W / 2, H / 2);
    g.fillStyle = '#141018'; g.beginPath(); g.arc(0, 0, 112, 0, PI * 2); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(0, 0, 98, 0, PI * 2); g.fill();
    g.font = '900 120px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#141018'; g.fillText(glyph, 0, 8);
  };
}

function cachorro(cfg) {
  return defineKit({
    id: cfg.id, code: cfg.code, name: cfg.name, scale: 'Mini', tagline: 'Bebé II',
    smooth: true, edgeAngle: 70, clear: cfg.clear || [],
    boxColors: cfg.boxColors,
    view: { target: [0, 0.95, 0.1], dist: 5, dir: [0.65, 0.2, 1] },
    shelfScale: 2.0,
    feet: ['pwFL', 'pwFR', 'pwBL', 'pwBR'],
    joints: JOINTS,
    pose: {
      controls: [
        { k: 'face', label: 'Expresión: normal · feliz · sorpresa · dormida', min: 0, max: 3, step: 1 },
        { k: 'headX', label: 'Cabeza: subir / bajar', min: -0.35, max: 0.45 },
        { k: 'headY', label: 'Cabeza: girar', min: -0.7, max: 0.7 },
        { k: 'headZ', label: 'Cabeza: ladear', min: -0.4, max: 0.4 },
        { k: 'tail', label: 'Cola: mover', min: -0.9, max: 0.9 },
        { k: 'tailUp', label: 'Cola: subir', min: -0.3, max: 0.7 },
        { k: 'frontL', label: 'Patita delantera izq.', min: -0.5, max: 1.0 },
        { k: 'frontR', label: 'Patita delantera der.', min: -0.5, max: 1.0 },
        { k: 'lean', label: 'Cuerpo: adelante / atrás', min: -0.3, max: 0.3 },
      ],
      presets: {
        Normal: {},
        Feliz: { face: 1, headX: 0.2, headZ: 0.15, tailUp: 0.5, tail: 0.4 },
        Sorpresa: { face: 2, headX: 0.15, lean: -0.15, frontL: 0.4, tailUp: 0.6 },
        Dormida: { face: 3, headX: -0.25, headZ: -0.2, lean: 0.1, tailUp: -0.2, tail: 0.6 },
      },
      preview: 'Normal',
      apply(J, p) {
        const v = k => +p[k] || 0;
        const face = Math.round(v('face'));
        J.body.rotation.set(v('lean'), 0, 0);
        J.head.rotation.set(-v('headX'), v('headY'), v('headZ'));
        J.jaw.rotation.set(JAW_BY_FACE[face] || 0, 0, 0);
        J.tail.rotation.set(v('tailUp'), v('tail'), 0);
        J.tail2.rotation.set(v('tailUp') * 0.5, v('tail') * 0.6, 0);
        for (const s of ['L', 'R']) {
          const f = v('front' + s);
          J['shF' + s].rotation.set(-f - v('lean'), 0, 0);
          J['pwF' + s].rotation.set(f, 0, 0);
          J['hpB' + s].rotation.set(-v('lean'), 0, 0);
          J['pwB' + s].rotation.set(v('lean'), 0, 0);
        }
        applyFace(J.head, face);
      },
    },
    variants: cfg.variants,
    runners: cfg.runners,
    steps: cfg.steps,
    decals: [{ id: 'h1', name: cfg.sealName, part: 'A1', pos: on(BODY_C, BODY_R, [0.55, 0.8, -0.2], 1.01), rot: rotOn(BODY_C, BODY_R, on(BODY_C, BODY_R, [0.55, 0.8, -0.2])), size: [0.26, 0.26], draw: cfg.seal }],
    parts(part, pair) {
      // ===== A: cuerpo =====
      part({ id: 'A1', runner: 'A', name: 'Cuerpo', joint: 'body', gates: 3, build(a) { a(egg(1, ...BODY_R), BODY_C); } });
      part({ id: 'A2', runner: 'A', name: 'Cabeza', joint: 'head', req: 'A1', gates: 3, build(a) {
        a(egg(1, ...HEAD_R), HEAD_C);
        a(egg(1, ...SNOUT_R), SNOUT_C);
      } });
      pair(['A3', 'A4'], { runner: 'A', name: 'Pata delantera', joint: 'shF', req: ['A1', 'A1'], gates: 2, build(a) {
        a(sph(0.19, 18));
        a(limb(off('pwFL'), 0.17, 0.14));
        a(egg(0.17, 1.0, 0.75, 1.25), [0, off('pwFL')[1] - 0.05, off('pwFL')[2] + 0.06]);
      } });
      pair(['A5', 'A6'], { runner: 'A', name: 'Pata trasera', joint: 'hpB', req: ['A1', 'A1'], gates: 2, build(a, s) {
        a(egg(0.22, 1, 1.2, 1.25), [0.03 * s, -0.12, 0]);
        a(limb(off('pwBL'), 0.16, 0.13));
        a(egg(0.17, 1.0, 0.75, 1.3), [0, off('pwBL')[1] - 0.05, off('pwBL')[2] + 0.06]);
      } });
      part({ id: 'A7', runner: 'A', name: 'Cola', joint: 'tail', req: 'A1', gates: 2, build(a) {
        a(sph(0.17, 16));
        a(limb(off('tail2'), 0.16, 0.12));
        a(sph(0.12, 14), off('tail2'));
      } });
      part({ id: 'A8', runner: 'A', name: 'Punta de la cola', joint: 'tail2', req: 'A7', gates: 1, build(a) {
        a(limb([0, 0.16, -0.3], 0.12, 0.07));
        if (cfg.fluffyTail) a(egg(0.17, 1, 0.9, 1.35), [0, 0.14, -0.28], [0.5, 0, 0]);
      } });
      // ===== B: panza y mandíbula =====
      part({ id: 'B1', runner: 'B', name: 'Panza', joint: 'body', req: 'A1', gates: 2, build(a) { a(egg(1, 0.36, 0.32, 0.42), [0, -0.08, 0.22]); } });
      part({ id: 'B2', runner: 'B', name: 'Mandíbula', joint: 'jaw', req: 'A2', gates: 2, build(a) {
        a(egg(1, ...JAW_R), JAW_C);
        for (const s of [1, -1]) a(new THREE.ConeGeometry(0.03, 0.08, 8), [0.14 * s, 0.08, 0.28]);
      } });
      // ===== C: ojos / D: blanco =====
      part({ id: 'C1', runner: 'C', name: 'Ojos', joint: 'head', req: 'A2', gates: 1, build(a) {
        for (const s of [1, -1]) { const e = EYE(s); const m = a(egg(0.14, 0.85, 1.15, 0.5), e, rotOn(HEAD_C, HEAD_R, e)); m.userData.face = 'eye'; }
      } });
      part({ id: 'D1', runner: 'D', name: 'Brillos de los ojos', joint: 'head', req: 'C1', gates: 1, build(a) {
        for (const s of [1, -1]) {
          const e = EYE(s);
          a(egg(0.045, 1, 1, 0.5), [e[0] + 0.035 * s, e[1] + 0.05, e[2] + 0.06]).userData.face = 'shine';
          a(egg(0.024, 1, 1, 0.5), [e[0] - 0.035 * s, e[1] - 0.045, e[2] + 0.06]).userData.face = 'shine';
        }
      } });
      part({ id: 'D2', runner: 'D', name: 'Colmillos', joint: 'head', req: 'A2', gates: 1, build(a) {
        for (const s of [1, -1]) a(new THREE.ConeGeometry(0.035, 0.11, 10), [0.15 * s, SNOUT_C[1] - SNOUT_R[1] * 0.62, SNOUT_C[2] + 0.17], [PI, 0, 0]);
      } });
      const claws = y => a => { for (const x of [-0.08, 0, 0.08]) a(new THREE.ConeGeometry(0.035, 0.11, 8), [x, y, 0.27], [PI / 2 + 0.35, 0, 0]); };
      pair(['D3', 'D4'], { runner: 'D', name: 'Garritas delanteras', joint: 'pwF', req: ['A3', 'A4'], gates: 1, build: claws(-0.07) });
      pair(['D5', 'D6'], { runner: 'D', name: 'Garritas traseras', joint: 'pwB', req: ['A5', 'A6'], gates: 1, build: claws(-0.07) });
      // ===== E: lengua / G: boca =====
      part({ id: 'G1', runner: 'G', name: 'Boca', joint: 'jaw', req: 'B2', gates: 1, build(a) { a(egg(1, 0.22, 0.06, 0.2), [0, 0.07, 0.15]); } });
      part({ id: 'E1', runner: 'E', name: 'Lengua', joint: 'jaw', req: 'G1', gates: 1, build(a) { a(egg(1, 0.13, 0.045, 0.13), [0, 0.11, 0.12]); } });
      cfg.extraParts(part, pair, { on, rotOn });
    },
  });
}

export const REPTIFLAMA2 = cachorro({
  id: 'reptiflama2', code: 'BII-01', name: 'Reptiflama',
  boxColors: ['#3a1a06', '#f07a1e', '#ffd25a'],
  sealName: 'Sello Llama', seal: drawSeal('#ffb02e', 'R'),
  runners: { A: 'Cuerpo', B: 'Panza', C: 'Ojos', D: 'Blanco', E: 'Lengua', F: 'Cuernos', G: 'Boca', I: 'Rayas' },
  variants: {
    original: { name: 'Original', A: 0xf07a1e, B: 0xf3d9ad, C: 0x2a160c, D: 0xffffff, E: 0xe25a6c, F: 0xf6c64a, G: 0x3a1510, I: 0x9a4a1e },
    ambar:    { name: 'Ámbar',    A: 0xf2b52a, B: 0xfff0cf, C: 0x2a160c, D: 0xffffff, E: 0xe25a6c, F: 0xff8a2a, G: 0x3a1510, I: 0xb0601a },
    rubi:     { name: 'Rubí',     A: 0xd8324a, B: 0xffe0c8, C: 0x1e0d0a, D: 0xffffff, E: 0xff7a8a, F: 0xffc23a, G: 0x2a1010, I: 0x6e1420 },
  },
  steps: [
    { title: 'Cuerpo', parts: ['A1', 'B1', 'I2'], text: 'El cuerpo naranja, la panza crema y las rayas del lomo.' },
    { title: 'Cabeza', parts: ['A2', 'C1', 'D1', 'F4', 'D2', 'B2', 'G1', 'E1', 'F1', 'F2'], text: 'La cabeza con hocico, los ojos y sus brillos, las manchitas de las mejillas, los colmillos, la mandíbula con la boca y la lengua, los dos cuernos y las púas de los costados.' },
    { title: 'Patas', parts: ['A3', 'A4', 'A5', 'A6', 'D3', 'D4', 'D5', 'D6'], text: 'Las cuatro patas y sus garritas blancas.' },
    { title: 'Cola', parts: ['A7', 'A8', 'I1', 'F3'], text: 'La cola en dos tramos, sus rayas y la púa de la punta.' },
  ],
  extraParts(part, pair, { on: onE }) {
    part({ id: 'F1', runner: 'F', name: 'Cuernos', joint: 'head', req: 'A2', gates: 2, build(a) {
      for (const s of [1, -1]) a(horn([[0.24 * s, 0.52, -0.02], [0.34 * s, 0.74, -0.14], [0.42 * s, 0.88, -0.36]], 0.12, 0.02));
    } });
    part({ id: 'F2', runner: 'F', name: 'Púas laterales', joint: 'head', req: 'A2', gates: 2, build(a) {
      for (const s of [1, -1]) {
        a(horn([[0.52 * s, 0.18, -0.02], [0.72 * s, 0.26, -0.06], [0.86 * s, 0.34, -0.14]], 0.1, 0.01));
        a(horn([[0.4 * s, 0.42, -0.25], [0.5 * s, 0.55, -0.38], [0.55 * s, 0.6, -0.52]], 0.07, 0.01));
      }
    } });
    part({ id: 'F4', runner: 'F', name: 'Manchas de las mejillas', joint: 'head', req: 'A2', gates: 1, build(a) {
      for (const s of [1, -1]) { const p = onE(HEAD_C, HEAD_R, [0.66 * s, -0.12, 0.7], 0.99); a(egg(0.085, 1.3, 0.85, 0.3), p, rotOn(HEAD_C, HEAD_R, p)); }
    } });
    part({ id: 'F3', runner: 'F', name: 'Púa de la cola', joint: 'tail2', req: 'A8', gates: 1, build(a) {
      a(new THREE.ConeGeometry(0.08, 0.26, 12), [0, 0.22, -0.4], [-1.05, 0, 0]);
    } });
    part({ id: 'I1', runner: 'I', name: 'Rayas de la cola', joint: 'tail', req: 'A7', gates: 1, build(a) {
      const [tx, ty, tz] = off('tail2');
      for (const t of [0.25, 0.5, 0.75]) {
        const r = 0.16 + (0.12 - 0.16) * t + 0.006;
        a(ring(r, 0.025, PI, 24), [tx * t, ty * t, tz * t], [0.28, 0, 0]);
      }
    } });
    part({ id: 'I2', runner: 'I', name: 'Rayas del lomo', joint: 'body', req: 'A1', gates: 1, build(a) {
      for (const z of [-0.1, -0.28, -0.44]) {
        const pts = [-0.75, -0.4, 0, 0.4, 0.75].map(x => onE(BODY_C, BODY_R, [x, 1, z / 0.6], 1.0));
        a(horn(pts, 0.03, 0.03, { tub: 24, rad: 8 }));
      }
    } });
  },
});

export const LOBOESCARCHA2 = cachorro({
  id: 'loboescarcha2', code: 'BII-02', name: 'Loboescarcha',
  boxColors: ['#0c2238', '#3fa9ff', '#c9f6ff'],
  clear: ['F'], fluffyTail: true,
  sealName: 'Sello Copo', seal: drawSeal('#9fe8ff', 'L'),
  runners: { A: 'Cuerpo', B: 'Panza y hocico', C: 'Ojos', D: 'Blanco', E: 'Lengua', F: 'Cristal transparente', G: 'Boca', H: 'Escarcha' },
  variants: {
    glaciar: { name: 'Glaciar', A: 0x8fd0ee, B: 0xeef8fc, C: 0x14243a, D: 0xffffff, E: 0xf27a90, F: 0x5fe6ff, G: 0x1d2a44, H: 0x2f6fb0 },
    aurora:  { name: 'Aurora',  A: 0xbfeee0, B: 0xffffff, C: 0x1a2a2a, D: 0xffffff, E: 0xff8aa8, F: 0x9dffd0, G: 0x1d3a34, H: 0x2f9f7a },
    noche:   { name: 'Noche',   A: 0x3a4f7a, B: 0xcfdcf2, C: 0x0e1424, D: 0xffffff, E: 0xff8aa8, F: 0x7fd8ff, G: 0x0e1424, H: 0xbfe6ff },
  },
  steps: [
    { title: 'Cuerpo', parts: ['A1', 'B1', 'H1', 'F2'], text: 'El cuerpo de hielo, la panza, los copos de escarcha y el collar de esquirlas de cristal.' },
    { title: 'Cabeza', parts: ['A2', 'A9', 'C1', 'D1', 'D2', 'B2', 'G1', 'E1', 'F1'], text: 'La cabeza, las orejas facetadas, los ojos y sus brillos, los colmillos, la mandíbula con la boca y la lengua, y el racimo de cristales.' },
    { title: 'Patas', parts: ['A3', 'A4', 'A5', 'A6', 'D3', 'D4', 'D5', 'D6'], text: 'Las cuatro patas y sus garritas.' },
    { title: 'Cola', parts: ['A7', 'A8', 'F3'], text: 'La cola en dos tramos con su penacho y la punta de cristal.' },
  ],
  extraParts(part, pair, { on: onE, rotOn: rot }) {
    part({ id: 'A9', runner: 'A', name: 'Orejas facetadas', joint: 'head', req: 'A2', gates: 2, build(a) {
      for (const s of [1, -1]) a(new THREE.ConeGeometry(0.15, 0.46, 4), [0.36 * s, 0.6, -0.1], [-0.15, PI / 4, -0.42 * s]);
    } });
    part({ id: 'F1', runner: 'F', name: 'Racimo de cristales', joint: 'head', req: 'A2', gates: 2, build(a) {
      a(crystal(0.1, 0.34), [0, 0.6, 0.02], [-0.2, 0, 0]);
      for (const s of [1, -1]) a(crystal(0.07, 0.2), [0.13 * s, 0.58, 0.06], [-0.15, 0, -0.5 * s]);
    } });
    part({ id: 'F2', runner: 'F', name: 'Collar de esquirlas', joint: 'body', req: 'A1', gates: 2, build(a) {
      // Esquirlas alrededor del cuello, apuntando hacia afuera y un poco hacia arriba.
      for (let i = 0; i < 8; i++) {
        const ang = -1.35 + 2.7 * i / 7;
        const p = onE(BODY_C, BODY_R, [Math.sin(ang), 0.42, 0.55 + 0.45 * Math.cos(ang)], 0.97);
        const n = new THREE.Vector3(p[0] / BODY_R[0] ** 2, p[1] / BODY_R[1] ** 2, p[2] / BODY_R[2] ** 2).normalize().add(new THREE.Vector3(0, 0.5, 0)).normalize();
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)).toArray();
        a(crystal(0.055, 0.14 + 0.05 * Math.cos(ang)), p, e);
      }
    } });
    part({ id: 'F3', runner: 'F', name: 'Punta de cristal', joint: 'tail2', req: 'A8', gates: 1, build(a) {
      a(crystal(0.08, 0.18), [0, 0.22, -0.42], [-1.15, 0, 0]);
    } });
    part({ id: 'H1', runner: 'H', name: 'Copos de escarcha', joint: 'body', req: 'A1', gates: 2, build(a) {
      for (const [x, y, z, k] of [[0.95, 0.2, -0.45, 0.16], [-0.95, 0.2, -0.45, 0.16], [0.9, 0.1, 0.35, 0.11], [-0.9, 0.1, 0.35, 0.11], [0, 1, -0.55, 0.13]]) {
        const p = onE(BODY_C, BODY_R, [x, y, z], 1.006);
        a(flake(k), p, rot(BODY_C, BODY_R, p));
      }
    } });
  },
});
