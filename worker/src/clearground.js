// What turns up by itself (a stone the rain has uncovered, a feather, what the owl leaves) lies on open ground, and never on or in something that is standing there already.
// Everything that puts something on the ground is put right here, so that no new kind of find has to think of it. He is told nothing: he was not there to see it.
import * as life from '../../docs/life.js';
import { STANDING } from '../../docs/standing.js';
import { heightAt, inWater, underBuilding } from '../../docs/terrain.js';
import { isLeft } from './leavings.js';
const H = 3600_000, far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100;
const WIDE = { own: 0.5, cairn: 0.55, plant: 0.35, chime: 0.35, bench: 0.9, build: 1.1, hut: 1.6, tower: 0.8 }, SMALL = 0.26, NEXT = 0.6; // how far each sort of made thing reaches, how big a find is, and how close two small things may lie
const down = (o) => Number.isFinite(o.x) && Number.isFinite(o.z) && !o.up && !(Number(o.y) > 0), grows = (o) => !!(o.fungus || o.magic);
const TIDE = ['shore', 'sands', 'blackshore'], KEPT = ['burrow', 'workshop', 'nook', 'cafe', 'mailbox', 'fire', 'puddle', 'pond', 'shallows', 'stream', 'lake'];
// the solid middle of a tree, a boulder or a bush: the list says how near his own wide middle can come
const inTrunk = (p) => STANDING.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r - 0.7);
function takenBy(p, m, it, made) {
  if (made.some((c) => far(c, p) < (WIDE[c.kind] ?? 0.5) + SMALL)) return true;
  if ((m.fires || []).some((f) => far(f, p) < 0.75)) return true;
  return [...(m.out || []), ...(m.lying || [])].some((o) => o !== it && down(o) && far(o, p) < NEXT);
}
const fits = (p, it) => life.inland(p.x, p.z) > 0.6 && !inTrunk(p) && !underBuilding(p.x, p.z, 0.2) && !life.inHome(p) && !life.inShed(p) && far(life.clearSpot(p), p) < 0.6 && inWater(p.x, p.z) === inWater(it.x, it.z) && Math.abs(heightAt(p.x, p.z) - heightAt(it.x, it.z)) < (TIDE.includes(it.place) ? 0.05 : 0.6);
// the nearest open ground to where it is, or null if there is none close by
export function openGround(it, m, made = (m.creations || []).filter(down)) {
  for (let r = 0.3; r <= 3; r += 0.15) for (let k = 0; k < 16; k++) { const a = k * 2.4, p = { x: r2(it.x + Math.cos(a) * r), z: r2(it.z + Math.sin(a) * r) }; if (fits(p, it) && !takenBy(p, m, it, made)) return p; }
  return null;
}
export function clearStep(sim, m, now) {
  if (!(m.lying || []).length && !(m.out || []).length) return m;
  const p = life.pose(sim, now), made = (m.creations || []).filter((c) => down(c) && (c.at || 0) <= now); let o = m;
  const put = (k, it) => { const q = openGround(it, o, made); if (q) o = { ...o, [k]: o[k].map((x) => (x === it ? { ...it, ...q } : x)) }; };
  // a thing with roots stays where it came up, unless it has only just done so. And nothing moves while he is looking at it
  // What a fire left belongs on that fire, close as it lies there
  const onFire = (it) => isLeft(it) && (m.fires || []).some((f) => far(f, it) < 0.6), loose = (it) => down(it) && !onFire(it) && !life.ashore(it) && !(grows(it) && now - (it.at || 0) > H) && (p.sleeping || far(it, p) > 3.5);
  for (const it of m.lying || []) if (loose(it) && (takenBy(it, o, it, made) || inTrunk(it))) put('lying', it);
  for (const it of m.out || []) if (it.wild && !it.gone && loose(it) && (takenBy(it, o, it, made) || inTrunk(it))) put('out', it);
  // his own things lie where he put them, but two of them do not lie inside each other
  const seen = []; for (const it of m.out || []) { if (it.wild || it.gone || !down(it) || KEPT.includes(it.place)) continue; if (loose(it) && seen.some((s) => far(s, it) < 0.2)) put('out', it); seen.push(it); }
  return o;
}
