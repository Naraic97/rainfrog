import assert from 'node:assert/strict';
import test from 'node:test';
import { LAND,COVE,COVE_SPOT,COVE_POOLS,shoreRadius,covePoint,inland,seaward,wetGround } from '../docs/widen.js';
import { heightAt,inWater,seaAt } from '../docs/terrain.js';
import { clampIsland,PLACES,route,knows,openSpot } from '../docs/life.js';
import { leftOf } from './src/stock.js';
test('the coast recedes only within the new cove and the same shoreline controls navigation',()=>{
  assert.equal(shoreRadius(COVE.angle),LAND.r-COVE.indent);
  for(const a of [-2.98,-2.45,-1.2,0,2.7]) assert.equal(shoreRadius(a),LAND.r);
  for(const a of [COVE.angle-.1,COVE.angle,COVE.angle+.1]){
    const p=covePoint(a,-2); const q=clampIsland(p);
    assert.ok(Math.abs(inland(q.x,q.z))<1e-6);
    const L=seaward(p.x,p.z), d=Math.hypot(p.x,p.z);
    assert.ok(Math.abs(inland(p.x*L/d,p.z*L/d))<1e-5);
  }
});
test('two retained tide pools are wet bowls, with raised rims and a dry approach',()=>{
  for(const p of COVE_POOLS){
    assert.ok(heightAt(p.x,p.z)<p.y-.15);
    assert.ok(inWater(p.x,p.z)&&wetGround(p.x,p.z));
    for(let i=0;i<8;i++){const a=i*Math.PI/4;assert.ok(heightAt(p.x+(p.r+.14)*Math.cos(a),p.z+(p.r+.14)*Math.sin(a))>p.y);}
  }
  assert.ok(heightAt(COVE_SPOT.x,COVE_SPOT.z)>0.1);
  assert.ok(!inWater(COVE_SPOT.x,COVE_SPOT.z));
  assert.deepEqual(openSpot(COVE_SPOT),COVE_SPOT);
  assert.deepEqual(route(PLACES.heath,COVE_SPOT).at(-1),COVE_SPOT);
});
test('the cove is discoverable, not pre-known, and its supplies are finite and sea-renewed',()=>{
  assert.equal(knows({found:[]},'cove'),false);
  assert.equal(knows({found:['cove']},'cove'),true);
  for(const [k,n] of Object.entries({shells:18,driftwood:6,weed:14,stones:24})){
    const stock=leftOf({},'cove',k);assert.equal(stock.left,n);assert.equal(stock.back,'sea');
  }
});
