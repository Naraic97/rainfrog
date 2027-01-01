import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { blockedPlanLines } from './src/errand.js';
import { emptyMind, buildPrompt } from './src/brain.js';
let now = Date.UTC(2027,0,1,7,15);
while (life.visitorAt(now,1337) || life.visitorAt(now+10*life.MIN,1337)) now += 5*life.MIN;
const doing = {kind:'own',x:-5.4,z:4,start:now-1000,end:now+30*life.MIN,mode:'forage',label:'busy'};
const sim = {...life.initialState(now,1337),pos:{x:-8,z:3},qctx:{home:null,doing},cooldowns:{'greet:quill':now+5*life.MIN}};
const refused = (reason) => ({t:now-1000,kind:'refused',text:reason});
test('a failed greet is remembered only while the same refusal remains true',()=>{
  const why=life.refusal(sim,{a:'greet'});assert.match(why,/already said hello to Quill/);
  const m={...emptyMind(now),events:[refused(why),refused(why)]};
  const lines=blockedPlanLines(sim,m,now);assert.equal(lines.length,1);assert.equal(lines[0].split(why).length,2);
  assert.deepEqual(blockedPlanLines({...sim,cooldowns:{}},m,now),[]);
  assert.deepEqual(blockedPlanLines(sim,{...m,events:[{...refused(why),t:now-91*life.MIN}]},now),[]);
  assert.match(buildPrompt(sim,m,now,2,{}).user,/recent attempts were turned away/);
});
test('radio repetition and an absent Quill are grounded separately, and stale blockers disappear',()=>{
  const sim2={...sim,qctx:null,recent:['use:radio','use:radio','use:radio'],abilities:['radio']};
  const why=life.refusal(sim2,{a:'use',place:'radio'});assert.match(why,/too often just now/);
  const quill=life.refusal(sim2,{a:'say',text:'Quill, hello'});assert.match(quill,/not close enough/);
  const m={...emptyMind(now),events:[refused(why),refused(quill)]};
  assert.match(blockedPlanLines(sim2,m,now)[0],/use:radio.*|Quill is not close enough/);
  assert.deepEqual(blockedPlanLines({...sim,recent:[]},m,now),[]);
});
