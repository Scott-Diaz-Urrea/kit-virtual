// Criaturas "gota" (etapa Bebé I, tamaño micro), a partir de la lámina de
// referencia del usuario. Cuerpo de gota en dos mitades, panza, ojos con brillo,
// mejillas, boca en zigzag, cuatro patitas y una cresta propia de cada una.
// Las expresiones de la lámina (normal, feliz, sorpresa, dormida) se eligen al posar.
//
// - REPTIFLAMA: gota naranja con llama encima (tal cual la lámina).
// - LOBOESCARCHA: rediseñada como criatura de hielo propia: celeste hielo,
//   racimo de cristales transparentes (no un cuerno), copos de escarcha en los
//   costados (no franjas) y colita de cristal.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, egg, soft, horn, ring, capsule, defineKit } from './geo.js';

const BODY_R = [1.0, 0.8, 0.92];
const BELLY_C = [0, -0.3, 0.48], BELLY_R = [0.75, 0.48, 0.5];
function surf(x, y, z, k = 1) {
  const v = new THREE.Vector3(x, y, z).normalize();
  return [v.x * BODY_R[0] * k, v.y * BODY_R[1] * k, v.z * BODY_R[2] * k];
}
// Normal aproximada del cuerpo en ese punto, como rotación (Euler) que mira hacia afuera.
function faceRot(p) {
  const n = new THREE.Vector3(p[0] / BODY_R[0] ** 2, p[1] / BODY_R[1] ** 2, p[2] / BODY_R[2] ** 2).normalize();
  return new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).toArray();
}
// Punto sobre la panza (la boca va encima de ella).
function bellyZ(x, y) {
  const t = 1 - (x / BELLY_R[0]) ** 2 - ((y - BELLY_C[1]) / BELLY_R[1]) ** 2;
  return BELLY_C[2] + BELLY_R[2] * Math.sqrt(Math.max(0, t));
}
function half(front) {
  const g = new THREE.SphereGeometry(1, 40, 28, front ? 0 : PI, PI);
  g.scale(...BODY_R);
  return g;
}
const EYE = s => surf(0.36 * s, 0.12, 0.9, 0.99);
const MOUTH_Y = -0.2;
function zigzag(w = 0.17, h = 0.035, n = 4) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const x = -w + 2 * w * i / n; const y = MOUTH_Y + (i % 2 ? -h : h); pts.push([x, y, bellyZ(x, y) + 0.012]); }
  return horn(pts, 0.022, 0.022, { tub: 32, rad: 8 });
}

// ---- expresiones (se agregan al esqueleto al posar; no son piezas del runner) ----
const darkMat = new THREE.MeshStandardMaterial({ color: 0x24140c, roughness: 0.35 });
const tongueMat = new THREE.MeshStandardMaterial({ color: 0xe25a6c, roughness: 0.5 });
function arcEye(s, up) {
  const c = EYE(s), pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = -1 + 2 * i / 8;
    pts.push([c[0] + t * 0.13, c[1] + (up ? 1 : -1) * (0.07 - 0.07 * t * t) - (up ? 0.02 : -0.02), c[2] + 0.04]);
  }
  return new THREE.Mesh(horn(pts, 0.026, 0.026, { tub: 20, rad: 8 }), darkMat);
}
function buildExpressions() {
  const g = new THREE.Group();
  const feliz = new THREE.Group(), sorpresa = new THREE.Group(), dormida = new THREE.Group();
  for (const s of [1, -1]) { feliz.add(arcEye(s, true)); dormida.add(arcEye(s, false)); }
  // boca abierta sonriente con lengua
  const sm = soft([[-0.17, 0.02], [0.17, 0.02], [0.12, -0.1], [0, -0.15], [-0.12, -0.1]], 0.03, { bevel: 0.01, segs: 1 });
  const m1 = new THREE.Mesh(sm, darkMat); m1.position.set(0, MOUTH_Y, bellyZ(0, MOUTH_Y) + 0.005); feliz.add(m1);
  const tg = new THREE.Mesh(egg(0.07, 1.3, 0.6, 0.4), tongueMat); tg.position.set(0, MOUTH_Y - 0.09, bellyZ(0, MOUTH_Y - 0.09) + 0.02); feliz.add(tg);
  // boca en "o"
  const o = new THREE.Mesh(egg(0.065, 1, 1.25, 0.35), darkMat); o.position.set(0, MOUTH_Y - 0.03, bellyZ(0, MOUTH_Y - 0.03) + 0.01); sorpresa.add(o);
  // boca pequeña dormida
  const z = new THREE.Mesh(zigzag(0.09, 0.022, 2), darkMat); dormida.add(z);
  g.add(feliz, sorpresa, dormida);
  g.userData.byFace = { 1: feliz, 2: sorpresa, 3: dormida };
  return g;
}
function applyFace(body, face) {
  let hasFace = false;
  body.traverse(o => { if (o.userData.face) hasFace = true; });
  if (!body.userData.expr) { body.userData.expr = buildExpressions(); body.add(body.userData.expr); }
  const ex = body.userData.expr;
  for (const [k, grp] of Object.entries(ex.userData.byFace)) grp.visible = hasFace && +k === face;
  body.traverse(o => {
    const f = o.userData.face;
    if (!f) return;
    if (f === 'eye' || f === 'shine') { o.visible = face === 0 || face === 2; o.scale.setScalar(face === 2 ? 1.18 : 1); }
    if (f === 'mouth') o.visible = face === 0;
  });
}

function drawFlameSeal(g, W, H) {
  g.translate(W / 2, H / 2);
  g.fillStyle = '#2a140a'; g.beginPath(); g.arc(0, 0, 112, 0, PI * 2); g.fill();
  g.fillStyle = '#ffd25a'; g.beginPath(); g.arc(0, 0, 98, 0, PI * 2); g.fill();
  g.fillStyle = '#f07a1e';
  g.beginPath(); g.moveTo(0, 70); g.bezierCurveTo(-60, 55, -45, -10, 0, -78); g.bezierCurveTo(10, -20, 60, 0, 40, 50); g.bezierCurveTo(30, 66, 12, 72, 0, 70); g.fill();
}
function drawFlakeSeal(g, W, H) {
  g.translate(W / 2, H / 2);
  g.fillStyle = '#16304a'; g.beginPath(); g.arc(0, 0, 112, 0, PI * 2); g.fill();
  g.strokeStyle = '#c9f6ff'; g.lineWidth = 14; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    g.save(); g.rotate(i * PI / 3);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -80); g.moveTo(0, -48); g.lineTo(-22, -68); g.moveTo(0, -48); g.lineTo(22, -68); g.stroke();
    g.restore();
  }
}

const FLAME_FIN = [[-0.3, 0], [-0.2, 0.35], [0.05, 0.72], [0.38, 0.95], [0.22, 0.55], [0.42, 0.3], [0.3, 0]];
function crystal(r, h) {
  const body = new THREE.CylinderGeometry(r, r * 0.85, h, 6); body.translate(0, h / 2, 0);
  const tip = new THREE.ConeGeometry(r, r * 1.8, 6); tip.translate(0, h + r * 0.9, 0);
  return mergeGeometries([body.toNonIndexed(), tip.toNonIndexed()]);
}
function flake(size) {
  const arms = [0, PI / 3, 2 * PI / 3].map(a => { const c = capsule(0.03, size, 6); c.rotateZ(a); return c; });
  return mergeGeometries(arms);
}

function gota(cfg) {
  const steps = [
    { title: 'Cuerpo', parts: ['A1', 'A2', 'B1', ...(cfg.marks ? ['H1'] : [])], text: cfg.stepBody },
    { title: 'Cara', parts: ['C1', 'D1', 'E1', 'G1'], text: 'Los ojos grandes, sus brillos blancos, las mejillas y la boquita en zigzag.' },
    { title: cfg.crestTitle, parts: [...cfg.crestParts, 'A3', 'A4'], text: cfg.stepCrest },
  ];
  return defineKit({
    id: cfg.id, code: cfg.code, name: cfg.name, scale: 'Micro', tagline: 'Bebé I',
    smooth: true, edgeAngle: 70, clear: cfg.clear || [],
    boxColors: cfg.boxColors,
    view: { target: [0, 1.0, 0], dist: 4.8, dir: [0.45, 0.22, 1] },
    shelfScale: 2.5,
    feet: ['body'],
    joints: { body: [null, 0, 0.92, 0], crest: ['body', 0, 0.66, -0.05], tail: ['body', 0, -0.2, -0.86] },
    pose: {
      controls: [
        { k: 'face', label: 'Expresión: normal · feliz · sorpresa · dormida', min: 0, max: 3, step: 1 },
        { k: 'lean', label: 'Cuerpo: adelante / atrás', min: -0.3, max: 0.3 },
        { k: 'tilt', label: 'Cuerpo: ladear', min: -0.35, max: 0.35 },
        { k: 'turn', label: 'Cuerpo: girar', min: -0.9, max: 0.9 },
        { k: 'crest', label: cfg.crestLabel, min: -0.5, max: 0.5 },
      ],
      presets: {
        Normal: {},
        Feliz: { face: 1, lean: -0.12, tilt: 0.12 },
        Sorpresa: { face: 2, lean: -0.2, crest: -0.25 },
        Dormida: { face: 3, lean: 0.15, tilt: -0.2, crest: 0.3 },
      },
      preview: 'Normal',
      apply(J, p) {
        const v = k => +p[k] || 0;
        J.body.rotation.set(v('lean'), v('turn'), v('tilt'));
        J.crest.rotation.set(0, 0, v('crest'));
        J.tail.rotation.set(0, v('crest') * -0.8, 0);
        applyFace(J.body, Math.round(v('face')));
      },
    },
    variants: cfg.variants,
    runners: cfg.runners,
    steps,
    decals: [{ id: 'g1', name: cfg.sealName, part: 'A2', pos: surf(0, 0.18, -1, 1.012), rot: [0, PI, 0], size: [0.4, 0.4], draw: cfg.seal }],
    parts(part, pair) {
      // ===== A: cuerpo =====
      part({ id: 'A1', runner: 'A', name: 'Mitad delantera', joint: 'body', gates: 3, double: true, build(a) { a(half(true)); } });
      part({ id: 'A2', runner: 'A', name: 'Mitad trasera', joint: 'body', req: 'A1', gates: 3, double: true, build(a) { a(half(false)); } });
      const feet = zs => a => { for (const s of [1, -1]) a(egg(0.17, 1.15, 0.7, 1.25), [0.48 * s, -0.74, zs]); };
      part({ id: 'A3', runner: 'A', name: 'Patitas delanteras', joint: 'body', req: 'A2', gates: 2, build: feet(0.4) });
      part({ id: 'A4', runner: 'A', name: 'Patitas traseras', joint: 'body', req: 'A2', gates: 2, build: feet(-0.38) });
      // ===== B: panza =====
      part({ id: 'B1', runner: 'B', name: 'Panza', joint: 'body', req: 'A1', gates: 2, build(a) { a(egg(1, ...BELLY_R), BELLY_C); } });
      // ===== C: ojos =====
      part({ id: 'C1', runner: 'C', name: 'Ojos', joint: 'body', req: 'B1', gates: 1, build(a) {
        for (const s of [1, -1]) { const e = EYE(s); const m = a(egg(0.17, 0.85, 1.1, 0.5), e, faceRot(e)); m.userData.face = 'eye'; }
      } });
      // ===== D: blanco =====
      part({ id: 'D1', runner: 'D', name: 'Brillos de los ojos', joint: 'body', req: 'C1', gates: 1, build(a) {
        for (const s of [1, -1]) {
          const e = EYE(s);
          const m1 = a(egg(0.055, 1, 1, 0.5), [e[0] + 0.04 * s, e[1] + 0.06, e[2] + 0.075]); m1.userData.face = 'shine';
          const m2 = a(egg(0.028, 1, 1, 0.5), [e[0] - 0.04 * s, e[1] - 0.05, e[2] + 0.075]); m2.userData.face = 'shine';
        }
      } });
      // ===== E: mejillas =====
      part({ id: 'E1', runner: 'E', name: 'Mejillas', joint: 'body', req: 'A1', gates: 1, build(a) {
        for (const s of [1, -1]) { const p = surf(0.6 * s, -0.12, 0.78, 0.995); a(egg(0.12, 1.3, 0.75, 0.3), p, faceRot(p)); }
      } });
      // ===== G: boca =====
      part({ id: 'G1', runner: 'G', name: 'Boca', joint: 'body', req: 'B1', gates: 1, build(a) { const m = a(zigzag()); m.userData.face = 'mouth'; } });
      cfg.extraParts(part, { surf, faceRot });
    },
  });
}

export const REPTIFLAMA = gota({
  id: 'reptiflama', code: 'BI-01', name: 'Reptiflama',
  boxColors: ['#3a1a06', '#f07a1e', '#ffd25a'],
  crestTitle: 'Llama y patitas', crestLabel: 'Llama: inclinar', crestParts: ['F1', 'F2'],
  stepBody: 'Une las dos mitades naranjas del cuerpo y pon la panza color crema adelante.',
  stepCrest: 'La llama grande va arriba y la llamita delante de ella. Termina con las cuatro patitas.',
  sealName: 'Sello Llama', seal: drawFlameSeal,
  runners: { A: 'Cuerpo', B: 'Panza', C: 'Ojos', D: 'Blanco', E: 'Mejillas', F: 'Llama', G: 'Boca' },
  variants: {
    original: { name: 'Original', A: 0xf07a1e, B: 0xf3d9ad, C: 0x2a160c, D: 0xffffff, E: 0xf28a8a, F: 0xffa21e, G: 0x3a2215 },
    ambar:    { name: 'Ámbar',    A: 0xf2b52a, B: 0xfff0cf, C: 0x2a160c, D: 0xffffff, E: 0xf5907a, F: 0xff6a1a, G: 0x3a2215 },
    rubi:     { name: 'Rubí',     A: 0xd8324a, B: 0xffe0c8, C: 0x1e0d0a, D: 0xffffff, E: 0xff9aa8, F: 0xffc23a, G: 0x2a1010 },
  },
  extraParts(part) {
    part({ id: 'F1', runner: 'F', name: 'Llama grande', joint: 'crest', req: 'A2', gates: 2, build(a) {
      const g = soft(FLAME_FIN.map(([x, y]) => [x * 0.78, y * 0.72]), 0.22, { bevel: 0.1, segs: 4 }); g.rotateY(PI / 2);
      a(g, [0, -0.04, 0.02], [-0.22, 0, 0]);
    } });
    part({ id: 'F2', runner: 'F', name: 'Llamita', joint: 'crest', req: 'F1', gates: 1, build(a) {
      const g = soft(FLAME_FIN.map(([x, y]) => [x * 0.42, y * 0.4]), 0.13, { bevel: 0.05, segs: 3 }); g.rotateY(PI / 2);
      a(g, [0.06, -0.04, 0.2], [-0.1, 0, -0.35]);
    } });
  },
});

export const LOBOESCARCHA = gota({
  id: 'loboescarcha', code: 'BI-02', name: 'Loboescarcha',
  boxColors: ['#0c2238', '#3fa9ff', '#c9f6ff'],
  clear: ['F'], marks: true,
  crestTitle: 'Cristales y patitas', crestLabel: 'Cristales: inclinar', crestParts: ['F1', 'F2', 'F3'],
  stepBody: 'Une las dos mitades del cuerpo de hielo, pon la panza y los copos de escarcha de los costados.',
  stepCrest: 'El cristal grande al centro, los dos chicos a los lados y la colita de cristal atrás. Termina con las patitas.',
  sealName: 'Sello Copo', seal: drawFlakeSeal,
  runners: { A: 'Cuerpo', B: 'Panza', C: 'Ojos', D: 'Blanco', E: 'Mejillas', F: 'Cristal transparente', G: 'Boca', H: 'Escarcha' },
  variants: {
    glaciar: { name: 'Glaciar', A: 0x8fd0ee, B: 0xeef8fc, C: 0x14243a, D: 0xffffff, E: 0xf6b6c8, F: 0x5fe6ff, G: 0x1d2a44, H: 0x2f6fb0 },
    aurora:  { name: 'Aurora',  A: 0xd9f5ec, B: 0xffffff, C: 0x1a2a2a, D: 0xffffff, E: 0xffc2d8, F: 0x9dffd0, G: 0x1d3a34, H: 0x3fbf9a },
    noche:   { name: 'Noche',   A: 0x3a4f7a, B: 0xcfdcf2, C: 0x0e1424, D: 0xffffff, E: 0xb8a6ff, F: 0x7fd8ff, G: 0x0e1424, H: 0xbfe6ff },
  },
  extraParts(part, { surf: sf, faceRot: fr }) {
    part({ id: 'F1', runner: 'F', name: 'Cristal grande', joint: 'crest', req: 'A2', gates: 1, build(a) {
      a(crystal(0.16, 0.58), [0, -0.06, 0], [-0.15, 0, 0]);
    } });
    part({ id: 'F2', runner: 'F', name: 'Cristales laterales', joint: 'crest', req: 'F1', gates: 2, build(a) {
      for (const s of [1, -1]) a(crystal(0.11, 0.32), [0.22 * s, -0.08, 0.04], [-0.1, 0, -0.55 * s]);
      a(crystal(0.09, 0.26), [0, -0.08, -0.24], [-0.65, 0, 0]);
    } });
    part({ id: 'F3', runner: 'F', name: 'Colita de cristal', joint: 'tail', req: 'A2', gates: 1, build(a) {
      a(crystal(0.12, 0.28), [0, 0, 0], [-1.9, 0, 0]);
      for (const s of [1, -1]) a(crystal(0.08, 0.17), [0.1 * s, 0.03, 0.02], [-1.7, 0, -0.5 * s]);
    } });
    part({ id: 'H1', runner: 'H', name: 'Copos de escarcha', joint: 'body', req: 'A2', gates: 2, build(a) {
      for (const [x, y, z, k] of [[0.92, 0.18, 0.05, 0.26], [0.78, -0.2, -0.5, 0.18], [-0.92, 0.18, 0.05, 0.26], [-0.78, -0.2, -0.5, 0.18], [0.38, 0.55, -0.7, 0.16], [-0.38, 0.55, -0.7, 0.16]]) {
        const p = sf(x, y, z, 1.004);
        a(flake(k), p, fr(p));
      }
    } });
  },
});
