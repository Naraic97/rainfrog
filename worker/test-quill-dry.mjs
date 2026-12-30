// Quill is not found standing in the stream, and a long walk takes him about
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { wetGround } from '../docs/widen.js';
import { heightAt, STREAM, BROOKS, MARSH_POOLS } from '../docs/terrain.js';
import { DEEDS, begin } from './src/quillife.js';
const T = 1798642899038, H = 3600_000, home = { x: -7.49, z: -26.68 };
const trip = (x, z) => ({ kind: 'trip', where: 'marsh', x, z, start: T, end: T + 3 * H, mode: 'sniff', label: 'off on a long way round, further than usual' });
const spots = (D, hrs = 2.9) => { const l = []; for (let t = T; t < T + hrs * H; t += 45_000) l.push(life.quillAt(t, 1337, { home, doing: D })); return l; };
test('set down in the bed of the stream at the marsh, he stands beside it', () => {
  assert.ok(wetGround(1.58, 24.78)); const l = spots(trip(1.58, 24.78)); assert.ok(l.every((q) => q.doing === 'trip' && !wetGround(q.x, q.z)));
});
test('on a long walk he does not nose about on one spot for hours', () => {
  const l = spots(trip(1.58, 24.78)), far = Math.max(...l.map((a) => Math.max(...l.map((b) => Math.hypot(a.x - b.x, a.z - b.z))))); assert.ok(far > 5, `${far}`); assert.ok(new Set(l.map((q) => `${Math.round(q.x / 2)},${Math.round(q.z / 2)}`)).size >= 6);
  assert.ok(l.every((q) => Math.hypot(q.x - 1.58, q.z - 24.78) < 13));
});
test('wherever he goes, on all he does and in all he does between, he is on dry ground', () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, bad = [];
  for (const kind of Object.keys(DEEDS)) for (let i = 0; i < 25; i++) { let q; try { q = begin({ did: [], camp: null }, kind, { seed: 1337 }, T, rnd, null); } catch { continue; } const D = q.doing; if (!D || D.kind === 'swim' || !Number.isFinite(D.x)) continue; for (let t = D.start; t < Math.min(D.end, T + 2 * H); t += 9 * 60_000) { const p = life.quillAt(t, 1337, { home, doing: D }); if (wetGround(p.x, p.z)) bad.push(`${kind} ${D.where} ${p.x.toFixed(1)},${p.z.toFixed(1)}`); } }
  for (let t = T; t < T + 10 * 24 * H; t += 7 * 60_000) for (const h of [home, null]) { const p = life.quillAt(t, 1337, { home: h }); if (wetGround(p.x, p.z)) bad.push(`about ${p.label} ${p.x.toFixed(1)},${p.z.toFixed(1)}`); }
  assert.deepEqual([...new Set(bad)].slice(0, 10), []);
});
test('swimming, he is in the water', () => { const P = life.PLACES.pond, D = { ...trip(9.2 * 1.2, -8.6 * 1.2), kind: 'swim', where: 'pond' }; const q = life.quillAt(T + 60_000, 1337, { home, doing: D }); assert.ok(Math.hypot(q.x - D.x, q.z - D.z) < 0.01); });
test('what is called wet ground is where the water is drawn, and the beach is not the sea', () => {
  for (const p of [...STREAM, ...BROOKS.flat(), ...MARSH_POOLS]) assert.ok(wetGround(p.x, p.z), `${p.x} ${p.z}`); assert.ok(!wetGround(0, 0)); assert.ok(!wetGround(life.PLACES.shore.x, life.PLACES.shore.z));
  let r = 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, low = [];
  for (let i = 0; i < 160; i++) { const t0 = T + i * 7919000, D = begin({ did: [] }, 'trip', { seed: 1337 }, t0, rnd, null).doing; for (let t = D.start; t < D.end; t += 90_000) { const q = life.quillAt(t, 1337, { doing: D }); if (heightAt(q.x, q.z) < -0.3) low.push(`${D.where} ${q.x.toFixed(1)},${q.z.toFixed(1)}`); } }
  assert.deepEqual([...new Set(low)], []); // the tide never comes higher than that
});
