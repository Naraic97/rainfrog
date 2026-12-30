import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as h from './src/herbs.js';
const now=1000000, M=60000, H=3600000;
test('only real selected plant samples and affirmative use count; seeds are not intoxicants',()=>{
  const p={id:'p1',name:'a grey-poppy sample'};
  assert.equal(h.use({intent:'taste it'},[p]).kind,'poppy');
  assert.equal(h.use({intent:'not taste it'},[p]),null);
  assert.equal(h.use({intent:'taste it'},[{id:'p2',name:'some opium poppy seeds'}]),null);
  assert.equal(h.use({intent:'look at it'},[p]),null);
});
test('poisoning is harmful, expires and is remembered',()=>{
  const sim={needs:{comfort:70,belly:60,rest:60}};
  let m=h.begin({events:[],water:60},'nightshade',now);
  let a=h.step(sim,m,now+M);
  assert.ok(a.sim.needs.comfort<70); assert.ok(a.m.water<60);
  const b=h.step(a.sim,a.m,now+36*M);
  assert.ok(h.foggy(b.m,now+36*M)); assert.ok(h.slowOf(b.m,now+36*M)<1);
  const c=h.step(b.sim,b.m,now+4*H);
  assert.equal(c.m.herbal,null); assert.equal(c.m.herbHistory[0].kind,'nightshade');
});
test('poppy dulls pain temporarily without modifying injury, and repeated use does not restart the episode',()=>{
  const hurts=[{deep:.6}];
  const m=h.begin({hurts},'poppy',now);
  assert.ok(h.painScale(m,now+30*M)<1); assert.equal(m.hurts,hurts);
  const n=h.begin(m,'poppy',now+40*M); assert.equal(n.herbal.at,now); assert.ok(n.herbal.extra);
  assert.equal(h.painScale(n,now+5*H),1);
});
test('Quill chooses a real held item and keeps an independent state',()=>{
  const q={things:[{name:'some lavender sprigs'},{name:'a stone'}]};
  const n=h.quillUse(q,now); assert.equal(n.things.length,1);
  assert.equal(n.herbal.kind,'lavender'); assert.equal(q.things.length,2);
  const m=h.step({needs:{}},{quill:n},now+M).m;
  assert.equal(m.quill.herbal.phase,'scented');
});
test('coca alertness does not restore rest and later costs it',()=>{
  const sim={needs:{rest:70,comfort:70}};
  const m=h.begin({},'coca',now);
  const a=h.step(sim,m,now+M); assert.equal(a.sim.needs.rest,70);
  const b=h.step(a.sim,a.m,now+110*M); assert.ok(b.sim.needs.rest<70);
});
