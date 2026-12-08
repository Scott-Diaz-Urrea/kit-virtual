// Importador de modelos .glb → kit armable.
// - Cada malla del modelo pasa a ser una pieza del kit (con su nombre traducido).
// - Las piezas del mismo color van al mismo runner (como en un kit real).
// - El manual se arma por categorías según el nombre: cuerpo, cara, cabeza y
//   adornos, patas y cola, otras.
// - Detecta modelos hechos con "arriba" en Z (Copilot, Blender) y los endereza.
// - Los archivos se guardan en IndexedDB del navegador (no se suben a ningún lado).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { defineKit } from './geo.js';

const DB = 'kitvirtual', STORE = 'modelos';
const MAX_BYTES = 40 * 1024 * 1024, MAX_PARTS = 120;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// ---------- almacenamiento ----------
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function run(mode, fn) {
  const db = await idb();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => res(req ? req.result : undefined);
    t.onerror = () => rej(t.error);
  });
}
export const saveModel = rec => run('readwrite', st => st.put(rec));
export const deleteModel = id => run('readwrite', st => st.delete(id));
export const listModels = () => run('readonly', st => st.getAll());

// ---------- nombres ----------
const plain = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const WORDS = {
  body: 'cuerpo', main: 'principal', upper: 'superior', lower: 'inferior', base: 'base', torso: 'torso', chest: 'pecho',
  belly: 'panza', muzzle: 'hocico', snout: 'hocico', head: 'cabeza', eye: 'ojo', eyes: 'ojos', highlight: 'brillo',
  pupil: 'pupila', cheek: 'mejilla', mouth: 'boca', tongue: 'lengua', tooth: 'diente', teeth: 'dientes', fang: 'colmillo',
  nose: 'nariz', brow: 'ceja', ear: 'oreja', horn: 'cuerno', flame: 'llama', fire: 'fuego', tip: 'punta', inner: 'interior',
  outer: 'exterior', crest: 'cresta', hair: 'pelo', foot: 'pie', feet: 'pies', leg: 'pierna', arm: 'brazo', hand: 'mano',
  claw: 'garra', tail: 'cola', wing: 'ala', spike: 'púa', shell: 'caparazón', fin: 'aleta', l: 'izq.', r: 'der.',
  left: 'izq.', right: 'der.', izq: 'izq.', der: 'der.', izquierdo: 'izq.', derecho: 'der.', izquierda: 'izq.', derecha: 'der.',
};
function niceName(raw, i) {
  const words = String(raw || '').replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_.\-]+/).filter(Boolean);
  if (!words.length) return 'Pieza ' + (i + 1);
  const out = words.map(w => WORDS[plain(w)] || w.toLowerCase());
  const s = out.join(' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
const COLOR_NAMES = {
  orange: 'Naranjo', orange2: 'Naranjo claro', cream: 'Crema', black: 'Negro', white: 'Blanco', pink: 'Rosado',
  yellow: 'Amarillo', gold: 'Dorado', red: 'Rojo', blue: 'Azul', green: 'Verde', purple: 'Morado', gray: 'Gris',
  grey: 'Gris', brown: 'Café', inner: 'Interior', silver: 'Plateado',
};
function colorName(mat, k) {
  const n = plain(mat?.name || '');
  return COLOR_NAMES[n] || (n ? n.charAt(0).toUpperCase() + n.slice(1) : 'Color ' + (k + 1));
}

// ---------- categorías del manual ----------
const CATS = [
  { title: 'Cuerpo', text: 'Las piezas grandes del cuerpo. Empieza por la más grande.', keys: ['cuerpo', 'body', 'torso', 'main', 'base', 'pecho', 'chest', 'cadera', 'hip', 'pelvis', 'panza', 'belly', 'hocico', 'muzzle', 'snout', 'vientre', 'shell', 'caparazon'] },
  { title: 'Cara', text: 'Ojos y sus brillos, mejillas y boca.', keys: ['ojo', 'eye', 'brillo', 'highlight', 'pupil', 'boca', 'mouth', 'mejilla', 'cheek', 'lengua', 'tongue', 'diente', 'tooth', 'teeth', 'colmillo', 'fang', 'nariz', 'nose', 'ceja', 'brow'] },
  { title: 'Cabeza y adornos', text: 'Lo que va sobre la cabeza: cuernos, orejas, llamas, crestas.', keys: ['cabeza', 'head', 'cuerno', 'horn', 'oreja', 'ear', 'llama', 'flame', 'fuego', 'fire', 'cresta', 'crest', 'pelo', 'hair', 'antena', 'spike', 'pua'] },
  { title: 'Patas y cola', text: 'Patas, manos, garras, alas y cola.', keys: ['pie', 'foot', 'feet', 'pata', 'leg', 'pierna', 'brazo', 'arm', 'mano', 'hand', 'garra', 'claw', 'cola', 'tail', 'ala', 'wing', 'aleta', 'fin'] },
];
function category(name) {
  const n = plain(name);
  const i = CATS.findIndex(c => c.keys.some(k => n.includes(k)));
  return i < 0 ? CATS.length : i;
}

// ---------- conversión ----------
export async function parseGlb(buffer) {
  return new GLTFLoader().parseAsync(buffer, '');
}

// Convierte la escena de un GLB en un kit armable.
export function kitFromGltf(gltf, { id, name, up = 'auto' }) {
  const scene = gltf.scene;
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse(o => { if (o.isMesh && o.geometry?.attributes?.position) meshes.push(o); });
  if (!meshes.length) throw new Error('El archivo no tiene piezas (mallas) que armar.');
  if (meshes.length > MAX_PARTS) throw new Error(`El modelo tiene ${meshes.length} piezas; el máximo es ${MAX_PARTS}.`);

  // Orientación: muchos generadores modelan con "arriba" en Z.
  const raw = new THREE.Box3();
  meshes.forEach(m => raw.expandByObject(m));
  const rs = raw.getSize(new THREE.Vector3());
  const zUp = up === 'z' || (up === 'auto' && rs.z > rs.y * 1.15 && Math.abs(raw.min.z) < rs.z * 0.08);
  const fix = new THREE.Matrix4();
  if (zUp) fix.makeRotationX(-Math.PI / 2);

  // Geometrías en el espacio del modelo, enderezadas.
  const geos = meshes.map(m => {
    let g = m.geometry.clone();
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(fix, m.matrixWorld));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  });
  // Escalar a 3 unidades de alto, centrar y apoyar en el suelo.
  const box = new THREE.Box3();
  geos.forEach(g => { g.computeBoundingBox(); box.union(g.boundingBox); });
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const H = 3, k = H / (size.y || 1);
  const norm = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y - size.y / 2, -c.z));
  geos.forEach(g => { g.applyMatrix4(norm); g.computeBoundingBox(); g.computeBoundingSphere(); });

  // Frente: si hay piezas de cara (ojos, boca…), girar para que miren hacia +z.
  const faceIdx = meshes.map((m, i) => i).filter(i => category(niceName(meshes[i].name || meshes[i].parent?.name, i)) === 1);
  if (faceIdx.length) {
    const fc = new THREE.Vector3();
    faceIdx.forEach(i => fc.add(geos[i].boundingBox.getCenter(new THREE.Vector3())));
    fc.divideScalar(faceIdx.length);
    if (Math.hypot(fc.x, fc.z) > 0.15) {
      const turn = new THREE.Matrix4().makeRotationY(Math.atan2(-fc.x, fc.z));
      geos.forEach(g => { g.applyMatrix4(turn); g.computeBoundingBox(); g.computeBoundingSphere(); });
    }
  }

  // Runners por color (el color con más volumen es el A).
  const info = meshes.map((m, i) => {
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    const color = mat?.color ? mat.color.clone() : new THREE.Color(0xcccccc);
    const clear = !!(mat && (mat.transparent || mat.opacity < 1));
    const bs = geos[i].boundingBox.getSize(new THREE.Vector3());
    return { i, mat, color, clear, key: color.getHexString() + (clear ? 't' : ''), vol: bs.x * bs.y * bs.z, diag: bs.length(), name: niceName(m.name || m.parent?.name, i) };
  });
  const groups = {};
  info.forEach(p => { (groups[p.key] = groups[p.key] || { key: p.key, color: p.color, clear: p.clear, mat: p.mat, vol: 0, parts: [] }); groups[p.key].vol += p.vol; groups[p.key].parts.push(p); });
  const runnerList = Object.values(groups).sort((a, b) => b.vol - a.vol).slice(0, LETTERS.length);
  const runners = {}, variant = { name: 'Original' }, clear = [];
  runnerList.forEach((g, n) => {
    const L = LETTERS[n];
    runners[L] = colorName(g.mat, n);
    variant[L] = g.color.getHex();
    if (g.clear) clear.push(L);
    g.parts.forEach((p, j) => { p.runner = L; p.id = L + (j + 1); });
  });
  // Nombres repetidos → numerar.
  const seen = {};
  info.forEach(p => { seen[p.name] = (seen[p.name] || 0) + 1; });
  const count = {};
  info.forEach(p => { if (seen[p.name] > 1) { count[p.name] = (count[p.name] || 0) + 1; if (!/izq\.|der\./.test(p.name)) p.name += ' ' + count[p.name]; } });

  // Manual por categorías; la pieza más grande del cuerpo va primero y las demás dependen de ella.
  info.forEach(p => { p.cat = category(p.name); });
  const mainPart = info.filter(p => p.cat === 0).sort((a, b) => b.vol - a.vol)[0] || [...info].sort((a, b) => b.vol - a.vol)[0];
  mainPart.cat = 0;
  const modelDiag = new THREE.Vector3().copy(size).multiplyScalar(k).length();
  info.forEach(p => {
    p.gates = p.diag > modelDiag * 0.4 ? 3 : p.diag > modelDiag * 0.15 ? 2 : 1;
    if (p === mainPart) { p.req = null; return; }
    p.req = mainPart.id;
    const n = plain(p.name);
    if (/brillo|highlight|pupila/.test(n)) {
      const side = /izq/.test(n) ? 'izq' : /der/.test(n) ? 'der' : '';
      const eye = info.find(q => q !== p && /ojo|eye/.test(plain(q.name)) && !/brillo|highlight|pupila/.test(plain(q.name)) && (!side || plain(q.name).includes(side)));
      if (eye) p.req = eye.id;
    }
  });
  const steps = [];
  [...CATS, { title: 'Otras piezas', text: 'Las piezas restantes.' }].forEach((cat, ci) => {
    const ps = info.filter(p => p.cat === ci).sort((a, b) => (a === mainPart ? -1 : b === mainPart ? 1 : b.vol - a.vol));
    if (ps.length) steps.push({ title: cat.title, text: cat.text, parts: ps.map(p => p.id) });
  });
  // Una pieza que depende de otra que va en un paso posterior se adelanta a ese paso.
  const stepOf = id => steps.findIndex(s => s.parts.includes(id));
  info.forEach(p => {
    if (!p.req) return;
    const a = stepOf(p.id), b = stepOf(p.req);
    if (b > a) { steps[a].parts = steps[a].parts.filter(x => x !== p.id); steps[b].parts.push(p.id); }
  });

  const kit = defineKit({
    id, code: 'GLB', name, scale: 'Importado', tagline: 'Modelo importado',
    smooth: true, edgeAngle: 50, clear,
    boxColors: ['#141a2a', '#' + runnerList[0].color.getHexString(), '#' + (runnerList[1] || runnerList[0]).color.getHexString()],
    view: { target: [0, 1.4, 0], dist: 5.4, dir: [0.5, 0.2, 1] },
    shelfScale: 2.6,
    feet: ['body'],
    joints: { body: [null, 0, 1.5, 0] },
    pose: {
      controls: [
        { k: 'turn', label: 'Girar', min: -1.2, max: 1.2 },
        { k: 'lean', label: 'Adelante / atrás', min: -0.3, max: 0.3 },
        { k: 'tilt', label: 'Ladear', min: -0.3, max: 0.3 },
      ],
      presets: { Normal: {}, Curiosa: { tilt: 0.18, turn: 0.4 }, Saltito: { lean: -0.2 } },
      preview: 'Normal',
      apply(J, p) { J.body.rotation.set(+p.lean || 0, +p.turn || 0, +p.tilt || 0); },
    },
    variants: { original: variant },
    runners,
    steps: steps.filter(s => s.parts.length),
    decals: [],
    parts(part) {
      info.forEach(p => part({ id: p.id, runner: p.runner, name: p.name, joint: 'body', req: p.req, gates: p.gates, build(a) { a(geos[p.i]); } }));
    },
  });
  kit.imported = true;
  kit.private = true;
  return kit;
}

const cleanName = n => String(n || 'Modelo').replace(/\.glb$/i, '').replace(/^descargar\s+/i, '').replace(/\s+en formato glb/i, '').trim().slice(0, 40) || 'Modelo';

// Importa un archivo .glb: lo valida, lo guarda y devuelve el kit.
export async function importGlb(file) {
  if (file.size > MAX_BYTES) throw new Error('El archivo pesa más de 40 MB.');
  const buffer = await file.arrayBuffer();
  const head = new Uint8Array(buffer, 0, 4);
  if (String.fromCharCode(...head) !== 'glTF') throw new Error('No es un archivo .glb válido.');
  const id = 'glb-' + Date.now().toString(36);
  const name = cleanName(file.name);
  const kit = kitFromGltf(await parseGlb(buffer), { id, name });
  await saveModel({ id, name, buffer, created: Date.now() });
  return kit;
}

// Carga los modelos importados guardados en este navegador.
export async function loadImportedKits() {
  const out = [];
  let recs = [];
  try { recs = await listModels(); } catch { return out; }
  for (const r of recs) {
    try { out.push(kitFromGltf(await parseGlb(r.buffer), { id: r.id, name: r.name })); } catch { /* modelo dañado: se ignora */ }
  }
  return out;
}
