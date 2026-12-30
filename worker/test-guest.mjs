import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as G from './src/guest.js';
import { emptyQuill, quillTalk, quillPublic } from './src/quill.js';
import { deedStep, choices, longWalk } from './src/quillife.js';
import { folkLines } from './src/folk.js';
import { feel } from './src/warmth.js';
const MIN = 60_000, storm = { kind: 'storm', tempC: -1, windKmh: 27, rainMm: 4 }, mild = { kind: 'overcast', tempC: 8, windKmh: 10 };
// a real visit of his, some way into it
const visit = (() => { for (let t = Date.parse('2026-12-29T17:00:00Z'); ; t += MIN) { const v = life.visitorAt(t, 1337); if (v && v.kind === 'hedgehog') return v; } })(), T = visit.start + MIN;
const q0 = (x) => ({ ...emptyQuill(T), bond: 90, warm: 30, warmAt: T, shivers: true, ...x }), m0 = (q, x) => ({ ...brain.emptyMind(T), warm: 60, warmAt: T, weather: storm, quill: q0(q), ...x });
const sim0 = (x) => ({ ...life.initialState(T, 1337), t: T, pos: { x: visit.x + 1.9, z: visit.z }, act: null, queue: [], weather: storm, ...x });
const ctx = (m) => ({ qctx: { home: null, doing: m.quill.doing || null } });
test('wind, wet and frost get into Quill, a mild day does not, and his nest keeps it out', () => {
  const cool = (w, at) => { let m = { ...m0({ warm: 60, shivers: false, ...at }), weather: w }; for (let k = 1; k <= 24; k++) m = G.guestStep(sim0({ weather: w }), m, T + k * MIN * 5, () => 0).m; return m.quill; };
  const out = { doing: { kind: 'trip', mode: 'sniff', x: 0, z: 9, start: T - 1, end: T + 9e7, label: 'x' } }, a = cool(storm, out), b = cool(mild, out), c = cool(storm, { den: 3, doing: { kind: 'campsleep', out: true, mode: 'sleep', x: 0, z: 9, start: T - 1, end: T + 9e7, label: 'x' } });
  assert.ok(a.shivers, String(a.warm)); assert.ok(!b.shivers, String(b.warm)); assert.ok(!c.shivers, String(c.warm));
});
test('the frog is told what he sees and never what to do', () => {
  const m = m0(), l = folkLines({ ...sim0(), ...ctx(m) }, m, T).join(' '); assert.match(l, /Quill is shivering/); assert.doesNotMatch(l, /ask him|invite|let him in/i);
  assert.doesNotMatch(folkLines({ ...sim0(), ...ctx(m) }, m0({ shivers: false, warm: 60 }), T).join(' '), /shivering/);
});
test('asking is asking', () => {
  for (const s of ['Come into my burrow.', 'My burrow is out of the wind. Come?', 'Come in out of the cold, Quill.', 'There is room for two in my burrow.', 'Get warm inside with me.']) assert.ok(G.asksIn(s), s);
  for (const s of ['The wind is loud today.', 'My burrow has a new mat.', 'Do not come into the water.', 'You are shaking.', 'I found a shell in the wet sand.']) assert.ok(!G.asksIn(s), s);
  const l = [{ who: 'frog', text: 'You are shaking.' }]; assert.equal(G.insideOf('INSIDE: came', l), null, 'nobody asked, so nobody comes'); assert.equal(G.insideOf('INSIDE: no: too proud', [{ who: 'frog', text: 'Come into my burrow.' }]), 'no');
});
const reply = (inside, ask = 'You shake. Come into my burrow, out of the wind.') => async () => new Response(JSON.stringify({ content: [{ type: 'text', text: `QUILL: Wind has teeth.\nFROG: ${ask}\nQUILL: ${inside === 'no' ? 'No. I have my own hole.' : 'Hm. Move over, then.'}\nFROG: There is room.\nTOPIC: the wind\nINSIDE: ${inside}` }], stop_reason: 'end_turn' }), { status: 200 });
const greeting = () => ({ kind: 'greet', start: T - 1000, end: T + 4 * MIN, segs: [{ k: 'do', use: 'greet', visitor: visit.id, start: T - 1000, end: T + 4 * MIN, at: { x: visit.x + 1.9, z: visit.z } }] });
test('asked in a talk he comes, the frog goes with him, he sits in there, warms up and goes', async () => {
  let m = await quillTalk(sim0({ act: greeting() }), m0(), T, { ANTHROPIC_API_KEY: 'x' }, reply('came')), sim = sim0({ act: greeting() });
  assert.equal(m.quill.talks.length, 1); assert.equal(m.quill.doing.kind, 'guest'); const D = m.quill.doing; assert.ok(D.start > T && life.inHome(D));
  ({ sim, m } = G.guestStep(sim, m, T + 1000)); assert.equal(sim.queue[0].a, 'stay'); assert.ok(sim.act.end <= D.start);
  assert.ok(life.quillAt(T + 2000, 1337, { doing: D }).visiting, 'first they finish talking'); const s2 = { ...sim, ...ctx(m), pos: life.homeSpot('bed'), act: null };
  const at = life.quillAt(D.start + 1, 1337, { doing: D }); assert.equal(at.doing, 'guest'); assert.ok(Math.hypot(at.x - s2.pos.x, at.z - s2.pos.z) > 1.7, 'not on top of him');
  assert.ok(feel(s2, m, D.start + 1).f > feel({ ...s2, qctx: null }, m, D.start + 1).f); assert.match(folkLines({ ...s2, t: D.start + MIN }, m, D.start + MIN).join(' '), /in your burrow with you.*He is shivering/);
  let t = D.start; while (m.quill.doing && t < D.end + 9 * MIN) { t += MIN; ({ m } = G.guestStep(s2, m, t)); const d = deedStep(s2, m, t, null); assert.equal(d.quill.doing ? 1 : 0, m.quill.doing ? 1 : 0); }
  assert.equal(m.quill.doing, null); assert.ok(t - D.start >= G.SHORTEST && t - D.start < G.LONGEST, `${(t - D.start) / MIN} min`); assert.ok(!m.quill.shivers); assert.match(m.quill.did.at(-1).came, /shaking went out of him/); assert.equal(m.quill.stayedIn, 1); assert.equal(quillPublic(m, t).quill.shiver, 0);
});
test('he can say no, and if it never came up nothing happens', async () => {
  const no = await quillTalk(sim0({ act: greeting() }), m0(), T, { ANTHROPIC_API_KEY: 'x' }, reply('no')); assert.ok(!no.quill.doing); assert.match(no.events.at(-1).label, /would not/);
  const none = await quillTalk(sim0({ act: greeting() }), m0(), T, { ANTHROPIC_API_KEY: 'x' }, reply('came', 'The wind is loud.')); assert.ok(!none.quill.doing);
  const fine = await quillTalk(sim0({ act: greeting() }), m0({ shivers: false, warm: 60 }), T, { ANTHROPIC_API_KEY: 'x' }, reply('came')); assert.ok(!fine.quill.doing);
});
test('said aloud, he answers for himself', () => {
  const act = { kind: 'say', start: T - 1000, end: T + 8000, segs: [{ k: 'do', use: 'say', text: 'Quill, come into my burrow.', start: T - 1000, end: T + 8000, at: { x: visit.x + 1.9, z: visit.z } }] }, s = sim0({ act });
  const yes = G.guestStep(s, m0(), T, () => 0.05).m; assert.equal(yes.quill.doing.kind, 'guest'); assert.equal(yes.quill.talks.at(-1).lines[0].who, 'quill');
  const no = G.guestStep(s, m0(), T, () => 0.99).m; assert.ok(!no.quill.doing); assert.equal(G.guestStep(s, no, T + 1000, () => 0.05).m.quill.doing, undefined, 'once is enough');
});
const home = () => sim0({ pos: { x: life.HOME.x, z: life.HOME.z } }), step = (s, m, t) => { const r = G.guestStep(s, m, t, () => 0); return { ...r, sim: { ...r.sim, ...ctx(r.m) } }; };
test('with the frog at home he calls at the mouth of the burrow, and the frog does not go out to him', () => {
  const { sim, m } = step(home(), m0({ shivers: false, warm: 60 }), T), D = m.quill.doing; assert.equal(D.kind, 'call');
  const at = life.quillAt(T + 1, 1337, sim.qctx); assert.ok(at.visiting && at.id === visit.id && !life.inHome(at)); assert.ok(Math.hypot(at.x - life.HOME.x, at.z - life.HOME.z) < 3.3);
  const v = life.callerAt(sim, T + 1); assert.ok(v.door && v.x === at.x); assert.match(folkLines(sim, m, T + 1).join(' '), /come to the mouth of your burrow/);
  assert.equal(deedStep(sim, m, T + 1, null).quill.doing.kind, 'call', 'and he is not called away from it');
  assert.equal(step({ ...sim, pos: { x: 0, z: 9 } }, m, T + 1000).m.quill.doing, null, 'the frog has gone out: an ordinary visit');
});
test('asked in at the door though he is not cold, he sits a while; not asked, he goes on his way', async () => {
  const s = step(home(), m0({ shivers: false, warm: 60 }), T), g = { ...s.sim, act: greeting() }, env = { ANTHROPIC_API_KEY: 'x' };
  const yes = await quillTalk(g, s.m, T, env, reply('came', 'There is room for two in here, come inside.')), D = yes.quill.doing; assert.equal(D.kind, 'guest'); assert.equal(life.quillAt(D.start - 1, 1337, { doing: D }).x, s.m.quill.doing.x, 'he waits at the door till they have done talking');
  let m = yes, t = D.start; while (m.quill.doing.kind === 'guest' && t < D.end) { t += MIN; m = G.guestStep({ ...home(), t }, m, t).m; if (!m.quill.doing) break; } assert.ok(t - D.start >= G.SOCIAL); assert.match(m.quill.did.at(-1).what, /for a while/); assert.doesNotMatch(m.quill.did.at(-1).came, /shaking|cold/);
  const none = await quillTalk(g, s.m, T, env, reply('none', 'The wind is loud.')), later = G.guestStep({ ...home(), t: T + 2 * MIN }, none, T + 2 * MIN).m; assert.ok(later.quill.doing.left);
  const q = life.quillAt(T + 2 * MIN, 1337, { doing: later.quill.doing }); assert.ok(!q.visiting); assert.equal(life.callerAt({ ...home(), ...ctx(later) }, T + 2 * MIN), null);
});
test('he never keeps the frog company through a wall', () => {
  for (let t = visit.start + 5 * MIN; t < visit.end; t += 32000) assert.ok(!life.quillAt(t, 1337, { frog: life.homeSpot('bed') }).label.startsWith('keeping'));
});
test('the frog asleep, he does not wait long at the door', () => {
  const s = home(), act = { kind: 'sleep', place: 'burrow', start: T - MIN, end: T + 60 * MIN, segs: [{ k: 'do', use: 'sleep', place: 'burrow', start: T - MIN, end: T + 60 * MIN, at: life.homeSpot('bed') }] }; const z = { ...s, act }; assert.ok(life.pose(z, T).sleeping);
  let r = step(z, m0(), visit.start + 1000); assert.equal(r.m.quill.doing.kind, 'call'); r = step(z, r.m, visit.start + 7 * MIN); assert.equal(r.m.quill.doing, null); r = step(z, r.m, visit.start + 8 * MIN); assert.equal(r.m.quill.doing, null);
});
test('left outside and shivering, his nest is the first thing he thinks of, and no long walk', () => {
  const m = m0(); assert.equal(choices(sim0(), m, m.quill, T, () => 0.5)[0], 'doze'); assert.equal(longWalk(sim0(), m, m.quill, T), false);
});
