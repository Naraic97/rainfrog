// Quiet time at home: what his hands find is true, what they do often they get better at, he draws with what lies in there, and what he says he takes home goes home with him
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as L from './src/lapwork.js';
import * as art from './src/art.js';
import { quietStep, homeLines } from './src/quiet.js';
import { handsStep } from './src/hands.js';
import { handlingAt } from '../docs/handling.js';
const T = Date.UTC(2026, 11, 29, 14), MIN = 60_000, H = 60 * MIN;
const at = (id, name, k, o = {}) => ({ id, name, ...life.homeSpot(k), place: 'burrow', leftAt: T - 5 * H, at: T - 5 * H, uses: 0, wet: 5, ...o });
const sim = (o = {}) => ({ ...life.initialState(T, 1337), t: T, pos: { x: life.HOME.x, z: life.HOME.z }, act: null, queue: [], weather: { kind: 'partly', tempC: 1, windKmh: 9, rainMm: 0 }, needs: { belly: 80, rest: 80, social: 85, curiosity: 94, comfort: 100 }, chill: 65, warmTo: 58, ...o });
const things = [at('p1', 'a small piece of charcoal', 0), at('p2', 'a smooth flat stone', 7), at('p3', 'four loose sticks', 8), at('p4', 'a small hand drum', 2)];
const mind = (o = {}) => ({ ...brain.emptyMind(T), out: things, interests: [{ name: 'drum sounds', strength: 3, at: T }], ...o });
test('what he finds fits the thing, goes on to the next, and never says what it is good for', () => {
  let m = mind(), seen = []; for (let k = 0; k < 60; k++) { const l = L.lapThing(m); if (!l) break; seen.push([l.i.id, l.f.say]); m = { ...m, lapFelt: [...(m.lapFelt || []), { id: l.i.id, k: l.f.k, at: T + k, say: l.f.say }] }; }
  assert.ok(seen.length > 6); assert.equal(L.lapThing(m), null); for (let k = 1; k < 4; k++) assert.notEqual(seen[k][0], seen[k - 1][0]);
  const all = seen.map((x) => x[1]).join(' | '); assert.match(all, /charcoal comes off on your fingers, and leaves them black/); assert.match(all, /leaves a black line/); assert.doesNotMatch(all, /\b(?:burn\w*|fire|draw(?:ing)?|picture|you (?:could|should))\b/i);
  assert.doesNotMatch(L.findings(at('p1', 'a small piece of charcoal', 0, { wet: 90 }), things).map((f) => f.say).join(' '), /black/);
});
test('left to himself in there he does these things, sees the thing in his hands, and learns it once', () => {
  let s = sim(), m = mind({ art: [{ id: 'a1', title: 'x', what: 'x' }] }); ({ sim: s, m } = quietStep(s, m, T)); assert.ok(s.indoors.lap && s.indoors.fiddle);
  const some = new Set(Array.from({ length: 40 }, (_, k) => life.quietChoice({ ...s, t: T + k * 4 * MIN }))); assert.ok(some.has('turn') && some.has('fiddle') && some.has('sit'));
  const go = (what) => { s = life.advance({ ...s, act: null, queue: [{ a: 'stay', what, idle: true, minutes: 4 }] }, s.t + 90_000).state; return life.pose(s, s.t); };
  const p = go('turn'); assert.equal(p.stay, 'turn'); assert.match(p.label, /^turning the .* over in his hands$/); const o = quietStep(s, m, s.t).m; assert.equal(o.lapFelt.length, 1); assert.equal(quietStep(s, o, s.t + 1000).m.lapFelt.length, 1);
  assert.equal(o.hands.act, 'turn'); assert.equal(o.hands.shows, o.lapFelt[0].id); assert.equal(handsStep(s, o, s.t).hands, o.hands); assert.ok(handlingAt(o.hands, { ...p, u: 0.5 }).show); assert.ok(!handlingAt(o.hands, { ...p, hold: null }).hide); assert.equal(handsStep({ ...s, act: null }, o, s.t).hands, null);
  assert.match(homeLines(s, o, s.t).join(' '), /own hands have found lately/); assert.ok(brain.publicState(s, o, s.t).hands);
});
test('a thing his hands do often comes better, slowly, and a practised claw can manage more marks', () => {
  let m = mind({ art: [{ id: 'a1', title: 'x', what: 'x' }], out: [] }), said = 0; const act = (k) => ({ ...sim(), indoors: { fiddle: { k: 'marks', doing: 'scratching' } }, queue: [{ a: 'stay', what: 'fiddle', idle: true, minutes: 4 }], t: T + k * 5 * MIN }), first = L.fiddle(m).doing, had = art.marksAllowed(m);
  for (let k = 0; k < 25; k++) { const s = life.advance(act(k), T + k * 5 * MIN + 60_000).state; m = L.lapStep(s, m, s.t); } said = m.events.filter((e) => /hands have got better/.test(e.label)).length;
  assert.equal(m.fiddles.marks.n, 25); assert.equal(said, 2); assert.notEqual(L.fiddle(m).doing, first); assert.equal(art.marksAllowed(m), had + 8);
});
test('charcoal that lies in the burrow draws on the wall, wears down, and is not to be had from outside', async () => {
  const r = { on: 'wall', ids: ['p1'], what: 'the snow over the bug patch' }, m = mind(); assert.deepEqual(art.canDraw(m, r, T).coals, ['p1']); assert.ok(art.canDraw(m, { ...r, on: 'p2' }, T).item); assert.match(art.canDraw(m, { ...r, on: 'ground' }, T).error, /not in your pack/); assert.match(art.canDraw(m, { ...r, ids: ['zz'] }, T).error, /or in your burrow/);
  const ask = async () => ({ text: JSON.stringify({ title: 'Snow', marks: [1, 2, 3, 4].map((k) => ({ t: 'line', p: [[k, 5], [50, k * 9]], w: 2, c: 0 })), mine: 'It will do.' }) }), pend = { ...m, pendingDraw: { r, at: T } };
  assert.ok((await art.drawStep(sim({ pos: { x: 0, z: 0 } }), pend, T, {}, ask)).pendingDraw, 'he is not at home yet'); const d = await art.drawStep(sim(), pend, T, {}, ask); assert.equal(d.art.length, 1); assert.deepEqual(d.art[0].with, ['a small piece of charcoal']); assert.equal(d.out.find((o) => o.id === 'p1').worn, 1); assert.equal(d.out.length, 4);
  const on = await art.drawStep(sim(), { ...m, pendingDraw: { r: { ...r, on: 'p2' }, at: T } }, T, {}, ask); assert.match(on.out.find((o) => o.id === 'p2').name, /with a picture on it/);
});
test('what he says he takes home, he takes', () => {
  const items = [['o1', 'a small strung bow'], ['o2', 'lashed bow stick'], ['o3', 'a flat mat of oak leaves'], ['o4', 'a hard, heavy, knobbly stick']].map(([id, name]) => ({ id, name, where: 'shelf' })), m = { workshop: { items } }, home = [{ a: 'go', place: 'burrow' }], ids = (thought, intents = home) => L.takesHome({ thought, intents }, m);
  assert.deepEqual(ids('The small strung bow is still on the shelf here. I will take the bow and the flat mat of oak leaves home, and try the spin there.'), ['o1', 'o3']); assert.deepEqual(ids('I will take the bow home.', [{ a: 'go', place: 'pond' }]), []);
  assert.deepEqual(ids('I will not take the bow home.'), []); assert.deepEqual(ids('If the bow is dry I might take the bow home.'), []); assert.deepEqual(ids('I will bring a stick back to the burrow.'), []); assert.deepEqual(ids('I will take myself home.'), []);
});
test('what he spins for fire with is in his hands when it lies by him at home, and he is told when it is not', async () => {
  const F = await import('./src/flames.js'), trial = await import('./src/trial.js'), fire = await import('./src/fire.js');
  const out = [at('p104', 'rough wooden pegs', 3, { note: 'Three short, crude pegs.' }), at('p103', 'a pale stick, very light', 4, { wood: 'willow', note: 'There is a notch in one side, black at the bottom.' })], pack = [{ id: 'p112', name: 'a small strung bow', wet: 16, at: T }], items = [{ id: 'o70', name: 'lashed stick tangle', where: 'shelf' }], m = mind({ out, pack, rubs: 20, workshop: { items } });
  const said = 'spinning the crumbled oak dust in the notch of the rough peg with the small strung bow, a bigger pinch, and blowing only when the smoke is thick and a red point shows', req = trial.meantTry(m, [{ a: 'stay', said }], T), full = F.withShelved(m, F.asFire(m, req)); assert.deepEqual([...full.ids].sort(), ['p103', 'p104', 'p112']);
  const by = F.withShelved(m, { ids: ['p112'], intent: 'sitting by the rough pegs with the small strung bow, spinning the oak dust in the notch, and blowing when a red point shows' }); assert.ok(by.ids.includes('p103') && by.ids.includes('p104'));
  const all = [...pack, ...out], here = life.HOME, low = fire.work(m, sim(), full, all, [], here, T, () => 0.99), hi = fire.work(m, sim(), full, all, [], here, T, () => 0); assert.match(low.fact, /smoked/); assert.match(hi.fact, /red point/); assert.ok(!hi.lit);
  assert.match(F.withoutPeg(full, all, low.fact), /^There is no notch in the peg\. The notch is in the pale stick/); const bare = fire.work(m, sim(), full, pack, [], here, T); assert.match(bare.fact, /no stick and no peg/); assert.ok(bare.sure);
});
test('with only the bow there is no dust to see, with the rest the peg stands in the notched stick; and Quill at the pond is not in the burrow', async () => {
  const S = await import('./src/scenes.js'), m = mind(), bow = { id: 'p112', name: 'a small strung bow', wood: 'hazel' }, peg = { id: 'p104', name: 'rough wooden pegs', note: 'Three short, crude pegs.' }, stick = { id: 'p103', name: 'a pale stick, very light', wood: 'willow', note: 'There is a notch in one side.' };
  const intent = 'spinning the crumbled oak dust in the notch of the rough peg with the small strung bow, and blowing only when a red point shows', v = { what: 'It smoked, really smoked, and the dust went dark brown.' };
  const alone = S.sceneOf(m, { intent }, [bow], { what: 'Nothing grew warm.' }); assert.equal(alone.act, 'look'); assert.ok(!alone.smoke); const old = S.scenesPublic({ ...m, tries: [{ t: T, ids: ['p112'], names: ['a small strung bow'], intent, what: 'It grew a little warm.', sc: { act: 'rub', n: 0, end: 'same', work: bow, tool: null } }] })[0]; assert.equal(old.act, 'look');
  const all = S.sceneOf(m, { intent }, [bow, peg, stick], v), l = all.legs.find((x) => x.act === 'drill'); assert.match(l.tool.name, /peg/); assert.match(l.work.name, /pale stick/); assert.match(l.bow.name, /bow/);
  const big = { v: 3, parts: Array.from({ length: 40 }, (_, k) => ({ shape: 'cylinder', size: [0.2, 0.46, 0.2], pos: [k / 100, 0.1, 0], rot: [0, 0, 1.571], color: '#d8c59c', metal: 0.1, glow: false, seg: 10, mat: 'sticks' })) }, seen = S.sceneOf(m, { intent }, [bow, peg, { ...stick, model: big }], v).legs.at(-1).work; assert.ok(!seen.model.rope && seen.model.parts.length === 4);
  for (let x = 4; x < 18; x += 0.5) for (let z = -18; z < 0; z += 0.5) if (!life.inHome({ x, z })) assert.ok(!life.inHome(life.quillAt(1000, 1337, { doing: { kind: 'count', x, z, start: 0, end: 2000 } })), `${x},${z}`);
});
test('a tool he walks to for work at home is fetched and used, what he lays on the bedding is laid down, and the screen says why he sits', async () => {
  const env = { GEMINI_API_KEY: 'k', GEMINI_BASE_URL: 'http://gemini.test', FAST_MODELS: 'test', THINK_EVERY_MIN: '12', MAX_THINKS_PER_DAY: '5' }, plan = 'stay in: laying the small strung bow on the bedding at the back\nwalk the sharp flint flake\nstay in: shaving fine dry slivers from the pale stick with the flint flake\nthink about it';
  const ask = async (out) => { const before = globalThis.fetch; globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: `=== THOUGHT ===\nI want to try a different tinder.\n=== PLAN ===\n${plan}\n=== END ===` }] } }] }), { status: 200 }); try { return await brain.think(sim(), { ...brain.emptyMind(T), started: T - 1e8, packNext: 200, pack: [{ id: 'p112', name: 'a small strung bow', wet: 5, uses: 0, at: T }], out }, T, 3, {}, env); } finally { globalThis.fetch = before; } };
  const flake = (id, x, z) => ({ id, name: 'a sharp flint flake', x, z, y: 0, place: 'log', at2: 'out there', leftAt: T - H, at: T - H, uses: 0 }), stick = at('p103', 'a pale stick, very light', 4), r = await ask([flake('p21', -6.4, -9.8), flake('p81', 5, -3), stick]);
  const ids = r.m.pendingTry.req.ids; assert.ok(ids.includes('p81') && !ids.includes('p21'), 'the nearer one'); assert.ok(ids.includes('p103')); assert.match(r.sim.queue[0].doing, /^picking up /); assert.ok(!r.sim.queue.some((q) => q.a === 'walk')); assert.equal(r.m.out.find((o) => o.name === 'a small strung bow').place, 'burrow');
  const none = await ask([stick]); assert.ok(!/flake/.test(((none.m.pendingTry || {}).spot) || ''), 'there is no flake to fetch');
  const S = { ...sim({ chill: 56, warmTo: 58 }), queue: [{ a: 'go', place: 'log' }] }; assert.match(life.stayPlan(S, 'sit').doing, /getting warm before he goes on/); assert.equal(life.stayPlan({ ...S, chill: 70 }, 'sit').doing, 'sitting quietly in the burrow'); assert.equal(life.stayPlan(S, 'pack', false, true).minutes, 3);
});
test('a flint with a crushed edge is told of as that, and not as his claws; and the one with an edge is the one he goes for', async () => {
  const K = await import('./src/kindle.js'), stick = { id: 'p103', name: 'a pale stick, very light', wood: 'willow', wet: 5 }, flake = { id: 'p81', name: 'a sharp flint flake', wet: 5, traits: ['sharp'] }, worn = { ...flake, note: 'It is a good deal smaller than it was, and the edge is crushed in places.' }, req = { intent: 'scrape fine dry slivers off the pale stick with the flint flake' };
  const w = K.work(req, [stick, { ...worn, note: 'The edge is crushed.' }]); assert.equal(K.work(req, [stick, worn]).made.length, 1, 'crushed only in places, the rest of it still cuts'); assert.match(w.fact, /^The edge of the sharp flint flake is crushed/); assert.equal(w.made.length, 0); assert.match(K.work(req, [stick]).fact, /^His claws/); assert.equal(K.work(req, [stick, flake]).made[0].name, 'some thin wood shavings');
  const { handwork } = await import('./src/quiet.js'), out = [{ ...worn, x: 5, z: -3, place: 'burrowside' }, { ...flake, id: 'p21', x: -6, z: -9, place: 'shrine' }, at('p103', stick.name, 4)], go = (to) => handwork({ intents: [{ a: 'walk', to }, { a: 'stay', said: 'shaving slivers from the pale stick with the flint flake' }] }, { out, pack: [] }).try.ids;
  assert.ok(go('the sharp flint flake').includes('p21')); assert.ok(go('the flint flake lying by my burrow').includes('p81'));
});
test('what another part of him keeps under the name of feeling a thing does not stop him thinking', () => {
  for (const felt of ['feel:p1@5', { at: 1 }, null, undefined]) { const m = { ...mind(), felt }; assert.doesNotThrow(() => L.lapThing(m)); assert.doesNotThrow(() => L.lapLines(m, T)); }
});
