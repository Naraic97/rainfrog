// Pottering about he goes the way he looks: he does not slide back to where he began with his face to where he was going
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { facing } from '../docs/solid.js';
const T = 1798562141556, turn = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
test('ambling and looking about, he faces where he goes', () => {
  let moving = 0, wrong = 0;
  for (let seed = 1; seed <= 12; seed++) {
    let s = { ...life.initialState(T, seed), t: T, act: null, pos: { x: [2, 6, -4, 9][seed % 4], z: [4, -2, 6, 3][seed % 4] }, queue: [{ a: 'amble' }, { a: 'amble' }, { a: 'wander' }] }, was = null;
    for (let t = T; t < T + 120_000; t += 100) { if (t - s.t > 250) s = life.advance(s, t).state; const p = life.pose(s, t); if (was && p.mode === 'walk') { const v = Math.hypot(p.x - was.x, p.z - was.z) / 0.1; if (v > 0.12 && v < 6) { moving += 1; if (turn(Math.atan2(p.x - was.x, p.z - was.z) - p.yaw) > 1.2) wrong += 1; } } was = p; }
  }
  assert.ok(moving > 2000, `${moving}`); assert.ok(wrong / moving < 0.02, `${wrong} of ${moving}`);
});
test('moved by a changed plan he turns and steps; asleep, in water and hardly moving he is left as he is', () => {
  const p = { x: 0, z: -0.1, yaw: 0, mode: 'sit' }, o = facing({ x: 0, z: 0 }, p, 0.05); assert.equal(o.mode, 'walk'); assert.ok(turn(o.yaw - Math.PI) < 1e-6);
  for (const q of [{ sleeping: true }, { mode: 'swim' }, { sail: 'raft' }, { z: -0.01 }, { hunt: {} }]) assert.equal(facing({ x: 0, z: 0 }, { ...p, ...q }, 0.05), null);
});
