// Kit original "VX-13 Noctara, jinete del eclipse". Diseño propio de esta app.
// Superficies curvas (piezas torneadas, contornos suavizados con bisel redondeado,
// cuernos y garras que se afinan) para un acabado liso, no de bloques.
// Rasgos: corona de dos cuernos hacia atrás, visor de una franja, melena de placas,
// guantelete con garras (izq.), guadaña lunar (der.), tapado largo de placas,
// cadena con hoja, botas altas con espuelas y alas de membrana en media luna.
import { PI, sph, mir, egg, lathe, soft, horn, ring, capsule, defineKit } from './geo.js';

const CHEST = [[0, 1.48], [0.92, 1.42], [1.08, 1.0], [0.82, 0.45], [0.38, 0.08], [0, 0], [-0.38, 0.08], [-0.82, 0.45], [-1.08, 1.0], [-0.92, 1.42]];
const PECS = [[0.1, 1.3], [0.82, 1.24], [0.74, 0.78], [0.36, 0.58], [0.1, 0.72]];
const BACK = [[0, 0.75], [0.62, 0.62], [0.68, -0.35], [0.32, -0.85], [0, -0.95], [-0.32, -0.85], [-0.68, -0.35], [-0.62, 0.62]];
const FLARE = [[-0.75, 0], [-0.35, 0.32], [0.25, 0.48], [0.8, 0.25], [0.6, 0.1], [0.05, 0.24], [-0.45, 0.06]];
const LEAF = [[0, 0], [0.13, -0.35], [0.12, -1.2], [0.03, -1.85], [-0.05, -1.25], [-0.07, -0.35]];
const SCYTHE = [[0, 0.15], [0.7, 0.5], [1.5, 0.35], [2.05, -0.35], [1.35, 0.02], [0.55, -0.05]];
const WING = [[0, 0.05], [0.9, 0.75], [1.9, 1.55], [2.9, 1.95], [3.3, 1.45], [2.75, 0.75], [2.95, -0.1], [2.25, -0.3], [2.3, -1.0], [1.5, -0.8], [1.25, -1.45], [0.55, -0.65]];
const COAT_F = [[0.02, 0.1], [0.55, 0.1], [0.62, -0.6], [0.5, -1.6], [0.22, -2.05], [0.04, -1.25]];
const COAT_B = [[-0.75, 0.1], [0.75, 0.1], [0.72, -1.2], [0.38, -2.45], [0, -2.0], [-0.38, -2.45], [-0.72, -1.2]];

// ---- calcomanías dibujadas a mano ----
function drawMoon(g, W, H) {
  g.translate(W / 2, H / 2);
  g.fillStyle = '#ff8a2a';
  g.beginPath(); g.arc(0, 0, 100, 0, PI * 2); g.fill();
  g.globalCompositeOperation = 'destination-out';
  g.beginPath(); g.arc(38, -22, 88, 0, PI * 2); g.fill();
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#ffe2b8';
  for (const [x, y, r] of [[50, 60, 9], [70, 20, 6], [30, 90, 5]]) { g.beginPath(); g.arc(x, y, r, 0, PI * 2); g.fill(); }
}
function drawNum(g, W, H) {
  g.font = '900 170px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 14; g.strokeStyle = '#120f18'; g.strokeText('13', W / 2, H / 2 + 8);
  g.fillStyle = '#ff8a2a'; g.fillText('13', W / 2, H / 2 + 8);
}
function drawName(g, W, H) {
  g.font = '900 italic 92px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 12; g.strokeStyle = '#120f18'; g.strokeText('NOCTARA', W / 2, H / 2 + 4);
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, '#ffd27a'); gr.addColorStop(1, '#ff5a1f');
  g.fillStyle = gr; g.fillText('NOCTARA', W / 2, H / 2 + 4);
}
function drawFlame(g, W, H) {
  const gr = g.createLinearGradient(0, H, 0, 0);
  gr.addColorStop(0, '#ff3d1f'); gr.addColorStop(0.6, '#ff9a2a'); gr.addColorStop(1, '#ffe08a');
  g.fillStyle = gr;
  g.beginPath();
  g.moveTo(W * 0.15, H);
  g.bezierCurveTo(W * 0.05, H * 0.6, W * 0.45, H * 0.55, W * 0.3, H * 0.25);
  g.bezierCurveTo(W * 0.6, H * 0.45, W * 0.55, H * 0.15, W * 0.62, 0);
  g.bezierCurveTo(W * 0.95, H * 0.35, W * 0.7, H * 0.6, W * 0.9, H);
  g.closePath(); g.fill();
}

export const NOCTARA = defineKit({
  id: 'noctara',
  code: 'VX-13',
  name: 'Noctara',
  tagline: 'Jinete del eclipse',
  smooth: true,
  edgeAngle: 60,
  boxColors: ['#141a3d', '#5a2dd0', '#ff7a1f'],
  variants: {
    eclipse: { name: 'Eclipse', A: 0x27305a, B: 0x2c2e36, C: 0xc3c8d2, D: 0xff7a1f, E: 0xffa040, F: 0x5a2d6e },
    hueso:   { name: 'Hueso',   A: 0xe8e2d4, B: 0x3b3640, C: 0x8e1b2b, D: 0xd8a640, E: 0xff4040, F: 0x6d1d2a },
    sangre:  { name: 'Sangre',  A: 0x8f1022, B: 0x1e1c22, C: 0xe6dfd2, D: 0xcfd6e0, E: 0x7df9ff, F: 0x2a2630 },
  },
  runners: { A: 'Armadura', B: 'Esqueleto', C: 'Plata', D: 'Fuego', E: 'Transparente', F: 'Alas' },
  steps: [
    { title: 'Torso', parts: ['B1', 'B3', 'A1', 'C3', 'E2', 'A2'], text: 'Arma el esqueleto del torso y la cintura. Encima va el peto con su cuello curvo, las bandas del abdomen y la gema; la espalda atrás.' },
    { title: 'Cabeza', parts: ['B10', 'A11', 'E1', 'D1', 'D2', 'C4', 'C5'], text: 'Cuello, casco con máscara, visor transparente, los dos cuernos de fuego y la melena de placas a cada lado.' },
    { title: 'Brazos', parts: ['B4', 'B5', 'A3', 'A4', 'A5', 'A6', 'B8', 'B9'], text: 'Esqueleto de cada brazo y hombreras. A la izquierda va el guantelete con garras; a la derecha el antebrazo liso. Luego las manos.' },
    { title: 'Cadera y piernas', parts: ['B2', 'B6', 'B7', 'C1', 'C2', 'A7', 'A8', 'A9', 'A10', 'D3', 'D4'], text: 'Cadera y muslos, su armadura plateada, las botas altas con rodillera, los pies y las espuelas.' },
    { title: 'Tapado y armas', parts: ['A12', 'A13', 'A14', 'C6', 'C7', 'D5', 'C8'], text: 'Las placas largas del tapado (dos delante, una atrás), los faldones laterales, la cadena con hoja y la guadaña lunar en la mano derecha.' },
    { title: 'Alas', parts: ['F1', 'F2'], text: 'Las alas de membrana se encajan en la espalda.' },
  ],
  decals: [
    { id: 'n1', name: 'Luna creciente', part: 'A7', pos: [0, 0, 0.66], rot: [-0.15, 0, 0], size: [0.36, 0.36], draw: drawMoon },
    { id: 'n2', name: 'Número 13', part: 'C1', pos: [0, -1.15, 0.5], rot: [0, 0, 0], size: [0.32, 0.26], draw: drawNum, ch: 210 },
    { id: 'n3', name: 'NOCTARA', part: 'A14', pos: [0, -1.096, -0.94], rot: [0.25, PI, 0], size: [1.1, 0.28], draw: drawName, cw: 512, ch: 130 },
    { id: 'n4', name: 'Franja de fuego', part: 'A12', pos: [0.439, -1.088, 0.712], rot: [-0.14, 0.18, 0], size: [0.38, 0.62], draw: drawFlame, cw: 160, ch: 260 },
  ],
  parts(part, pair) {
    // ===== Runner B: esqueleto =====
    part({ id: 'B1', runner: 'B', name: 'Esqueleto del torso', joint: 'chest', gates: 3, build(a) {
      a(egg(0.8, 1, 0.95, 0.68), [0, 0.72, 0]);
      a(capsule(0.15, 2.0), [0, 1.05, 0], [0, 0, PI / 2]);
    } });
    part({ id: 'B3', runner: 'B', name: 'Cintura', joint: 'waist', gates: 2, build(a) {
      a(lathe([[0, 0], [0.42, 0.04], [0.33, 0.5], [0.42, 0.96], [0, 1.0]], { sz: 0.75 }));
    } });
    part({ id: 'B10', runner: 'B', name: 'Cuello', joint: 'neck', req: 'B1', gates: 1, build(a) {
      a(lathe([[0, 0], [0.25, 0.02], [0.19, 0.45], [0, 0.55]]), [0, -0.08, 0]);
    } });
    part({ id: 'B2', runner: 'B', name: 'Cadera', joint: 'pelvis', req: 'B3', gates: 3, build(a) {
      a(egg(0.78, 1, 0.5, 0.66), [0, -0.1, 0]);
      a(sph(0.27, 16), [0.55, -0.35, 0]);
      a(sph(0.27, 16), [-0.55, -0.35, 0]);
    } });
    pair(['B4', 'B5'], { runner: 'B', name: 'Brazo', joint: 'sh', req: ['B1', 'B1'], gates: 2, build(a) {
      a(sph(0.3, 16));
      a(lathe([[0, -1.78], [0.21, -1.7], [0.26, -1.35], [0.28, -0.6], [0.24, -0.2], [0, -0.1]]));
      a(sph(0.22, 16), [0, -1.75, 0]);
    } });
    pair(['B6', 'B7'], { runner: 'B', name: 'Muslo interno', joint: 'hip', req: ['B2', 'B2'], gates: 2, build(a) {
      a(sph(0.3, 16));
      a(lathe([[0, -2.68], [0.24, -2.6], [0.27, -2.0], [0.31, -0.8], [0.27, -0.2], [0, -0.1]]));
      a(sph(0.27, 16), [0, -2.6, 0]);
    } });
    part({ id: 'B8', runner: 'B', name: 'Mano izq.', joint: 'wrL', req: 'A5', gates: 1, build(a) {
      a(egg(0.21, 1, 1.15, 0.8), [0, -0.2, 0]);
      [-0.13, -0.045, 0.045, 0.13].forEach(x => a(capsule(0.05, 0.26, 10), [x, -0.5, 0.05], [0.35, 0, 0]));
      a(capsule(0.05, 0.2, 10), [-0.18, -0.3, 0.1], [0, 0, -0.6]);
    } });
    part({ id: 'B9', runner: 'B', name: 'Mano der.', joint: 'wrR', req: 'A6', gates: 1, build(a) {
      a(egg(0.23, 1, 1.1, 1), [0, -0.22, 0]);
      a(capsule(0.09, 0.3, 10), [0, -0.3, 0.14], [0, 0, PI / 2]);
      a(capsule(0.06, 0.18, 10), [0.17, -0.22, 0.12], [0, 0, 0.5]);
    } });

    // ===== Runner A: armadura =====
    part({ id: 'A1', runner: 'A', name: 'Peto', joint: 'chest', req: 'B1', gates: 3, build(a) {
      a(soft(CHEST, 0.32, { bevel: 0.12 }), [0, 0, 0.4]);
      for (const s of [1, -1]) a(soft(mir(PECS, s), 0.1, { bevel: 0.07, segs: 3 }), [0, 0, 0.7], [0, 0.25 * s, 0]);
      a(ring(0.36, 0.06, PI), [0, 1.42, 0], [PI / 2, 0, 0]);
    } });
    part({ id: 'A2', runner: 'A', name: 'Espalda', joint: 'back', req: 'B1', gates: 3, build(a) {
      a(soft(BACK, 0.36, { bevel: 0.1 }), [0, 0, -0.12]);
      for (const s of [1, -1]) a(egg(0.18), [0.45 * s, 0.35, -0.32]);
    } });
    part({ id: 'A11', runner: 'A', name: 'Casco', joint: 'head', req: 'B10', gates: 2, build(a) {
      a(egg(0.46, 0.95, 1.05, 1.08), [0, 0.5, 0]);
      a(ring(0.47, 0.05, PI), [0, 0.5, 0], [0, PI / 2, 0]);
      a(soft([[0, -0.08], [0.3, 0.08], [0.36, 0.38], [0.16, 0.4], [0, 0.33], [-0.16, 0.4], [-0.36, 0.38], [-0.3, 0.08]], 0.18, { bevel: 0.05, segs: 3 }), [0, 0.08, 0.34]);
    } });
    pair(['A3', 'A4'], { runner: 'A', name: 'Hombrera', joint: 'sh', req: ['B4', 'B5'], gates: 2, build(a, s) {
      a(egg(0.5, 1.05, 0.82, 1.1), [0.18 * s, 0.12, 0]);
      a(soft(mir(FLARE, s), 0.1, { bevel: 0.04, segs: 3 }), [0.38 * s, 0.42, 0], [0, 0, -0.45 * s]);
    } });
    part({ id: 'A5', runner: 'A', name: 'Guantelete con garras', joint: 'elL', req: 'B4', gates: 3, build(a) {
      a(lathe([[0, -1.78], [0.44, -1.72], [0.48, -1.5], [0.37, -0.9], [0.3, -0.2], [0, -0.1]], { sz: 0.85 }));
      for (const x of [-0.2, 0, 0.2]) a(horn([[x, -1.6, 0.2], [x * 1.05, -2.15, 0.42], [x * 1.1, -2.7, 0.32], [x * 1.1, -2.95, 0.12]], 0.085, 0.008));
      a(horn([[0, -0.25, -0.25], [0, 0.05, -0.5], [0, 0.35, -0.62]], 0.09, 0.01));
    } });
    part({ id: 'A6', runner: 'A', name: 'Antebrazo der.', joint: 'elR', req: 'B5', gates: 2, build(a) {
      a(lathe([[0, -1.76], [0.34, -1.68], [0.37, -1.3], [0.3, -0.45], [0.27, -0.15], [0, -0.1]], { sz: 0.85 }));
      a(ring(0.36, 0.05), [0, -1.5, 0], [PI / 2, 0, 0]);
    } });
    pair(['A7', 'A8'], { runner: 'A', name: 'Bota', joint: 'kn', req: ['B6', 'B7'], gates: 3, build(a) {
      a(lathe([[0, -2.82], [0.37, -2.75], [0.34, -2.2], [0.42, -1.2], [0.5, -0.3], [0.56, 0.15], [0.46, 0.36], [0, 0.4]], { sz: 0.95 }));
      a(soft([[0, 0.5], [0.3, 0.3], [0.32, -0.2], [0, -0.62], [-0.32, -0.2], [-0.3, 0.3]], 0.14, { bevel: 0.06 }), [0, 0, 0.52], [-0.15, 0, 0]);
    } });
    pair(['A9', 'A10'], { runner: 'A', name: 'Pie', joint: 'an', req: ['A7', 'A8'], gates: 2, build(a) {
      const g = soft([[-0.35, 0.08], [0.15, 0.06], [0.6, -0.3], [0.72, -0.5], [-0.28, -0.52], [-0.42, -0.3]], 0.4, { bevel: 0.06 });
      g.rotateY(-PI / 2);
      a(g);
      a(horn([[0, -0.3, -0.32], [0, -0.48, -0.36], [0, -0.64, -0.38]], 0.07, 0.01));
    } });
    pair(['A12', 'A13'], { runner: 'A', name: 'Tapado frontal', joint: 'pelvis', req: ['B2', 'B2'], gates: 2, build(a, s) {
      a(soft(mir(COAT_F, s), 0.08, { bevel: 0.035, segs: 3 }), [0.08 * s, -0.2, 0.56], [-0.14, 0.18 * s, 0]);
    } });
    part({ id: 'A14', runner: 'A', name: 'Tapado trasero', joint: 'pelvis', req: 'B2', gates: 3, build(a) {
      a(soft(COAT_B, 0.09, { bevel: 0.03, segs: 3 }), [0, -0.15, -0.6], [0.25, 0, 0]);
    } });

    // ===== Runner C: plata =====
    part({ id: 'C3', runner: 'C', name: 'Abdomen', joint: 'waist', req: 'B3', gates: 2, build(a) {
      [[0.12, 1], [0.4, 0.95], [0.68, 0.9]].forEach(([y, k]) => a(lathe([[0.36, 0], [0.44, 0.07], [0.44, 0.15], [0.36, 0.22]], { sx: k, sz: 0.78 * k, n: 12 }), [0, y, 0]));
    } });
    pair(['C1', 'C2'], { runner: 'C', name: 'Armadura de muslo', joint: 'hip', req: ['B6', 'B7'], gates: 2, build(a) {
      a(lathe([[0, -2.32], [0.38, -2.25], [0.46, -1.4], [0.53, -0.6], [0.46, -0.16], [0, -0.1]], { sz: 0.95 }), [0, 0, 0.03]);
    } });
    pair(['C4', 'C5'], { runner: 'C', name: 'Melena', joint: 'head', req: ['A11', 'A11'], gates: 2, build(a, s) {
      for (let i = 0; i < 3; i++) a(soft(LEAF, 0.05, { bevel: 0.025, segs: 2 }), [s * (0.1 + 0.13 * i), 0.8, -0.38], [0.55 + 0.08 * i, 0, s * (0.06 + 0.1 * i)]);
    } });
    pair(['C6', 'C7'], { runner: 'C', name: 'Faldón lateral', joint: 'pelvis', req: ['B2', 'B2'], gates: 2, build(a, s) {
      const g = soft([[-0.45, 0.1], [0.45, 0.1], [0.6, -1.15], [0.1, -1.45], [-0.5, -1.15]], 0.08, { bevel: 0.03, segs: 3 });
      g.rotateY(PI / 2);
      a(g, [0.82 * s, -0.15, 0], [0, 0, 0.34 * s]);
    } });
    part({ id: 'C8', runner: 'C', name: 'Guadaña lunar', joint: 'wrR', req: 'B9', gates: 3, build(a) {
      a(lathe([[0, -1.9], [0.055, -1.88], [0.055, 2.2], [0, 2.25]], { seg: 14, n: 8 }), [0, 0, 0]);
      const b = soft(SCYTHE, 0.05, { bevel: 0.03, segs: 2 });
      b.rotateY(-PI / 2);
      a(b, [0, 2.2, 0]);
      a(ring(0.1, 0.03), [0, 2.12, 0], [PI / 2, 0, 0]);
      a(horn([[0, -1.88, 0], [0, -2.1, 0.02], [0, -2.3, 0.05]], 0.06, 0.005));
    } });

    // ===== Runner D: fuego =====
    pair(['D1', 'D2'], { runner: 'D', name: 'Cuerno', joint: 'head', req: ['A11', 'A11'], gates: 1, build(a, s) {
      a(horn([[0.3 * s, 0.82, 0.12], [0.6 * s, 1.15, -0.1], [0.72 * s, 1.35, -0.55], [0.6 * s, 1.35, -1.0], [0.42 * s, 1.2, -1.25]], 0.1, 0.012));
      a(egg(0.11), [0.3 * s, 0.82, 0.12]);
    } });
    pair(['D3', 'D4'], { runner: 'D', name: 'Espuela', joint: 'an', req: ['A9', 'A10'], gates: 1, build(a) {
      a(horn([[0, -0.15, -0.38], [0, -0.12, -0.62], [0, -0.02, -0.8]], 0.045, 0.006));
      a(sph(0.07, 12), [0, -0.15, -0.4]);
    } });
    part({ id: 'D5', runner: 'D', name: 'Cadena con hoja', joint: 'pelvis', req: 'B2', gates: 2, build(a) {
      const p0 = [0.78, -0.25, 0.28], p1 = [0.62, -1.15, 0.42];
      for (let i = 0; i < 7; i++) {
        const t = i / 6;
        a(ring(0.075, 0.022, PI * 2, 16), [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t], [0, i % 2 ? PI / 2 : 0, 0]);
      }
      a(soft([[0, 0], [0.12, -0.2], [0.08, -0.72], [0, -0.95], [-0.06, -0.58], [-0.1, -0.15]], 0.04, { bevel: 0.02, segs: 2 }), [0.6, -1.25, 0.43]);
    } });

    // ===== Runner E: transparente =====
    part({ id: 'E1', runner: 'E', name: 'Visor', joint: 'head', req: 'A11', gates: 1, build(a) {
      const pts = [];
      for (let i = 0; i <= 8; i++) { const t = -1.1 + 2.2 * i / 8; pts.push([Math.sin(t) * 0.45, 0.58, Math.cos(t) * 0.52]); }
      const g = horn(pts, 0.045, 0.045);
      g.translate(0, -0.58, 0); g.scale(1, 1.7, 1); g.translate(0, 0.58, 0);
      a(g);
    } });
    part({ id: 'E2', runner: 'E', name: 'Gema', joint: 'chest', req: 'A1', gates: 1, build(a) {
      a(egg(0.13, 1, 1.3, 0.7), [0, 0.95, 0.8]);
    } });

    // ===== Runner F: alas =====
    pair(['F1', 'F2'], { runner: 'F', name: 'Ala de membrana', joint: 'wing', req: ['A2', 'A2'], gates: 3, build(a, s) {
      a(egg(0.2));
      a(soft(mir(WING, s), 0.05, { bevel: 0.025, segs: 2 }));
      const B = (pts, r0, r1) => a(horn(pts.map(([x, y, z]) => [x * s, y, z]), r0, r1));
      B([[0, 0, 0.04], [1.0, 0.85, 0.06], [2.0, 1.6, 0.06], [2.95, 1.95, 0.05], [3.35, 1.5, 0.03]], 0.1, 0.02);
      B([[0.5, 0.35, 0.05], [1.8, 0.6, 0.06], [2.75, 0.75, 0.05], [2.95, -0.1, 0.04]], 0.07, 0.015);
      B([[0.4, 0.2, 0.05], [1.4, -0.3, 0.06], [2.3, -1.0, 0.04]], 0.06, 0.015);
      B([[0.3, 0.05, 0.05], [0.8, -0.6, 0.05], [1.25, -1.45, 0.04]], 0.05, 0.012);
    } });
  },
});
