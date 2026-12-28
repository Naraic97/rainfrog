// How a visitor feels, and what makes it feel so: the heron near by, a clap of thunder, the rain, the cold, somebody coming too close, or a friend sitting quietly beside it.
// Nothing here is by chance: each feeling has something on the island behind it. This only draws. The frog cannot change this file.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const FAMILIAR = 25, EASY = 50; // as in worker/src/friends.js
const LOVES_RAIN = new Set(['toad', 'snail', 'stranger']), SMALL_FRY = new Set(['mouse', 'toad', 'snail', 'robin', 'beetle', 'crab', 'hare']), FLIES = new Set(['robin', 'moth']);
export const flies = (kind) => FLIES.has(kind);
export const NONE = { still: 0, jolt: 0, hunch: 0, glad: 0, wary: 0, ease: 0 };
// o: { bond, frogD, frogMoving, heronD, clap: ms since the last thunder, wet, tempC }. gives each feeling from 0 to 1
export function feelOf(kind, o) {
  const still = SMALL_FRY.has(kind) && Number.isFinite(o.heronD) ? clamp((9 - o.heronD) / 3) : 0;
  const clap = o.clap >= 0 && o.clap < 9000 ? o.clap : Infinity, jolt = clap < 700 ? 1 : 0, shaken = clap < Infinity ? clamp(1 - clap / 9000) : 0, bond = o.bond || 0;
  const close = Number.isFinite(o.frogD) ? clamp((3.4 - o.frogD) / 1.6) : 0, wary = close * clamp((FAMILIAR - bond) / FAMILIAR) * (o.frogMoving ? 1 : 0.45), ease = (o.frogMoving ? 0.5 : 1) * close * clamp((bond - 15) / 40) * (1 - Math.max(still, shaken));
  const likes = LOVES_RAIN.has(kind), cold = Number.isFinite(o.tempC) ? clamp((6 - o.tempC) / 8) : 0;
  return { still, jolt, hunch: Math.max(shaken * 0.8, o.wet && !likes ? 0.8 : 0, cold * 0.7), glad: likes && o.wet && !still && !shaken ? 1 : 0, wary: wary * (1 - still), ease };
}
// what it is looking at: the heron before anything else, then whoever is coming or going, then now and then one of the others. Every one it can look at is given as { x, z }
export function watching(o, t) {
  const near = (p, r) => p && Math.hypot(p.x - o.x, p.z - o.z) < r;
  if (near(o.heron, 10)) return o.heron; if (o.leaving && near(o.frog, 6)) return o.frog; if (near(o.frog, 3.4) && o.frog.moving) return o.frog; if (near(o.quill, 4) && o.quill.moving) return o.quill;
  const turn = Math.floor(t / 5) % 4; return turn === 0 && near(o.frog, 5) ? o.frog : turn === 2 && near(o.quill, 5) ? o.quill : null;
}
// coming and going: it walks or flies in from a little way off, and looks round before it goes. gives how far off it is (0 there, 1 away), whether it is taking its leave, and how big it is drawn
export const ARRIVE = 9000, TURN = 5000, AWAY = 9000;
export function passage(v, now) { // slow: how many times longer it takes over it than most
  const k = v.slow || 1, inn = clamp((now - v.start) / (ARRIVE * k)), left = v.end - now, out = clamp(1 - left / (AWAY * k));
  return { off: Math.max(1 - inn, out), going: left < AWAY * k, leaving: left < AWAY * k + TURN && left >= AWAY * k - 3500, size: clamp(Math.min((now - v.start) / 1500, left / 1500)) };
}
// what draws Mizzle's own eyes while he is sitting about: the sky just after thunder, the heron, somebody small who has just come or is leaving, and Quill going by. Only when he is not busy with something
const FREE = new Set(['idle', 'wait', 'think', 'sitbench', 'listen', 'lookout', 'gaze']);
export function drawnTo(o, t) { // o: { x, z, use, clap, heron, quill, guests: [{ x, z, start, end }], now }. gives { x, z, up }, or null
  if (!FREE.has(o.use || 'idle')) return null; const d = (p) => (p ? Math.hypot(p.x - o.x, p.z - o.z) : Infinity);
  if (o.clap >= 700 && o.clap < 5000) return { up: 0.5 }; if (d(o.heron) < 14) return { ...o.heron, up: o.heron.up > 1 ? 0.45 : 0.15 };
  const g = (o.guests || []).filter((v) => d(v) < 7).sort((a, b) => d(a) - d(b))[0]; if (g && (o.now - g.start < 30000 || g.end - o.now < 16000 || Math.floor(t / 6) % 3 === 0)) return { ...g, up: g.flying ? 0.3 : -0.18 };
  return d(o.quill) < 8 && (o.quill.moving || Math.floor(t / 6) % 3 === 1) ? { ...o.quill, up: 0 } : null;
}
// his eyes go there first, and then the rest of him. at: from drawnTo, yaw: the way he faces
export function gazeAt(at, x, z, yaw) { if (!at) return null; if (at.x === undefined) return { x: 0, y: at.up, turn: 0 }; const a = Math.atan2(at.x - x, at.z - z) - yaw, w = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(w) > 2.4 ? null : { x: clamp(w, -0.55, 0.55), y: at.up, turn: clamp(w, -0.9, 0.9) }; }
