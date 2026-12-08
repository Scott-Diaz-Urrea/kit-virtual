import * as THREE from 'three';
import { KITS, kitById, loadPrivateKits, loadImported, addKit, removeKit } from './kits.js';
import { assembleFull, displayBase, groundModel, animateKit, BASE_TOP, PRESETS } from './model.js';
import { db, save, newProgress, createStage, textTexture, esc, sfx } from './core.js';
import { mountBuild } from './build.js';

const app = document.getElementById('app');
let cleanup = null;
// Progreso guardado antes de existir varios kits: era de la Véspera.
if (db.current && !db.current.kitId) db.current.kitId = 'vespera';
for (const b of db.builds) if (!b.kitId) b.kitId = 'vespera';
let selKit = db.current?.kitId || KITS[0].id;
const varByKit = {};
const curKit = () => kitById(selKit) || KITS[0];
const curVar = () => { const k = curKit(); const v = varByKit[k.id]; return k.VARIANTS[v] ? v : Object.keys(k.VARIANTS)[0]; };

function go(screen) {
  if (cleanup) { cleanup(); cleanup = null; }
  window.scrollTo(0, 0);
  if (screen === 'home') home();
  else if (screen === 'build') cleanup = mountBuild(app, { kit: kitById(db.current.kitId), onExit: () => go('home'), onDone: () => go('shelf') });
  else if (screen === 'shelf') shelf();
}

// ---------- portada: la caja del kit ----------
function home() {
  const cur = db.current;
  const curK = cur ? kitById(cur.kitId) : null;
  const done = curK ? curK.PARTS.filter(p => cur.attached[p.id]).length : 0;
  const K = curKit();
  const { KIT, VARIANTS, PARTS, RUNNERS, DECALS } = K;
  const pv = curVar();
  const [c1, c2, c3] = K.boxColors;
  app.innerHTML = `
  <div class="home">
    <aside class="kit-list">
      <h2>Kits</h2>
      <div class="kit-tabs" role="tablist" aria-label="Kits" aria-orientation="vertical">
        ${groupedKits().map(([g, ks]) => `<div class="kg">${esc(g)}</div>` + ks.map(k => `<button class="kt${k.id === K.id ? ' on' : ''}" data-kit="${k.id}" role="tab" aria-selected="${k.id === K.id}"><span>${k.KIT.code}</span> <b>${esc(k.KIT.name)}</b>${k.pose && k.pose.animate ? ' <i title="Se mueve sola">✨</i>' : ''}${k.private ? ' 🔒' : ''}</button>`).join('')).join('')}
      </div>
    </aside>
    <div class="box">
      <div class="box-art" style="--c1:${c1};--c2:${c2};--c3:${c3}">
        <canvas id="pv"></canvas>
        <div class="box-top"><span class="grade">KIT VIRTUAL</span><span class="scale">${KIT.scale}</span></div>
        <div class="box-title"><small>${esc(KIT.tagline.toUpperCase())}</small><h1>${KIT.code} <em>${esc(KIT.name.toUpperCase())}</em></h1></div>
        <div class="box-foot"><span>${PARTS.length} piezas</span><span>${RUNNERS.length} runners</span><span>${DECALS.length} calcomanías</span><span>Sin pegamento</span></div>
      </div>
      <div class="variants" role="radiogroup" aria-label="Edición">
        ${Object.entries(VARIANTS).map(([k, v]) => `<button class="var${k === pv ? ' on' : ''}" data-var="${k}" role="radio" aria-checked="${k === pv}">
          <i style="background:#${new THREE.Color(v.A).getHexString()}"></i><i style="background:#${new THREE.Color(v.C).getHexString()}"></i><i style="background:#${new THREE.Color(v.D).getHexString()}"></i>
          ${v.name}</button>`).join('')}
      </div>
    </div>
    <div class="home-actions">
      ${curK ? `<button class="btn primary big" data-a="continue">Continuar armado <small>${curK.KIT.code} ${esc(curK.KIT.name)} · ${curK.VARIANTS[cur.variant]?.name || ''} · ${done}/${curK.PARTS.length} piezas</small></button>` : ''}
      <button class="btn ${curK ? '' : 'primary'} big" data-a="new">Abrir un kit nuevo <small>${KIT.code} ${esc(KIT.name)} · Edición ${VARIANTS[pv].name}</small></button>
      <button class="btn big" data-a="import">Importar modelo 3D (.glb) <small>Cada pieza del modelo pasa a ser una pieza del kit</small></button>
      <input type="file" id="glbFile" accept=".glb,model/gltf-binary" hidden>
      ${K.imported ? `<button class="btn big ghost" data-a="unimport">Quitar este modelo importado <small>${esc(KIT.name)}</small></button>` : ''}
      <p class="import-msg" id="importMsg" role="status"></p>
      <button class="btn big" data-a="shelf">Mi vitrina 🏆 <small>${db.builds.length} figura${db.builds.length === 1 ? '' : 's'} armada${db.builds.length === 1 ? '' : 's'}</small></button>
    </div>
    <p class="note">Corta cada pieza del runner, lima las marcas, sigue el manual y encaja. Diseños originales de esta app.</p>
  </div>`;

  const stage = createStage(app.querySelector('#pv'), { bg: 0x0f1015 });
  stage.scene.background = null;
  stage.renderer.setClearColor(0x000000, 0);
  let fig = null, figJ = null;
  const presets = K.pose ? K.pose.presets : PRESETS;
  const pvPose = presets[K.pose ? K.pose.preview : 'Ataque'] || {};
  function show(v) {
    if (fig) stage.scene.remove(fig);
    const a = assembleFull(K, v, { pose: pvPose, decals: DECALS.map(d => d.id) });
    groundModel(a.root, a.J, 0, K.feet);
    fig = a.root; figJ = a.J;
    stage.scene.add(fig);
  }
  show(pv);
  stage.frame.push((dt, t) => { if (figJ) animateKit(figJ, K, pvPose, t); });
  // la lista queda con el kit elegido a la vista
  const onTab = app.querySelector('.kt.on'), list = app.querySelector('.kit-tabs');
  if (onTab && list) list.scrollTop = onTab.offsetTop - list.offsetTop - list.clientHeight / 2 + onTab.offsetHeight / 2;
  const vd = K.view.dist * 1.36, vt = K.view.target;
  const vdir = new THREE.Vector3(...(K.view.dir || [0.42, 0.13, 1])).normalize().multiplyScalar(vd);
  stage.camera.position.set(vt[0] + vdir.x, vt[1] + vdir.y, vt[2] + vdir.z);
  stage.controls.target.set(...vt);
  stage.controls.autoRotate = true;
  stage.controls.autoRotateSpeed = 2;
  stage.controls.enablePan = false;
  stage.controls.minDistance = vd * 0.4; stage.controls.maxDistance = vd * 1.4;

  app.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.kit) { selKit = b.dataset.kit; return go('home'); }
    if (b.dataset.var) {
      varByKit[K.id] = b.dataset.var;
      app.querySelectorAll('.var').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
      const nb = app.querySelector('[data-a="new"] small');
      if (nb) nb.textContent = `${KIT.code} ${KIT.name} · Edición ${VARIANTS[b.dataset.var].name}`;
      show(b.dataset.var);
      return;
    }
    if (b.dataset.a === 'continue') { if (!curK) return; return go('build'); }
    if (b.dataset.a === 'new') {
      if (db.current && !confirm('Ya tienes un kit a medio armar. ¿Empezar uno nuevo y perder ese avance?')) return;
      db.current = newProgress(curVar());
      db.current.kitId = K.id;
      save();
      sfx.free();
      return go('build');
    }
    if (b.dataset.a === 'shelf') return go('shelf');
    if (b.dataset.a === 'import') return app.querySelector('#glbFile').click();
    if (b.dataset.a === 'unimport') {
      if (!confirm(`¿Quitar el modelo "${KIT.name}" de este dispositivo? Las figuras que armaste con él dejarán de verse en la vitrina.`)) return;
      import('./importer.js').then(m => m.deleteModel(K.id)).then(() => {
        removeKit(K.id);
        if (db.current?.kitId === K.id) { db.current = null; save(); }
        selKit = KITS[0].id;
        go('home');
      });
    }
  };
  app.querySelector('#glbFile').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    const msg = app.querySelector('#importMsg');
    msg.textContent = 'Leyendo el modelo…';
    try {
      const { importGlb } = await import('./importer.js');
      const kit = await importGlb(f);
      addKit(kit);
      selKit = kit.id;
      sfx.done();
      go('home');
    } catch (err) {
      msg.textContent = 'No se pudo importar: ' + (err.message || err);
    }
  };
  cleanup = () => { app.onclick = null; stage.dispose(); };
}

// Kits agrupados para el listado vertical (en el orden de KITS).
function groupedKits() {
  const out = new Map();
  for (const k of KITS) { const g = k.private ? 'Mis kits' : k.imported ? 'Importados' : (k.group || 'Otros'); if (!out.has(g)) out.set(g, []); out.get(g).push(k); }
  return [...out];
}

// ---------- vitrina ----------
function shelf() {
  const builds = db.builds;
  app.innerHTML = `
  <div class="shelf">
    <header class="bar">
      <button class="ib" data-a="back" aria-label="Volver">←</button>
      <div class="ttl"><b>Mi vitrina</b><span>${builds.length} figura${builds.length === 1 ? '' : 's'}</span></div>
      <span></span>
    </header>
    <div class="work">
      <div class="stage"><canvas id="sv"></canvas>${builds.length ? '' : '<div class="empty">Todavía no armas ninguna figura.<br>¡Abre un kit y llénala!</div>'}</div>
      <aside class="panel">
        ${builds.length ? builds.map((b, i) => { const k = kitById(b.kitId); return `<div class="bitem">
          <div><b>${k ? k.KIT.code + ' ' + esc(k.KIT.name) : 'Kit no disponible'} · ${k?.VARIANTS[b.variant]?.name || ''}</b><small>Acabado ${b.finish ?? 100}% · ${(b.decals || []).length} calcomanías · ${esc(b.date || '')}</small></div>
          <button class="btn sm" data-view="${i}" ${k ? '' : 'disabled'}>Ver</button><button class="btn sm ghost" data-del="${i}" aria-label="Quitar">🗑</button></div>`; }).join('')
        : '<p class="step-text">Cuando termines un kit y lo guardes, aparece aquí sobre su base.</p>'}
        <button class="btn primary" data-a="new">Abrir un kit</button>
      </aside>
    </div>
  </div>`;
  const stage = createStage(app.querySelector('#sv'), { bg: 0x1c1a20 });
  const { scene, camera, controls } = stage;
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a32, roughness: 0.7 });
  const glass = new THREE.MeshStandardMaterial({ color: 0xaad8ff, transparent: true, opacity: 0.08, roughness: 0.05 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshStandardMaterial({ color: 0x2c2933, roughness: 0.95 }));
  wall.position.set(0, 9, -2.2);
  scene.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshStandardMaterial({ color: 0x3a2f2a, roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const cols = 3, rows = Math.max(1, Math.ceil(builds.length / cols)), W = 12, H = 3.6;
  const cab = new THREE.Group();
  for (let r = 0; r <= rows; r++) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(W, 0.2, 3.2), wood);
    board.position.set(0, 0.6 + r * H, 0);
    board.receiveShadow = true;
    cab.add(board);
  }
  for (const sx of [-W / 2, W / 2]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.25, rows * H + 0.2, 3.2), wood);
    side.position.set(sx, 0.6 + rows * H / 2, 0);
    cab.add(side);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(W, rows * H, 0.1), new THREE.MeshStandardMaterial({ color: 0x1b1a20, roughness: 0.8 }));
  back.position.set(0, 0.6 + rows * H / 2, -1.55);
  cab.add(back);
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, rows * H), glass);
  front.position.set(0, 0.6 + rows * H / 2, 1.62);
  cab.add(front);
  scene.add(cab);
  const spot = new THREE.PointLight(0xfff1dd, 30, 30);
  spot.position.set(0, 0.6 + rows * H + 2, 4);
  scene.add(spot);

  const slots = [], movers = [];
  stage.frame.push((dt, t) => { for (const m of movers) animateKit(m.J, m.k, m.pose, t + m.off); });
  builds.forEach((b, i) => {
    const r = Math.floor(i / cols), c = i % cols;
    const slot = new THREE.Group();
    slot.position.set((c - 1) * (W / 3), 0.7 + (rows - 1 - r) * H, 0);
    const s = 0.27;
    const base = displayBase(); base.scale.setScalar(s); slot.add(base);
    const k = kitById(b.kitId);
    if (!k) { slots.push(slot); scene.add(slot); return; }
    const a = assembleFull(k, k.VARIANTS[b.variant] ? b.variant : Object.keys(k.VARIANTS)[0], { pose: b.pose || {}, decals: b.decals || [] });
    groundModel(a.root, a.J, BASE_TOP, k.feet);
    a.root.scale.setScalar(s * k.shelfScale);
    a.root.position.y *= s * k.shelfScale;
    a.root.rotation.y = -0.25 + c * 0.25 + (k.view.dir ? -0.9 : 0); // cuadrúpedos: de tres cuartos
    slot.add(a.root);
    if (k.pose && k.pose.animate) movers.push({ J: a.J, k, pose: b.pose || {}, off: i * 1.7 });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshBasicMaterial({ map: textTexture(`${k.KIT.code} ${k.KIT.name}`, { size: 34, w: 320, h: 80 }), transparent: true }));
    plate.position.set(0, 0.12, 1.1);
    plate.rotation.x = -0.5;
    slot.add(plate);
    scene.add(slot);
    slots.push(slot);
  });
  const fov = THREE.MathUtils.degToRad(40);
  const cy = 0.6 + rows * H / 2;
  const fitD = () => Math.max((W + 2) / (2 * Math.tan(fov / 2) * (camera.aspect || 1)), (rows * H + 2) / (2 * Math.tan(fov / 2)));
  camera.position.set(0, cy + 1, fitD() + 2);
  controls.target.set(0, cy, 0);
  controls.minDistance = 2; controls.maxDistance = 35;
  controls.maxPolarAngle = Math.PI * 0.55;

  app.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.a === 'back') return go('home');
    if (b.dataset.a === 'new') return go('home');
    if (b.dataset.view) {
      const sl = slots[+b.dataset.view];
      const p = sl.position.clone().add(new THREE.Vector3(0, 1.4, 0));
      stage.tween(p.clone().add(new THREE.Vector3(0, 0.4, 4.2)), p);
      return;
    }
    if (b.dataset.del) {
      if (!confirm('¿Quitar esta figura de la vitrina? No se puede deshacer.')) return;
      db.builds.splice(+b.dataset.del, 1);
      save();
      go('shelf');
    }
  };
  cleanup = () => { app.onclick = null; stage.dispose(); };
}

Promise.all([loadPrivateKits(), loadImported()]).finally(() => go('home'));
