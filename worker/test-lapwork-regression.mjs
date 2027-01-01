import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { lapHands, handlingAt } from '../docs/handling.js';
import { lapStep, findings } from './src/lapwork.js';
import { emptyMind } from './src/brain.js';

const T = Date.UTC(2027, 0, 1, 7, 10);
const item = { id: 'p149', name: 'a smooth stone', traits: ['hard', 'smooth'], wet: 0 };
const base = (o = {}) => ({ ...life.initialState(T, 1337), pos: { x: life.HOME.x, z: life.HOME.z }, act: null, chill: 51, warmTo: 52, indoors: { pack: [item.id], lap: { id: item.id, name: item.name }, fiddle: { k: 'marks', doing: 'scratching marks' } }, ...o });
const hold = 'lap:p149';
const act = kind => ({ kind, place: 'burrow', start: T, end: T + 180000, intent: kind === 'use' ? { a: 'use', place: 'burrow', stay: 'turn' } : { a: 'stay', what: 'turn' }, segs: [{ k: 'do', use: 'stay', what: 'turn', hold, place: 'burrow', start: T, end: T + 180000, at: { x: life.HOME.x, z: life.HOME.z }, doing: 'turning a smooth stone over in his hands' }] });
test('simple lap inspection and fidget have short default durations, not the cold rest duration', () => {
  assert.equal(life.stayPlan(base(), 'turn').minutes, 4);
  assert.equal(life.stayPlan(base(), 'fiddle').minutes, 4);
  assert.equal(life.stayPlan(base(), 'lie').minutes, life.STAY_COLD_MIN);
});
test('both use-burrow and explicit stay actually inspect the object once', () => {
  for (const kind of ['use', 'stay']) {
    const sim = base({ act: act(kind) });
    const m = { ...emptyMind(T), pack: [item], events: [] };
    assert.ok(findings(item).length);
    const next = lapStep(sim, m, T + 30000);
    assert.equal(next.hands?.shows, item.id);
    assert.equal(next.lapFelt?.length, 1);
    assert.equal(next.lapAt, T);
    assert.deepEqual(lapStep(sim, next, T + 60000), next);
    const known = { ...m, lapFelt: findings(item).map(f => ({ id: item.id, k: f.k, at: T - 60000 })) };
    const familiar = lapStep(sim, known, T + 30000);
    assert.equal(familiar.hands?.shows, item.id);
    assert.equal(familiar.events.length, 0);
  }
});
test('active turn renders the actual item without waiting for worker hands, and stops afterwards', () => {
  const sim = base({ act: act('use') }), now = T + 90000, p = life.pose(sim, now);
  const h = lapHands(p, sim, { pack: [item] }, now);
  assert.equal(h.shows, item.id);
  assert.equal(h.item, item);
  assert.ok(handlingAt(h, p).show);
  assert.equal(lapHands(p, sim, { pack: [] }, now), null);
  assert.equal(lapHands({ ...p, mode: 'walk' }, sim, { pack: [item] }, now), null);
  assert.equal(lapHands(p, sim, { pack: [item] }, T + 180000), null);
  assert.equal(lapHands(p, sim, { out: [{ ...item, place: 'burrow', gone: true }] }, now), null);
});
