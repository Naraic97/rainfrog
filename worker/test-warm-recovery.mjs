import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { emptyMind } from './src/brain.js';
import { feel, warmthStep, warmthLines, warmTo } from './src/warmth.js';
const now = Date.UTC(2027, 0, 1, 5, 8);
const sim = { ...life.initialState(now, 1337), t: now, pos: life.HOME,
  act: null, queue: [], weather: { kind: 'partly', tempC: 3.7, windKmh: 39 },
  needs: { belly: 52, rest: 73, social: 93, curiosity: 99, comfort: 100 } };
const m = { ...emptyMind(now), warm: 48, warmAt: now, coldNow: { at: now-2*life.HOUR } };
const warmup = { a: 'stay', what:'lie', minutes:8, warmup:true };
const errand = { a:'go', place:'workshop', for:'fetch the dry peg' };
const active = life.advance({ ...sim, queue:[warmup, errand] }, now + life.MIN).state;

test('recovered body is distinguished from cold and strong wind outside', () => {
  assert.match(warmthLines(sim,m,now).join(' '), /chill has gone from your body for now/);
  assert.doesNotMatch(warmthLines(sim,{...m,warm:35},now).join(' '), /chill has gone/);
  const recovered = warmthStep(sim,m,now);
  assert.equal(recovered.m.coldNow,null);
  assert.ok(recovered.m.events.some(e=>e.label==='stopped shivering'));
  assert.equal(warmthStep(sim,{...m,warm:38},now).m.coldNow.at,m.coldNow.at);
});
test('automatic warming ends when the achievable warmth target is reached', () => {
  assert.equal(active.act.kind,'stay'); assert.ok(active.act.intent.warmup);
  const target=warmTo(active,feel(active,m,active.t));
  const r=warmthStep(active,{...m,warmAt:active.t,warm:target+0.1},active.t);
  assert.equal(r.sim.act,null); assert.deepEqual(r.sim.queue,[errand]);
  const cold=warmthStep(active,{...m,warmAt:active.t,warm:target-1},active.t);
  assert.equal(cold.sim.act,active.act);
});
test('chosen rest remains valid after warming up',()=>{
  const chosen={...active,act:{...active.act,intent:{a:'stay',what:'lie',minutes:8}}};
  assert.ok(warmthStep(chosen,{...m,warmAt:active.t,warm:70},active.t).sim.act);
});
