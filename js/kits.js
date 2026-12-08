// Registro de kits: los originales de la app + los privados de mis-kits/ (no se suben).
import { VESPERA } from './kit.js';
import { NOCTARA } from './noctara.js';
import { CHISPIN } from './chispin.js';
import { FUNDRAK } from './fundrak.js';
import { REPTIFLAMA, LOBOESCARCHA } from './gotas.js';
import { REPTIFLAMA2, LOBOESCARCHA2 } from './bebe2.js';
import { GIRASOL } from './girasol.js';
import { AUTO } from './auto.js';
import { TULIPANES, RAMO, JARDINERA } from './flores.js';
import { BONSAI } from './arbol.js';
import { MANTA, TORTUGA } from './marinos.js';

export const KITS = [
  GIRASOL, TULIPANES, RAMO, JARDINERA, BONSAI, MANTA, TORTUGA, AUTO,
  REPTIFLAMA, LOBOESCARCHA, REPTIFLAMA2, LOBOESCARCHA2, CHISPIN, FUNDRAK, NOCTARA, VESPERA,
];
// Grupo del listado vertical para los kits que no lo declaran.
const GROUPS = { girasol: 'Flores', auto: 'Autos', reptiflama: 'Criaturas', loboescarcha: 'Criaturas', reptiflama2: 'Criaturas', loboescarcha2: 'Criaturas', chispin: 'Criaturas', fundrak: 'Criaturas', noctara: 'Robots', vespera: 'Robots' };
for (const k of KITS) if (GROUPS[k.id] && (!k.group || k.group === 'Otros')) k.group = GROUPS[k.id];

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
