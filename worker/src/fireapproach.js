// A visible fire is a place to stand beside, not in. Use the same open-ground
// and routed walking geometry as the island, for both thinking and walking.
import * as life from '../../docs/life.js';
import { alight } from './fire.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function fireDistance(f, now) {
  if (f.state !== 'flames') return 1.4;
  if (f.flare > now) return 3.5;
  return f.fuel > 4 ? 3 : f.fuel > 1 ? 2.3 : 1.8;
}

// Keep active tasks and their timers intact when the fire changes size.
export function fireReflex(sim, m, now) {
  const live = (m.fires || []).filter(alight);
  const heatZones = live.map(f => ({ x: f.x, z: f.z, r: fireDistance(f, now) * 0.72 }));
  if (!live.length && !sim.heatZones) return sim;
  sim = { ...sim, heatZones: live.length ? heatZones : undefined };
  const p = life.pose(sim, now);
  if (p.sleeping || life.ashore(p) || life.inHome(p) || life.atSail(sim) || ['walk','swim','soak','bench'].includes(p.mode)) return sim;
  const warming = sim.act?.intent?.why === 'cold' || p.label === 'sitting close to the fire';
  if (!live.some(f => near(p,f) < fireDistance(f,now) - 0.08 || (warming && near(p,f) < 3.7 && near(p,f) > fireDistance(f,now) + 0.3))) return sim;
  const choice = fireApproaches(sim,m,now).find(o => near(p,o.spot) <= 3.6 && o.seconds <= 10 && life.route(p, o.spot).length === 1 &&
    (near(p,o.fire) < fireDistance(o.fire,now) || warming));
  if (!choice) return sim;
  const { spot, fire } = choice;
  const yaw = Math.atan2(fire.x-spot.x,fire.z-spot.z);
  if (!sim.act) return { ...sim, pos: spot, yaw };
  const seg = sim.act.segs.at(-1);
  if (!seg?.at || seg.start > now || seg.k === 'walk') return sim;
  const step = { k:'walk', from:{x:p.x,z:p.z}, to:spot, start:now, end:now+1200 };
  if (seg.end <= step.end) return sim;
  const segs = [...sim.act.segs.slice(0,-1), step, { ...seg, start:step.end, at:spot, face:{x:fire.x,z:fire.z} }];
  return { ...sim, pos:spot, yaw, act:{ ...sim.act, segs } };
}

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
    const radius = fireDistance(fire, now);
    const a = Math.atan2(p.z - fire.z, p.x - fire.x);
    // Prefer the side he is already on. Try other sides if that is a tree,
    // wall, water or some other obstruction; never stand within the fire.
    for (let k = 0; k < 8; k++) {
      const angle = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 4;
      const q = life.openSpot(life.clampIsland(life.onBank({ x: fire.x + Math.cos(angle) * radius, z: fire.z + Math.sin(angle) * radius })));
      if (!life.sameSide(q, fire) || life.inHome(q) || near(q, fire) > Math.min(3.55, radius + 0.5) || live.some(f => near(q, f) < fireDistance(f, now) - 0.01)) continue;
      options.push({ fire, spot: q, seconds: walkingSeconds(sim, p, q) });
      break;
    }
  }
  return options.filter(o => Number.isFinite(o.seconds)).sort((a, b) => a.seconds - b.seconds);
}
