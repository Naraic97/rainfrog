// The workshop he stands in, the paths he wears, what he goes back to, and what goes into a pot
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as warmth from './src/warmth.js';
import * as mud from './src/mud.js';
import * as larder from './src/larder.js';
import * as brain from './src/brain.js';
import { everydayStep } from './src/everyday.js';
import { feelStep } from './src/feel.js';
import { setDown } from './src/setdown.js';
import * as fire from './src/fire.js';
const T0 = Date.UTC(2026, 11, 29, 11), H = 3600_000, W = life.PLACES.workshop, DAY = 24 * H;
const base = () => ({ ...life.initialState(T0, 1337), t: T0, act: null, queue: [], weather: { kind: 'clear', tempC: 2, windKmh: 40 } }), mind = (o = {}) => ({ ...brain.emptyMind(T0), weather: { kind: 'clear', tempC: 2, windKmh: 40 }, ...o });
const until = (s, f, n = 200) => { for (let i = 0; i < n && !f(s); i++) s = life.advance(s, s.t + 20_000).state; return s; };

test('sent to the workshop he goes in by the open front and works at the bench, and comes out the same way', () => {
  const s = until({ ...base(), queue: [{ a: 'go', place: 'workshop' }, { a: 'work', x: W.x, z: W.z, minutes: 5, doing: 'laying things out' }] }, (x) => life.pose(x, x.t).use === 'work'), p = life.pose(s, s.t);
  assert.ok(life.inShed(p) && life.atBench(p), JSON.stringify(p));
  const out = life.route(life.BENCH, { x: 0, z: 0 }), l = (q) => (q.x - life.SHED.x) * life.SHED.ox + (q.z - life.SHED.z) * life.SHED.oz; assert.ok(!life.inShed(out[0]) && l(out[0]) < -life.SHED.hd, 'by the front');
  // from every side he gets in without going through a wall
  for (let k = 0; k < 24; k++) { const a = life.openSpot(life.inShedAt(Math.cos(k * 0.262) * 5, Math.sin(k * 0.262) * 5)); let q = a; for (const r of life.route(a, W)) { for (let i = 0; i <= 30; i++) { const x = q.x + (r.x - q.x) * i / 30, z = q.z + (r.z - q.z) * i / 30, side = (x - life.SHED.x) * life.SHED.oz - (z - life.SHED.z) * life.SHED.ox, deep = (x - life.SHED.x) * life.SHED.ox + (z - life.SHED.z) * life.SHED.oz; assert.ok(!(Math.abs(side) > 1 && Math.abs(side) < 1.45 && Math.abs(deep) < 1.1) && !(Math.abs(side) < 1.4 && deep > 0.9 && deep < 1.3), `${k}: ${side} ${deep}`); } q = r; } assert.ok(life.atBench(q)); }
  // nobody else is sent in there
  assert.ok(!life.inShed(life.clearSpot(life.BENCH), 0.01));
});
test('in the workshop he is out of most of the wind, and what stands by the front keeps out more, by how much of it is up and how tight it is', () => {
  const sim = { ...base(), pos: { ...life.BENCH } }, f = (creations = [], s = sim) => warmth.feel(s, mind({ creations }), T0).f, open = { ...sim, pos: { x: 0, z: 0 } };
  assert.ok(f() > f([], open) + 1, 'warmer in than out');
  const c = { ...brain.placeCreation(sim, mind(), { kind: 'build', where: 'workshop', name: 'a woven windbreak' }, T0, null, { force: true }).creation }, half = { ...c, stage: 3 }, whole = { ...c, stage: 6, done: true }, tightened = { ...whole, daub: { coat: 1 } };
  assert.equal(f([c]), f(), 'marked out it does nothing'); assert.ok(f() < f([half]) && f([half]) < f([whole]) && f([whole]) < f([tightened])); assert.equal(f([{ ...tightened, dismantleAt: T0 + 1 }]), f(), 'taken down it stops');
  assert.equal(f([{ ...tightened, x: 5, z: 5, workshopScreen: undefined }]), f(), 'nor from far off'); assert.ok(mud.workshopCover(mind({ creations: [tightened, { ...tightened, id: 'b' }, { ...tightened, id: 'c' }] })) <= 0.9);
  const still = { ...sim, weather: { ...sim.weather, windKmh: 0 } }; assert.equal(f([tightened], still), f([], still), 'no warmth out of nothing');
  // a fire counts once
  const fires = [{ id: 'f1', state: 'flames', x: W.x, z: W.z, fuel: 3 }], g = (cr) => warmth.feel(sim, mind({ fires, creations: cr }), T0); assert.equal(Math.round((g([]).f - f()) * 1e6), Math.round(g([]).why.fire * 1e6));
  const say = (creations) => mud.mudLines(sim, mind({ creations }), T0).join(' '); assert.match(say([tightened]), /stiller/); assert.ok(!/screen would|should|try /i.test(say([whole]) + say([tightened])));
});
test('what he sets down on the grass from in there is outside, not on the floor', () => {
  const m = setDown(mind({ pack: [{ id: 'p1', name: 'a hide' }] }), ['p1'], { ...life.BENCH }, 'workshop', 'leave it on the grass', T0); const o = m.out.at(-1); assert.ok(o && !life.inShed(o, 0.3), JSON.stringify(o));
});
test('ground he crosses often wears, is easier going far out, and grows over again', () => {
  const far = { x: -26, z: -4 }, go = (s) => { const w = [{ x: -19.5, z: -1 }, far].map((p) => ({ a: 'work', ...p, minutes: 0.3 })); return life.advance({ ...s, act: null, queue: w }, s.t + 12 * 60_000).state; };
  let s = { ...base(), pos: { x: -19.5, z: -1 }, weather: { kind: 'clear', tempC: 14, windKmh: 3 } }; delete s.paths; assert.equal(life.wornAt(s, far), 0, 'an old state has none');
  const trip = (x) => { const a = life.advance({ ...x, act: null, pos: { x: -19.5, z: -1 }, queue: [{ a: 'work', ...far, minutes: 0.3 }] }, x.t + 1).state.act; return a.segs.filter((g) => g.k === 'walk').reduce((n, g) => n + g.end - g.start, 0); };
  const first = trip(s); for (let i = 0; i < 14; i++) { const t = s.t; s = go({ ...s, needs: { rest: 80, belly: 80, social: 80, curiosity: 80, comfort: 80 } }); s = { ...s, t }; }
  const n = Object.values(s.paths.c); assert.ok(n.length > 3 && n.every((v) => v > 0 && v <= 1)); const after = trip(s); assert.ok(after < first * 0.95, `${after} of ${first}`);
  const L = life.route({ x: -19.5, z: -1 }, far).reduce(([d, q], p) => [d + Math.hypot(p.x - q.x, p.z - q.z), p], [0, { x: -19.5, z: -1 }])[0]; assert.ok(after >= (L / life.SPEED) * 1000 * 0.98, 'never quicker than on good ground');
  const k = Object.keys(s.paths.c)[0].split(',').map((v) => Number(v) + 0.5), p = { x: k[0], z: k[1] }, w = life.wornAt(s, p); assert.ok(Math.abs(life.wornAt(s, p, s.paths.at + 7 * DAY) / w - 0.5) < 0.01, 'half of it in a week');
  // the same walk gives the same ground, whoever works it out
  const a = life.advance({ ...s, queue: [{ a: 'work', x: 3, z: 3, minutes: 1 }] }, s.t + H).state, b = life.advance({ ...s, queue: [{ a: 'work', x: 3, z: 3, minutes: 1 }] }, s.t + H).state; assert.deepEqual(a.paths, b.paths);
});
test('standing, sleeping and sailing wear nothing, and the squares are bounded', () => {
  let s = { ...base(), queue: [{ a: 'wait', minutes: 5 }] }; s = life.advance(s, T0 + 4 * 60_000).state; assert.ok(!s.paths);
  const c = Object.fromEntries(Array.from({ length: life.PATHS.most }, (_, i) => [`${i},200`, 0.5])); s = life.advance({ ...base(), paths: { at: T0, c }, queue: [{ a: 'work', x: 6, z: -3, minutes: 0.3 }] }, T0 + 5 * 60_000).state; assert.ok(Object.keys(s.paths.c).length <= life.PATHS.most);
  const old = life.advance({ ...base(), paths: { at: T0 - 60 * DAY, c: { '9,9': 0.5 } }, queue: [{ a: 'work', x: 6, z: -3, minutes: 0.3 }] }, T0 + 5 * 60_000).state; assert.ok(!old.paths.c['9,9'], 'long unused it is gone');
});
test('what a thing is there for goes by the thing, and he can go back to anything he has built', () => {
  const u = (kind, name, f) => life.usesOf({ kind, name, for: f });
  assert.equal(life.roleOf({ kind: 'build', name: 'low stone wind screen' }), 'lee'); assert.equal(life.roleOf({ kind: 'own', name: 'a drying rack for hides' }), 'rack'); assert.equal(life.roleOf({ kind: 'own', name: 'a stone to put by the hearth' }), null);
  assert.ok(!/rain/.test(u('own', 'a willow fish trap', 'to catch fish').doing)); assert.ok(!/rain/.test(u('own', 'raft', 'to float on the water').doing)); assert.match(u('own', 'rain cup', 'to catch the rain').doing, /rain/); assert.match(u('build', 'a tower').doing, /looking over/); assert.ok(!/closely/.test(u('own', 'pouch', 'for seeds').doing));
  const s = { ...base(), things: [{ id: 'c1', kind: 'build', name: 'low stone wind screen', x: 4, z: 4, at: 1 }], queue: [{ a: 'touch', thing: 'low stone wind screen' }] }, n = until(s, (x) => (x.tended || {}).c1); assert.ok(n.tended.c1);
});
test('he finds what is really there, once, and an old save starts without a flood of it', () => {
  const c = { id: 'c1', kind: 'own', name: 'fire ring', x: 4, z: 4, at: 1 }, sim = { ...base(), tended: { c1: T0 } }, m = mind({ creations: [c] }), a = everydayStep(sim, m, T0); assert.equal(a.wentOver, T0); assert.equal((a.events || []).length, (m.events || []).length);
  const b = everydayStep({ ...sim, tended: { c1: T0 + 5 } }, { ...a, fires: [{ id: 'f', state: 'embers', x: 4, z: 4 }] }, T0 + 5); assert.match(b.events.at(-1).label, /red glow/); assert.equal(everydayStep({ ...sim, tended: { c1: T0 + 5 } }, b, T0 + 9), b);
});
test('a fire that he lights by his own ring of stones is in it, and is no easier to light', () => {
  const ring = { id: 'c1', kind: 'own', name: 'a ring of hearth stones', x: 1, z: 1, at: 1 }; const c = { ...ring, name: 'a stone hearth' }, items = [{ id: 'p1', name: 'a glowing stick', ember: T0 + H, wet: 5 }, { id: 'p2', name: 'dry grass tinder', wet: 5 }, { id: 'p3', name: 'some dry twigs', wet: 5 }];
  const go = (creations) => fire.work(mind({ creations }), { ...base(), weather: { kind: 'clear', tempC: 5, windKmh: 3 } }, { intent: 'blow on the glowing end against the tinder to light it', on: [] }, items, [], { x: 2, z: 1 }, T0, () => 0.5);
  const at = go([c]), no = go([]); assert.ok(at.lit && no.lit); assert.deepEqual([at.fires[0].x, at.fires[0].z], [1, 1]); assert.notDeepEqual([no.fires[0].x, no.fires[0].z], [1, 1]);
  const damp = items.map((i) => ({ ...i, wet: 80, ember: undefined })); assert.ok(!(fire.work(mind({ creations: [c] }), base(), { intent: 'light the fire in the hearth', on: [] }, damp, [], { x: 2, z: 1 }, T0, () => 0.5) || {}).lit);
});
test('a pot takes any small thing, gives the same thing back, and a damp one makes it damp', () => {
  const pot = (o = {}) => ({ id: 'p1', name: 'a clay jar', fired: true, wet: 10, ...o }), it = (id, name, o = {}) => ({ id, name, wet: 12, note: 'x', traits: [], ...o }), go = (intent, items, room = 3) => larder.work({}, {}, { intent }, items, [], room);
  const a = go('put the charcoal and the feather in the jar', [pot(), it('p2', 'a lump of charcoal'), it('p3', 'a grey feather')]); assert.deepEqual(a.used, ['p2', 'p3']); assert.equal(a.edit.p1.holds.length, 2);
  const b = go('take the feather out of the jar', [{ ...pot(), ...a.edit.p1 }]); assert.deepEqual(b.made.map((i) => i.name), ['a grey feather']); assert.deepEqual(b.edit.p1.holds.map((i) => i.name), ['a lump of charcoal']);
  const e = go('empty the jar', [{ ...pot(), ...a.edit.p1 }]); assert.equal(e.made.length, 2); assert.equal(e.edit.p1.holds, undefined);
  const full = go('put the shell in the jar', [pot({ holds: Array(larder.MOST).fill(0).map(() => it(0, 'a pebble')) }), it('p2', 'a mussel shell')]); assert.deepEqual(full.used, []); assert.match(full.fact, /full/);
  for (const n of ['a long dry stick', 'a flat slab of stone', 'a woven mat']) assert.equal(go(`put it in the jar`, [pot(), it('p2', n)]), null, n); assert.equal(go('put it in the jar', [pot(), it('p2', 'a lump of charcoal', { ember: 5 })]), null); assert.equal(go('eat what is in the jar', [pot({ holds: [it(0, 'a mussel shell')] })]), null);
  assert.deepEqual(go('put the sand in the basket', [{ id: 'p1', name: 'a woven basket', wet: 10 }, it('p2', 'a handful of sand')]).used, []);
  const age = (wet) => { let m = mind({ larderAt: T0, pack: [pot({ wet, holds: [it(0, 'a lump of charcoal')] })] }); for (let h = 1; h <= 40; h++) m = larder.step(base(), m, T0 + h * H, () => 1).m || larder.step(base(), m, T0 + h * H, () => 1); return m.pack[0].holds[0].wet; }; assert.ok(age(80) > age(10) + 10, `${age(80)} ${age(10)}`);
  // nobody comes in the night for charcoal
  const store = (name) => { let n = 0; larder.step({ ...base(), pos: { x: 15, z: 0 } }, mind({ larderAt: T0 - H, cookedAt: 1, out: [{ ...pot(), x: 0, z: 0, place: 'open', leftAt: 1, holds: [it(0, name), it(0, name), it(0, name), it(0, name)] }] }), T0, () => { n++; return 0; }).out[0].holds.forEach((x) => { if (x.gone) n = 99; }); return n === 99; }; assert.ok(store('a dried berry')); assert.ok(!store('a lump of charcoal'));
  const s = { ...base(), act: { segs: [{ use: 'work', hold: 'feel:p1', start: T0 - 60_000 }] } }; assert.match(feelStep(s, mind({ pack: [pot({ holds: [it(0, 'a lump of charcoal')] })] }), T0).events.at(-1).label, /in it there is a lump of charcoal/);
});
