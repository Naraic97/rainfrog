import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import {guestStep,doorSpeech,doorTalk,guestLines} from './src/guest.js';
import {emptyMind,shouldThink} from './src/brain.js';
import {emptyQuill,quillVisitStep,quillPublic} from './src/quill.js';
import {follow} from './src/following.js';
const M=60000;
let T=Date.UTC(2026,11,29,17);
while(!life.visitorAt(T,1337)||life.visitorAt(T,1337).kind!=='hedgehog') T+=M;
const V=life.visitorAt(T,1337);
const state=(cold=true)=>{
 const b={...life.initialState(T,1337),pos:life.homeSpot('bed'),weather:{kind:cold?'snow':'clear',tempC:cold?-3:12},indoors:{book:'Wind in the Willows'},queue:[{a:'stay',what:'book',minutes:20}]};
 return life.advance(b,T+1000).state;
};
const mind=(cold=true)=>({...emptyMind(T),quill:{...emptyQuill(T),bond:100,warm:cold?35:65,shivers:cold,warmAt:T},thoughts:[{text:'Reading my book.',at:T-M}],nextThinkAt:T+30*M});
test('Quill calls once from the snowy door, no fake reply, and Mizzle can consider it while reading',()=>{
 const now=T+1000, sim=state(), m=mind();
 assert.equal(life.pose(sim,now).mode,'readbook');
 const r=guestStep(sim,m,now,()=>0.1);
 assert.equal(r.sim.act,sim.act);
 assert.match(doorSpeech(r.sim,r.m,now).text,/Room for me/);
 assert.equal(doorTalk(r.m.quill,now).lines.length,1);
 assert.equal(quillPublic(r.m,now).quill.talk.lines[0].who,'quill');
 assert.equal(r.m.quill.talks.length,0);
 const s={...r.sim,qctx:{doing:r.m.quill.doing}};
 assert.ok(guestLines(s,r.m,now).some(x=>x.includes('heard Quill call')));
 assert.ok(shouldThink(s,r.m,now,{maxPerDay:120}));
 assert.equal(quillVisitStep(s,r.m,now).sim,s);
 const next=guestStep(s,r.m,now+M,()=>0.1);
 assert.equal(next.m.events.filter(e=>e.label==='Quill called from the burrow door').length,1);
 assert.equal(shouldThink(s,{...r.m,thoughts:[{at:now,text:'I heard him.'}]},now+1000,{maxPerDay:120}),false);
});
test('a chosen greeting or answer interrupts a book and preserves the unfinished reading and previous queue',()=>{
 const now=T+1000, r=guestStep(state(),mind(),now,()=>0.1);
 const before={...r.sim,qctx:{doing:r.m.quill.doing},queue:[{a:'go',place:'workshop'}]};
 for(const step of [{a:'greet'},{a:'say',text:'Come inside, Quill.'}]){
  const next=follow(before,{...before,queue:[step]},now);
  assert.equal(next.act,null);
  assert.deepEqual(next.queue.map(x=>x.a),[step.a,'stay','go']);
  assert.equal(next.queue[1].what,'book');
 }
 assert.equal(follow(before,{...before,queue:[]},now).act,before.act);
 const explicit=follow(before,{...before,queue:[{a:'greet'},{a:'go',place:'workshop'}]},now);
 assert.equal(explicit.queue.length,2);
});
test('Quill asks about visible reading when comfortable; cold callers leave instead of waiting forever',()=>{
 const now=T+1000,r=guestStep(state(false),mind(false),now,()=>0.1);
 assert.match(doorSpeech(r.sim,r.m,now).text,/reading/);
 const c=guestStep(state(),mind(),now,()=>0.1);
 const end=Math.min(now+7*M,V.end-1);
 if(end-now>6*M){
  const gone=guestStep(c.sim,c.m,end,()=>0.1);
  assert.equal(gone.m.quill.doing.left,true);
  assert.equal(doorSpeech(gone.sim,gone.m,end),null);
 }
});

test('the actual words of a short invitation survive a minute-long Worker tick and the book remains queued',()=>{
 const now=T+1000,r=guestStep(state(),mind(),now,()=>0.1);
 const before={...r.sim,qctx:{doing:r.m.quill.doing}};
 const next=follow(before,{...before,queue:[{a:'say',text:'Come inside, Quill.'}]},now);
 const advanced=life.advance(next,now+M);
 assert.ok(advanced.events.some(e=>e.kind==='say'&&e.toQuill===r.m.quill.doing.visit));
 const m={...r.m,events:[...r.m.events,...advanced.events]};
 const guest=guestStep(advanced.state,m,now+M,()=>0.01);
 assert.equal(guest.m.quill.doing.kind,'guest');
 assert.equal(guest.m.quill.talks.at(-1).lines[0].who,'quill');
 assert.equal(life.pose(advanced.state,now+M).mode,'readbook');
});
