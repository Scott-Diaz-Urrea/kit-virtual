import * as THREE from 'three';
import {
  buildPart, buildSkeleton, buildDecal, applyPose, animateKit, groundModel, displayBase, BASE_TOP,
  POSE_CONTROLS, PRESETS, runnerColor, materialFor, decalTexture,
} from './model.js';
import { db, save, sfx, createStage, textTexture, cuttingMat, esc } from './core.js';

const RUNNER_O = new THREE.Vector3(-34, 0.35, 0);
const INSPECT_O = new THREE.Vector3(30, 2.6, 0);
const V3 = THREE.Vector3;
const invisible = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

export function mountBuild(root, { kit, onExit, onDone }) {
  const prog = db.current;
  const V = kit.VARIANTS[prog.variant] ? prog.variant : Object.keys(kit.VARIANTS)[0];
  const { PARTS, PART, STEPS, DECALS, RUNNERS, RUNNER_INFO, KIT } = kit;
  const NSTEPS = STEPS.length;
  const partSteps = STEPS.filter(x => x.parts).length;
  const decalStep = STEPS.findIndex(x => x.decals);
  const poseStep = STEPS.findIndex(x => x.pose);
  const POSES = kit.pose ? kit.pose.controls : POSE_CONTROLS;
  const PRESET_LIST = kit.pose ? kit.pose.presets : PRESETS;
  const VIEW_T = new THREE.Vector3(...kit.view.target);
  root.innerHTML = `
  <div class="build">
    <header class="bar">
      <button class="ib" data-a="exit" aria-label="Salir">←</button>
      <div class="ttl"><b>${KIT.code} ${KIT.name}</b><span id="stepTag"></span></div>
      <button class="ib" data-a="mute" aria-label="Sonido">${db.muted ? '🔇' : '🔊'}</button>
    </header>
    <div class="work">
      <div class="stage">
        <canvas id="cv"></canvas>
        <div class="hint" id="hint"></div>
        <div class="rtabs" id="rtabs"></div>
        <nav class="views" id="views">
          <button data-v="runner">✂️ Runners</button>
          <button data-v="inspect">🔍 Pieza</button>
          <button data-v="model">🤖 Figura</button>
        </nav>
      </div>
      <aside class="panel" id="panel"></aside>
    </div>
    <div class="toast" id="toast"></div>
  </div>`;
  const $ = s => root.querySelector(s);
  const stage = createStage($('#cv'), { bg: 0x15171d });
  const { scene, camera, controls } = stage;

  const mat = cuttingMat();
  scene.add(mat);
  scene.add(displayBase());
  const { root: fig, J } = buildSkeleton(kit);
  fig.position.y = BASE_TOP;
  scene.add(fig);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.08, 32), new THREE.MeshStandardMaterial({ color: 0x3b3f4a, roughness: 0.6 }));
  pad.position.set(INSPECT_O.x, 0.04, INSPECT_O.z);
  scene.add(pad);
  const stand = new THREE.Group();
  stand.position.copy(INSPECT_O);
  scene.add(stand);

  // ---------- piezas y runners ----------
  const P = {};
  for (const def of PARTS) P[def.id] = { ...buildPart(def, V, kit), gateIds: [] };
  const gates = {};
  const runnerGroups = {};
  const gateMats = Object.fromEntries(RUNNERS.map(r => [r, materialFor(kit, V, r)]));
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xffe14d, emissive: 0xffa800, emissiveIntensity: 1 });
  const ray = new THREE.Raycaster();
  const gateGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);
  const gateHitGeo = new THREE.CylinderGeometry(0.26, 0.26, 1, 6);
  const nubGeo = new THREE.BoxGeometry(0.2, 0.2, 0.1);
  const nubHitGeo = new THREE.SphereGeometry(0.3, 8, 6);
  const barGeo = new THREE.CylinderGeometry(0.09, 0.09, 1, 8);

  function layoutRunner(letter) {
    const rg = new THREE.Group();
    const items = PARTS.filter(d => d.runner === letter).map(d => {
      const b = new THREE.Box3().setFromObject(P[d.id].inner);
      return { id: d.id, c: b.getCenter(new V3()), w: b.max.x - b.min.x, d: b.max.y - b.min.y };
    });
    const maxW = 9.5, gapX = 0.9, gapZ = 1.4;
    const rows = [];
    let row = { items: [], w: 0, d: 0 };
    for (const it of items) {
      const nx = row.items.length ? row.w + gapX : 0;
      if (row.items.length && nx + it.w > maxW) { rows.push(row); row = { items: [], w: 0, d: 0 }; }
      it.x = row.items.length ? row.w + gapX : 0;
      row.w = it.x + it.w;
      row.d = Math.max(row.d, it.d);
      row.items.push(it);
    }
    rows.push(row);
    const totalW = Math.max(...rows.map(r => r.w));
    let z = 0;
    const bars = [0];
    for (const r of rows) { r.z0 = z + gapZ / 2; z = r.z0 + r.d + gapZ / 2; bars.push(z); }
    const totalD = z, ox = -totalW / 2, oz = -totalD / 2;
    const gm = gateMats[letter];
    // marco
    const frameW = totalW + 1.2;
    for (const bz of bars) {
      const b = new THREE.Mesh(barGeo, gm);
      b.scale.y = frameW; b.rotation.z = Math.PI / 2; b.position.set(0, 0, oz + bz);
      rg.add(b);
    }
    for (const sx of [ox - 0.6, ox + totalW + 0.6]) {
      const b = new THREE.Mesh(barGeo, gm);
      b.scale.y = totalD; b.rotation.x = Math.PI / 2; b.position.set(sx, 0, 0);
      rg.add(b);
    }
    const tag = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.9), gm);
    tag.position.set(ox - 1.15, 0, oz + 0.2);
    rg.add(tag);
    const tagTxt = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: textTexture(letter, { size: 100 }), transparent: true }));
    tagTxt.rotation.x = -Math.PI / 2; tagTxt.position.set(ox - 1.15, 0.09, oz + 0.2);
    rg.add(tagTxt);

    rows.forEach((r, ri) => {
      const offX = (totalW - r.w) / 2;
      for (const it of r.items) {
        const Pp = P[it.id];
        const cx = ox + offX + it.x + it.w / 2, cz = oz + r.z0 + r.d / 2;
        Pp.inner.position.copy(it.c).negate();
        Pp.group.position.set(cx, 0, cz);
        Pp.group.rotation.set(-Math.PI / 2, 0, 0);
        rg.add(Pp.group);
        Object.assign(it, { cx, cz, top: oz + bars[ri], bot: oz + bars[ri + 1] });
      }
    });
    rg.updateMatrixWorld(true);
    // compuertas (puntos de unión) desde el marco hasta la superficie real de la pieza
    for (const r of rows) for (const it of r.items) {
      const Pp = P[it.id];
      const n = Pp.def.gates;
      const offs = n === 1 ? [0] : n === 2 ? [-0.25, 0.25] : [-0.32, 0, 0.32];
      offs.forEach((off, gi) => {
        const toTop = gi % 2 === 0;
        const origin = new V3(it.cx + off * Math.min(it.w, 3), 0, toTop ? it.top : it.bot);
        let dir = new V3(0, 0, toTop ? 1 : -1);
        ray.set(origin, dir);
        let hit = ray.intersectObjects(Pp.meshes, false)[0];
        if (!hit) {
          dir = new V3(it.cx, 0, it.cz).sub(origin).normalize();
          ray.set(origin, dir);
          hit = ray.intersectObjects(Pp.meshes, false)[0];
        }
        if (!hit) {
          // Pieza delgada o hueca: apuntar al vértice más cercano al marco.
          let best = null, bd = Infinity;
          const v = new V3();
          for (const m of Pp.meshes) {
            const pos = m.geometry.attributes.position;
            const step = Math.max(1, Math.floor(pos.count / 400));
            for (let i = 0; i < pos.count; i += step) {
              v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
              const d = v.distanceToSquared(origin);
              if (d < bd) { bd = d; best = v.clone(); }
            }
          }
          if (!best) return;
          dir = best.clone().sub(origin).normalize();
          ray.set(origin, dir);
          hit = ray.intersectObjects(Pp.meshes, false)[0] || { point: best, distance: best.distanceTo(origin) };
        }
        const id = `${it.id}-g${gi}`;
        const len = hit.distance;
        const mesh = new THREE.Mesh(gateGeo, gm);
        mesh.scale.y = len;
        mesh.position.copy(origin).addScaledVector(dir, len / 2);
        mesh.quaternion.setFromUnitVectors(new V3(0, 1, 0), dir);
        const hb = new THREE.Mesh(gateHitGeo, invisible);
        mesh.add(hb);
        mesh.userData.gateId = id; hb.userData.gateId = id;
        rg.add(mesh);
        const inv = Pp.inner.matrixWorld.clone().invert();
        const localPos = hit.point.clone().applyMatrix4(inv);
        const localOut = dir.clone().negate().transformDirection(inv);
        gates[id] = { id, partId: it.id, mesh, localPos, localOut, runner: letter };
        Pp.gateIds.push(id);
        // número de pieza moldeado junto a la compuerta
        if (gi === 0) {
          const num = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.31), new THREE.MeshBasicMaterial({ map: textTexture(it.id, { size: 70 }), transparent: true, depthWrite: false }));
          num.rotation.x = -Math.PI / 2;
          num.position.set(origin.x + 0.48, 0.1, origin.z + (toTop ? -0.22 : 0.22));
          rg.add(num);
        }
      });
    }
    rg.userData.size = { w: totalW + 3, d: totalD + 1 };
    rg.position.copy(RUNNER_O);
    rg.visible = false;
    scene.add(rg);
    return rg;
  }
  RUNNERS.forEach(r => (runnerGroups[r] = layoutRunner(r)));

  function nubMat(pid) {
    const c = new THREE.Color(runnerColor(kit, V, PART[pid].runner)).lerp(new THREE.Color(0xffffff), 0.5);
    return new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, emissive: 0x000000 });
  }
  function makeNub(g) {
    const m = new THREE.Mesh(nubGeo, nubMat(g.partId));
    m.position.copy(g.localPos).addScaledVector(g.localOut, 0.03);
    m.quaternion.setFromUnitVectors(new V3(0, 0, 1), g.localOut);
    const hb = new THREE.Mesh(nubHitGeo, invisible);
    hb.userData.ghost = true;
    m.add(hb);
    m.userData.gateId = g.id; hb.userData.gateId = g.id;
    m.userData.hp = 2;
    P[g.partId].inner.add(m);
    g.nub = m;
  }
  function detach(id) {
    const Pp = P[id];
    if (Pp.group.parent) Pp.group.parent.remove(Pp.group);
    Pp.group.position.set(0, 0, 0);
    Pp.group.rotation.set(0, 0, 0);
    Pp.group.scale.set(1, 1, 1);
    Pp.inner.position.set(0, 0, 0);
  }
  function mountOnModel(id) {
    detach(id);
    J[PART[id].joint].add(P[id].group);
  }

  // estado guardado
  for (const g of Object.values(gates)) if (prog.cut[g.id]) { g.mesh.parent.remove(g.mesh); if (!prog.filed[g.id]) makeNub(g); }
  for (const id in P) {
    if (prog.attached[id]) mountOnModel(id);
    else if (prog.freed[id]) detach(id);
  }
  for (const id in prog.decals) {
    const d = DECALS.find(x => x.id === id);
    if (d && prog.attached[d.part]) P[d.part].inner.add(buildDecal(d));
  }
  // silueta guía tenue (tipo plano) de las piezas que faltan
  const guideMat = new THREE.LineBasicMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.16, depthWrite: false });
  const guides = {};
  for (const def of PARTS) {
    if (prog.attached[def.id]) continue;
    const g = new THREE.Group();
    for (const m of P[def.id].meshes) {
      const l = new THREE.LineSegments(m.children[0].geometry, guideMat);
      l.position.copy(m.position); l.rotation.copy(m.rotation);
      l.raycast = () => {};
      g.add(l);
    }
    J[def.joint].add(g);
    guides[def.id] = g;
  }
  const dropGuide = id => { if (guides[id]) { guides[id].parent.remove(guides[id]); delete guides[id]; } };

  applyPose(J, prog.pose, kit);
  groundModel(fig, J, BASE_TOP, kit.feet);

  // ---------- estado de la interfaz ----------
  let view = 'runner', runnerSel = 'A', inspectId = null, pending = null, ghost = null, pendingDecal = null, spot = null, busy = false;
  let pulse = { ids: new Set(), until: 0 };
  const fx = [];

  const status = id => prog.attached[id] ? 'done' : prog.freed[id] ? 'free' : 'runner';
  function curStep() {
    for (let i = 0; i < partSteps; i++) if (STEPS[i].parts.some(id => !prog.attached[id])) return i;
    return decalStep >= 0 && !prog.decalsDone ? decalStep : poseStep;
  }
  function nubStats() {
    const all = Object.keys(gates).length;
    const filed = Object.keys(prog.filed).length;
    const visible = Object.values(gates).filter(g => prog.cut[g.id] && !prog.filed[g.id] && prog.attached[g.partId]).length;
    return { all, filed, visible };
  }
  function finishPct() {
    const done = PARTS.filter(p => prog.attached[p.id]).flatMap(p => P[p.id].gateIds);
    if (!done.length) return 100;
    return Math.round(100 * done.filter(g => prog.filed[g]).length / done.length);
  }

  let toastT = 0;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 2400);
  }
  function hint(msg) { $('#hint').innerHTML = msg; $('#hint').style.display = msg ? '' : 'none'; }

  // ---------- vistas y cámara ----------
  const fov = THREE.MathUtils.degToRad(40);
  function ctl(pan) {
    controls.enableRotate = !pan;
    controls.screenSpacePanning = !pan;
    controls.mouseButtons = { LEFT: pan ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    controls.touches = { ONE: pan ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
  }
  function fitDist(w, h) {
    const a = camera.aspect || 1;
    return Math.max(w / (2 * Math.tan(fov / 2) * a), h / (2 * Math.tan(fov / 2)));
  }
  function setView(v, opts = {}) {
    view = v;
    controls.autoRotate = false;
    for (const r of RUNNERS) runnerGroups[r].visible = v === 'runner' && r === runnerSel;
    if (v === 'runner') {
      ctl(true);
      const { w, d } = runnerGroups[runnerSel].userData.size;
      const tall = camera.aspect < 1.3;
      const dist = fitDist(w * 1.05, d * (tall ? 1.55 : 1.35)) + 1;
      const tgt = RUNNER_O.clone().add(new V3(0, 0, dist * 0.06));
      stage.tween(tgt.clone().add(new V3(0, dist * 0.97, dist * 0.26)), tgt);
      controls.minDistance = 3; controls.maxDistance = 30;
    } else if (v === 'inspect') {
      ctl(false);
      const r = inspectId ? new THREE.Box3().setFromObject(P[inspectId].inner).getSize(new V3()).length() : 2;
      const dist = Math.max(3.2, fitDist(r, r) * 1.1);
      stage.tween(INSPECT_O.clone().add(new V3(0, dist * 0.3, dist)), INSPECT_O.clone());
      controls.autoRotate = true; controls.autoRotateSpeed = 1.4;
      controls.minDistance = 1.5; controls.maxDistance = 14;
    } else {
      ctl(false);
      const tgt = opts.target || VIEW_T.clone();
      const dist = opts.dist || Math.max(kit.view.dist, fitDist(kit.view.dist * 0.64, kit.view.dist * 0.9));
      const dirv = opts.dir || new V3(...(kit.view.dir || [0.45, 0.22, 1])).normalize();
      stage.tween(tgt.clone().addScaledVector(dirv, dist), tgt);
      controls.minDistance = 2.5; controls.maxDistance = 40;
    }
    renderUI();
  }
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  // ---------- acciones ----------
  function pulseGates(ids, secs = 2.6) {
    pulse = { ids: new Set(ids), until: performance.now() + secs * 1000 };
  }
  function showRunnerFor(id) {
    runnerSel = PART[id].runner;
    setView('runner');
    pulseGates(P[id].gateIds.filter(g => !prog.cut[g]));
    hint(`Corta los puntos de unión de <b>${id}</b> (${esc(PART[id].name)}) ✂️`);
  }
  function cutGate(gid) {
    const g = gates[gid];
    if (!g || prog.cut[gid] || busy) return;
    prog.cut[gid] = true;
    g.mesh.parent.remove(g.mesh);
    makeNub(g);
    sfx.snip();
    burst(g.mesh.getWorldPosition(new V3()), runnerColor(kit, V, g.runner), 5);
    save();
    if (P[g.partId].gateIds.every(x => prog.cut[x])) freePart(g.partId);
    else renderUI();
  }
  function freePart(id) {
    prog.freed[id] = true;
    save();
    sfx.free();
    busy = true;
    const grp = P[id].group, y0 = grp.position.y;
    let k = 0;
    const f = dt => {
      k = Math.min(1, k + dt / 0.4);
      grp.position.y = y0 + k * 1.6;
      if (k >= 1) {
        fx.splice(fx.indexOf(f), 1);
        busy = false;
        detach(id);
        toast(`${id} ${PART[id].name}: ¡suelta!`);
        openInspect(id);
      }
    };
    fx.push(f);
  }
  function openInspect(id) {
    if (prog.attached[id]) return;
    if (inspectId && inspectId !== id && !prog.attached[inspectId] && P[inspectId].group.parent === stand) detach(inspectId);
    if (pending) cancelAttach();
    inspectId = id;
    detach(id);
    P[id].group.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(P[id].inner).getCenter(new V3());
    P[id].inner.position.copy(c).negate();
    stand.add(P[id].group);
    setView('inspect');
  }
  function nubsOf(id) { return P[id].gateIds.map(g => gates[g].nub).filter(n => n && n.parent); }
  function fileNub(gid) {
    const g = gates[gid];
    if (!g || !g.nub || prog.filed[gid]) return;
    sfx.file();
    burst(g.nub.getWorldPosition(new V3()), 0xffffff, 6, 0.6);
    g.nub.userData.hp--;
    if (g.nub.userData.hp > 0) { g.nub.scale.z = 0.4; g.nub.scale.x = g.nub.scale.y = 0.8; return; }
    g.nub.parent.remove(g.nub);
    g.nub = null;
    prog.filed[gid] = true;
    save();
    if (inspectId && !nubsOf(inspectId).length) toast('¡Pieza limpia! Lista para encajar.');
    renderUI();
  }
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x7fe9ff, transparent: true, opacity: 0.35, depthWrite: false });
  function startAttach(id) {
    const def = PART[id];
    if (def.req && !prog.attached[def.req]) {
      sfx.bad();
      toast(`Primero encaja ${def.req} (${PART[def.req].name}).`);
      return;
    }
    if (pending) cancelAttach();
    if (inspectId === id) inspectId = null;
    pending = id;
    const joint = J[def.joint];
    detach(id);
    joint.add(P[id].group);
    ghost = new THREE.Group();
    for (const m of P[id].meshes) {
      const gm = new THREE.Mesh(m.geometry, ghostMat);
      gm.position.copy(m.position); gm.rotation.copy(m.rotation);
      gm.userData.ghost = true;
      ghost.add(gm);
    }
    joint.add(ghost);
    fig.updateMatrixWorld(true);
    const jw = joint.getWorldPosition(new V3());
    const side = Math.abs(jw.x) > 0.2 ? Math.sign(jw.x) : 1;
    const off = joint.worldToLocal(jw.clone().add(new V3(side * 1.6, 0.7, 1.8)));
    P[id].group.position.copy(off);
    P[id].hover = off.clone();
    setView('model', { target: jw, dist: 9 });
  }
  function cancelAttach() {
    if (!pending) return;
    const id = pending;
    if (ghost) ghost.parent.remove(ghost);
    ghost = null;
    pending = null;
    detach(id);
  }
  function snap() {
    if (!pending || busy) return;
    const id = pending;
    const grp = P[id].group, from = grp.position.clone();
    busy = true;
    let k = 0;
    const f = dt => {
      k = Math.min(1, k + dt / 0.32);
      const e = 1 - Math.pow(1 - k, 3);
      grp.position.lerpVectors(from, new V3(), e);
      if (k >= 1) {
        fx.splice(fx.indexOf(f), 1);
        busy = false;
        grp.position.set(0, 0, 0);
        if (ghost) ghost.parent.remove(ghost);
        ghost = null;
        pending = null;
        prog.attached[id] = true;
        dropGuide(id);
        save();
        sfx.snap();
        ring(grp.getWorldPosition(new V3()));
        const before = stepOf(id);
        groundModel(fig, J, BASE_TOP, kit.feet);
        if (STEPS[before].parts.every(x => prog.attached[x])) {
          setTimeout(() => { sfx.done(); toast(`¡Paso ${before + 1} terminado: ${STEPS[before].title}!`); }, 250);
        }
        const left = nubsOf(id).length;
        if (left) setTimeout(() => toast(`Quedaron ${left} marca${left > 1 ? 's' : ''} sin limar en ${id}.`), 900);
        renderUI();
        hint('');
      }
    };
    fx.push(f);
  }
  const stepOf = id => STEPS.findIndex(s => s.parts && s.parts.includes(id));

  // calcomanías
  function spotTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.setLineDash([12, 8]); g.lineWidth = 8; g.strokeStyle = '#ffe14d';
    g.strokeRect(6, 6, 116, 116);
    const t = new THREE.CanvasTexture(c); return t;
  }
  const spotMat = new THREE.MeshBasicMaterial({ map: spotTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  function startDecal(id) {
    const d = DECALS.find(x => x.id === id);
    if (!d || prog.decals[id]) return;
    if (spot) spot.parent.remove(spot);
    pendingDecal = id;
    spot = new THREE.Mesh(new THREE.PlaneGeometry(d.size[0] * 1.15, d.size[1] * 1.15), spotMat);
    spot.position.fromArray(d.pos); spot.rotation.fromArray(d.rot);
    const hb = new THREE.Mesh(new THREE.PlaneGeometry(d.size[0] * 2.4, d.size[1] * 2.4), invisible);
    spot.add(hb);
    P[d.part].inner.add(spot);
    fig.updateMatrixWorld(true);
    const wp = spot.getWorldPosition(new V3());
    const n = new V3(0, 0, 1).transformDirection(spot.matrixWorld);
    setView('model', { target: wp, dist: 4.5, dir: n.add(new V3(0, 0.25, 0)).normalize() });
    hint(`Toca el recuadro amarillo para pegar <b>${esc(d.name)}</b>`);
  }
  function applyDecal() {
    const d = DECALS.find(x => x.id === pendingDecal);
    if (!d) return;
    spot.parent.remove(spot);
    spot = null;
    pendingDecal = null;
    const m = buildDecal(d);
    m.scale.setScalar(0.2);
    P[d.part].inner.add(m);
    let k = 0;
    const f = dt => { k = Math.min(1, k + dt / 0.3); m.scale.setScalar(0.2 + 0.8 * (1 - Math.pow(1 - k, 2))); if (k >= 1) fx.splice(fx.indexOf(f), 1); };
    fx.push(f);
    prog.decals[d.id] = true;
    save();
    sfx.peel();
    hint('');
    renderUI();
  }

  // ---------- efectos ----------
  const bitGeo = new THREE.BoxGeometry(0.05, 0.05, 0.05);
  function burst(pos, color, n = 5, spread = 1) {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true });
    for (let i = 0; i < n; i++) {
      const b = new THREE.Mesh(bitGeo, m);
      b.position.copy(pos);
      const vel = new V3((Math.random() - 0.5) * 2 * spread, Math.random() * 2 * spread + 0.6, (Math.random() - 0.5) * 2 * spread);
      scene.add(b);
      let life = 0.6;
      const f = dt => {
        life -= dt; vel.y -= 6 * dt;
        b.position.addScaledVector(vel, dt);
        m.opacity = Math.max(0, life / 0.6);
        if (life <= 0) { scene.remove(b); fx.splice(fx.indexOf(f), 1); }
      };
      fx.push(f);
    }
  }
  function ring(pos) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 32), new THREE.MeshBasicMaterial({ color: 0x7fe9ff, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    r.position.copy(pos);
    r.lookAt(camera.position);
    scene.add(r);
    let k = 0;
    const f = dt => {
      k += dt / 0.45;
      r.scale.setScalar(1 + k * 3);
      r.material.opacity = Math.max(0, 1 - k);
      if (k >= 1) { scene.remove(r); fx.splice(fx.indexOf(f), 1); }
    };
    fx.push(f);
  }

  stage.frame.push((dt, t) => {
    for (const f of fx.slice()) f(dt, t);
    if (kit.pose && kit.pose.animate && curStep() === poseStep) animateKit(J, kit, prog.pose, t); // figuras que se mueven solas
    const now = performance.now();
    hlMat.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 9);
    for (const g of Object.values(gates)) {
      if (!g.mesh.parent) continue;
      const want = pulse.ids.has(g.id) && now < pulse.until ? hlMat : gateMats[g.runner];
      if (g.mesh.material !== want) g.mesh.material = want;
    }
    if (inspectId && view === 'inspect') {
      const e = 0.55 + 0.45 * Math.sin(t * 6);
      for (const n of nubsOf(inspectId)) n.material.emissive.setRGB(e, e * 0.75, 0.1 * e);
    }
    if (pending) {
      ghostMat.opacity = 0.22 + 0.18 * Math.sin(t * 5);
      const hv = P[pending].hover;
      if (hv && !busy) P[pending].group.position.y = hv.y + Math.sin(t * 2.5) * 0.12;
    }
    if (spot) spot.material.opacity = 0.55 + 0.45 * Math.sin(t * 6);
  });

  // ---------- toques en la escena ----------
  const idOf = o => { while (o) { if (o.userData.gateId) return o.userData.gateId; o = o.parent; } return null; };
  stage.onTap = e => {
    if (busy) return;
    if (view === 'runner') {
      const list = Object.values(gates).filter(g => g.runner === runnerSel && g.mesh.parent).map(g => g.mesh);
      const h = stage.pick(e, list);
      if (h) return cutGate(idOf(h.object));
      const parts = PARTS.filter(p => p.runner === runnerSel && status(p.id) === 'runner').flatMap(p => P[p.id].meshes);
      const ph = stage.pick(e, parts);
      if (ph) {
        let o = ph.object; while (o && !o.userData.partId) o = o.parent;
        if (o) { pulseGates(P[o.userData.partId].gateIds.filter(g => !prog.cut[g])); hint(`Para soltar <b>${o.userData.partId}</b>, corta sus puntos de unión (brillan) ✂️`); }
      }
    } else if (view === 'inspect' && inspectId) {
      const h = stage.pick(e, nubsOf(inspectId));
      if (h) fileNub(idOf(h.object));
    } else if (view === 'model') {
      if (pending) {
        const h = stage.pick(e, [ghost, P[pending].group]);
        if (h) snap();
      } else if (spot) {
        const h = stage.pick(e, [spot]);
        if (h) applyDecal();
      }
    }
  };

  // ---------- interfaz ----------
  function chip(id) {
    const st = status(id);
    const icon = st === 'done' ? '✓' : st === 'free' ? '🔧' : '✂️';
    const locked = st !== 'done' && PART[id].req && !prog.attached[PART[id].req];
    return `<button class="chip ${st}${locked ? ' later' : ''}${inspectId === id ? ' sel' : ''}" data-part="${id}" title="${esc(PART[id].name)}">
      <span class="c-ic">${icon}</span><b>${id}</b><small>${esc(PART[id].name)}</small></button>`;
  }
  function renderUI() {
    const si = curStep();
    const S = STEPS[si];
    $('#stepTag').textContent = `Paso ${si + 1}/${NSTEPS} · ${S.title}`;
    root.querySelectorAll('#views button').forEach(b => {
      b.classList.toggle('on', b.dataset.v === view);
      if (b.dataset.v === 'inspect') b.disabled = !inspectId;
    });
    // pestañas de runner
    const rt = $('#rtabs');
    rt.style.display = view === 'runner' ? '' : 'none';
    rt.innerHTML = RUNNERS.map(r => {
      const left = PARTS.filter(p => p.runner === r && status(p.id) === 'runner').length;
      const col = '#' + new THREE.Color(runnerColor(kit, V, r)).getHexString();
      return `<button class="rt${r === runnerSel ? ' on' : ''}" data-runner="${r}" title="${RUNNER_INFO[r]}"><i style="background:${col}"></i>${r}<small>${left || '✓'}</small></button>`;
    }).join('');

    let act = '';
    let h = `<div class="step-head"><span class="num">${si + 1}</span><div><b>${S.title}</b><small>Paso ${si + 1} de ${NSTEPS}</small></div></div><p class="step-text">${S.text}</p>`;
    if (S.parts) {
      h += `<div class="chips">${S.parts.map(chip).join('')}</div>`;
      const others = PARTS.filter(p => status(p.id) === 'free' && !S.parts.includes(p.id));
      if (others.length) h += `<div class="sub">Otras piezas ya cortadas</div><div class="chips">${others.map(p => chip(p.id)).join('')}</div>`;
    }
    if (view === 'inspect' && inspectId) {
      const n = nubsOf(inspectId).length;
      act = `<div class="card act">
        <div class="act-t"><b>${inspectId}</b> ${esc(PART[inspectId].name)}</div>
        <p>${n ? `Tiene <b>${n}</b> marca${n > 1 ? 's' : ''} del corte. Tócala${n > 1 ? 's' : ''} para limar (2 pasadas cada una).` : 'Pieza limpia, sin marcas. ✨'}</p>
        <button class="btn primary" data-a="attach">Encajar en la figura ▶</button></div>`;
      hint(n ? 'Toca las marcas brillantes para limarlas 🔧' : '¡Limpia! Ahora encájala en la figura.');
    }
    if (view === 'model' && pending) {
      act = `<div class="card act"><div class="act-t"><b>${pending}</b> ${esc(PART[pending].name)}</div>
        <p>Toca la pieza o la silueta celeste para encajarla.</p>
        <button class="btn" data-a="cancel">Dejarla en la bandeja</button></div>`;
      hint(`Toca la silueta celeste para encajar <b>${pending}</b> 🔩`);
    }
    if (S.decals) {
      h += `<div class="decal-sheet">${DECALS.map(d => `<button class="decal${prog.decals[d.id] ? ' used' : ''}${pendingDecal === d.id ? ' sel' : ''}" data-decal="${d.id}" ${prog.decals[d.id] ? 'disabled' : ''}>
        <img alt="" src="${decalTexture(d).image.toDataURL()}"><small>${esc(d.name)}</small></button>`).join('')}</div>
        <button class="btn primary" data-a="decalsdone">${Object.keys(prog.decals).length === DECALS.length ? 'Seguir a la pose ▶' : 'Terminar calcomanías ▶'}</button>`;
    }
    if (S.pose) {
      h += `<div class="presets">${Object.keys(PRESET_LIST).map(k => `<button class="btn sm" data-preset="${k}">${k}</button>`).join('')}</div>
        <div class="sliders">${POSES.map(c => `<label><span>${c.label}</span><input type="range" min="${c.min}" max="${c.max}" step="${c.step || 0.01}" value="${+prog.pose[c.k] || 0}" data-k="${c.k}"></label>`).join('')}</div>
        <button class="btn primary" data-a="finish">Guardar en la vitrina 🏆</button>`;
    }
    const ns = nubStats();
    const nAtt = PARTS.filter(p => prog.attached[p.id]).length;
    h += `<div class="stats"><span>🧩 ${nAtt}/${PARTS.length} piezas</span><span>✂️ ${Object.keys(prog.cut).length}/${ns.all} cortes</span><span>✨ Acabado ${finishPct()}%</span></div>`;
    $('#panel').innerHTML = act + h;
    if (act) $('#panel').scrollTop = 0;
    if (view === 'runner' && !pulse.ids.size) hint(`Runner ${runnerSel} · ${RUNNER_INFO[runnerSel]}. Toca un punto de unión para cortarlo ✂️`);
    if (view === 'model' && !pending && !spot) hint(S.pose ? 'Mueve los controles para posar tu figura' : 'Gira con el dedo · pellizca para acercar');
  }

  root.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.a === 'exit') { stage.dispose(); onExit(); return; }
    if (b.dataset.a === 'mute') { db.muted = !db.muted; save(); b.textContent = db.muted ? '🔇' : '🔊'; return; }
    if (b.dataset.v) {
      if (b.dataset.v !== 'model' && pending) cancelAttach();
      if (b.dataset.v !== 'model' && spot) { spot.parent.remove(spot); spot = null; pendingDecal = null; }
      if (b.dataset.v === 'runner') pulse = { ids: new Set(), until: 0 };
      setView(b.dataset.v);
      return;
    }
    if (b.dataset.runner) { runnerSel = b.dataset.runner; pulse = { ids: new Set(), until: 0 }; setView('runner'); return; }
    if (b.dataset.part) {
      const id = b.dataset.part, st = status(id);
      if (st === 'runner') showRunnerFor(id);
      else if (st === 'free') openInspect(id);
      else { fig.updateMatrixWorld(true); setView('model', { target: P[id].group.getWorldPosition(new V3()), dist: 8 }); }
      return;
    }
    if (b.dataset.a === 'attach' && inspectId) return startAttach(inspectId);
    if (b.dataset.a === 'cancel') { cancelAttach(); renderUI(); hint(''); return; }
    if (b.dataset.decal) return startDecal(b.dataset.decal);
    if (b.dataset.a === 'decalsdone') {
      if (spot) { spot.parent.remove(spot); spot = null; pendingDecal = null; }
      prog.decalsDone = true; save(); setView('model'); return;
    }
    if (b.dataset.preset) {
      prog.pose = { ...PRESET_LIST[b.dataset.preset] };
      applyPose(J, prog.pose, kit); groundModel(fig, J, BASE_TOP, kit.feet); save(); renderUI(); return;
    }
    if (b.dataset.a === 'finish') {
      db.builds.push({
        id: Date.now().toString(36), kitId: kit.id, variant: V, pose: { ...prog.pose },
        decals: Object.keys(prog.decals), finish: finishPct(), date: new Date().toISOString().slice(0, 10),
      });
      db.current = null;
      save();
      sfx.done();
      stage.dispose();
      onDone();
    }
  });
  let saveT = 0;
  root.addEventListener('input', e => {
    const k = e.target.dataset.k;
    if (!k) return;
    prog.pose[k] = +e.target.value;
    applyPose(J, prog.pose, kit);
    groundModel(fig, J, BASE_TOP, kit.feet);
    clearTimeout(saveT);
    saveT = setTimeout(save, 400);
  });

  // Para pruebas: localStorage.kitdebug = '1' expone el estado interno.
  if (localStorage.getItem('kitdebug') === '1') {
    window.__kit = {
      gates, P, prog, stage, J, fig, cutGate, fileNub, startAttach, snap, openInspect, setView, startDecal, applyDecal,
      screenOf(obj) {
        const v = obj.getWorldPosition(new V3()).project(camera);
        const r = stage.renderer.domElement.getBoundingClientRect();
        return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
      },
    };
  }

  // vista inicial (la cámara parte de lejos y se acerca)
  camera.position.set(0, 20, 30);
  controls.target.set(0, 5, 0);
  const si = curStep();
  if (si >= partSteps) setView('model');
  else {
    const next = STEPS[si].parts.find(id => status(id) === 'runner');
    const free = STEPS[si].parts.find(id => status(id) === 'free');
    if (free && !next) openInspect(free);
    else { runnerSel = next ? PART[next].runner : 'A'; setView('runner'); if (next) pulseGates(P[next].gateIds.filter(g => !prog.cut[g])); }
  }
  return () => stage.dispose();
}
