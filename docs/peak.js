// The high peak in the north-west (terrain.js has its shape): the colour of its rock and of the snow that never leaves its top, and what lies on it. Plain scenery from a fixed seed,
// given as it lies now. The frog cannot change this file.
import { heightAt, peakWay, PEAK } from './terrain.js?v=20261221zzzzzzzzzzzzk';
import { windy } from './breeze.js?v=20261221zzzzzzzzzzzzk';
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const SNOW_LINE = 5.6;
export const onPeak = (x, z) => Math.hypot(x - PEAK.x, z - PEAK.z) < PEAK.r + 1;
// a seam in the rock where it is stained green and rusty, low on the side toward the sea
const seam = (x, z, h) => { const a = Math.atan2(z - PEAK.z, x - PEAK.x), da = Math.atan2(Math.sin(a + 2.5), Math.cos(a + 2.5)); return (1 - ease(0.2, 0.42, Math.abs(da))) * (1 - ease(0.16, 0.42, Math.abs(h - 2.75 - da * 1.6))); };
// the colour of the ground there (multiplies the grass green). steep: 0 on the flat
export function peakTint(c, x, z, h, steep) {
  const r = Math.hypot(x - PEAK.x, z - PEAK.z); if (r > PEAK.r + 1.2 || h < 0.4) return;
  const mix = (R, G, B, k) => { c.r += (R - c.r) * k; c.g += (G - c.g) * k; c.b += (B - c.b) * k; }, spot = 0.3 * Math.sin(x * 2.9 + z * 1.7) + 0.2 * Math.sin(x * 1.3 - z * 3.7) + 0.12 * Math.sin(x * 7.1 + z * 6.3);
  const bed = 0.5 + 0.5 * Math.sin((h * 6.2832) / 0.82 + 0.5 * Math.sin(x * 0.8 - z * 0.6) + 0.8 * spot), way = 1 - ease(0.45, 0.8, peakWay(x, z).d), g = 0.6 + 0.42 * bed + 0.1 * spot;
  mix(g, g * 0.79, g * 1.16, Math.max(ease(1.5, 2.6, h + spot), 0.9 * ease(0.16, 0.34, steep)) * (1 - ease(PEAK.r, PEAK.r + 1.2, r)));
  mix(1.32, 0.98, 1.2, way * 0.75 * ease(0.3, 1, h));
  const s = seam(x, z, h); if (s > 0) { mix(0.5, 1.0, 1.25, s * 0.85 * bed); mix(1.5, 0.62, 0.45, s * 0.8 * (1 - bed)); }
  const lie = ease(SNOW_LINE - 0.5, SNOW_LINE + 0.5, h + spot * 1.6 - Math.max(0, steep - 0.26) * 6.5 + way * 0.5); mix(2.75, 2.12, 3.5, lie);
}
export function makePeak(THREE, { batch, std, stoneG, grassG }) {
  let a0 = 24681; const rand = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, pick = (l) => l[Math.floor(rand() * l.length)], solids = [];
  const some = (n, tries, f) => { const out = []; for (let i = 0; i < tries && out.length < n; i++) { const t = f(); if (t) out.push(t); } return out; };
  const spot = () => { const a = rand() * 6.283, r = 1.4 + Math.sqrt(rand()) * (PEAK.r - 0.8), x = PEAK.x + Math.cos(a) * r, z = PEAK.z + Math.sin(a) * r; return { x, z, y: heightAt(x, z), way: peakWay(x, z).d }; };
  const greys = [0x8d8c8e, 0x9b9996, 0x747579, 0xa5a19b, 0x67686d];
  // blocks that have come off it, thickest at the foot, and a few that stand out of the snow
  const blocks = some(90, 2500, () => { const p = spot(); if (p.way < 1.15 || p.y < 0.3 || rand() < p.y / 10) return null; const k = 0.2 + rand() * rand() * 0.85; return { ...p, k, y: p.y + 0.1 * k, sx: k * (1 + rand() * 0.5), sy: k * (0.7 + rand() * 0.7), sz: k, rx: rand() * 0.5, ry: rand() * 6, rz: rand() * 0.5, c: pick(greys) }; });
  for (const b of blocks) if (b.k > 0.5) solids.push({ x: b.x, z: b.z, r: 0.45 * b.k }); batch(stoneG, std(0xffffff, { vertexColors: true }), blocks, true);
  const scree = some(420, 5000, () => { const p = spot(); return p.way < 0.35 || p.y < 0.5 || p.y > 6 ? null : { ...p, y: p.y + 0.02, sx: 0.04 + rand() * rand() * 0.14, sy: 0.04 + rand() * 0.06, sz: 0.05 + rand() * 0.08, ry: rand() * 6, c: pick(greys) }; }); batch(stoneG, std(0xffffff, { vertexColors: true }), scree, true);
  // short dry grass in the cracks, as far up as anything grows
  batch(grassG, windy(std(0xffffff, { side: THREE.DoubleSide }), { hang: 0.6 }), some(200, 4000, () => { const p = spot(); return p.way < 0.6 || p.y < 1 || p.y > 4.6 || rand() < (p.y - 1) / 4 ? null : { ...p, sx: 0.8, sy: 0.35 + rand() * 0.35, rx: (rand() - 0.5) * 0.6, rz: (rand() - 0.5) * 0.6, c: pick([0xb0ad70, 0x9aab66, 0xc0b27c]) }; }), true);
  return { solids };
}
