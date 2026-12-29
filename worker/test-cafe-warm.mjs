import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as W from './src/warmth.js';
import { padLines } from './src/croakpad.js';
const T = Date.parse('2026-12-29T09:00:00Z'), snow = { kind: 'snow', tempC: 1, windKmh: 25, rainMm: 0 };
const at = (p) => ({ ...life.initialState(T, 1337), t: T, abilities: ['cafe', 'library'], pos: { x: p.x, z: p.z }, act: null, queue: [], weather: snow }), m0 = (x) => ({ ...brain.emptyMind(T), warm: 42, warmAt: T, ...x });
const after = (p, h, m = m0()) => { for (let k = 1; k <= h * 12; k++) m = W.warmthStep({ ...at(p), t: T + k * 3e5 }, m, T + k * 3e5).m; return m; };
test('in the cafe he warms up a little, and out in the snow he does not', () => {
  const inside = after(life.CAFE.pc, 0.5), out = after({ x: 0, z: 8 }, 0.5); assert.ok(inside.warm > 48 && inside.warm < 60, String(inside.warm)); assert.ok(inside.warming); assert.ok(out.warm < 40, String(out.warm)); assert.ok(inside.feltAt.cafe);
  assert.ok(W.cafeWarmth(18) === 18, 'no hotter on a warm day'); assert.match(W.warmthLines(at(life.CAFE.pc), after(life.CAFE.pc, 0.1), T + 36e4).join(' '), /little warmth in the cafe/);
});
test('in the cold the cafe is among the short trips he is told of', () => {
  const l = (m) => W.shortTripLines(at(life.PLACES.burrow), m, T).join(' '); assert.match(l(m0({ warm: 62 })), /the internet cafe: about [^;]*the lamps are lit/); assert.match(l(m0({ warm: 62, feltAt: { cafe: { at: T - 1e6, f: 5 } } })), /a little warm inside/);
});
test('he knows how long his new notes have waited', () => { assert.match(padLines(m0({ notesWaiting: { at: T - 9 * 36e5, text: '- a' } }), T).join(' '), /in your head for about 9 hours/); assert.doesNotMatch(padLines(m0({ notesWaiting: { at: T - 6e5, text: '- a' } }), T).join(' '), /hours/); });
