import test from 'node:test';
import assert from 'node:assert/strict';
import {MEADOW,MEADOW_KINDS,meadowLayout,meadowPath,bloomShare} from '../docs/meadow.js';
import {heightAt,brookAt} from '../docs/terrain.js';
import {inland} from '../docs/widen.js';
import * as life from '../docs/life.js';
import {meadowGather,leftOf,stockStep,stockPublic,kindOf,storeOf} from './src/stock.js';
import {cropOf,CROPS} from './src/crops.js';
import {growth} from '../docs/growth.js';
const summer=Date.UTC(2027,6,1),winter=Date.UTC(2027,0,1),mild={kind:'clear',tempC:15};
test('meadow layout is fixed, varied, inland, clear of water and has a walking corridor',()=>{
 const opts={height:heightAt,inland,brook:(x,z)=>brookAt(x,z).d};
 const p=meadowLayout(opts);
 assert.deepEqual(p,meadowLayout(opts));assert.ok(p.length>300);
 for(const k of Object.keys(MEADOW_KINDS))assert.ok(p.some(x=>x.kind===k),k);
 for(const x of p){assert.ok(inland(x.x,x.z)>=1.75);assert.ok(brookAt(x.x,x.z).d>=1.45);assert.ok(x.y>=-.1);assert.ok(Math.abs(x.x-meadowPath(x.z))>=.44);}
 assert.equal(life.PLACES.meadow.x,MEADOW.x);assert.equal(life.PLACES.meadow.z,MEADOW.z);
 assert.equal(life.knows({found:[]},'meadow'),false);assert.equal(life.knows({found:['meadow']},'meadow'),true);
 assert.ok(life.PLACES.meadow.uses.rootle);assert.ok(!life.PLACES.meadow.uses.forage);
});
test('flowers follow season and snow',()=>{
 assert.equal(bloomShare('flax',summer,mild),1);assert.equal(bloomShare('flax',winter,mild),0);
 assert.ok(bloomShare('daisy',winter,mild)>0);assert.equal(bloomShare('daisy',summer,{kind:'snow',tempC:-2}),0);
});
test('both creatures draw down the same bounded meadow reserve; wild seed is plantable',()=>{
 let m={weather:mild,stockAt:summer};
 const seed=meadowGather(m,'flax seeds',summer);assert.equal(cropOf(seed.item),'flax');assert.ok(!seed.item.fibre);m=seed.m;
 const stalk=meadowGather(m,'flax stalks',summer);assert.equal(stalk.item.fibre,true);m=stalk.m;
 assert.equal(leftOf(m,'meadow','meadow_flax').left,0);assert.equal(meadowGather(m,'flax seeds',summer).item,undefined);
 const herbs=meadowGather(m,'chamomile flowers',summer);assert.equal(herbs.item.herb,'chamomile');
 assert.equal(stockPublic(m).meadow.meadow_flax.share,0);
 const grown=stockStep(m,'open',summer+6*3600000);assert.ok(leftOf(grown,'meadow','meadow_flax').left>0);
 const frozen=stockStep({...m,weather:{kind:'snow',tempC:-2}},'open',summer+6*3600000);assert.equal(leftOf(frozen,'meadow','meadow_flax').left,0);
 assert.equal(kindOf('flax','heath'),'grass');assert.equal(storeOf('heath','meadow_flax'),null);
});
test('winter has dry seeds but no summer flowers; new seed kinds use cultivation stages',()=>{
 assert.ok(meadowGather({weather:mild},'flax seeds',winter).item);
 assert.equal(meadowGather({weather:mild},'lavender sprigs',winter).item,undefined);
 for(const k of ['thrift','trefoil','clover','yarrow','poppy','daisy','campion','buttercup']) {
  const seed=meadowGather({weather:mild},k+' seeds',summer).item;assert.equal(cropOf(seed),k);assert.equal(growth({species:k,grown:CROPS[k].ripe},summer).share,1);
 }
});
