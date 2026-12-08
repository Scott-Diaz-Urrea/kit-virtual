// Registro de kits: los originales de la app + los privados de mis-kits/ (no se suben).
import { VESPERA } from './kit.js';
import { NOCTARA } from './noctara.js';
import { CHISPIN } from './chispin.js';
import { FUNDRAK } from './fundrak.js';
import { REPTIFLAMA, LOBOESCARCHA } from './gotas.js';
import { REPTIFLAMA2, LOBOESCARCHA2 } from './bebe2.js';
import { GIRASOL } from './girasol.js';
import { AUTO } from './auto.js';

export const KITS = [GIRASOL, AUTO, REPTIFLAMA, LOBOESCARCHA, REPTIFLAMA2, LOBOESCARCHA2, CHISPIN, FUNDRAK, NOCTARA, VESPERA];

export async function loadPrivateKits() {
  try {
    const m = await import('../mis-kits/index.js');
    for (const k of m.default || []) if (k && k.id && !KITS.some(x => x.id === k.id)) KITS.push({ ...k, private: true });
  } catch { /* no hay kits privados en este equipo */ }
}
export const kitById = id => KITS.find(k => k.id === id) || null;

// Modelos .glb importados por el usuario (guardados en este navegador).
export async function loadImported() {
  try {
    const { loadImportedKits } = await import('./importer.js');
    for (const k of await loadImportedKits()) if (!KITS.some(x => x.id === k.id)) KITS.push(k);
  } catch { /* sin modelos importados */ }
}
export function addKit(k) { if (!KITS.some(x => x.id === k.id)) KITS.push(k); }
export function removeKit(id) { const i = KITS.findIndex(k => k.id === id); if (i >= 0) KITS.splice(i, 1); }
