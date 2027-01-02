import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from './src/quillmake.js';
import * as stock from './src/stock.js';
import { strike } from './src/knap.js';
import { twist } from './src/cordage.js';
const now=1700000000000;
const flint={id:'f',name:'a piece of flint',strikes:1};
const hammer={id:'h',name:'a smooth rounded river stone',note:'worn round and smooth by running water'};
const grass={id:'g',name:'long grass',left:2};
const knap={name:'a sharp flint flake',of:'flint, river stone',how:'strike the flint with the stone'};
const cord={name:'a length of twisted cord',of:'long grass',how:'twist the fibres'};
function planned(things,make=knap){const q={things};return {...q,making:K.plan(q,make,now)};}
test('Quill independently gathers two real materials from shared stock; cancellation retains them',()=>{
 let m={},q=planned([]);
 assert.equal(K.gatherAt(q).where,'shore');
 ({m,q}=K.gathered(m,q,now)); assert.equal(stock.leftOf(m,'shore','flint').left,11);
 assert.equal(K.gatherAt(q).where,'stream');
 ({m,q}=K.gathered(m,q,now+1)); assert.equal(stock.leftOf(m,'stream','stones').left,39);
 assert.equal(q.things.length,2); assert(K.canMake(q));
 assert.equal(K.makeStale(q,now+K.GIVES_UP+1).things.length,2);
});
test('Quill uses frog knapping outcomes and wear including retained hammer, chips, and shatter',()=>{
 for (const roll of [0.1,0.82,0.99]) {
 const q=planned([flint,hammer]),r=K.attempt(q,now,()=>roll);
 const expected=strike({pack:[flint,hammer],packNext:1},now,roll,flint);
 assert.equal(r.q.craftPractice.knap.last,expected.outcome);
 assert.deepEqual(r.q.things.map(t=>[t.name,t.strikes,t.cut,t.chips]),expected.pack.map(t=>[t.name,t.strikes,t.cut,t.chips]));
 assert(r.q.things.some(t=>t.id==='h'));
 assert.equal(Boolean(r.made),expected.outcome==='flake'); assert.equal(r.q.making,null);
 }
});
test('Quill twists actual fibres with the same chance, consumes quantities even on failure, and retains unrelated items',()=>{
 for(const roll of [0.2,0.9]){const q=planned([grass,hammer],cord), r=K.attempt(q,now,()=>roll);
 const expected=twist({pack:[grass],packNext:1},now,roll,grass);
 assert.equal(r.q.craftPractice.cord.last,expected.outcome);
 assert.equal(r.q.things.find(t=>t.id==='g').left,1); assert(r.q.things.some(t=>t.id==='h'));
 assert.equal(Boolean(r.made),expected.outcome==='cord');
 if(r.made) assert.equal(r.made.of,'grass');
 }
});
test('Quill can reuse chips and existing cord and add to its real quantity',()=>{
 const chips={id:'c',name:'a few flint chips',chips:2}, existing={id:'s',name:'a length of twisted grass cord',of:'grass',left:2};
 const r=K.attempt(planned([grass,chips,existing],cord),now,()=>0.6);
 assert.equal(r.q.things.find(t=>t.id==='c').chips,1); assert.equal(r.q.things.find(t=>t.id==='s').left,3); assert.equal(r.made.id,'s');
});
test('Quill cannot invent a missing component, gather depleted stock, or evict possessions for crafting',()=>{
 let q=planned([flint,hammer]); q={...q,things:[hammer]};
 assert.equal(K.attempt(q,now,()=>0).q.things.length,1);
 q=planned([]); const m={stock:{'shore/flint':{left:0,saw:0}}};
 const g=K.gathered(m,q,now); assert.equal(g.m,m); assert.equal(g.q.things.length,0);
 q=planned([flint,hammer,...Array.from({length:10},(_,i)=>({id:'x'+i,name:'shell '+i}))]);
 assert.deepEqual(K.attempt(q,now,()=>0).q.things,q.things);
 assert.equal(K.plan({things:[]},{...knap,of:'flint'},now),null);
 assert.equal(K.plan({things:[]},{...cord,of:'hemp seeds'},now),null);
 assert.equal(K.plan({things:[{name:'a woven grass basket'}]},{...cord,of:'basket'},now),null);
 assert.equal(K.plan({things:[]},{name:'a flint-tipped stick',of:'flint and stick',how:'chip and tie'},now),null);
});
test('Quill gift-intent marks only an actual successful output and repeated trials remain possible',()=>{
 let q={things:[flint,hammer]}; q={...q,making:K.plan(q,knap,now,true)};
 const r=K.attempt(q,now,()=>0.1); assert(r.made.forFrog); assert(K.canGive(r.made)); assert(K.plan(r.q,knap,now+3600000));
 const f=K.attempt(q,now,()=>0.99); assert(!f.q.things.some(x=>x.forFrog));
});
