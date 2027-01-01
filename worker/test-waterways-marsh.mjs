import test from 'node:test';
import assert from 'node:assert/strict';
import { BROOKS, STREAM, FALLS, heightAt, underRock, SEA_Y } from '../docs/terrain.js';
import { MARSH_CENTRE, inland, marshBogAt, marshCrosses, marshWalkFactor } from '../docs/widen.js';
import * as life from '../docs/life.js';
import { waterStep } from './src/water.js';
import { pelletStep } from './src/pellets.js';

const H=3600_000, now=Date.UTC(2027,0,1,12);
const c=MARSH_CENTRE, dry={ground:.12,flood:0}, flood={ground:.98,flood:.9};
test('the lake outlet is above its channel bed all the way to the sea, even at low tide',()=>{
  const B=BROOKS[1];
  assert.ok(inland(B.at(-1).x,B.at(-1).z)<-.5);
  assert.ok(inland(STREAM.at(-1).x,STREAM.at(-1).z)<-.5);
  for(const p of B.filter(p=>p.z>=26)){
    for(const f of [heightAt,underRock]) assert.ok(p.y-.03-f(p.x,p.z)>.12,'exposed water at '+JSON.stringify(p));
  }
  for(let i=1;i<B.length;i++)assert.ok(B[i].y<=B[i-1].y+.00001);
});
test('plunge pool is a real shallow basin connected to the existing brook',()=>{
  const y=BROOKS[2][0].y-.03;
  assert.ok(heightAt(FALLS.pool.x,FALLS.pool.z)<y-.12);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;
    assert.ok(heightAt(FALLS.pool.x+.52*Math.cos(a),FALLS.pool.z+.52*Math.sin(a)) < y, 'pool bank at '+a);
  }
});
test('marsh severity changes with saturation, stays local and leaves a bounded crossing time',()=>{
  const a={x:c.x-8,z:c.z},b={x:c.x+8,z:c.z};
  assert.ok(marshBogAt(c.x,c.z,flood) > marshBogAt(c.x,c.z,dry));
  assert.equal(marshBogAt(0,0,flood),0);
  assert.equal(marshWalkFactor(flood,{x:0,z:0},{x:2,z:1}),1);
  assert.ok(marshWalkFactor(flood,a,b)>marshWalkFactor(dry,a,b)+.4);
  assert.ok(marshWalkFactor(flood,a,b)<=1.9);
  assert.equal(marshCrosses(a,b,dry),false); assert.equal(marshCrosses(a,b,flood),true);
});
test('both body widths can choose a drier detour and still reach the destination',()=>{
  const a={x:c.x-8,z:c.z},b={x:c.x+8,z:c.z};
  const weighted=(path)=>path.reduce((o,p,i)=>{
    const q=i?path[i-1]:a,d=Math.hypot(p.x-q.x,p.z-q.z);
    return o+d*(marshWalkFactor(flood,q,p)-1);
  },0);
  for(const slim of [false,true]){
    const plain=life.route(a,b,[],slim,dry), avoiding=life.route(a,b,[],slim,flood);
    assert.deepEqual(avoiding.at(-1),b);
    assert.ok(weighted(avoiding)<weighted(plain),'choose a less boggy path for '+slim);
  }
});
test('authoritative water step carries current wetness into shared simulation state',()=>{
  const sim=life.initialState(now);
  const state={stream:{at:now,soil:0,ground:.76,soak:10,flood:.5,level:1,on:true}};
  const out=waterStep(sim,state,now);
  assert.deepEqual(out.sim.marshState,{ground:.76,flood:.5});
});
test('old dung eventually crumbles in the burrow without deleting owl pellets',()=>{
  const sim=life.initialState(now);
  const dung={id:'d',name:'a twist of fox dung',place:'burrow',x:life.PLACES.burrow.x,z:life.PLACES.burrow.z,wet:10,at:now-120*H};
  const recent={...dung,id:'new',at:now-H};
  const pellet={...dung,id:'p',name:'a grey felty lump'};
  const m={out:[dung,recent,pellet],events:[],pelletAt:now-H};
  assert.deepEqual(pelletStep(sim,m,now).out.map(i=>i.id),['new','p']);
});
