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
  assert.match(warmthLines(sim,m,now).join(' '), /feel no chill in your body now/);
  assert.doesNotMatch(warmthLines(sim,{...m,warm:35},now).join(' '), /feel no chill/);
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

test('after the mountain trip, 51% in clear 6C / 22 km/h weather releases the burrow reflex', () => {
  const day = Array.from({length: 48}, (_,i) => now + i * 30 * life.MIN).find(t => life.daylight(t) > 0.8);
  const weather = {kind:'clear', tempC:6, windKmh:22};
  const home = {...sim,t:day,weather,chill:35,warmTo:52,queue:[warmup,warmup,errand]};
  const inBed = life.advance(home,day+life.MIN).state;
  assert.equal(inBed.act.intent.warmup,true);
  const ready = warmthStep({...inBed, felt:{at:day, words:['cold','content']}}, {...m,warm:51,warmAt:inBed.t},inBed.t);
  assert.equal(ready.sim.warmTo,46);
  assert.equal(ready.sim.act,null);
  assert.deepEqual(ready.sim.queue,[errand]);
  assert.equal(ready.m.warm,51);
  assert.equal(life.feelingShown(ready.sim),'content');
  const next = life.advance(ready.sim,inBed.t+1000).state;
  assert.equal(next.act.intent.place,'workshop');
  assert.equal(next.act.intent.warmup,undefined);
  const cold = warmthStep(inBed,{...m,warm:30,warmAt:inBed.t},inBed.t);
  assert.ok(cold.sim.act.intent.warmup,'a genuinely cold body still recovers');
  const wet = warmthStep(inBed,{...m,warm:51,warmAt:inBed.t,dipAt:inBed.t-1000},inBed.t);
  assert.equal(wet.sim.warmTo,52,'recently wet skin still warrants a reserve');
  assert.ok(wet.sim.act.intent.warmup);
  const idle = {...inBed, queue:[], act:{...inBed.act,intent:{a:'stay',what:'lie',idle:true}}};
  const awaken = warmthStep(idle,{...m,warm:51,warmAt:inBed.t},inBed.t);
  assert.equal(awaken.sim.act,null);
  assert.ok(awaken.m.rethinkAt >= inBed.t);
  const chosen = {...idle,act:{...idle.act,intent:{a:'stay',what:'lie'}}};
  const resting = warmthStep(chosen,{...m,warm:51,warmAt:inBed.t},inBed.t);
  assert.ok(resting.sim.act);
  assert.match(resting.sim.act.segs.at(-1).doing,/resting/);
});

test('the mountain still chills him and triggers a return before he gets numb', () => {
  const day = Array.from({length:48},(_,i)=>now + i * 30 * life.MIN).find(t=>life.daylight(t)>0.8);
  const peak = {...sim,t:day,pos:life.standAt('peak'),weather:{kind:'clear',tempC:6,windKmh:22},act:null,queue:[]};
  const body = {...m,warm:40,warmAt:day,fledAt:0};
  assert.ok(feel(peak,body,day).t < 2);
  const r = warmthStep(peak,body,day);
  assert.equal(r.sim.queue[0].place,'burrow');
  assert.ok(r.sim.queue.some(q=>q.warmup));
});
