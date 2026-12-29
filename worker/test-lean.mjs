import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as wk from './src/workshop.js';
import { toMind, placeLooks, bookInMind, pagesInMind, radioInMind, stepsInMind, dreamInMind } from './src/tomind.js';
import { waits, spentOn, budgetsFrom, unasked, longer } from './src/budget.js';
import { keptFor } from './src/tokens.js';

const now = Date.parse('2026-12-28T12:00:00Z'), MIN = 60_000, H = 3600_000;
const simAt = (id, more = {}) => ({ ...life.initialState(now, 1337), pos: { x: life.PLACES[id].x, z: life.PLACES[id].z }, act: null, queue: [], needs: { belly: 80, rest: 80, social: 60 }, ...more });
const thinks = (...t) => t.map((text, i) => ({ at: now - (t.length - i) * 10 * MIN, text }));

test('a place is told in full when he is near it, bound for it or thinking of it, and by name and first look otherwise', () => {
  const ids = ['heath', 'lake', 'marsh', 'shore'], m = { ...brain.emptyMind(now), thoughts: thinks('My belly is round.', 'I like it here.') }, sim = simAt('burrow');
  const far = placeLooks(ids, toMind(sim, m, now));
  for (const id of ids) { assert.ok(far.get(id).length > 10); assert.ok(life.PLACES[id].look.startsWith(far.get(id))); }
  assert.ok(far.get('heath').length < life.PLACES.heath.look.length);
  assert.equal(placeLooks(ids, toMind(simAt('heath'), m, now)).get('heath'), life.PLACES.heath.look);
  assert.equal(placeLooks(ids, toMind(simAt('burrow', { queue: [{ a: 'go', place: 'lake' }] }), m, now)).get('lake'), life.PLACES.lake.look);
  assert.equal(placeLooks(ids, toMind(sim, { ...m, thoughts: thinks('x', 'I want the small dark berries.') }, now)).get('heath'), life.PLACES.heath.look);
  assert.equal(placeLooks(ids, null).get('heath'), life.PLACES.heath.look);
});
test('books, pages, the radio, dreams and older projects come in full when they matter and are never lost', () => {
  const m = { ...brain.emptyMind(now), thoughts: thinks('My belly is round.', 'I like it here.') }, mind = toMind(simAt('burrow'), m, now), fire = toMind(simAt('burrow'), { ...m, thoughts: thinks('x', 'Damp stone can burst when heated in a fire.') }, now);
  const r = { title: 'Camp-Lore', at: now - 9 * H, soFar: 'It is about fires.', kept: ['A damp stone can burst when heated', 'Three smokes mean danger'] };
  assert.equal(bookInMind(r, m, now, mind).full, false); assert.deepEqual(bookInMind(r, m, now, fire).kept, ['A damp stone can burst when heated']);
  assert.equal(bookInMind(r, m, now, toMind(simAt('nook'), m, now)).full, true); assert.equal(bookInMind({ ...r, at: now - H }, m, now, mind).full, true);
  const R = Array.from({ length: 40 }, (_, i) => ({ title: i === 3 ? 'Heated stones' : `Page ${i}` })), P = pagesInMind(R, fire);
  assert.ok(P.told.some((x) => x.title === 'Heated stones')); assert.equal(P.told.length + P.more, 40); assert.equal(pagesInMind(R, toMind(simAt('cafe'), m, now)).more, 0);
  assert.equal(radioInMind(mind), false); assert.equal(radioInMind(toMind(simAt('workshop'), m, now)), true); assert.equal(radioInMind(toMind(simAt('burrow'), { ...m, gifts: [{ text: 'try the radio' }] }, now)), true);
  assert.equal(dreamInMind({ at: now - H, text: 'flint' }, now, mind), true); assert.equal(dreamInMind({ at: now - 6 * H, text: 'flint' }, now, mind), false);
  const S = [1, 2, 3, 4, 5].map((n) => ({ did: `go ${n}`, at: n, ...(n === 2 ? { made: ['a peg'] } : {}) })), p = { name: 'a house for Quill', why: '' };
  assert.deepEqual(stepsInMind(p, 'quiet', S, mind).map((s) => s.at), [2, 4, 5]); assert.equal(stepsInMind(p, 'keen', S, mind).length, 5);
});
const cfg = { maxPerDay: 120, idleEvery: 8, quietMax: 20 };
test('saying the same thing twice with nothing happening, he lets it be for a while, and never past the most', () => {
  const same = 'The wind presses at the hedge and I listen to the grey rain on the stones.', m = { ...brain.emptyMind(now), warm: 70, water: 70, nextThinkAt: 0, thoughts: thinks(same, same), events: [] }, sim = simAt('burrow'); // last thought 10 minutes ago
  assert.equal(brain.shouldThink(sim, m, now, cfg), false);
  assert.equal(brain.shouldThink(sim, m, now, { ...cfg, quietMax: undefined }), true);
  assert.equal(brain.shouldThink(sim, m, now, { ...cfg, quietMax: '0' }), true, 'turned off');
  assert.equal(brain.shouldThink(sim, m, now, { ...cfg, quietMax: '15' }), false); assert.equal(brain.shouldThink(sim, m, now + 6 * MIN, { ...cfg, quietMax: '15' }), true);
  assert.equal(brain.shouldThink(sim, m, now + 11 * MIN, cfg), true);
  const go = (patch, s = sim) => brain.shouldThink(s, { ...m, ...patch }, now, cfg);
  assert.equal(go({ gifts: [{ id: 'g', at: now, text: 'hello' }] }), true, 'a note');
  assert.equal(go({ events: [{ t: now - MIN, kind: 'found', label: 'found a shell' }] }), true, 'something found');
  assert.equal(go({ events: [{ t: now - MIN, kind: 'weather', label: 'it began to rain' }] }), true, 'the weather');
  assert.equal(go({ warm: 40 }), true, 'cold'); assert.equal(go({}, { ...sim, needs: { ...sim.needs, belly: 20 } }), true, 'hungry');
  assert.equal(go({ thoughts: thinks(same, 'Quill has never told me where he sleeps in winter.') }), true, 'a new thought');
});
test('allowances are worked out from what was used, hold back only what can wait, and can be set or turned off', () => {
  const day = '2026-12-28', h = { tokens: { [day]: { 'drawing|claude-sonnet-5-6': { n: 10, i: 50_000, o: 25_000 }, 'thought|claude-haiku-5-5': { n: 50, i: 1_000_000, o: 60_000, r: 500_000 } } } };
  const s = spentOn(h, {}, now); assert.ok(Math.abs(s.drawings - 0.35) < 1e-9); assert.ok(Math.abs(s.thoughts - 0.085) < 1e-9);
  assert.deepEqual(waits(h, {}, now), { drawings: true, bench: false, quill: false, thoughts: false });
  assert.deepEqual(waits(h, { DAILY_BUDGETS: '{"day":0.1}' }, now), { drawings: true, bench: true, quill: true, thoughts: true });
  assert.equal(waits(h, { DAILY_BUDGETS: '{"drawings":0}' }, now).drawings, false); assert.deepEqual(budgetsFrom({ DAILY_BUDGETS: 'nonsense' }), budgetsFrom({}));
  assert.equal(waits(h, {}, now + 24 * H).drawings, false); assert.equal(waits({}, {}, now).drawings, false);
  assert.equal(unasked({ ANTHROPIC_API_KEY: 'x', A: 1 }).ANTHROPIC_API_KEY, undefined); assert.equal(longer('8', 4), '16'); assert.equal(longer(undefined, 4), '8');
});
test('a drawing that has to wait is not counted as a failed go, and is drawn when there is room again', async () => {
  const item = { id: 'n1', name: 'an odd knotted thing', note: 'never seen before', from: 'made', where: 'shelf', at: 1, looked: 0 }, m = { ...brain.emptyMind(now), workshop: { items: [item], history: [], nextId: 2 } };
  const no = () => { throw new Error('asked'); }; assert.equal(await wk.modelStep(m, now, unasked({ ANTHROPIC_API_KEY: 'x' }), no), m);
});
test('the bench goes by habit when all on it has been gone over, and new, wished-for or given things are still thought about', async () => {
  const W = life.PLACES.workshop, sim = { ...simAt('workshop'), act: { start: now - 1000, end: now + 600_000, segs: [{ k: 'do', start: now - 1000, end: now + 600_000, use: 'workbench', place: 'workshop', at: { x: W.x, z: W.z } }] } };
  const it = (id, name, more = {}) => ({ id, name, note: '', from: 'made', where: 'bench', at: 1, looked: 3, ignored: 0, ...more }), m = { ...brain.emptyMind(now), thoughts: thinks('The rain is loud.', 'I want a drum.') };
  const w = (...items) => ({ ...m, workshop: { items, history: [], nextId: 9 } }); let asked = 0; const says = async () => { asked++; return { ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: 'text', text: 'ACTION: nothing\nITEM: none' }] }) }; };
  const env = { ANTHROPIC_API_KEY: 'x' }, a = await wk.workshopStep(sim, w(it('n1', 'a worn peg'), it('n2', 'a flat slate', { at: 5 })), now, env, says);
  assert.equal(asked, 0); assert.equal(a.workshop.items.find((i) => i.id === 'n1').where, 'shelf'); assert.equal(a.workshop.items.find((i) => i.id === 'n2').where, 'bench');
  for (const x of [it('n1', 'a new thing', { looked: 0 }), it('n1', 'a little drum'), it('n1', 'a worn peg', { from: 'quill' })]) { asked = 0; await wk.workshopStep(sim, w(x), now, env, says); assert.equal(asked, 1, x.name); }
  asked = 0; const b = await wk.workshopStep(sim, w(it('n1', 'a new thing', { looked: 0 })), now, env, says, true); assert.equal(asked, 0); assert.equal(b.workshop.items[0].where, 'bench'); assert.equal(b.workshopNow.done, true);
});
test('what seldom changes is remembered as a second piece, and all of the asking is still there', () => {
  const k = keptFor('AABBCC', 'AA', 'AABB'); assert.equal(k.map((x) => x.text).join(''), 'AABBCC'); assert.deepEqual(k.map((x) => !!x.cache_control), [true, true, false]);
  assert.equal(keptFor('AABBCC', 'AA', 'XX').length, 2); assert.equal(keptFor('AABBCC', 'AA').length, 2); assert.equal(keptFor('AABBCC', null), 'AABBCC');
  const x = brain.buildPrompt(simAt('burrow'), brain.emptyMind(now), now, 1, {}, {}); assert.ok(x.mostly.startsWith(x.steady) && x.system.startsWith(x.mostly));
});
test('through a whole step of the server: with the drawing allowance spent no drawing is asked for, and with room it is', async () => {
  const { Frog } = await import('./src/index.js'); const old = globalThis.fetch, day = new Date().toISOString().slice(0, 10);
  const go = async (o) => {
    const box = new Map(), storage = { get: async (k) => (Array.isArray(k) ? new Map(k.filter((x) => box.has(x)).map((x) => [x, box.get(x)])) : structuredClone(box.get(k))), put: async (k, v) => { if (typeof k === 'object') for (const [a, b] of Object.entries(k)) box.set(a, b); else box.set(k, structuredClone(v)); }, delete: async (k) => box.delete(k), list: async () => new Map(), getAlarm: async () => 1, setAlarm: async () => {} };
    let drawn = 0; globalThis.fetch = async (u, q) => { if (/v1\/messages/.test(String(u))) { if (/sonnet/.test(JSON.parse(q.body).model)) drawn++; return new Response(JSON.stringify({ content: [], usage: {} })); } return new Response('null', { status: 404 }); };
    const f = new Frog({ storage }, { ANTHROPIC_API_KEY: 'x', PAGES_BASE: 'https://pages.test/x' }); await f.step(false); const m = box.get('mind'); assert.ok(m);
    box.set('mind', { ...m, handDesignAt: 0, modelAt: 0, ownDesignAt: 0, workshop: { ...(m.workshop || { history: [], nextId: 9 }), items: [{ id: 'n900', name: 'an odd knotted thing', note: 'never seen before', from: 'made', where: 'shelf', at: 1, looked: 0, ignored: 0 }] }, health: { ...(m.health || {}), day, tokens: { [day]: { 'drawing|claude-sonnet-5-6': { n: 9, i: 0, o, c: 0 } } } } });
    await f.step(true); return { drawn, m: box.get('mind') };
  };
  try { const a = await go(100_000), b = await go(100); assert.equal(a.drawn, 0); assert.ok(a.m.health.gauge[day].held.drawings > 0); assert.ok(b.drawn > 0); assert.ok(!a.m.workshop.items.find((i) => i.id === 'n900').modelTries); }
  finally { globalThis.fetch = old; }
});
