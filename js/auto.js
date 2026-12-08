// Kit genérico: AUTO CLÁSICO (cupé de los años 50 de diseño propio, sin marca ni
// modelo real). Carrocería por paneles, como un kit de autos real: trompa, cola,
// capó, maletero, techo con pilares, paneles traseros, aletas traseras y dos puertas
// que se abren. Adentro: piso con túnel, tablero con instrumentos, volante, dos
// butacas y asiento trasero tapizados, y tapiz de puertas. Por fuera: cromados
// (parachoques, parrilla, molduras, manillas, espejos, adorno del capó, antena,
// escape), vidrios ahumados, focos y luces traseras que brillan, y ruedas con banda
// blanca y tapacubos que doblan y ruedan.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, egg, lathe, horn, ring, capsule, soft, shade, defineKit } from './geo.js';

const HW = 1.12;                         // media anchura exterior de la carrocería
const WHEEL_Y = 0.57, WHEEL_Z = 1.9, WHEEL_X = 1.0, ARCH = 0.66;
const DOOR_HINGE = [HW, 0.85, 1.14];     // bisagra de la puerta izq. (la der. es espejo)

const smoothGeo = g => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); g.computeVertexNormals(); return g; };
// Panel de ancho completo: contorno lateral (z adelante, y arriba) extruido a lo ancho.
function full(shape, half = HW, bev = 0.07) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: 2 * (half - bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelSegments: 4, curveSegments: 28 });
  g.translate(0, 0, -(half - bev));
  g.rotateY(-PI / 2);
  return smoothGeo(g);
}
// Panel lateral delgado (puertas, paneles traseros): su cara exterior queda en x = s·outer.
function sidePanel(shape, s, outer = HW, thk = 0.1, bev = 0.02) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: thk - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 24 });
  g.translate(0, 0, -(thk - 2 * bev) / 2);
  g.rotateY(-PI / 2);
  g.translate(s * (outer - thk / 2), 0, 0);
  return smoothGeo(g);
}
const poly = pts => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); return s; };
// Vidrio entre dos puntos del perfil (parabrisas / luneta).
function slopeGlass(z0, y0, z1, y1, w) {
  const dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dy, dz);
  const g = new THREE.BoxGeometry(w, len, 0.03);
  g.rotateX(Math.atan2(dz, dy));
  g.translate(0, (y0 + y1) / 2, (z0 + z1) / 2);
  return g;
}
// Lo que va en la puerta se arma en coordenadas del auto y se pasa a las de la bisagra.
const atDoor = (g, s) => { g.translate(-s * DOOR_HINGE[0], -DOOR_HINGE[1], -DOOR_HINGE[2]); return g; };
const atDoorPos = (p, s) => [p[0] - s * DOOR_HINGE[0], p[1] - DOOR_HINGE[1], p[2] - DOOR_HINGE[2]];

// ---------- contornos ----------
function frontShape() {
  const s = new THREE.Shape();
  s.moveTo(3.05, 0.42);
  s.quadraticCurveTo(3.02, 0.3, 2.56, 0.3);
  s.lineTo(2.56, WHEEL_Y);
  s.absarc(WHEEL_Z, WHEEL_Y, ARCH, 0, PI, false);
  s.lineTo(1.22, WHEEL_Y);
  s.lineTo(1.22, 1.27);
  s.lineTo(2.7, 1.27);
  s.quadraticCurveTo(3.1, 1.24, 3.12, 0.95);
  s.quadraticCurveTo(3.14, 0.6, 3.05, 0.42);
  return s;
}
function rearShape() {
  const a0 = Math.acos((1.9 - 1.68) / ARCH);
  const s = new THREE.Shape();
  s.moveTo(-1.68, 1.3);
  s.lineTo(-1.68, WHEEL_Y + ARCH * Math.sin(a0));
  s.absarc(-WHEEL_Z, WHEEL_Y, ARCH, a0, PI, false);
  s.lineTo(-2.56, 0.3);
  s.quadraticCurveTo(-3.04, 0.3, -3.08, 0.7);
  s.quadraticCurveTo(-3.1, 1.2, -2.86, 1.3);
  s.lineTo(-1.68, 1.3);
  return s;
}
function quarterShape() {
  const a1 = Math.acos((1.9 - 1.62) / ARCH);
  const s = new THREE.Shape();
  s.moveTo(-0.18, 0.33);
  s.lineTo(-1.24, 0.33);
  s.lineTo(-1.24, WHEEL_Y);
  s.absarc(-WHEEL_Z, WHEEL_Y, ARCH, 0, a1, false);
  s.lineTo(-1.62, 1.32);
  s.lineTo(-0.18, 1.36);
  return s;
}
const DOOR = [[1.14, 0.33], [1.14, 1.36], [-0.14, 1.38], [-0.14, 0.33]];
function hoodShape() {
  const s = new THREE.Shape();
  s.moveTo(1.22, 1.27); s.lineTo(2.7, 1.27);
  s.quadraticCurveTo(2.92, 1.26, 2.98, 1.2); s.lineTo(3.03, 1.22);
  s.quadraticCurveTo(2.98, 1.34, 2.72, 1.35); s.lineTo(1.22, 1.36);
  return s;
}
function trunkShape() {
  const s = new THREE.Shape();
  s.moveTo(-1.68, 1.3); s.lineTo(-2.86, 1.3);
  s.quadraticCurveTo(-3.0, 1.28, -3.04, 1.2); s.lineTo(-3.08, 1.22);
  s.quadraticCurveTo(-3.04, 1.38, -2.86, 1.39); s.lineTo(-1.68, 1.39);
  return s;
}
function roofShape() {
  const s = new THREE.Shape();
  s.moveTo(0.42, 1.86);
  s.quadraticCurveTo(0.25, 1.94, 0, 1.945); s.lineTo(-0.8, 1.945);
  s.quadraticCurveTo(-1.0, 1.94, -1.06, 1.86); s.lineTo(-0.99, 1.82);
  s.quadraticCurveTo(-0.95, 1.875, -0.8, 1.875); s.lineTo(0, 1.875);
  s.quadraticCurveTo(0.22, 1.87, 0.36, 1.82);
  return s;
}
// Butaca: cojín y respaldo con pliegues (el sombreado marca las costuras).
function seat(z0, z1, w, x, backTop = 1.3) {
  const pleat = (px) => 0.86 + 0.14 * Math.abs(Math.cos(px * 26));
  const c = soft([[z0, 0.48], [z1, 0.48], [z1 + 0.03, 0.6], [z1 - 0.04, 0.7], [z0 + 0.05, 0.68], [z0 - 0.02, 0.6]], w, { bevel: 0.04, segs: 3, curve: 20 });
  c.rotateY(-PI / 2); c.translate(x, 0, 0);
  const b = soft([[z0 - 0.02, 0.6], [z0 + 0.16, 0.64], [z0 + 0.02, backTop], [z0 - 0.12, backTop + 0.03], [z0 - 0.18, backTop - 0.06]], w, { bevel: 0.04, segs: 3, curve: 20 });
  b.rotateY(-PI / 2); b.translate(x, 0, 0);
  return [shade(c, px => pleat(px)), shade(b, px => pleat(px))];
}
function tire() { return lathe([[0.3, -0.22], [0.48, -0.24], [0.55, -0.17], [0.57, 0], [0.55, 0.17], [0.48, 0.24], [0.3, 0.22]], { seg: 40, n: 24 }); }
const side = (g, s) => { g.rotateZ(-PI / 2 * s); return g; }; // eje de la rueda hacia afuera

function drawPlate(g, W, H) {
  g.fillStyle = '#f2efe6'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#1b1b1b'; g.lineWidth = 8; g.strokeRect(6, 6, W - 12, H - 12);
  g.font = '800 64px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#1b2a5a'; g.fillText('KV · 1957', W / 2, H / 2 + 4);
}
function drawNumber(g, W, H) {
  g.fillStyle = '#f6f2ea'; g.beginPath(); g.arc(W / 2, H / 2, 118, 0, PI * 2); g.fill();
  g.strokeStyle = '#1b1b1b'; g.lineWidth = 10; g.stroke();
  g.font = '900 170px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#1b1b1b'; g.fillText('7', W / 2, H / 2 + 8);
}

export const AUTO = defineKit({
  id: 'auto', code: 'AU-01', name: 'Cupé clásico', scale: '1/24', tagline: 'Garage',
  smooth: true, edgeAngle: 60,
  clear: ['E', 'F'], metal: ['B'], glass: ['D'], matte: ['C'],
  boxColors: ['#2a0c10', '#c8102e', '#e8e2d4'],
  view: { target: [0, 1.0, 0], dist: 9, dir: [1, 0.32, 0.85] },
  shelfScale: 1.6,
  feet: ['wFL', 'wFR', 'wBL', 'wBR'],
  joints: {
    body: [null, 0, 0, 0],
    wFL: ['body', WHEEL_X, WHEEL_Y, WHEEL_Z], wFR: ['body', -WHEEL_X, WHEEL_Y, WHEEL_Z],
    wBL: ['body', WHEEL_X, WHEEL_Y, -WHEEL_Z], wBR: ['body', -WHEEL_X, WHEEL_Y, -WHEEL_Z],
    doorL: ['body', DOOR_HINGE[0], DOOR_HINGE[1], DOOR_HINGE[2]],
    doorR: ['body', -DOOR_HINGE[0], DOOR_HINGE[1], DOOR_HINGE[2]],
  },
  pose: {
    controls: [
      { k: 'steer', label: 'Ruedas delanteras: doblar', min: -0.55, max: 0.55 },
      { k: 'roll', label: 'Ruedas: rodar', min: -3.14, max: 3.14 },
      { k: 'doorL', label: 'Puerta izq.: abrir', min: 0, max: 1.2 },
      { k: 'doorR', label: 'Puerta der.: abrir', min: 0, max: 1.2 },
    ],
    presets: { Recto: {}, Doblando: { steer: 0.45 }, 'Puertas abiertas': { doorL: 1.05, doorR: 1.05 }, Estacionado: { steer: -0.3, roll: 1.2, doorL: 0.9 } },
    preview: 'Doblando',
    apply(J, p) {
      const steer = +p.steer || 0, roll = +p.roll || 0;
      for (const k of ['wFL', 'wFR', 'wBL', 'wBR']) {
        J[k].rotation.order = 'YXZ';
        J[k].rotation.set(roll, k[1] === 'F' ? steer : 0, 0);
      }
      J.doorL.rotation.set(0, -(+p.doorL || 0), 0);
      J.doorR.rotation.set(0, +p.doorR || 0, 0);
    },
  },
  variants: {
    cereza: { name: 'Cereza', A: 0xc8102e, B: 0xdfe3e8, C: 0x161618, D: 0x2a3f55, E: 0xfff3c4, F: 0xff2a2a, G: 0xf1e4cc, H: 0xf4f1ea },
    cielo:  { name: 'Cielo',  A: 0x6fb2e6, B: 0xdfe3e8, C: 0x161618, D: 0x1f3344, E: 0xfff3c4, F: 0xff2a2a, G: 0x26405e, H: 0xf4f1ea },
    menta:  { name: 'Menta',  A: 0x93d9bd, B: 0xdfe3e8, C: 0x161618, D: 0x24403a, E: 0xfff3c4, F: 0xff2a2a, G: 0x7a4430, H: 0xf4f1ea },
  },
  runners: { A: 'Carrocería', B: 'Cromado', C: 'Negro', D: 'Vidrio ahumado', E: 'Focos', F: 'Luces traseras', G: 'Tapiz', H: 'Banda blanca' },
  steps: [
    { title: 'Chasis e interior', parts: ['C1', 'C2', 'C3', 'B15', 'C4', 'G1', 'G2', 'G3'], text: 'El chasis, el piso con su túnel, el tablero con los instrumentos, el volante y los asientos: dos butacas adelante y uno corrido atrás.' },
    { title: 'Carrocería', parts: ['A1', 'A2', 'A8', 'A9', 'A3', 'A4', 'A10', 'A11'], text: 'La trompa y la cola, los paneles traseros de cada lado, el capó, el maletero y las aletas traseras.' },
    { title: 'Techo y vidrios', parts: ['A5', 'D1', 'D2', 'D5', 'D6'], text: 'El techo con sus pilares, el parabrisas, la luneta y los vidrios traseros de cada lado.' },
    { title: 'Puertas', parts: ['A6', 'A7', 'G4', 'G5', 'D3', 'D4', 'B4', 'B5'], text: 'Cada puerta se arma en cuatro capas: el panel, el tapiz interior, el vidrio y la manilla con su moldura. Las puertas se abren en el paso de pose.' },
    { title: 'Cromados y luces', parts: ['B1', 'B2', 'B3', 'B12', 'B16', 'B13', 'B14', 'B6', 'B7', 'E1', 'F1'], text: 'Parachoques, parrilla con biseles, molduras laterales, adorno del capó, espejos, escape y antena; después los focos y las luces traseras de las aletas.' },
    { title: 'Ruedas', parts: ['C5', 'C6', 'C7', 'C8', 'H1', 'H2', 'H3', 'H4', 'B8', 'B9', 'B10', 'B11'], text: 'Cada rueda se arma en tres capas: neumático, banda blanca y tapacubos.' },
  ],
  decals: [
    { id: 'a1', name: 'Número 7 (izq.)', part: 'A6', pos: atDoorPos([HW + 0.012, 0.86, 0.5], 1), rot: [0, PI / 2, 0], size: [0.55, 0.55], draw: drawNumber },
    { id: 'a2', name: 'Número 7 (der.)', part: 'A7', pos: atDoorPos([-HW - 0.012, 0.86, 0.5], -1), rot: [0, -PI / 2, 0], size: [0.55, 0.55], draw: drawNumber },
    { id: 'a3', name: 'Patente delantera', part: 'B1', pos: [0, 0.42, 3.42], rot: [0, 0, 0], size: [0.6, 0.2], draw: drawPlate, cw: 384, ch: 128 },
    { id: 'a4', name: 'Patente trasera', part: 'B2', pos: [0, 0.42, -3.215], rot: [0, PI, 0], size: [0.6, 0.2], draw: drawPlate, cw: 384, ch: 128 },
  ],
  parts(part, pair) {
    // ===== C/G/B: chasis e interior =====
    part({ id: 'C1', runner: 'C', name: 'Chasis', joint: 'body', gates: 3, build(a) {
      a(new THREE.BoxGeometry(1.8, 0.12, 5.4), [0, 0.36, 0]);
      for (const z of [WHEEL_Z, -WHEEL_Z]) a(new THREE.CylinderGeometry(0.07, 0.07, 2.0, 12), [0, WHEEL_Y, z], [0, 0, PI / 2]);
    } });
    part({ id: 'C2', runner: 'C', name: 'Piso y túnel', joint: 'body', req: 'C1', gates: 2, build(a) {
      a(new THREE.BoxGeometry(2.0, 0.06, 2.86), [0, 0.45, -0.25]);
      a(capsule(0.12, 2.4, 12), [0, 0.5, -0.25], [PI / 2, 0, 0]);
    } });
    part({ id: 'C3', runner: 'C', name: 'Tablero', joint: 'body', req: 'C2', gates: 2, build(a) {
      a(full(poly([[1.14, 0.98], [1.14, 1.34], [0.98, 1.37], [0.88, 1.24], [0.95, 1.0]]), 1.0, 0.03));
    } });
    part({ id: 'B15', runner: 'B', name: 'Instrumentos y radio', joint: 'body', req: 'C3', gates: 1, build(a) {
      for (const x of [0.33, 0.58]) { a(ring(0.075, 0.014, PI * 2, 28), [x, 1.23, 0.915], [0.5, 0, 0]); a(new THREE.CylinderGeometry(0.068, 0.068, 0.01, 24), [x, 1.23, 0.92], [PI / 2 + 0.5, 0, 0]); }
      a(new THREE.BoxGeometry(0.42, 0.12, 0.03), [0, 1.18, 0.92], [0.5, 0, 0]);
      for (const x of [-0.14, 0.14]) a(new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12), [x, 1.18, 0.9], [PI / 2 + 0.5, 0, 0]);
    } });
    part({ id: 'C4', runner: 'C', name: 'Volante', joint: 'body', req: 'C3', gates: 1, build(a) {
      const c = [0.45, 1.16, 0.7];
      a(ring(0.2, 0.024, PI * 2, 40), c, [-0.45, 0, 0]);
      for (let i = 0; i < 3; i++) {
        const t = PI / 2 + i * 2 * PI / 3, d = new THREE.Vector3(Math.cos(t) * 0.19, Math.sin(t) * 0.19, 0).applyEuler(new THREE.Euler(-0.45, 0, 0));
        a(horn([c, [c[0] + d.x, c[1] + d.y, c[2] + d.z]], 0.014, 0.012, { tub: 4, rad: 6 }));
      }
      a(egg(0.05, 1, 1, 0.6), c, [-0.45, 0, 0]);
      a(horn([c, [0.45, 1.06, 0.98]], 0.025, 0.03, { tub: 6, rad: 8 }));
    } });
    part({ id: 'G1', runner: 'G', name: 'Butaca izq.', joint: 'body', req: 'C2', gates: 2, build(a) { seat(0.0, 0.62, 0.62, 0.47).forEach(g => a(g)); } });
    part({ id: 'G2', runner: 'G', name: 'Butaca der.', joint: 'body', req: 'C2', gates: 2, build(a) { seat(0.0, 0.62, 0.62, -0.47).forEach(g => a(g)); } });
    part({ id: 'G3', runner: 'G', name: 'Asiento trasero', joint: 'body', req: 'C2', gates: 2, build(a) { seat(-1.48, -0.9, 1.8, 0, 1.24).forEach(g => a(g)); } });

    // ===== A: carrocería =====
    part({ id: 'A1', runner: 'A', name: 'Trompa', joint: 'body', req: 'C1', gates: 3, build(a) { a(full(frontShape())); } });
    part({ id: 'A2', runner: 'A', name: 'Cola', joint: 'body', req: 'C1', gates: 3, build(a) { a(full(rearShape())); } });
    pair(['A8', 'A9'], { runner: 'A', name: 'Panel trasero', joint: 'body', req: ['A2', 'A2'], gates: 2, build(a, s) { a(sidePanel(quarterShape(), s)); } });
    part({ id: 'A3', runner: 'A', name: 'Capó', joint: 'body', req: 'A1', gates: 2, build(a) {
      a(full(hoodShape(), 1.0, 0.04));
      a(capsule(0.025, 1.5, 10), [0, 1.37, 2.0], [PI / 2, 0, 0]); // nervio central
    } });
    part({ id: 'A4', runner: 'A', name: 'Maletero', joint: 'body', req: 'A2', gates: 2, build(a) { a(full(trunkShape(), 0.96, 0.04)); } });
    pair(['A10', 'A11'], { runner: 'A', name: 'Aleta trasera', joint: 'body', req: ['A2', 'A2'], gates: 1, build(a, s) {
      const g = soft([[-1.85, 1.3], [-2.9, 1.3], [-3.08, 1.34], [-3.06, 1.56], [-2.86, 1.6], [-2.3, 1.44]], 0.12, { bevel: 0.03, segs: 3, curve: 24 });
      g.rotateY(-PI / 2); g.translate(s * 1.04, 0, 0);
      a(g);
    } });
    part({ id: 'A5', runner: 'A', name: 'Techo y pilares', joint: 'body', req: 'A2', gates: 3, build(a) {
      a(full(roofShape(), 0.99, 0.04));
      for (const s of [1, -1]) {
        a(horn([[s * 1.06, 1.34, 1.12], [s * 1.02, 1.6, 0.8], [s * 0.98, 1.86, 0.43]], 0.05, 0.045, { tub: 12, rad: 10 }));
        a(horn([[s * 1.07, 1.36, -0.16], [s * 0.99, 1.9, -0.16]], 0.055, 0.05, { tub: 8, rad: 10 }));
        a(sidePanel(poly([[-1.4, 1.36], [-1.62, 1.32], [-1.07, 1.88], [-0.92, 1.9]]), s, 1.07, 0.08, 0.02));
      }
    } });

    // ===== D: vidrios =====
    part({ id: 'D1', runner: 'D', name: 'Parabrisas', joint: 'body', req: 'A5', gates: 1, build(a) { a(slopeGlass(1.13, 1.37, 0.44, 1.86, 1.96)); } });
    part({ id: 'D2', runner: 'D', name: 'Luneta trasera', joint: 'body', req: 'A5', gates: 1, build(a) { a(slopeGlass(-1.6, 1.33, -1.04, 1.86, 1.96)); } });
    pair(['D5', 'D6'], { runner: 'D', name: 'Vidrio trasero', joint: 'body', req: ['A5', 'A5'], gates: 1, build(a, s) {
      a(sidePanel(poly([[-0.2, 1.4], [-1.38, 1.38], [-0.9, 1.87], [-0.2, 1.89]]), s, 1.05, 0.03, 0.008));
    } });

    // ===== puertas (se arman en coordenadas de la bisagra) =====
    pair(['A6', 'A7'], { runner: 'A', name: 'Puerta', joint: 'door', req: ['A8', 'A9'], gates: 2, build(a, s) { a(atDoor(sidePanel(poly(DOOR), s), s)); } });
    pair(['G4', 'G5'], { runner: 'G', name: 'Tapiz de puerta', joint: 'door', req: ['A6', 'A7'], gates: 1, build(a, s) {
      a(atDoor(shade(sidePanel(poly([[1.06, 0.42], [1.06, 1.3], [-0.08, 1.32], [-0.08, 0.42]]), s, HW - 0.1, 0.03, 0.01), (x, y) => 0.85 + 0.15 * Math.abs(Math.cos(y * 22))), s));
      a(capsule(0.04, 0.6, 10), atDoorPos([s * (HW - 0.15), 0.86, 0.45], s), [PI / 2, 0, 0]);
    } });
    pair(['D3', 'D4'], { runner: 'D', name: 'Vidrio de puerta', joint: 'door', req: ['A6', 'A7'], gates: 1, build(a, s) {
      a(atDoor(sidePanel(poly([[-0.12, 1.42], [1.0, 1.42], [0.48, 1.84], [-0.12, 1.86]]), s, 1.06, 0.03, 0.008), s));
    } });
    pair(['B4', 'B5'], { runner: 'B', name: 'Manilla y moldura de puerta', joint: 'door', req: ['A6', 'A7'], gates: 1, build(a, s) {
      a(capsule(0.025, 0.2, 8), atDoorPos([s * (HW + 0.035), 1.2, 0.02], s), [PI / 2, 0, 0]);
      a(atDoor(horn([[s * (HW + 0.012), 1.0, 1.1], [s * (HW + 0.012), 1.0, -0.1]], 0.016, 0.016, { tub: 6, rad: 6 }), s));
    } });

    // ===== B: cromados =====
    const bumper = (z, dir) => a => {
      a(capsule(0.1, 2.0, 14), [0, 0.42, z], [0, 0, PI / 2]);
      for (const x of [-0.55, 0.55]) a(egg(0.1, 1, 1.2, 1.3), [x, 0.46, z + dir * 0.06]);
    };
    part({ id: 'B1', runner: 'B', name: 'Parachoques delantero', joint: 'body', req: 'A1', gates: 2, build: bumper(3.3, 1) });
    part({ id: 'B2', runner: 'B', name: 'Parachoques trasero', joint: 'body', req: 'A2', gates: 2, build: bumper(-3.1, -1) });
    part({ id: 'B3', runner: 'B', name: 'Parrilla y biseles', joint: 'body', req: 'A1', gates: 2, build(a) {
      for (let i = 0; i < 5; i++) a(capsule(0.032, 0.78, 8), [0, 0.56 + i * 0.07, 3.2 - i * 0.008], [0, 0, PI / 2]);
      for (const x of [-0.42, 0.42]) a(capsule(0.03, 0.26, 8), [x, 0.7, 3.19]);
      for (const x of [-0.66, 0.66]) a(ring(0.17, 0.04, PI * 2, 28), [x, 0.98, 3.2]);
    } });
    part({ id: 'B12', runner: 'B', name: 'Molduras laterales', joint: 'body', req: 'A8', gates: 2, build(a) {
      for (const s of [1, -1]) {
        const x = s * (HW + 0.07);
        a(horn([[x, 1.02, 3.0], [x, 1.04, 2.0], [x, 1.02, 1.24]], 0.018, 0.016, { tub: 16, rad: 6 }));
        a(horn([[x - s * 0.06, 1.0, -0.2], [x - s * 0.06, 0.98, -1.2], [x, 0.96, -2.2], [x - s * 0.02, 0.92, -2.95]], 0.016, 0.02, { tub: 20, rad: 6 }));
      }
    } });
    part({ id: 'B16', runner: 'B', name: 'Adorno del capó', joint: 'body', req: 'A3', gates: 1, build(a) {
      const g = soft([[0, 0], [0.34, 0.02], [0.06, 0.1], [-0.02, 0.08]], 0.03, { bevel: 0.012, segs: 2, curve: 12 });
      g.rotateY(-PI / 2); g.translate(0, 1.38, 2.7);
      a(g);
    } });
    pair(['B13', 'B14'], { runner: 'B', name: 'Espejo', joint: 'body', req: ['A5', 'A5'], gates: 1, build(a, s) {
      a(horn([[s * (HW - 0.04), 1.38, 1.0], [s * (HW + 0.12), 1.48, 0.98]], 0.025, 0.025, { tub: 6, rad: 6 }));
      a(egg(0.09, 0.6, 0.8, 1), [s * (HW + 0.15), 1.52, 0.96]);
    } });
    part({ id: 'B6', runner: 'B', name: 'Tubo de escape', joint: 'body', req: 'A2', gates: 1, build(a) {
      a(new THREE.CylinderGeometry(0.06, 0.07, 0.5, 14), [0.55, 0.3, -3.12], [PI / 2, 0, 0]);
    } });
    part({ id: 'B7', runner: 'B', name: 'Antena', joint: 'body', req: 'A1', gates: 1, build(a) {
      a(new THREE.CylinderGeometry(0.01, 0.018, 1.0, 8), [-1.02, 1.8, 2.3], [-0.25, 0, 0]);
      a(new THREE.SphereGeometry(0.025, 10, 8), [-1.02, 2.28, 2.18]);
    } });
    const hubcap = (a, s) => {
      const g = lathe([[0, 0.3], [0.1, 0.29], [0.24, 0.25], [0.31, 0.2], [0.31, 0.16]], { seg: 32, n: 14 });
      a(side(g, s));
      for (let i = 0; i < 6; i++) {
        const c = capsule(0.018, 0.2, 6);
        c.translate(0, 0.14, 0); c.rotateZ(i * PI / 3);
        c.rotateY(PI / 2 * s); c.translate(s * 0.29, 0, 0);
        a(c);
      }
    };
    pair(['B8', 'B9'], { runner: 'B', name: 'Tapacubos delantero', joint: 'wF', req: ['H1', 'H2'], gates: 1, build: hubcap });
    pair(['B10', 'B11'], { runner: 'B', name: 'Tapacubos trasero', joint: 'wB', req: ['H3', 'H4'], gates: 1, build: hubcap });

    // ===== C/H: ruedas =====
    const tireB = (a, s) => a(side(tire(), s));
    pair(['C5', 'C6'], { runner: 'C', name: 'Neumático delantero', joint: 'wF', req: ['C1', 'C1'], gates: 2, build: tireB });
    pair(['C7', 'C8'], { runner: 'C', name: 'Neumático trasero', joint: 'wB', req: ['C1', 'C1'], gates: 2, build: tireB });
    const wall = (a, s) => a(ring(0.43, 0.055, PI * 2, 40), [s * 0.215, 0, 0], [0, PI / 2, 0]);
    pair(['H1', 'H2'], { runner: 'H', name: 'Banda blanca delantera', joint: 'wF', req: ['C5', 'C6'], gates: 1, build: wall });
    pair(['H3', 'H4'], { runner: 'H', name: 'Banda blanca trasera', joint: 'wB', req: ['C7', 'C8'], gates: 1, build: wall });

    // ===== E/F: luces =====
    part({ id: 'E1', runner: 'E', name: 'Focos', joint: 'body', req: 'B3', gates: 1, build(a) {
      for (const x of [-0.66, 0.66]) a(egg(0.16, 1, 1, 0.45), [x, 0.98, 3.19]);
    } });
    part({ id: 'F1', runner: 'F', name: 'Luces traseras', joint: 'body', req: 'A10', gates: 1, build(a) {
      for (const x of [-1.04, 1.04]) a(egg(0.07, 0.9, 1.6, 0.5), [x, 1.42, -3.1]);
    } });
  },
});
