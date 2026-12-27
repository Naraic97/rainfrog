// The owl. Some nights it comes over from the woods, sits in one of the trees for a while, and goes again. When, and in which tree, follows from the clock, so it is the same
// for everybody and for the island itself. (How it looks is in folk.js.) The frog cannot change this file.
import { K } from './widen.js?v=20261221zzzzzzzzzzzza';
import { TREES } from './trees.js?v=20261221zzzzzzzzzzzza';
import { rnd } from './life.js?v=20261221zzzzzzzzzzzza';
const MIN = 60_000, NIGHT = 6 * 60 * MIN, FLY = 16_000, HIGH = TREES.filter((t) => t.tall > 2 && !['hazel', 'willow'].includes(t.kind) && Math.hypot(t.x, t.z) < 17 * K);
export function owlAt(t, seed = 1337, gone = {}) {
  const n = Math.round(t / NIGHT); if (rnd(seed, n * MIN, 2201) > 0.62) return null; const start = n * NIGHT + (rnd(seed, n * MIN, 2202) * 90 - 50) * MIN, stay = (16 + rnd(seed, n * MIN, 2203) * 26) * MIN, end = start + stay; if (t < start || t > end) return null;
  const T = HIGH[Math.floor(rnd(seed, n * MIN, 2204) * HIGH.length)]; if (!T || (gone[T.id] || {}).down) return null; const a = Math.atan2(T.x, T.z) + 0.4, side = Math.atan2(-T.x, -T.z), perch = { x: T.x + Math.sin(side) * 0.42 * T.s, z: T.z + Math.cos(side) * 0.42 * T.s, up: T.tall * 0.62 }, far = { x: T.x + Math.sin(a) * 26, z: T.z + Math.cos(a) * 26, up: 9 };
  const k = Math.min(1, (t - start) / FLY, (end - t) / FLY), leaving = end - t < FLY, u = k * k * (3 - 2 * k); return { id: `o${n}`, start, end, tree: T.id, kind: T.kind, perched: k >= 1, k, leaving, yaw: k >= 1 ? side : leaving ? a : a + Math.PI, x: far.x + (perch.x - far.x) * u, z: far.z + (perch.z - far.z) * u, up: far.up + (perch.up - far.up) * u + Math.sin(u * Math.PI) * -1.1 };
}
