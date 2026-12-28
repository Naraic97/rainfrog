// Where the tall toothed plants stand on the far side of the old log from his burrow, and the broad low leaves among them. The page draws these and the island counts them, so what is counted is what is there.
import { wide } from './widen.js?v=20261221zzzzzzzzzzzzq';
export const PATCH = { ...wide(13.7, -5.1), r: 0.7 };
const dot = (i, n, k = 1) => { const a = i * 2.4, r = PATCH.r * Math.sqrt((i + 0.5) / n) * k; return { x: PATCH.x + Math.cos(a) * r, z: PATCH.z + Math.sin(a) * r }; };
export const NETTLES = Array.from({ length: 14 }, (_, i) => ({ i, ...dot(i, 14) }));
export const DOCKS = Array.from({ length: 4 }, (_, i) => { const a = 0.5 + i * 1.571; return { i, x: PATCH.x + Math.cos(a) * (PATCH.r + 0.28), z: PATCH.z + Math.sin(a) * (PATCH.r + 0.28) }; });
const GROW = 60 * 3600_000, BUNCH = 3;
// each bunch somebody picks is three fewer, until new ones have come up
export const cutsLeft = (cuts, now) => (cuts || []).filter((t) => now - t < GROW).slice(-4);
export const nettlesUp = (cuts, now) => NETTLES.length - BUNCH * cutsLeft(cuts, now).length;
