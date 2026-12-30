import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as brain from './src/brain.js';
import * as trial from './src/trial.js';
import * as quiet from './src/quiet.js';
import * as guest from './src/guest.js';
import * as tidy from './src/tidy.js';
import * as scenes from './src/scenes.js';
import { emptyQuill } from './src/quill.js';
import { cleanModel } from '../docs/shapes.js';

const T=Date.UTC(2026,11,30,10,52), sim=()=>({...life.initialState(T),pos:life.HOME,act:null,queue:[],weather:{kind:'snow',tempC:-2}});
const items=[
  {id:'p2',name:'a small hand drum'},
  {id:'p110',name:'two short pieces of stick'},
  {id:'p104',name:'rough wooden pegs'},
  {id:'p112',name:'a small strung bow'},
  {id:'p120',name:'a piece of dried bracket fungus'},
];
test('the reported warm-up plan does not conjure a bow-and-drum experiment',()=>{
  const said='warming up by the back wall, then trying the bow and the fungus once my hands are steady';
  const m={...brain.emptyMind(T),pack:items};
  const intents=[{a:'stay',said}];
  assert.equal(trial.meantTry(m,intents,T),null);
  assert.equal(quiet.handwork({intents},m).try,undefined);
  assert.match(trial.canTry(m,{ids:['p2','p112','p120'],intent:said},T).error,/condition/);
  const ready=trial.meantTry(m,[{a:'stay',said:'trying the bow and fungus with the peg and short stick'}],T);
  assert.deepEqual(new Set(ready.ids),new Set(['p110','p104','p112','p120']));
  const implicit=trial.meantTry(m,[{a:'stay',said:'trying the bow and fungus with my hands'}],T,'The short stick and peg can be turned with the bow.');
  assert.deepEqual(new Set(implicit.ids),new Set(['p110','p104','p112','p120']));
});
test('deferred inferred handwork resumes only when a later actual decision asks for it',async()=>{
  const m={...brain.emptyMind(T),pack:items,thoughts:[{at:T-60000,text:'I am cold.',plan:['stay in: warming up, then trying the bow once my hands are steady']}]};
  const r=await brain.tryStep(sim(),m,T,{});
  assert.equal((r.m.tries||[]).length,0);
  assert.equal(r.m.pendingTry||null,null);
  assert.equal((r.m.tryNext||[]).length,0);
});
test('pending physical work does not run during sleep or reading',async()=>{
  const s=sim(), req={ids:['p112'],intent:'turn the bow over in my hands'};
  const m={...brain.emptyMind(T),pack:items,pendingTry:{req,at:T-60000,x:s.pos.x,z:s.pos.z,spot:'at home'}};
  for (const use of ['sleep','nap','readbook','say']){
    const act={kind:use,start:T-60000,end:T+60000,segs:[{k:'do',use,start:T-60000,end:T+60000,at:s.pos,planned:120000}]};
    let calls=0;
    const r=await brain.tryStep({...s,act},m,T,{},async()=>{calls++;throw Error('unexpected');});
    assert.equal(r.m.pendingTry,m.pendingTry);
    assert.equal((r.m.tries||[]).length,0);
    assert.equal(calls,0);
  }
});
test('levels are not earned from a single incidental shared word',()=>{
  const skills=[{key:'glowing',name:'green shining wood in the dark'},{key:'flint',name:'flint for sparks'},{key:'stone',name:'stone'}];
  assert.deepEqual(brain.makeLearners(skills,'own','strike the dark flint against the stone to see sparks'),['flint','stone']);
  assert.equal(brain.practiceMentions('Quill and I are warm in the burrow','what things are worth'),false);
  assert.equal(brain.practiceMentions('green glowing wood shines in the dark','green shining wood in the dark'),true);
});
test('intent to feed through sealed ice is refused, but inspecting and breaking ice stay available',()=>{
  const s={...sim(),ice:{pond:3}};
  for(const a of ['go','use']) assert.match(life.refusal(s,{a,place:'shallows',for:'find food'}),/frozen/);
  assert.equal(life.refusal(s,{a:'go',place:'shallows',for:'look at the ice'}),null);
  assert.equal(life.refusal(s,{a:'go',place:'shallows',for:'break a hole in the ice to catch fish'}),null);
  assert.equal(life.refusal({...s,ice:{},needs:{...s.needs,belly:55}},{a:'go',place:'shallows',for:'find food'}),null);
});
test('explicitly addressing absent Quill is distinct from speaking to oneself',()=>{
  const s=sim();
  assert.match(life.refusal(s,{a:'say',text:'Quill, have you seen the fungus?'}),/not close enough/);
  assert.equal(life.refusal(s,{a:'say',text:'I wonder whether Quill has seen the fungus.'}),null);
});
test('an accepted invitation cannot be overwritten by a second decision for that same visit',()=>{
  const m={...brain.emptyMind(T),quill:{...emptyQuill(T),bond:100,warm:40}};
  const talk={visit:'v1',start:T,lines:[{who:'frog',text:'Come inside.'},{who:'quill',text:'Fine. Coming.'}]};
  const a=guest.settleTalk(m,talk,'came',T);
  assert.equal(a.quill.doing.kind,'guest');
  assert.equal(guest.settleTalk(a,talk,'no',T+60000),a);
  assert.equal(a.quill.askedIn.said,'yes');
});
test('automatic workshop tidying waits while he is doing another task',()=>{
  const s={...sim(),pos:life.PLACES.workshop};
  const pack=[{id:'p1',name:'a sharp flint blade',at:T-10*3600000,weighed:true}];
  const m={...brain.emptyMind(T),pack};
  const future={...s,queue:[{a:'go',place:'burrow'}]};
  assert.equal(tidy.tidyStep(future,m,T,brain.freeHomeSpot),m);
  const idle=tidy.tidyStep(s,m,T,brain.freeHomeSpot);
  assert.equal(idle.m.pack.length,0);
});
test('detailed replay props retain actual geometry instead of two generic bags',()=>{
  const parts=Array.from({length:20},(_,k)=>({shape:'cylinder',size:[.08,.4,.08],pos:[k/50,.05,0],rot:[0,0,1.5708],color:'#987654',metal:0,glow:false,is:'part '+k}));
  const item={id:'p41',name:'a hand drum',model:{v:3,parts}};
  const sc=scenes.asWas(item);
  assert.ok(sc.model && cleanModel(sc.model)?.parts.length>1);
  assert.ok(JSON.stringify(sc).length<=3600);
  assert.equal(item.model.parts.length,20,'original asset unchanged');
  assert.equal(sc.model.parts[0].shape,'cylinder');
});
test('a completed experiment that uses a nearby workshop floor item does not resurrect that item when thought state is saved',async()=>{
  const s={...sim(),pos:life.PLACES.workshop}, at=s.pos;
  const item={id:'p9',name:'a small dry scrap of paper',place:'workshop',x:at.x,z:at.z,y:at.y,leftAt:T-60000};
  const m={...brain.emptyMind(T),started:T-86400000,pack:[],out:[item],packNext:10};
  const thought='=== THOUGHT ===\nI will tear the paper.\n=== PLAN ===\nwait 1\n=== TRY ===\np9 | tear the paper into smaller pieces\n=== END ===';
  const judge=JSON.stringify({what_happens:'The paper tore into tiny fragments.',used_up:['p9'],worn:[],new_items:[],got:true});
  let n=0; const fetchFn=async()=>new Response(JSON.stringify({candidates:[{content:{parts:[{text:++n===1?thought:judge}]}}]}),{status:200});
  const r=await brain.think(s,m,T,0,{}, {GEMINI_API_KEY:'test',GEMINI_BASE_URL:'http://gemini.test',FAST_MODELS:'test',THINK_EVERY_MIN:'12'},fetchFn);
  assert.equal(r.m.tries.length,1,JSON.stringify(r.problems));
  assert.ok(!r.m.out.some(i=>i.id===item.id),'consumed floor item must not reappear');
  assert.ok(!r.m.pack.some(i=>i.id===item.id));
});

test('a rejected inferred experiment is not restarted behind his back by the old thought',async()=>{
  const at=T-60000, m={...brain.emptyMind(T),pack:items,lastProblemsAt:at,lastProblems:['TRY: the peg is not here with you'],thoughts:[{at,text:'I will try it.',plan:['stay in: trying the bow and fungus']}]};
  const r=await brain.tryStep(sim(),m,T,{});
  assert.equal(r.m.pendingTry||null,null);
  assert.equal((r.m.tryNext||[]).length,0);
  assert.equal((r.m.tries||[]).length,0);
});
test('an explicit food errand uses a reachable food source rather than just looking around',()=>{
  const p=life.PLACES.shallows, s={...sim(),pos:{x:p.x,z:p.z},weather:{kind:'clear',tempC:12},ice:{},needs:{belly:54,rest:90,social:90,curiosity:90,comfort:90},queue:[{a:'go',place:'shallows',for:'find food'}]};
  const r=life.advance(s,T+1000).state;
  assert.equal(r.act.kind,'use');
  assert.ok(r.act.segs.some(x=>x.use==='forage'&&x.restores.belly>0));
  const inspect=life.advance({...s,queue:[{a:'go',place:'shallows',for:'look at the reeds and find food'}]},T+1000).state;
  assert.equal(inspect.act.kind,'go','mixed reasons are not replaced by automatic feeding');
  assert.match(life.refusal({...s,ice:{pond:3}},s.queue[0]),/frozen/);
});
test('the burrow does not automatically store a treasured item while he reads',()=>{
  const s=sim(), m={...brain.emptyMind(T),pack:[{id:'p1',name:'a small mirror',at:T-10*3600000,weighed:true,dear:{why:'my friend'}}]};
  const act={kind:'stay',start:T-60000,end:T+60000,segs:[{k:'do',use:'readbook',start:T-60000,end:T+60000,at:s.pos,planned:120000}]};
  assert.equal(tidy.tidyStep({...s,act},m,T,brain.freeHomeSpot),m);
});
test('a recorded waiting outcome is not presented as failure on the journey',async()=>{
  const journey=await import('./src/journey.js');
  assert.equal(journey.failed({got:false,outcome:'waiting',what:'The seeds are still in the ground.',made:[]}),false);
  assert.equal(journey.failed({got:false,outcome:'not',what:'It did not catch.',made:[]}),true);
});

test('looking at a food spot or its ice does not create imaginary meals',()=>{
  const p=life.PLACES.shallows,s={...sim(),pos:{x:p.x,z:p.z},needs:{belly:54,rest:90,social:90,curiosity:90,comfort:90},ate:[]};
  for(const [ice,queue] of [[{},[{a:'go',place:'shallows',for:'look at the reeds'}]],[{pond:3},[{a:'use',place:'shallows'}]]]){
    const r=life.advance({...s,ice,queue},T+1000);
    assert.deepEqual(brain.noteMeals({},r.events),[]);
    assert.deepEqual(r.state.ate,[]);
  }
});

test('an unambiguous spoken response takes priority over a contradictory outcome tag',()=>{
  const invitation={who:'frog',text:'Come inside out of the wind.'};
  assert.equal(guest.insideOf('INSIDE: no',[invitation,{who:'quill',text:'Hm. Move over, then.'}]),'came');
  assert.equal(guest.insideOf('INSIDE: came',[invitation,{who:'quill',text:'No. I have my own hole.'}]),'no');
});
