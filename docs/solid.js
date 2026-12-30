// Solid things on the island: bodies slide round them instead of walking through. Buildings and the radio are boxes, trees, boulders and posts are circles.
import { PLACES, CAFE, SHED, inCafe, inShed, inBay, route, HOME } from './life.js?v=20261221zzzzzzzzzzzzt';
const out = (p, d) => { const r = Math.hypot(p.x, p.z) || 1; return { x: p.x + (p.x / r) * d, z: p.z + (p.z / r) * d, ox: p.x / r, oz: p.z / r }; };
const boxes = [], circles = [];
// a box that faces the middle of the island, like the buildings do
function addBox(place, d, w, depth) { const o = out(place, d); boxes.push({ x: o.x, z: o.z, hw: w / 2, hd: depth / 2, a: Math.atan2(-o.ox, -o.oz), roomy: place === PLACES.workshop }); }
// the internet cafe: four walls and a door gap in the front one, so he can walk in
{
  const T = 0.1, W = CAFE.hw, D = CAFE.hd, G = CAFE.door;
  const wall = (lx, lz, hw, hd) => { const p = CAFE.w(lx, lz); boxes.push({ x: p.x, z: p.z, hw, hd, a: CAFE.a }); };
  wall(0, -D, W, T); wall(-W, 0, T, D); wall(W, 0, T, D);
  wall(-(W + G) / 2, D, (W - G) / 2, T); wall((W + G) / 2, D, (W - G) / 2, T);
  const bk = CAFE.w(W - 0.25, CAFE.local(CAFE.nook).z); boxes.push({ x: bk.x, z: bk.z, hw: 0.17, hd: 1.3, a: CAFE.a }); // the bookcase
}
for (const s of [-1, 1]) { const t = CAFE.w(s * 2.6, CAFE.hd + 1.3); circles.push({ x: t.x, z: t.z, r: 0.62 }); } // the tables out the front
addBox(PLACES.workshop, 2.1, 2.8, 2.2);   // the workshop shed
// the two buildings as whole blocks, for what they hide from someone looking on
export const houses = [
  { x: CAFE.c.x, z: CAFE.c.z, a: CAFE.a, hw: CAFE.hw, hd: CAFE.hd, top: 1.9, within: (p) => inCafe(p, 0) },
  { x: SHED.x, z: SHED.z, a: Math.atan2(-SHED.ox, -SHED.oz), hw: 1.4, hd: 1.1, top: 1.9, within: (p) => inShed(p) },
];
addBox(PLACES.radio, 0.9, 0.9, 0.7);      // the radio on its crate
{ const s = out(PLACES.shrine, 0.9); circles.push({ x: s.x, z: s.z, r: 0.7 }); } // the offering shrine
{ const m = out(PLACES.mailbox, 0.9); circles.push({ x: m.x, z: m.z, r: 0.28 }); } // the mailbox post
// things that grow or lie there. His body is rounder than the space he needs to squeeze by a table, so he keeps his whole width clear of these
// (all but the bushes, which only have thin stems at the heart of them: he pushes past those with the leaves about him)
export const BODY = { wide: 0.92, slim: 0.6 }; // how far his middle keeps from each sort. The way he plans goes by these too (scripts/standing.mjs)
const growing = [];
export const addSolids = (list) => { for (const c of list || []) { c.wide = c.wide !== false; circles.push(c); growing.push(c); } };
export const grown = () => growing;
// the things he has made: replaced each time the list changes (so a thing that goes away stops being in the way)
let madeCircles = [];
export function setMadeSolids(list) { for (const c of madeCircles) { const i = circles.indexOf(c); if (i >= 0) circles.splice(i, 1); } madeCircles = (list || []).map((c) => ({ x: c.x, z: c.z, r: c.r })); circles.push(...madeCircles); }

// is there a wall between two spots? The cafe's, the shed's or the burrow's (but not its open mouth, nor the cafe's door)
export function walled(a, b) {
  for (const w of boxes) {
    const cs = Math.cos(w.a), sn = Math.sin(w.a), at = (p) => { const dx = p.x - w.x, dz = p.z - w.z; return [dx * cs - dz * sn, dx * sn + dz * cs]; }, A = at(a), B = at(b); let t0 = 0, t1 = 1;
    for (const [s, e, h] of [[A[0], B[0], w.hw], [A[1], B[1], w.hd]]) { const d = e - s; if (Math.abs(d) < 1e-9) { if (Math.abs(s) >= h) t1 = -1; continue; } const u = (-h - s) / d, v = (h - s) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    if (t1 > t0) return true;
  }
  const dx = b.x - a.x, dz = b.z - a.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1)); let was = null;
  for (let i = 0; i <= n; i++) { const x = a.x + dx * i / n - HOME.x, z = a.z + dz * i / n - HOME.z, r = Math.hypot(x, z), inside = r < HOME.r; if (was !== null && inside !== was && (x * -HOME.ox + z * -HOME.oz) / (r || 1) < 0.9) return true; was = inside; }
  return false;
}
// the way to step so as to go round somebody instead of into him. at, to and him are spots; side is which way round was begun, so that he does not dither
export function goRound(at, to, him, side = 0, room = 1.75) {
  const dx = to.x - at.x, dz = to.z - at.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, rx = him.x - at.x, rz = him.z - at.z, d = Math.hypot(rx, rz), along = rx * ux + rz * uz, off = rx * uz - rz * ux;
  if (d > room + 1.2 || along <= 0 || along > L + room || Math.abs(off) > room) return { x: ux, z: uz, side: 0 };
  const s = side || (off >= 0 ? -1 : 1), nx = rx / (d || 1), nz = rz / (d || 1), tx = s * nz, tz = -s * nx, k = Math.min(1, Math.max(0, (room + 1.2 - d) / 0.9)); // along the edge of the room he takes up
  const x = ux * (1 - k) + tx * k, z = uz * (1 - k) + tz * k, n = Math.hypot(x, z) || 1; return { x: x / n, z: z / n, side: s };
}
// room beside somebody: `gap` away from him, on the side of `want` if that is free, and otherwise the nearest side that nothing stands on
export function roomBy(him, want, gap = 1.8, r = 0.5) {
  const a0 = Math.atan2(want.z - him.z, want.x - him.x); let best = null;
  for (let k = 0; k <= 24; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.262, x = him.x + Math.cos(a) * gap, z = him.z + Math.sin(a) * gap, s = pushOut(x, z, r), off = Math.hypot(s.x - x, s.z - z); if (off < 0.06) return { x, z }; if (!best || off < best.off) best = { x: s.x, z: s.z, off }; }
  return { x: best.x, z: best.z };
}
// Two of them in the burrow. There is no going round anybody in there, so each makes way: the frog shifts back toward his bed as far as he must, and whoever is his guest steps to the side while he goes past
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), indoors = (p, more = 0) => near(p, HOME) < HOME.r + more, BED = { x: HOME.x + HOME.ox * 0.33, z: HOME.z + HOME.oz * 0.33 };
export const closeIn = (p, him) => indoors(p) || (indoors(p, 1.2) && !!him && indoors(him));
export function shiftBack(p, him, gap = 1.72) {
  if (!indoors(p, -0.3) || !indoors(him, 0.9) || near(p, him) >= gap) return { x: 0, z: 0 };
  for (let k = 0.1; k < 1; k += 0.1) { const at = { x: p.x + (BED.x - p.x) * k, z: p.z + (BED.z - p.z) * k }; if (near(at, him) >= gap) return { x: at.x - p.x, z: at.z - p.z }; } return { x: BED.x - p.x, z: BED.z - p.z };
}
// nobody stays in the thickness of the earth wall, however he got there: out of it on the side he is going to
export function offWall(p, to, r = 0.45) {
  const dx = p.x - HOME.x, dz = p.z - HOME.z, d = Math.hypot(dx, dz) || 1; if (d < HOME.r - r || d > HOME.r + 0.4 || (dx * -HOME.ox + dz * -HOME.oz) / d >= 0.9) return p;
  const k = (d < HOME.r || indoors(to) ? HOME.r - r : HOME.r + 0.41) / d; return { x: HOME.x + dx * k, z: HOME.z + dz * k };
}
export function stepAside(spot) { // against the wall, on the side where he sits
  const dx = spot.x - HOME.x, dz = spot.z - HOME.z, side = dx * -HOME.oz + dz * HOME.ox >= 0 ? 1 : -1; return { x: HOME.x - HOME.ox * 0.55 - HOME.oz * side * 1.45, z: HOME.z - HOME.oz * 0.55 + HOME.ox * side * 1.45 };
}
export function pushOut(x, z, r0 = 0.4) {
  let r = r0;
  for (let pass = 0; pass < 6; pass++) { // pushed off one thing he can land against another, so it is looked over until he stands clear
    r = r0; const x0 = x, z0 = z;
    for (const c of circles) {
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), min = c.r + (c.wide && r0 >= BODY.slim ? BODY.wide : r);
      if (d < min) { const k = d > 1e-4 ? min / d : 0; x = d > 1e-4 ? c.x + dx * k : c.x + min; z = d > 1e-4 ? c.z + dz * k : c.z; }
    }
    for (const b of boxes) {
      if (b.roomy && inBay({ x, z })) continue; // in at the open front of the shed
      r = b.roomy ? Math.max(r0, 0.93) : r0; // outside the shed there is space for his whole round body; the cafe has a narrow door
      const cs = Math.cos(b.a), sn = Math.sin(b.a), dx = x - b.x, dz = z - b.z;
      const lx = dx * cs - dz * sn, lz = dx * sn + dz * cs;
      const cx = Math.max(-b.hw, Math.min(b.hw, lx)), cz = Math.max(-b.hd, Math.min(b.hd, lz));
      let nx = lx - cx, nz = lz - cz, d = Math.hypot(nx, nz), px, pz;
      if (d >= r) continue;
      if (d > 1e-5) { px = cx + (nx / d) * r; pz = cz + (nz / d) * r; } else {
        // right inside: out through the nearest side
        const ex = b.hw - Math.abs(lx), ez = b.hd - Math.abs(lz);
        if (ex < ez) { px = Math.sign(lx || 1) * (b.hw + r); pz = lz; } else { px = lx; pz = Math.sign(lz || 1) * (b.hd + r); }
      }
      x = b.x + px * cs + pz * sn; z = b.z - px * sn + pz * cs;
    }
  }
  return { x, z };
}
// Where he is drawn when the island says he is somewhere else than he was a moment ago (a new plan has come in, or a tree has nudged him aside): he makes up the
// difference on foot, and round what is in between, by the door of the burrow and not through its wall. If that is further than `lost`, he is simply there
// how fast he goes to be where he should be, by how far off that is: a walk when it is near, a run when it is far
export const hurry = (off, speed = 0) => Math.max(2.4, (speed || 0) * 1.8, Math.min(6, off / 3));
export function makeFollow(lost = 5) {
  let way = [], goal = null;
  return (at, to, most) => {
    let left = Math.hypot(to.x - at.x, to.z - at.z); const far = goal ? Math.hypot(goal.x - to.x, goal.z - to.z) : left; // on the way round to a door he may be further off than when he set out
    if (left <= most || far >= lost) { way = []; goal = null; return { x: to.x, z: to.z, behind: 0 }; }
    if (left < 0.5 && !way.length) return { x: at.x + (to.x - at.x) / left * most, z: at.z + (to.z - at.z) / left * most, behind: 0 };
    if (!goal || Math.hypot(goal.x - to.x, goal.z - to.z) > 0.4) { goal = { x: to.x, z: to.z }; way = route(at, goal).slice(0, -1).map((p) => ({ x: p.x, z: p.z })); }
    let x = at.x, z = at.z;
    for (let go = most, n = 0; go > 1e-6 && n < 20; n++) { const p = way[0] || to, d = Math.hypot(p.x - x, p.z - z); if (d > go) { x += (p.x - x) / d * go; z += (p.z - z) / d * go; break; } x = p.x; z = p.z; go -= d; if (!way.length) break; way.shift(); }
    return { x, z, behind: left, yaw: Math.atan2(x - at.x, z - at.z) };
  };
}
// He goes the way he looks: whatever moves him, a plan that has changed or a tree he slips round, at more than a shuffle he turns to where he is going and steps. Not in water, nor after a fly
export function facing(was, p, dt) {
  const dx = p.x - was.x, dz = p.z - was.z, v = Math.hypot(dx, dz) / Math.max(dt, 1e-3); if (v < 0.5 || p.sleeping || p.sail || p.hunt || p.chase || ['swim', 'soak'].includes(p.mode)) return null;
  return { yaw: Math.atan2(dx, dz), ...(p.mode === 'walk' ? {} : { mode: 'walk', speed: Math.min(1.2, v), fidget: null }) };
}
// under the trees of the wood the view comes down below the branches and in close, by itself. Whoever takes hold of it there (held) has it to themselves: nothing is kept from them
export const underTrees = (dist, pitch, under, cap, held) => (held ? { dist, pitch } : { dist: dist + (Math.min(dist, cap) - dist) * under, pitch: pitch + (Math.min(pitch, 0.15) - pitch) * under });

// Room for all of him where he stops: before the shrine and the radio his round belly has to stay out of the stone and the crate. On the move he slips by closer
const FRONTS = [[PLACES.shrine, 0.75, 0.5], [PLACES.radio, 0.45, 0.35]].map(([p, hw, hd]) => { const o = out(p, 0.9); return { x: o.x, z: o.z, hw, hd, a: Math.atan2(-o.ox, -o.oz) }; });
export function roomToSit(x, z, r = 0.92) {
  for (const b of FRONTS) { const cs = Math.cos(b.a), sn = Math.sin(b.a), dx = x - b.x, dz = z - b.z, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs, cx = Math.max(-b.hw, Math.min(b.hw, lx)), cz = Math.max(-b.hd, Math.min(b.hd, lz)), nx = lx - cx, nz = lz - cz, d = Math.hypot(nx, nz); if (d >= r || d < 1e-5) continue; const k = (r - d) / d, px = nx * k, pz = nz * k; return { x: px * cs + pz * sn, z: -px * sn + pz * cs }; }
  return { x: 0, z: 0 };
}
