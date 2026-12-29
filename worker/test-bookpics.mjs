// The pictures in his books: found on the page he has open, looked at once, told to him in words, and shown to whoever looks on.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as brain from './src/brain.js';
import * as mind from '../engine/mind.mjs';
import { readEnd } from './src/bookshelf.js';
import { casePublic } from './src/bookcase.js';
import { picturesIn, pictureFor, placeOf, rawBody, tidyNotes, picKey, PICTURE_URL } from '../engine/bookpics.mjs';
import { PLACES } from '../engine/bookpics.data.mjs';

const T0 = Date.UTC(2026, 11, 29, 12), URL1 = 'https://www.gutenberg.org/cache/epub/44215/images/image083.jpg', env = { ANTHROPIC_API_KEY: 'k', ANTHROPIC_BASE_URL: 'http://claude.test' };
const model = (text, calls, type = 'image/jpeg', size = 5000) => async (url, init) => { const u = String(url); calls.push(u); if (u.startsWith('https://www.gutenberg.org/')) return new Response(new Uint8Array(size), { status: 200, headers: { 'content-type': type } }); if (u.startsWith('http://claude.test')) { calls.asked = JSON.parse(init.body); return new Response(JSON.stringify({ content: [{ type: 'text', text }], usage: {} }), { status: 200 }); } throw new Error('unexpected ' + u); };
const sim = { act: { start: T0, segs: [{ k: 'do', start: T0, end: T0 + 8 * 60000, use: 'readbook', place: 'nook' }] }, abilities: ['cafe'], needs: {} };
const page = (more = {}) => async () => ({ query: 'x', results: [], title: 'The Book of Camp-Lore and Woodcraft, by Dan Beard', extract: 'Picking up where it left off: The bean hole.', book: { id: '44215', title: 'The Book of Camp-Lore and Woodcraft', next: 900, done: false, far: 33 }, thumb: null, url: null, ...more });

test('the noted places are in order, and every one is a picture in the library the books come from', () => {
  assert.ok(Object.keys(PLACES).length > 70); assert.equal(PLACES['1018'], undefined);
  for (const [id, [total]] of Object.entries(PLACES)) { const l = picturesIn(id, 0, 1e9, total); assert.ok(l.length, id); let was = -1; for (const p of l) { assert.ok(p.at >= was && p.at <= total, id); was = p.at; assert.match(p.url, PICTURE_URL); } }
});

test('only the pictures on the open pages count; another text has none, and a text put right a little moves them with it', () => {
  const P = { 7: [10000, '2s:a.png|2s:{b}.jpg|rs:c.png'] }; // at 100, 200 and 1200
  assert.deepEqual(picturesIn('7', 0, 150, 10000, P).map((p) => p.at), [100]); assert.deepEqual(picturesIn('7', 150, 2000, 10000, P).map((p) => p.at), [200, 1200]); assert.match(picturesIn('7', 150, 250, 10000, P)[0].url, /%7Bb%7D\.jpg$/);
  assert.deepEqual(picturesIn('7', 0, 9999, 10100, P).map((p) => p.at), [101, 202, 1212]); assert.deepEqual(picturesIn('7', 0, 9999, 12000, P), []); assert.deepEqual(picturesIn('8', 0, 9999, 10000, P), []);
});

test('a piece cut out of a book is found again in it, and a picture he has looked at is not given to him twice', () => {
  const [id, [total]] = Object.entries(PLACES).find(([k]) => k === '13510'), all = picturesIn(id, 0, 1e9, total), p = all[20], body = 'word '.repeat(Math.ceil(total / 5)).slice(0, total);
  const one = pictureFor(id, body, p.at, p.at + 1); assert.ok(one && PICTURE_URL.test(one.url)); const near = all.filter((x) => x.at === p.at).map((x) => picKey(x.url)); assert.equal(pictureFor(id, body, p.at, p.at + 1, { seen: near }), null);
  const b = rawBody('x\n*** START OF THIS ***\nFirst of all.\n\nTake the _loose_ end of the\nrope and pass it round (twice) and under.\n*** END OF THIS'); const at = placeOf(b, 'Take the loose end of the rope and pass it round (twice)'); assert.ok(at && b.slice(at[0]).startsWith('Take')); assert.equal(placeOf(b, 'Nothing of the kind stands in here at all, my friend'), null);
  assert.equal(tidyNotes('a [Illustration] b [Illustration: FIG. 3. A bowline.] c [Illustr'), 'a b (Under a picture: FIG. 3. A bowline.) c [Illustr'); assert.equal(tidyNotes('a [Illustration: FIG'), 'a ');
});

test('he looks at a picture in his book once, in words, and it is shown on the page and kept with the book', async () => {
  const calls = [], pic = { url: URL1, about: 'Fig. 106 shows a half section of a bean hole' }, m = await brain.browseStep(sim, brain.emptyMind(), T0 + 1000, page({ picture: pic }), env, model('A round hole in the ground, lined with stones, with a pot in it.', calls));
  assert.match(m.browsing.seen, /lined with stones/); assert.equal(m.browsing.thumb, URL1); assert.equal(m.browsing.picture, undefined); assert.deepEqual(m.sawPictures, ['44215/image083.jpg']); assert.match(m.reading['44215'].pic.seen, /lined with stones/);
  assert.equal(calls.length, 2); const said = calls.asked.messages[0].content[1].text; assert.match(said, /half section of a bean hole/); assert.match(said, /what goes over, under/);
  let told = ''; await readEnd({ ...sim, act: { ...sim.act, segs: [{ ...sim.act.segs[0], end: T0 + 30_000 }] } }, m, T0 + 5000, env, async (_, user) => { told = user; return { text: '' }; }, (l) => l); assert.match(told, /There was a picture on the page.*lined with stones/s);
  assert.match(brain.buildPrompt({ ...(await import('../docs/life.js')).initialState(T0, 1337, ['cafe']) }, m, T0 + 2000, 3, {}, env).user, /you looked at it in the book\): A round hole/);
  let opts = null; await brain.browseStep({ ...sim, act: { ...sim.act, start: T0 + 9 } }, m, T0 + 600_000, async (q, o) => { opts = o; return page()(); }, env, model('no', [])); assert.deepEqual(opts.sawPictures, ['44215/image083.jpg']);
});

test('no picture: nothing is asked; one that does not load, or is only a speck, or is from anywhere else, is not shown and can come again', async () => {
  const go = async (more, f) => brain.browseStep(sim, brain.emptyMind(), T0 + 1000, page(more), env, f), pic = { url: URL1, about: '' }; let calls = [];
  const none = await go({}, model('x', calls)); assert.equal(calls.length, 0); assert.equal(none.browsing.seen, undefined);
  const speck = await go({ picture: pic }, model('x', calls, 'image/png', 90)); assert.equal(calls.length, 1); assert.equal(speck.browsing.thumb, null); assert.equal(speck.sawPictures, undefined); assert.equal(speck.reading['44215'].pic, undefined);
  calls = []; await go({ picture: { url: 'https://evil.example/cache/epub/1/images/a.png', about: '' } }, model('x', calls)); assert.equal(calls.length, 0);
  assert.ok((await go({ picture: pic }, async () => { throw new Error('down'); })).browsing.title);
});

test('the bookcase has the last picture he looked at in a book', () => {
  const m = { ...brain.emptyMind(), out: [{ id: 'p1', name: 'a book called The Wind in the Willows', x: 0, z: 0, place: 'nook', up: 0.83 }], reading: { 289: { title: 'The Wind in the Willows', far: 5, at: T0, pic: { url: URL1, seen: 'A mole.', at: T0 } } } }; const b = casePublic(m).find((x) => x.id === '289'); if (b) assert.equal(b.pic.seen, 'A mole.'); else assert.fail('not on the case');
});
