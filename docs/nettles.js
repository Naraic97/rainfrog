// Where the tall toothed plants stand by the old log, and the broad low leaves among them. The page draws these and the island counts them, so what is counted is what is there.
export const PATCH = { x: 9.7, z: -2.2, r: 0.95 };
const dot = (i, n, k = 1) => { const a = i * 2.4, r = PATCH.r * Math.sqrt((i + 0.5) / n) * k; return { x: PATCH.x + Math.cos(a) * r, z: PATCH.z + Math.sin(a) * r }; };
export const NETTLES = Array.from({ length: 24 }, (_, i) => ({ i, ...dot(i, 24) }));
export const DOCKS = Array.from({ length: 5 }, (_, i) => { const a = 0.5 + i * 1.257; return { i, x: PATCH.x + Math.cos(a) * (PATCH.r + 0.28), z: PATCH.z + Math.sin(a) * (PATCH.r + 0.28) }; });
const GROW = 60 * 3600_000, BUNCH = 5;
// each bunch somebody picks is five fewer, until new ones have come up
export const cutsLeft = (cuts, now) => (cuts || []).filter((t) => now - t < GROW).slice(-4);
export const nettlesUp = (cuts, now) => NETTLES.length - BUNCH * cutsLeft(cuts, now).length;
