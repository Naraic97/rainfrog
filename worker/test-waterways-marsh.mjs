import test from 'node:test';
import assert from 'node:assert/strict';
import { BROOKS, STREAM, FALLS, heightAt, underRock, SEA_Y, ravineBankPoint, streamAt, peakWay } from '../docs/terrain.js';
import { LAND, MARSH_CENTRE, inland, marshBogAt, marshCrosses, marshWalkFactor, ravineCrosses, ravineHard } from '../docs/widen.js';
import * as life from '../docs/life.js';
import { connectedRiver } from '../docs/stream.js';
import { waterAt } from './src/fish.js';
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

// The rendered mesh samples the actual island on a .28-unit triangle grid.
// Check the rendered ground as well as the analytical terrain.
function gridHeight(x,z){
  const R=LAND.r+1.2,step=2*R/280,x0=LAND.x-R,z0=LAND.z-R;
  const X=x0+Math.floor((x-x0)/step)*step,Z=z0+Math.floor((z-z0)/step)*step,u=(x-X)/step,v=(z-Z)/step;
  const a=underRock(X,Z),b=underRock(X+step,Z),c=underRock(X,Z+step),d=underRock(X+step,Z+step);
  return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
test('cascade connects to the old stream head in one downhill ribbon, including low flow',()=>{
  const end=BROOKS[2].at(-1);
  assert.deepEqual(end,STREAM[0]);
  for(const level of [.05,.4,1]){
    const r=connectedRiver(level);
    assert.ok(r.pts.length===BROOKS[2].length+STREAM.length-1);
    for(let i=1;i<r.pts.length;i++)assert.ok(r.pts[i].y<=r.pts[i-1].y+1e-6,'downhill at row '+i);
    for(let i=0;i<=r.join+8;i++){
      const p=r.pts[i],a=r.pts[Math.max(0,i-1)],b=r.pts[i+1],L=Math.hypot(b.x-a.x,b.z-a.z),nx=-(b.z-a.z)/L,nz=(b.x-a.x)/L;
      for(const k of [-.85,0,.85]){
        const x=p.x+nx*r.width(i)*k,z=p.z+nz*r.width(i)*k;
        assert.ok(p.y-heightAt(x,z)>.025,'unobstructed surface at row '+i+' flow '+level);
        assert.ok(p.y-underRock(x,z)>.025,'ground mesh agrees at '+i);
        assert.ok(p.y-gridHeight(x,z)>.025,'actual terrain triangles do not clip the water at '+i);
      }
    }
  }
});
test('ridge crossings stay out of deep channel and upper rivulet is seasonal, not a lake',()=>{
  const a={x:-26,z:-6.6},b={x:-20,z:-6.6};
  assert.ok(ravineCrosses(a,b));
  assert.equal(ravineHard(-23.55,-9.8),false,'upper ford is passable');
  assert.equal(ravineHard(-21.4,-2.5),false,'lower ford is passable');
  for(const slim of [false,true]){
    const way=life.route(a,b,[],slim);let prev=a;
    for(const next of way){assert.ok(!ravineCrosses(prev,next),'no transverse ravine shortcut');prev=next;}
  }
  const p=BROOKS[2][40];
  assert.equal(waterAt(p,{stream:{on:false,level:0}}),null);
  assert.equal(waterAt(p,{stream:{on:true,level:.5}}),'stream');
});

test('existing ridge rocks and slate are moved onto a bank without blocking the channel or mountain path',()=>{
  const B=BROOKS[2];
  for(const p of B.filter(p=>p.z>-10.8&&p.z<-2))for(const radius of [.2,.6,.95]){
    const q=ravineBankPoint(p.x,p.z,radius);
    assert.ok(Math.min(streamAt(q.x,q.z,B).d,streamAt(q.x,q.z,STREAM).d)>=.54+radius-1e-6);
    assert.ok(peakWay(q.x,q.z).d>=.8+radius-1e-6);
    assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<4.5);
  }
  assert.deepEqual(ravineBankPoint(0,0,1),{x:0,z:0});
});
