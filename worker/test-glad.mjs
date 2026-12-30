// A flame that he made himself after goes that came to nothing: he is glad of it, and it is told him once as what he did
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as B from './src/brain.js';
import { gladStep, gladLines } from './src/glad.js';
import { moodOf } from './src/scenes.js';
const T = 1798655600000, H = 3600_000, go = (h, what) => ({ t: T - h * H, intent: 'spin the peg in the notch with the bow to get a red point', what });
const m = (o = {}) => ({ ...B.emptyMind(T), nerves: { v: 34, why: ['x'] }, flames: [{ at: T - 50 * H, did: 'a' }, { at: T - 60_000, did: 'b' }], tries: [go(3, 'It smoked.'), go(2, 'It smoked.'), go(1, 'There was one red point.')], ...o }), sim = () => ({ ...life.initialState(T), t: T, strain: 34 });
test('proud, eased and told of it, once', () => {
  const r = gladStep(sim(), m(), T); assert.deepEqual(r.sim.felt.words, ['proud', 'delighted']); assert.ok(r.m.nerves.v < 15); assert.match(r.m.events.at(-1).text, /nothing 3 times/); assert.match(life.feelingShown({ ...r.sim, strain: r.m.nerves.v }), /proud and delighted/);
  assert.equal(gladStep(r.sim, r.m, T + 60_000).m, r.m); const l = gladLines(r.m, T).join(' '); assert.match(l, /yourself, with your own hands.*3 times.*first in 2 days/); assert.doesNotMatch(l, /should|must/);
  assert.match(JSON.stringify(B.buildPrompt(r.sim, r.m, T, 9, {})), /you made a real flame, yourself/);
});
test('an old flame, or one soon after another, is nothing new', () => {
  assert.deepEqual(gladLines(m({ flames: [{ at: T - 5 * H, did: 'a' }] }), T), []); const r = gladStep(sim(), m({ flames: [{ at: T - 2 * H }, { at: T - 60_000 }] , tries: [] }), T); assert.equal(r.sim.felt, sim().felt); const e = m({ flames: [] }), s = sim(); assert.equal(gladStep(s, e, T).m, e);
  assert.equal(moodOf('marked', 'he breathed on it, and a small flame stood up. It is hot.'), 'proud'); assert.equal(moodOf('marked', 'It smoked, and was gone.'), 'curious');
});
