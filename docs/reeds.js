// Where the reeds stand round the pond. The page draws these and the island counts them, so what is counted is what is there.
import { PLACES } from './life.js?v=20261221zzzzzzzzzzzzb';
import { POND, underBuilding } from './terrain.js?v=20261221zzzzzzzzzzzzb';
export const REEDS = Array.from({ length: 26 }, (_, i) => { const a = i * 0.62 + (i % 3) * 0.1, r = POND.r + 0.3 + (((i * 53) % 10) / 10) * 0.9; return { i, x: POND.x + Math.cos(a) * r, z: POND.z + Math.sin(a) * r }; })
  .filter(({ x, z }) => Math.hypot(x - PLACES.pond.x, z - PLACES.pond.z) >= 1.4 && !underBuilding(x, z, 0.35));
const GROW = 60 * 3600_000, HANDFUL = 3;
// each handful somebody picks is three fewer, until new ones have come up
export const cutsLeft = (cuts, now) => (cuts || []).filter((t) => now - t < GROW).slice(-6);
export const reedsUp = (cuts, now) => Math.max(4, REEDS.length - HANDFUL * cutsLeft(cuts, now).length);
// so few that only short new ones are left to see
export const fewReeds = (cuts, now) => reedsUp(cuts, now) <= 4;
