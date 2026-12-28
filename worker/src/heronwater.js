// What the heron does when it is only being a heron. It keeps to water it can stand in: the shallows of the pond, the stream when it runs, the pools in the marsh. It stands and looks, wades a little,
// strikes at what swims past and now and then has it, sorts its feathers, rests on one leg, and after a while flies over to the next water. It goes round everything that stands on the island and into nothing.
import { sealed } from './ice.js';
import { K } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
import { heronAt } from '../../docs/heron-move.js';
import { POND, WATER_Y, STREAM, MARSH_POOLS, heightAt } from '../../docs/terrain.js';
import { STANDING } from '../../docs/standing.js';

const MIN = 60_000, r2 = (v) => Math.round(v * 100) / 100, r3 = (p) => ({ x: r2(p.x), z: r2(p.z) }), d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), turn = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const AHEAD = 110_000; // how far ahead its plan is made: the page may be a minute and a half behind
// every spot it can fish from, water by water
const grid = (c, r, step, ok) => { const out = []; for (let x = -r; x <= r; x += step) for (let z = -r; z <= r; z += step) { const p = r3({ x: c.x + x, z: c.z + z }); if (Math.hypot(x, z) <= r && ok(p)) out.push(p); } return out; };
const wading = (p) => { const deep = WATER_Y - heightAt(p.x, p.z); return deep > 0.06 && deep < 0.38; };
const run = (a, b) => STREAM.slice(a, b).map(r3), runs = (m) => !!(m.stream && m.stream.on && m.stream.level > 0.12), unfrozen = (k) => (m) => !sealed(m, k); // it cannot fish through ice, and goes to water that runs
export const WATERS = [
  { id: 'pond', often: 5, food: ['fish'], on: unfrozen('pond'), spots: grid(POND, POND.r, 0.3, wading) },
  { id: 'stream', often: 4, food: ['shrimps', 'crayfish'], on: runs, spots: run(41, 80) }, // the open reach of it, down through the meadow to the marsh
  { id: 'bend', often: 1, food: ['shrimps'], on: runs, spots: run(25, 29) },
  ...MARSH_POOLS.filter((p) => p.r > 0.9 && Math.hypot(p.x, p.z) < 23 * K).map((p, i) => ({ id: `pool${i}`, often: 1, food: [], on: unfrozen('marsh'), spots: grid(p, p.r * 0.55, 0.25, () => true) })),
];
const grown = new Map(); // what grows never moves, so each spot is looked at once
const clearOfTrees = (p) => { const k = `${r2(p.x)},${r2(p.z)}`; if (!grown.has(k)) { if (grown.size > 4000) grown.clear(); grown.set(k, STANDING.every(([x, z, r]) => Math.hypot(x - p.x, z - p.z) >= r)); } return grown.get(k); };
const open = (p) => clearOfTrees(p) && life.openSpot(p) === p; // nothing that grows, was built or was made is in the way of a body there
// on the way somewhere it may brush closer: the way round a thing goes right along the edge of the room a body needs, and its legs are thin
export const passable = (p, slack = 0.15) => STANDING.every(([x, z, r]) => Math.hypot(x - p.x, z - p.z) >= r - slack) && d2(life.clearSpot(p), p) < slack && !life.inShed(p) && !life.inHome(p) && !life.inCafe(p, 0);
const near = (l, p) => l.reduce((b, s) => { const d = d2(s, p); return !b || d < b.d ? { s, d } : b; }, null);
export const waterOf = (p, m) => { let best = null; for (const w of WATERS) { if (!w.on(m)) continue; const n = near(w.spots, p); if (!best || n.d < best.d) best = { w, ...n }; } return best || { w: WATERS[0], ...near(WATERS[0].spots, p) }; };
export const gapTo = (p, m) => waterOf(p, m).d;
const samples = (a, b) => { const n = Math.max(1, Math.ceil(d2(a, b) / 0.2)); return Array.from({ length: n }, (_, i) => ({ x: a.x + ((b.x - a.x) * (i + 1)) / n, z: a.z + ((b.z - a.z) * (i + 1)) / n })); };
export const openBetween = (a, b) => samples(a, b).every((p) => !life.inShed(p) && !life.inHome(p) && !life.inCafe(p, 0));

// some of the way towards somebody: round what is in between and clear of everything. Nothing, if there is no such way
export function wayTo(at, to, most) {
  const full = life.route(at, to);
  for (const k of [1, 0.6, 0.3]) {
    let left = most * k, a = at, ok = true; const out = [];
    for (const p of full) { const d = d2(a, p); if (d < 0.01) continue; const u = Math.min(1, left / d), b = { x: a.x + (p.x - a.x) * u, z: a.z + (p.z - a.z) * u }; ok = ok && samples(a, b).every((q) => passable(q, 0.12)); out.push(b); left -= d; a = b; if (left <= 0.01 || !ok) break; }
    if (ok && out.length && d2(at, a) > 0.15) return out;
  }
  return null;
}
// ---- coming and going: over what is low, and not through the trees ----
const inTheWay = (p, a) => { let n = 0; for (let d = 0.5; d < 5; d += 0.5) { const q = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d }; if (STANDING.some(([x, z, r]) => Math.hypot(x - q.x, z - q.z) < r) || !openBetween(q, q)) n += 1 / d; } return n; };
export const awayFrom = (p) => { const out = Math.atan2(p.x, p.z); let best = null; for (const o of [0.3, -0.3, 0.7, -0.7, 1.1, -1.1, 1.5, -1.5, 2, -2]) { const n = inTheWay(p, out + o) + Math.abs(o) * 0.05; if (!best || n < best.n) best = { n, a: out + o }; } return r2(best.a); };
const pick = (l, rnd) => l[Math.min(l.length - 1, Math.floor(rnd() * l.length))];
function waterFor(m, rnd, not = null) { const l = WATERS.filter((w) => w.on(m) && w.id !== not).flatMap((x) => Array(x.often).fill(x)); for (let i = 0; i < 12; i++) { const w = pick(l, rnd), to = pick(w.spots, rnd); if (open(to)) return { w, to }; } return null; }
export function alight(m, rnd) { const c = waterFor(m, rnd); if (!c) return null; const a = awayFrom(c.to); return { water: c.w.id, to: c.to, from: r3({ x: c.to.x + Math.sin(a) * 24, z: c.to.z + Math.cos(a) * 24 }) }; }

// ---- its day ----
// carries its plan on until it reaches far enough ahead. Gives back the bird, what is left in the water when it takes something, and whether it has had something since it was last looked at
export function daily(h0, m, now, rnd) {
  let h = h0, pool = null; const got = (h.segs || []).some((s) => s.do === 'peck' && s.got && s.end <= now); const segs = (h.segs || []).filter((s) => (s.end > now - 5000 || s === h.segs.at(-1)) && s.do !== 'stalk'), last = segs.at(-1);
  let t = Math.max(now, last ? last.end : 0), at = last ? last.at || last.path.at(-1) : (() => { const p = heronAt(h, now) || h; return { x: r2(p.x), z: r2(p.z) }; })(), face = last && last.face !== undefined ? last.face : last && last.path ? r2(turn(last.path.at(-2), last.path.at(-1))) : heronAt(h, now)?.yaw ?? r2(rnd() * 6);
  const add = (doing, ms, more = {}) => { segs.push({ do: doing, start: t, end: t + Math.round(ms), ...(more.path ? {} : { at, face }), ...more }); t += Math.round(ms); };
  const walk = (doing, path, speed) => { const l = [at, ...path.map(r3)], len = l.reduce((n, p, i) => n + (i ? d2(l[i - 1], p) : 0), 0); if (len < 0.1) return; add(doing, (len / speed) * 1000, { path: l }); at = l.at(-1); face = r2(turn(l.at(-2), at)); };
  for (let n = 0; n < 12 && t < now + AHEAD; n++) {
    const here = waterOf(at, m);
    if (here.d > 0.5) { // it has been up on the bank, and goes back in
      const to = here.w.spots.slice().sort((a, b) => d2(a, at) - d2(b, at)).find(open) || here.s, way = life.route(at, to); if (d2(at, to) < 6 && way.every((p, i) => samples(i ? way[i - 1] : at, p).every((q) => passable(q, 0.12)))) { walk('back', way, 0.25); h = { ...h, water: here.w.id }; continue; }
      add('hop', 7000, { path: [at, r3(to)] }); at = r3(to); h = { ...h, water: here.w.id }; continue;
    }
    if (h.water !== here.w.id) h = { ...h, water: here.w.id, since: t };
    if (!h.since) h = { ...h, since: t };
    // enough of this water: over to another
    if (t - h.since > 8 * MIN && t < h.until - 6 * MIN && rnd() < 0.12) { const c = waterFor(m, rnd, here.w.id); if (c) { add('hop', 5000 + d2(at, c.to) * 450, { path: [at, c.to] }); at = c.to; h = { ...h, water: c.w.id, since: t }; continue; } }
    const k = rnd();
    if (k < 0.52) {
      face = r2(face + (rnd() - 0.5) * 1.4); add('watch', 16_000 + rnd() * 26_000);
      if (rnd() < 0.5) {
        const hit = rnd() < 0.4; add('peck', 1300, hit ? { got: 1 } : {}); if (!hit) { add('watch', 9000); continue; }
        add('swallow', 6000); const P = pool || m.pool, food = here.w.food.find((f) => P && P[f] >= 3); if (food && (h.ate || 0) < 2) { pool = { ...P, [food]: r2(P[food] - 1) }; h = { ...h, ate: (h.ate || 0) + 1 }; } // it leaves some, and most of what it gets is too small to count
      }
    } else if (k < 0.84) {
      const l = here.w.spots.filter((s) => { const d = d2(s, at); return d > 0.4 && d < 1.7 && samples(at, s).every((q) => near(here.w.spots, q).d < 0.32); }); let to = null; for (let i = 0; l.length && !to && i < 6; i++) { const s = pick(l, rnd); if (samples(at, s).every(open)) to = s; } if (to) walk('wade', [to], 0.085); else add('watch', 15_000);
    } else if (k < 0.93) add('rest', 25_000 + rnd() * 30_000); else add('preen', 12_000 + rnd() * 10_000);
  }
  const p = heronAt({ ...h, segs }, now); return { h: { ...h, segs, ...(p ? { x: r2(p.x), z: r2(p.z) } : {}) }, pool, got };
}
