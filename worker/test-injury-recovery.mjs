import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as I from './src/injuries.js';

const H = 3600_000, T = Date.UTC(2026, 11, 30, 12);
const at = (use = 'stay', what = 'lie', pos = life.HOME) => ({...life.initialState(T), pos, needs: {belly:70,rest:95,comfort:90}, act: {kind: 'stay', start:T,end:T+60*H,segs:[{k:'do',use,what,start:T,end:T+60*H,at:pos,doing:'resting',planned:60*H}]}});
const cut = (deep=0.25, dirt=65, warm=70) => ({warm, hurtStepAt:T, hurts:[{id:'i1',part:'hand',side:'left',kind:'cut',deep,worst:deep,dirt,at:T-5*H,by:'a slipped edge'}]});
const step = (s,m,t) => I.hurtStep(s,m,t,()=>0.99);
const run = (s,m,hours,interval=60_000) => {let t=T;while(t<T+hours*H && m.hurts.length){t=Math.min(T+hours*H,t+interval);({sim:s,m}=step(s,m,t));}return {sim:s,m,t};};

test('awake lying is a real sheltered rest even though the pose uses sit',()=>{
  const s=at(), p=life.pose(s,T+60_000);assert.equal(p.mode,'sit');assert.equal(p.stay,'lie');
  const a=step(s,cut(),T+H), b=step(at('stay','sit'),cut(),T+H);
  assert.ok(a.m.hurts[0].deep<b.m.hurts[0].deep);
  assert.ok(a.m.hurts[0].dirt<65);assert.ok(b.m.hurts[0].dirt>65);
  assert.equal(a.sim.needs.rest,s.needs.rest);assert.ok(b.sim.needs.rest<s.needs.rest);
});
test('an inflamed minor hand cut cools and gives useful feedback during normal recovery',()=>{
  const a=run(at(),cut(0.25,65),3).m;
  assert.ok(a.hurts.length);assert.equal(I.isHot(a.hurts[0]),false);assert.ok(a.events.some(e=>/has cooled/.test(e.label)));
  const b=run(at(),cut(0.2,75),3).m;
  assert.ok(b.hurts[0]);assert.equal(I.isHot(b.hurts[0]),true);assert.ok(b.hurts[0].deep<0.18);
  assert.match(I.hurtLines(b)[0],/gentle gripping/);assert.doesNotMatch(I.hurtLines(b)[0],/not getting better/);
  assert.equal(I.gripOf(b),null);assert.ok(b.events.some(e=>/less stiff/.test(e.label)));
});
test('a cut can recover while cold and hungry; both still slow it',()=>{
  const good=run(at(),cut(0.24,75,70),4).m;
  const s=at();s.needs.belly=15;const bad=run(s,cut(0.24,75,20),4).m;
  assert.ok(bad.hurts[0].deep>good.hurts[0].deep);assert.ok(bad.hurts[0].deep<0.24);
  assert.ok(bad.hurts[0].dirt<75);
});
test('digging still gets dirt into the wound and washing is much faster than resting',()=>{
  const digging=step(at('dig',null,life.PLACES.bugpatch),cut(0.25,50),T+H).m;
  assert.ok(digging.hurts[0].dirt>60);assert.ok(I.isHot(digging.hurts[0]));
  const wash=I.tend(cut(0.25,75),{intent:'wash the cut on my hand',on:[]},[],life.PLACES.stream);
  assert.ok(wash);assert.equal(I.isHot(wash.hurts[0]),false);assert.equal(wash.hurts[0].dirt,6);
});
test('fractional healing persists across short alarms and major injuries still matter',()=>{
  for(const ms of [12_000,60_000,600_000]){
    const m=run(at(),cut(0.7,95),1,ms).m;
    assert.ok(m.hurts[0].deep<0.7);assert.ok(m.hurts[0].deep>0.6);assert.ok(I.badly(m));assert.ok(I.isHot(m.hurts[0]));
    assert.match(I.gripOf(m),/hardly close/);
    assert.ok(Math.abs(m.hurts[0].dirt-92.6)<1e-8);
  }
});

test('a typical flint cut no longer costs most of a day, while a severe wound still does',()=>{
  const minor=run(at(),cut(0.25,65),8);
  assert.equal(minor.m.hurts.length,0);
  assert.ok(minor.t-T<8*H);
  const serious=run(at(),cut(0.75,65),8);
  assert.ok(serious.m.hurts.length);
  assert.ok(serious.m.hurts[0].deep>0.45);
  assert.ok(I.gripOf(serious.m));
});

test('the existing inflamed left hand receives one modest, non-repeating recovery credit',()=>{
  const m=cut(0.24,85);m.hurts[0].by='a sharp edge that slipped';
  const a=step(at(),m,T).m;
  assert.ok(a.hurts[0].restCredit);assert.ok(Math.abs(a.hurts[0].deep-0.205)<1e-10);assert.equal(a.hurts[0].dirt,55);
  assert.ok(a.events.some(e=>/has cooled/.test(e.label)));
  const again={...a,hurts:[{...a.hurts[0],dirt:85}]};const b=step(at(),again,T).m;
  assert.equal(b.hurts[0].deep,a.hurts[0].deep);assert.equal(b.hurts[0].dirt,85);
});
test('no recovery credit for new cuts, other injuries, severe cuts or a cut that is already cooling',()=>{
  const m=cut(0.24,85);m.hurts[0].by='a sharp edge that slipped';
  for(const patch of [{at:T},{side:'right'},{part:'leg'},{worst:0.6},{dirt:40}]){
    const h={...m.hurts[0],...patch};const a=step(at(),{...m,hurts:[h]},T).m;
    assert.deepEqual(a.hurts[0],h);
  }
});
