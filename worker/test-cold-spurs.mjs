// A chilly evening does not take his hands or his errands away from him: real cold still does
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as B from './src/brain.js';
import * as W from './src/warmth.js';
import { putOffLines, oldHand } from './src/putoff.js';
import { lastThoughts } from './src/settled.js';
import { wantsThought } from './src/interrupted.js';
const T = 1798653000000, MIN = 60_000, frost = { kind: 'snow', tempC: -1.7, windKmh: 25, rainMm: 1 }, lie = { a: 'stay', what: 'lie', minutes: 8, warmup: true };
const bed = life.homeSpot('bed'), said = 'My left hand is still tender, so I will not spin or strike tonight. I will try the fire again once my hand is cool and I am warmer. I miss Quill.';
const cut = (o = {}) => ({ id: 'i1', part: 'hand', kind: 'cut', side: 'left', deep: 0.05, worst: 0.2, at: T - 26 * 60 * MIN, dirt: 40, by: 'a sharp edge that slipped', ...o });
const home = (o = {}) => ({ ...life.initialState(T, 5), t: T, pos: { x: bed.x, z: bed.z }, weather: frost, act: { kind: 'stay', place: 'burrow', start: T - MIN, end: T + 7 * MIN, intent: lie, segs: [{ k: 'do', use: 'stay', what: 'lie', place: 'burrow', start: T - MIN, end: T + 7 * MIN, at: { x: bed.x, z: bed.z }, doing: 'lying still' }] }, queue: [lie, lie], ...o });
const mind = (o = {}) => ({ ...B.emptyMind(T), started: 1, warm: 38, warmAt: T - MIN, weather: frost, hurts: [cut()], thoughts: [1, 2, 3].map((i) => ({ at: T - i * 15 * MIN, text: said })), tries: [{ t: T - 2 * 60 * MIN, intent: 'to spin the peg in the notch' }], ...o });
test('what he means to do at home comes before lying there, and going out waits', () => {
  const play = { a: 'play', ms: 5000 }, out = { a: 'go', place: 'log' }, sit = { a: 'stay', what: 'sit' }, s = W.insideFirst(home({ queue: [lie, lie, play, sit, out] }));
  assert.deepEqual(s.queue, [play, sit, lie, lie, out]); assert.equal(s.act, null); const o = home({ queue: [lie, out, play] }); assert.equal(W.insideFirst(o), o);
  const r = W.warmthStep(home({ queue: [lie, play, out] }), mind({ warm: 36.5 }), T); assert.equal(r.sim.queue[0].a, 'play'); assert.ok(r.sim.queue.some((q) => q.warmup));
  const numb = W.warmthStep(home({ queue: [lie, play, out] }), mind({ warm: 20 }), T); assert.ok(numb.sim.queue[0].warmup, 'numb with cold he lies there');
});
test('he is told how the hand is and what he has put off, as it is, and not what to do', () => {
  const l = putOffLines(home(), mind(), T, 46).join(' '); assert.match(l, /closes and grips now.*skin is still tender.*3 of your thoughts/); assert.match(l, /until you were warmer in 3/); assert.match(l, /last thing you had a go at.*spin the peg/); assert.doesNotMatch(l, /\b(should|try|must|could|fire)\b/i);
  assert.deepEqual(putOffLines(home(), mind({ hurts: [cut({ deep: 0.3 })], thoughts: [] }), T, 46), []); assert.doesNotMatch(putOffLines(home(), mind({ hurts: [cut({ deep: 0.3 })] }), T, 46).join(' '), /closes and grips/); assert.doesNotMatch(putOffLines(home(), mind({ hurts: [cut({ dirt: 80 })] }), T, 46).join(' '), /closes and grips/);
  assert.deepEqual(putOffLines(home(), mind({ thoughts: [{ at: T - MIN, text: 'The snow is pretty.' }] }), T, 46), []); assert.deepEqual(putOffLines(home(), mind({ warm: 20, hurts: [] }), T, 46), []);
});
test('that work with his hands costs him warmth is not so, and he is told what it does take', () => {
  const heat = [{ at: T - MIN, text: 'The snow is pretty. Spinning now would cost me heat I cannot spare, so I will wait.' }], l = putOffLines(home(), mind({ thoughts: heat, hurts: [] }), T, 46).join(' ');
  assert.match(l, /never made you any colder.*arms tired/); assert.doesNotMatch(l, /0 of your|1 of your/); assert.deepEqual(putOffLines(home(), mind({ thoughts: [{ at: T, text: 'The door lets the warmth out and wastes heat.' }], hurts: [] }), T, 46), []);
  const still = W.warmthStep(home({ queue: [] }), mind(), T).m.warm, a = { kind: 'work', start: T - MIN, end: T + 7 * MIN, segs: [{ k: 'do', use: 'work', start: T - MIN, end: T + 7 * MIN, at: { x: bed.x, z: bed.z }, doing: 'spinning the peg' }] };
  assert.equal(W.warmthStep(home({ queue: [], act: a }), mind(), T).m.warm, still);
});
test('old worry about a hand that is well is not read back to him; a hand that is bad still is', () => {
  const now = lastThoughts(mind(), T).map((x) => x.text).join(' '); assert.doesNotMatch(now, /tender|my hand/); assert.match(now, /miss Quill/); assert.match(lastThoughts(mind({ hurts: [cut({ deep: 0.4 })] }), T).map((x) => x.text).join(' '), /still tender/);
  assert.equal(oldHand('Spinning now would cost me heat I cannot spare, so I will wait.', mind({ hurts: [], events: [] })), true);
  assert.equal(oldHand('I will not strike with my hand', mind({ hurts: [], events: [] })), false);
});
test('put off until he is warm, it comes back when he is as warm as the burrow makes him', () => {
  const m = mind({ warmFirst: T - 30 * MIN, warm: 41 }), s = home({ act: null, queue: [], warmTo: 40 }); assert.equal(wantsThought(s, m, T), true); assert.equal(wantsThought(s, { ...m, warm: 37 }, T), false); assert.equal(wantsThought({ ...s, warmTo: 58 }, m, T), false);
});
test('what he set out for he sees through; a stroll, company and passing the time he does not', () => {
  const s = home(), m = mind(), e = (q) => W.inEarnest(s, m, q); assert.ok(e({ a: 'use', place: 'shrine' })); assert.ok(e({ a: 'go', place: 'workshop', for: 'shave the pale stick' })); assert.ok(e({ a: 'go', place: 'shrine', for: 'see what was left there' }));
  assert.ok(!e({ a: 'use', place: 'hill' })); assert.ok(!e({ a: 'go', place: 'hill' })); assert.ok(!e({ a: 'go', place: 'log', for: 'sit with Quill' })); assert.ok(!e({ a: 'use', place: 'shrine', idle: true }));
});
