import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { coldWindow, roundTripSeconds, shortTripLines, warmthStep } from './src/warmth.js';

const now = 1798501279241;
const home = { ...life.initialState(now, 1337, ['mirror']), pos: { x: 6.2402756, z: -5.2017218 }, act: null, queue: [], weather: { kind: 'storm', tempC: -1, windKmh: 39 } };
test('a warm frog can distinguish a quick trip from a long exposure in the recorded storm', () => {
  const m = { warm: 65 }, w = coldWindow(home, m, now);
  assert.ok(w.minutes > 10 && w.minutes < 13);
  assert.ok(w.reserveMinutes > 7 && w.reserveMinutes < 9);
  const t = roundTripSeconds(home, home.pos, life.standAt('mirror'));
  assert.ok(t > 10 && t < 60);
  assert.ok(roundTripSeconds({ ...home, slow: 0.5 }, home.pos, life.standAt('mirror')) > t);
  const lines = shortTripLines(home, m, now).join(' ');
  assert.match(lines, /hand mirror: about \d+ seconds/);
  assert.match(lines, /not a possession you can pick up/);
  assert.match(lines, /roughly 11 minutes before you begin to shiver/);
  assert.match(lines, /storm or difficult ground/);
  assert.doesNotMatch(shortTripLines({ ...home, abilities: [] }, m, now).join(' '), /hand mirror/);
});

test('a shivering frog still gets the warning instead of suggestions for quick trips', () => {
  assert.equal(coldWindow(home, { warm: 34 }, now).reserveMinutes, 0);
  assert.match(shortTripLines(home, { warm: 34 }, now).join(' '), /little warmth to spare/);
  assert.doesNotMatch(shortTripLines(home, { warm: 34 }, now).join(' '), /Rough walking time/);
  const p = life.standAt('mirror');
  const sim = { ...home, pos: { x: p.x, z: p.z }, queue: [], act: { kind: 'wait', start: now - 1000, end: now + 60000, segs: [{ k: 'do', use: 'wait', start: now-1000, end: now+60000, at: p }] } };
  const result = warmthStep(sim, { warm: 30, warmAt: now-60000, events: [] }, now);
  assert.equal(result.sim.queue[0].place, 'burrow');
});

test('estimates only cover ordinary short routes and present belongings', () => {
  assert.equal(roundTripSeconds(home, home.pos, life.PLACES.heath), null);
  assert.equal(roundTripSeconds(home, home.pos, life.PLACES.springs), null);
  const near = { x: 4, z: -1 };
  const m = { warm: 65, out: [{ ...near, id: 'o1', name: 'my flute', dear: true }, { ...near, id: 'o2', name: 'missing cup', gone: true }, { ...near, id: 'o3', name: 'wild leaf', wild: true }] };
  const lines = shortTripLines(home, m, now).join(' ');
  assert.match(lines, /my flute \[o1\]/);
  assert.doesNotMatch(lines, /missing cup|wild leaf/);
  assert.equal(coldWindow({ ...home, weather: { tempC: 15 } }, m, now), null);
});

test('a visible burning tree in the deep wood is a real warming choice and a routable destination', async () => {
  const { TREES } = await import('../docs/trees.js');
  const { fireApproaches, walkingSeconds } = await import('./src/fireapproach.js');
  const { spotFor, placed } = await import('./src/wherever.js');
  const { warmthLines, feel } = await import('./src/warmth.js');
  const t = Date.parse('2026-12-29T00:05:00Z'), p = life.standAt('wood');
  const sim = { ...life.initialState(t, 1337), pos: p, act: null, queue: [], weather: { kind: 'snow', tempC: -1, windKmh: 39 } };
  const tree = TREES.find(o => o.id === 't5'), fire = { id: 'f1', tree: tree.id, x: tree.x, z: tree.z, state: 'flames', fuel: 4 };
  const dead = { ...fire, id: 'f0', tree: undefined, ...p, state: 'out' };
  const m = { warm: 43, warmAt: t, events: [], fires: [dead, fire] };
  const o = fireApproaches(sim, m, t)[0], dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
  assert.equal(o.fire.id, 'f1'); assert.ok(o.seconds < walkingSeconds(sim, p, life.homeSpot('bed')));
  const text = warmthLines(sim, m, t).join(' ');
  assert.match(text, /burning tree is about \d+ seconds away on foot; the burrow is about \d+ seconds away/);
  assert.match(text, /fire could warm you/);
  assert.match(text, /walk the burning tree/);
  for (const phrase of ['the fire', 'the burning tree', 'the lit fire', 'my fire']) {
    const q = spotFor(sim, m, phrase, t);
    assert.ok(dist(q, fire) >= 1.4 && dist(q, fire) <= 2.7, phrase);
    assert.ok(feel({ ...sim, pos: q }, m, t).why.fire > 5);
  }
  const step = placed(sim, m, [{ a:'walk', to:'the burning tree' }], t).steps[0];
  const a = life.advance({ ...sim, queue:[step] }, t + 1000).state.act;
  assert.ok(dist(a.segs.at(-1).at, fire) >= 1.4 && dist(a.segs.at(-1).at, fire) <= 2.7);
  const emergency = warmthStep(sim, { ...m, warm: 34 }, t).sim.queue[0];
  assert.equal(emergency.doing, 'sitting close to the fire');
  assert.ok(dist(emergency, fire) >= 1.4 && dist(emergency, fire) <= 2.7);
  const gone = { ...m, fires: [dead, { ...fire, state:'out' }] };
  assert.equal(spotFor(sim, gone, 'the burning tree', t), null);
  assert.doesNotMatch(warmthLines(sim, gone, t).join(' '), /walk the burning tree/);
  assert.equal(warmthStep(sim, { ...gone, warm:34 }, t).sim.queue[0].place, 'burrow');
  const distant = {...m, fires:[{...fire, x: p.x + 30}]};
  assert.equal(fireApproaches(sim,distant,t).length,0);
});
