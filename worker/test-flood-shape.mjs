import test from 'node:test';
import assert from 'node:assert/strict';
import { floodSections, streamHalf, wetReach } from '../docs/stream.js';
import { STREAM, lakeOut } from '../docs/terrain.js';
test('water stops at the first dry bank even when a hollow lies beyond it', () => {
  const ground = (x) => x >= 0.65 && x <= 1.25 ? 2 : 0;
  const end = wetReach(0, 0, 1, 1, 0, 3, ground);
  assert.ok(end < 0.65 && end > 0.64);
  assert.equal(wetReach(0, 0, 1, -1, 0, 3, ground), 3);
});
test('flood cross sections widen toward the lower bank, not equally on both sides', () => {
  const pts = [{x:0,z:0,y:1},{x:0,z:2,y:1}];
  const ground = x => Math.max(0, x * 2, -x * 0.5);
  const sections = floodSections(pts, () => 3, ground);
  for(const s of sections){
    assert.ok(s.widths[0] >= 0.49 && s.widths[0] <= 0.5);
    assert.ok(s.widths[1] >= 1.99 && s.widths[1] <= 2);
  }
});
test('actual island flood spreads monotonically without jumping into the separate western lake', () => {
  const shape = f => floodSections(STREAM.map(p => ({...p, y:p.y-0.01+0.14*f})), i => streamHalf(1)(i)*(1+2.4*f));
  const mild = shape(.2), heavy = shape(1);
  assert.equal(mild.length,heavy.length);
  assert.ok(heavy.some(s => Math.abs(s.widths[0]-s.widths[1]) > .3));
  for(let i=0;i<heavy.length;i++){
    for(let j=0;j<2;j++) assert.ok(heavy[i].widths[j]+.002>=mild[i].widths[j]);
    assert.ok(lakeOut(heavy[i].x,heavy[i].z)>Math.max(...heavy[i].widths));
  }
});

test('marsh flood surface has a soft irregular zero-depth edge and no running-water texture', async () => {
  const THREE = await import('../docs/vendor/three.min.js');
  const {marshWater, floodWater} = await import('../docs/stream.js');
  const material = new THREE.MeshBasicMaterial();
  const mesh = marshWater(THREE, {x:0,z:0,r:2}, 1, material, () => 0);
  const p=mesh.geometry.attributes.position, d=mesh.geometry.attributes.depth, n=72;
  assert.equal(p.count,1+12*n);
  assert.equal(d.count,p.count);
  assert.ok(d.getX(0)>0);
  const rs=[];
  for(let i=p.count-n;i<p.count;i++){
    assert.equal(d.getX(i),0);
    rs.push(Math.hypot(p.getX(i),p.getZ(i)));
    assert.ok(mesh.geometry.attributes.normal.getY(i)>.9);
  }
  assert.ok(Math.max(...rs)-Math.min(...rs)>.3);
  const channel = floodWater(THREE,[{x:0,y:.1,z:0,widths:[1,2]},{x:0,y:.1,z:1,widths:[1,2]}],material,()=>0);
  const depths=channel.geometry.attributes.depth;
  assert.equal(depths.getX(0),0);
  assert.ok(depths.getX(6)>0);
  assert.equal(depths.getX(12),0);
});
