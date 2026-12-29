import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as A from './src/arrivals.js';
import { bookIn, unread } from './src/present.js';
import { onCase, shelfLines } from './src/bookshelf.js';
import { foundLines } from './src/happenings.js';
const night = Date.parse('2026-12-30T00:00:00Z'), noon = Date.parse('2026-12-30T03:00:00Z'), H = 3600_000;
const at = (p, now) => ({ ...life.initialState(now, 1337), abilities: ['cafe', 'library'], pos: { x: p.x, z: p.z }, act: null, queue: [] }), far = life.PLACES.radio, nook = life.CAFE.nook || life.PLACES.nook;
test('a book comes in the night, is news on the page, and is his only once he has come upon it', () => {
  const m0 = brain.emptyMind(night), step = (p, m, now) => A.arriveStep(at(p, now), m, now, () => 0.5);
  assert.equal(step(far, m0, noon).arrived, undefined, 'never by day');
  assert.ok(life.inCafe(nook)); assert.equal(step(nook, m0, night).arrived, undefined, 'never under his eyes');
  const m = step(far, m0, night); assert.equal(m.arrived.length, 1); assert.equal((m.out || []).length, 0); assert.equal(unread(m), null);
  assert.doesNotMatch(shelfLines(m, [], night).join(' '), /Willows/, 'he is told nothing');
  const S = brain.publicState(at(far, night), m, night); assert.match(S.news[0].say, /^In the night .*The Wind in the Willows/); assert.ok(S.out.some((o) => /Willows/.test(o.name) && o.up >= 1.5));
  assert.equal(step(far, m, night + 60_000).arrived.length, 1, 'once only'); assert.equal(step(far, m, night + 216 * H).arrived.length, 1, 'the next book waits some days'); { const two = step(far, m, night + 240 * H); assert.equal(two.arrived.length, 2); assert.equal(two.arrived[1].id, 'rocks'); }
  const f = step(nook, m, noon); assert.equal(f.out.length, 1); assert.ok(onCase(f.out[0])); assert.equal(bookIn(f.out[0]).id, 289); assert.equal(unread(f).id, 289);
  assert.match(foundLines(f)[0], /not here before.*Willows.*story book/); assert.match(shelfLines(f, [], noon)[0], /a story book, made up/); assert.equal(f.arrived[0].foundAt, noon); assert.ok(!f.arrived[0].item);
  assert.equal(step(nook, f, noon + 60_000).out.length, 1); assert.equal(brain.publicState(at(nook, noon), f, noon).out.filter((o) => /Willows/.test(o.name)).length, 1);
});
test('anything can come, anywhere, one a night', () => {
  const list = [{ id: 'a', at: 'pond', say: 'In the night a bell came.', name: 'a small bell', note: 'It rings.' }, { id: 'b', at: 'bookcase', say: 'b', name: 'a book called Walden', note: '' }], go = (p, m, now) => A.arriveStep(at(p, now), m, now, () => 0.4, list);
  const m = go(far, brain.emptyMind(night), night), it = m.arrived[0].item; assert.equal(it.place, 'pond'); assert.equal(go(far, m, night + H).arrived.length, 1); assert.equal(go(far, m, night + 24 * H).arrived.length, 2);
  const f = go(it, m, noon); assert.equal(f.out[0].name, 'a small bell'); assert.equal(f.out[0].at2, `by ${life.PLACES.pond.name}`);
});
test('every arrival on the list is complete', () => {
  assert.equal(new Set(A.ARRIVALS.map((a) => a.id)).size, A.ARRIVALS.length);
  const seen = new Set(); for (const a of A.ARRIVALS) { assert.ok(a.say && a.note && a.name.length <= 60); if (a.at === 'bookcase') assert.ok(!seen.has(bookIn(a).id) && seen.add(bookIn(a).id) && a.note.startsWith(bookIn(a).id === 289 ? 'A story' : bookIn(a).kind.slice(0, 1).toUpperCase() + bookIn(a).kind.slice(1)), a.id); assert.ok(a.at === 'bookcase' ? bookIn(a) : life.PLACES[a.at]); }
});
test('the books lie on one another in four piles, and come down when one is taken from under them', async () => {
  const { freeTop, piled } = await import('./src/bookshelf.js'); let m = { out: [] };
  for (const a of A.ARRIVALS.slice(0, 36)) m = { out: [...m.out, { id: a.id, name: a.name, place: 'nook', ...freeTop(m) }] };
  assert.deepEqual(piled(m.out), m.out); assert.ok(Math.max(...m.out.map((o) => o.up)) < 2.8); assert.equal(m.out.filter((o) => o.up === 1.6).length, 4);
  const less = piled(m.out.slice(1)); assert.equal(less.filter((o) => o.up === 1.6).length, 4);
});
