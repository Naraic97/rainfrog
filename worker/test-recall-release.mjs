import test from 'node:test';
import assert from 'node:assert/strict';
import "./src/brain.js"; // initialise the existing linked Worker modules
class ReindexStorage {
  constructor(){ this.m=new Map(); }
  async get(k){ return structuredClone(this.m.get(k)); }
  async put(k,v){ this.m.set(k,structuredClone(v)); }
}
test('historical recovery retries a zero-copy checkpoint and distinguishes map migration from rollback', async()=>{
  const M=await import('./src/memorybackfill.js'), R=await import('./src/memoryrecall.js'), s=new ReindexStorage();
  const started=Date.parse('2026-12-18T00:00:00Z'), now=Date.parse('2026-12-28T23:00:00Z'), map=Date.parse('2026-12-28T20:32:00Z'), m={started,spaced:1,stretched:1,thoughts:[{text:'wet clay pot'}]};
  const old={started,spaced:1,lessons:[{at:map-6000,by:'hands',text:'wet clay pot cracked along its rim'}]};
  let p=await M.backfillStep(s,m,now,true); assert.equal(p.status,'waiting');
  await s.put('saves',[{id:'sa',at:map-5000,why:'time'},{id:'sb',at:map,why:'before'}]);
  await s.put('save:sa:mind',old); await s.put('save:sb:mind',old);
  assert.equal(await M.backfillStep(s,m,now+1,true),null);
  p=await M.backfillStep(s,m,now+M.BACKFILL_EVERY,true);
  assert.equal(p.mapCopies,1); assert.equal(p.copies,2); assert.equal(p.imported,1);
  p=await M.backfillStep(s,m,now+2*M.BACKFILL_EVERY,true); assert.equal(p.status,'done'); assert.equal(p.existing,1);
  const sim={queue:[]};
  const first=await M.guardedRecall(s,sim,m,now+2*M.BACKFILL_EVERY); assert.equal(first.mode,'dry-run'); assert.equal(first.matches,1); assert.deepEqual(first.lines,[]);
  const next=await M.guardedRecall(s,sim,m,now+3*M.BACKFILL_EVERY); assert.equal(next.mode,'active'); assert.equal(next.lines.length,1);
  assert.deepEqual(await M.guardedRecall(s,sim,{...m,memoryEpoch:now},now+3*M.BACKFILL_EVERY),{mode:'waiting',matches:0,lines:[]});
  const isolated=new ReindexStorage();
  await isolated.put('saves',[{id:'sa',at:map-5000,why:'time'},{id:'sb',at:map,why:'before',reason:'restore'}]);
  await isolated.put('save:sa:mind',old); await isolated.put('save:sb:mind',old);
  const blocked=await M.backfillStep(isolated,m,now,true); assert.equal(blocked.status,'waiting'); assert.equal(blocked.mapCopies,0); assert.equal(blocked.legacyBarriers,1);
  assert.equal([...isolated.m.keys()].filter(k=>k.startsWith(R.PREFIX)).length,0);
});
