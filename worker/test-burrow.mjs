// Regression coverage for placement in Mizzle's burrow.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as B from './src/bedding.js';
import { putAway } from './src/putaway.js';

const T = Date.UTC(2026, 11, 28, 22, 55);
const stock = (i) => ({ id: 'h' + i, name: 'a stone', place: 'burrow', leftAt: T - 1000, ...life.homeSpot(i) });
const left = (i, name) => ({ id: 'p' + i, name, at: T - 1000, uses: 0, note: '' });
const stick = left(107, 'a stiff grey stick'), bow = left(108, 'a small strung bow');
const fullFloor = Array.from({ length: 6 }, (_, i) => stock(i + 7));
const fiveLedge = Array.from({ length: 5 }, (_, i) => stock(i));
const fullLedge = Array.from({ length: 7 }, (_, i) => stock(i));

test('an ambiguous sheltered back-wall placement uses the ledge without ignoring an explicit floor', () => {
  assert.equal(B.whereabouts('by the back wall of the burrow', 'so it dries while I lie on the leaves'), 'back');
  assert.equal(B.whereabouts('the floor by the back wall', 'to dry'), 'floor');
  assert.equal(B.whereabouts('on the ledge by the back wall', 'to dry'), 'ledge');
  assert.equal(B.whereIn(B.spotIn('back', stick, [...fiveLedge, ...fullFloor], [])), 'ledge');
  assert.equal(B.spotIn('floor', stick, [...fiveLedge, ...fullFloor], []), null);
  assert.equal(B.whereIn(B.spotIn('back', stick, fullLedge, [])), 'floor');
  assert.equal(B.spotIn('back', stick, [...fullLedge, ...fullFloor], []), null);
  assert.deepEqual(B.roomIn([...fiveLedge, ...fullFloor], []), { ledge: 2, floor: 0, stores: 0 });
  assert.deepEqual(B.roomIn([...fiveLedge, { ...stock(5), gone: true }], [{ ...stock(6), dismantleAt: T }]), { ledge: 2, floor: 6, stores: 0 });
  const r = putAway({ puts: [], thought: '', intents: [{ a: 'stay', said: 'setting the grey stick by the back wall' }] }, { pack: [stick] });
  assert.equal(r.puts[0].where, 'by the back wall of the burrow');
});

test('the mind knows both surfaces, places the stick and bow when room remains, and reports actual coordinates', async () => {
  const sim = { ...life.initialState(T, 1337), t: T, pos: { x: life.HOME.x, z: life.HOME.z }, act: null, queue: [] };
  const env = { GEMINI_API_KEY: 'k', GEMINI_BASE_URL: 'http://gemini.test', FAST_MODELS: 'test', THINK_EVERY_MIN: '12', MAX_THINKS_PER_DAY: '5' };
  const m = { ...brain.emptyMind(T), started: T - 1e8, pack: [stick, bow], out: [...fiveLedge, ...fullFloor], packNext: 109 };
  assert.match(brain.homeLine(m), /Free places to put things: 2 on the ledge, 0 on the floor/);
  const before = globalThis.fetch;
  const go = async (where) => {
    const reply = '=== THOUGHT ===\nI want these things to dry out of the wind.\n=== PLAN ===\nstay in: warming up\n=== PUT DOWN ===\np107, p108 | ' + where + ' | so they dry out of the wind while I am warm\n=== END ===';
    globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: reply }] } }] }), { status: 200 });
    return brain.think(sim, m, T, 3, {}, env);
  };
  try {
    const ok = await go('by the back wall of the burrow');
    assert.equal(ok.m.pack.length, 0);
    const items = ok.m.out.filter((o) => ['p107', 'p108'].includes(o.id));
    assert.equal(items.length, 2);
    assert.notEqual(items[0].x + ':' + items[0].z, items[1].x + ':' + items[1].z);
    for (const o of items) { assert.equal(B.whereIn(o), 'ledge'); assert.equal(o.at2, 'on the ledge in the burrow'); assert.match(o.why, /dry out of the wind/); }
    const publicItems = brain.publicState(ok.sim, ok.m, T).out.filter(o => items.some(i => i.id === o.id));
    assert.ok(publicItems.every(o => o.place === 'on the ledge in the burrow' && o.y > 0.3));
    const refused = await go('on the floor of the burrow');
    assert.equal(refused.m.pack.length, 2, 'do not silently override an explicitly named floor');
    assert.ok(refused.m.events.some(e => e.kind === 'refused' && /2 on the ledge, 0 on the floor/.test(e.text || '')));
  } finally { globalThis.fetch = before; }
});

test('a long model on the ledge lies along it rather than pointing down into the room', async () => {
  const THREE = await import('../docs/vendor/three.min.js'), { settleIn } = await import('../docs/home.js'), { heightAt } = await import('../docs/terrain.js');
  const H = life.HOME, p = life.homeSpot(0), group = new THREE.Group();
  const long = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 1.2));
  long.position.y = 0.05; group.add(long);
  group.position.set(p.x, heightAt(H.x, H.z) + H.lift + p.y, p.z);
  const yaw = Math.atan2(H.x - p.x, H.z - p.z); group.rotation.y = yaw;
  settleIn(THREE, [group]);
  assert.ok(Math.abs(Math.cos(group.rotation.y - yaw)) < 0.05, 'turned sideways along the ledge');
  assert.equal(group.scale.x, 1, 'not artificially shrunk');
  const placed = group.position.clone(); settleIn(THREE, [group]); assert.ok(group.position.distanceTo(placed) < 0.001);
});
