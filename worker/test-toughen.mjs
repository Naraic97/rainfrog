// Getting used to the cold and to his own work: small, earned, and gone again when it is not kept up.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { emptyMind } from './src/brain.js';
import { bodyStep, bodyLines, coldKeeps, coldBites, knackOf } from './src/body.js';
import { warmthStep, coldWindow } from './src/warmth.js';
import { slipOf } from './src/injuries.js';
import { guestStep } from './src/guest.js';
const T = Date.UTC(2026, 11, 30, 12), MIN = 60_000, H = 60 * MIN, D = 24 * H;
const home = (o = {}) => ({ ...life.initialState(T, 7), act: null, queue: [], pos: { x: life.HOME.x, z: life.HOME.z }, ...o });
const pass = (m, warm, days, step = 10 * MIN) => { let t = (m.body && m.body.at) || T; const end = t + days * D; m = bodyStep(home(), { ...m, warm }, t).m; while (t < end) { t += step; m = bodyStep(home(), { ...m, warm }, t).m; } return m; };
test('a week of being chilled helps him a little, mild weather takes it away, and nothing makes him proof against cold', () => {
  const day = pass(emptyMind(T), 42, 0.5), week = pass(emptyMind(T), 42, 5), ages = pass(emptyMind(T), 42, 90); assert.ok(day.body.cold < 0.1); assert.ok(week.body.cold > 0.4 && week.body.cold < 0.7, `${week.body.cold}`);
  assert.ok(coldKeeps(ages) >= 0.8 && coldBites(ages) >= 0.7); assert.ok(pass(ages, 65, 10).body.cold < 0.51 && pass(ages, 65, 60).body.cold < 0.03); assert.equal(pass(emptyMind(T), 20, 3).body.cold, 0, 'being numb teaches nothing');
  const fine = pass(emptyMind(T), 42, 5, MIN); assert.ok(Math.abs(fine.body.cold - week.body.cold) < 0.01, 'the same by the minute as by the ten minutes');
});
test('hardened, he cools more slowly outside, and still gets numb', () => {
  const P = life.PLACES.hill, frost = { kind: 'overcast', tempC: -3, windKmh: 15 }, at = (cold, mins) => { let sim = home({ weather: frost, pos: { x: P.x, z: P.z }, act: { kind: 'work', start: T, end: T + D, intent: { a: 'work' }, segs: [{ k: 'do', start: T, end: T + D, at: { x: P.x, z: P.z }, use: 'work' }] } }), m = { ...emptyMind(T), warm: 60, warmAt: T, weather: frost, body: { cold } }; for (let i = 1; i <= mins; i++) ({ sim, m } = warmthStep(sim, m, T + i * MIN)); return m.warm; };
  assert.ok(at(1, 20) > at(0, 20) + 1 && at(1, 20) < at(0, 20) + 8); assert.ok(at(1, 120) < life.NUMB);
  const w = (cold) => coldWindow(home({ weather: frost }), { warm: 60, body: { cold } }, T).minutes; assert.ok(w(1) > w(0) * 1.2 && w(1) < w(0) * 1.3);
});
test('work he has done often tires him less and slips less, each kind for itself, and he notices once', () => {
  let m = { ...emptyMind(T), warm: 60, tries: [] }, t = T; m = bodyStep(home(), m, t).m; for (let i = 0; i < 14; i++) { t += 40 * MIN; m = { ...m, tries: [...m.tries, { t, intent: 'spin the peg in the notch with the bow' }].slice(-10) }; m = bodyStep(home(), m, t).m; }
  const k = knackOf(m, 'spin it'); assert.ok(k > 0.45 && k < 0.55, `${k}`); assert.equal(knackOf(m, 'carve a bowl'), 0); assert.match(bodyLines(m, t).join(' '), /Your hands know this kind of work/); assert.equal(m.body.told.filter((x) => /^hands/.test(x)).length, 1);
  const tired = (b) => bodyStep(home({ needs: { ...home().needs, rest: 50 } }), { ...m, body: { ...m.body, ...b } }, t + 5 * MIN).sim.needs.rest; assert.ok(tired({}) > tired({ knack: {} })); assert.ok(tired({}) - 50 < 0.25, 'it takes the edge off, and is no rest');
  let l = m; for (let i = 0; i < 24 * 90; i++) { t += H; l = bodyStep(home(), l, t).m; } assert.ok(knackOf(l, 'spin') < 0.1);
  const cuts = (knack) => { let n = 0; for (let i = 0; i < 1000; i++) if (slipOf({ ...emptyMind(T), body: { knack } }, { intent: 'scrape the stick with the flake' }, [{ name: 'a sharp flint flake' }], T, () => i / 1000, false)) n++; return n; }; assert.ok(cuts({ cut: 1 }) < cuts({}) && cuts({ cut: 1 }) > 0);
});
test('what he went through before this was kept counts for him, once', () => {
  const m = { ...emptyMind(T), warm: 60, events: Array.from({ length: 4 }, (_, i) => ({ t: T - i * H, kind: 'feeling', label: 'began to shiver' })), tries: [{ t: T - H, intent: 'spin the peg' }, { t: T - 2 * MIN, intent: 'spin it again' }] }, a = bodyStep(home(), m, T).m; assert.ok(Math.abs(a.body.cold - 0.12) < 0.001); assert.ok(a.body.knack.spin > 0.09 && a.body.knack.spin < 0.1); const b = bodyStep(home(), a, T + MIN).m; assert.ok(b.body.knack.spin < 0.1 && b.body.cold <= a.body.cold);
});
test('Quill gets used to it too, by his own measure', () => {
  let sim = home({ weather: { kind: 'snow', tempC: -6, windKmh: 30 } }), m = { ...emptyMind(T), weather: sim.weather, quill: { name: 'Quill', warm: 40, warmAt: T, talks: [], things: [], visits: [] } }; for (let i = 1; i < 60 * 24; i++) ({ sim, m } = guestStep(sim, m, T + i * MIN, () => 0.9)); assert.ok(m.quill.hardy >= 0 && m.quill.hardy < 0.3, `${m.quill.hardy}`);
});
