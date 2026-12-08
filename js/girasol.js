// Kit genérico: GIRASOL EN MACETA (versión detallada).
// Maceta de greda mate en dos mitades con borde enrollado y plato; tierra con
// terrones y piedritas; tallo en dos tramos con pelitos y nudos; cuatro hojas
// acorazonadas con borde dentado, plegadas por la nervadura y con sus nervaduras
// en pieza aparte; un botón floral lateral; cáliz con dos coronas de brácteas,
// tres coronas de pétalos con pliegue central y degradado, anillo de flósculos,
// disco con degradado y semillas en espiral áurea; chinita y gota de rocío.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, egg, horn, sph, soft, smooth, shade, smoothstep, rnd, defineKit } from './geo.js';

const GOLDEN = PI * (3 - Math.sqrt(5));
const V3 = THREE.Vector3;

// ---------- tallo ----------
const STEM = new THREE.CatmullRomCurve3([[0, -0.12, 0], [0.06, 1.1, 0], [-0.02, 2.3, 0.08], [0, 3.15, 0.24]].map(p => new V3(...p)));
function stemAt(y) { // punto del tallo a la altura y (búsqueda por muestreo)
  let best = 0, bd = 1e9;
  for (let i = 0; i <= 400; i++) { const t = i / 400, d = Math.abs(STEM.getPoint(t).y - y); if (d < bd) { bd = d; best = t; } }
  return { t: best, p: STEM.getPoint(best) };
}
const stemR = t => 0.1 - 0.035 * t; // se afina hacia arriba
function stemSegment(t0, t1) {
  const n = 24, pts = [];
  for (let i = 0; i <= n; i++) pts.push(STEM.getPoint(t0 + (t1 - t0) * i / n).toArray());
  return horn(pts, stemR(t0), stemR(t1), { tub: 36, rad: 16 });
}
// Pelitos del tallo: conos diminutos hacia afuera, repartidos sin patrón.
function hairs(t0, t1, n, seed) {
  const gs = [];
  for (let i = 0; i < n; i++) {
    const t = t0 + (t1 - t0) * rnd(seed + i * 3.1);
    const p = STEM.getPoint(t), tan = STEM.getTangent(t);
    const a = rnd(seed + i * 7.7) * PI * 2;
    const side = new V3(Math.cos(a), 0, Math.sin(a)).projectOnPlane(tan).normalize();
    const g = new THREE.ConeGeometry(0.005, 0.04, 4);
    g.translate(0, 0.02, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), side.clone().add(tan.clone().multiplyScalar(0.6)).normalize()));
    g.translate(...p.clone().addScaledVector(side, stemR(t) * 0.92).toArray());
    gs.push(g.toNonIndexed());
  }
  return mergeGeometries(gs);
}

// ---------- maceta (perfil de greda) ----------
const POT = [[0.8, 0.1], [0.84, 0.16], [0.9, 0.62], [0.96, 1.1], [0.99, 1.36]];
function potHalf(front) {
  const prof = [[0, 0.1], ...smooth(POT, 24), [0.92, 1.4], [0, 1.4]];
  const g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), 32, front ? -PI / 2 : PI / 2, PI);
  // tapas del corte, en el plano z = 0 (a los dos lados del eje)
  const sh = new THREE.Shape(); prof.forEach(([r, y], i) => (i ? sh.lineTo(r, y) : sh.moveTo(r, y)));
  const c1 = new THREE.ShapeGeometry(sh), c2 = new THREE.ShapeGeometry(sh);
  c2.scale(-1, 1, 1);
  const parts = [g, c1, c2].map(x => { const n = x.toNonIndexed(); n.deleteAttribute('uv'); n.deleteAttribute('normal'); return n; });
  const out = mergeGeometries(parts);
  out.computeVertexNormals();
  // más oscura abajo y una franja más oscura a media altura (como una greda real)
  return shade(out, (x, y) => 0.72 + 0.3 * smoothstep(0.1, 1.2, y) - 0.06 * Math.exp(-(((y - 0.62) / 0.05) ** 2)));
}

// ---------- pétalos ----------
// Pétalo alargado y puntudo, con pliegue central en "V", punta curvada hacia atrás
// y degradado: base más oscura, punta más clara.
function petal(len, w, fold, curl, k) {
  const out = [[0, 0], [w * 0.5, len * 0.08], [w * 0.95, len * 0.32], [w, len * 0.55], [w * 0.72, len * 0.82], [w * 0.28, len * 0.96], [0, len]];
  const pts = out.concat(out.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
  const g = soft(pts, 0.016, { bevel: 0.008, segs: 2, curve: 18 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) / len;
    p.setZ(i, p.getZ(i) + fold * Math.abs(x) / w * 0.06 - curl * y * y * len * 0.22 + 0.012 * Math.sin(y * 9 + k));
  }
  g.computeVertexNormals();
  return shade(g, (x, y) => 0.82 + 0.26 * smoothstep(0, len * 0.7, y) + 0.04 * (rnd(k) - 0.5));
}
function petalRing(n, r0, len, w, cup, { offset = 0, z = 0, fold = 1, curl = 0.25, seed = 1, jit = 0.12 } = {}) {
  const gs = [];
  for (let i = 0; i < n; i++) {
    const k = seed * 31 + i;
    const L = len * (0.9 + 0.18 * rnd(k)), g = petal(L, w, fold, curl, k);
    g.rotateY((rnd(k + 9) - 0.5) * 0.5);
    g.translate(0, r0, 0);
    g.rotateX(-cup - (rnd(k + 5) - 0.5) * 0.15);
    g.rotateZ(offset + (i + (rnd(k + 2) - 0.5) * jit) * 2 * PI / n);
    g.translate(0, 0, z);
    gs.push(g);
  }
  return mergeGeometries(gs);
}
// Brácteas del cáliz: hojitas verdes puntudas que abrazan la flor por detrás.
function bracts(n, r0, len, cup, z, seed) {
  const gs = [];
  for (let i = 0; i < n; i++) {
    const k = seed * 17 + i, L = len * (0.85 + 0.3 * rnd(k));
    const g = soft([[0, 0], [0.08, L * 0.3], [0.06, L * 0.75], [0, L], [-0.06, L * 0.75], [-0.08, L * 0.3]], 0.02, { bevel: 0.01, segs: 2, curve: 14 });
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const y = p.getY(j) / L; p.setZ(j, p.getZ(j) - 0.25 * y * y * L); }
    g.computeVertexNormals();
    shade(g, (x, y) => 0.78 + 0.35 * (y / L));
    g.translate(0, r0, 0); g.rotateX(-cup); g.rotateZ(i * 2 * PI / n + rnd(k) * 0.2); g.translate(0, 0, z);
    gs.push(g);
  }
  return mergeGeometries(gs);
}
// Semillas en espiral áurea sobre el domo del disco (centro verdoso, borde oscuro).
function seeds(n, R, domeH) {
  const gs = [];
  for (let i = 1; i <= n; i++) {
    const r = R * Math.sqrt(i / n) * 0.96, a = i * GOLDEN;
    const z = domeH * Math.sqrt(Math.max(0, 1 - (r / R) ** 2));
    const s = 0.022 + 0.02 * (r / R);
    const g = new THREE.OctahedronGeometry(s, 0);
    g.scale(0.75, 1.25, 0.55);
    g.rotateZ(a - PI / 2);
    g.translate(r * Math.cos(a), r * Math.sin(a), z + 0.065);
    const tone = r / R;
    shade(g, () => [1.25 - 0.45 * tone, 1.3 - 0.5 * tone, 0.9 - 0.3 * tone]);
    gs.push(g);
  }
  return mergeGeometries(gs);
}
// Flósculos: tubitos del borde del disco, la corona dorada que rodea las semillas.
function florets(n, R) {
  const gs = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2 * PI / n + rnd(i) * 0.05, r = R * (0.9 + 0.08 * rnd(i + 3));
    const g = new THREE.CylinderGeometry(0.018, 0.024, 0.11, 6);
    g.rotateZ(-0.6);          // inclinado hacia afuera
    g.rotateY(PI / 2);        // eje en el plano x-z → mira hacia +z (frente de la flor)
    g.rotateX(-PI / 2);
    g.rotateZ(a);
    g.translate(r * Math.cos(a), r * Math.sin(a), 0.1);
    gs.push(shade(g.toNonIndexed(), () => 0.85 + 0.3 * rnd(i + 40)));
  }
  return mergeGeometries(gs);
}

// ---------- hojas ----------
// Hoja acorazonada con borde dentado. Se arma en coordenadas de lámina (x ancho,
// y largo) y leafXf la deforma (pliegue, caída, ondas) y la acuesta apuntando a +x·s.
// Las nervaduras usan la misma transformación, así quedan pegadas a la lámina.
const PETIOLE = 0.32;
function leafXf(L, W, s, droop) {
  return (x, y, z = 0) => {
    const t = y / L;
    const zz = z + 0.035 * Math.abs(x) / W * L - droop * t * t * L * 0.3 + 0.03 * Math.sin(t * 11) * Math.abs(x) / W;
    const v = new V3(PETIOLE + y, zz, x); // largo hacia +x, ancho hacia z, cara hacia +y
    if (s < 0) { v.x = -v.x; v.z = -v.z; }
    return v;
  };
}
function leafHalfOutline(L, W) {
  const N = 44, R = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    let w = W * Math.pow(Math.sin(PI * Math.min(1, t * 1.02)), 0.8) * (1 - 0.3 * t) + W * 0.3 * Math.exp(-(((t - 0.06) / 0.07) ** 2));
    if (t > 0.08 && t < 0.97) w *= 1 + (i % 2 ? 0.07 : -0.03);
    R.push([w, L * (t - 0.1 * Math.sin(PI * Math.min(1, t / 0.24)))]);
  }
  R[0] = [0, 0]; R[N] = [0, L];
  return R;
}
const leafOutline = (L, W) => { const R = leafHalfOutline(L, W); return R.concat(R.slice(1, -1).reverse().map(([x, y]) => [-x, y])); };
// Lámina con relieve: grilla que sigue el contorno (curva suave en vez de facetas)
// y un canto fino alrededor con los dientes del borde.
function leafBlade(L, W, s, droop) {
  const xf = leafXf(L, W, s, droop);
  const half = leafHalfOutline(L, W);
  const widthAt = yy => { let w = 0; for (let i = 1; i < half.length; i++) if (half[i][1] >= yy) { const [w0, y0] = half[i - 1], [w1, y1] = half[i]; w = w0 + (w1 - w0) * ((yy - y0) / Math.max(1e-6, y1 - y0)); break; } return Math.max(0, w); };
  const NU = 12, NV = 36, top = [], bot = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const y = L * 0.005 + (L * 0.99) * (j / NV), w = widthAt(y) * 0.97, x = (i / NU * 2 - 1) * w;
    top.push(xf(x, y, 0.012)); bot.push(xf(x, y, -0.012));
  }
  const pos = [], idx = [], P = (v) => pos.push(v.x, v.y, v.z);
  top.forEach(P); bot.forEach(P);
  const n = top.length, id = (i, j) => j * (NU + 1) + i;
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) {
    const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
    idx.push(a, b, c, a, c, d, n + a, n + c, n + b, n + a, n + d, n + c); // s = -1 es un giro (no un espejo): mismo orden
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // canto dentado
  const sh = new THREE.Shape();
  leafOutline(L, W).forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const holePts = [];
  for (let j = 0; j <= NV; j++) { const y = L * 0.005 + L * 0.99 * j / NV; holePts.push([widthAt(y) * 0.95, y]); }
  const hole = holePts.concat(holePts.slice(1, -1).reverse().map(([x, y]) => [-x, y]));
  sh.holes.push(new THREE.Path(hole.reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  const rim = new THREE.ExtrudeGeometry(sh, { depth: 0.024, bevelEnabled: false, curveSegments: 2 });
  rim.translate(0, 0, -0.012);
  rim.deleteAttribute('uv');
  const p = rim.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = xf(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, v.x, v.y, v.z); }
  rim.computeVertexNormals();
  const out = mergeGeometries([g.toNonIndexed(), rim.toNonIndexed()]);
  // más clara hacia el borde y en la punta
  return shade(out, (x, y, z) => { const d = Math.hypot(Math.abs(x) - PETIOLE, z) / L; return 0.78 + 0.3 * smoothstep(0.1, 1, d); });
}
function leafVeins(L, W, s, droop) {
  const xf = leafXf(L, W, s, droop), gs = [];
  const line = (pts, r0, r1) => gs.push(horn(pts.map(([x, y]) => xf(x, y, 0.02).toArray()), r0, r1, { tub: 14, rad: 6 }));
  line([[0, 0], [0, L * 0.35], [0, L * 0.7], [0, L * 0.95]], 0.022, 0.006);
  for (const [t, k] of [[0.18, 0.9], [0.36, 0.75], [0.54, 0.58], [0.7, 0.4]]) for (const sg of [1, -1]) {
    const y0 = L * t;
    line([[0, y0], [sg * W * 0.3 * k, y0 + L * 0.08], [sg * W * 0.62 * k, y0 + L * 0.2]], 0.012, 0.004);
  }
  return mergeGeometries(gs.map(g => g.toNonIndexed()));
}
const petiole = s => horn([[0, 0, 0], [0.16 * s, 0.03, 0], [PETIOLE * s, 0.03, 0]], 0.045, 0.03, { tub: 10, rad: 8 });

// ---------- calcomanías ----------
function drawTag(g, W, H) {
  g.fillStyle = '#f6efe2'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#8a5a2a'; g.lineWidth = 8; g.strokeRect(6, 6, W - 12, H - 12);
  g.font = '800 64px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#6a3e18'; g.fillText('Girasol', W / 2, H / 2 + 4);
}
function drawSun(g, W, H) {
  g.translate(W / 2, H / 2);
  g.fillStyle = '#ffc21a';
  for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * PI / 6); g.beginPath(); g.moveTo(-14, -60); g.lineTo(0, -110); g.lineTo(14, -60); g.fill(); g.restore(); }
  g.beginPath(); g.arc(0, 0, 58, 0, PI * 2); g.fill();
  g.fillStyle = '#6a3e18'; g.beginPath(); g.arc(0, 0, 34, 0, PI * 2); g.fill();
}

// ---------- articulaciones ----------
const LEAVES = [ // [articulación, altura en el tallo, lado, giro alrededor del tallo, largo, inclinación]
  ['leafA', 0.95, 1, 0.35, 1.55, 0.3],
  ['leafB', 1.4, -1, -0.5, 1.45, 0.28],
  ['leafC', 2.05, 1, -0.9, 1.15, 0.38],
  ['leafD', 2.45, -1, 0.7, 1.0, 0.42],
];
const BUD_Y = 2.72;
const top = STEM.getPoint(1);
const joints = { pot: [null, 0, 0, 0], stem: ['pot', 0, 1.5, 0], head: ['stem', top.x, top.y + 0.05, top.z] };
for (const [j, y] of LEAVES) joints[j] = ['stem', ...stemAt(y).p.toArray()];
joints.bud = ['stem', ...stemAt(BUD_Y).p.toArray()];
const leafCfg = Object.fromEntries(LEAVES.map(([j, , s, yaw, L, tilt]) => [j, { s, yaw, L, W: L * 0.62, tilt, droop: 0.9 }]));
// Punto sobre la cara de una hoja (para la chinita y la gota).
function onLeaf(j, u, v) { const c = leafCfg[j]; return leafXf(c.L, c.W, c.s, c.droop)(v * c.W, u * c.L, 0.012); }

export const GIRASOL = defineKit({
  id: 'girasol', code: 'FL-01', name: 'Girasol en maceta', scale: '1/4', tagline: 'Jardín',
  smooth: true, edgeAngle: 70, clear: [], glass: ['E'], matte: ['A', 'B'],
  boxColors: ['#1d3a1a', '#ffc21a', '#c8643c'],
  view: { target: [0, 2.9, 0], dist: 10.5, dir: [0.55, 0.15, 1] },
  shelfScale: 1.45,
  feet: ['pot'],
  joints,
  pose: {
    controls: [
      { k: 'nod', label: 'Flor: subir / bajar', min: -0.5, max: 0.7 },
      { k: 'turn', label: 'Flor: girar', min: -1.2, max: 1.2 },
      { k: 'sway', label: 'Tallo: inclinar al lado', min: -0.2, max: 0.2 },
      { k: 'bend', label: 'Tallo: adelante / atrás', min: -0.15, max: 0.15 },
      { k: 'leaves', label: 'Hojas: subir / bajar', min: -0.4, max: 0.4 },
      { k: 'bud', label: 'Botón: inclinar', min: -0.4, max: 0.5 },
    ],
    presets: {
      Normal: {},
      'Al sol': { nod: -0.35, bend: -0.05, leaves: 0.2, bud: -0.2 },
      Tímido: { nod: 0.55, turn: 0.6, sway: 0.06, bud: 0.3 },
      Viento: { sway: 0.16, turn: -0.4, leaves: -0.3, nod: 0.15, bud: 0.4 },
    },
    preview: 'Normal',
    apply(J, p) {
      const v = k => +p[k] || 0;
      J.stem.rotation.set(v('bend'), v('turn'), v('sway'));
      J.head.rotation.set(0.22 + v('nod'), 0, 0);
      for (const [j, c] of Object.entries(leafCfg)) J[j].rotation.set(0, c.yaw, c.s * (c.tilt + v('leaves')));
      J.bud.rotation.set(0, 2.4, 0.5 + v('bud'));
    },
  },
  variants: {
    girasol:   { name: 'Clásico',   A: 0xc0653e, B: 0x3b2618, C: 0xb8b2a8, D: 0x3f8f3a, L: 0x9ccf6a, F: 0xffc21a, G: 0xffa81a, H: 0x5a3214, M: 0xd99a1a, K: 0x3a2410, I: 0xd8202a, J: 0x141414, E: 0xd8f0ff },
    atardecer: { name: 'Atardecer', A: 0x2f5f9a, B: 0x3b2618, C: 0xd8d0c0, D: 0x2f7a3a, L: 0x8cc05a, F: 0xff6a2a, G: 0xd8322a, H: 0x3a1c10, M: 0xffb01a, K: 0x24120a, I: 0xffc21a, J: 0x141414, E: 0xd8f0ff },
    limon:     { name: 'Limón',     A: 0xe8e2d4, B: 0x4a3020, C: 0x9aa4ae, D: 0x5aa84a, L: 0xb8e08a, F: 0xfff27a, G: 0xffd23a, H: 0x6a4a1a, M: 0xe8c23a, K: 0x4a3414, I: 0xd8202a, J: 0x141414, E: 0xd8f0ff },
  },
  runners: { A: 'Maceta', B: 'Tierra', C: 'Piedritas', D: 'Verde', L: 'Verde claro', F: 'Pétalos', G: 'Pétalos medios', H: 'Disco', M: 'Flósculos', K: 'Semillas', I: 'Chinita', J: 'Negro', E: 'Rocío' },
  steps: [
    { title: 'Maceta', parts: ['A1', 'A2', 'A3', 'A4'], text: 'El plato, las dos mitades de la maceta (encajan por el costado) y el borde enrollado que las une.' },
    { title: 'Tierra', parts: ['B1', 'B2', 'C1'], text: 'La tierra, los terrones y las piedritas encima.' },
    { title: 'Tallo', parts: ['D1', 'D2', 'L1'], text: 'Clava el tramo bajo del tallo, encaja el tramo alto y ponle los pelitos.' },
    { title: 'Hojas', parts: ['D3', 'D4', 'D5', 'D6', 'L2', 'L3', 'L4', 'L5'], text: 'Cuatro hojas, de la más grande (abajo) a la más chica (arriba). Después las nervaduras de cada una.' },
    { title: 'Botón floral', parts: ['D7', 'D8', 'G2'], text: 'Un botón que todavía no abre: su tallito, el capullo verde y las puntitas que asoman.' },
    { title: 'Flor', parts: ['D9', 'D10', 'D11', 'F1', 'G1', 'F2', 'H1', 'M1', 'K1'], text: 'El cáliz y sus dos coronas de brácteas; luego tres coronas de pétalos (exterior, media e interior), el disco, los flósculos del borde y las semillas en espiral.' },
    { title: 'Detalles', parts: ['I1', 'J1', 'E1'], text: 'Una chinita en la hoja de abajo y una gota de rocío en otra hoja.' },
  ],
  decals: [
    { id: 'p1', name: 'Etiqueta', part: 'A2', pos: [0, 0.72, 0.955], rot: [-0.1, 0, 0], size: [0.72, 0.26], draw: drawTag, cw: 320, ch: 116 },
    { id: 'p2', name: 'Sol', part: 'A3', pos: [0, 0.72, -0.955], rot: [0.1, PI, 0], size: [0.42, 0.42], draw: drawSun },
  ],
  parts(part) {
    const lathed = (prof, seg = 56) => { const g = new THREE.LatheGeometry(smooth(prof, 30).map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), seg); g.computeVertexNormals(); return g; };
    // ===== A: maceta =====
    part({ id: 'A1', runner: 'A', name: 'Plato', joint: 'pot', gates: 2, build(a) {
      a(shade(lathed([[0, 0], [1.08, 0], [1.2, 0.04], [1.27, 0.16], [1.2, 0.19], [1.08, 0.09], [0, 0.09]]), (x, y) => 0.8 + 0.25 * smoothstep(0, 0.18, y)));
    } });
    part({ id: 'A2', runner: 'A', name: 'Maceta (frente)', joint: 'pot', req: 'A1', gates: 3, double: true, build(a) { a(potHalf(true)); } });
    part({ id: 'A3', runner: 'A', name: 'Maceta (atrás)', joint: 'pot', req: 'A2', gates: 3, double: true, build(a) { a(potHalf(false)); } });
    part({ id: 'A4', runner: 'A', name: 'Borde enrollado', joint: 'pot', req: 'A3', gates: 2, build(a) {
      a(shade(lathed([[0.92, 1.3], [1.04, 1.32], [1.12, 1.4], [1.14, 1.55], [1.09, 1.64], [0.97, 1.64], [0.93, 1.55], [0.93, 1.32]]), (x, y) => 0.82 + 0.28 * smoothstep(1.3, 1.62, y)));
      for (const y of [1.44, 1.53]) a(new THREE.TorusGeometry(1.137, 0.012, 6, 64), [0, y, 0], [PI / 2, 0, 0]); // ranuras
    } });
    // ===== B: tierra / C: piedritas =====
    part({ id: 'B1', runner: 'B', name: 'Tierra', joint: 'pot', req: 'A3', gates: 1, build(a) {
      const g = new THREE.CircleGeometry(0.95, 48);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y); p.setZ(i, 0.06 * (1 - r) + 0.018 * Math.sin(x * 14) * Math.cos(y * 11)); }
      g.rotateX(-PI / 2); g.translate(0, 1.48, 0); g.deleteAttribute('uv'); g.computeVertexNormals();
      a(shade(g, (x, y, z) => 0.8 + 0.3 * rnd(Math.round(x * 40) + Math.round(z * 40) * 97)));
      a(new THREE.CylinderGeometry(0.95, 0.94, 0.08, 48), [0, 1.44, 0]);
    } });
    part({ id: 'B2', runner: 'B', name: 'Terrones', joint: 'pot', req: 'B1', gates: 1, build(a) {
      const gs = [];
      for (let i = 0; i < 18; i++) {
        const r = 0.2 + 0.68 * rnd(i * 2.3), t = rnd(i * 5.1) * PI * 2;
        const g = new THREE.IcosahedronGeometry(0.04 + 0.04 * rnd(i), 0);
        g.scale(1.3, 0.6, 1);
        g.translate(Math.cos(t) * r, 1.52 + 0.03 * (1 - r), Math.sin(t) * r);
        gs.push(g.toNonIndexed());
      }
      a(mergeGeometries(gs));
    } });
    part({ id: 'C1', runner: 'C', name: 'Piedritas', joint: 'pot', req: 'B1', gates: 1, build(a) {
      const gs = [];
      for (let i = 0; i < 16; i++) {
        const r = 0.28 + 0.6 * rnd(i * 1.7 + 4), t = rnd(i * 3.9 + 2) * PI * 2;
        const g = new THREE.DodecahedronGeometry(0.045 + 0.035 * rnd(i + 11), 0);
        g.scale(1.25, 0.6, 1);
        g.translate(Math.cos(t) * r, 1.53, Math.sin(t) * r);
        gs.push(shade(g.toNonIndexed(), () => 0.8 + 0.4 * rnd(i + 20)));
      }
      a(mergeGeometries(gs));
    } });
    // ===== D/L: tallo =====
    const tMid = stemAt(1.75).t;
    part({ id: 'D1', runner: 'D', name: 'Tallo (tramo bajo)', joint: 'stem', req: 'B1', gates: 2, build(a) {
      a(stemSegment(0, tMid + 0.02));
      a(sph(stemR(tMid) * 1.1, 16), STEM.getPoint(tMid).toArray()); // nudo de unión
    } });
    part({ id: 'D2', runner: 'D', name: 'Tallo (tramo alto)', joint: 'stem', req: 'D1', gates: 2, build(a) {
      a(stemSegment(tMid, 1));
      for (const [, y] of LEAVES) a(sph(stemR(stemAt(y).t) * 1.12, 14), stemAt(y).p.toArray()); // nudos de las hojas
    } });
    part({ id: 'L1', runner: 'L', name: 'Pelitos del tallo', joint: 'stem', req: 'D2', gates: 1, build(a) { a(hairs(0.05, 0.97, 220, 7)); } });
    // ===== hojas: lámina (D) + nervaduras (L) =====
    [['D3', 'L2', 'leafA', 'grande'], ['D4', 'L3', 'leafB', 'grande'], ['D5', 'L4', 'leafC', 'mediana'], ['D6', 'L5', 'leafD', 'chica']].forEach(([d, l, j, size], i) => {
      const c = leafCfg[j], lado = c.s > 0 ? 'izq.' : 'der.';
      part({ id: d, runner: 'D', name: `Hoja ${size} ${lado}`, joint: j, req: i < 2 ? 'D1' : 'D2', gates: 2, build(a) {
        a(petiole(c.s));
        a(leafBlade(c.L, c.W, c.s, c.droop));
      } });
      part({ id: l, runner: 'L', name: `Nervaduras (hoja ${size} ${lado})`, joint: j, req: d, gates: 1, build(a) { a(leafVeins(c.L, c.W, c.s, c.droop)); } });
    });
    // ===== botón floral =====
    const budTip = [0.5, 0.55, 0];
    part({ id: 'D7', runner: 'D', name: 'Tallito del botón', joint: 'bud', req: 'D2', gates: 1, build(a) {
      a(horn([[0, 0, 0], [0.2, 0.12, 0], [0.4, 0.38, 0], budTip], 0.05, 0.04, { tub: 16, rad: 10 }));
    } });
    part({ id: 'D8', runner: 'D', name: 'Capullo', joint: 'bud', req: 'D7', gates: 1, build(a) {
      const g = bracts(12, 0.05, 0.36, 1.35, 0, 3);
      g.rotateX(-PI / 2); g.translate(budTip[0], budTip[1] + 0.06, budTip[2]);
      a(g);
      a(egg(0.15, 1, 0.8, 1), [budTip[0], budTip[1] + 0.06, budTip[2]]);
    } });
    part({ id: 'G2', runner: 'G', name: 'Puntitas del botón', joint: 'bud', req: 'D8', gates: 1, build(a) {
      const g = petalRing(10, 0.02, 0.32, 0.06, 1.42, { curl: 0, fold: 0.6, seed: 9 });
      g.rotateX(-PI / 2); g.translate(budTip[0], budTip[1] + 0.12, budTip[2]);
      a(g);
    } });
    // ===== flor =====
    part({ id: 'D9', runner: 'D', name: 'Cáliz', joint: 'head', req: 'D2', gates: 1, build(a) {
      a(shade(egg(0.64, 1, 1, 0.32, 40), (x, y, z) => 0.75 + 0.35 * smoothstep(-0.2, 0.05, z)), [0, 0, -0.14]);
      a(horn([[0, 0, -0.36], [0, -0.03, -0.18], [0, -0.06, 0]], 0.11, 0.075, { tub: 8, rad: 12 }));
    } });
    part({ id: 'D10', runner: 'D', name: 'Brácteas exteriores', joint: 'head', req: 'D9', gates: 2, build(a) { a(bracts(16, 0.5, 0.48, 0.95, -0.16, 1)); } });
    part({ id: 'D11', runner: 'D', name: 'Brácteas interiores', joint: 'head', req: 'D10', gates: 2, build(a) { a(bracts(14, 0.46, 0.36, 0.7, -0.1, 2)); } });
    part({ id: 'F1', runner: 'F', name: 'Pétalos exteriores', joint: 'head', req: 'D11', gates: 3, build(a) {
      a(petalRing(24, 0.44, 0.95, 0.2, 0.26, { z: -0.08, seed: 1, curl: 0.22, jit: 0.05 }));
    } });
    part({ id: 'G1', runner: 'G', name: 'Pétalos medios', joint: 'head', req: 'F1', gates: 3, build(a) {
      a(petalRing(22, 0.44, 0.8, 0.18, 0.36, { offset: PI / 22, z: -0.04, seed: 2, curl: 0.16, jit: 0.05 }));
    } });
    part({ id: 'F2', runner: 'F', name: 'Pétalos interiores', joint: 'head', req: 'G1', gates: 2, build(a) {
      a(petalRing(20, 0.42, 0.55, 0.15, 0.55, { offset: PI / 10, z: -0.01, seed: 3, curl: 0.08, jit: 0.05 }));
    } });
    part({ id: 'H1', runner: 'H', name: 'Disco central', joint: 'head', req: 'F2', gates: 2, build(a) {
      a(shade(egg(0.62, 1, 1, 0.3, 40), (x, y) => { const r = Math.hypot(x, y) / 0.62; return [0.6 + 0.5 * r, 0.75 + 0.35 * r, 0.5 + 0.4 * r]; }), [0, 0, 0.02]);
    } });
    part({ id: 'M1', runner: 'M', name: 'Flósculos', joint: 'head', req: 'H1', gates: 2, build(a) { a(florets(64, 0.6)); } });
    part({ id: 'K1', runner: 'K', name: 'Semillas', joint: 'head', req: 'H1', gates: 2, build(a) { a(seeds(420, 0.56, 0.18)); } });
    // ===== detalles =====
    const bug = onLeaf('leafA', 0.55, 0.2);
    part({ id: 'I1', runner: 'I', name: 'Caparazón de chinita', joint: 'leafA', req: 'D3', gates: 1, build(a) {
      const g = new THREE.SphereGeometry(0.13, 24, 14, 0, PI * 2, 0, PI / 2);
      g.scale(1, 0.75, 1.15);
      a(shade(g, (x, y) => 0.8 + 0.4 * (y / 0.1)), [bug.x, bug.y, bug.z]);
    } });
    part({ id: 'J1', runner: 'J', name: 'Cabeza, patas y puntos', joint: 'leafA', req: 'I1', gates: 1, build(a) {
      const [x0, y0, z0] = [bug.x, bug.y, bug.z];
      a(egg(0.065, 1, 0.8, 0.8), [x0, y0 + 0.02, z0 + 0.15]);
      a(new THREE.BoxGeometry(0.012, 0.012, 0.28), [x0, y0 + 0.095, z0]);
      for (const [dx, dz] of [[0.06, 0.04], [-0.06, 0.04], [0.07, -0.06], [-0.07, -0.06], [0, -0.11]]) a(egg(0.026, 1, 0.5, 1), [x0 + dx, y0 + 0.085 - Math.abs(dx) * 0.5, z0 + dz]);
      for (const sx of [1, -1]) for (const dz of [-0.06, 0, 0.06]) a(horn([[x0 + sx * 0.1, y0 + 0.01, z0 + dz], [x0 + sx * 0.16, y0 - 0.02, z0 + dz * 1.4]], 0.01, 0.007, { tub: 4, rad: 5 }));
      for (const sx of [1, -1]) a(horn([[x0 + sx * 0.02, y0 + 0.06, z0 + 0.19], [x0 + sx * 0.06, y0 + 0.1, z0 + 0.27]], 0.006, 0.004, { tub: 4, rad: 5 }));
    } });
    const drop = onLeaf('leafC', 0.45, -0.25);
    part({ id: 'E1', runner: 'E', name: 'Gota de rocío', joint: 'leafC', req: 'D5', gates: 1, build(a) {
      a(egg(0.075, 1, 0.62, 1.1, 24), [drop.x, drop.y + 0.02, drop.z]);
    } });
  },
});
