// The mouse swaps for food he leaves out, and never touches what somebody gave him.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import { folkStep, swappable } from './src/folk.js';
import * as larder from './src/larder.js';
import { flaskBack, FLASK } from './src/flaskback.js';
const H = 3600_000, T0 = Date.UTC(2026, 11, 29, 12), TOOK = 1798372681788;
const berries = { id: 'p1', name: 'some red berries', note: '', at: 1, uses: 0, wet: 60 };

test('what the mouse will swap for', () => {
  assert.ok(swappable(berries));
  for (const name of ['some acorns', 'three small hard seeds', 'a crust of bread']) assert.ok(swappable({ ...berries, name }), name); for (const name of ['a flask of berry wine', 'a berry stained cloth', 'an acorn cup']) assert.ok(!swappable({ ...berries, name }), name);
  for (const src of [{ by: 'you', at: 1 }, { by: 'quill', at: 1 }]) assert.ok(!swappable({ ...berries, src }));
  assert.ok(!swappable({ ...berries, from: 'visitor' })); assert.ok(!swappable(FLASK)); assert.ok(!swappable({ ...FLASK, src: undefined, from: undefined }), 'a drink is not food, whoever left it');
});

test('a whole mouse visit: it leaves the mead and a gift of berries, and takes his own', () => {
  let t = T0, v; for (; !(v = life.visitorAt(t, 1337)) || v.kind !== 'mouse'; t += 60_000); const at = life.clearSpot({ x: v.x, z: v.z });
  const sim = { ...life.initialState(t, 1337), t, pos: at, act: null, queue: [] }, put = (i) => ({ ...i, x: at.x + 1, z: at.z, y: 0, place: 'open', leftAt: 1 });
  const visit = (out) => { let m = { ...brain.emptyMind(t), folk: {}, hap: { n: 1 }, lying: [], out: out.map(put) }; for (let s = v.start; s < v.end; s += 60_000) m = folkStep(sim, m, s, () => 0.01); return m; };
  const kept = visit([{ ...FLASK, id: 'p2' }, { ...berries, src: { by: 'you', at: 1 } }]); assert.equal(kept.out.length, 2); assert.ok(!kept.lying.some((l) => l.of === 'mousegift'));
  const swapped = visit([berries]); assert.equal(swapped.out.length, 0); assert.ok(swapped.lying.some((l) => l.of === 'mousegift'));
});

test('the mice that come for stores leave gifts alone too, on the ground and in a pot', () => {
  const sim = { ...life.initialState(T0, 1337), pos: { x: 15, z: 0 }, act: null }, go = (l) => larder.step(sim, { ...brain.emptyMind(T0), larderAt: T0 - H, cookedAt: 1, out: l.map((i, k) => ({ ...i, id: `p${k}`, x: 0, z: 0, y: 0, place: 'open', leftAt: 1 })) }, T0, () => 0).out;
  const gift = { ...berries, lots: 3, src: { by: 'you', at: 1 } }, pot = (holds) => ({ id: 'p9', name: 'a clay bowl', fired: true, wet: 5, at: 1, holds });
  assert.ok(go([berries, berries, berries]).some((i) => i.gone)); assert.ok(!go([gift, gift, gift]).some((i) => i.gone));
  assert.ok(!go([pot([gift, gift, gift])])[0].holds.some((x) => x.gone)); assert.deepEqual(go([pot([gift, berries, berries, berries])])[0].holds.map((x) => !!x.gone), [false, true, false, false]);
});

test('the flask is back on the ledge once, sealed and full, only for the one who lost it', () => {
  const m = { ...brain.emptyMind(T0), packNext: 120, out: [], folk: { mouse: { visits: 3, bond: 40, moments: [{ at: TOOK, text: `took ${FLASK.name} that he had left out, and left something in the place of it`, seen: false }] } } };
  const a = flaskBack(m), f = a.out[0]; assert.equal(a.out.length, 1); assert.equal(f.id, 'p120'); assert.equal(a.packNext, 121); assert.equal(f.at2, 'on the ledge in the burrow'); assert.ok(f.brew.sealed && f.brew.wax && f.brew.left === 5); assert.deepEqual(f.src, { by: 'you', at: 1798309083733 });
  assert.equal(a.folk.mouse.moments[0].text, `sniffed all round ${FLASK.name}, and left something beside it`); assert.equal(flaskBack(a), a);
  assert.equal(flaskBack({ ...m, pack: [{ ...FLASK, id: 'p1' }] }).out.length, 0); assert.equal(flaskBack({ ...m, folk: {} }).out.length, 0);
});
