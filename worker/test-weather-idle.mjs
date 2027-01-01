import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as trial from './src/trial.js';
import * as brain from './src/brain.js';

const t = Date.UTC(2026, 11, 31, 12);
const wx = { kind: 'rain', tempC: 6, windKmh: 10 };
const sim = { ...life.initialState(t, 1337), pos: life.HOME, weather: wx, chill: 52, warmTo: 52,
  needs: { belly: 82, rest: 85, social: 73, curiosity: 98, comfort: 100 }, indoors: { pack: ['p1'], book: 'Camp-lore', read: 'Camp-lore' } };
const watch = { a: 'stay', what: 'door', said: 'watching the rain' };
const m = { ...brain.emptyMind(t), warm: 52, water: 98,
  pack: [{ id: 'p1', name: 'dry peg' }, { id: 'p2', name: 'wooden bow' }, { id: 'p3', name: 'charcoal' }] };
const thought = 'My belly is full and my feet are warm. The peg and the bow are dry in my pack, and the charcoal is with me too. I want to try the spin once more, steady this time, with a pinch of charcoal dust packed in the notch, and blow only if a red point shows. The wood store can wait until I am dry and out of the rain.';

test('mentioning rain without wanting to watch it keeps him sheltered', () => {
  assert.equal(life.stayKind('stay out of the rain'), 'sit');
  assert.equal(life.stayKind('watch the rain'), 'door');
  assert.equal(life.stayKind('watching the snow from the mouth'), 'door');
  assert.equal(life.stayKind('lie on the oak leaves and warm up'), 'lie');
});
test('repeated weather watching is shorter; a change in weather or enough time renews it', () => {
  assert.equal(life.stayPlan(sim, 'door').minutes, 8);
  const first = life.advance({ ...sim, queue: [watch] }, t + 60_000).state;
  assert.equal(first.weatherWatch.kind, 'rain');
  assert.equal(life.stayPlan(first, 'door').minutes, 3);
  assert.equal(life.stayPlan({ ...first, weather: { ...wx, kind: 'snow' } }, 'door').minutes, 8);
  assert.equal(life.stayPlan({ ...first, t: t + 31 * life.MIN }, 'door').minutes, 8);
  const recent = { ...first, stayed: 'sit' };
  const choices = new Set(Array.from({length: 100}, (_,i) => life.quietChoice({ ...recent, seed: i+1 })));
  assert.equal(choices.has('door'), false);
  assert.equal(choices.has('book'), true);
});
test('a concrete immediate thought can become a grounded try during passive watching', () => {
  const req = trial.thoughtTry(m, [watch], t, thought);
  assert.ok(req);
  assert.deepEqual(req.ids.sort(), ['p1','p2','p3']);
  assert.ok(req.home);
  assert.match(req.intent, /spin once more/);
});
test('cannot invent absent tools, override real music/work/rest, or enact deferred or vague thoughts', () => {
  for (const plan of [[{ a: 'touch', thing: 'clay drum', pattern: 'x.x.' }], [{ a:'go', place:'workshop' }], [{ a:'stay', what:'lie'}], [{ a:'stay', what:'book'}], [{a:'stay',what:'door',warmup:true}], [{a:'stay',what:'sit',said:'wait until the rain stops'}], [{a:'wait',minutes:2}]]) assert.equal(trial.thoughtTry(m,plan,t,thought),null);
  for (const said of ['I wonder whether the bow would spin the peg.', 'I want to try the bow someday.', 'I want to try the bow again when the rain stops.', 'I will wait until the rain passes then spin the peg.', 'I want to spin the peg again if the rain stops.']) assert.equal(trial.thoughtTry(m,[watch],t,said),null,said);
  assert.equal(trial.thoughtTry({ ...m, pack: [], workshop: {items:m.pack} },[watch],t,thought),null);
  assert.equal(trial.thoughtTry({ ...m, pendingTry: {req:{}} },[watch],t,thought),null);
});
const env = { GEMINI_API_KEY:'k', GEMINI_BASE_URL:'http://gemini.test', FAST_MODELS:'fast-a', THINK_EVERY_MIN:'12' };
const response = (thought,plan) => async () => new Response(JSON.stringify({candidates:[{content:{parts:[{text:`=== THOUGHT ===\n${thought}\n=== PLAN ===\n${plan}\n=== END ===`}]}}]}), {status:200});
test('worker turns a passive weather sit into his own queued handwork without any extra thought call', async () => {
  const active = life.advance({...sim,queue:[watch]},t+2*life.MIN).state;
  const now=active.t;
  const r=await brain.think(active,{...m,tryAt:now-30_000},now,10,{},env,response(thought,'stay in watching the rain'));
  assert.equal(r.m.tryNext.length,1);
  assert.deepEqual(r.m.tryNext[0].ids.sort(),['p1','p2','p3']);
  assert.ok(r.sim.act,'watching continues during the normal 90-second trial cooldown');
  const ready=await brain.think(active,{...m,tryAt:now-120_000},now,10,{},env,response(thought,'stay in watching the rain'));
  assert.ok(ready.m.pendingTry || ready.m.tries.length,'he sets out or attempts it');
  assert.equal(ready.sim.act,null,'watching yields once handwork is ready');
  assert.equal(r.m.thinksToday,1);
  const chosen=await brain.think(active,{...m,tryAt:now-30_000},now,10,{},env,response(thought,'play clay drum'));
  assert.equal(chosen.m.tryNext.length,0,'a deliberately different plan is respected');
  const cold=await brain.think(active,{...m,warm:25,tryAt:now-30_000},now,10,{},env,response(thought,'stay in watching the rain'));
  assert.equal(cold.m.tryNext.length,0,'urgent cold is not overridden');
});
