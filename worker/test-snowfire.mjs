// No fire on bare snow: what drops on it goes wet. With something dry under it, on cleared ground, or indoors, it goes as it always did.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as F from './src/fire.js';
import { busyWith } from './src/working.js';
const T = 1798558000000, open = life.clearSpot({ x: 4, z: 9 }), snow = { deep: 0.2, fallen: 1, wet: 0.1, at: T }, sim = (p) => ({ ...life.initialState(T, 1337), t: T, pos: p, act: null, queue: [], weather: { kind: 'overcast', tempC: 0 } });
const dry = (id, name, more = {}) => ({ id, name, wet: 6, uses: 0, note: '', ...more }), peg = dry('p1', 'a rough wooden peg', { note: 'There is a notch in it.', wood: 'willow' }), stick = dry('p2', 'a dry stick', { wood: 'willow' }), bow = dry('p3', 'a small strung bow'), curls = dry('p4', 'dry wood shavings'), kindling = dry('p5', 'a handful of dry twigs'), bark = dry('p6', 'a sheet of white bark');
const go = (intent, items, p = open, more = {}) => F.work({ ...brain.emptyMind(T), rubs: 20, snow, ...more }, sim(p), { intent, on: [] }, items, [], p, T, () => 0.0001);
const SPIN = 'spin the stick in the notch of the peg with the bow, over the shavings, to make fire', set = [peg, stick, bow, curls, kindling];
test('spinning on bare snow never lights, and he feels why', () => { const r = go(SPIN, set); assert.ok(!r.lit && !r.near); assert.match(r.fact, /snow/); assert.match(r.fact, /wet and cold/); assert.ok(!/\b(should|try|need|must|instead|under it he)\b/i.test(r.fact), 'no advice'); });
test('the same without snow, or with a thin dusting, lights as before', () => { assert.ok(go(SPIN, set, open, { snow: { ...snow, deep: 0 } }).lit); assert.ok(go(SPIN, set, open, { snow: { ...snow, deep: 0.02 } }).lit); assert.ok(go(SPIN, set, open, { snow: null }).lit); });
test('on dry bark that he has with him, on a slab, or where he has scraped the snow away, it can light', () => {
  assert.ok(go(`${SPIN}, on the sheet of white bark laid on the snow`, [...set, bark]).lit); assert.ok(go(`scrape the snow away down to the earth, then ${SPIN}`, set).lit); assert.ok(go(`${SPIN}, on the flat slate`, [...set, dry('p8', 'a flat slate')]).lit);
  assert.ok(!go(`${SPIN}, on the sheet of white bark`, set).lit, 'bark he only speaks of is no floor'); assert.ok(!go(`${SPIN}, on the sheet of white bark`, [...set, { ...bark, wet: 80 }]).lit, 'nor is sodden bark');
});
test('sparks: a flame set down on snow drowns, and burns on bark', () => {
  const hit = 'strike the pyrite on the flint so that sparks fall in the shavings', kit = [dry('a', 'a lump of pyrite'), dry('b', 'a sharp flint flake'), curls, kindling], r = go(hit, kit); assert.ok(!r.lit); assert.match(r.fact, /snow/); assert.equal((r.fires || []).length, 0); assert.ok(go(`${hit}, on the sheet of white bark`, [...kit, bark]).lit);
});
test('in the shed there is no snow under him, and by a fire that burns it has melted', () => { assert.equal(F.onSnow({ snow }, life.BENCH), false); assert.equal(F.onSnow({ snow }, { x: life.HOME.x, z: life.HOME.z }), false); assert.equal(F.onSnow({ snow }, open), true); assert.equal(F.onSnow({ snow, fires: [{ id: 'f1', ...open, state: 'flames', fuel: 2 }] }, open), false); });
test('the flake he shaves with is no hearth, and a peg that is not there is not turned in', () => {
  const flake = dry('p21', 'a sharp flint flake'), say = 'shaving curls from the pale stick with the flint flake, packing them under the notch of the rough peg, and spinning with the small strung bow on the oak dust', pale = dry('p103', 'a pale stick, very light', { note: 'There is a notch in one side.' });
  const a = go(say, [flake, pale, bow]); assert.match(a.fact, /peg was not with him/); assert.ok(!/flint flake/.test(a.fact)); assert.match(a.fact, /snow/); assert.ok(a.edit.p103.cut > 0, 'and the curls are cut all the same');
  const b = go(say, [flake, pale, bow, peg], open, { snow: null }); assert.ok(!/flint flake/.test(b.fact) && !/not with him/.test(b.fact));
});
test('what he is seen to be busy with is what his hands are on', () => {
  assert.equal(busyWith(['a sharp flint flake', 'a pale stick, very light', 'a small strung bow'], 'shaving curls and spinning with the bow'), 'working with the small strung bow and the pale stick'); assert.equal(busyWith(['a sharp flint flake']), 'working with the sharp flint flake'); assert.equal(busyWith([]), 'working something with his hands');
});
test('at the shrine and the log he has room for his belly, looks at them when he uses them, and has his back to the stone when he works at something of his own', async () => {
  const { roomToSit } = await import('../docs/solid.js'), S = life.PLACES.shrine, r = Math.hypot(S.x, S.z), block = { x: S.x * (1 + 0.9 / r), z: S.z * (1 + 0.9 / r) }, w = roomToSit(S.x, S.z); assert.ok(Math.hypot(S.x + w.x - block.x, S.z + w.z - block.z) > 1.4); assert.deepEqual(roomToSit(0, 0), { x: 0, z: 0 });
  const at = (use, place, p) => life.pose({ ...sim(p), act: { kind: 'use', segs: [{ k: 'do', use, place, at: { x: p.x, z: p.z }, start: T - 1000, end: T + 600000 }] } }, T), to = (p, q) => Math.atan2(q.x - p.x, q.z - p.z), off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  assert.ok(off(at('offerings', 'shrine', S).yaw, to(S, block)) < 0.01); assert.ok(off(at('work', null, S).yaw, to(block, S)) < 0.01); const L = life.standAt('log'); assert.ok(off(at('grub', 'log', L).yaw, to(L, life.PLACES.log)) < 0.01); assert.ok(Math.hypot(L.x - life.PLACES.log.x, L.z - life.PLACES.log.z) > 1.7);
});
