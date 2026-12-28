import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { coldWindow, roundTripSeconds, shortTripLines, warmthStep } from './src/warmth.js';

const now = 1798501279241;
const home = { ...life.initialState(now, 1337, ['mirror']), pos: { x: 6.2402756, z: -5.2017218 }, act: null, queue: [], weather: { kind: 'storm', tempC: -1, windKmh: 39 } };
test('a warm frog can distinguish a quick trip from a long exposure in the recorded storm', () => {
  const m = { warm: 65 }, w = coldWindow(home, m, now);
  assert.ok(w.minutes > 10 && w.minutes < 13);
  assert.ok(w.reserveMinutes > 7 && w.reserveMinutes < 9);
  const t = roundTripSeconds(home, home.pos, life.standAt('mirror'));
  assert.ok(t > 10 && t < 60);
  assert.ok(roundTripSeconds({ ...home, slow: 0.5 }, home.pos, life.standAt('mirror')) > t);
  const lines = shortTripLines(home, m, now).join(' ');
  assert.match(lines, /hand mirror: about \d+ seconds/);
  assert.match(lines, /not a possession you can pick up/);
  assert.match(lines, /roughly 7 minutes/);
  assert.match(lines, /storm or difficult ground/);
  assert.doesNotMatch(shortTripLines({ ...home, abilities: [] }, m, now).join(' '), /hand mirror/);
});

test('a shivering frog still gets the warning instead of suggestions for quick trips', () => {
  assert.equal(coldWindow(home, { warm: 34 }, now).reserveMinutes, 0);
  assert.match(shortTripLines(home, { warm: 34 }, now).join(' '), /little warmth to spare/);
  assert.doesNotMatch(shortTripLines(home, { warm: 34 }, now).join(' '), /Approximate walking time/);
  const p = life.standAt('mirror');
  const sim = { ...home, pos: { x: p.x, z: p.z }, queue: [], act: { kind: 'wait', start: now - 1000, end: now + 60000, segs: [{ k: 'do', use: 'wait', start: now-1000, end: now+60000, at: p }] } };
  const result = warmthStep(sim, { warm: 30, warmAt: now-60000, events: [] }, now);
  assert.equal(result.sim.queue[0].place, 'burrow');
});

test('estimates only cover ordinary short routes and present belongings', () => {
  assert.equal(roundTripSeconds(home, home.pos, life.PLACES.heath), null);
  assert.equal(roundTripSeconds(home, home.pos, life.PLACES.springs), null);
  const near = { x: 4, z: -1 };
  const m = { warm: 65, out: [{ ...near, id: 'o1', name: 'my flute', dear: true }, { ...near, id: 'o2', name: 'missing cup', gone: true }, { ...near, id: 'o3', name: 'wild leaf', wild: true }] };
  const lines = shortTripLines(home, m, now).join(' ');
  assert.match(lines, /my flute \[o1\]/);
  assert.doesNotMatch(lines, /missing cup|wild leaf/);
  assert.equal(coldWindow({ ...home, weather: { tempC: 15 } }, m, now), null);
});
