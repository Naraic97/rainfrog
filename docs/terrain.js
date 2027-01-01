// The shape of the island's ground. Pure maths, shared by the page, the Worker and the frog's own scenery,
// so everything that sits on the ground agrees about how high the ground is.
// All of it is worked out on the first drawing of the island, and at the end of the file it is laid out where it is now (widen.js).
// `drawn` has the same things as they are on that drawing, for whatever is placed on it by dice. (The land over the water is the same on both.)
import { narrow, moved, inland, K, STREAM_COURSE as COURSE, STREAM_MOUTH, BROOK_COURSES, RAVINE_JOIN_Y, MARSH_ROUND, LAKE, lakeOut } from './widen.js?v=20261221zzzzzzzzzzzzt';
import { DRAWN as PLACES, PLACES as NOW, CAFE_DRAWN as CAFE, ISLE, tideAt, PEAK, PEAK_WAY, SHELTERS } from './life.js?v=20261221zzzzzzzzzzzzt';

const POND = { x: 9.2, z: -8.6, r: 3.3 }; // the middle and the radius of the water
export const WATER_Y = -0.1;

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// soft rolling hills: x, z, height, radius
const HILLS = [
  [-10.5, 8.5, 3.4, 5.4],
  [-14, -7.5, 2.6, 4.2],
  [1.5, 13.4, 2.8, 4.8],
  [12.8, 7.0, 3.1, 4.4],
  [-3.5, -13.4, 2.2, 3.8],
  [14.5, -1.0, 1.6, 3.0],
  [-12, 0.5, 1.5, 3.2],
  [6.5, 11.0, 1.4, 3.0],
  // further out
  [-20.4, -4.2, 3.7, 4.6], [-20, 1.6, 2.0, 3.0], [15.6, -15.8, 1.7, 3.6], [-14.5, 16.2, 1.9, 3.8], [15.4, 15.2, 1.6, 3.4], [-15.6, -15.8, 1.5, 3.2], [-11.5, -19.5, 0.9, 3.0],
];

// where the ground has to stay level because something is standing on it
const out = (p, d) => { const r = Math.hypot(p.x, p.z) || 1; return { x: p.x + (p.x / r) * d, z: p.z + (p.z / r) * d }; };
const KNOLL = out(PLACES.hill, 3.7);
const FLAT = [
  { x: 0, z: 0, r: 3.2 },
  ...Object.entries(PLACES).filter(([id]) => id !== 'pond' && id !== 'shallows' && id !== 'ridge' && id !== 'stream' && id !== 'sands' && id !== 'antheap' && !PLACES[id].isle).map(([, p]) => ({ x: p.x, z: p.z, r: 3.2 })),
  { x: CAFE.c.x, z: CAFE.c.z, r: 5.6 },
  { ...out(PLACES.burrow, 2.7), r: 3.4 },
  { ...out(PLACES.hill, 3.7), r: 4.2 },
  { ...out(PLACES.mailbox, 0.9), r: 2.2 },
];

function rawHeight(x, z) {
  let h = 0;
  for (const [hx, hz, hh, hr] of HILLS) {
    const d2 = ((x - hx) ** 2 + (z - hz) ** 2) / (hr * hr);
    h += hh * Math.exp(-d2 * 1.4);
  }
  // a little roll everywhere so nothing is dead flat
  h += 0.09 * Math.sin(x * 0.55 + 1.3) * Math.cos(z * 0.47 - 0.4) + 0.05 * Math.sin(x * 1.3 + z * 0.9);
  return h;
}

// the hill he looks out from: part of the ground, so he goes over it and not through it
const knoll = (x, z) => 1.35 * (1 - smooth(0.3, 3.2, Math.hypot(x - KNOLL.x, z - KNOLL.z)));
// now: { r, west } for the land as it is, which reaches further out than that drawing did: how far out the spot counts as for the coast, and what lies out west there (see the end of the file)
const bareHeight = (x, z, now) => (x > 45 ? isleHeight(x, z) : withSand(x, z, plainHeight(x, z, now) + knoll(x, z)));
const heightAt = (x, z, now) => { const h = bareHeight(x, z, now); if (x < 18 || x > 25 || z > -3 || z < -11) return h; const r = rockAt(x, z); return r === null ? h : inHollow(x, z) ? r : Math.max(h, r); };
const inHollow = (x, z, m = 1.12) => ROCK_POOLS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r * m);
const underRock = (x, z, now) => { const h = bareHeight(x, z, now); return inHollow(x, z, 1.5) ? Math.min(h, -0.78) : h; }; // the sand as it is drawn: it has to lie deeper than the bottom of the hollows
// the back of dark rock at the end of the beach that faces the stony shore. It is under the sea when the tide is in, and there are a hollow in it that keeps its water when it goes out
const RA = Math.atan2(PLACES.sands.z, PLACES.sands.x) + 0.18, RR = 23.05;
const ROCKS = { x: Math.cos(RA) * RR, z: Math.sin(RA) * RR, ux: Math.cos(RA), uz: Math.sin(RA), out: 0.95, along: 1.25, top: -0.31 };
const rockPt = (a, o) => ({ x: ROCKS.x - ROCKS.uz * a + ROCKS.ux * o, z: ROCKS.z + ROCKS.ux * a + ROCKS.uz * o }); // a: along the shore, o: out to sea
const ROCK_POOLS = [[0, 0, 0.5]].map(([a, o, r]) => ({ ...rockPt(a, o), r, y: -0.4 }));
function rockAt(x, z) {
  const dx = x - ROCKS.x, dz = z - ROCKS.z, a = -dx * ROCKS.uz + dz * ROCKS.ux, o = dx * ROCKS.ux + dz * ROCKS.uz, d = Math.hypot(a / ROCKS.along, o / ROCKS.out) + 0.09 * Math.sin(a * 3.1 + o * 1.3) + 0.05 * Math.sin(a * 7.3 - o * 5.1); if (d > 1.12) return null;
  let h = ROCKS.top + 0.035 * Math.sin(a * 4.3 + 1) * Math.cos(o * 5.2) + 0.018 * Math.sin(a * 11 + o * 9) - 0.42 * smooth(0.72, 1.12, d);
  for (const p of ROCK_POOLS) { const q = Math.hypot(x - p.x, z - p.z) * (1 + 0.1 * Math.sin(Math.atan2(z - p.z, x - p.x) * 3 + p.r * 40)); h = h * smooth(p.r * 0.45, p.r * 1.12, q) + (p.y - 0.17) * (1 - smooth(p.r * 0.45, p.r * 1.12, q)); }
  return h;
}
// the beach: one long gentle slope of sand down into the sea, laid over the ground that was there, with low humps along the back of it
const SANDS = { x: PLACES.sands.x, z: PLACES.sands.z, r: 5.4 };
const sandy = (x, z) => 1 - smooth(SANDS.r - 1.2, SANDS.r + 1.8, Math.hypot(x - SANDS.x, z - SANDS.z) + 0.35 * Math.sin(x * 0.9 - z * 0.7));
function withSand(x, z, h) {
  const k = x < 8 || z > 0 ? 0 : sandy(x, z); if (k <= 0) return h; const r = Math.hypot(x, z), hump = 0.3 * smooth(18.6, 17, r) * (0.6 + 0.4 * Math.sin(x * 1.6 + z * 1.1));
  const slope = (r < 23 ? 0.16 - 0.6 * smooth(17.6, 23.6, r) : -0.44 - 0.31 * smooth(23, 25, r)) + hump, at23 = 0.16 - 0.6 * smooth(17.6, 23.6, 23), y = r < 23 ? slope : at23 + (-0.75 - at23) * smooth(23, 25, r); return h * (1 - k) + y * k;
}
// ---------- the land over the water ----------
// Black rock and black sand, low all round, with one steep hill that is open at the top. The pools lie in the soft ground at its foot.
export const CONE = { x: 88.6, z: 15, r: 6.4, h: 2.7, rim: 1.9 };
export const HOT_POOLS = [[0, 0.15, 1.35], [2.5, 1.2, 0.8], [-2.3, 1.5, 0.95], [1.7, -2, 0.6]].map(([x, z, r]) => ({ x: PLACES.springs.x + x, z: PLACES.springs.z + z, r }));
export const COLD_POOL = { x: PLACES.grove.x - 1.7, z: PLACES.grove.z - 1.5, r: 0.85 };
export function isleHeight(x, z) {
  const dx = x - ISLE.x, dz = z - ISLE.z, a = Math.atan2(dz, dx), r = Math.hypot(dx, dz) - 0.7 * Math.sin(a * 3 + 1) - 0.4 * Math.sin(a * 5 + 2.2);
  let h = 0.16 + 0.11 * Math.sin(x * 0.7 + 0.6) * Math.cos(z * 0.6) + 0.05 * Math.sin(x * 1.7 - z * 1.1);
  for (const p of [PLACES.hollow, PLACES.springs, PLACES.grove, PLACES.mounds]) h = h * smooth(1.6, 4, Math.hypot(x - p.x, z - p.z)) + 0.14 * (1 - smooth(1.6, 4, Math.hypot(x - p.x, z - p.z)));
  const c = Math.hypot(x - CONE.x, z - CONE.z), up = 1 - smooth(CONE.rim, CONE.r, c); h += CONE.h * up - 1.25 * (1 - smooth(0.3, CONE.rim - 0.35, c));
  for (const p of HOT_POOLS) h -= 0.42 * (1 - smooth(p.r * 0.35, p.r + 0.15, Math.hypot(x - p.x, z - p.z)));
  h -= 0.4 * (1 - smooth(COLD_POOL.r * 0.3, COLD_POOL.r + 0.12, Math.hypot(x - COLD_POOL.x, z - COLD_POOL.z)));
  return h * (1 - smooth(11.8, 15.2, r)) - 0.75 * smooth(12.6, 15.6, r);
}
// the same without that hill, for where the trees were planted: they keep the marks they have always had
function plainHeight(x, z, now) {
  if (x > 45) return isleHeight(x, z);
  const h = landAt(x, z, now);
  if (x > 5 || z < -5 || (x > -11 && z < 9)) return h; // nowhere near it
  const s = streamAt(x, z, now ? longStream : drawnStream); if (s.d > 2.8) return h;
  const bank = s.y + 0.1 - 0.34 * (1 - smooth(0.24, 0.64, s.d)), k = 1 - smooth(0.7, 2.8, s.d);
  return h * (1 - k) + bank * k;
}

function landAt(x, z, now) {
  let h = rawHeight(x, z);
  // level ground round the places
  let keep = 1;
  for (const f of FLAT) keep = Math.min(keep, smooth(f.r, f.r + 2.4, Math.hypot(x - f.x, z - f.z)));
  h *= keep;
  // the pond: a bowl with a gently raised bank around it
  const dp = Math.hypot(x - POND.x, z - POND.z);
  if (dp < POND.r + 2.5) {
    const bank = smooth(POND.r + 2.5, POND.r, dp);
    const bowl = smooth(POND.r + 0.95, 1.4, dp) /* so the water really reaches POND.r */;
    h = h * (1 - bank) + 0.12 * bank - 0.7 * bowl;
  }
  // the island goes down softly into the sea
  const r = now ? now.r : Math.hypot(x, z); if (now) h = now.west(h);
  h = h * (1 - smooth(21, 24.4, r) * 0.9) - 0.75 * smooth(22.8, 25, r);
  return h;
}

// ---------- the stream ----------
// It rises under the high rocks, comes down behind the shed and goes through the marsh to the sea. Its bed is always there. Whether there is
// water in it is another matter. Every step of it is a little lower than the last, so water can really run along it.
const drawnStream = (() => {
  const at = (i) => COURSE[Math.max(0, Math.min(COURSE.length - 1, i))], out = [];
  for (let i = 0; i < COURSE.length - 1; i++) for (let k = 0; k < 9; k++) { const t = k / 9, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push({ x: f(0), z: f(1) }); }
  out.push({ x: COURSE.at(-1)[0], z: COURSE.at(-1)[1] });
  const n = out.length - 1; let y = 9;
  out.forEach((p, i) => { const end = 0.02 - 0.46 * (i / n) ** 2; y = Math.min(RAVINE_JOIN_Y-i*.003, y - 0.003, Math.max(landAt(p.x, p.z) - 0.1, end)); p.y = Math.max(y, -0.44); });
  return out;
})();
// on the land as it is it goes on further, out to where the sea is now
const longStream = [...drawnStream, ...STREAM_MOUTH.map(([x, z], i) => ({ x, z, y: [-0.45, -0.52, -0.66, -0.78][i] }))];
// the nearest bit of the stream: how far off it is, and how high its water stands there
function streamAt(x, z, STREAM = drawnStream) {
  let d2 = Infinity, y = 0, k = 0;
  for (let i = 0; i < STREAM.length - 1; i++) { const a = STREAM[i], b = STREAM[i + 1], dx = b.x - a.x, dz = b.z - a.z, u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz))), ex = a.x + dx * u - x, ez = a.z + dz * u - z, e = ex * ex + ez * ez; if (e < d2) { d2 = e; y = a.y + (b.y - a.y) * u; k = i + u; } }
  return { d: Math.sqrt(d2), y, k };
}
// the real footprints of the buildings, as they stand on the ground: [place, how far out it stands, half width, half depth] (a round one has no depth)
const built = (PLACES, out) => [['workshop', 2.1, 1.45, 1.15], ['shrine', 0.9, 0.8, 0.55], ['radio', 0.9, 0.7], ['mailbox', 0.9, 0.35], ['burrow', 0, 2.6]]
  .map(([id, d, w, h]) => { const P = PLACES[id], r = Math.hypot(P.x, P.z) || 1; return { ...out(P, d), ux: P.x / r, uz: P.z / r, w, h }; });
const BUILT = built(PLACES, out), underBuilding = (x, z, pad = 0, on = BUILT, STREAM = drawnStream) => (x < 5 && z > -4 && streamAt(x, z, STREAM).d < 0.7 + pad) || on.some((b) => { const dx = x - b.x, dz = z - b.z; return b.h === undefined ? Math.hypot(dx, dz) < b.w + pad : Math.abs(dx * b.uz - dz * b.ux) < b.w + pad && Math.abs(dx * b.ux + dz * b.uz) < b.h + pad; });
export const SEA_Y = -0.42;
export const seaAt = (t) => SEA_Y - 0.04 + 0.2 * tideAt(t); // how high the sea stands just now
const MARSH_POOLS = MARSH_ROUND.map(([x, z, r]) => ({ x: PLACES.marsh.x + x, z: PLACES.marsh.z + z, r }));
const inWater = (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r - 0.35 && heightAt(x, z) < WATER_Y + 0.05;
const nearWater = (x, z, m = 1.2) => Math.hypot(x - POND.x, z - POND.z) < POND.r + m;
// over there: the hole that somebody has dug under the canes, and where there is room to stand
export const FAR_HOLE = { x: 80, z: 14 };
export const openIsle = (x, z) => { const h = isleHeight(x, z), clear = (p, r) => Math.hypot(x - p.x, z - p.z) > r; return !clear(ISLE, 11.5) && h > 0 && h < 1 && HOT_POOLS.every((p) => clear(p, p.r + 0.7)) && clear(COLD_POOL, COLD_POOL.r + 0.7) && clear(FAR_HOLE, 1) && clear(PLACES.hollow, 3.4) && clear(PLACES.mounds, 3); };

// ---------- out west ----------
// The land that was not on the first drawing: an open heath behind the high ridge, and below it a lake with a brook running in from the high ground and another running out to the sea.
// All of this is in the measure of the island as it is.
export { LAKE, lakeOut };
export const ISLET = { x: -34.6, z: 14.9, r: 1.35 }, HEATH = { x: NOW.heath.x, z: NOW.heath.z, r: 5.6 };
// how far it is from a spot to the edge of the lake, more or less: under 0 is in the water. The edge has small bays in it
// the leaning stone on the heath, with a dry hollow under it, and the old alder at the lake with its roots standing over the bank
export const LEANER = { x: NOW.heath.x - 1.9, z: NOW.heath.z - 1.5, r: 1.1 }, ALDER = { x: NOW.lake.x + 2.3, z: NOW.lake.z - 1.9 };
// a brook: smooth through the points, each step of it a little lower than the last. [x, z, how high the water stands there]
const course = (L) => { const at = (i) => L[Math.max(0, Math.min(L.length - 1, i))], out = []; for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < 7; k++) { const t = k / 7, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3); out.push({ x: f(0), z: f(1), y: b[2] + (c[2] - b[2]) * t }); } out.push({ x: L.at(-1)[0], z: L.at(-1)[1], y: L.at(-1)[2] }); return out; };
export const BROOKS = BROOK_COURSES.map(course);
export const brookAt = (x, z) => { let best = { d: 99, y: 0, k: 0, n: 0 }; if (x > -18 || x < -46 || z < -24 || z > 40) return best; BROOKS.forEach((B, n) => { const s = streamAt(x, z, B); if (s.d < best.d) best = { ...s, n }; }); return best; };
// The high peak in the north-west: bare rock, more than four times as high as the high ridge that runs up to its foot and one narrow way that winds up round it to a small level top.
export { PEAK, PEAK_WAY };
const peakSide = (r) => PEAK.h * (1 - Math.min(1, Math.max(0, r - 0.6) / (PEAK.r - 0.6))) ** 1.35;
// the way up, twice round: it sets out from the ridge, goes by the sea side, and comes out on the top
export const peakWay = (x, z) => streamAt(x, z, PEAK_WAY);
// Flat clear tread; its feathered edges join the living rock instead of
// cutting an abrupt, jagged shelf. A few bends are naturally wider landings.
export const trailHalfWidth = (k) => 0.83 - 0.14 * smooth(95,145,k) + 0.12 * Math.max(...[44,86,117].map(i=>1-smooth(1,6,Math.abs(k-i))));
function peak(x, z, h) {
  const dx = x - PEAK.x, dz = z - PEAK.z, r = Math.hypot(dx, dz); if (r > PEAK.r + 1.6) return h; const a = Math.atan2(dz, dx);
  // buttresses and gullies down the sides, a broken edge to every bit of it, and the beds of the rock standing out as steps
  const rough = smooth(0.7, 2.4, r), rib = (k, o) => 1 - 2 * Math.abs(Math.sin(a * k * 0.5 + o)), q = Math.max(0, r * (1 - rough * (0.15 * rib(5, 0.4 + r * 0.05) + 0.07 * rib(11, 1.9 - r * 0.12)))), fold = (v) => 1 - 2 * Math.abs(Math.sin(v)), crag = rough * smooth(PEAK.r, PEAK.r - 2, r) * (0.3 * fold(x * 0.95 + z * 0.6 + 0.5 * Math.sin(z * 0.8)) * fold(z * 0.9 - x * 0.35) + 0.13 * fold(x * 2.1 - z * 1.7) + 0.06 * fold(x * 3.3 + z * 4.1));
  const raw = peakSide(q) + crag, beds = 6.2832 / 0.82, own = raw - 0.85 * rough * smooth(0.9, 1.8, raw) * Math.sin(raw * beds + 0.5 * Math.sin(x * 0.8 - z * 0.6)) / beds, low = Math.min(1, own / 2.5); h = h * (1 - low) + own + Math.max(0, 0.25 * low);
  const w = peakWay(x, z), half=trailHalfWidth(w.k), worn = 0.08 * Math.sin(x * 2.1 + z * 1.3) + 0.05 * Math.sin(x * 3.7 - z * 4.3), k = 1 - smooth(half, half+0.60, w.d + worn * smooth(half, half+0.30, w.d));
  // The lower ford keeps its real water and a low, gently rising approach to it.
  const approach = 1.44 + 1.22 * smooth(1.1,7.5,w.k), trailY = w.y + 0.12 + (approach - w.y - 0.12) * (1-smooth(6,10,w.k));
  h = h * (1 - k) + trailY * k;
  // under the overhang the path widens into a level place, cut back into the side
  const s = SHELTERS.peak, e = Math.hypot(x - s.x, z - s.z), lvl = (1 - smooth(1.05, 1.6, e)) * smooth(0.3, trailHalfWidth(w.k), w.d); return lvl > 0 ? h * (1 - lvl) + (PEAK_WAY[117].y + 0.12) * lvl : h;
}
// The mountain does not stand by itself: uneven shoulders of rock run out from it, the longest down into the high ridge. [x, z, how high the crest stands, how wide]
const SHOULDERS = [[[-24, -17.5, 4.2, 2.6], [-23, -13.8, 2.6, 2.2], [-23.2, -11, 1.3, 3], [-23.8, -7, 2.2, 2]], [[-22, -20, 3.6, 2.6], [-18.6, -22.4, 2, 2.2], [-15.6, -24, 0.3, 1.8]], [[-30, -25, 3.2, 2.4], [-33, -27.4, 1.8, 2.2], [-36, -28.6, 0.2, 1.8]]];
function shoulders(x, z, h) {
  if (x > -11 || z > 1 || z < -31) return h; let top = h;
  for (const L of SHOULDERS) for (let i = 0; i < L.length - 1; i++) { const [ax, az, ah, aw] = L[i], [bx, bz, bh, bw] = L[i + 1], dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(ax + dx * u - x, az + dz * u - z), w = (aw + (bw - aw) * u) * (1 + 0.22 * Math.sin(x * 1.1 - z * 0.7) + 0.12 * Math.sin(x * 2.3 + z * 1.9));
    if (d < w * 2.2) top = Math.max(top, (ah + (bh - ah) * u) * (1 + 0.14 * Math.sin(x * 1.7 + z * 1.3)) * Math.exp(-1.3 * (d / w) ** 2)); }
  return top;
}
// The stream's beginning, high on the steep face: two threads of water come from old ice in a shaded cleft, meet, and go over a drop into a pool. The other side of the mountain sheds its water west, past the heath to the lake.
const round = (a, r) => ({ x: PEAK.x + Math.cos(a) * r, z: PEAK.z + Math.sin(a) * r });
export const RILLS = [[[1.3, 3.3], [1.47, 4.2], [1.64, 5.1], [1.72, 5.9]], [[2.22, 3.3], [2.02, 4.2], [1.83, 5.1], [1.72, 5.9]], [[3.25, 4.6], [3.05, 6.4], [3.12, 8.4], [3.0, 10.2]]].map((L) => L.map(([a, r]) => round(a, r)));
// At the saddle the cascade continues in an open rocky ravine across the ridge.
export const FALLS = { lip: round(1.72, 5.9), pool: round(1.72, 7.7), foot: round(1.69, 11.4) };
export function peakWaterDist(x,z) { if(Math.hypot(x-PEAK.x,z-PEAK.z)>PEAK.r+1.5)return 99; return Math.min(...RILLS.map(R=>streamAt(x,z,R).d), streamAt(x,z,[FALLS.lip,FALLS.pool]).d); }
const onMountainTrail = (x, z) => Math.hypot(x - PEAK.x, z - PEAK.z) > PEAK.r + 1 ? 0 : 1 - smooth(0.62, 1.45, peakWay(x, z).d);
function west(x, z, h) {
  h = peak(x, z, shoulders(x, z, h)); if (x > -15) return h; const roll = 0.09 * Math.sin(x * 0.9 + 0.4) * Math.cos(z * 0.8) + 0.06 * Math.sin(x * 1.7 - z * 1.3);
  // the heath: a broad low back, humped, that falls away to the sea
  const d = Math.hypot(x - HEATH.x, (z - HEATH.z) * 0.72), up = 1 - smooth(2.2, 7.4, d); if (up > 0) { const flat = smooth(1, 2.6, Math.hypot(x - HEATH.x, z - HEATH.z)) * smooth(0.6, 2, Math.hypot(x - LEANER.x, z - LEANER.z)); h = Math.max(h, 0) * (1 - 0.35 * up) + up * (0.62 + flat * (roll * 1.6 + 0.1)); }
  // two low rises behind the lake, so that it lies in a hollow
  for (const [hx, hz, hh, hr] of [[-26.1, 27, 1.1, 3.6], [-40.4, 10, 0.7, 2.6], [-24.9, 19.5, 1.5, 3], [-26.6, 5.4, 1.2, 2.6]]) h += hh * Math.exp(-1.4 * ((x - hx) ** 2 + (z - hz) ** 2) / (hr * hr));
  const b = brookAt(x, z);
  if (b.d < 2.6) {
    const byTrail=onMountainTrail(x,z), protect=b.d<=.7?1:1-byTrail*smooth(.7,1.25,b.d);
    const ravine=b.n===2&&z>-11.2;
    // At the two approaches the channel has a shallow gravel bed and broad
    // banks. Between them, the bed cuts through the living rock.
    const ford=ravine?Math.max(1-smooth(.22,.85,Math.abs(z+9.9)),1-smooth(.22,.8,Math.abs(z+2.45))):0;
    const edge=ravine?1.95+.43*ford+.13*Math.sin(z*1.1+x*.7):2.6;
    const inner=ravine?.66:.7, noise=ravine?.09*Math.sin(x*2.7+z*1.7)*smooth(.64,1.2,b.d):0;
    const k=(1-smooth(inner,edge,b.d+noise))*protect;
    const bank=b.y+.10-(.32-.12*ford)*(1-smooth(ravine?.37:.20,ravine?.83:.62,b.d));
    h=ravine?h+(Math.min(h,bank)-h)*k:h*(1-k)+bank*k;
  }
  const plunge=Math.hypot(x-FALLS.pool.x,z-FALLS.pool.z);
  if(plunge<1.12) {
    const base=BROOKS[2][0].y, floor=base-.25+.32*smooth(.42,.95,plunge);
    h+=(Math.min(h,floor)-h)*(1-smooth(.78,1.12,plunge))*(1-onMountainTrail(x,z)*smooth(.46,.9,plunge));
  }
  const o = lakeOut(x, z); if (o < 2.6) {
    const shore = 1 - smooth(0.3, 2.6, o), bed = LAKE.y + 0.12 - (LAKE.deep + 0.12) * smooth(0.55, -2.6, o); const mouth = b.d < 0.62 && o > -0.6 ? smooth(0.62, 0.2, b.d) : 0;
    h = h * (1 - shore) + (bed - 0.2 * mouth * smooth(-0.6, 0, o)) * shore;
    const i = Math.hypot(x - ISLET.x, z - ISLET.z); h += (LAKE.y + 0.3 - h) * (1 - smooth(ISLET.r * 0.5, ISLET.r + 0.7, i));
  }
  return h;
}

// ---------- where all of that is now ----------
export const drawn = { POND, KNOLL, SANDS, ROCKS, ROCK_POOLS, STREAM: drawnStream, MARSH_POOLS, bareHeight, heightAt, underRock, rockAt, sandy, plainHeight, streamAt, underBuilding, inWater, nearWater };
// The coast. In the east it runs as it was drawn. From there it swings out, and all the rest of it is round about the new middle, a little uneven as coasts are
const coastR = (x, z, old) => { const a = Math.atan2(z, x), k = smooth(0.6, 1.05, Math.abs(a)); return k <= 0 ? old : old * (1 - k) + k * (24 - inland(x, z) / K + 0.3 * Math.sin(a * 5 + 1) + 0.16 * Math.sin(a * 11 + 0.5)); };
export const coastOut = (x, z) => { const p = narrow(x, z), r = Math.hypot(p.x, p.z); return x > 45 ? r : coastR(x, z, r); };
const back = (f) => (x, z) => { if (x > 45) return f(x, z); const p = narrow(x, z); return f(p.x, p.z, { r: coastR(x, z, Math.hypot(p.x, p.z)), west: (h) => west(x, z, h) }); };
const pondNow = moved(POND), streamNow = longStream.map(moved), builtNow = built(NOW, out);
export { pondNow as POND, streamNow as STREAM };
const knollNow = moved(KNOLL), sandsNow = moved(SANDS), rocksNow = moved(ROCKS), rockPoolsNow = ROCK_POOLS.map(moved), marshPoolsNow = MARSH_POOLS.map(moved);
export { knollNow as KNOLL, sandsNow as SANDS, rocksNow as ROCKS, rockPoolsNow as ROCK_POOLS, marshPoolsNow as MARSH_POOLS };
// Keep existing ridge scenery on the banks rather than letting a newly cut
// watercourse run through an old rock or shrub. Coordinates are world-space;
// no dice are thrown and the same resource remains available on the ridge.
export function ravineBankPoint(x,z,radius=0){
  const nearRiver=(x,z)=>Math.min(streamAt(x,z,BROOKS[2]).d,streamAt(x,z,streamNow).d);
  const clear=.54+radius;
  if(x<-30||x>-17||z<-16||z>1||nearRiver(x,z)>=clear)return {x,z};
  for(let r=.18;r<4.5;r+=.18){
    let best=null, score=-Infinity;
    for(let k=0;k<32;k++){
      const a=k*Math.PI/16, X=x+r*Math.cos(a),Z=z+r*Math.sin(a),d=nearRiver(X,Z);
      if(d<clear||inland(X,Z)<1||peakWay(X,Z).d<.8+radius)continue;
      if(d>score){best={x:X,z:Z};score=d;}
    }
    if(best)return best;
  }
  return {x,z};
}
// The westward outlet crosses the coastal slope, which is applied after the
// original brook carving. Keep its bed open all the way into the sea, without
// lifting the existing shore or changing the rest of the island.
function outletBed(f) { return (x,z) => {
  let h=f(x,z);
  // The main river bank is blended after the western terrain. Re-cut its
  // short overlap with the ravine so even the lowest water can reach it.
  if(x>-26&&x<-20&&z>-11.2&&z<-1.1){
    const b=brookAt(x,z);if(b.n===2&&b.d<1.8){
      const ford=Math.max(1-smooth(.22,.85,Math.abs(z+9.9)),1-smooth(.22,.8,Math.abs(z+2.45)));
      const bed=b.y-.24+.05*ford+.30*smooth(.40,.90,b.d);
      h+=(Math.min(h,bed)-h)*(1-smooth(.63,1.8,b.d));
    }
  }
  if(x < -34 || x > -24 || z < 24 || z > 35) return h;
  const b=brookAt(x,z);
  if(b.n!==1 || b.d>1.8) return h;
  const taper=smooth(24,26,z)*(1-smooth(.48,1.8,b.d));
  const floor=b.y-.24+.23*smooth(.28,.88,b.d);
  return h+(Math.min(h,floor)-h)*taper;
}; }
const [bareNow, heightNow, underNow, rockNow, sandyNow, plainNow] = [outletBed(back(bareHeight)), outletBed(back(heightAt)), outletBed(back(underRock)), back(rockAt), back(sandy), outletBed(back(plainHeight))];
export { bareNow as bareHeight, heightNow as heightAt, underNow as underRock, rockNow as rockAt, sandyNow as sandy, plainNow as plainHeight, inWaterNow as inWater };
const inWaterNow = (x, z) => (Math.hypot(x - pondNow.x, z - pondNow.z) < pondNow.r - 0.35 && heightNow(x, z) < WATER_Y + 0.05) || (lakeOut(x, z) < -0.3 && heightNow(x, z) < LAKE.y + 0.05);
// how far off something is, in the measure of the island as it is
export { streamNowAt as streamAt };
const streamNowAt = (x, z) => streamAt(x, z, streamNow);
const nearNow = (x, z, m = 1.2) => Math.hypot(x - pondNow.x, z - pondNow.z) < pondNow.r + m || lakeOut(x, z) < m, underNowB = (x, z, pad = 0) => underBuilding(x, z, pad, builtNow, streamNow);
export { nearNow as nearWater, underNowB as underBuilding };
