// Kit original "VX-09 Véspera": silueta esbelta (cintura angosta, faldones
// amplios, piernas largas con tacón, crestas tipo cabello) y detalles
// agresivos (cuerno, hombreras con púas, cuchillas en antebrazos, garras,
// alas de cuchillas). Diseño propio: no copia ningún robot existente.
import { PI, box, cyl, sph, cone, shp, mir, defineKit } from './geo.js';

const CHEST = [[-1.05, 1.45], [1.05, 1.45], [0.95, 0.55], [0.55, 0.05], [0, -0.05], [-0.55, 0.05], [-0.95, 0.55]];
const BUST = [[0.05, 1.3], [1.0, 1.3], [0.85, 0.7], [0.4, 0.45], [0.05, 0.6]];
const HEAD = [[-0.42, 0.95], [0.42, 0.95], [0.46, 0.5], [0.28, 0.05], [0, -0.12], [-0.28, 0.05], [-0.46, 0.5]];
const SPIKES = [[-0.6, -0.5], [0.6, -0.5], [0.7, 0.1], [0.45, 0.35], [0.55, 0.95], [0.2, 0.45], [0, 1.15], [-0.2, 0.45], [-0.55, 0.95], [-0.45, 0.35], [-0.7, 0.1]];
const BLADE = [[0, 0.12], [2.6, 0.95], [2.75, 0.8], [0.05, -0.12]];

export const VESPERA = defineKit({
  id: 'vespera',
  code: 'VX-09',
  name: 'Véspera',
  tagline: 'Unidad de asalto',
  variants: {
    carmesi:   { name: 'Carmesí',   A: 0xb3142f, B: 0x24262e, C: 0xe8e1d4, D: 0xd4a13a, E: 0xff3d7f },
    obsidiana: { name: 'Obsidiana', A: 0x2b2533, B: 0x141519, C: 0x8a8e98, D: 0xc4362e, E: 0x3df0ff },
    marfil:    { name: 'Marfil',    A: 0xebe4d8, B: 0x3a3d47, C: 0x9a1b2c, D: 0xc9a24a, E: 0xffae3d },
  },
  runners: { A: 'Armadura', B: 'Esqueleto', C: 'Armadura clara', D: 'Detalles', E: 'Transparente' },
  steps: [
  { title: 'Torso', parts: ['B1', 'B3', 'A1', 'C5', 'E2', 'A2'], text: 'Arma el esqueleto del torso y la cintura. Cúbrelos con el peto y el abdomen; el núcleo transparente va al centro del pecho y la mochila atrás.' },
  { title: 'Cabeza', parts: ['B10', 'A11', 'E1', 'D1'], text: 'Encaja el cuello, el casco, los ojos transparentes y el cuerno dorado.' },
  { title: 'Brazos', parts: ['B4', 'B5', 'A3', 'A4', 'A5', 'A6', 'B8', 'B9'], text: 'Primero el esqueleto de cada brazo; después la hombrera con púas, el antebrazo con cuchilla y la garra.' },
  { title: 'Cadera y piernas', parts: ['B2', 'B6', 'B7', 'C1', 'C2', 'A7', 'A8', 'C3', 'C4', 'A9', 'A10', 'C6', 'C7'], text: 'Arma la cadera y los muslos, cúbrelos, pon las espinilleras y los pies con tacón. Termina con los cuatro faldones.' },
  { title: 'Alas', parts: ['D2', 'D3'], text: 'Las alas de cuchillas se encajan en la mochila.' },
],
  decals: [
  { id: 'd1', name: 'Código VX-09', part: 'A3', pos: [0.299, 0.059, 0.492], rot: [0, 0, -0.35], size: [0.7, 0.32], kind: 'code' },
  { id: 'd2', name: 'Franjas', part: 'A4', pos: [-0.299, 0.059, 0.492], rot: [0, 0, 0.35], size: [0.62, 0.34], kind: 'stripes' },
  { id: 'd3', name: 'Emblema espina', part: 'A1', pos: [0, 0.25, 0.645], rot: [0, 0, 0], size: [0.42, 0.42], kind: 'emblem' },
  { id: 'd4', name: 'Número 09', part: 'C1', pos: [0, -1.0, 0.475], rot: [0, 0, 0], size: [0.36, 0.3], kind: 'num' },
],
  parts(part, pair) {
    // ===== Runner B: esqueleto =====
    part({ id: 'B1', runner: 'B', name: 'Esqueleto del torso', joint: 'chest', gates: 3, build(a) {
      a(box(1.5, 1.3, 0.95), [0, 0.65, 0]);
      a(cyl(0.18, 0.18, 2.5, 8), [0, 1.05, 0], [0, 0, PI / 2]);
      a(box(0.9, 0.5, 0.4), [0, 1.25, -0.45]);
    } });
    part({ id: 'B3', runner: 'B', name: 'Cintura', joint: 'waist', gates: 2, build(a) {
      a(cyl(0.34, 0.42, 1.0, 10), [0, 0.5, 0]);
    } });
    part({ id: 'B10', runner: 'B', name: 'Cuello', joint: 'neck', req: 'B1', gates: 1, build(a) {
      a(cyl(0.2, 0.26, 0.55, 8), [0, 0.2, 0]);
    } });
    part({ id: 'B2', runner: 'B', name: 'Cadera', joint: 'pelvis', req: 'B3', gates: 3, build(a) {
      a(box(1.5, 0.65, 0.95), [0, -0.05, 0]);
      a(sph(0.27), [0.55, -0.35, 0]);
      a(sph(0.27), [-0.55, -0.35, 0]);
    } });
    pair(['B4', 'B5'], { runner: 'B', name: 'Brazo', joint: 'sh', req: ['B1', 'B1'], gates: 2, build(a) {
      a(sph(0.32), [0, 0, 0]);
      a(cyl(0.24, 0.26, 1.5, 8), [0, -0.85, 0]);
      a(sph(0.24), [0, -1.75, 0]);
    } });
    pair(['B6', 'B7'], { runner: 'B', name: 'Muslo interno', joint: 'hip', req: ['B2', 'B2'], gates: 2, build(a) {
      a(sph(0.3), [0, 0, 0]);
      a(cyl(0.27, 0.25, 2.2, 8), [0, -1.3, 0]);
      a(sph(0.27), [0, -2.6, 0]);
    } });
    pair(['B8', 'B9'], { runner: 'B', name: 'Garra', joint: 'wr', req: ['A5', 'A6'], gates: 2, build(a, s) {
      a(box(0.42, 0.42, 0.32), [0, -0.25, 0]);
      [-0.15, -0.05, 0.05, 0.15].forEach(x => a(cone(0.06, 0.78, 4), [x, -0.82, 0.04], [PI, 0, 0]));
      a(cone(0.07, 0.5, 4), [-0.2 * s, -0.4, 0.16], [PI * 0.8, 0, 0]);
    } });

    // ===== Runner A: armadura =====
    part({ id: 'A1', runner: 'A', name: 'Peto pectoral', joint: 'chest', req: 'B1', gates: 3, build(a) {
      a(shp(CHEST, 0.5), [0, 0, 0.35]);
      for (const s of [1, -1]) a(shp(mir(BUST, s), 0.18), [0, 0, 0.68], [0, 0.2 * s, 0]);
    } });
    part({ id: 'A2', runner: 'A', name: 'Mochila', joint: 'back', req: 'B1', gates: 3, build(a) {
      a(box(1.3, 1.2, 0.55), [0, 0, -0.1]);
      for (const s of [1, -1]) {
        a(cyl(0.16, 0.24, 0.5, 8), [0.35 * s, -0.8, -0.15]);
        a(cone(0.1, 0.65, 5), [0.45 * s, 0.8, -0.2], [-0.5, 0, -0.3 * s]);
      }
    } });
    part({ id: 'A11', runner: 'A', name: 'Casco', joint: 'head', req: 'B10', gates: 2, build(a) {
      a(shp(HEAD, 0.9), [0, 0, 0]);
      a(box(0.9, 0.12, 0.2), [0, 0.72, 0.42]);
      for (const s of [1, -1]) a(shp(mir([[0, 0], [0.16, 0.02], [0.06, -1.5], [0, -1.45]], s), 0.07), [0.22 * s, 0.8, -0.42], [0.6, 0, 0]);
    } });
    pair(['A3', 'A4'], { runner: 'A', name: 'Hombrera', joint: 'sh', req: ['B4', 'B5'], gates: 2, build(a, s) {
      const g = shp(SPIKES.map(([x, y]) => [x * 0.85, y * 0.95]), 0.9);
      a(g, [0.35 * s, 0.2, 0], [0, 0, -0.35 * s]);
      const cap = sph(0.45, 10); cap.scale(1, 0.9, 1.1);
      a(cap, [0.12 * s, 0, 0]);
    } });
    pair(['A5', 'A6'], { runner: 'A', name: 'Antebrazo con cuchilla', joint: 'el', req: ['B4', 'B5'], gates: 2, build(a, s) {
      a(cyl(0.34, 0.29, 1.6, 6), [0, -0.85, 0]);
      a(cyl(0.38, 0.38, 0.2, 6), [0, -1.55, 0]);
      a(shp(mir([[0, 0.05], [0.28, -0.05], [0.34, -2.0], [0.06, -1.45]], s), 0.06), [0.3 * s, -0.1, 0]);
    } });
    pair(['A7', 'A8'], { runner: 'A', name: 'Espinillera', joint: 'kn', req: ['B6', 'B7'], gates: 3, build(a) {
      a(cyl(0.46, 0.3, 2.6, 6), [0, -1.4, 0], [0, PI / 6, 0]);
      a(cone(0.2, 0.8, 5), [0, 0.05, 0.45], [1.25, 0, 0]);
      const fin = shp([[0, 0], [0.5, -0.2], [0, -1.4]], 0.08); fin.rotateY(PI / 2);
      a(fin, [0, -0.7, -0.33]);
    } });
    part({ id: 'A9', runner: 'A', name: 'Faldón frontal', joint: 'pelvis', req: 'B2', gates: 2, build(a) {
      a(shp([[-0.62, 0.1], [0.62, 0.1], [0.45, -0.7], [0, -0.95], [-0.45, -0.7]], 0.12), [0, -0.25, 0.56], [-0.18, 0, 0]);
    } });
    part({ id: 'A10', runner: 'A', name: 'Faldón trasero', joint: 'pelvis', req: 'B2', gates: 2, build(a) {
      a(shp([[-0.7, 0.1], [0.7, 0.1], [0.55, -0.8], [-0.55, -0.8]], 0.12), [0, -0.2, -0.56], [0.22, 0, 0]);
    } });

    // ===== Runner C: armadura clara =====
    part({ id: 'C5', runner: 'C', name: 'Abdomen', joint: 'waist', req: 'B3', gates: 2, build(a) {
      [[0.95, 0.25], [0.85, 0.55], [0.75, 0.85]].forEach(([w, y]) => a(box(w, 0.24, 0.22), [0, y, 0.33]));
    } });
    pair(['C1', 'C2'], { runner: 'C', name: 'Armadura de muslo', joint: 'hip', req: ['B6', 'B7'], gates: 2, build(a) {
      a(cyl(0.5, 0.38, 2.0, 8), [0, -1.15, 0.04], [0, PI / 8, 0]);
    } });
    pair(['C3', 'C4'], { runner: 'C', name: 'Pie con tacón', joint: 'an', req: ['A7', 'A8'], gates: 2, build(a) {
      a(box(0.5, 0.4, 0.55), [0, -0.15, 0]);
      const toe = cone(0.3, 1.15, 4); toe.rotateY(PI / 4); toe.rotateX(PI / 2); toe.scale(1, 0.5, 1);
      a(toe, [0, -0.42, 0.55], [0.15, 0, 0]);
      a(cone(0.08, 0.6, 6), [0, -0.33, -0.22], [PI, 0, 0]);
    } });
    pair(['C6', 'C7'], { runner: 'C', name: 'Faldón lateral', joint: 'pelvis', req: ['B2', 'B2'], gates: 2, build(a, s) {
      const g = shp([[-0.6, 0.1], [0.5, 0.1], [0.72, -1.15], [-0.55, -1.25]], 0.1); g.rotateY(PI / 2);
      a(g, [0.86 * s, -0.12, 0], [0, 0, 0.42 * s]);
    } });

    // ===== Runner D: detalles =====
    part({ id: 'D1', runner: 'D', name: 'Cuerno', joint: 'head', req: 'A11', gates: 1, build(a) {
      a(cone(0.08, 1.2, 6), [0, 1.5, 0.35], [0.35, 0, 0]);
      for (const s of [1, -1]) a(shp(mir([[0, 0], [0.5, 0.15], [0.1, -0.1]], s), 0.05), [0.4 * s, 0.75, 0.1], [0, 0.6 * s, 0]);
    } });
    pair(['D2', 'D3'], { runner: 'D', name: 'Ala de cuchillas', joint: 'wing', req: ['A2', 'A2'], gates: 3, build(a, s) {
      a(sph(0.2), [0, 0, 0]);
      [0.45, 0.05, -0.35].forEach(r => a(shp(mir(BLADE, s), 0.07), [0, 0, 0], [0, 0, r * s]));
    } });

    // ===== Runner E: transparente =====
    part({ id: 'E1', runner: 'E', name: 'Ojos', joint: 'head', req: 'A11', gates: 1, build(a) {
      for (const s of [1, -1]) a(shp(mir([[0.05, 0], [0.36, 0.1], [0.34, -0.03], [0.07, -0.07]], s), 0.06, 0.01), [0, 0.52, 0.5]);
    } });
    part({ id: 'E2', runner: 'E', name: 'Núcleo', joint: 'chest', req: 'A1', gates: 1, build(a) {
      a(sph(0.2, 12), [0, 0.8, 0.72]);
    } });
  },
});
