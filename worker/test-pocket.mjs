import test from 'node:test';
import assert from 'node:assert/strict';
import { pocketToPack } from './src/workshop.js';
import { kindOf } from '../docs/drawn.js';
import { everything, bare } from '../docs/named.js';
test('ordinary pocket gift is recovered into real pack; sound button remains separate',()=>{const book={id:'s4',name:'a book called The Wind in the Willows',where:'carried'},button={id:'s5',name:'sound button',button:true,where:'carried'},m={pack:[],packNext:1,workshop:{items:[book,button]},out:[]}; const r=pocketToPack(m);assert.equal(r.pack.length,1);assert.equal(r.pack[0].name,book.name);assert.equal(r.workshop.items.length,1);assert.equal(r.workshop.items[0].id,button.id);assert.equal(pocketToPack(r),r);assert.deepEqual(everything(r).map(x=>x.set),['pack','pocket']);});
test('rubbery ear uses its own fungus geometry and wood labels still match the old diary',()=>{assert.equal(kindOf('a rubbery ear of fungus'),'woodear');assert.equal(bare('a stiff grey stick (ash)'),bare('a stiff grey stick'));});
