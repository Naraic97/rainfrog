import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as K from './src/knowhow.js';
import * as G from './src/gleaned.js';
import * as trial from './src/trial.js';
import * as flames from './src/flames.js';
const T = Date.UTC(2026, 11, 29, 12), MIN = 60_000, H = 60 * MIN, DAY = 24 * H;
const go = (n, intent, what, more = {}) => ({ t: T + n * MIN, intent, what, names: [], ids: [], made: [], ...more });
const sim = (o = {}) => ({ ...life.initialState(T, 5), queue: [], ...o });

test('an object in his hands is not the same as what he wanted it for', () => {
  const o = (intent, what, more) => K.outcomeOf(go(0, intent, what, more)), cross = 'lash two sticks crossed with the bark cord, to see whether the crossing holds';
  assert.equal(o(cross, 'The cord bit and it held.', { got: true, made: ['crossed sticks'] }), 'worked');
  assert.equal(o(cross, 'The cord bit, and then the wrap sagged.', { got: false, made: ['crossed sticks'] }), 'partly');
  assert.equal(o('bend the oak stick into a hoop', 'It cracked right through.', { got: false }), 'not');
  assert.equal(o('bend the oak stick into a hoop', 'It gave a little.', {}), 'unknown', 'nobody said, and the words do not either');
  assert.equal(o(cross, 'He lashed them.', { made: ['crossed sticks'] }), 'unknown', 'made, with nothing to say whether it holds');
  assert.equal(o('spin the peg in the notch with the bow, for a fire', 'One red point sat in the middle, and then it was grey.', { got: false }), 'partly');
  assert.equal(o('spin the peg in the notch with the bow, for a fire', 'The wood smoked and went cold.', { got: false }), 'not');
  assert.equal(o('spin the peg in the notch with the bow, for a fire', 'The glow took, and a small flame stood up.', { got: true }), 'worked');
});
test('what takes time is waiting, and is settled by what he has seen of it and nothing else', () => {
  const wet = { id: 'o1', name: 'some wet charcoal', key: 'wet', wet: 70 }, m0 = { tries: [go(0, 'lay the charcoal out on the bench to dry', 'It lay in a row.', { got: false, conditions: [wet], ids: ['o1'] })] };
  let m = K.keepGoes(m0, T); assert.equal(m.goes[0].out, 'waiting'); assert.equal(K.keepGoes(m, T + H), m, 'nothing seen, nothing changed');
  const at = (seen) => K.keepGoes({ ...m, workshop: { items: [{ id: 'o1', name: 'some wet charcoal', wet: 5, ...(seen ? { seen } : {}) }] } }, T + 5 * H).goes[0];
  assert.equal(at(null).out, 'waiting', 'it is dry by now, but he has not seen that'); assert.equal(at({ key: 'wet', text: 'wet', at: T + H }).out, 'waiting');
  const done = at({ key: 'dry', text: 'dry and light', at: T + 4 * H }); assert.equal(done.out, 'worked'); assert.equal(done.ok, true); assert.match(done.came, /dry and light/); assert.equal(done.waits, undefined);
  assert.equal(at({ key: 'rotten', text: 'rotten', at: T + 4 * H }).out, 'not'); assert.equal(K.keepGoes(m, T + 4 * DAY).goes[0].out, 'unknown', 'he never found out');
  assert.equal(K.keepGoes({ tries: [go(0, 'lay it out to dry', 'It lay there.', { conditions: [{ ...wet, key: 'dry' }] })] }, T).goes[0].out, 'unknown', 'it was dry already');
  // a seed
  let s = K.keepGoes({ tries: [go(0, 'press the seeds into the mud', 'The mud closed over them.', { outcome: 'waiting', ids: ['p1'] })] }, T); const plant = (sawLook) => ({ id: 'c1', kind: 'plant', from: 'p1', madeAt: T, sawLook });
  s = K.keepGoes({ ...s, creations: [plant('bare ground')] }, T + H); assert.equal(s.goes[0].out, 'waiting'); assert.equal(K.keepGoes({ ...s, creations: [plant('two small leaves')] }, T + DAY).goes[0].out, 'worked'); assert.equal(K.keepGoes({ ...s, creations: [plant('dead and dry')] }, T + DAY).goes[0].out, 'not');
});
test('waiting and unclear goes are not told as failures, and repeated ones are, without saying why', () => {
  const wait = [0, 1, 2, 3].map((n) => go(n, 'lay the willow bark out to dry on the stones', 'It lay flat.', { got: false, conditions: [{ id: 'p1', name: 'willow bark', key: 'wet' }] }));
  assert.deepEqual(K.sideBySide(K.keepGoes({ tries: wait }, T + H), T + H), []);
  const bad = [0, 1, 2].map((n) => go(n, 'bend the oak stick into a hoop', 'It cracked right through.', { got: false })); const l = K.sideBySide(K.keepGoes({ tries: bad }, T + H), T + H).join(''); assert.match(l, /3 times/); assert.match(l, /same way every time/);
  const m = K.keepGoes({ tries: [go(0, 'bend the willow rod into a hoop', 'It went round and stayed.', { got: true, made: ['a willow hoop'], around: 'at the stream, rain', conditions: [{ id: 'a', name: 'a willow rod', key: 'soaked' }], guess: 'the wet will let it give' }), go(9, 'bend the willow rod into a hoop', 'It cracked right through.', { got: false, around: 'in your burrow', conditions: [{ id: 'b', name: 'a willow rod', key: 'dry' }] })] }, T + H), x = K.sideBySide(m, T + H).join('');
  assert.match(x, /It did what you wanted: bend[^\n]*at the stream, rain; the willow rod soaked[^\n]*You had thought: "the wet will let it give"/); assert.match(x, /It did not come off: bend[^\n]*the willow rod dry/); assert.doesNotMatch(x, /because|should|there was no/i); assert.ok(x.length < 1100, `${x.length}`);
});
test('goes from before are read for what they bear out, and none is lost or rewritten', () => {
  const old = [{ at: T - DAY, did: 'lash the bow', end: 'He bound it.', ok: true, made: ['a lashed bow'] }, { at: T - H, did: 'tap the pot', end: 'He tapped it.', ok: false }, { at: T - H, did: 'bend the stick', end: 'It snapped.', ok: false }, { at: T - H, did: 'spin the peg', end: 'One red point.', ok: false, fire: 1 }, { at: T - H, did: 'soak the vine', end: 'It went limp.', ok: true }];
  assert.deepEqual(old.map(K.wentOf), ['unknown', 'unknown', 'not', 'partly', 'worked']); const m = K.keepGoes({ goes: old, goesAt: T, tries: [] }, T + H); assert.equal(m.goes, old);
  assert.doesNotThrow(() => K.sideBySide({ goes: old }, T)); assert.deepEqual(K.sideBySide({}, T), []); assert.deepEqual(G.gleanLines(sim(), brain.emptyMind(T), T), []);
  const many = K.keepGoes({ tries: Array.from({ length: 200 }, (_, n) => go(n, `press stone ${n}`, 'It stayed.', { got: true })) }, T + DAY); assert.equal(many.goes.length, 120);
});
test('a guess goes with the try, is never read by whoever decides, and may be left out', () => {
  const r = trial.parseTry('p1, o2 | rub the ash into the clay, to see whether it drinks less | guess: p1 will keep the wet out'); assert.deepEqual(r.ids, ['p1', 'o2']); assert.equal(r.guess, 'p1 will keep the wet out'); assert.equal(r.intent, 'rub the ash into the clay, to see whether it drinks less');
  assert.equal(trial.parseTry('p1 | bend it slowly').guess, undefined); assert.equal(trial.parseTry('p1 | bend it slowly | guess: what you think will come of it').guess, undefined); assert.match(trial.parseTry('p1 | bend it | because it is springy | guess: it holds').why || '', /springy/);
  const pot = { id: 'p1', name: 'a clay pot', note: '', wet: 5 }, m = { ...brain.emptyMind(T), pack: [pot] }, q = flames.inHand(m, trial.byName(m, { ...r, ids: ['p1'] })); assert.equal(q.guess, 'the clay pot will keep the wet out');
  const p = trial.judgePrompt(m, [pot], q.intent, { life: '', targets: [] }); assert.doesNotMatch(p.system + p.user, /keep the wet out/);
  const t = trial.applyTry(m, { ...q, around: 'at the pond' }, [pot], { what: 'It drank.', usedUp: [], worn: [], items: [], got: false }, T).tries.at(-1); assert.equal(t.guess, q.guess); assert.equal(t.around, 'at the pond');
});

const ASH = go(0, 'rub the ash into the clay pot and drip water on it', 'The water sat on the clay where the ash was rubbed in, and did not soak through.', { got: true, names: ['the clay pot', 'a heap of grey ash'] });
const with1 = (text, t = ASH) => { const m = K.keepGoes({ ...brain.emptyMind(T), tries: [t], pack: [] }, T + MIN); return G.applyGlean(m, G.readGlean(text), T + MIN); };
test('what he notices of a stuff is his own, and is a hunch unless what he saw bears it out', () => {
  const how = (s, t) => with1(s, t).gleaned.list[0].how;
  assert.equal(how('Water does not soak through clay that has ash rubbed in'), 'saw'); assert.equal(how('Water soaks through clay with ash rubbed in'), 'hunch', 'the other way round'); assert.equal(how('Maybe water does not soak through clay with ash rubbed in'), 'hunch'); assert.equal(how('Ash makes flint sharper and brings the fish'), 'hunch');
  assert.deepEqual(with1('Water does not soak through clay that has ash rubbed in').gleaned.list[0].of, ['clay']);
  for (const s of ['one line, or nothing', 'nothing', 'none', '']) assert.equal(G.readGlean(s), null, s);
  const m = K.keepGoes({ ...brain.emptyMind(T), tries: [go(0, 'lay the clay out to dry', 'It lay there.', { conditions: [{ id: 'a', name: 'clay', key: 'wet' }] })] }, T); assert.deepEqual(G.gleanSection(m, T), [], 'nothing has come of it yet');
});
test('it comes back over another thing of the same stuff, says what he saw, and names no use for it', () => {
  const m = with1('Water does not soak through clay that has ash rubbed in'), think = (text, more = {}) => G.gleanLines(sim(), { ...m, tries: [], thoughts: [{ at: T, text }], ...more }, T + 5 * H).join('');
  assert.match(think('I want to look at the hollow drum again.', { workshop: { items: [{ id: 'o1', name: 'a hollow drum', mix: [{ n: 'a lump', stuff: ['clay'] }], where: 'shelf' }] } }), /\[g1\] "Water does not soak[^\n]*You saw it: The water sat on the clay/);
  assert.equal(think('The wind is loud, and I miss Quill.'), ''); assert.equal(think('The wind is loud.', { pack: [{ id: 'p9', name: 'a clay bead' }] }), '', 'not for everything he carries');
  assert.match(G.gleanLines(sim(), { ...with1('Clay with ash keeps fish away'), tries: [], thoughts: [{ text: 'some clay' }] }, T).join(''), /Only a hunch of yours/);
});
test('said again after another go it stands firmer, it can be put right, and there is an end to how much is kept', () => {
  const S = 'Water does not soak through clay that has ash rubbed in'; let m = with1(S); assert.equal(G.applyGlean(G.asked(m, T + MIN), G.readGlean(S), T + MIN).gleaned.list[0].n, 1, 'the same go counts once');
  m = K.keepGoes({ ...G.asked(m, T + MIN), tries: [...m.tries, { ...ASH, t: T + 20 * MIN }] }, T + 21 * MIN); m = G.applyGlean(m, G.readGlean(S), T + 21 * MIN); assert.equal(m.gleaned.list.length, 1); assert.equal(m.gleaned.list[0].n, 2);
  m = G.applyGlean(m, G.readGlean('g1 | The water soaks in after a while all the same'), T + 21 * MIN); assert.equal(m.gleaned.list.length, 1); assert.equal(m.gleaned.list[0].was, S); assert.equal(m.gleaned.list[0].how, 'hunch');
  let k = with1(S); for (let n = 1; n < 90; n++) { const w = [...String(n)].map((c) => 'qwrtpsdfgh'[c] + 'umblor').join(' '); k = K.keepGoes({ ...k, tries: [go(n, `press the ${w}`, 'It stayed as it was.', { got: true })] }, T + n * MIN); k = G.applyGlean(k, { text: `${w} is odd stuff` }, T + n * MIN); }
  assert.equal(k.gleaned.list.length, G.KEEP_GLEANED); assert.ok(k.gleaned.list.some((x) => x.text === S), 'what he saw outlasts the hunches'); assert.ok(JSON.stringify(k.gleaned).length < 20_000);
  const all = { ...k, thoughts: [{ text: 'clay water soak ash stuff odd qumblor wumblor' }] }, l = G.gleanLines(sim(), all, T + 90 * MIN).join(''); assert.ok(l.split('\n').length <= 4); assert.ok(l.length < 1200);
});
test('it is asked for once, in a thought he has anyway, and what he writes is kept', async () => {
  const real = globalThis.fetch; let calls = 0; const prompts = [];
  const reply = '=== THOUGHT ===\nThe pot is on my mind.\n=== PLAN ===\nwander\n=== NOTICED ===\nWater does not soak through clay that has ash rubbed in\n=== END ===';
  const fetchFn = async (_u, o) => { calls++; prompts.push(String(o && o.body)); return new Response(JSON.stringify({ content: [{ type: 'text', text: reply }], candidates: [{ content: { parts: [{ text: reply }] } }], usage: {} }), { status: 200, headers: { 'content-type': 'application/json' } }); };
  globalThis.fetch = fetchFn;
  try {
    const m0 = K.keepGoes({ ...brain.emptyMind(T), started: T - DAY, tries: [ASH], tryAt: T }, T + MIN), s = sim({ pos: { x: 1, z: 2 } }), env = { GEMINI_API_KEY: 'k', FAST_MODELS: 'gemini-x' };
    const r = await brain.think(s, m0, T + MIN, 3, {}, env); assert.equal(calls, 1, 'no more asking than before'); assert.match(prompts[0], /=== NOTICED ===/); assert.equal(r.m.gleaned.list.length, 1); assert.equal(r.m.gleaned.list[0].how, 'saw');
    assert.doesNotMatch(brain.buildPrompt(r.sim, r.m, T + 2 * MIN, 3, {}, env).system, /=== NOTICED ===/); assert.equal(brain.publicState(r.sim, r.m, T + 2 * MIN).gleaned.length, 1);
  } finally { globalThis.fetch = real; }
});
test('he is asked with the go itself in front of him, may say nothing, and is not told what to make of it', () => {
  const m = K.keepGoes({ ...brain.emptyMind(T), tries: [{ ...ASH, guess: 'the ash will fill it' }] }, T + MIN), q = G.gleanSection(m, T + MIN).join('\n');
  assert.match(q, /about your last go: rub the ash into the clay pot/); assert.match(q, /did not soak through/); assert.match(q, /You had thought: "the ash will fill it"/); assert.match(q, /write: nothing/); assert.doesNotMatch(q, /because|worked|failed/i); assert.ok(q.length < 950, `${q.length}`);
  assert.equal(G.applyGlean(m, G.readGlean('nothing'), T + MIN), m); assert.equal(G.readGlean('nothing new'), null); assert.equal(G.readGlean('Nothing.'), null);
  const long = K.keepGoes({ ...brain.emptyMind(T), tries: [go(0, 'spin the peg '.repeat(60), 'The dust smoked and went dark. '.repeat(40), { guess: 'it will glow '.repeat(40) })] }, T + MIN); assert.ok(G.gleanSection(long, T + MIN).join('').length < 1000);
});
