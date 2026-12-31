import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { waterPlan, waterAccess, frostHint, thirstStep } from './src/fresh.js';
const now = 1800000000000;
const sim = {...life.initialState(now,1337,[]), found:['stream','lake'], needs:{belly:70,rest:75}, chill:80, pos:{...life.PLACES.burrow}, queue:[{a:'use',place:'puddle'},{a:'go',place:'hill'}]};
const frozen = {water:33,stream:{on:true,level:0.6},ice:{puddle:{h:3},pond:{h:4},lake:{h:5}}};
test('thirsty frog changes a planned soak before emergency thirst',()=>{
  const plan=waterPlan(sim,frozen);
  assert.deepEqual(plan.queue,[{a:'use',place:'stream'},sim.queue[1]]);
  assert.deepEqual(waterAccess(sim,frozen).places,['stream']);
  assert.match(frostHint(sim,frozen)[0],/stream/);
  assert.equal(waterPlan(sim,{...frozen,ice:{puddle:{h:3,hole:{x:1,z:1}}}}),sim);
  for(const step of [{a:'use',place:'puddle',said:'inspect the ice'},{a:'go',place:'puddle'},{a:'use',place:'puddle',hold:true}]){
    const s={...sim,queue:[step]};assert.equal(waterPlan(s,frozen),s);
  }
});
test('unknown or dry streams are skipped and open pond is usable',()=>{
  assert.equal(waterPlan({...sim,found:[]},frozen).queue[0].a,'stay');
  assert.equal(waterPlan(sim,{...frozen,stream:{on:false,level:0.6}}).queue[0].a,'stay');
  const pond={...frozen,ice:{puddle:{h:3},lake:{h:3}},stream:{level:0}};
  assert.equal(waterPlan(sim,pond).queue[0].place,'pond');
  assert.equal(waterPlan({...sim,chill:18},pond).queue[0].a,'stay');
});
