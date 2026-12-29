// His home filling up: what is at home can go straight to the workshop shelf, what he keeps things in gives room, and a floor full of things he does not use bothers him
import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as S from './src/stores.js';
import * as B from './src/bedding.js';
import { quietStep, homeLines } from './src/quiet.js';
import { haulStep } from './src/carryover.js';
import { homePiles } from './src/piles.js';
const T = Date.UTC(2026, 11, 29, 14), H = 3600_000, OLD = T - 5 * 24 * H, at = (id, name, i, o = {}) => ({ id, name, at: OLD, uses: 0, note: '', place: 'burrow', leftAt: T - H, ...life.homeSpot(i), ...o });
const calm = { kind: 'partly', tempC: 1, windKmh: 9 }, sim = (pos = life.HOME) => ({ ...life.initialState(T, 1337), t: T, pos: { x: pos.x, z: pos.z }, act: null, queue: [], weather: calm }), mind = (o = {}) => ({ ...brain.emptyMind(T), started: T - 1e8, packNext: 200, weather: calm, warm: 60, warmAt: T, ...o });
const env = { GEMINI_API_KEY: 'k', GEMINI_BASE_URL: 'http://gemini.test', FAST_MODELS: 'test', THINK_EVERY_MIN: '12', MAX_THINKS_PER_DAY: '5' };
async function think(m, block, s = sim()) {
  const before = globalThis.fetch; globalThis.fetch = async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: `=== THOUGHT ===\nI will see to it.\n=== PLAN ===\nstay in: sitting\n${block}\n=== END ===` }] } }] }), { status: 200 });
  try { return await brain.think(s, mind(m), T, 3, {}, env); } finally { globalThis.fetch = before; }
}
const NAMES = ['a carved drum', 'a clear ball', 'a jay feather', 'a hand drum', 'a pale bowl', 'a shell', 'a red cup', 'a lump of clay', 'a hard grey hoof', 'a smooth white pebble', 'a smooth flat stone', 'a green stone', 'a stiff grey stick'], full = () => NAMES.map((n, i) => at(`p${i + 1}`, n, i));
const said = (m, re) => m.events.some((e) => re.test(`${e.label || ''} ${e.text || ''}`));
test('things at home go over to the workshop shelf in his arms, and stand there once he has carried them over, no more than he can carry', async () => {
  const onShelf = (m) => ((m.workshop || {}).items || []).map((i) => i.name).filter((n) => NAMES.includes(n)).sort();
  const walk = (r) => { let { sim: s, m } = r; const saw = []; for (let k = 1; k < 40 && m.shedRun; k++) { s = life.advance(s, T + k * 30_000).state; m = haulStep(s, m, s.t); const p = life.pose(s, s.t); saw.push({ lies: m.out.some((o) => o.id === 'p8'), pack: m.pack.some((i) => i.id === 'p8'), shelf: onShelf(m).includes('a lump of clay'), far: Math.hypot(p.x - life.PLACES.workshop.x, p.z - life.PLACES.workshop.z) }); } return { s, m, saw }; };
  const r = await think({ out: full() }, '=== PUT DOWN ===\np8, p9 | the workshop shelf | I do not use them here'); assert.ok(r.m.out.some((o) => o.id === 'p8'), 'it has not jumped'); assert.deepEqual(onShelf(r.m), []); assert.match(r.sim.queue[0].doing, /^taking up a few things for the workshop$/);
  const w = walk(r); assert.deepEqual(onShelf(w.m), ['a hard grey hoof', 'a lump of clay']); assert.equal(w.m.pack.length, 0); assert.ok(w.saw.some((x) => x.pack)); for (const x of w.saw) { assert.equal([x.lies, x.pack, x.shelf].filter(Boolean).length, 1, 'always in just one place'); if (x.shelf) assert.ok(x.far < 4); }
  const h = w.m.workshop.items.find((i) => i.name === 'a hard grey hoof'); assert.equal(h.place, undefined); assert.equal(h.x, undefined); assert.ok(said(w.m, /took up .*lump of clay.* at home/)); assert.ok(said(w.m, /lump of clay.* down on the workshop shelf, carried over from the burrow/)); assert.ok(!said(w.m, /not in your pack/));
  const all = walk(await think({ out: full() }, `=== PUT DOWN ===\n${full().slice(0, 8).map((o) => o.id).join(', ')} | the workshop shelf | tidy\n${full().slice(8).map((o) => o.id).join(', ')} | the workshop shelf | tidy`)), left = all.m.out.filter((o) => o.place === 'burrow').length; assert.equal(left + onShelf(all.m).length, 13); assert.ok(left > 0); assert.ok(said(all.m, /arms were full/));
  const away = walk(await think({ out: full() }, '=== PUT DOWN ===\np8 | the workshop shelf | tidy', sim({ x: 0, z: 2 }))); assert.deepEqual(onShelf(away.m), ['a lump of clay']);
  const gone = haulStep({ ...r.sim, queue: [], act: null }, r.m, T + 60_000); assert.equal(gone.shedRun, null); assert.ok(gone.out.some((o) => o.id === 'p8'), 'he thought better of it, and it lies where it lay');
  const no = await think({ out: full() }, '=== PUT DOWN ===\np8 | the puddle | to soak'); assert.ok(no.m.out.some((o) => o.id === 'p8' && o.place === 'burrow')); assert.ok(said(no.m, /lump of clay is in your burrow, and not on you/));
});
test('a rack or a box gives room for four, one in a full home goes where something lay, and what lay there is in it', async () => {
  const rack = { id: 'c1', kind: 'own', name: 'a small stick rack', at: T - H, madeAt: T - H }, out = full(); assert.deepEqual(B.roomIn(out, []), { ledge: 0, floor: 0, stores: 0 }); assert.equal(brain.freeHomeSpot(out, []), null);
  const p = brain.freeHomeSpot(out, [], true, rack); assert.ok(p); const c = [{ ...rack, ...p }]; assert.equal(S.inStore(c[0], out).length, 1); assert.equal(B.roomIn(out, c).stores, 3);
  let m = quietStep(sim(), mind({ out, creations: c }), T).m; const o = S.inStore(c[0], m.out)[0]; assert.match(B.atOf(o), /in the small stick rack in the burrow/); assert.match(brain.homeLine(m), /In the small stick rack: .*3 in the small stick rack/s);
  m = (await think({ ...m, pack: [{ id: 'p50', name: 'a grey felty lump', at: T, uses: 0 }] }, '=== PUT DOWN ===\np50 | in the stick rack at home | out of the way')).m; assert.equal(m.pack.length, 0); assert.equal(S.inStore(c[0], m.out).length, 2); assert.ok(said(m, /left a grey felty lump in the small stick rack in the burrow/));
  const pub = brain.publicState(sim(), m, T), pile = pub.creations.find((x) => x.id === 'c1').pile; assert.ok(pile); assert.equal(pub.out.filter((x) => x.pile === pile).length, 2);
  m = quietStep(sim(), { ...m, creations: [] }, T).m; assert.ok(!m.out.some((x) => x.inn)); assert.doesNotMatch(brain.homeLine(m), /rack/);
  for (const n of ['a brass music box with no key', 'a drawing of a rack', 'soft grey shelves of mushroom', 'a carved drum']) assert.ok(!S.isStore({ name: n }), n); assert.ok(!S.isStore({ name: 'a stick rack', kind: 'plant' }));
  const mk = await think({ out: full(), creations: [] }, '=== MAKE ===\nown | small stick rack | burrow | four sticks tied in a square with two across, to keep things in | twigs'); assert.ok(!said(mk.m, /no room left in your burrow/));
});
test('a floor full of things not used for days bothers him. What is there for something, or in use, or on the ledge, does not', () => {
  const step = (o) => quietStep(sim(), mind(o), T), out = full().slice(7), a = step({ out }); assert.ok(a.m.cramped); assert.ok(a.sim.indoors.cramped); assert.ok(said(a.m, /felt cramped at home/)); const l = homeLines(a.sim, a.m, T).join(' '); assert.match(l, /cramped in here, and it bothers you/); assert.match(l, /a lump of clay/); assert.doesNotMatch(l.split('In the burrow there is room')[0], /should|shelf|rack|tidy|workshop shelf/);
  assert.ok(!step({ out: full().slice(0, 7) }).m.cramped); assert.ok(!step({ out: out.slice(0, 3) }).m.cramped); assert.ok(!step({ out: out.map((o) => ({ ...o, why: 'I like to look at it' })) }).m.cramped); assert.ok(!step({ out: out.map((o) => ({ ...o, dear: { why: '' } })) }).m.cramped); assert.ok(!step({ out: out.map((o) => ({ ...o, at: T - H })) }).m.cramped);
  assert.ok(!step({ out, tries: [{ t: T - H, intent: 'x', names: NAMES.slice(7) }] }).m.cramped); assert.ok(step({ out: out.map((o) => ({ ...o, leftAt: T })) }).m.cramped, 'shuffling things about is not using them');
  const b = quietStep(a.sim, { ...a.m, out: out.slice(0, 2) }, T + H); assert.ok(!b.m.cramped); assert.ok(!b.sim.indoors.cramped); assert.deepEqual(homeLines(b.sim, b.m, T + H).filter((x) => /cramped/.test(x)), []);
  const sits = (s) => life.advance({ ...s, queue: [{ a: 'stay', what: 'sit' }] }, T + 60_000).state.act.segs.at(-1).restores.comfort; assert.ok(sits(a.sim) < sits(b.sim)); const pile = out.map((o) => (/clay|hoof|pebble/.test(o.name) ? { ...o, name: 'a piece of charcoal', ...life.homeSpot(7) } : o)); assert.equal(S.underfoot({ out: pile }, T, homePiles(pile)).all, 4);
});
