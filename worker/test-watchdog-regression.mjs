import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { lookOver } from './src/watcher.js';

const T = Date.UTC(2026, 11, 30, 15, 25), M = 60_000;
const label = 'sitting in the burrow, getting warm before he goes on';
const home = () => ({ x: life.HOME.x, z: life.HOME.z });
const warmingState = () => {
  const s = life.initialState(T - M, 42);
  return { ...s, t: T, pos: home(), chill: 45, warmTo: 52,
    needs: { ...s.needs, rest: 94 },
    act: { kind: 'stay', start: T - M, end: T + 7 * M, segs: [
      { k: 'do', use: 'stay', what: 'sit', doing: label, at: home(), start: T - M, end: T + 7*M }
    ] } };
};
const event = (ago, kind, fields = {}) => ({ t: T - ago*M, kind, ...fields });
const warmHistory = () => ({ warm: 45, thoughts: [], tries: [],
  events: [65, 48, 32, 16, 1].map(n => event(n, 'stay', { label })) });
const has = (s, m, key) => lookOver(s,m,T).find(x => x.key === key);

test('repeated warming with plenty of rest and no intervening activity is reported, without modifying state', () => {
  const s = warmingState(), m = warmHistory(), before = structuredClone({s,m});
  assert.equal(life.pose(s,T).label,label);
  const w = has(s,m,'warming');
  assert.match(w.text,/5 times over 64 minutes/);
  assert.match(w.text,/45\/100, target 52\/100; rest is 94\/100/);
  assert.match(w.text,/not proof/);
  assert.deepEqual({s,m},before);
});

test('ordinary warming, reached target, low rest, sleep, and stale history are not warming-loop findings', () => {
  const s = warmingState(), m = warmHistory();
  assert.equal(has(s,{...m,events:m.events.slice(-2)},'warming'),undefined);
  assert.equal(has(s,{...m,warm:53},'warming'),undefined);
  assert.equal(has({...s,needs:{...s.needs,rest:35}},m,'warming'),undefined);
  const sleeping = {...s,act:{...s.act,segs:[{...s.act.segs[0],use:'sleep',doing:'asleep'}]}};
  assert.equal(has(sleeping,m,'warming'),undefined);
  assert.equal(has(s,{...m,events:m.events.map(e=>({...e,t:e.t-30*M}))},'warming'),undefined);
  assert.equal(has({...s,act:null},m,'warming'),undefined);
});

test('actual work, a fresh experiment or a different stay resets the warming run', () => {
  const s = warmingState(), m = warmHistory();
  for (const e of [event(20,'make',{label:'tried a different way'}),event(20,'use',{place:'berrybush'}),event(20,'stay',{label:'reading a book at home in the burrow'})])
    assert.equal(has(s,{...m,events:[...m.events,e]},'warming'),undefined);
  assert.equal(has(s,{...m,tries:[{at:T-20*M}]},'warming'),undefined);
});

test('different refusal reasons are both reported instead of one hiding the other', () => {
  const a = 'you have only just had a nap and are not sleepy';
  const b = 'TRY: the named item is no longer with you';
  const events = [55,44,33,22,11].map(n => event(n,'refused',{text:a}))
    .concat([50,40,30,20].map(n => event(n,'refused',{text:b})));
  const refusals = lookOver(warmingState(),{events},T).filter(x => x.key.startsWith('refused:'));
  assert.equal(refusals.length,2);
  assert.notEqual(refusals[0].key,refusals[1].key);
  assert.match(refusals[0].text,/5 times.*nap/);
  assert.match(refusals[1].text,/4 times.*TRY/);
});

test('duplicate refusal records and future events do not manufacture a pattern', () => {
  const text = 'TRY: the named item is no longer with you';
  const e = event(2,'refused',{text});
  const events = [e,e,e,e,event(-1,'refused',{text}),event(3,'refused',{text})];
  assert.ok(!lookOver(warmingState(),{events},T).some(x=>x.key.startsWith('refused:')));
});

test('ordinary sleep does not trigger the awake inactivity alert', () => {
  const s = warmingState(), m = { tries:[{at:T-7*60*M}], thoughts:Array.from({length:9},(_,i)=>({at:T-(9-i)*20*M,text:'The rain is quiet.'})), events:[] };
  assert.ok(has(s,m,'idle'));
  const sleeping = {...s,act:{...s.act,segs:[{...s.act.segs[0],use:'sleep',doing:'asleep'}]}};
  assert.equal(has(sleeping,m,'idle'),undefined);
});

test('urgent hunger and model failures cannot be crowded out by observational warnings', () => {
  const s = warmingState(), m = warmHistory();
  const refusals = [70,60,50,40].flatMap(n => [
    event(n,'refused',{text:'you have only just had a nap'}),
    event(n,'refused',{text:'TRY: the named item is no longer with you'})
  ]);
  const places = Array.from({length:9},(_,i)=>event(180+i,'use',{place:'radio'}));
  const thoughts = [70,55,40,25,10].map(n=>({at:T-n*M,text:'I will pinch a hollow pot from the big heap of soft clay and see whether it rings.'}));
  const found = lookOver({...s,needs:{...s.needs,belly:5}}, {...m,events:[...places,...refusals,...m.events],thoughts,lastError:{at:T-M,errors:['offline']}},T);
  assert.equal(found.length,6);
  assert.ok(found.slice(0,2).some(f=>f.key==='hungry'));
  assert.ok(found.slice(0,2).some(f=>f.key==='model'));
});
