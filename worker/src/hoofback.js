// one time: his first fire took the hoof he was drilling in for firewood, because everything he had by him that burns was fed to the new flame. It never broke, and nobody put it in.
// He has it again as it was, with the notch he had worn in it
import { isHoof } from './felt.js';
import { roomOf } from './sewing.js';
const BURNT = 1798287151396;
export const HOOF = { name: 'a hard grey hoof off a dead tree', note: 'Shaped just like a hoof, banded grey, and as hard as wood outside. Where it broke away the inside is brown and soft as felt. Quill left it. There is a notch in the soft brown inside, scorched black from spinning a stick in it.', at: 1798141930044, uses: 0, wet: 13, src: { by: 'quill', at: 1798140849750 },
  model: { v: 1, parts: [['dome', [0.44, 0.3, 0.38], [0, 0.04, 0], '#8d8a84'], ['torus', [0.4, 0.12, 0.35], [0, 0.07, 0], '#6d675f', 1.571], ['torus', [0.31, 0.12, 0.27], [0, 0.18, 0], '#a7a29a', 1.571], ['cylinder', [0.38, 0.03, 0.32], [0, 0.02, 0], '#8a5d38']].map(([shape, size, pos, color, turn = 0]) => ({ shape, size, pos, rot: [turn, 0, 0], color, metal: 0, glow: false, seg: 10 })) } };
export function hoofBack(m) {
  if (m.hoofBack1) return m; const o = { ...m, hoofBack1: 1 }, W = m.workshop || {};
  // only the one who made that fire has lost one, and he may have found another since
  if (!(m.fireEver && m.fireEver <= BURNT + 5) || [...(m.pack || []), ...(m.out || []), ...(W.items || [])].some(isHoof)) return o;
  if ((m.pack || []).length < roomOf(m)) { const n = m.packNext || 1; return { ...o, packNext: n + 1, pack: [...(m.pack || []), { id: `p${n}`, ...HOOF }] }; }
  const n = W.nextId || 1; return { ...o, workshop: { ...W, nextId: n + 1, items: [...(W.items || []), { id: `o${n}`, ...HOOF, from: 'pack', where: 'shelf', looked: 0, ignored: 0 }] } };
}
