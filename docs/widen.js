// The island was first drawn smaller than it is. This is how the old drawing lies on the land as it is now: everything is K times as far from the middle as it was, but a building,
// the pond, the log and the like, with what stands close round them, are moved whole and keep their size. The room goes in between.
// wide() takes a spot in the old drawing to where it is now, and narrow() takes it back. Whatever was placed by dice is still thrown in the old drawing and moved afterwards,
// so that every tree is still the same tree. Nothing here changes while the island is running. The frog cannot change this file.
export const K = 1.2;
// The land now reaches further out to the west, the north and the south, and is round about another middle: the east coast is where it always was. The old middle, (0, 0), is still the middle
// of the ground he knows, and what is measured from there still is. How far in from the sea a spot is comes from here.
export const LAND = { x: -9, z: -1, r: 38 };
// Later the wild west was given more room: the mountain, the lake and the heath each stand further out than they were first put. (The east coast is still where it was.)
export const FURTHER = { peak: { x: -4.5, z: -5.2 }, lake: { x: -4.6, z: 1.9 }, heath: { x: -3.6, z: 1.4 } };
// what was lying, or standing, round one of the places that moved goes with it, once
const OLD = [['peak', -20.9, -17, 11.5], ['lake', -28, 14, 7.5], ['heath', -32, -6, 7.6]], along = (x, z) => { for (const [k, cx, cz, r] of OLD) if (Math.hypot(x - cx, z - cz) < r) return FURTHER[k]; return null; };
function carried(o) {
  if (Array.isArray(o)) return o.map(carried);
  if (!o || typeof o !== 'object') return o;
  const out = {}; for (const k of Object.keys(o)) out[k] = INSIDE.includes(k) ? o[k] : carried(o[k]);
  if (Number.isFinite(o.x) && Number.isFinite(o.z)) { const d = along(o.x, o.z); if (d) { out.x = Math.round((o.x + d.x) * 1000) / 1000; out.z = Math.round((o.z + d.z) * 1000) / 1000; } }
  return out;
}
export const stretched = (o) => (!o || o.stretched ? o : { ...carried(o), stretched: 1 });
export const inland = (x, z) => LAND.r - Math.hypot(x - LAND.x, z - LAND.z);
// how far it is from the old middle to the sea along (dx, dz)
export const seaward = (dx, dz) => { const L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, b = LAND.x * ux + LAND.z * uz; return b + Math.sqrt(LAND.r ** 2 - (LAND.x * uz - LAND.z * ux) ** 2); };
// what moves whole, in the old drawing: x, z, how far round it nothing is stretched, and where the stretching is as it is everywhere else (or several such rings that move as one)
const WHOLE = [
  [-7.86, -3.63, 3.9, 6.2], // the cafe, with the tables in front of it
  [7.35, -6.55, 0, 0, [[5.5, -4.5, 2.7, 4.6], [9.2, -8.6, 3.75, 5.8]]], // the burrow and the pond: they touch, so they move as one
  [-11.32, 3.17, 2.95, 4.1], // the shed
  [-8.01, 6.15, 1.0, 1.7], // the radio
  [-4.88, -10.42, 1.1, 2.4], // the shrine
  [-0.68, -7.5, 1.1, 2.4], // the mailbox
  [-3.5, 4.8, 1.5, 2.6], // the bug patch
  [4.2, 5.8, 1.5, 2.8], // the puddle
  [-1.7, 2.3, 0.4, 1.0], // the hand mirror
  [10.85, 1.81, 1.6, 3.0], // the top of the hill
  [12, -3, 1.5, 2.6], // the old log
  [13.7, -5.1, 1.0, 1.8], // the toothed plants by it
  [10.5, 6, 1.5, 2.6], // the berry bush
  [13.65, 13.99, 0.8, 2.4], // the ants' heap
  [3, 20.4, 4.4, 6.4], // the marsh
  [20.6, 4.4, 3.0, 6.0], // the stony shore
  [18.6, -10.2, 4.3, 5.8], // the pale sand
  [-19.8, -3, 3.6, 5.6], // the high ridge
].map(([x, z, a, b, of = [[x, z, a, b]]]) => ({ x, z, of }));
const FAR = 45; // the land over the water stays where it was
// how much each of them holds of the ground at a spot. One that holds it altogether leaves nothing for the others, so they never add up to more than the whole
// (which of them reach into each square of the ground is kept, so that only those are looked at: this is asked millions of times)
const EDGE = 1 + Math.ceil(Math.max(...WHOLE.flatMap((c) => c.of.map(([x, z, , b]) => Math.max(Math.abs(x), Math.abs(z)) + b)))), WIDTH = 2 * EDGE, SQUARES = new Array(WIDTH * WIDTH), NOTHING = [0, 0];
const reaching = (i, j) => WHOLE.filter((c) => c.of.some(([x, z, , b]) => Math.hypot(Math.max(i - x, 0, x - i - 1), Math.max(j - z, 0, z - j - 1)) <= b + 1e-6));
function pull(x, z) {
  const i = Math.floor(x), j = Math.floor(z); if (!(i >= -EDGE && i < EDGE && j >= -EDGE && j < EDGE)) return NOTHING;
  const at = (j + EDGE) * WIDTH + i + EDGE, here = SQUARES[at] || (SQUARES[at] = reaching(i, j)); if (!here.length) return NOTHING;
  let sx = 0, sz = 0; const near = [];
  for (const c of here) {
    let free = 1; for (const [cx, cz, a, b] of c.of) { const d2 = (x - cx) ** 2 + (z - cz) ** 2; if (d2 >= b * b) continue; const t = Math.min(1, Math.max(0, (b - Math.sqrt(d2)) / (b - a))); free *= 1 - t * t * (3 - 2 * t); }
    if (free < 1) near.push([x - c.x, z - c.z, 1 - free]);
  }
  for (let i = 0; i < near.length; i++) { let w = near[i][2]; for (let j = 0; j < near.length; j++) if (j !== i) w *= 1 - near[j][2]; sx += w * near[i][0]; sz += w * near[i][1]; }
  return [sx, sz];
}
export function wide(x, z) { if (x > FAR) return { x, z }; const [px, pz] = pull(x, z); return { x: K * x - (K - 1) * px, z: K * z - (K - 1) * pz }; }
export function narrow(x, z) {
  if (x > FAR) return { x, z };
  let u = x / K, v = z / K; const h = 1e-4;
  for (let i = 0; i < 12; i++) {
    const p = wide(u, v), ex = p.x - x, ez = p.z - z; if (ex * ex + ez * ez < 1e-16) break;
    const a = wide(u + h, v), b = wide(u, v + h), xx = (a.x - p.x) / h, zx = (a.z - p.z) / h, xz = (b.x - p.x) / h, zz = (b.z - p.z) / h, D = xx * zz - xz * zx;
    u -= (zz * ex - xz * ez) / D; v -= (xx * ez - zx * ex) / D;
  }
  return { x: u, z: v };
}
// a thing that lies somewhere, moved to where that is now
export const moved = (o) => ({ ...o, ...wide(o.x, o.z) });
// What was already lying about, built or lived in when the land was spaced out goes along with it, once: every spot in his state (x and z together), but not the insides of a
// drawing, which are measured from the thing itself. What is on the land over the water stays. Something that has been moved says so (`spaced`), and is left alone from then on.
const INSIDE = ['model', 'art', 'parts', 'feel', 'madeOf'], r3 = (v) => Math.round(v * 1000) / 1000;
export function shifted(o) {
  if (Array.isArray(o)) return o.map(shifted);
  if (!o || typeof o !== 'object') return o;
  const out = {}; for (const k of Object.keys(o)) out[k] = INSIDE.includes(k) ? o[k] : shifted(o[k]);
  if (Number.isFinite(o.x) && Number.isFinite(o.z)) { const p = wide(o.x, o.z); out.x = r3(p.x); out.z = r3(p.z); }
  return out;
}
const prints = (l) => (l || []).map((a) => { const p = wide(a[0], a[1]); return [r3(p.x), r3(p.z), ...a.slice(2)]; });
// one part of what is kept: how he is (sim), or all the rest (mind)
export function spaced(o) {
  if (!o || o.spaced) return o; const out = shifted(o); if (o.marks && !Array.isArray(o.marks)) out.marks = { ...o.marks, m: prints(o.marks.m), q: prints(o.marks.q) };
  return { ...out, spaced: 1 };
}
// all of it as the page is given it, from a server that has not moved it yet
export const spacedState = (d) => (!d || !d.sim || d.sim.spaced ? d : { ...spaced(d), sim: spaced(d.sim) });
