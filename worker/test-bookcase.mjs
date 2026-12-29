import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as C from './src/bookcase.js';
import { ARRIVALS } from './src/arrivals.js';
import { freeTop, shelves } from './src/bookshelf.js';
import { SORTS, NIGHT_BOOKS, GIFT_BOOKS, sortOf } from '../engine/books.mjs';
const T = Date.parse('2027-06-01T03:00:00Z'), nook = life.CAFE.nook;
const mindWith = (n, read) => { let m = { ...brain.emptyMind(T), out: [] }; ['rocks', 'clay', 'alice', 'willows', 'knots', 'farm', 'fungi', 'insects', 'weather'].slice(0, n).map((id) => ARRIVALS.find((a) => a.id === id)).forEach((a, k) => { m = { ...m, out: [...m.out, { id: `p${k + 1}`, name: a.name, note: a.note, at: T - 1e9 + k, place: 'nook', at2: 'on the bookcase in the reading nook', ...freeTop(m, a.name) }] }; }); const ids = C.casePublic(m).map((b) => b.id); return { ...m, reading: Object.fromEntries(ids.slice(0, read).map((id) => [id, { title: 'x', at: T - 1e6, far: 5 }])) }; };
const at = (p) => ({ ...life.initialState(T, 1337), abilities: ['cafe', 'library'], pos: { x: p.x, z: p.z }, act: null, queue: [], needs: { belly: 80, rest: 80, comfort: 80, curiosity: 60, social: 70 } });
test('every book has one sort', () => {
  const all = Object.values(SORTS).flat(); assert.equal(new Set(all).size, all.length);
  for (const b of [...NIGHT_BOOKS, ...GIFT_BOOKS]) assert.notEqual(sortOf(b.id), 'Other books', b.title);
});
test('he can put his books in order only when he has a good many, knows some, and is beside them', () => {
  const ask = (n, r, p) => C.section(at(p), mindWith(n, r), T).length > 0;
  assert.ok(ask(9, 5, nook)); assert.ok(!ask(5, 5, nook)); assert.ok(!ask(9, 2, nook)); assert.ok(!ask(9, 5, life.PLACES.radio));
});
test('he goes to the bookcase, and they stand as he meant, under his own names', () => {
  const m0 = mindWith(9, 5), want = C.read('name | book; book\nstones and mud | Common Rocks and Minerals; the natural history of clay\nfor laughing | Alice\'s Adventures in Wonderland; no such book'); assert.equal(want.length, 2);
  let { sim, m, problem } = C.mean(at(nook), m0, want, T); assert.equal(problem, undefined); let done = 0;
  for (let t = T; t < T + 15 * 60_000 && !done; t += 5000) { sim = life.advance ? life.advance(sim, t, {}).state || sim : sim; m = C.caseStep(sim, m, t); if (m.caseNames) done = t; }
  assert.ok(done > T + 60_000, 'it takes him a while'); assert.equal(m.out.length, 9); assert.equal(m.caseRun, null);
  const B = C.casePublic(m), of = (p) => B.filter((b) => b.pile === p).map((b) => b.title).sort(); assert.ok(of('stones and mud').includes('Common Rocks and Minerals') && of('stones and mud').includes('The Natural History of Clay')); assert.ok(of('for laughing').includes("Alice's Adventures in Wonderland"));
  assert.deepEqual(shelves(m.out).filter((l) => l.length).map((l) => l.length).sort(), [1, 2, 6]); assert.ok(B.every((b) => b.shelf >= 0 && b.n >= 0)); assert.match(C.caseLine(m)[0], /"stones and mud"/); assert.match(m.events.at(-1).label, /^put his books in order/);
  assert.match(C.mean(at(nook), m0, [{ name: 'x', books: ['zebra tales'] }], T).problem, /none of those/);
});
test('through a whole thought: he is offered it, says how, and gets up to do it', async () => {
  const sim = { ...at(nook), t: T }, m = { ...mindWith(9, 5), started: T - 1e8 }, env = { GEMINI_API_KEY: 'k', GEMINI_BASE_URL: 'http://gemini.test', FAST_MODELS: 'test', THINK_EVERY_MIN: '12', MAX_THINKS_PER_DAY: '5' }, before = globalThis.fetch; let asked = '';
  globalThis.fetch = async (u, o) => { asked += String((o && o.body) || ''); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '=== THOUGHT ===\nMy books are all in a heap.\n=== PLAN ===\nwait 1\n=== BOOKCASE ===\nstones and mud | Common Rocks and Minerals; The Natural History of Clay\n=== END ===' }] } }] }), { status: 200 }); };
  try { const r = await brain.think(sim, m, T, 3, {}, env); assert.match(asked, /=== BOOKCASE ===/); assert.ok(r.m.caseRun, JSON.stringify(r.m.lastError || null)); assert.ok(r.sim.queue.some((q) => q.doing === 'putting his books in order on the shelves')); assert.equal(brain.publicState(r.sim, r.m, T).bookcase.length, 9); } finally { globalThis.fetch = before; }
});
test('the page is told how far he is with each book and what he kept, for his own and the cafe\'s', () => {
  const m = mindWith(3, 0), id = C.casePublic(m)[0].id; const full = { ...m, reading: { [id]: { title: 'x', at: T, far: 40, kept: ['a', 'b', 'c', 'd', 'e', 'f'], feel: 'I like it.', wonder: null }, 15077: { title: 'Jeremy', at: T, done: true, kept: ['the pike'] } } };
  const b = C.casePublic(full).find((x) => x.id === id); assert.equal(b.far, 40); assert.deepEqual(b.kept, ['b', 'c', 'd', 'e', 'f']); assert.equal(b.feel, 'I like it.'); assert.ok(!('kept' in C.casePublic(full)[1]));
  const c = C.cafePublic(full); assert.equal(c.length, 15); assert.ok(!c.some((x) => /Willows/.test(x.title)), 'it is not shown twice'); assert.equal(c.find((x) => x.id === '15077').far, 100); assert.deepEqual(brain.publicState(at(nook), full, T).cafeBooks, c);
});
