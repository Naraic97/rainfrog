// What is seen and heard of him when the ground will not keep still for him: the way his feet go, the jumps in his chest, and the wind that comes up.
// It follows from how far gone he is and the clock alone, so everybody watching sees the same. The frog cannot change this file.
import { rnd } from './life.js?v=20261221zzzzzzzzzzzzm';
const clamp = (v) => Math.min(1, Math.max(0, v)), BOUT = 75_000, MIN = 60_000;
export const farGone = (T) => (!T || T.phase === 'sore' ? 0 : T.phase === 'glow' ? 0.08 : T.phase === 'merry' ? 0.4 : T.phase === 'wobbly' ? 0.85 : 1);
// Hiccups come in bouts, one every three to five seconds, and then leave him alone for a bit. Burps come one at a time, most of them soon after a drink with bubbles in it
export function burst(seed, T, now) {
  const g = farGone(T); if (!g) return null; const b = Math.floor(now / BOUT), since = now - (T.last || 0), gassy = clamp(1 - since / (40 * MIN)) * (0.22 + 0.55 * (T.fizz || 0)), slot = 25_000, s = Math.floor(now / slot);
  if (rnd(seed, s * slot, 781) < gassy) { const k = clamp(0.3 + 0.7 * rnd(seed, s * slot, 782)), ms = 350 + 750 * k, at = s * slot + rnd(seed, s * slot, 783) * (slot - ms), u = (now - at) / ms; if (u >= 0 && u < 1) return { kind: 'burp', id: `b${s}`, k, u, ms }; }
  if (g < 0.3 || !(rnd(seed, b * BOUT, 784) < 0.25 + 0.4 * g)) return null; const from = b * BOUT + rnd(seed, b * BOUT, 785) * 20_000, gap = 3200 + 1900 * rnd(seed, b * BOUT, 786), n = Math.floor((now - from) / gap), many = 4 + Math.floor(rnd(seed, b * BOUT, 787) * 7);
  if (n < 0 || n >= many) return null; const at = from + n * gap + rnd(seed, b * BOUT + n, 788) * 900, ms = 420, u = (now - at) / ms; return u >= 0 && u < 1 ? { kind: 'hic', id: `h${b}.${n}`, k: 0.45 + 0.55 * rnd(seed, b * BOUT + n, 789), u, ms } : null;
}
export const spelt = (e) => (e.kind === 'hic' ? (e.k > 0.8 ? 'HIC!' : 'hic') : e.k > 0.75 ? 'BUUURP' : e.k > 0.45 ? 'burrp' : 'urp');
// how his body takes it. jump: up and in, all at once. wide: his mouth. swell: his throat
export function jolt(e) { if (!e) return { jump: 0, wide: 0, swell: 0 }; const s = Math.sin(Math.PI * e.u); return e.kind === 'hic' ? { jump: Math.sin(Math.PI * Math.min(1, e.u * 2.2)) * e.k, wide: Math.max(0, 1 - Math.abs(e.u - 0.2) * 5) * 0.5, swell: 0 } : { jump: 0, wide: (0.35 + 0.65 * e.k) * s ** 0.5, swell: e.k * Math.max(0, 1 - e.u * 1.6) }; }
// Walking, he goes from one side of the way to the other, with a sudden lurch in it now and then; side is how far off it he is, and turn is how far round he is pointing
export function weave(t, g) { const lurch = Math.sin(t * 0.61 + 2) ** 9; return { side: g * (0.42 * Math.sin(t * 1.05) + 0.16 * Math.sin(t * 2.3 + 1) + 0.3 * lurch), turn: g * (0.42 * Math.cos(t * 1.05) + 0.25 * lurch), trip: g > 0.6 ? Math.max(0, Math.sin(t * 0.43)) ** 24 * g : 0 }; }
// The sounds, worked out sample by sample. A burp is the lips of his throat flapping, slower and slower, with a round hollow sound over them. A hiccup is a breath pulled in and shut off
export function burstSound(e, rate, random = Math.random) {
  const n = Math.floor(((e.kind === 'hic' ? 190 : e.ms) / 1000) * rate), out = new Float32Array(n), hic = e.kind === 'hic', PIPE = (hic ? [[780, 140, 1], [1650, 220, 0.6]] : [[260, 60, 0.8], [620, 90, 1.5], [1150, 140, 0.8]]).map(([f, wide, v]) => ({ f, r: Math.exp((-Math.PI * wide) / rate), v, a: 0, b: 0 })); let ph = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n, hz = hic ? 330 + 420 * u ** 0.6 : (96 - 34 * u) * (1 + 0.1 * Math.sin(u * 23) + 0.16 * (random() - 0.5)); ph += hz / rate; const w = ph % 1, x = hic ? Math.sin(6.2832 * w) * 0.6 + 0.25 * (random() - 0.5) : (w < 0.3 ? Math.sin((Math.PI * w) / 0.3) ** 2 : 0) + 0.05 * (random() - 0.5); let y = 0;
    for (const p of PIPE) { const q = 2 * p.r * Math.cos((6.2832 * p.f * (hic ? 1 : 1.12 - 0.25 * u)) / rate) * p.a - p.r * p.r * p.b + (x * p.f) / rate; p.b = p.a; p.a = q; y += q * p.v; }
    out[i] = y; sum += y * y;
  }
  const even = Math.sqrt(sum / n) || 1; for (let i = 0; i < n; i++) { const u = i / n; out[i] = 0.8 * Math.tanh((out[i] / even) * 0.55) * Math.min(1, u * (hic ? 6 : 14)) * Math.min(1, (1 - u) * (hic ? 14 : 5)); } return out;
}
export const wordOf = (T) => (!T ? '' : { glow: 'warm inside', merry: 'tipsy', wobbly: 'drunk', legless: 'very drunk', sore: 'hung over' }[T.phase] || '');
