// A visible fire is a place to stand beside, not in. Use the same open-ground
// and routed walking geometry as the island, for both thinking and walking.
import * as life from '../../docs/life.js';
import { alight } from './fire.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function walkingSeconds(sim, from, to) {
  if (!life.sameSide(from, to)) return Infinity;
  life.setWalls(sim.walls);
  const slow = Math.min(1, Math.max(0.3, Number(sim.slow) || 1));
  let at = from, seconds = 0;
  for (const next of life.route(from, to)) {
    const d = near(at, next);
    // Allow for the slower walking on the rougher ground and slopes.
    const rough = Math.hypot(at.x, at.z) > 15 || Math.hypot(next.x, next.z) > 15;
    const steep = life.upPeak(at) > 0 || life.upPeak(next) > 0;
    if (d > 0.3) seconds += Math.max(1, d / (life.SPEED * slow)) * (steep ? 5 : rough ? 2.6 : 1.5);
    at = next;
  }
  return Math.ceil(seconds);
}
export function fireApproaches(sim, m, now) {
  const p = life.pose(sim, now);
  if (p.sleeping || life.atSail(sim)) return [];
  life.setWalls(sim.walls);
  const live = (m.fires || []).filter(alight), options = [];
  for (const fire of live) {
    if (!life.sameSide(p, fire) || near(p, fire) >= (fire.state === 'flames' ? 16 : 5)) continue;
    const a = Math.atan2(p.z - fire.z, p.x - fire.x);
    // Prefer the side he is already on. Try other sides if that is a tree,
    // wall, water or some other obstruction; never stand within the fire.
    for (let k = 0; k < 8; k++) {
      const angle = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 4;
      const q = life.openSpot(life.clampIsland(life.onBank({ x: fire.x + Math.cos(angle) * 1.8, z: fire.z + Math.sin(angle) * 1.8 })));
      if (!life.sameSide(q, fire) || life.inHome(q) || near(q, fire) > 2.7 || live.some(f => near(q, f) < 1.4)) continue;
      options.push({ fire, spot: q, seconds: walkingSeconds(sim, p, q) });
      break;
    }
  }
  return options.filter(o => Number.isFinite(o.seconds)).sort((a, b) => a.seconds - b.seconds);
}
