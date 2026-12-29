// The storm of 28 to 30 December: a hoof moved to the back wall fifteen times, a home with no room, waiting on the wind, and a storm without a gap in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as B from './src/bedding.js';
import * as P from './src/piles.js';
import { homeLines } from './src/quiet.js';
import { saidAgain } from './src/errand.js';
import { climate } from './src/climate.js';

const T = Date.UTC(2026, 11, 29, 6), H = 3600_000, at = (id, name, i, o = {}) => ({ id, name, at: T - H, uses: 0, note: '', place: 'burrow', leftAt: T - H, ...life.homeSpot(i), ...o });
const stones = (l) => l.map((i) => at(`h${i}`, 'a carved drum', i)), sim = (w) => ({ ...life.initialState(T, 1337), t: T, pos: { x: life.HOME.x, z: life.HOME.z }, act: null, queue: [], ...(w ? { weather: w } : {}) });
const env = { GEMINI_API_KEY: 'k', GEMINI_BASE_URL: 'http://gemini.test', FAST_MODELS: 'test', THINK_EVERY_MIN: '12', MAX_THINKS_PER_DAY: '5' };
async function put(m, line) {
  const before = globalThis.fetch, reply = `=== THOUGHT ===\nI will set it down.\n=== PLAN ===\nstay in: warming up\n=== PUT DOWN ===\n${line}\n=== END ===`;
  globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: reply }] } }] }), { status: 200 });
  try { return (await brain.think(sim(), { ...brain.emptyMind(T), started: T - 1e8, packNext: 200, ...m }, T, 3, {}, env)).m; } finally { globalThis.fetch = before; }
}
const hoof = (i) => at('o115', 'a hard grey hoof off a dead tree', i), find = (m, id) => m.out.find((o) => o.id === id), said = (m, re) => m.events.some((e) => re.test(`${e.label || ''} ${e.text || ''}`));

test('the back wall is a place: a thing put there is said to be there, and is not moved again', async () => {
  const m = await put({ out: [...stones([0, 1, 2, 3, 4, 5, 6]), hoof(7)] }, 'o115 | the floor by the back wall | to dry'); assert.ok(B.byBack(find(m, 'o115'))); assert.ok(said(m, /left a hard grey hoof .* on the floor by the back wall/)); assert.match(brain.homeLine(m), /On the floor by the back wall: a hard grey hoof/);
  const again = await put({ out: m.out }, 'o115 | by the back wall | to dry'); assert.equal(find(again, 'o115').leftAt, find(m, 'o115').leftAt); assert.ok(said(again, /saw that a hard grey hoof .* by the back wall of the burrow already/)); assert.ok(!said(again, /left a hard/));
});
test('with no room there he is told what lies there, and nothing is shuffled about the floor', async () => {
  const m = await put({ out: [...stones([0, 1, 2, 3, 4, 5, 6, 11, 12]), hoof(7)] }, 'o115 | by the back wall | to dry'), o = find(m, 'o115'); assert.equal(o.leftAt, T - H); assert.ok(said(m, /no room by the back wall for a hard grey hoof.*a carved drum/));
});
test('once it is done it is not said to be undone', () => {
  const text = 'I will set the hard grey hoof against the back wall now, out of the draught.', thoughts = [0, 1, 2, 3, 4].map((k) => ({ at: T - (6 - k) * 20 * 60_000, text })), m = { thoughts, events: [] };
  assert.ok(saidAgain(m, T)); assert.equal(saidAgain({ ...m, events: [{ t: T - 60_000, kind: 'make', label: 'left a hard grey hoof off a dead tree on the floor by the back wall of the burrow' }] }, T), null);
});
test('on the ledge it is by the back wall as well, and that counts as done', async () => {
  const text = 'I will set the hard grey hoof against the back wall now, out of the draught.', m = await put({ out: [hoof(7)] }, 'o115 | by the back wall | to dry'), thoughts = [0, 1, 2, 3, 4].map((k) => ({ at: T - (6 - k) * 20 * 60_000, text }));
  assert.ok(said(m, /left a hard grey hoof .* on the ledge in the burrow, by the back wall/)); assert.equal(saidAgain({ thoughts, events: m.events }, T), null);
});
test('sticks go with sticks and charcoal with charcoal, in one place, and each is still itself', async () => {
  const full = [...stones([1, 2, 3, 4, 5, 6, 8, 9, 10, 12]), at('p31', 'a small piece of charcoal', 0), at('p32', 'three pieces of charcoal', 11), at('p33', 'a stiff grey stick', 7)];
  assert.deepEqual(B.roomIn(full, []), { ledge: 0, floor: 0, stores: 0 }); assert.match(brain.homeLine({ out: full }), /charcoal in 2 places/);
  const m = await put({ out: full, pack: [{ id: 'p9', name: 'four loose sticks', at: T, uses: 0 }] }, 'p9 | the floor of the burrow | dry\np32 | the ledge | with the other'); assert.equal(m.pack.length, 0);
  const piles = P.homePiles(m.out); assert.equal(piles.get('p9'), piles.get('p33')); assert.ok(piles.get('p9')); assert.equal(piles.get('p31'), piles.get('p32')); assert.equal(B.roomIn(m.out, []).floor, 1);
  const shown = brain.publicState(sim(), m, T).out; assert.equal(shown.find((o) => o.id === 'p32').pile, piles.get('p31')); assert.ok(!/charcoal in/.test(brain.homeLine(m)));
  for (const n of ['a small strung bow', 'crossed stick lashing', 'rough wooden pegs', 'lashed bow stick']) assert.equal(P.homeKind(at('x', n, 0)), null, n); assert.equal(P.homeKind(at('x', 'a stiff grey stick', 0, { dear: { on: true } })), null);
});
test('in a wind he is told that it is outside, and how long he has waited on it. Not in still air, and not when he is out', () => {
  const w = { kind: 'snow', tempC: -1, windKmh: 30 }, m = { ...brain.emptyMind(T), thoughts: [1, 2, 3].map((k) => ({ at: T - k * H, text: 'When the wind drops I will try the fire again.' })) }, l = homeLines(sim(w), m, T).join(' ');
  assert.match(l, /does not reach in here/); assert.match(l, /in 3 of your thoughts/); assert.doesNotMatch(l.split('In the burrow there is room')[0], /fire|spin/); assert.doesNotMatch(homeLines(sim({ ...w, windKmh: 6 }), m, T).join(' '), /does not reach in here/); assert.doesNotMatch(homeLines({ ...sim(w), pos: { x: 0, z: 2 } }, m, T).join(' '), /does not reach in here/);
});
test('a long storm has calm spells in it, and stays as cold as it was', () => {
  const S = Date.UTC(2026, 11, 28), l = Array.from({ length: 3 * 96 }, (_, i) => climate(S + i * H / 4)); let run = 0, most = 0, still = 0; for (const w of l) { run = w.rainMm && w.windKmh >= 18 ? run + 0.25 : 0; most = Math.max(most, run); if (!w.rainMm && w.windKmh < 14) still += 0.25; } assert.ok(most <= 14, `${most} h`); assert.ok(still >= 10, `${still} h`);
  assert.deepEqual(climate(S), climate(S)); for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i].windKmh - l[i - 1].windKmh) < 20, 'it does not stop from one moment to the next');
});
test('a bow that is a little damp is fit to use, sounds true, and is not what he waits for', async () => {
  const W = await import('./src/weathering.js'), { soundOf } = await import('../docs/music.js'), D = await import('./src/bowdry.js'), bow = (wet) => ({ id: 'p108', name: 'a small strung bow', note: 'A springy stick held in a curve by a cord.', wet, at: T, uses: 0, dear: { why: 'it is the small strung bow I spin with, and I want it near me while it dries', on: true } });
  assert.match(W.conditionOf(bow(32)).text, /fit to use/); assert.doesNotMatch(W.conditionOf(bow(32)).text, /damp|dry/); assert.match(W.conditionOf(bow(60)).text, /damp/); assert.equal(W.conditionOf({ name: 'a stiff grey stick', wet: 32 }).text, 'not quite dry'); assert.equal(soundOf(bow(32)).slack, 0); assert.equal(soundOf(bow(60)).slack, 1);
  const snow = { kind: 'storm', tempC: -1, rainMm: 8, windKmh: 35 }; assert.equal(W.airAt(snow, 'pack').rain, 0); assert.ok(W.airAt({ ...snow, tempC: 6 }, 'pack').rain > 0); assert.ok(W.airAt(snow, 'open').rain > 0);
  const m = { ...brain.emptyMind(T), pack: [bow(32)], lessons: [1, 2].map((k) => ({ at: T - k, by: 'hands', times: 1, text: 'playing the small strung bow: It was damp and slack, and every sound in it was dull.' })) }, o = D.bowDry(m, T);
  assert.equal(o.pack[0].wet, 16); assert.equal(o.pack[0].dear.why, 'it is the small strung bow I spin with'); assert.equal(o.lessons.length, 1); assert.match(o.events.at(-1).label, /dried in his lap/); assert.equal(D.bowDry(o, T + 1), o); assert.equal(D.bowDry({ ...m, pack: [bow(70)] }, T).pack[0].wet, 70);
  assert.ok(D.staleBow(o, 'The small strung bow is still damp in my pack.')); assert.ok(!D.staleBow(o, 'I will spin with the strung bow.')); assert.ok(!D.staleBow({ pack: [bow(70)] }, 'The bow is damp.'));
});
test('when the wind he waited for has dropped, he is told so', () => {
  const m = { ...brain.emptyMind(T), thoughts: [1, 2, 3].map((k) => ({ at: T - k * H, text: 'When the wind drops I will go out.' })) }, calm = { kind: 'partly', tempC: 1, windKmh: 9 }; assert.match(homeLines(sim(calm), m, T).join(' '), /has dropped/); assert.doesNotMatch(homeLines(sim(calm), { ...m, thoughts: [] }, T).join(' '), /has dropped/); assert.doesNotMatch(homeLines(sim({ ...calm, kind: 'snow' }), m, T).join(' '), /has dropped/);
});
test('on the page a pile lies on one spot, one thing over the next', async () => {
  const THREE = await import('../docs/vendor/three.min.js'), { settleIn } = await import('../docs/home.js'), { heightAt } = await import('../docs/terrain.js'), base = heightAt(life.HOME.x, life.HOME.z) + life.HOME.lift;
  for (const i of [0, 7]) { const p = life.homeSpot(i), make = (pile) => { const g = new THREE.Group(), s = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.08)); s.position.y = 0.04; g.add(s); g.position.set(p.x, base + p.y, p.z); g.rotation.y = Math.atan2(life.HOME.x - p.x, life.HOME.z - p.z); if (pile) g.userData.pile = pile; return g; }, l = [make('sticks 1'), make('sticks 1'), make('sticks 1')]; settleIn(THREE, l); settleIn(THREE, l);
    for (const g of l.slice(1)) assert.ok(Math.hypot(g.position.x - l[0].position.x, g.position.z - l[0].position.z) < 0.05); assert.ok(l[1].position.y > l[0].position.y + 0.04 && l[2].position.y > l[1].position.y + 0.04); assert.ok(l[2].position.y - l[0].position.y < 0.3); }
});
