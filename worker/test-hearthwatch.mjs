import test from 'node:test';
import assert from 'node:assert/strict';
import * as life from '../docs/life.js';
import * as B from './src/brain.js';
import * as H from './src/hearthwatch.js';
import * as F from './src/fire.js';
import { fireApproaches, fireDistance } from './src/fireapproach.js';
import { profileOf } from './src/combustion.js';
import { withReasons } from './src/errand.js';

const T=1798653000000, MIN=60_000, spot=life.clearSpot({x:4,z:9}), p=life.clearSpot({x:spot.x+2.5,z:spot.z});
const sim=(o={})=>({...life.initialState(T,1337),t:T,pos:p,act:null,queue:[],weather:{kind:'overcast',tempC:0},...o});
const fire=(o={})=>({id:'f1',...spot,state:'flames',fuel:.3,hot:370,at:T-30*MIN,litAt:T-30*MIN,last:T,...o});
const mind=(o={})=>({...B.emptyMind(T),started:1,warm:60,water:65,fires:[fire()],thoughts:[{at:T-10*MIN,text:'It is quiet.'}],...o});
const cfg={maxPerDay:200,idleEvery:20,quietMax:45};

test('a low live fire can invite one thought even before the ordinary timer, not repeated every tick',()=>{
 const s=sim(), m=mind({nextThinkAt:T+20*MIN});
 assert.equal(H.fireAlert(s,m,T),true);
 assert.equal(B.shouldThink(s,m,T,cfg),true);
 const shown=H.alertShown(s,m,T);
 assert.equal(H.fireAlert(s,shown,T+5*MIN),false);
 assert.equal(H.fireAlert(s,shown,T+30*MIN),false);
 const fed={...shown,fires:[fire({fuel:.3,laid:[{t:T+20*MIN,names:['a stick'],h:.5}]})]};
 assert.equal(H.fireAlert(s,fed,T+30*MIN),true);
 assert.equal(H.fireAlert(s,mind({fires:[fire({fuel:2})]}),T),false);
 assert.equal(H.fireAlert(s,mind({fires:[fire({state:'embers',fuel:0})]}),T),false);
 assert.equal(H.fireAlert(s,mind({fires:[fire({tree:'t1'})]}),T),false);
 assert.equal(H.fireAlert(s,mind({pendingTry:{req:{}}}),T),false);
 assert.equal(H.fireAlert(sim({queue:[{a:'go',place:'workshop',for:'make a pot'}]}),m,T),false);
 assert.equal(H.fireAlert(sim({needs:{...s.needs,belly:10}}),m,T),false);
 assert.equal(H.fireAlert(sim({pos:{x:spot.x+12,z:spot.z}}),m,T),false);
 assert.equal(H.fireAlert(s,mind({lastError:{at:T-MIN},nextThinkAt:T+MIN}),T),false);
});

test('memory records the actual transition and actual feeding, not a guessed lesson',()=>{
 const s=sim(), a=H.hearthStep(s,mind({fires:[fire({fuel:1.2})]}),T);
 const b=H.hearthStep(s,{...a,fires:[fire({fuel:.7})]},T+MIN);
 assert.equal(b.hearthWatch.notes[0].key,'waning');
 const c=H.hearthStep(s,{...b,fires:[fire({fuel:1.5,laid:[{t:T+2*MIN,names:['a stick']}]})]},T+2*MIN);
 assert.match(c.hearthWatch.notes.at(-1).text,/without going out first/);
 const d=H.hearthStep(s,{...c,fires:[fire({fuel:0,state:'embers',laid:[{t:T+2*MIN,names:['a stick']}]})]},T+3*MIN);
 assert.equal(d.hearthWatch.notes.at(-1).key,'glow');
 const e=H.hearthStep(s,{...d,fires:[fire({fuel:0,state:'out',laid:[{t:T+2*MIN,names:['a stick']}]})]},T+4*MIN);
 assert.equal(e.hearthWatch.notes.at(-1).key,'cold');
 assert.match(H.hearthLines(s,c,T+2*MIN).join(' '),/without going out first/);
 const away=H.hearthStep(sim({pos:{x:spot.x+12,z:spot.z}}),b,T+2*MIN);
 const returned=H.hearthStep(s,{...away,fires:[fire({state:'embers',fuel:0})]},T+3*MIN);
 assert.equal(returned.hearthWatch.notes.some(n=>n.key==='glow'),false);
 const stale=H.hearthStep(s,{...b,fires:[fire({state:'embers',fuel:0})]},T+60*MIN);
 assert.equal(stale.hearthWatch.notes.some(n=>n.key==='glow'),false);
});

test('a deliberate study is safe, visibly sitting, and material-sensitive; it does not consume fuel itself',()=>{
 const s=sim(), f=fire({fuel:1.5,combustion:profileOf({wood:'pine'},10)});
 const o=fireApproaches(s,mind({fires:[f]}),T).find(x=>x.fire.id===f.id);
 assert.ok(o,'there is a reachable approach to the test fire');
 const place=F.placeOf(f), plan=[{a:'go',place,for:'watch the fire'}], r=H.asWatch(s,mind({fires:[f]}),plan,T)[0];
 assert.equal(r.hold,'watchfire:f1');
 assert.equal(withReasons(s,[r],'I will watch the fire',T)[0].hold,'watchfire:f1');
 assert.ok(Math.hypot(r.x-f.x,r.z-f.z)>=fireDistance(f,T)-.02);
 assert.deepEqual(H.asWatch(s,mind({fires:[f]}),[{a:'go',place,for:'watch the fire and add wood'}],T),[{a:'go',place,for:'watch the fire and add wood'}]);
 const seg={k:'do',use:'work',hold:r.hold,at:{x:r.x,z:r.z},face:r.face,start:T,end:T+3*MIN,doing:r.doing};
 const seated=sim({act:{kind:'work',start:T,end:seg.end,segs:[seg]}});
 assert.equal(life.pose(seated,T+MIN).mode,'sit');
 const before=H.hearthStep(seated,mind({fires:[f]}),T+20_000);
 assert.ok(!(before.hearthWatch.notes || []).length);
 const after=H.hearthStep(seated,before,T+MIN);
 assert.match(after.hearthWatch.notes.at(-1).text,/sticky and black/);
 assert.equal(after.fires[0].fuel,f.fuel);
 assert.equal(after.events.filter(e=>e.label==='sat watching the fire').length,1);
 const later=H.hearthStep(seated,after,T+2*MIN);
 assert.equal(later.events.filter(e=>e.label==='sat watching the fire').length,1);
});

test('sleeping is not observing',()=>{
 const s=sim({act:{kind:'sleep',start:T-5*MIN,end:T+5*MIN,segs:[{k:'do',use:'sleep',at:p,start:T-5*MIN,end:T+5*MIN}]}});
 const a=H.hearthStep(sim(),mind(),T);
 const b=H.hearthStep(s,{...a,fires:[fire({state:'embers',fuel:0})]},T+MIN);
 assert.equal(H.fireAlert(s,a,T),false);
 assert.ok(!b.hearthWatch.notes.some(n=>n.key==='glow'));
 assert.equal(H.hearthLines(s,b,T+MIN).length,0);
});
