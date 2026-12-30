// The wind has dropped: he is told so, what he said in the storm is not read back as if it still held, and he can feel that he has been in for a long time
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as W from './src/weatherwas.js';
import { lastThoughts, settledLines } from './src/settled.js';
import { saidAgain } from './src/errand.js';
import { unfinishedLines } from './src/unfinished.js';
import { warmthLines } from './src/warmth.js';
const T = Date.UTC(2026, 11, 29, 14), H = 3600_000, still = { kind: 'partly', tempC: 1.1, windKmh: 9, rainMm: 0 }, gale = { kind: 'snow', tempC: -1, windKmh: 33, rainMm: 1 };
const sim = (w = still) => ({ ...life.initialState(T, 1337), t: T, pos: { x: life.HOME.x, z: life.HOME.z }, act: null, queue: [], weather: w, needs: { belly: 56, rest: 62, social: 85, curiosity: 94, comfort: 100 }, chill: 62, warmTo: 58 });
const mind = (o = {}) => ({ ...brain.emptyMind(T), weather: still, warm: 62, warmAt: T, ...o });
test('calm is said in so many words, and wind is said as it was before', () => {
  assert.equal(life.weatherTold(still), 'partly cloudy, 1°C, hardly any wind, and nothing falling'); assert.equal(life.weatherTold(gale), life.weatherSentence(gale)); assert.doesNotMatch(life.weatherTold({ ...still, kind: 'snow' }), /nothing falling/); assert.equal(life.weatherTold({ kind: 'clear', tempC: 5 }), life.weatherSentence({ kind: 'clear', tempC: 5 }));
  assert.match(warmthLines(sim(), mind(), T).join(' '), /hardly any wind, you could be out in the open for roughly/); assert.match(warmthLines(sim(), mind(), T).join(' '), /pond shallows: .*radio/);
});
test('what he said of the storm is not read back once it is over, and in the storm it is', () => {
  const thoughts = [{ at: T - 9 * 60_000, text: 'I am fed and rested, and the wind is still blowing hard past the mouth of the burrow. I would like to look at the clay again. When the wind drops I will go to the deep wood and see what is there.' }];
  const now = lastThoughts(mind({ thoughts }), T)[0].text; assert.doesNotMatch(now, /blowing hard/); assert.match(now, /clay again/); assert.match(now, /When the wind drops I will go/);
  assert.match(lastThoughts(mind({ thoughts, weather: gale }), T)[0].text, /blowing hard/); assert.ok(W.oldWeather('The wind has dropped at last.', gale)); assert.ok(!W.oldWeather('I will mend the low stone wind screen.', still)); assert.ok(!W.oldWeather('The snow is deep by the door.', still)); assert.ok(W.oldWeather('The snow is still falling.', still));
  assert.equal(W.asItIs('It is dusk, snowing at about minus one. My belly is full. That needs the wind to drop. For now I will go home and rest.', still), 'My belly is full.');
});
test('a wait that is over is not held up to him as a thing undone, and one with a purpose is', () => {
  const thoughts = [0, 1, 2, 3, 4].map((k) => ({ at: T - (6 - k) * 20 * 60_000, text: 'I will keep watching the burrow mouth here until the wind drops tonight.' })); assert.ok(saidAgain(mind({ thoughts, weather: gale }), T)); assert.equal(saidAgain(mind({ thoughts }), T), null);
  const meant = [{ at: T - 5 * H, text: 'When the wind drops I will go out to the deep wood and try the fire again.' }]; assert.match(unfinishedLines(mind({ thoughts: meant }), T).join(''), /wind has dropped since you said that/); assert.doesNotMatch(unfinishedLines(mind({ thoughts: meant, weather: gale }), T).join(''), /has dropped/);
  const same = Array.from({ length: 5 }, (_, k) => ({ at: T - k * 60_000, text: `The wind blows, thing number ${k}.` })); assert.doesNotMatch(settledLines(sim(), mind({ thoughts: same }), T).join(' '), /\bwind\b/);
});
test('when it drops he notices, once, and thinks soon. A short lull is nothing', () => {
  const a = W.windStep(mind({ weather: gale, nextThinkAt: T + 9 * H }), T), b = W.windStep({ ...a, weather: still }, T + 2 * H); assert.equal(b.nextThinkAt, T + 2 * H + 60_000); assert.match(b.events.at(-1).label, /wind dropped/); assert.equal(W.windStep(b, T + 3 * H), b);
  assert.equal(W.windStep({ ...a, weather: still }, T + 600_000).events.length, a.events.length);
});
test('hours indoors with nothing the matter make him restless; cold, hungry, in a storm or lately out, they do not', () => {
  let m = mind({ cooped: { v: 0.3, at: T - 4 * H } }); const p = { x: life.HOME.x, z: life.HOME.z }; for (let t = T - 4 * H; t <= T; t += 10 * 60_000) m = W.indoorsStep(m, p, t); assert.ok(m.cooped.v > 0.8);
  const l = W.legsLines(sim(), m, T).join(''); assert.match(l, /restless/); assert.doesNotMatch(l, /should|go out|workshop|fire/); for (const [s, x] of [[sim(gale), m], [{ ...sim(), needs: { ...sim().needs, belly: 20 } }, m], [sim(), { ...m, warm: 45 }], [sim(), { ...m, cooped: { v: 0.4, at: T } }], [{ ...sim(), pos: { x: 0, z: 2 } }, m]]) assert.deepEqual(W.legsLines(s, x, T), []);
});
test('sitting still does not wear him out, and lying down rests him a little', () => {
  const after = (what) => { const s = { ...sim(), queue: [{ a: 'stay', what, minutes: 20 }] }; return life.advance(s, T + 20 * 60_000).state.needs.rest; }; assert.ok(Math.abs(after('sit') - 62) < 0.7, after('sit')); assert.ok(after('lie') > 65 && after('lie') < 70, after('lie'));
});
test('lying down warm is resting, and lying down cold is to get warm; sitting at the mouth again and again is not new each time', () => {
  assert.match(life.stayPlan(sim(), 'lie').doing, /resting/); assert.match(life.stayPlan({ ...sim(), chill: 40 }, 'lie').doing, /to get warm/);
  const go = (s) => life.advance({ ...s, queue: [{ a: 'stay', what: 'door' }] }, T + 60_000).state.act.segs.at(-1).restores; assert.ok(go(sim()).curiosity > 0); assert.equal(go({ ...sim(), cooldowns: { 'burrow:in': T + H } }).curiosity, undefined);
});
