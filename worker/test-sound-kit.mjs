// A dry and complete fire kit in hands that know it works more often than not; a poor or damp one does not
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as F from './src/fire.js';
const T = 1798654413000, b = life.homeSpot('bed'), snow = { kind: 'snow', tempC: -1.5, windKmh: 22, rainMm: 2 };
const kit = (wet) => [{ id: 'p1', name: 'a pale stick, very light', wood: 'willow', note: 'There is a notch in one side.', wet }, { id: 'p2', name: 'a sharp flint flake', traits: ['sharp'], wet: 15 }, { id: 'p3', name: 'a hard grey hoof off a dead tree', fungus: 'hoof', note: 'There is a notch in the soft brown inside.', wet }, { id: 'p4', name: 'rough wooden pegs', wet }, { id: 'p5', name: 'a small strung bow', wood: 'hazel', wet }];
const fungus = { id: 'p6', name: 'a piece of dried bracket fungus', wet: 13 }, SAY = "scrape fine shavings from the pale stick with the flint flake, pack them into the hoof's notch, and spin the rough peg with the strung bow until a red point shows";
const share = (items, { flames = 5, rubs = 40, say = SAY, deep = 12 } = {}) => { let s = 7, lit = 0; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, m = { rubs, flames: Array(flames).fill({ at: 1, did: 'x' }), fires: [], creations: [], out: [], tries: [], snow: { cm: deep, depth: deep } }; for (let i = 0; i < 3000; i++) if ((F.work(m, { ...life.initialState(T), t: T, pos: b, weather: snow }, { intent: say, ids: items.map((x) => x.id) }, items, [], b, T, rnd) || {}).lit) lit++; return lit / 3000; };
test('dry and complete, it catches more often than not, and a little more with every fire he has made', () => {
  const none = share(kit(16), { flames: 0 }), five = share(kit(16)); assert.ok(none > 0.5 && none < 0.75, `${none}`); assert.ok(five > none + 0.08 && five < 0.92, `${five}`);
});
test('damp wood, no bow or nothing fine to take the glow: as hard as ever', () => {
  assert.ok(share(kit(25)) < 0.3); assert.equal(share(kit(36)), 0); assert.ok(share(kit(16).slice(0, 4), { say: SAY.replace('with the strung bow', 'between my hands') }) < 0.25);
  assert.equal(share(kit(16), { say: "spin the rough peg in the hoof's notch with the strung bow until a red point shows" }), 0); assert.equal(F.glows(0.6, 5), 0.15); assert.ok(F.glows(9, 9) <= 0.9);
});
test('dry fungus holds the glow while he clears the snow; damp fungus does not', () => {
  const sit = (wet) => { const items = [...kit(16), { ...fungus, wet }], seen = new Set(); for (let i = 0; i < 400; i++) { const r = F.work({ rubs: 40, flames: Array(5).fill({}), fires: [], creations: [], out: [], tries: [], snow: { cm: 12, depth: 12 } }, { ...life.initialState(T), t: T, pos: b, weather: snow }, { intent: SAY.replace('pack them', 'pack them and the dry bracket fungus'), ids: [] }, items, [], b, T); if (r) seen.add(r.fact); } return [...seen].join(' '); };
  const dry = sit(13); if (/snow/.test(dry)) { assert.match(dry, /went on glowing at one edge/); assert.doesNotMatch(dry, /burned down before he was through/); } assert.doesNotMatch(sit(60), /went on glowing/);
});
import * as Fl from './src/flames.js';
import * as Lg from './src/legs.js';
import { trueDust, stopped } from './src/spinning.js';
import * as B from './src/brain.js';
const FIVE = "scrape fine curls from the pale stick, lay them loose in the hoof's notch with the bracket fungus over them, and spin the rough peg with the strung bow to see whether a red point shows";
test('five things written down and the flake in his pack: he scrapes with it all the same', () => {
  const [stick, flake, hoof, pegs, bow] = kit(16), pack = [stick, flake, hoof, pegs, bow, fungus], ids = ['p1', 'p6', 'p5', 'p4', 'p3'], r = Fl.inHand({ pack, out: [] }, { ids, intent: FIVE }); assert.ok(r.ids.includes('p2'));
  assert.ok(share(r.ids.map((id) => pack.find((i) => i.id === id)), { say: FIVE }) > 0.6);
  const bare = pack.filter((i) => i !== flake), none = Fl.inHand({ pack: bare, out: [] }, { ids, intent: FIVE }); assert.deepEqual(none.ids, ids); assert.match(Fl.missed(none, bare), /nothing with an edge/); assert.equal(share(bare, { say: FIVE }), 0);
  assert.ok(!Fl.inHand({ pack, out: [] }, { ids: ['p3', 'p4', 'p5'], intent: "spin the rough peg in the hoof's notch with the strung bow to get a red point" }).ids.includes('p2'));
});
test('a red point with dry bracket fungus by it goes on glowing in that, and can be blown into shavings after', () => {
  const [stick, , hoof, , bow] = kit(16), say = 'spin the pale stick in the soft brown inside of the hoof with the strung bow, the fungus loose beneath, to get a red point', items = [stick, hoof, bow, fungus], m = { rubs: 40, flames: Array(5).fill({}), fires: [], creations: [], out: [], tries: [] }, sim = { ...life.initialState(T), t: T, pos: b, weather: snow };
  let r; for (let i = 0; i < 200 && !(r && r.edit.p6); i++) r = F.work(m, sim, { intent: say, ids: [] }, items, [], b, T); assert.ok(r.edit.p6.ember > T); assert.match(r.fact, /red edge crept into that/); assert.ok(!r.lit);
  const next = F.work(m, sim, { intent: 'blow on the glowing fungus with the shavings against it', ids: [] }, [{ ...fungus, ...r.edit.p6 }, { id: 'p9', name: 'pale wood shavings', wood: 'willow', wet: 12 }], [], b, T + 60_000, () => 0); assert.ok(next.lit);
});
test('the soft inside of the hoof takes the glow too, when he spins in it and it is dry', () => {
  const [stick, , hoof, , bow] = kit(16), m = { rubs: 40, flames: Array(5).fill({}), fires: [], creations: [], out: [], tries: [] }, sim = { ...life.initialState(T), t: T, pos: b, weather: snow }, go = (h) => { for (let i = 0; i < 300; i++) { const r = F.work(m, sim, { intent: 'spin the pale stick in the soft brown inside of the hoof with the strung bow, to get a red point', ids: [] }, [stick, h, bow], [], b, T); if (/red point/.test(r.fact)) return r; } return null; };
  const r = go(hoof); assert.ok(r.edit.p3.ember > T); assert.match(r.fact, /soft brown inside of the hoof, and a red edge/); assert.ok(!r.lit); assert.ok(!go({ ...hoof, wet: 60 })?.edit?.p3);
});
test('what stopped him is told as it was, the replay has him spin in the hoof, and a word from a talk is no skill', () => {
  assert.match(stopped({ notch: true, by: 'fresh wood shavings' }), /stop for breath.*shavings were still pale and dry/); assert.equal(Fl.howFar(`It smoked. ${stopped({ notch: true, by: 'fresh wood shavings' })}`), 2);
  const o = trueDust({ tries: [{ t: 1, what: 'It smoked. He had only a pinch of dust there when he stopped, and it stopped smoking as soon as the wood did.' }], events: [{ t: 1, kind: 'x' }] }); assert.doesNotMatch(o.tries[0].what, /pinch/); assert.equal(trueDust(o), o);
  const legs = Lg.legsOf(SAY.replace('pack them', 'pack them and the dry bracket fungus'), [fungus, ...kit(16)], ''); assert.match(legs.at(-1).work.name, /hoof/); assert.equal(legs[0].act, 'scrape');
  const m = { ...B.emptyMind(T), earned1: 1, levels: {}, practice: { curls: 11, knots: 11 }, interests: [{ name: 'Curls', strength: 2, why: 'the snail with the chipped shell talked about it' }, { name: 'knots', strength: 3, why: 'they hold' }] }, e = B.tick({ ...life.initialState(T), t: T }, m, T + 60_000).m.events.filter((x) => x.kind === 'skill').map((x) => x.label).join(); assert.match(e, /knots/); assert.doesNotMatch(e, /Curls/);
});
test('a glow that he has is blown into curls he cuts for it, and the stick he cut them off stays his', () => {
  const [stick, flake] = kit(16), lit = { ...fungus, ember: T + 3_600_000 }, m = { rubs: 40, flames: [], fires: [], creations: [], out: [], tries: [], pack: [stick, flake, lit] }, sim = { ...life.initialState(T), t: T, pos: b, weather: snow };
  for (const say of ['scrape fine curls from the pale stick onto the glowing bracket fungus and blow on it to get a flame', 'hold dry shavings from the pale stick to the glowing edge of the fungus and blow']) { const r0 = Fl.inHand(m, { ids: ['p6', 'p1'], intent: say }); assert.ok(r0.ids.includes('p2'), say); const r = F.work(m, sim, r0, r0.ids.map((id) => m.pack.find((i) => i.id === id)), [], b, T); assert.ok(r.lit, r.fact); assert.match(r.fact, /fresh wood shavings/); assert.ok(!r.used.includes('p1')); }
  assert.ok(!F.work(m, sim, { ids: [], intent: 'blow on the glowing fungus' }, [lit], [], b, T).lit);
});
test('glowing bracket and two sticks laid to a fire feed it: nobody roasts a bracket', async () => {
  const { notDinner } = await import('./src/spinning.js'), { heatFor } = await import('./src/heat.js'); assert.equal(heatFor([fungus]), null); assert.equal(heatFor([kit(16)[2]]), null); assert.ok(heatFor([{ name: 'a brown mushroom' }]));
  const lit = { ...fungus, ember: T + 3_600_000 }, two = { id: 'p7', name: 'two short pieces of stick', wet: 14 }, m = { rubs: 40, flames: [], fires: [{ id: 'f7', x: b.x, z: b.z, state: 'flames', fuel: 0.3, last: T }], creations: [], out: [], tries: [] };
  const r = F.work(m, { ...life.initialState(T), t: T, pos: b, weather: snow }, { ids: [], intent: 'lay the glowing fungus against the low embers, blow on it, and add the two short sticks to feed the fire to keep a flame going in the burrow' }, [lit, two], [], b, T); assert.ok(!r.bake); assert.ok(r.used.includes('p7')); assert.ok(r.fires[0].fuel > 0.4, `${r.fires[0].fuel}`);
  const o = notDinner({ pack: [], baking: [{ item: lit, heat: 'cooked', fire: 'f7' }] }); assert.equal(o.pack[0].name, fungus.name); assert.equal(o.baking.length, 0); assert.equal(notDinner(o), o);
  assert.equal(notDinner({ pack: [], out: [{ id: 'q', name: 'cooked piece of dried bracket fungus', cooked: 1 }] }).out[0].name, fungus.name);
});
