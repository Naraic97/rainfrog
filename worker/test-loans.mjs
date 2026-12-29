import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as L from './src/loans.js';
import { bookStep, readEnd } from './src/bookshelf.js';
import { quietStep } from './src/quiet.js';
import { casePublic } from './src/bookcase.js';
const T = Date.parse('2027-06-01T03:00:00Z'), nook = life.CAFE.nook, home = life.PLACES.burrow;
const at = (p, t = T) => ({ ...life.initialState(t, 1337), t, abilities: ['cafe', 'library'], pos: { x: p.x, z: p.z }, act: null, queue: [], needs: { belly: 85, rest: 85, comfort: 85, curiosity: 60, social: 80 } });
const blank = (x = {}) => ({ ...brain.emptyMind(T), started: T - 1e8, warm: 70, ...x });
const loan = { id: 'p5', name: 'a book called Robinson Crusoe', note: 'x', at: T, uses: 0, loan: { at: T } };
// the island goes on for a while, with only what has to do with his books
const run = (sim, m, mins, stop = () => false) => { let t = sim.t; const end = t + mins * 60_000; for (; t < end && !stop(sim, m); t += 5000) { const r = life.advance(sim, t); sim = r.state || r; ({ sim, m } = quietStep(sim, m, t)); m = L.loanStep(sim, m, t); } return { sim, m, t }; };
test('which words mean reading at home', () => {
  for (const s of ['reading my book', 'to read', 'read the borrowed book while it rains', 'sit and read', 'curl up with my book', 'read on in Robinson Crusoe']) assert.equal(life.stayKind(s), 'book', s);
  for (const [s, k] of [['thinking about what I read', 'think'], ['listen to the rain', 'door'], ['lie down', 'lie'], ['sort my pack', 'pack'], ['think over the book', 'think'], ['watch the rain from the doorway', 'door']]) assert.equal(life.stayKind(s), k, s);
});
test('he can borrow one in the cafe, or when it is foul out, and never two', () => {
  assert.equal(L.section(at(nook), blank(), T).length, 2); assert.equal(L.section(at({ x: 0, z: 8 }), blank({ weather: { kind: 'partly', tempC: 14, windKmh: 5 } }), T).length, 0); assert.equal(L.section(at(home), blank({ weather: { kind: 'storm', tempC: 8, windKmh: 50 } }), T).length, 2);
  assert.match(L.section(at(home), blank({ pack: [loan] }), T)[0], /back/); assert.deepEqual(L.read('back'), { back: true }); assert.deepEqual(L.read('"Walden"'), { title: 'Walden' }); assert.equal(L.read('none'), null);
  assert.match(L.mean(at(nook), blank(), { title: 'Moby Dick' }, T).problem, /no book called/); assert.match(L.mean(at(nook), blank({ pack: [loan] }), { title: 'Robinson Crusoe' }, T).problem, /already/);
});
test('he takes it down himself, has it with him, and gives it back or changes it', () => {
  let r = L.mean(at(nook), blank(), { title: 'Robinson Crusoe' }, T); assert.equal(L.loanOf(r.m), null); r = run(r.sim, r.m, 20, (s, m) => !m.loanRun);
  assert.equal(r.m.pack.length, 1); assert.match(r.m.pack[0].name, /Robinson Crusoe/); assert.equal(casePublic(r.m).length, 0, 'it is not one of his own'); assert.equal(L.loanPublic(r.m).title, 'Robinson Crusoe');
  let c = L.mean({ ...r.sim, act: null, queue: [], pos: { x: nook.x, z: nook.z } }, r.m, { title: 'Walden' }, r.t); c = run({ ...c.sim, t: r.t }, c.m, 20, (s, m) => !m.loanRun); assert.deepEqual(c.m.pack.map((i) => i.name), ['a book called Walden']);
  // left in the burrow, it is fetched from there first
  const { loan: l, ...rest } = loan, m = blank({ out: [{ ...rest, loan: l, place: 'burrow', x: home.x, z: home.z, y: 0.1 }] }); let b = L.mean(at(home), m, { back: true }, T); b = run(b.sim, b.m, 40, (s, x) => !x.loanRun); assert.equal(L.loanOf(b.m), null); assert.equal((b.m.out || []).length + b.m.pack.length, 0); assert.match(b.m.events.at(-1).label, /took .* back to the bookcase/);
});
test('one of his own goes home from his piles, and back onto them', () => {
  const own = { id: 'p1', name: 'a book called The Book of Camp-Lore and Woodcraft', note: 'x', at: T, uses: 0, place: 'nook', at2: 'on the bookcase in the reading nook', x: life.CAFE.w(2.68, 0.85).x, z: life.CAFE.w(2.68, 0.85).z, up: 1.6 };
  let r = L.mean(at(nook), blank({ out: [own] }), { title: 'The Book of Camp-Lore and Woodcraft' }, T); r = run(r.sim, r.m, 20, (s, m) => !m.loanRun); assert.equal(r.m.out.length, 0); assert.equal(r.m.pack[0].loan.own, true); assert.equal(casePublic(r.m)[0].home, true);
  const b = L.giveBack(r.m, r.t); assert.equal(b.pack.length, 0); assert.equal(b.out[0].place, 'nook'); assert.equal(b.out[0].loan, undefined);
});
test('he reads it in the burrow as he does in the nook, turns the page, and it stays with him', async () => {
  let sim = at(home), m = blank({ pack: [loan], pendingLookup: { topic: 'wikipedia: moss', at: T }, weather: { kind: 'storm', tempC: 6, windKmh: 45 } }); ({ sim, m } = quietStep(sim, m, T)); assert.match(sim.indoors.book, /Robinson/);
  sim = { ...sim, queue: [{ a: 'stay', what: 'book', said: 'reading my book' }] }; const r = run(sim, m, 3, (s) => L.readsAtHome(s, s.t + 5000)); sim = r.sim; m = r.m; const t = r.t + 10_000, p = life.pose(sim, t);
  assert.equal(p.mode, 'readbook'); assert.ok(life.inHome(p)); assert.match(p.label, /reading “Robinson Crusoe” at home in the burrow/);
  let asked = null; m = await brain.browseStep(sim, m, t, async (topic) => { asked = topic; return { title: 'Robinson Crusoe, by Daniel Defoe', extract: 'I was born in the year 1632. '.repeat(30), book: { id: '521', title: 'Robinson Crusoe', next: 5000, done: false, far: 1 } }; });
  assert.equal(asked, 'library: Robinson Crusoe'); assert.equal(m.pendingLookup.topic, 'wikipedia: moss'); assert.match(m.events.at(-1).label, /at home in the burrow/); assert.equal(m.pack.length, 1);
  assert.deepEqual(bookStep({ ...sim, queue: [{ a: 'use', place: 'nook' }] }, m, t).sim.queue, [{ a: 'use', place: 'nook' }]);
  const seg = sim.act.segs.at(-1), late = seg.end - 30_000; const e = await readEnd(sim, { ...m, browsing: { ...m.browsing, at: t } }, late, { GEMINI_API_KEY: 'k' }, async (sys) => { assert.match([].concat(sys).join(' '), /at home in his burrow/); return { text: 'SO FAR: A man goes to sea.\nKEEP: he was born in 1632\nWONDER: none\nFEEL: I like him.\nON: yes' }; }, (l, x) => [...(l || []), x]);
  assert.ok(e.sim.act.segs.at(-1).end > seg.end, 'he reads on'); assert.equal(e.m.browsing.turn, true);
});
test('with no book at home there is nothing to open, and a finished one goes back when he next sits in the nook', () => {
  assert.notEqual(life.stayPlan({ ...at(home), indoors: { pack: [] } }, 'book').what, 'book');
  const sim = { ...at(nook), act: { kind: 'use', start: T, end: T + 48e4, segs: [{ k: 'do', use: 'readbook', place: 'nook', start: T, end: T + 48e4, at: { x: nook.x, z: nook.z } }] } }, m = L.loanStep(sim, blank({ pack: [loan], reading: { 521: { title: 'Robinson Crusoe', done: true, at: T - 1 } } }), T + 5000); assert.equal(m.pack.length, 0);
});
test('through a whole thought', async () => {
  const env = { GEMINI_API_KEY: 'k', GEMINI_BASE_URL: 'http://gemini.test', FAST_MODELS: 'test', THINK_EVERY_MIN: '12', MAX_THINKS_PER_DAY: '5' }, before = globalThis.fetch; let asked = '';
  globalThis.fetch = async (u, o) => { asked += String((o && o.body) || ''); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '=== THOUGHT ===\nIt is wild out. I want a book at home.\n=== PLAN ===\nstay in: reading my book\n=== BORROW ===\nWalden\n=== END ===' }] } }] }), { status: 200 }); };
  try { const r = await brain.think(at(nook), blank(), T, 3, {}, env); assert.match(asked, /=== BORROW ===/); assert.equal(r.m.loanRun.id, '205'); assert.match(r.sim.queue[0].doing, /borrow/); assert.equal(r.sim.queue[1].what, 'book'); assert.equal(brain.publicState(r.sim, r.m, T).loan, null); } finally { globalThis.fetch = before; }
});
