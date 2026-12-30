// What he decides on, he gets to do: nothing is dropped without a word, software waits are not told as tiredness, and what was interrupted is taken up again.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as B from './src/brain.js';
import * as trial from './src/trial.js';
import { already } from './src/remember.js';
import { EDGED } from './src/legs.js';
import { wantsThought } from './src/interrupted.js';

const T = Date.UTC(2026, 11, 30, 15, 19, 2), MIN = 60_000, env = { ANTHROPIC_API_KEY: 'x', CLAUDE_FAST_MODEL: 'm', THINK_EVERY_MIN: '12' };
const says = (text) => { const b = { content: [{ type: 'text', text }], stop_reason: 'end_turn' }; return { ok: true, status: 200, headers: new Map(), json: async () => b, text: async () => JSON.stringify(b) }; };
const judged = async () => says(JSON.stringify({ what_happens: 'It gave a little and sprang back.', used_up: [], worn: [], new_items: [], changes: [], effect: {}, catch: '', high: false, got: false }));
const stick = { id: 'p1', name: 'a dry hazel stick', note: '', traits: ['stiff'], wet: 10, at: T }, reed = { id: 'p2', name: 'a dry reed stem', note: '', traits: ['light'], wet: 10, at: T };
const home = (o = {}) => ({ ...life.initialState(T, 1337), t: T, act: null, queue: [], pos: { x: life.HOME.x, z: life.HOME.z }, needs: { belly: 60, rest: 93, comfort: 100, curiosity: 55, social: 65 }, weather: { kind: 'cloudy', tempC: 4, windKmh: 5 }, ...o });
const mind = (o = {}) => ({ ...B.emptyMind(T), started: T - 1e9, warm: 60, packNext: 9, pack: [stick, reed], ...o });
const reply = (plan, t = []) => `=== THOUGHT ===\nI will bend the stick and see.\n=== PLAN ===\n${plan}\n${t.length ? `=== TRY ===\n${t.join('\n')}\n` : ''}=== END ===`;
const think = (sim, m, now, text) => { B.HEALTH.counts = {}; let n = 0; return B.think(sim, m, now, 0, {}, env, async () => (n++ ? judged() : says(text))); };
// the real order of things, a minute at a time
async function live(sim, m, from, minutes, step = MIN) { let now = from; for (; now < from + minutes * MIN; now += step) { sim = life.advance(sim, now).state; ({ sim, m } = await B.tryStep(sim, m, now, env, judged)); } return { sim, m, now }; }

test('15:13 to 15:19 again: a second go a few minutes after the first is done, not refused', async () => {
  const r = await think(home(), mind({ tryAt: T - 321_000 }), T, reply('stay in: bending the stick', ['p1 | to bend the stick and see how far it goes']));
  assert.deepEqual(r.problems.filter((x) => /^TRY/.test(x)), []);
  const e = await live(r.sim, r.m, T, 6); assert.equal(e.m.tries.length, 1); assert.match(e.m.tries[0].intent, /bend the stick/);
});
test('a go written within a breath of the last one waits its turn, is told, and happens once', async () => {
  const r = await think(home(), mind({ tryAt: T - 20_000 }), T, reply('stay in: bending the stick', ['p1 | to bend the stick and see how far it goes']));
  assert.equal(r.m.tryNext.length, 1); assert.ok(r.m.events.some((e) => e.kind === 'later')); assert.equal((r.m.tries || []).length, 0);
  const e = await live(r.sim, r.m, T, 12); assert.equal(e.m.tries.length, 1); assert.equal(e.m.tryNext.length, 0);
});
test('sitting about gives way to what he had decided to do, a meal does not', async () => {
  const seg = (use) => ({ kind: 'stay', start: T - 5 * MIN, end: T + 30 * MIN, intent: { a: 'stay' }, segs: [{ k: 'do', use, start: T - 5 * MIN, end: T + 30 * MIN, at: { x: life.HOME.x, z: life.HOME.z } }] }), next = { tryNext: [{ ids: ['p1'], intent: 'to bend the stick', home: true }], tryNextAt: T };
  const a = await B.tryStep(home({ act: seg('stay') }), mind(next), T, env, judged); assert.equal(a.m.tries.length, 1); assert.equal(a.sim.act, null);
  const b = await B.tryStep(home({ act: seg('feed') }), mind(next), T, env, judged); assert.equal(b.m.tryNext.length, 1); assert.equal((b.m.tries || []).length, 0);
});
test('what he needs from the workshop shelf is really fetched, a minute at a time', async () => {
  const m = mind({ workshop: { nextId: 9, items: [{ id: 'o5', name: 'a pale stick, very light', where: 'shelf', from: 'pack', at: T }] } });
  const r = await think(home(), m, T, reply('stay in: bending the pale stick', ['o5 | to bend the pale stick and see how far it goes'])); assert.ok(r.m.pendingTry && r.m.pendingTry.fetch);
  const e = await live(r.sim, r.m, T, 15); assert.equal(e.m.tries.length, 1, 'he got it and did it'); assert.equal(e.m.pendingTry, null);
});
test('a thing he was on his way to do is taken up again after a new plan, and looked at afresh', async () => {
  const m = mind({ workshop: { nextId: 9, items: [{ id: 'o5', name: 'a pale stick, very light', where: 'shelf', from: 'pack', at: T }] } });
  const r = await think(home(), m, T, reply('stay in: bending the pale stick', ['o5 | to bend the pale stick and see how far it goes']));
  const cut = { ...r.sim, act: null, queue: [{ a: 'stay', what: 'sit' }] }; // the plan was replaced
  const e = await live(cut, r.m, T, 25); assert.equal(e.m.tries.length, 1);
  const gone = await live(cut, { ...r.m, workshop: { nextId: 9, items: [] } }, T, 25);
  assert.equal((gone.m.tries || []).length, 0, 'nothing is done with what is not there'); assert.equal(gone.m.pendingTry, null);
  assert.ok(gone.m.events.some((x) => x.kind === 'later' && x.text)); assert.match(gone.m.interruptedTries[0].text, /pale stick/); assert.ok(gone.m.rethinkAt);
});
test('a newer decision stands, and the older one is not lost', async () => {
  const m = mind({ tryNext: [{ ids: ['p2'], intent: 'to split the reed' }], tryNextAt: T });
  const r = await think(home(), m, T, reply('stay in: bending the stick', ['p1 | to bend the stick and see how far it goes']));
  assert.ok(!r.m.tryNext.some((x) => /reed/.test(x.intent))); assert.match(r.m.interruptedTries[0].text, /split the reed/); assert.ok(r.m.events.some((e) => e.kind === 'later' && /reed/.test(e.label)));
});
test('work said in a plan is done, several things in order, and not only sat with', async () => {
  const L = trial.meantTries(mind(), [{ a: 'stay', said: 'bending and shaving the hazel stick' }, { a: 'stay', said: 'splitting the reed stem' }, { a: 'stay', said: 'twisting the reed if it splits well' }, { a: 'stay', said: 'keeping the cut on my hand clean by the stick' }], T);
  assert.equal(L.length, 2); assert.deepEqual(L.map((x) => x.ids[0]), ['p1', 'p2']);
});
test('put off until he is warm, it comes back to him when he is', async () => {
  const r = await think(home(), mind({ warm: 38 }), T, reply('stay in: warming up first, then shaving the hazel stick'));
  assert.equal((r.m.tries || []).length + (r.m.pendingTry ? 1 : 0), 0); assert.match(r.m.interruptedTries[0].text, /shaving/);
  assert.equal(wantsThought(r.sim, { ...r.m, warm: 40 }, T + 10 * MIN), false); assert.equal(wantsThought(r.sim, { ...r.m, warm: 55 }, T + 10 * MIN), true);
});
test('after a go he thinks about what came of it, once', () => {
  const sim = home({ queue: [{ a: 'stay' }] }), m = mind({ thoughts: [{ at: T, text: 'a', plan: [] }], tries: [{ t: T, intent: 'x', what: 'y' }] });
  assert.equal(wantsThought(sim, m, T + 30_000), false); assert.equal(wantsThought(sim, m, T + 2 * MIN), true);
  assert.equal(wantsThought(sim, { ...m, thoughts: [{ at: T + 2 * MIN, text: 'b', plan: [] }] }, T + 9 * MIN), false);
  assert.equal(wantsThought(home({ queue: [{ a: 'use', place: 'pond' }] }), m, T + 2 * MIN), false, 'his own plan comes first');
});
test('one refusal brings one more thought, not a string of them', async () => {
  const bad = reply('stay in: sitting', ['p77 | to bend it and see how far it goes']); let r = await think(home(), mind(), T, bad); assert.ok(r.m.rethinkAt > T); assert.match(r.m.interruptedTries[0].text, /bend it/);
  const t2 = r.m.rethinkAt; r = await think(r.sim, r.m, t2, bad); assert.ok(!r.m.rethinkAt);
});
test('spinning the peg is not something he has set aside to dry', () => {
  const t = { t: T - 3600_000, intent: 'set the peg in the notch and spin it with the bow, to see whether a red point comes', names: ['a dry hazel stick'], made: [] };
  assert.equal(already(mind({ tries: [t] }), { ids: ['p1'], intent: t.intent }, T, () => 'dry'), null);
});
test('no waiting time is told as tiredness or soreness', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), dir = new URL('./src/', import.meta.url);
  for (const f of readdirSync(dir)) if (f.endsWith('.js')) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /you are still tired from|your hands are tired of|fingers are still sore|hands still sting|you are still taking in/, f);
});
test('a flake with its edge crushed in places still has an edge', () => { assert.ok(EDGED({ name: 'a sharp flint flake', note: 'the edge is crushed in places.', traits: ['sharp'] })); assert.ok(!EDGED({ name: 'a flint flake', note: 'The edge is crushed.', traits: ['sharp'] })); });
test('a flame made in the burrow is not dropped in the snow at the door: he clears a place for it, and that costs him some of them', async () => {
  const F = await import('./src/fire.js'), items = [{ id: 'a', name: 'a rough wooden peg', wet: 10 }, { id: 'b', name: 'a pale stick', wood: 'willow', note: 'There is a notch in one side.', wet: 10 }, { id: 'c', name: 'a small strung bow', wet: 10 }, { id: 'd', name: 'pale wood shavings', wet: 10 }], m = { ...B.emptyMind(T), rubs: 40, fires: [], creations: [], out: [], snow: { deep: 0.3, top: 0.3, fallen: 2, wet: 0, at: T } }, p = { x: life.HOME.x, z: life.HOME.z };
  const go = (intent) => { let lit = 0; for (let k = 0; k < 4000; k++) if (F.work(m, home(), { ids: [], intent }, items, [], p, T).lit) lit++; return lit / 4000; };
  const plain = go("spin the peg in the stick's notch with the bow over the shavings to get a red point"), ready = go("clear the snow by the door, then spin the peg in the stick's notch with the bow over the shavings to get a red point"); assert.ok(plain > 0.15 && plain < ready - 0.05, `${plain} ${ready}`); assert.ok(ready < 0.9);
});

// ---- the winter loop: cold is a warning, being numb is a limit ----
const WA = await import('./src/warmth.js'), frost = { kind: 'overcast', tempC: -0.3, windKmh: 9 }, shop = life.PLACES.workshop;
const going = (intent, from, to) => ({ kind: 'go', place: intent.place, start: T - MIN, end: T + 5 * MIN, intent, segs: [{ k: 'walk', start: T - MIN, end: T + MIN, from, to, path: [from, to] }] });
test('lying still that can bring him no further than a shiver is let go of, and numb he stays in', () => {
  const wet = { ...mind({ warm: 34, warmAt: T - MIN }), roof: { damp: 0.86, stage: 3, seen: 3, at: T, snow: 0 }, weather: frost }, sim = home({ weather: frost, queue: [{ a: 'stay', what: 'lie', minutes: 8, warmup: true }, { a: 'go', place: 'workshop', for: 'fetch the clay' }] });
  const aim = (WA.feel(sim, wet, T).f + 4) * 6.25; assert.ok(aim < life.SHIVERS, `the room brings him to ${aim}`);
  assert.deepEqual(WA.warmthStep(sim, wet, T).sim.queue.map((q) => q.place || q.what), ['workshop']);
  assert.ok(WA.warmthStep(sim, { ...wet, warm: 22 }, T).sim.queue.some((q) => q.warmup), 'numb with cold he stays');
  assert.match(WA.warmthLines(sim, wet, T).join(' '), /Cold comes down off the wet earth of the roof/); assert.doesNotMatch(WA.warmthLines(sim, { ...wet, roof: undefined }, T).join(' '), /wet earth of the roof/);
});
test('shivering he sees through an errand near home, not a stroll, and turns back before he is numb', () => {
  const at = { x: (life.HOME.x + shop.x) / 2, z: (life.HOME.z + shop.z) / 2 }, base = (intent) => home({ weather: frost, pos: at, act: going(intent, at, { x: shop.x, z: shop.z }), queue: [{ a: 'go', place: 'burrow' }] }), m = (warm) => mind({ warm, warmAt: T - MIN, weather: frost });
  const fetches = { a: 'go', place: 'workshop', for: 'fetch the clay' }; assert.ok(WA.warmthStep(base(fetches), m(34), T).sim.act, 'he goes on');
  assert.equal(WA.warmthStep(base({ a: 'go', place: 'workshop' }), m(34), T).sim.act, null, 'a look round is not worth it');
  const cold = WA.warmthStep(base(fetches), m(26.5), T); assert.equal(cold.sim.act, null); assert.equal(cold.sim.queue[0].place, 'burrow');
  const back = cold.sim.queue.filter((q) => q.for === 'fetch the clay'); assert.equal(back.length, 1, 'and it comes after he has warmed up'); assert.ok(cold.sim.queue.indexOf(back[0]) > cold.sim.queue.findIndex((q) => q.warmup));
  const twice = WA.warmthStep(base({ ...fetches, again: 1 }), m(26.5), T); assert.ok(!twice.sim.queue.some((q) => q.for), 'once, and not for ever');
});
test('in his own burrow a shiver does not stop his hands', async () => {
  const sim = home({ weather: frost, warmTo: 44, act: { kind: 'stay', place: 'burrow', start: T - MIN, end: T + 8 * MIN, intent: { a: 'stay', what: 'lie', warmup: true }, segs: [{ k: 'do', start: T - MIN, end: T + 8 * MIN, at: life.HOME, use: 'stay', what: 'lie' }] } });
  const r = await live(sim, mind({ warm: 31, tryNext: [{ ids: ['p1'], intent: 'to bend the stick and see how far it goes' }], tryNextAt: T }), T, 3); assert.equal((r.m.tries || []).length, 1);

});
test('poking at the wet patch in the roof is looking into it and no repair, and a birch stick holds the roof up', async () => {
  const RF = await import('./src/roof.js'), m = { roof: { damp: 0.86, stage: 3, seen: 3, at: T, snow: 0 } }, birch = { id: 'p9', name: 'a stick with peeling white bark', wet: 20 };
  assert.equal(RF.wants({ intent: 'poke the wet patch in the roof to see how deep the wet goes' }), false); assert.equal(RF.wants({ intent: 'press clay over the wet patch in the roof' }), true); assert.equal(RF.wants({ intent: 'patch the roof with clay' }), true);
  const r = RF.work(m, home(), { intent: 'prop a stick under the sagging roof' }, [birch], [], life.HOME, T); assert.equal(r.roof.prop, 1); assert.ok(!r.roof.bark);
  const b = RF.work(m, home(), { intent: 'lay the bark over the roof' }, [{ id: 'p8', name: 'a slab of birch bark', wet: 20 }], [], life.HOME, T); assert.equal(b.roof.bark, 0.3);
});
test('30 December, 16:13: hungry and cold, he eats where he had decided to, and not at the far beach', () => {
  const s0 = home({ knows: undefined, chill: 39, needs: { belly: 28, rest: 91, comfort: 100, curiosity: 90, social: 45 }, weather: frost, found: Object.keys(life.PLACES), cooldowns: {}, ate: ['bugpatch', 'berrybush'] });
  const own = life.advance({ ...s0, queue: [{ a: 'stay', what: 'lie', minutes: 8, warmup: true }, { a: 'use', place: 'bugpatch' }] }, T + 5000); assert.equal(own.state.act.place, 'bugpatch'); assert.ok(!own.events.some((e) => e.kind === 'instinct')); assert.ok(!own.state.queue.some((q) => q.place === 'bugpatch'), 'and only once');
  for (let seed = 1; seed < 12; seed++) { const r = life.advance({ ...s0, seed, queue: [] }, T + 5000).state; const P = life.PLACES[r.act.place]; assert.ok(!P || Math.hypot(P.x - life.HOME.x, P.z - life.HOME.z) < 11, `${r.act.place} is a long way for somebody that cold`); }
});
test('the fur he means is the one on his own ledge, not another one lying out in the storm', async () => {
  const { asFeel } = await import('./src/feel.js'), t = 1798650000000, sim = { ...life.initialState(t, 5), t };
  const out = [{ id: 'w46', name: 'a tuft of soft brown fur', x: 14.7, z: 6.19, wild: true }, { id: 'p111', name: 'a tuft of brown fur', x: 7.66, z: -7.67 }];
  assert.equal(asFeel(sim, { pack: [], out }, { a: 'touch', thing: 'brown fur' }).hold, 'feel:p111');
  assert.equal(asFeel(sim, { pack: [], out }, { a: 'touch', thing: 'tuft of soft brown fur' }).hold, 'feel:w46'); // the other one by its own name
});
const lyingAs = (what, t, said) => ({ ...life.initialState(t, 5), t, pos: { x: life.HOME.x, z: life.HOME.z }, queue: [], act: { kind: 'stay', place: 'burrow', start: t - 60_000, end: t + 3600_000, intent: { a: 'stay', what, ...(said ? { said } : {}) }, segs: [{ k: 'do', use: 'stay', what, place: 'burrow', start: t - 60_000, end: t + 3600_000, at: { x: life.HOME.x, z: life.HOME.z }, doing: 'lying still' }] } });
test('the fur he says he has under him is under him, and is laid there once', async () => {
  const { pullUnder } = await import('./src/feel.js'), { whereIn } = await import('./src/bedding.js'), T = 1798650000000, MIN = 60_000;
  const fur = { id: 'p111', name: 'a tuft of brown fur', x: 7.66, z: -7.67, y: 0.47, place: 'burrow', wet: 10 }, wild = { id: 'w46', name: 'a tuft of soft brown fur', x: 14.7, z: 6.19, place: 'berrybush', wild: true };
  const s = lyingAs('lie', T, 'lying at the back of the burrow with the brown fur under my belly, the cut hand kept still'), m = { ...B.emptyMind(), out: [wild, fur] }, a = pullUnder(s, m, T), it = a.out.find((i) => i.id === 'p111');
  assert.equal(whereIn(it), 'bed'); assert.match(a.events.at(-1).label, /pulled the tuft of brown fur under him/); assert.equal(pullUnder(s, a, T + MIN), a); assert.deepEqual(a.out.find((i) => i.id === 'w46'), wild);
  assert.equal(whereIn(pullUnder(lyingAs('lie', T, 'lying at the back on the brown fur, away from the drips, resting my left hand'), m, T).out.find((i) => i.id === 'p111')), 'bed'); assert.equal(pullUnder(lyingAs('lie', T, 'lying on the floor at the back'), m, T), m);
  assert.equal(pullUnder(lyingAs('lie', T, 'lying still'), m, T), m); assert.equal(pullUnder(lyingAs('sit', T, 'sitting with the brown fur under my belly'), m, T), m);
  const no = { ...B.emptyMind(), out: [wild] }; assert.equal(pullUnder(s, no, T), no);
});
