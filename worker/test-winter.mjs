import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as clothing from './src/clothing.js';
import * as winter from './src/winter.js';
import * as roof from './src/roof.js';
import { clearWork } from './src/snow.js';
import { feel } from './src/warmth.js';

const now = Date.UTC(2026, 11, 29, 12);
const cape = { id:'p1', name:'a leather cloak', wet:10 };
const req = (intent,id='p1')=>({intent,ids:[id],on:[]});
const body = p=>({...life.initialState(now),pos:p,weather:{tempC:0,kind:'snow',windKmh:17}});
test('clothing only protects when worn, including in the actual warmth calculation', ()=>{
  const m={pack:[cape]}, sim=body(life.HOME);
  assert.equal(clothing.protection(m).body,0);
  const put=clothing.wearing({try:req('put on the cloak')},m,now);
  assert.equal(put.m.pack[0].wearing,true);
  assert.equal(put.r.try,null);
  const dry=clothing.protection(put.m).body;
  assert.ok(dry>0);
  assert.ok(feel(sim,put.m,now).why.wrap>0);
  assert.equal(feel(sim,m,now).why.wrap,undefined);
  assert.ok(clothing.protection({pack:[{...put.m.pack[0],wet:70}]}).body<dry);
  const off=clothing.wearing({try:req('take the cloak off')},put.m,now).m;
  assert.equal(clothing.protection(off).body,0);
  assert.equal(clothing.wearing({try:req('might put the cloak on')},m,now).m,m);
  assert.equal(clothing.work({pack:[]},req('put on the cloak'),[cape]),null);
  assert.equal(clothing.step({pack:[],out:put.m.pack}).out[0].wearing,false);
});
test('wearing a replacement cloak does not stack warmth', ()=>{
  const m={pack:[{...cape,wearing:true},{id:'p2',name:'a wool cloak',wet:5}]};
  const x=clothing.wearing({try:req('wear the wool cloak','p2')},m,now).m;
  assert.equal(x.pack[0].wearing,false);
  assert.equal(x.pack[1].wearing,true);
  assert.equal(clothing.protection(x).body,clothing.protection({pack:[x.pack[1]]}).body);
});
function snowySpot(){
  for(let x=-15;x<15;x++)for(let z=-15;z<15;z++){
    const p={x:x+.5,z:z+.5}, s={snowGround:{deep:.22,fallen:1}};
    if(life.snowDepthAt(s,p)>.2 && clearWork({snow:s.snowGround},s,{intent:'clear snow around my feet'},[],p,now)?.got) return p;
  }
  throw Error('No outdoor snow patch in fixture');
}
test('tracked snow reduces walking cost and new snowfall fills a track', ()=>{
  const p=snowySpot(), s={t:now,snowGround:{deep:.22,fallen:1}}, k=`${Math.floor(p.x)},${Math.floor(p.z)}`;
  const before=life.snowWalkingFactor(s,p,p);
  assert.ok(before>1);
  for(let i=0;i<4;i++) life.treadSnow(s,new Set([k]));
  assert.ok(life.snowDepthAt(s,p)<.08);
  assert.ok(life.snowWalkingFactor(s,p,p)<before);
  s.snowGround.fallen+=.3;
  assert.equal(life.snowDepthAt(s,p),.22);
  s.snowGround.deep=0;
  life.treadSnow(s,new Set());
  assert.equal(s.snowTracks,undefined);
});
test('manual clearing is local, persistent, repeat-safe and fills again', ()=>{
  const p=snowySpot(), m={snow:{deep:.22,fallen:1}}, sim={snowGround:m.snow};
  const clear=clearWork(m,sim,{intent:'clear snow around my feet'},[],p,now);
  assert.ok(clear.got);
  const changed={snowGround:clear.snowClear};
  assert.equal(life.snowDepthAt(changed,p),0);
  assert.equal(Object.keys(clear.snowClear.cleared).length,1);
  assert.equal(clearWork({snow:clear.snowClear},changed,{intent:'clear snow around my feet'},[],p,now).got,false);
  changed.snowGround.fallen+=.08;
  assert.ok(life.snowDepthAt(changed,p)>.07);
  assert.equal(clearWork(m,sim,{intent:'clear snow in my burrow'},[],life.HOME,now).got,false);
});
test('dry liner must be physically installed in burrow and loses benefit when damp', ()=>{
  const mat={id:'p1',name:'a heap of soft wool',wet:10};
  const x=roof.lineWall({},req('line the inside wall with wool'),[mat],life.HOME,now);
  assert.ok(x.got);
  assert.deepEqual(x.used,['p1']);
  assert.ok(roof.liningWarmth({roof:x.roof})>0);
  assert.ok(roof.liningWarmth({roof:{...x.roof,damp:.8}})<roof.liningWarmth({roof:x.roof}));
  assert.equal(roof.lineWall({},req('line the inside wall with wool'),[{...mat,wet:80}],life.HOME,now).got,false);
  assert.equal(roof.lineWall({},req('line the inside wall with wool'),[mat],snowySpot(),now),null);
});
test('reserve counts only real owned supplies; hungry frog consumes actual food, not seeds or frozen food', ()=>{
  const sim=body(life.HOME); sim.needs.belly=15;
  const fish={name:'a cooked fish',cooked:true,wet:10}, seed={name:'a handful of seeds',wet:10}, frozen={...fish,cold:true};
  const pot={id:'p4',name:'a clay pot',place:'burrow',holds:[fish,seed,frozen]};
  const m={pack:[],out:[pot,{name:'a beetle',wild:true,place:'burrow'}]};
  const r=winter.reserves(m);
  assert.equal(r[1].food,1); assert.equal(r[1].frozen,1);
  const ate=winter.reserveStep(sim,m,now);
  assert.ok(ate.sim.needs.belly>sim.needs.belly);
  assert.deepEqual(ate.m.out[0].holds,[seed,frozen]);
  assert.equal(ate.m.events.at(-1).kind,'snack');
  const outside={...sim,pos:snowySpot()}; assert.equal(winter.reserveStep(outside,m,now).sim,outside);
});

test('winter idle choices avoid dry bedding without suppressing explicit bedding care', () => {
  const sim = {...body(life.HOME), indoors:{damp:false, bed:'oak leaves'}, chill:49, warmTo:52};
  assert.equal(life.stayPlan(sim,'bed',true).what,'sit');
  assert.equal(life.stayPlan(sim,'bed',false).what,'bed');
  for(let i=0;i<20;i++) assert.notEqual(life.quietChoice({...sim,seed:i}),'bed');
});
