import * as THREE from 'three';

// Líneas de panel: oscuras sobre plástico claro, claras sobre plástico oscuro (como un
// marcador de líneas real), para que siempre se lean.
const lineMats = {};
function lineMatFor(color, clear) {
  if (clear) return (lineMats.clear ||= new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 }));
  const c = new THREE.Color(color);
  const lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const key = lum < 0.06 ? 'light' : lum > 0.55 ? 'dark' : 'mid';
  return (lineMats[key] ||= new THREE.LineBasicMaterial({
    color: key === 'light' ? 0xbfc6d4 : 0x000000, transparent: true,
    opacity: key === 'light' ? 0.22 : key === 'dark' ? 0.45 : 0.38,
  }));
}

// Acabado común a todos los kits: sombreado de ambiente (las caras que miran hacia
// abajo se oscurecen un poco y las de arriba reciben luz de cielo), como se ve un
// plástico bajo luz de estudio. Va en el shader: no cambia la geometría ni los colores
// guardados, y aplica igual a cualquier kit, también a los importados.
function withAmbientShade(mat, lo = 0.78, hi = 1.06) {
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
varying float vUpK;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
vUpK = normalize(mat3(modelMatrix) * objectNormal).y;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying float vUpK;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix(${lo.toFixed(2)}, ${hi.toFixed(2)}, smoothstep(-0.9, 0.9, vUpK));`);
  };
  mat.customProgramCacheKey = () => 'amb' + lo + hi;
  return mat;
}

export function plasticMat(color, smooth = false) {
  return withAmbientShade(smooth
    ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.36, metalness: 0.04, clearcoat: 0.35, clearcoatRoughness: 0.32, envMapIntensity: 0.8 })
    : new THREE.MeshPhysicalMaterial({ color, roughness: 0.45, metalness: 0.05, flatShading: true, clearcoat: 0.15, clearcoatRoughness: 0.5, envMapIntensity: 0.6 }));
}
export function clearMat(color) {
  return new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.9, transparent: true, opacity: 0.86, roughness: 0.12, clearcoat: 0.6, clearcoatRoughness: 0.1 });
}
export function runnerColor(kit, variant, runner) { return (kit.VARIANTS[variant] || Object.values(kit.VARIANTS)[0])[runner]; }
export function materialFor(kit, variant, runner) {
  const c = runnerColor(kit, variant, runner);
  if (kit.metal && kit.metal.includes(runner)) return withAmbientShade(new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.95, roughness: 0.18, clearcoat: 0.4, envMapIntensity: 1.35 }), 0.85, 1.04);
  if (kit.glass && kit.glass.includes(runner)) return new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.4 });
  if (kit.matte && kit.matte.includes(runner)) return withAmbientShade(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.85, metalness: 0, envMapIntensity: 0.45 }));
  return kit.clear.includes(runner) ? clearMat(c) : plasticMat(c, kit.smooth);
}

// Construye una pieza: group (se mueve) > inner (geometría en coordenadas de su articulación).
export function buildPart(def, variant, kit) {
  const mat = materialFor(kit, variant, def.runner);
  const clear = kit.clear.includes(def.runner);
  if (def.double) mat.side = THREE.DoubleSide;
  const inner = new THREE.Group();
  const meshes = [];
  let vcMat = null;
  const lm = lineMatFor(runnerColor(kit, variant, def.runner), clear || (kit.glass || []).includes(def.runner));
  const add = (geo, pos = [0, 0, 0], rot = [0, 0, 0]) => {
    // Geometrías con atributo "color" (sombreado pintado con shade() en geo.js) usan
    // una copia del material con colores por vértice: el tono base sigue siendo el de
    // la edición elegida y el sombreado solo lo aclara u oscurece.
    let useMat = mat;
    if (geo.attributes.color) {
      if (!vcMat) { vcMat = materialFor(kit, variant, def.runner); vcMat.vertexColors = true; if (def.double) vcMat.side = THREE.DoubleSide; }
      useMat = vcMat;
    }
    const m = new THREE.Mesh(geo, useMat);
    m.castShadow = true; m.receiveShadow = !clear;
    m.position.fromArray(pos);
    m.rotation.fromArray(rot);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, kit.edgeAngle), lm);
    e.raycast = () => {};
    m.add(e);
    inner.add(m);
    meshes.push(m);
    return m;
  };
  def.build(add, def.s || 1);
  const group = new THREE.Group();
  group.add(inner);
  group.userData.partId = def.id;
  return { def, group, inner, meshes, mat };
}

export function buildSkeleton(kit) {
  const root = new THREE.Group();
  const J = {};
  for (const [n, [p, x, y, z]] of Object.entries(kit.JOINTS)) {
    const g = new THREE.Group();
    g.name = n;
    g.position.set(x, y, z);
    J[n] = g;
    (p ? J[p] : root).add(g);
  }
  applyPose(J, {}, kit);
  return { root, J };
}

// ---- calcomanías ----
const decalTex = {};
export function decalTexture(d) {
  const key = d.key || d.kind;
  if (decalTex[key]) return decalTex[key];
  const kind = d.kind;
  const c = document.createElement('canvas');
  c.width = d.cw || 256; c.height = d.ch || (kind === 'code' ? 118 : kind === 'stripes' ? 140 : kind === 'num' ? 214 : 256);
  const g = c.getContext('2d');
  const W = c.width, H = c.height;
  if (d.draw) {
    d.draw(g, W, H);
  } else if (kind === 'code') {
    g.font = '900 italic 84px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = '#111'; g.strokeText('VX-09', W / 2, H / 2 + 4);
    g.fillStyle = '#fff'; g.fillText('VX-09', W / 2, H / 2 + 4);
  } else if (kind === 'stripes') {
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    g.fillStyle = '#f2c230'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#151515';
    for (let x = -H; x < W + H; x += 56) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 28, H); g.lineTo(x + 28 + H, 0); g.lineTo(x + H, 0); g.fill(); }
    g.restore();
    g.strokeStyle = '#151515'; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10);
  } else if (kind === 'emblem') {
    g.translate(W / 2, H / 2);
    g.fillStyle = '#111';
    g.beginPath(); g.arc(0, 0, 108, 0, PI2); g.fill();
    g.fillStyle = '#f4f0e8';
    g.beginPath(); g.arc(0, 0, 96, 0, PI2); g.fill();
    g.fillStyle = '#111';
    for (let i = 0; i < 3; i++) {
      g.save(); g.rotate(i * PI2 / 3);
      g.beginPath(); g.moveTo(-22, 10); g.lineTo(0, -86); g.lineTo(22, 10); g.fill();
      g.restore();
    }
    g.beginPath(); g.arc(0, 0, 30, 0, PI2); g.fill();
    g.fillStyle = '#e0244d'; g.beginPath(); g.arc(0, 0, 16, 0, PI2); g.fill();
  } else if (kind === 'num') {
    g.font = '900 190px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 14; g.strokeStyle = '#111'; g.strokeText('09', W / 2, H / 2 + 10);
    g.fillStyle = '#f4f0e8'; g.fillText('09', W / 2, H / 2 + 10);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return (decalTex[key] = t);
}
const PI2 = Math.PI * 2;

export function buildDecal(d) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(d.size[0], d.size[1]),
    new THREE.MeshStandardMaterial({ map: decalTexture(d), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false })
  );
  m.position.fromArray(d.pos);
  m.rotation.fromArray(d.rot);
  m.userData.decalId = d.id;
  return m;
}

// ---- poses ----
export const POSE_CONTROLS = [
  { k: 'headY', label: 'Cabeza: girar', min: -0.9, max: 0.9 },
  { k: 'headX', label: 'Cabeza: subir / bajar', min: -0.5, max: 0.45 },
  { k: 'waistY', label: 'Torso: girar', min: -0.8, max: 0.8 },
  { k: 'armUpL', label: 'Brazo izq.: abrir', min: 0, max: 2.6 },
  { k: 'armFwdL', label: 'Brazo izq.: adelante', min: -0.6, max: 2.6 },
  { k: 'elbowL', label: 'Codo izq.', min: 0, max: 2.3 },
  { k: 'armUpR', label: 'Brazo der.: abrir', min: 0, max: 2.6 },
  { k: 'armFwdR', label: 'Brazo der.: adelante', min: -0.6, max: 2.6 },
  { k: 'elbowR', label: 'Codo der.', min: 0, max: 2.3 },
  { k: 'legFwdL', label: 'Pierna izq.: adelante', min: -0.7, max: 1.6 },
  { k: 'legOutL', label: 'Pierna izq.: abrir', min: 0, max: 0.7 },
  { k: 'kneeL', label: 'Rodilla izq.', min: 0, max: 2.2 },
  { k: 'legFwdR', label: 'Pierna der.: adelante', min: -0.7, max: 1.6 },
  { k: 'legOutR', label: 'Pierna der.: abrir', min: 0, max: 0.7 },
  { k: 'kneeR', label: 'Rodilla der.', min: 0, max: 2.2 },
  { k: 'wings', label: 'Alas: abrir', min: -0.4, max: 0.9 },
];

export const PRESETS = {
  Neutral: {},
  Ataque: { armFwdR: 1.5, elbowR: 0.3, armUpL: 0.5, armFwdL: -0.3, elbowL: 1.2, waistY: -0.35, legFwdR: 0.7, kneeR: 0.4, kneeL: 0.6, legFwdL: -0.3, headY: -0.2, wings: 0.5 },
  Rugido: { armUpL: 1.3, armUpR: 1.3, armFwdL: 0.4, armFwdR: 0.4, elbowL: 0.9, elbowR: 0.9, headX: 0.35, legOutL: 0.25, legOutR: 0.25, wings: 0.85, kneeL: 0.2, kneeR: 0.2 },
  Guardia: { armFwdL: 1.2, elbowL: 1.9, armFwdR: 0.9, elbowR: 2.1, armUpR: 0.2, legFwdL: 0.45, kneeL: 0.5, kneeR: 0.35, legFwdR: -0.25, waistY: 0.25, headX: -0.1, wings: 0.2 },
};

// Figuras que se mueven solas (manta raya, tortuga…): el kit define pose.animate(J, t, p),
// que corre cada cuadro encima de la pose elegida. Devuelve false si el kit no se mueve.
export function animateKit(J, kit, p, t) {
  if (!kit || !kit.pose || !kit.pose.animate) return false;
  kit.pose.apply(J, p || {});
  kit.pose.animate(J, t, p || {});
  return true;
}

export function applyPose(J, p = {}, kit = null) {
  if (kit && kit.pose && kit.pose.apply) { kit.pose.apply(J, p); return; }
  if (!J.head) return;
  const v = k => +p[k] || 0;
  J.head.rotation.set(-v('headX'), v('headY'), 0);
  J.waist.rotation.set(0, v('waistY'), 0);
  J.shL.rotation.set(-v('armFwdL'), 0, v('armUpL'));
  J.shR.rotation.set(-v('armFwdR'), 0, -v('armUpR'));
  J.elL.rotation.set(-v('elbowL'), 0, 0);
  J.elR.rotation.set(-v('elbowR'), 0, 0);
  J.hipL.rotation.set(-v('legFwdL'), 0, v('legOutL'));
  J.hipR.rotation.set(-v('legFwdR'), 0, -v('legOutR'));
  J.knL.rotation.set(v('kneeL'), 0, 0);
  J.knR.rotation.set(v('kneeR'), 0, 0);
  J.anL.rotation.set(v('legFwdL') - v('kneeL'), 0, -v('legOutL'));
  J.anR.rotation.set(v('legFwdR') - v('kneeR'), 0, v('legOutR'));
  if (J.wingL) J.wingL.rotation.set(0, 0.35, v('wings'));
  if (J.wingR) J.wingR.rotation.set(0, -0.35, -v('wings'));
}

// Baja o sube la figura para que el pie más bajo toque la base.
const _b = new THREE.Box3();
export function groundModel(root, J, baseY, feet = ['anL', 'anR']) {
  root.position.y = 0;
  root.updateMatrixWorld(true);
  _b.makeEmpty();
  for (const k of feet || ['anL', 'anR']) if (J[k]) J[k].traverse(o => { if (o.isMesh && !o.userData.ghost && o.visible) _b.expandByObject(o); });
  // Sin pies todavía: la figura queda a su altura de diseño (no "cae" a la base).
  root.position.y = _b.isEmpty() ? baseY : baseY - _b.min.y;
}

// Figura completa ya armada (inicio y vitrina).
export function assembleFull(kit, variant, { pose = {}, decals = [] } = {}) {
  const { root, J } = buildSkeleton(kit);
  const built = {};
  for (const def of kit.PARTS) {
    const P = buildPart(def, variant, kit);
    J[def.joint].add(P.group);
    built[def.id] = P;
  }
  for (const id of decals) {
    const d = kit.DECALS.find(x => x.id === id);
    if (d && built[d.part]) built[d.part].inner.add(buildDecal(d));
  }
  applyPose(J, pose, kit);
  return { root, J, built };
}

export function displayBase() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x2a2d36, roughness: 0.35, metalness: 0.2, flatShading: true });
  const b = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 0.3, 6), m);
  b.position.y = 0.15;
  b.receiveShadow = true;
  g.add(b);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.04, 6), new THREE.MeshStandardMaterial({ color: 0x3df0ff, emissive: 0x1a6a78, roughness: 0.3 }));
  rim.position.y = 0.31;
  g.add(rim);
  return g;
}
export const BASE_TOP = 0.33;
