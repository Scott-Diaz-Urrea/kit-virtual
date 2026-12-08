import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ---------- guardado ----------
const KEY = 'kitvirtual_v1';
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY)) || {};
    return {
      builds: Array.isArray(d.builds) ? d.builds.filter(b => b && typeof b.variant === 'string') : [],
      current: d.current && typeof d.current === 'object' ? d.current : null,
      muted: !!d.muted,
    };
  } catch { return { builds: [], current: null, muted: false }; }
}
export const db = load();
export function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* lleno */ } }
export function newProgress(variant) {
  return { variant, cut: {}, filed: {}, freed: {}, attached: {}, decals: {}, decalsDone: false, pose: {}, started: Date.now() };
}

// ---------- sonido ----------
let ac = null;
function ctx() {
  if (ac && ac.state === 'closed') ac = null;
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function noise(dur, type, freq, q, gain) {
  const c = ctx(); if (!c) return;
  const n = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}
function tone(freq, dur, type = 'square', gain = 0.06, when = 0) {
  const c = ctx(); if (!c) return;
  const t = c.currentTime + when;
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
  const g = c.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  snip() { if (db.muted) return; noise(0.06, 'highpass', 2600, 0.7, 0.5); tone(1800, 0.04, 'square', 0.05); },
  file() { if (db.muted) return; noise(0.14, 'bandpass', 1700, 1.2, 0.35); },
  snap() { if (db.muted) return; tone(950, 0.05, 'square', 0.08); tone(1450, 0.06, 'square', 0.07, 0.05); },
  free() { if (db.muted) return; tone(660, 0.08, 'triangle', 0.08); tone(990, 0.1, 'triangle', 0.07, 0.07); },
  peel() { if (db.muted) return; noise(0.18, 'lowpass', 900, 0.5, 0.25); },
  done() { if (db.muted) return; [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, i * 0.1)); },
  bad() { if (db.muted) return; tone(220, 0.15, 'sawtooth', 0.05); },
};

// ---------- escena ----------
export function createStage(canvas, { bg = 0x1a1c23 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.9;
  // Sombras suaves: la figura se sombrea a sí misma y sobre la base (todos los kits).
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 500);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a48, 0.35));
  const dir = new THREE.DirectionalLight(0xffffff, 1.5);
  dir.position.set(6, 14, 9);
  dir.castShadow = true;
  dir.shadow.mapSize.set(2048, 2048);
  Object.assign(dir.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  dir.shadow.bias = -0.0004;
  dir.shadow.normalBias = 0.03;
  dir.shadow.radius = 3;
  scene.add(dir);
  scene.add(dir.target);
  const rim = new THREE.DirectionalLight(0x9fdcff, 0.6);
  rim.position.set(-8, 6, -10);
  scene.add(rim);

  const frame = [];
  let raf = 0, alive = true;
  const clock = new THREE.Clock();
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  function loop() {
    if (!alive) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    for (const f of frame) f(dt, t);
    controls.update();
    renderer.render(scene, camera);
  }
  loop();

  // Toque corto (no arrastre ni pellizco) → callback con el evento.
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let down = null, pointers = 0;
  const onDown = e => { pointers++; down = pointers === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; };
  const onUp = e => {
    pointers = Math.max(0, pointers - 1);
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const ok = moved < 9 && performance.now() - down.t < 650;
    down = null;
    if (ok && stage.onTap) stage.onTap(e);
  };
  const onCancel = () => { pointers = 0; down = null; };
  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);

  const stage = {
    renderer, scene, camera, controls, frame, onTap: null,
    pick(e, objects) {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      return ray.intersectObjects(objects, true)[0] || null;
    },
    tween(pos, target, dur = 0.55) {
      const p0 = camera.position.clone(), t0 = controls.target.clone();
      let k = 0;
      const f = dt => {
        k = Math.min(1, k + dt / dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        camera.position.lerpVectors(p0, pos, e);
        controls.target.lerpVectors(t0, target, e);
        if (k >= 1) frame.splice(frame.indexOf(f), 1);
      };
      frame.push(f);
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
  return stage;
}

export function textTexture(text, { size = 64, color = '#fff', stroke = 'rgba(0,0,0,.55)', w = 256, h = 128, font = '800' } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.font = `${font} ${size}px system-ui, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (stroke) { g.lineWidth = size / 8; g.strokeStyle = stroke; g.strokeText(text, w / 2, h / 2); }
  g.fillStyle = color; g.fillText(text, w / 2, h / 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function cuttingMat(w = 140, d = 70) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#2d6a4f'; g.fillRect(0, 0, 1024, 512);
  for (let x = 0; x <= 1024; x += 16) {
    g.strokeStyle = x % 128 === 0 ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.1)';
    g.lineWidth = x % 128 === 0 ? 2 : 1;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke();
  }
  for (let y = 0; y <= 512; y += 16) {
    g.strokeStyle = y % 128 === 0 ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.1)';
    g.lineWidth = y % 128 === 0 ? 2 : 1;
    g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
