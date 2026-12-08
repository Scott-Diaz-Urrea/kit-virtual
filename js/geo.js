// Herramientas para definir kits: formas (planas y curvas) y defineKit().
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

export const PI = Math.PI;
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
export const sph = (r, seg = 10) => new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2));
export const cone = (r, h, seg = 6) => new THREE.ConeGeometry(r, h, seg);
export const mir = (pts, s) => (s > 0 ? pts : pts.map(([x, y]) => [-x, y]));

// Contorno de rectas extruido (estilo facetado).
export function shp(pts, depth, bevel = 0.035) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1 });
  g.translate(0, 0, -depth / 2);
  return g;
}

// ---- formas curvas ----
// Esfera estirada (elipsoide) lisa.
export function egg(r, sx = 1, sy = 1, sz = 1, seg = 28) {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));
  g.scale(sx, sy, sz);
  return g;
}
// Curva suave que pasa por los puntos dados (perfil 2D).
export function smooth(pts, n = 32) {
  return new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map(v => [v.x, v.y]);
}
// Pieza torneada: perfil [radio, altura] de abajo hacia arriba, suavizado.
export function lathe(profile, { seg = 32, sz = 1, sx = 1, n = 40 } = {}) {
  const pts = smooth(profile, n).map(([r, y]) => new THREE.Vector2(Math.max(0, r), y));
  const g = new THREE.LatheGeometry(pts, seg);
  if (sx !== 1 || sz !== 1) g.scale(sx, 1, sz);
  g.computeVertexNormals();
  return g;
}
// Contorno curvo extruido con bisel redondeado (aspecto de plástico inyectado).
export function soft(pts, depth, { bevel = 0.06, segs = 4, curve = 64 } = {}) {
  const s = new THREE.Shape();
  const v = pts.map(([x, y]) => new THREE.Vector2(x, y));
  s.moveTo(v[0].x, v[0].y);
  s.splineThru([...v.slice(1), v[0]]);
  let g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.85, bevelSegments: segs, curveSegments: curve });
  g.translate(0, 0, -depth / 2);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  g.computeVertexNormals();
  return g;
}
// Tubo curvo que se afina (cuernos, garras, huesos de ala).
export function horn(points, r0, r1, { tub = 32, rad = 12 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(curve, tub, 1, rad, false);
  const pos = g.attributes.position;
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= tub; i++) {
    const t = i / tub;
    curve.getPointAt(t, c);
    const r = r0 + (r1 - r0) * t;
    for (let j = 0; j <= rad; j++) {
      const idx = i * (rad + 1) + j;
      v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}
export function ring(r, tube, arc = PI * 2, seg = 32) {
  return new THREE.TorusGeometry(r, tube, 10, seg, arc);
}
export function capsule(r, len, seg = 14) {
  return new THREE.CapsuleGeometry(r, len, 6, seg);
}

// Sombreado pintado: f(x, y, z) devuelve un factor (número) o [r, g, b] que multiplica
// el color de la edición. Sirve para degradados (pétalos más claros en la punta,
// maceta más oscura abajo) sin fijar colores: cada edición conserva su tono.
export function shade(g, f) {
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = f(p.getX(i), p.getY(i), p.getZ(i));
    const [r, gg, b] = Array.isArray(v) ? v : [v, v, v];
    c[i * 3] = r; c[i * 3 + 1] = gg; c[i * 3 + 2] = b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
export const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Pseudo-azar repetible (la misma pieza siempre sale igual).
export const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Esqueleto humanoide estándar: [padre, x, y, z]. Mira hacia +z; su izquierda es +x.
export const HUMANOID_JOINTS = {
  pelvis: [null, 0, 6.3, 0],
  waist: ['pelvis', 0, 0.35, 0],
  chest: ['waist', 0, 1.0, 0],
  neck: ['chest', 0, 1.45, 0],
  head: ['neck', 0, 0.4, 0],
  back: ['chest', 0, 0.75, -0.55],
  wingL: ['back', 0.45, 0.35, -0.3],
  wingR: ['back', -0.45, 0.35, -0.3],
  shL: ['chest', 1.3, 1.05, 0], elL: ['shL', 0, -1.75, 0], wrL: ['elL', 0, -1.7, 0],
  shR: ['chest', -1.3, 1.05, 0], elR: ['shR', 0, -1.75, 0], wrR: ['elR', 0, -1.7, 0],
  hipL: ['pelvis', 0.55, -0.35, 0], knL: ['hipL', 0, -2.6, 0], anL: ['knL', 0, -2.75, 0],
  hipR: ['pelvis', -0.55, -0.35, 0], knR: ['hipR', 0, -2.6, 0], anR: ['knR', 0, -2.75, 0],
};

// Arma la definición completa de un kit.
// parts(part, pair): part({...}) agrega una pieza; pair([idIzq, idDer], {...}) agrega izquierda y derecha.
export function defineKit(cfg) {
  const joints = cfg.joints || HUMANOID_JOINTS;
  const PARTS = [];
  const part = d => PARTS.push({ s: 1, ...d });
  const pair = (ids, d) => [1, -1].forEach((s, i) => PARTS.push({
    ...d, s, id: ids[i],
    name: d.name + (s > 0 ? ' izq.' : ' der.'),
    joint: joints[d.joint] ? d.joint : d.joint + (s > 0 ? 'L' : 'R'),
    req: d.req ? d.req[i] : null,
  }));
  cfg.parts(part, pair);
  const DECALS = (cfg.decals || []).map(d => ({ ...d, key: cfg.id + ':' + d.id }));
  const STEPS = [...cfg.steps];
  if (DECALS.length) STEPS.push({ title: 'Calcomanías', decals: true, text: 'Toca una calcomanía de la hoja y luego el lugar marcado en la figura. Son opcionales.' });
  STEPS.push({ title: 'Pose y vitrina', pose: true, text: 'Mueve las articulaciones o elige una pose, y guarda tu figura en la vitrina.' });
  const RUNNER_INFO = cfg.runners;
  return {
    id: cfg.id,
    KIT: { code: cfg.code, name: cfg.name, scale: cfg.scale || '1/144', tagline: cfg.tagline || '' },
    VARIANTS: cfg.variants,
    RUNNER_INFO,
    RUNNERS: Object.keys(RUNNER_INFO),
    clear: cfg.clear || ['E'],
    metal: cfg.metal || [],   // runners de metal cromado
    glass: cfg.glass || [],
    matte: cfg.matte || [],   // runners mate (greda, tierra, goma)   // runners de vidrio ahumado (transparente, sin brillo propio)
    JOINTS: joints,
    PARTS,
    PART: Object.fromEntries(PARTS.map(p => [p.id, p])),
    STEPS,
    DECALS,
    smooth: !!cfg.smooth,
    edgeAngle: cfg.edgeAngle || 28,
    boxColors: cfg.boxColors || ['#4a1222', '#e0244d', '#ff7a3d'],
    pose: cfg.pose || null,           // {controls, presets, preview, apply(J, p)} para esqueletos no humanoides
    feet: cfg.feet || ['anL', 'anR'], // articulaciones que tocan el suelo
    view: cfg.view || { target: [0, 5.6, 0], dist: 14 },
    shelfScale: cfg.shelfScale || 1,
    line: cfg.line || null,
    group: cfg.group || 'Otros',      // grupo del listado de kits (Flores, Árboles, Animales…)           // línea evolutiva {id, name, stage, stageName}
  };
}
