// Somebody he may run into, and may never see at all: a crab that walks up out of the sea by way of the stream, always by itself. It does not come to call. It can only be
// come across, while he is out at the water or fishing, and nearly every time there is nobody there. Nothing says that it exists until it is standing in front of him.
import { K } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
import { heightAt, streamAt, WATER_Y, SEA_Y, POND } from '../../docs/terrain.js';
import { waterAt } from './fish.js';
import { folkStep } from './folk.js';
const H = 3600_000, MIN = 60_000, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const CHANCE = { shore: 0.03, stream: 0.012, marsh: 0.02, pond: 0.006 }, GAP = 7 * 24 * H; // for each time he goes there, and never twice in a week
const FISHING = /\b(fish\w*|net|spear\w*|trap|hunting|chas\w*)\b/i;
// dry ground near him with nothing standing on it
export function besideHim(p, rnd = Math.random) {
  for (let i = 0; i < 60; i++) { const a = rnd() * 6.283, r = 1.9 + rnd() * (1.4 + i * 0.05), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, h = heightAt(x, z), c = life.clearSpot({ x, z }); if (Math.hypot(x, z) > 23 * K || h < SEA_Y + 0.08 || (Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.4 && h < WATER_Y + 0.05) || streamAt(x, z).d < 0.9 || d2(c, { x, z }) > 0.05) continue; return { x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 }; }
  return null;
}
export function strayStep(sim, m, now, rnd = Math.random) {
  if (sim.stray) { if (now >= sim.stray.end) return { sim: { ...sim, stray: null }, m }; return { sim, m: folkStep(sim, m, now, sim.stray.odd ? () => rnd() * 0.3 : rnd, 400, sim.stray) }; } // the crab is not there for long, so more goes on
  const p = life.pose(sim, now), S = m.strays || { last: 0, was: null }; if (p.sleeping || (p.mode === 'walk' && p.use !== 'forage') || life.inHome(p)) return { sim, m };
  let w = waterAt(p, m); if (w === 'pond' && p.use !== 'forage' && !FISHING.test(p.label || '')) w = null;
  if (!w) return S.was && now - S.was.at > 25 * MIN ? { sim, m: { ...m, strays: { ...S, was: null } } } : { sim, m };
  const same = S.was && S.was.w === w && now - S.was.at <= 25 * MIN, keep = { ...S, was: { w, at: now } }; if (same) return now - S.was.at < 4 * MIN ? { sim, m } : { sim, m: { ...m, strays: keep } };
  // once for each time that he goes there
  if (now - S.last < GAP || life.visitorAt(now, sim.seed || 1337) || rnd() >= CHANCE[w]) return { sim, m: { ...m, strays: keep } }; const at = besideHim(p, rnd); if (!at) return { sim, m: { ...m, strays: keep } };
  const stray = { id: `odd${Math.floor(now / MIN)}`, kind: 'crab', odd: true, ...at, start: now, end: now + (22 + rnd() * 10) * MIN }, met = ((m.folk || {}).crab || {}).visits > 0;
  return { sim: { ...sim, stray }, m: { ...m, strays: { ...keep, last: now }, nextThinkAt: Math.min(m.nextThinkAt || now, now + 60_000), events: [...(m.events || []), { t: now, kind: 'folk', label: met ? 'the crab with the furry claws came up out of the water, quite close to him' : 'something broad and many-legged came up out of the water sideways, quite close to him', text: null }].slice(-400) } };
}
