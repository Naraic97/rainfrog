// His belly, when there is little in it: when it grumbles, how loud, and what is seen and heard of it.
// It follows from how hungry he is and the clock alone, so everybody watching sees the same one, and he can be told of the same one.
// The frog cannot change this file.
import { rnd } from './life.js?v=20261221zzzzzzzzzzzzn';
export const PECKISH = 45; // above this there is enough in him to keep it quiet
export const SLOT = 30_000;
const clamp = (v) => Math.min(1, Math.max(0, v));
// how likely it is in any half minute: once in ten minutes or so when he could eat, every two or three when he is hungry, and nearly every minute when there is nothing in him
export const chance = (belly) => (!(belly < PECKISH) ? 0 : belly > 30 ? 0.03 + 0.09 * ((PECKISH - belly) / 15) : 0.12 + 0.43 * clamp((30 - belly) / 25));
// the one that is going on at this moment, or null. k: how loud, 0 to 1. u: how far through it he is
export function growlAt(seed, belly, now) {
  const slot = Math.floor(now / SLOT); if (!(rnd(seed, slot * SLOT, 771) < chance(belly))) return null;
  const k = clamp(0.2 + 0.65 * ((PECKISH - belly) / 40) + 0.3 * (rnd(seed, slot * SLOT, 772) - 0.5)), ms = 1100 + 1500 * k + 500 * rnd(seed, slot * SLOT, 773), at = slot * SLOT + rnd(seed, slot * SLOT, 774) * (SLOT - ms), u = (now - at) / ms;
  return u >= 0 && u < 1 ? { id: slot, k, u, ms, at } : null;
}
// eating, he is seeing to it, and in the water nobody would hear it. Asleep it is only a murmur
export function growlOf(sim, p, now) {
  if (!sim || !sim.needs || !(sim.needs.belly < PECKISH) || p.sail || p.mode === 'swim' || p.mode === 'soak' || p.hunt || p.chase) return null;
  const seg = ((sim.act && sim.act.segs) || []).find((x) => now >= x.start && now < x.end); if (seg && ((seg.restores || {}).belly || 0) >= 10) return null;
  const g = growlAt(sim.seed || 1337, sim.needs.belly, now); return g && p.sleeping ? { ...g, k: g.k * 0.4 } : g;
}
// the last one he had that was loud enough to notice, in the few minutes before now
export function lastGrowl(sim, now, within = 4 * 60_000) {
  const b = ((sim && sim.needs) || {}).belly, seed = (sim && sim.seed) || 1337; if (!(b < PECKISH)) return null;
  for (let s = Math.floor(now / SLOT) - 1; (s + 1) * SLOT > now - within; s--) if (rnd(seed, s * SLOT, 771) < chance(b)) { const k = clamp(0.2 + 0.65 * ((PECKISH - b) / 40) + 0.3 * (rnd(seed, s * SLOT, 772) - 0.5)); if (k > 0.3) return { id: s, k }; }
  return null;
}
// how it moves under his skin: a bulge that goes from one side of his belly to the other and back, with a quiver in it. Two numbers, one for each side
export function ripple(g) {
  if (!g) return [0, 0]; const s = (g.u * g.ms) / 1000, e = Math.sin(Math.PI * g.u) ** 0.6 * (0.35 + 0.65 * g.k), roll = Math.sin(s * 5.2), shake = 0.28 * Math.sin(s * 41);
  return [e * (0.5 + 0.5 * roll + shake), e * (0.5 - 0.5 * roll - shake)];
}
export const written = (g) => (g.k > 0.7 ? 'GRRROWWL' : g.k > 0.45 ? 'grrrowl' : 'grrgl');
// The sound, worked out sample by sample: bubbles of air squeezed along a wet pipe. Each is a soft push that sets the pipe ringing, they come crowded and thin out,
// and the pipe gets wider and narrower as they go. The upper rings are there so that a phone, which has no low notes, still has something to play.
export function growlSound(g, rate, random = Math.random) {
  const n = Math.floor((g.ms / 1000) * rate), out = new Float32Array(n), PIPE = [[165, 26, 0.55], [320, 38, 1.3], [560, 60, 1.9]].map(([f, wide, v]) => ({ f, r: Math.exp((-Math.PI * wide) / rate), v, a: 0, b: 0 })), turn = random() * 6.28; let next = 0, from = 0, len = 1, hit = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    const s = i / rate, u = i / n, sway = Math.sin(s * 5.2 + turn);
    if (i >= next) { const hz = Math.max(16, (38 + 22 * g.k) * (1 + 0.35 * sway) * (0.65 + 0.7 * random())); from = i; len = rate * (0.0022 + 0.0016 * random()); hit = 0.45 + 0.55 * random(); next = i + rate / hz; }
    const w = (i - from) / len, x = (w < 1 ? hit * Math.sin(Math.PI * w) ** 2 : 0) + 0.012 * (random() - 0.5), bend = 1 + 0.26 * sway - 0.22 * u; let y = 0;
    for (const p of PIPE) { const q = 2 * p.r * Math.cos((6.2832 * p.f * bend) / rate) * p.a - p.r * p.r * p.b + (x * p.f) / rate; p.b = p.a; p.a = q; y += q * p.v; }
    out[i] = y; sum += y * y;
  }
  const even = Math.sqrt(sum / n) || 1; for (let i = 0; i < n; i++) { const u = i / n; out[i] = 0.85 * Math.tanh((out[i] / even) * 0.55) * Math.min(1, u * 8) * Math.min(1, (1 - u) * 4); } // soft at the edges and at the loudest
  return out;
}
