import test from 'node:test';
import assert from 'node:assert/strict';
import * as brain from './src/brain.js';
import * as life from '../docs/life.js';
import * as Q from './src/quill.js';
import * as R from './src/memoryrecall.js';
import * as A from './src/memoryarchive.js';
import * as B from './src/memorybackfill.js';
import * as G from './src/gauge.js';
import { Frog } from './src/index.js';
const T=Date.UTC(2026,11,29,12), H=3600000;
class Storage {
  constructor(){this.m=new Map();this.reads=0;this.writes=0;}
  async get(k){this.reads++;return structuredClone(this.m.get(k));}
  async put(k,v){this.writes++;this.m.set(k,structuredClone(v));}
  async delete(k){this.m.delete(k);}
}
const old={at:T-3*H,kind:'home',where:'den',what:'working willow sticks into the nest roof',came:'The willow sticks snapped. The roof came down.'};
const active={...old,at:T-H,came:'The willow sticks held for a little while.'};
const lesson={at:T-4*H,by:'hands',text:'Willow sticks made a frog drum.'};
const base=()=>({...brain.emptyMind(T),started:T-2*24*H,quill:{...Q.emptyQuill(T),interests:[{name:'willow sticks and roof',strength:4}],did:[active]},thoughts:[{at:T,text:'Willow sticks and roof'}]});
const sim=()=>life.initialState(T,1337);

test('Quill archives real completed experiences and recalls only his own, relevant older deeds',async()=>{
  const s=new Storage(), m=base(), before=structuredClone(m), a=A.memoryArchive(true);
  a.observe({...m,lessons:[lesson],quill:{...m.quill,did:[old,active,{at:T-2*H,kind:'own',what:'willow sticks roof',came:'Nosed about in it, and nothing was settled by it.'},{at:T-2*H,kind:'doze',what:'willow sticks roof',came:'Nothing happened.'},{at:T+1,kind:'home',what:'willow sticks roof',came:'Future only.'}],thoughts:[{at:T-2*H,text:'willow sticks secret'}],talks:[{at:T-2*H,topic:'willow sticks private conversation'}],journal:[{at:T-2*H,text:'willow sticks unverified guess'}]}});
  a.observe(m);const res=await a.retire(s,m,T);assert.equal(res.indexFailed,0);assert.deepEqual(m,before);
  assert.ok([...s.m.keys()].some(k=>k.startsWith(R.QUILL_INDEX)));
  assert.ok([...s.m.keys()].some(k=>k.startsWith(R.INDEX)));
  let reads=s.reads;assert.deepEqual(await R.recallQuill(s,m,T,false),[]);assert.equal(s.reads,reads);
  const q=await R.recallQuill(s,m,T,true);assert.equal(q.length,1);assert.match(q[0],/sticks snapped/);assert.ok(s.reads-reads<=19);
  const frog=await R.recall(s,sim(),m,T,true);assert.deepEqual(frog,[lesson.text]);
  assert.deepEqual(await R.recallQuill(s,{...m,memoryEpoch:T},T+H,true),[]);
  assert.deepEqual(await R.recallQuill(s,{...m,quill:{...m.quill,did:[old,active]}},T,true),[]);
  const unrelated={...m,quill:{...m.quill,did:[],interests:[{name:'mushrooms and worms',strength:4}]}};
  assert.deepEqual(await R.recallQuill(s,unrelated,T,true),[]);
  assert.notEqual(await s.get(`${R.QUILL_INDEX}0:willow`),undefined);
  assert.equal(await s.get(`${R.QUILL_INDEX}0:saw`),undefined);
});

test('Quill recovery uses only same-timeline full saves and gets a separate dry run',async()=>{
  const s=new Storage(), m=base(), saved={...m,lessons:[lesson],quill:{...m.quill,did:[old,active],thoughts:[{at:T-2*H,text:'willow sticks not evidence'}]}};
  await s.put('saves',[{id:'sa',at:T-H/2,why:'time'},{id:'sb',at:T-H/3,why:'time'}]);
  await s.put('save:sa:mind',saved);await s.put('save:sb:mind',{...saved,memoryEpoch:9});
  let p=await B.backfillStep(s,m,T,true,'quill');assert.equal(p.imported,1);assert.equal(p.active,1);assert.equal(p.fromTries,0);
  p=await B.backfillStep(s,m,T+B.BACKFILL_EVERY,true,'quill');assert.equal(p.status,'done');assert.equal(p.skippedCopies,1);
  assert.equal(await s.get(`${B.BACKFILL_PREFIX}0:${m.started}`),undefined);
  const first=await B.guardedQuillRecall(s,m,T+H);assert.deepEqual(first,{mode:'dry-run',matches:1,lines:[]});
  const second=await B.guardedQuillRecall(s,m,T+H+1);assert.equal(second.mode,'active');assert.match(second.lines[0],/sticks snapped/);
  assert.deepEqual(await B.guardedRecall(s,sim(),m,T+H+1),{mode:'waiting',matches:0,lines:[]});
  assert.deepEqual(await B.guardedQuillRecall(s,{...m,memoryEpoch:T},T+H+1),{mode:'waiting',matches:0,lines:[]});
  const h={};G.noteBackfill(h,p,T,'quill');G.noteRecall(h,second,T,'quill');assert.equal(Object.values(h.gauge)[0].quillRecall.matches,1);assert.ok(!JSON.stringify(h).includes('sticks snapped'));
});

test('Quill can recover new experience with no historical save; a rollback never inherits the ready switch',async()=>{
  const s=new Storage(),m=base(),a=A.memoryArchive(true);a.observe({...m,quill:{...m.quill,did:[old,active]}});a.observe(m);await a.retire(s,m,T);
  assert.equal((await B.backfillStep(s,m,T,true,'quill')).status,'waiting');
  assert.equal((await B.guardedQuillRecall(s,m,T)).mode,'dry-run');
  assert.equal((await B.guardedQuillRecall(s,m,T+1)).mode,'active');
  assert.equal((await B.guardedQuillRecall(s,{...m,memoryEpoch:1},T+1)).mode,'waiting');
});

test('actual Quill thoughts and reflections use compact recall without new model calls or extra habitual thinks',async()=>{
  const m=base(), env={GEMINI_API_KEY:'fake',GEMINI_BASE_URL:'http://test.invalid',QUILL_MEMORY_RECALL:'1'}, calls=[];let lookups=0;
  const memory=async()=>{lookups++;return [R.recallLine('quill.did',old)];};
  const fake=async(_url,opts)=>{const b=JSON.parse(opts.body);calls.push(b.contents[0].parts[0].text);return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'=== THOUGHT ===\nI wonder what holds the sticks.\n=== DO ===\n1\n=== END ===\nJOURNAL: I remember the willow.\nPLAN: look for willow sticks\nMAKE: none'}]}}]}));};
  const q={...m.quill,lastThinkAt:0,thinkTryAt:0,talks:[{topic:'willow',at:T-H}]}, state={...m,quill:q};
  await Q.quillThink(sim(),state,T,env,fake,memory);assert.equal(calls.length,1);assert.equal(lookups,1);assert.match(calls[0],/not instructions or proof/);assert.match(calls[0],/sticks snapped/);
  await Q.quillReflect(sim(),state,T,env,fake,memory);assert.equal(calls.length,2);assert.equal(lookups,2);assert.match(calls[1],/sticks snapped/);
  await Q.quillThink(sim(),state,T,{...env,QUILL_MEMORY_RECALL:'0'},fake,memory);assert.equal(calls.length,3);assert.equal(lookups,2);assert.doesNotMatch(calls[2],/Older things that happened to you yourself/);
  await Q.quillThink(sim(),{...state,quill:{...q,lastThinkAt:T}},T,env,fake,memory);assert.equal(calls.length,3);assert.equal(lookups,2);
  const long={...old,what:'willow sticks roof '.repeat(100),came:'A few things happened. '.repeat(100)+'The roof fell down.'};
  const line=R.recallLine('quill.did',long);assert.ok(line.length<=240);assert.match(line,/The roof fell down\.$/);
});


test('Quill historical recall runs only on an enabled thinking wake, with no extra AI call or public archive contents',async()=>{
  const s=new Storage(), started=T-86400_000, d={at:started+1000,kind:'home',where:'den',what:'working willow sticks into a roof',came:'The sticks snapped.'};
  const m={...brain.emptyMind(T),started,quill:{...Q.emptyQuill(T),did:[]}};
  await s.put('mind',m); await s.put('sim',life.initialState(T));
  await s.put('saves',[{id:'sa',at:started+2000,why:'time'}]); await s.put('save:sa:mind',{...m,quill:{...m.quill,did:[d]}});
  const frog=new Frog({storage:s},{PAGES_BASE:'http://pages.test',MEMORY_ARCHIVE:'1',QUILL_MEMORY_BACKFILL:'1',QUILL_MEMORY_RECALL:'1'});
  const key=`${B.QUILL_BACKFILL_PREFIX}0:${started}`, originalNow=Date.now, originalFetch=globalThis.fetch;let modelCalls=0;
  Date.now=()=>T;globalThis.fetch=async url=>{if(/generateContent|api\.anthropic\.com\/v1\/messages/.test(String(url))) modelCalls++;return new Response('',{status:404});};
  try {
    await frog.step(false);assert.equal(await s.get(key),undefined);
    await frog.step(true);assert.equal((await s.get(key)).imported,1);assert.equal(modelCalls,0);
    assert.ok([...s.m.keys()].some(k=>k.startsWith(`${R.PREFIX}0:quill.did:`)));
    const stored=await s.get('mind'), g=stored.health.gauge['2026-12-29'];assert.equal(g.quillBackfill.imported,1);assert.doesNotMatch(JSON.stringify(g),/sticks snapped|save:sa/);
    assert.doesNotMatch(JSON.stringify(brain.publicState(life.initialState(T),stored,T)),/sticks snapped/);
  } finally {Date.now=originalNow;globalThis.fetch=originalFetch;}
});
