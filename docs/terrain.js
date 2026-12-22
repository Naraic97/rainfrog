// The shape of the island's ground. Pure maths, shared by the page, the Worker and the frog's own scenery,
// so everything that sits on the ground agrees about how high the ground is.
import { PLACES, CAFE } from './life.js?v=20261221zb';

export const POND = { x: 9.2, z: -8.6, r: 3.3 }; // the middle and the radius of the water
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
];

// where the ground has to stay level because something is standing on it
const out = (p, d) => { const r = Math.hypot(p.x, p.z) || 1; return { x: p.x + (p.x / r) * d, z: p.z + (p.z / r) * d }; };
const FLAT = [
  { x: 0, z: 0, r: 3.2 },
  ...Object.entries(PLACES).filter(([id]) => id !== 'pond' && id !== 'shallows').map(([, p]) => ({ x: p.x, z: p.z, r: 3.2 })),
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

export function heightAt(x, z) {
  let h = rawHeight(x, z);
  // level ground round the places
  let keep = 1;
  for (const f of FLAT) keep = Math.min(keep, smooth(f.r, f.r + 2.4, Math.hypot(x - f.x, z - f.z)));
  h *= keep;
  // the pond: a bowl with a gently raised bank around it
  const dp = Math.hypot(x - POND.x, z - POND.z);
  if (dp < POND.r + 2.5) {
    const bank = smooth(POND.r + 2.5, POND.r, dp);
    const bowl = smooth(POND.r + 0.3, 0.2, dp);
    h = h * (1 - bank) + 0.12 * bank - 0.7 * bowl;
  }
  // the island sinks softly into the edge
  const r = Math.hypot(x, z);
  h *= 1 - smooth(14.5, 16.4, r) * 0.85;
  return h;
}

// the real footprints of the buildings, as they stand on the ground: [place, how far out it stands, half width, half depth] (a round one has no depth)
const BUILT = [['workshop', 2.1, 1.45, 1.15], ['shrine', 0.9, 0.8, 0.55], ['radio', 0.9, 0.7], ['mailbox', 0.9, 0.35], ['burrow', 0, 2.6]]
  .map(([id, d, w, h]) => { const P = PLACES[id], r = Math.hypot(P.x, P.z) || 1; return { ...out(P, d), ux: P.x / r, uz: P.z / r, w, h }; });
export const underBuilding = (x, z, pad = 0) => BUILT.some((b) => { const dx = x - b.x, dz = z - b.z; return b.h === undefined ? Math.hypot(dx, dz) < b.w + pad : Math.abs(dx * b.uz - dz * b.ux) < b.w + pad && Math.abs(dx * b.ux + dz * b.uz) < b.h + pad; });
export const inWater = (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r - 0.35 && heightAt(x, z) < WATER_Y + 0.05;
export const nearWater = (x, z, m = 1.2) => Math.hypot(x - POND.x, z - POND.z) < POND.r + m;
