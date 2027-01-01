import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import { emptyMind, buildPrompt, tendPlants, plantLook } from './src/brain.js';
import { sown } from './src/sow.js';
import { cropLook } from './src/crops.js';
const now = Date.UTC(2027,0,1,7,15), seeds = { id:'p2', name:'a handful of flat striped grains' };
const x = life.PLACES.workshop.x, z = life.PLACES.workshop.z;
const plant = sown(seeds,'in the soil',x,z,'the workshop',now);
const state = { ...life.initialState(now, 1337), pos:{x,z}, act:null, queue:[], weather:{kind:'overcast',tempC:8} };
const m = { ...emptyMind(now), creations:[plant], events:[] };
test('buried seeds are not described as sprouted before the visible growth stage',()=>{
  assert.match(cropLook(plant),/nothing showing/);
  assert.match(cropLook({...plant,grown:4}),/nothing showing/);
  assert.match(cropLook({...plant,grown:5}),/something just showing/);
  assert.match(plant.sawLook,/nothing showing/);
});
test('first germination is observed only near the planting and logged once',()=>{
  const older={...plant,grown:6,grownAt:now,at:now-6*life.HOUR,madeAt:now-6*life.HOUR};
  const far=tendPlants({...state,pos:{x:x+14,z}}, {...m,creations:[older]},now);
  assert.equal(far.events.length,0); assert.equal(far.creations[0].sawLook,plant.sawLook);
  const near=tendPlants(state,{...m,creations:[older]},now);
  assert.match(near.events[0].text,/nothing showing.*something just showing/);
  assert.equal(near.sawPlant.id,plant.id);
  assert.equal(tendPlants(state,{...m,...near},now+1000).events.length,1);
  const legacy=tendPlants(state,{...m,creations:[{...older,sawLook:undefined}]},now);
  assert.equal(legacy.sawPlant.id,plant.id);
});
test('remembered planting is distinct from the inventory even after later creations',()=>{
  const c={...plant,grown:60,sawLook:undefined}, more=Array.from({length:9},(_,i)=>({id:`a${i}`,kind:'own',name:`thing ${i}`,at:now,x,z}));
  const p=buildPrompt({...state,pos:{x:x+14,z}}, {...m,creations:[c,...more]},now,2,{}).user;
  assert.match(p,/Things you planted, still in their places \(not in your pack or lost\):.*flat striped grains near the workshop: you remember planting it, but have no later sighting/);
  assert.doesNotMatch(p,/flat striped grains near the workshop:.*green bristly/);
});
