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
  const S = brain.publicState(at(far, night), m, night); assert.match(S.news[0].say, /^In the night .*The Wind in the Willows/); assert.ok(S.out.some((o) => /Willows/.test(o.name) && o.up === 0.83));
  assert.equal(step(far, m, night + 60_000).arrived.length, 1, 'once only'); assert.equal(step(far, m, night + A.waitOf('willows') - 24 * H).arrived.length, 1, 'the next book waits until its shorter interval'); { const two = step(far, m, night + A.waitOf('willows')); assert.equal(two.arrived.length, 2); assert.equal(two.arrived[1].id, 'candle'); }
  const f = step(nook, m, noon); assert.equal(f.out.length, 1); assert.ok(onCase(f.out[0])); assert.equal(bookIn(f.out[0]).id, 289); assert.equal(unread(f).id, 289);
  assert.match(foundLines(f)[0], /not here before.*Willows.*story book/); assert.match(shelfLines(f, [], noon)[0], /a story book, made up/); assert.equal(f.arrived[0].foundAt, noon); assert.ok(!f.arrived[0].item);
  assert.equal(step(nook, f, noon + 60_000).out.length, 1); assert.equal(brain.publicState(at(nook, noon), f, noon).out.filter((o) => /Willows/.test(o.name)).length, 1);
});
test('some books belong to a time of the year, and no two of a sort come running', () => {
  for (const a of A.ARRIVALS) { const d = A.waitOf(a.id) / 24 / H; assert.ok(d >= 2 && d <= 4); if (a.when) assert.ok(a.when.length === 2 && a.when[0] < a.when[1] && a.when.every((x) => /^\d\d-\d\d$/.test(x)), a.id); }
  const after = (iso, had, id) => { const t = Date.parse(iso), m = { ...brain.emptyMind(t), arrived: [...had, id].map((x) => ({ id: x, at: t - 15 * 24 * H, say: 'x', foundAt: t })) }; return A.arriveStep(at(far, t), m, t, () => 0.5).arrived[had.length + 1].id; };
  assert.equal(after('2027-12-15T00:00:00Z', [], 'willows'), 'carol', 'A Christmas Carol comes before Christmas'); assert.notEqual(after('2027-07-15T00:00:00Z', A.ARRIVALS.filter((a) => !a.when && a.id !== 'gold').map((a) => a.id), 'gold') , 'carol', 'and never in July');
  assert.equal(after('2027-01-15T00:00:00Z', ['willows', 'candle'], 'knots'), 'peter'); assert.equal(after('2027-01-15T00:00:00Z', ['willows', 'candle', 'knots', 'rocks'], 'peter'), 'clay', 'not two stories running');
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
test('the books stand on four shelves with room for every one of them, and close up when one is taken out', async () => {
  const { freeTop, tidied, shelves, roomLeft, longOf } = await import('./src/bookshelf.js'), { ROOM, BOARDS } = await import('../docs/covers.js'); let m = { out: [] };
  for (const [k, a] of [{ id: 'x', name: 'a book called The Book of Camp-Lore and Woodcraft' }, { id: 'y', name: 'a book called Shelters, Shacks and Shanties' }, ...A.ARRIVALS].entries()) { assert.ok(roomLeft(m, a.name), a.name); m = { out: [...m.out, { id: a.id, name: a.name, place: 'nook', leftAt: k, ...freeTop(m, a.name) }] }; }
  const S = shelves(m.out); assert.equal(S.flat().length, A.ARRIVALS.length + 2); S.forEach((l, i) => { assert.ok(l.length > 5 && longOf(l) <= ROOM[i]); assert.ok(l.every((o) => o.up === BOARDS[i])); });
  const less = tidied(m.out.filter((o) => o !== S[2][0])); assert.deepEqual(shelves(less)[2].map((o) => o.id), S[2].slice(1).map((o) => o.id)); assert.equal(tidied(less).filter((o, i) => o !== less[i]).length, 0);
  const old = tidied([{ id: 'p1', name: 'a book called Shelters, Shacks and Shanties', place: 'nook', up: 1.6, x: 1, z: 1 }]); assert.equal(old[0].up, BOARDS[2], 'the two that lay on top stand inside now');
});
test('some nights bring two books that go together, with one line of news, and he comes upon both', () => {
  const ids = A.ARRIVALS.map((a) => a.id), all = A.PAIRS.flatMap(([a, b]) => [a, b]); assert.equal(new Set(all).size, all.length); for (const [a, b, say] of A.PAIRS) { assert.ok(ids.indexOf(a) >= 0 && ids.indexOf(b) > ids.indexOf(a), `${a} before ${b}`); assert.ok(!A.ARRIVALS[ids.indexOf(b)].when); for (const x of [a, b]) assert.ok(say.includes(bookIn(A.ARRIVALS[ids.indexOf(x)]).title.replace(/^(Tobacco[;:].*)$/, '$1')), `${x}: ${say}`); }
  const m0 = { ...brain.emptyMind(night), arrived: ['willows', 'candle', 'knots'].map((id) => ({ id, at: night - 20 * 24 * H, say: 'x', foundAt: night - 19 * 24 * H })) }, m = A.arriveStep(at(far, night), m0, night, () => 0.5);
  assert.deepEqual(m.arrived.slice(3).map((x) => x.id), ['peter', 'velveteen']); assert.equal(A.newsPublic(m).length, 4); assert.match(A.newsPublic(m).at(-1).say, /Peter Rabbit, and The Velveteen/); assert.notEqual(m.arrived[3].item.z, m.arrived[4].item.z);
  const pairWait = A.waitOf('velveteen'); assert.equal(A.arriveStep(at(far, night + pairWait), m, night + pairWait, () => 0.5).arrived.length, m.arrived.length, 'a pair gives him one extra day before another delivery'); assert.ok(A.arriveStep(at(far, night + pairWait + 24 * H), m, night + pairWait + 24 * H, () => 0.5).arrived.length > m.arrived.length, 'books resume after the extra day');
  let f = A.arriveStep(at(nook, noon), m, noon); f = A.arriveStep(at(nook, noon + 1000), f, noon + 1000); assert.equal(f.out.length, 2); assert.match(foundLines(f)[0], /two things.*Peter Rabbit.*Velveteen/); assert.equal(foundLines({ ...f, cameAcross: { ...f.cameAcross, thought: true } }).length, 0);
});
