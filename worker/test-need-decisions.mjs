import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as P from './src/projects.js';
import * as K from './src/knowhow.js';
import * as I from './src/injuries.js';

const T = Date.UTC(2026,11,30,12), MIN = 60_000, H = 60*MIN;
const sim = (belly=32, rest=96) => { const s=life.initialState(T,1337); return {...s, act:null, queue:[], needs:{...s.needs,belly,rest}}; };
const project = (name, is='open') => ({id:'k1',name,why:'to keep warm',is,at:T-3*H,steps:[],lacks:[],count:0, ...(is==='aside'?{over:T-H}: {})});
const mind = (p,warm=48) => ({warm,water:60,projects:{n:1,list:[p]},events:[],tries:[],pack:[],workshop:{items:[]},out:[]});

test('ordinary hunger does not remove self-authored warmth projects, but acute incapacity still does',()=>{
  const m=mind(project('get a flame from the hoof and keep a fire'));
  assert.equal(P.coming(sim(),m,T).length,1);
  assert.equal(P.coming(sim(19),m,T).length,0);
  assert.equal(P.coming(sim(),{...m,warm:30},T).length,0);
  assert.equal(P.coming(sim(),{...m,warm:42},T).length,1);
  assert.equal(P.coming(sim(),{...m,water:10},T).length,0);
  const roof=mind(project('stop water getting through the roof'),42);
  assert.equal(P.coming(sim(),roof,T).length,1);
  const bowl=mind({...project('make a clay bowl'),why:'for berries'},42);
  assert.equal(P.coming(sim(),bowl,T).length,0);
});
test('changed firsthand conditions remind him of a set-aside experiment once, without restarting it',()=>{
  const wet={id:'p1',name:'a hard grey hoof off a dead tree',wet:85,peak:85};
  const dry={...wet,wet:5,where:'shelf'};
  const trial={t:T-H,intent:'get a flame from the hoof',names:[wet.name],what:'There was no glow.',got:false,conditions:K.trialConditions([wet])};
  const m={...mind(project('get a flame from the hoof and keep a fire','aside'),42),tries:[trial],workshop:{items:[dry]}};
  assert.equal(K.observedTrialChange(m,T),null,'unobserved drying cannot be known');
  const seen={...dry,seen:{at:T,key:K.trialConditions([dry])[0].key,text:'dry and light'}};
  const observed={...m,workshop:{items:[seen]}};
  const next=P.projectStep(sim(),observed,T);
  assert.equal(next.projects.list[0].is,'aside');
  assert.match(P.projectLines(sim(),next,T).join(' '),/dry and light/);
  assert.match(P.projectLines(sim(),next,T).join(' '),/not proof/);
  const shown=P.shown(sim(),next,T);
  const again=P.projectStep(sim(),shown,T+MIN);
  assert.equal(P.projectLines(sim(),again,T+MIN).length,0);
  const re={...observed,tries:[trial,{...trial,t:T,conditions:K.trialConditions([dry])}]};
  assert.equal(K.observedTrialChange(re,T+MIN),null,'new attempt supersedes old condition');
  assert.equal(K.observedTrialChange({...observed,tries:[{...trial,conditions:undefined}]},T),null,'old records without observations do not invent them');
});
test('healing and dirt accumulation retain fractional progress at 12-second, minute and ten-minute cadence',()=>{
  const s=sim(80);
  const run=(step)=>{
    let m=I.hurt({warm:70,body:{tough:0},hurtStepAt:T},{part:'hand',kind:'cut',deep:0.25,by:'test'},T);
    m.hurts[0].dirt=70;
    for(let t=T+step;t<=T+2*H;t+=step)m=I.hurtStep(s,m,t,()=>0.99).m;
    return m.hurts[0];
  };
  const fast=run(12_000),minute=run(MIN),slow=run(10*MIN);
  assert.ok(minute.deep<0.25);
  assert.ok(Math.abs(fast.deep-slow.deep)<1e-8);
  assert.ok(Math.abs(minute.deep-slow.deep)<1e-8);
  assert.ok(Math.abs(fast.dirt-slow.dirt)<1e-8);
});
