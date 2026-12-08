// Formas compartidas por los kits de flores y plantas: pétalos de copa, hojas en cinta
// curva, rosas por capas, margaritas y racimos de flores pequeñas.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI, soft, shade, smoothstep, rnd } from './geo.js';

const V3 = THREE.Vector3;

// Pétalo de copa: un gajo de esfera abierto hacia arriba (tulipán, rosa).
// phi0/phiLen: dónde empieza y cuánto abraza; t0: qué tan abierto queda arriba (0 = cerrado).
export function cupPetal(r, h, phi0, phiLen, t0 = 0.32, seg = 14) {
  const g = new THREE.SphereGeometry(r, seg, 10, phi0, phiLen, PI * t0, PI * (1 - t0) * 0.96);
  g.scale(1, h, 1);
  g.translate(0, r * h * 0.92, 0);
  g.deleteAttribute('uv');
  return shade(g, (x, y) => 0.78 + 0.32 * smoothstep(0, r * h * 1.8, y));
}

// Cinta curva (hojas largas, papel, cintas, pasto marino): sigue una curva 3D y su ancho
// cambia con w(t). up indica hacia dónde mira la cara (se corrige por la tangente).
export function ribbon(points, w, { n = 32, up = [0, 0, 1], fold = 0, twist = 0 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new V3(...p)));
  const pos = [], idx = [], U = new V3(...up).normalize();
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPoint(t), tan = curve.getTangent(t);
    let side = new V3().crossVectors(tan, U);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize().applyAxisAngle(tan, twist * t);
    const nrm = new V3().crossVectors(side, tan).normalize();
    const ww = typeof w === 'function' ? w(t) : w;
    for (const k of [-1, 0, 1]) {
      const q = p.clone().addScaledVector(side, k * ww).addScaledVector(nrm, fold * ww * (k ? 1 : 0) * (1 - t * 0.5));
      pos.push(q.x, q.y, q.z);
    }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
    const a = i * 3 + k, b = a + 1, c = a + 4, d = a + 3;
    idx.push(a, b, c, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export const leafWidth = (w0, tip = 1) => t => w0 * Math.pow(Math.sin(PI * Math.min(1, 0.12 + 0.88 * t)), 0.7) * (1 - 0.15 * t * tip);

// Rosa: capas de pétalos de copa, cada capa más grande y más abierta, girada respecto
// a la anterior, alrededor de un capullo central.
export function rose(R = 0.32, seed = 1) {
  const gs = [];
  const bud = new THREE.SphereGeometry(R * 0.32, 14, 10); bud.scale(1, 1.25, 1); bud.translate(0, R * 0.45, 0); bud.deleteAttribute('uv');
  gs.push(shade(bud, () => 0.75));
  const layers = [[3, 0.42, 0.62], [4, 0.6, 0.5], [5, 0.8, 0.4], [5, 1.0, 0.3], [6, 1.15, 0.22]];
  layers.forEach(([n, k, t0], L) => {
    for (let i = 0; i < n; i++) {
      const len = (2 * PI / n) * 1.25;
      const a = i * 2 * PI / n + L * 0.7 + rnd(seed * 13 + L * 5 + i) * 0.3;
      const g = cupPetal(R * k * 0.62, 0.95 + 0.15 * (1 - k), a, len, t0, 10);
      g.translate(0, -R * 0.08 * L, 0);
      gs.push(g);
    }
  });
  return mergeGeometries(gs.map(g => g.toNonIndexed()));
}

// Margarita: corona de pétalos planos y alargados (la flor mira hacia +y).
export function daisyPetals(n = 18, len = 0.42, w = 0.06, seed = 1) {
  const gs = [];
  for (let i = 0; i < n; i++) {
    const L = len * (0.9 + 0.2 * rnd(seed * 7 + i));
    const g = soft([[0, 0], [w, L * 0.25], [w * 0.9, L * 0.8], [0, L], [-w * 0.9, L * 0.8], [-w, L * 0.25]], 0.012, { bevel: 0.006, segs: 1, curve: 10 });
    const p = g.attributes.position;
    for (let j = 0; j < p.count; j++) { const y = p.getY(j) / L; p.setZ(j, p.getZ(j) + 0.05 * Math.sin(y * PI) * L - 0.04 * y * y * L); }
    g.computeVertexNormals();
    shade(g, (x, y) => 0.88 + 0.14 * (y / L));
    g.translate(0, 0.08, 0);
    g.rotateX(-PI / 2 + 0.12);
    g.rotateY(i * 2 * PI / n + rnd(seed + i) * 0.06);
    gs.push(g);
  }
  return mergeGeometries(gs);
}

// Flor de cinco pétalos pequeña (cerezo, flores de relleno), mirando hacia +y.
export function smallFlower(r = 0.06) {
  const gs = [];
  for (let i = 0; i < 5; i++) {
    const g = new THREE.SphereGeometry(r * 0.55, 8, 6);
    g.scale(1, 0.25, 0.75);
    g.translate(r * 0.6, 0, 0);
    g.rotateY(i * 2 * PI / 5);
    g.deleteAttribute('uv');
    gs.push(g);
  }
  return mergeGeometries(gs);
}
// Racimo de flores pequeñas alrededor de un centro (nube), orientadas hacia afuera.
export function blossomCloud(n, R, seed = 1, flatten = 0.65, r = 0.07) {
  const gs = [];
  for (let i = 0; i < n; i++) {
    const u = rnd(seed * 31 + i), v = rnd(seed * 17 + i * 3);
    const th = Math.acos(1 - 1.6 * u), ph = v * 2 * PI;
    const d = new V3(Math.sin(th) * Math.cos(ph), Math.cos(th) * flatten, Math.sin(th) * Math.sin(ph));
    const rr = R * (0.75 + 0.3 * rnd(seed + i * 7));
    const g = smallFlower(r * (0.8 + 0.4 * rnd(i + seed)));
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize()));
    g.translate(d.x * rr, d.y * rr, d.z * rr);
    const tone = 0.85 + 0.25 * rnd(seed * 5 + i);
    gs.push(shade(g.toNonIndexed(), () => tone));
  }
  return mergeGeometries(gs);
}
// Botoncitos (centros de flor, gypsophila): puntos repartidos en un disco o domo.
export function dots(n, R, h, s, seed = 1) {
  const gs = [];
  for (let i = 1; i <= n; i++) {
    const r = R * Math.sqrt(i / n), a = i * PI * (3 - Math.sqrt(5));
    const g = new THREE.IcosahedronGeometry(s * (0.8 + 0.4 * rnd(seed + i)), 0);
    g.translate(r * Math.cos(a), h * Math.sqrt(Math.max(0, 1 - (r / R) ** 2)), r * Math.sin(a));
    gs.push(g.toNonIndexed());
  }
  return mergeGeometries(gs);
}
