import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
const T = Date.UTC(2026,11,29,0,30);
test('a nearly dry bow does not make independent dry rubbing surfaces wet or stop their use',async()=>{
  const F=await import('./src/fire.js');
  const sim={...life.initialState(T),pos:life.HOME,weather:{kind:'clear',tempC:3}};
  const bow={id:'p108',name:'a small strung bow',wet:40.08};
  const wood=[{id:'p1',name:'a dry willow spindle',wood:'willow',wet:10},{id:'p2',name:'a dry willow stick',wood:'willow',wet:10}];
  const intent='spin the spindle in the notch of the willow stick with the bow to make fire';
  const m={...brain.emptyMind(T),pack:[bow,...wood],rubs:12,tries:[{intent,what:'The wood grew warm and smoked.'}]};
  const go=(b)=>F.work(m,sim,{intent,on:[],ids:['p108','p1','p2']},[b,...wood],[],life.HOME,T,()=>0.99);
  assert.equal(go(bow).fact,go({...bow,wet:10}).fact);
  assert.match(F.fireLines(sim,m,T).join(' '),/other things will work/);
  assert.doesNotMatch(F.fireLines(sim,{...m,tries:[]},T).join(' '),/other things will work/);
});

test('recalled long experiments retain the result rather than only an intention',async()=>{
  const {recallLine}=await import('./src/memoryrecall.js');
  const line=recallLine('goes',{did:'spin the wooden spindle and bow with the clay plate and the old stone '.repeat(10),end:'The cord slipped and no ember formed.'});
  assert.ok(line.length<=240); assert.match(line,/Saw: The cord slipped and no ember formed/);
  assert.match(recallLine('goes',{did:'spin the bow '.repeat(30),end:'There was dust. '.repeat(90)+'No flame came.'}),/No flame came\.$/);
  assert.equal(recallLine('lessons',{by:'hands',text:'Wet clay slumped.'}),'Wet clay slumped.');
});
test('learning compares repeated failures only when actual item conditions are known and still similar',async()=>{
  const {trialConditions,retryEvidence}=await import('./src/knowhow.js');
  const item={id:'p1',name:'a wet willow stick',wet:80};
  const intent='bend the willow stick into a hoop';
  const m={pack:[item],tries:[{t:T-120000,intent,got:false,what:'It snapped.',conditions:trialConditions([item])},{t:T-60000,intent,got:false,what:'It cracked.',conditions:trialConditions([item])}]};
  assert.match(retryEvidence(m,T,new Set(['willow','stick'])).join(' '),/same observed condition/);
  assert.deepEqual(retryEvidence({...m,pack:[{...item,wet:30}]},T),[]);
  assert.deepEqual(retryEvidence({...m,pack:[{...item,id:'p2'}]},T),[]);
  assert.deepEqual(retryEvidence({...m,tries:m.tries.map(({conditions,...r})=>r)},T),[]);
  assert.deepEqual(retryEvidence(m,T,new Set(['fire'])),[]);
  const fire={...m,tries:m.tries.map(t=>({...t,got:undefined,intent:'spin the willow stick to make a fire',what:'It smoked, then went cold.'}))};
  assert.match(retryEvidence(fire,T,new Set(['willow','stick'])).join(' '),/same observed condition/);
  const sim={...life.initialState(T),pos:life.HOME};
  const prompt=brain.buildPrompt(sim,{...brain.emptyMind(T),...m},T,1,{recalled:['Tried: bend the willow. Saw: It cracked.']},{MEMORY_RECALL:'1'});
  assert.match(prompt.user,/not necessarily required/);
});
