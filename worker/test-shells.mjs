// The shells of the cockles he eats: he keeps them in one counted pile.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as B from './src/brain.js';
import { shellStep, shellPile, takeSome, joinPiles, PER_DIG } from './src/shells.js';
import { roomOf } from './src/sewing.js';
import { kindOf } from '../docs/drawn.js';
import { worldStep } from './src/worldstep.js';
const T = Date.UTC(2026, 11, 30, 12), MIN = 60_000;
const digs = (sim, m, from, mins) => { for (let k = 0; k < mins; k++) { sim = life.advance(sim, from + k * MIN).state; m = shellStep(sim, m, from + k * MIN); } return { sim, m }; };
const beach = (o = {}) => { const P = life.PLACES.sands; return { ...life.initialState(T, 7), t: T, act: null, queue: [{ a: 'use', place: 'sands' }], pos: { x: P.x, z: P.z }, found: Object.keys(life.PLACES), weather: { kind: 'cloudy', tempC: 9, windKmh: 4 }, needs: { belly: 50, rest: 80, comfort: 90, curiosity: 80, social: 80 }, cooldowns: {}, ...o }; };
const eight = Array.from({ length: 10 }, (_, k) => ({ id: `p${k + 1}`, name: `a round thing ${k}`, at: T }));
test('a whole dig leaves its shells with him, once, and the next one makes the same pile bigger', () => {
  const a = digs(beach(), { ...B.emptyMind(T), pack: eight, packNext: 9 }, T, 14), p = a.m.pack.filter((i) => i.shells); assert.equal(p.length, 1); assert.equal(p[0].name, 'five cockle shells'); assert.equal(p[0].shells, PER_DIG); assert.ok(!a.m.dug); assert.ok(roomOf(a.m) >= a.m.pack.length, 'they fit though his pack was full');
  assert.equal(a.m.events.filter((e) => /empty shells/.test(e.label)).length, 1);
  const t = T + 90 * MIN, b = digs(beach({ t, pos: a.sim.pos }), a.m, t, 14), q = b.m.pack.filter((i) => i.shells); assert.equal(q.length, 1); assert.equal(q[0].name, 'ten cockle shells'); assert.match(b.m.events.at(-1).text, /ten of them/);
});
test('a dig broken off leaves as many as he had got to, and none for none', () => {
  let { sim, m } = digs(beach(), B.emptyMind(T), T, 5); m = shellStep({ ...sim, act: null }, m, T + 5 * MIN); const n = (m.pack.find((i) => i.shells) || {}).shells; assert.ok(n >= 1 && n < PER_DIG, `${n}`);
  assert.equal(shellStep({ ...sim, act: null }, B.emptyMind(T), T).pack?.length || 0, 0);
});
test('piles set down together are one pile, and a keepsake or one he has worked on is not lost in it', () => {
  const s = (n, o = {}) => ({ id: `s${n}`, ...shellPile(n), x: 1, z: 1, place: 'burrow', ...o }); const l = joinPiles([s(5), s(9), s(2, { made: true }), s(1, { dear: { why: 'x' } })]);
  assert.deepEqual(l.map((i) => i.shells), [14, 2, 1]); assert.equal(l[0].name, '14 cockle shells');
  const m = shellStep({ act: null }, { ...B.emptyMind(T), out: [s(5), { ...s(6), x: 9 }], workshop: { items: [{ ...s(3), where: 'shelf' }, { ...s(4), where: 'shelf' }] } }, T); assert.equal(m.out.length, 2); assert.equal(m.workshop.items[0].shells, 7);
});
test('he takes off the pile what he says, and the rest is left', () => {
  const i = { id: 'p1', ...shellPile(12) }, k = (s) => { const t = takeSome(i, s, 'p2', T); return t && [t.rest.shells, t.one.shells, t.one.name]; };
  assert.deepEqual(k('scrape the reed with the shell'), [11, 1, 'a cockle shell']); assert.deepEqual(k('knock two shells together'), [10, 2, 'two cockle shells']); assert.equal(k('put all the shells in the fire'), null);
});
test('a go that uses one up takes one, and what is not used goes back', async () => {
  const says = (used) => async () => { const b = { content: [{ type: 'text', text: JSON.stringify({ what_happens: 'It scraped along and left a pale line.', used_up: used, worn: [], new_items: [], changes: [], effect: {}, catch: '', high: false, got: false }) }], stop_reason: 'end_turn' }; return new Response(JSON.stringify(b), { status: 200 }); };
  const sim = beach({ queue: [], pos: { x: life.HOME.x, z: life.HOME.z } }), m = { ...B.emptyMind(T), pack: [{ id: 'p1', at: T, uses: 0, wet: 10, ...shellPile(8) }, { id: 'p2', name: 'a dry reed stem', at: T, wet: 10 }], packNext: 3, weather: sim.weather }, go = async (used) => shellStep(sim, (await B.resolveTry(sim, m, { ids: ['p1', 'p2'], intent: 'to crush a cockle shell to bits on the reed and see' }, T, { ANTHROPIC_API_KEY: 'x', CLAUDE_FAST_MODEL: 'm' }, {}, says(used))).m, T);
  assert.equal((await go(['p3'])).pack.filter((i) => i.shells).reduce((a, i) => a + i.shells, 0), 7); const kept = (await go([])).pack.filter((i) => i.shells); assert.equal(kept.reduce((a, i) => a + i.shells, 0), 8); assert.equal(kept.length, 1);
});
test('the page draws them, and a whole turn of the world runs with them', () => {
  for (const n of ['a cockle shell', 'five cockle shells', '34 cockle shells']) assert.equal(kindOf(n), 'cockles'); assert.notEqual(kindOf('a big curled sea shell'), 'cockles');
  const r = worldStep(beach(), { ...B.emptyMind(T), started: T - 1e9, pack: [{ id: 'p1', at: T, ...shellPile(6) }], packNext: 2, weather: beach().weather }, T + MIN, { rnd: () => 0.5 }); assert.deepEqual(r.m.faults || {}, {}); assert.equal(r.m.pack.find((i) => i.shells).shells, 6);
});
test('with a full pack he can take one off the pile, and nothing falls out of the pack for it', () => {
  const t = takeSome({ id: 's1', ...shellPile(6) }, 'crush a shell', 's2', T), m = { pack: [...eight, t.rest, t.one] }; assert.ok(roomOf(m) >= m.pack.length); assert.equal(roomOf({ pack: eight }), 10);
});
