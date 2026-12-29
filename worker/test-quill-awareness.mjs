import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import { folkLines } from './src/folk.js';
import { withReasons, quillChanged } from './src/errand.js';

// The actual snowstorm situation: Quill left the old location and is inspecting a windscreen near Mizzle.
const T = 1798502269662, thoughtAt = 1798502002756;
const pos = { x: 6.240275607250136, z: -5.201721847650401 };
const qctx = { home: { x: -7.49, z: -26.68 }, doing: { kind: 'nosey', start: 1798502099259, end: 1798502583263, x: 6.14, z: -2.47, mode: 'sniff', label: "going over the frog's handiwork" } };
const search = { a: 'go', place: 'wood', for: 'find Quill' };
const fire = { a: 'go', place: 'wood', for: 'look at the fire from a safe distance and find Quill' };
const back = { a: 'go', place: 'burrow' };
const sim = (queue = [search, back], extra = {}) => ({ ...life.initialState(T), pos, qctx, queue, found: ["wood"], needs: { belly: 65, rest: 96, social: 34, comfort: 99, curiosity: 99, water: 99 }, chill: 60, weather: { kind: 'snow', tempC: -1, windKmh: 50 }, ...extra });
const m = { ...brain.emptyMind(T), name: 'Mizzle', thoughts: [{ at: thoughtAt, text: 'I will find Quill in the deep wood.' }], day: '2026-12-28', thinksToday: 4, nextThinkAt: T + 20 * 60_000, warm: 43 };

test('a non-visiting Quill appears in the current mind prompt, not just the rendered view', () => {
  const s = sim();
  assert.equal(life.callerAt(s, T), null);
  assert.ok(life.quillNear(s, T));
  assert.match(folkLines(s, m, T).join(' '), /Right now Quill is right beside you/);
  assert.match(brain.buildPrompt(s, m, T, 90, {}).user, /Right now Quill is right beside you/);
  assert.equal(folkLines(sim([], { qctx: { ...qctx, doing: { ...qctx.doing, x: -7, z: -25 } } }), m, T).some(x => x.includes('Right now Quill')), false);
});

test('a pure search is resolved locally, with a real greeting rather than an arbitrary social boost', () => {
  const s = sim();
  assert.equal(withReasons(s, [search], '', T)[0].for, 'find Quill');
  const r = life.advance(s, T + 100);
  assert.equal(r.state.act.kind, 'greet');
  assert.equal(r.state.act.segs.find(g => g.use === 'greet').hail, true);
  assert.deepEqual(r.state.queue, [back]);
  assert.ok(r.events.some(e => /noticed Quill nearby/.test(e.label || '')));
  assert.ok(r.state.needs.social <= s.needs.social + 1);
});

test('mixed fire and Quill errand retains the fire, and other work and objects are not rewritten', () => {
  const r = life.advance(sim([fire, back]), T + 100);
  assert.equal(r.state.act.kind, 'greet');
  assert.deepEqual(r.state.queue, [{ ...fire, for: 'look at the fire from a safe distance' }, back]);
  for (const step of [
    { a: 'go', place: 'wood', for: 'find Quill’s pine cone' },
    { a: 'go', place: 'wood', for: 'check the fire and look for Quill’s spines' },
    { a: 'go', place: 'wood', for: 'find Quill and ask him about fire' },
    { a: 'go', place: 'wood', gather: 'sticks', for: 'find Quill' },
  ]) {
    assert.equal(life.advance(sim([step]), T + 100).state.act.kind, 'go');
  }
});

test('arrival offers one timely thought during quiet activity, not a repeated interruption', () => {
  const s = sim(), cfg = { maxPerDay: 120 };
  assert.equal(quillChanged(s, m, T), true);
  assert.equal(brain.shouldThink(s, m, T, cfg), true);
  assert.equal(quillChanged(s, { ...m, thoughts: [{ at: T, text: 'Quill is here.' }] }, T + 3 * 60_000), false);
  assert.equal(brain.shouldThink(s, { ...m, thinksToday: 120 }, T, cfg), false);
  assert.equal(quillChanged({ ...s, act: { kind: 'work' } }, m, T), false);
  assert.equal(quillChanged(s, { ...m, pendingTry: {} }, T), false);
  assert.equal(quillChanged(s, { ...m, lastError: { at: T } }, T), false);
});

test('a distant or sleeping Quill does not redirect a trip; cooldown and other visitors suppress an unwanted greeting', () => {
  const far = sim([search], { qctx: { ...qctx, doing: { ...qctx.doing, x: -7, z: -25 } } });
  assert.equal(life.advance(far, T + 100).state.act.kind, 'go');
  const sleeping = sim([search], { qctx: { ...qctx, doing: { ...qctx.doing, mode: 'sleep' } } });
  assert.equal(life.advance(sleeping, T + 100).state.act.kind, 'go');
  const cooldown = life.advance(sim([search, back], { cooldowns: { 'greet:quill': T + 20 * 60_000 } }), T + 100);
  assert.equal(cooldown.state.act.place, 'burrow');
  const visitor = { id: 'm', kind: 'mouse', x: pos.x + 1, z: pos.z, start: T - 1000, end: T + 60000 };
  const r = life.advance(sim([search, back], { stray: visitor }), T + 100);
  assert.equal(r.state.act.place, 'burrow', 'do not greet a mouse when he was looking for Quill');
  assert.match(folkLines(sim([], { stray: visitor }), m, T).join(' '), /Right now Quill is right beside you/);
});
