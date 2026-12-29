// What he has in his hands on the way to somewhere, so that it can be seen: he goes right up to the spot, and the thing goes from his hands to the ground, or back.
import * as life from '../../docs/life.js';
const r2 = (v) => Math.round(v * 100) / 100;
export const slim = (i) => ({ id: i.id, name: i.name, ...(i.model ? { model: i.model } : {}), ...(i.art ? { art: i.art } : {}), ...(i.kind ? { kind: i.kind } : {}) });
// where to stand for it: a step short of the spot, on the side he comes from; inside his home, from the middle of the room; at the shrine, before it
export function stand(spot, from) {
  if (spot.up && Math.hypot(spot.x - life.PLACES.shrine.x, spot.z - life.PLACES.shrine.z) < 3) return { x: life.PLACES.shrine.x, z: life.PLACES.shrine.z }; // up on it, and not on something else that is high (the bookcase, a roof)
  const a = life.inHome(spot) ? life.HOME : from, d = Math.hypot(a.x - spot.x, a.z - spot.z) || 1, k = Math.min(0.95, d); return { x: r2(spot.x + ((a.x - spot.x) / d) * k), z: r2(spot.z + ((a.z - spot.z) / d) * k) };
}
const SAY = { put: 'setting something down', plant: 'planting something', pick: 'picking something up', make: 'making something with his hands' };
// act: put, plant, pick or make. shows: the id under which it will be seen once it is there
export function handle(act, item, spot, from, now, shows = null) {
  const at = stand(spot, from), id = `h${now.toString(36)}`;
  return { hands: { id, act, at: now, x: spot.x, z: spot.z, ...(spot.y ? { y: spot.y } : {}), ...(spot.up ? { up: spot.up } : {}), item: slim(item), shows: shows || item.id }, step: { a: 'work', x: at.x, z: at.z, face: { x: spot.x, z: spot.z }, minutes: act === 'make' ? 0.6 : 0.4, hold: id, act, doing: SAY[act] } };
}
// once he has done it, his hands are empty. What he makes or plants begins when he gets there, not by a guess at how long the walk would be
export function handsStep(sim, m, now) {
  const h = m.hands; if (!h || h.trip) return m; // what he carries on a trip is seen to there (carryover.js)
  const seg = sim.act && (sim.act.segs || []).find((s) => (s.use === 'work' || h.act === 'turn') && s.hold === h.id), queued = (sim.queue || []).some((q) => q.hold === h.id);
  if (now - h.at > 30 * 60_000 || (!seg && !queued) || (seg && now >= seg.end)) return { ...m, hands: null };
  if (h.act !== 'make' && h.act !== 'plant') return m;
  const t = seg ? seg.start + (seg.end - seg.start) * (h.act === 'make' ? 0.85 : 0.66) : now + 100_000;
  return { ...m, creations: (m.creations || []).map((c) => (c.id === h.shows && Math.abs((c.at || 0) - t) > 4000 ? { ...c, at: Math.round(t), madeAt: Math.round(t - 60_000) } : c)) };
}
