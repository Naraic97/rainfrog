// A thing is where it was till he has come for it, with him while he carries it, and where he puts it once he has put it there
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import { moveStep, moveLine, dueAt, isStep } from './src/carryover.js';
import { stand, handle } from './src/hands.js';
import { handlingAt } from '../docs/handling.js';
import { worldStep } from './src/worldstep.js';
const T = Date.UTC(2026, 11, 29, 14), H = 3600_000, W = life.PLACES.workshop, HOME = { x: life.HOME.x, z: life.HOME.z }, calm = { kind: 'partly', tempC: 6, windKmh: 9 }, env = { GEMINI_API_KEY: 'k', GEMINI_BASE_URL: 'http://gemini.test', FAST_MODELS: 'test', THINK_EVERY_MIN: '12', MAX_THINKS_PER_DAY: '5' };
const it = (id, name, o = {}) => ({ id, name, at: T - 9 * H, uses: 2, note: `made of ${name}`, wet: 40, worn: 1, src: { by: 'mouse', at: 5 }, ...o }), pack = (id, n, o) => it(id, n, o), home = (id, n, k, o) => it(id, n, { place: 'burrow', leftAt: T - H, ...life.homeSpot(k), ...o }), shelf = (id, n, o) => it(id, n, { where: 'shelf', from: 'pack', looked: 1, ignored: 0, ...o });
const P0 = life.PLACES.pond, ground = (id, n, x, z, o) => it(id, n, { x, z, y: 0, place: 'hill', at2: 'by the hill', leftAt: T - 5 * H, ...o }), HILL = { x: life.PLACES.hill.x, z: life.PLACES.hill.z };
const sim = (pos = HOME) => ({ ...life.initialState(T, 1337), t: T, pos: { x: pos.x, z: pos.z }, act: null, queue: [], weather: calm }), mind = (o = {}) => ({ ...brain.emptyMind(T), started: T - 1e8, packNext: 200, weather: calm, warm: 70, warmAt: T, workshop: { items: [], history: [], nextId: 300 }, ...o });
async function think(m, block, s = sim(), now = T, plan = 'stay in: sitting') {
  const before = globalThis.fetch; globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: `=== THOUGHT ===\nI will see to it.\n=== PLAN ===\n${plan}\n${block}\n=== END ===` }] } }] }), { status: 200 });
  try { return await brain.think(s, m, now, 3, {}, env); } finally { globalThis.fetch = before; }
}
const where = (m, name) => [...(m.pack || []).map((i) => [i, 'pack']), ...(m.out || []).map((i) => [i, i.place]), ...((m.workshop || {}).items || []).map((i) => [i, 'shelf'])].filter(([i]) => i.name === name).map((x) => x[1]), said = (m, re) => (m.events || []).filter((e) => re.test(`${e.label || ''} ${e.text || ''}`));
// he goes about it, looked at every so often; every thing is in one place and one only, all the way, and changes places only where he is
function follow({ sim: s, m }, names, { every = 10_000, till = 60, each = null } = {}) {
  const ways = Object.fromEntries(names.map((n) => [n, [where(m, n)[0]]])); let now = s.t;
  for (let k = 0; k < till * 60_000 / every && (m.moves || k < 1); k++) {
    now += every; s = life.advance(s, now).state; ({ sim: s, m } = moveStep(s, m, now)); const p = life.pose(s, now); if (each) ({ sim: s, m } = each(s, m, now, k) || { sim: s, m });
    for (const n of names) { const w = where(m, n); assert.equal(w.length, 1, `${n}: ${w}`); if (ways[n].at(-1) !== w[0]) { ways[n].push(w[0]); if (every <= 15_000 && w[0] === 'shelf') assert.ok(Math.hypot(p.x - W.x, p.z - W.z) < 4, 'he is there when it is'); } }
  }
  return { sim: s, m, now, ways };
}
test('from the shelf, from far off on the ground, and from home: each is taken up where it is, and not before', async () => {
  const a = await think(mind({ workshop: { items: [shelf('o5', 'a stone cup')], history: [], nextId: 300 } }), '=== PICK UP ===\no5 | for later'); assert.deepEqual(where(a.m, 'a stone cup'), ['shelf']); assert.ok(!said(a.m, /took a stone cup/).length, 'nothing is told as done yet'); assert.match(moveLine(a.m).join(''), /not done yet.*stone cup: you have not got to it/);
  const f = follow(a, ['a stone cup']); assert.deepEqual(f.ways['a stone cup'], ['shelf', 'pack']); assert.equal(said(f.m, /took a stone cup back from the workshop/).length, 1); const c = f.m.pack[0]; assert.equal(c.wet, 40); assert.equal(c.worn, 1); assert.deepEqual(c.src, { by: 'mouse', at: 5 }); assert.equal(c.where, undefined); assert.equal(f.m.moves, null);
  const g = await think(mind({ out: [ground('p7', 'a round white stone', HILL.x + 1, HILL.z)] }), '=== PICK UP ===\np7 | I want it'); assert.deepEqual(where(g.m, 'a round white stone'), ['hill']); assert.equal(g.m.hands.shows, 'p7'); const gf = follow(g, ['a round white stone'], { each: (s, m, now) => { if (where(m, 'a round white stone')[0] === 'pack') assert.ok(Math.hypot(life.pose(s, now).x - HILL.x, life.pose(s, now).z - HILL.z) < 3.5); } }); assert.deepEqual(gf.ways['a round white stone'], ['hill', 'pack']); assert.equal(gf.m.hands, null);
  const h = await think(mind({ out: [home('p8', 'a red cup', 2)] }), '=== PICK UP ===\np8 | I want it', sim(P0)); assert.deepEqual(where(h.m, 'a red cup'), ['burrow']); assert.deepEqual(follow(h, ['a red cup']).ways['a red cup'], ['burrow', 'pack']);
  const near = await think(mind({ out: [home('p8', 'a red cup', 2)] }), '=== PICK UP ===\np8 | I want it'); assert.deepEqual(where(near.m, 'a red cup'), ['pack'], 'beside him, he just takes it'); assert.ok(!near.m.moves);
});
test('to the shelf, and to a far place, a thing goes with him, dries there only once it is there, and keeps what it was', async () => {
  const a = await think(mind({ pack: [pack('p1', 'a wet log piece', { wet: 90 }), pack('p2', 'a jay feather')] }), '=== PUT DOWN ===\np1 | the workshop shelf | to dry\np2 | the hill | for the wind'); assert.deepEqual([where(a.m, 'a wet log piece'), where(a.m, 'a jay feather')], [['pack'], ['pack']]); assert.equal(a.m.hands.shows, 'p1'); assert.ok(a.m.hands.shelf);
  const f = follow(a, ['a wet log piece', 'a jay feather']); assert.deepEqual(f.ways, { 'a wet log piece': ['pack', 'shelf'], 'a jay feather': ['pack', 'hill'] }); const s = f.m.workshop.items[0], o = f.m.out[0]; assert.equal(s.wet, 90); assert.equal(s.worn, 1); assert.deepEqual(o.src, { by: 'mouse', at: 5 }); assert.equal(o.why, 'for the wind'); assert.ok(Math.hypot(o.x - HILL.x, o.z - HILL.z) < 3); assert.ok(s.at > T, 'it stands there from when he set it down');
});
test('several from home, the pack and the shelf in one go, with the clock looked at seldom, or not for an hour', async () => {
  const m = () => mind({ pack: [pack('p1', 'a clear ball')], out: [home('p8', 'a red cup', 2), home('p9', 'a grey hoof', 3)], workshop: { items: [shelf('o5', 'a stone cup')], history: [], nextId: 300 } }), block = '=== PUT DOWN ===\np8, p9 | the workshop shelf | in the way\np1 | the workshop | to keep\n=== PICK UP ===\no5 | to drink from', N = ['a clear ball', 'a red cup', 'a grey hoof', 'a stone cup'];
  for (const every of [5_000, 60_000, 5 * 60_000, H]) { const a = await think(m(), block), f = follow(a, N, { every, till: 121 }); assert.deepEqual(N.map((n) => where(f.m, n)[0]), ['shelf', 'shelf', 'shelf', 'pack'], `${every}`); assert.equal(f.m.workshop.items.length, 3); assert.ok(!(f.sim.queue || []).some(isStep)); if (every === 5000) assert.deepEqual(f.ways['a red cup'], ['burrow', 'pack', 'shelf']); }
});
test('called away half way, everything is where it was, he goes on with it, and in the end lets it be', async () => {
  const start = () => think(mind({ out: [home('p8', 'a red cup', 2)] }), '=== PUT DOWN ===\np8 | the workshop shelf | in the way'), N = ['a red cup'];
  let off = 0; const a = follow(await start(), N, { each: (s, m, now) => { if (off || where(m, N[0])[0] !== 'pack') return null; off = 1; const p = life.pose(s, now); return { sim: { ...s, act: null, pos: { x: p.x, z: p.z }, queue: [] }, m }; } }); assert.equal(off, 1); assert.deepEqual(a.ways[N[0]], ['burrow', 'pack', 'shelf']);
  const b = follow(await start(), N, { each: (s, m, now) => (where(m, N[0])[0] === 'pack' ? { sim: { ...s, act: null, pos: HOME, queue: [] }, m } : null) }); assert.deepEqual(where(b.m, N[0]), ['pack'], 'still with him'); assert.equal(b.m.moves, null); assert.ok(!said(b.m, /down on the workshop shelf/).length);
  const c = await start(), d = follow({ sim: { ...c.sim, act: null, queue: [] }, m: { ...c.m, moves: { ...c.m.moves, again: 9 } } }, N); assert.deepEqual(d.ways[N[0]], ['burrow']); assert.equal(d.m.hands, null);
  // a broken-off step does not count as done
  let e = await start(); let s = life.advance(e.sim, T + 6_000).state; s = { ...s, act: null, pos: HOME }; assert.deepEqual(where(moveStep(s, e.m, T + 7_000).m, N[0]), ['burrow']);
});
test('a new plan on the way: the trip goes on with it, and a new word about the same thing counts instead', async () => {
  const a = await think(mind({ out: [home('p8', 'a red cup', 2), home('p9', 'a grey hoof', 3)] }), '=== PUT DOWN ===\np8, p9 | the workshop shelf | in the way'); let s = a.sim, m = a.m, now = T; while (where(m, 'a red cup')[0] !== 'pack') { now += 5000; s = life.advance(s, now).state; ({ sim: s, m } = moveStep(s, m, now)); }
  const b = await think({ ...m, thinksToday: 0 }, '=== PUT DOWN ===\np8 | the hill | to look at', s, now, 'use pond'); assert.equal(b.m.moves.jobs.length, 2); const f = follow(b, ['a red cup', 'a grey hoof']); assert.equal(where(f.m, 'a red cup')[0], 'hill'); assert.equal(where(f.m, 'a grey hoof')[0], 'shelf');
  const c = await think({ ...m, thinksToday: 0 }, '=== PUT DOWN ===\np8 | with me | I want it', s, now, 'use pond'), g = follow(c, ['a red cup', 'a grey hoof']); assert.equal(where(g.m, 'a red cup')[0], 'pack'); assert.equal(where(g.m, 'a grey hoof')[0], 'shelf');
});
test('no room, a full shelf, or something gone from its place: he keeps what he has, and is told', async () => {
  const full = Array.from({ length: 10 }, (_, k) => pack(`p${k + 1}`, `thing number ${'abcdefghij'[k]}`)), a = await think(mind({ pack: full, workshop: { items: [shelf('o5', 'a stone cup')], history: [], nextId: 300 } }), '=== PICK UP ===\no5 | want it'); assert.ok(said(a.m, /pack is full/).length); assert.ok(!a.m.moves); assert.deepEqual(where(a.m, 'a stone cup'), ['shelf']);
  const swap = await think(mind({ pack: full, workshop: { items: [shelf('o5', 'a stone cup')], history: [], nextId: 300 } }), '=== PUT DOWN ===\np1 | the workshop | to keep\n=== PICK UP ===\no5 | want it'), sf = follow(swap, ['a stone cup', full[0].name]); assert.deepEqual([where(sf.m, 'a stone cup')[0], where(sf.m, full[0].name)[0]], ['pack', 'shelf']); assert.equal(sf.m.pack.length, 10);
  const many = Array.from({ length: 57 }, (_, k) => shelf(`o${k + 1}`, `odd bit ${String.fromCharCode(97 + (k % 26))}${String.fromCharCode(97 + Math.floor(k / 26))} drum`)), b = await think(mind({ pack: [pack('p1', 'a clear ball')] }), '=== PUT DOWN ===\np1 | the workshop | to keep'), bf = follow({ sim: b.sim, m: { ...b.m, workshop: { items: many, history: [], nextId: 300 } } }, ['a clear ball']); assert.deepEqual(where(bf.m, 'a clear ball'), ['pack']); assert.ok(said(bf.m, /shelf is full/).length);
  const c = await think(mind({ out: [ground('p7', 'a round white stone', HILL.x + 1, HILL.z)] }), '=== PICK UP ===\np7 | I want it'), cf = follow({ sim: c.sim, m: { ...c.m, out: [] } }, []); assert.equal(cf.m.pack.length, 0); assert.equal(cf.m.moves, null); assert.ok(said(cf.m, /not anywhere you left it/).length);
});
test('he faces it, and goes to where it is when it is up on something', () => {
  const S = life.PLACES.shrine, up = { x: 5, z: 5, up: 1.6 }, at = stand(up, { x: 0, z: 5 }); assert.ok(Math.hypot(at.x - 5, at.z - 5) < 1.2, 'at the thing, and not at the shrine'); assert.deepEqual(stand({ x: S.x + 0.5, z: S.z, up: 0.8 }, HOME), { x: S.x, z: S.z });
  assert.deepEqual(handle('pick', it('p1', 'a cup'), up, { x: 0, z: 5 }, T).step.face, { x: 5, z: 5 });
  const s = life.advance({ ...sim(), queue: [{ ...handle('pick', it('p1', 'a cup'), { x: HOME.x, z: HOME.z + 1.5 }, HOME, T).step }] }, T + 10_000).state, p = life.pose(s, T + 10_000); assert.ok(Math.abs(Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw))) < 0.6, `${p.yaw}`);
});
test('what he carries is in sight all the way, and the clock looks again just when he has done it', async () => {
  const a = await think(mind({ pack: [pack('p1', 'a clear ball')] }), '=== PUT DOWN ===\np1 | the hill | to look at'), h = a.m.hands; for (const p of [{ mode: 'walk', u: 0 }, { mode: 'work', use: 'work', hold: h.id, u: 0.3 }, { mode: 'work', use: 'work', hold: h.id, u: 0.9 }]) assert.ok(handlingAt(h, p).show, JSON.stringify(p)); assert.ok(handlingAt(h, { mode: 'work', use: 'work', hold: h.id, u: 0.9 }).k < 0.01, 'on the ground'); assert.ok(handlingAt({ ...h, shelf: true }, { mode: 'work', use: 'work', hold: h.id, u: 0.9 }).k === 1);
  const s = life.advance(a.sim, T + 1000).state, due = dueAt(s, a.m, T + 1000); assert.ok(due > T + 1000); const s1 = life.advance(s, due - 500).state, s2 = life.advance(s, due + 300).state; assert.ok(moveStep(s1, a.m, due - 500).m.moves); assert.equal(moveStep(s2, a.m, due + 300).m.moves, null);
});
test('and through the whole of the world, minute by minute', async () => {
  let { sim: s, m } = await think(mind({ pack: [pack('p1', 'a clear ball')], out: [home('p8', 'a red cup', 2)] }), '=== PUT DOWN ===\np8, p1 | the workshop shelf | in the way'); const seen = [];
  for (let k = 1; k < 25 && m.moves; k++) { ({ sim: s, m } = worldStep(s, m, T + k * 60_000, { wake: 3, rnd: () => 0.99 })); seen.push(where(m, 'a red cup').join()); assert.equal(where(m, 'a red cup').length, 1); } assert.equal(seen.at(-1), 'shelf', seen.join()); assert.equal(where(m, 'a clear ball')[0], 'shelf'); assert.ok(!(s.handled || []).length);
});
