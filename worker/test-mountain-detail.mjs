import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../docs/vendor/three.min.js';
import { heightAt, PEAK_WAY, RILLS, FALLS, peakWaterDist, BROOKS } from '../docs/terrain.js';
import { LAND, peakAir, PEAK } from '../docs/life.js';
import { mountainSurface, setGroundSurface, drapedRill } from '../docs/grounddetail.js';

test('western brook banks and shelter do not interrupt the mountain trail',()=>{
  for(let i=7;i<PEAK_WAY.length;i++){
    const p=PEAK_WAY[i];assert.ok(Math.abs(heightAt(p.x,p.z)-p.y-.12)<.16,`trail waypoint ${i}`);
  }
  assert.ok(heightAt(BROOKS[2][0].x,BROOKS[2][0].z)<BROOKS[2][0].y);
});
test('peak surface sampling matches the displayed grid triangles (not a bilinear approximation)',()=>{
  const n=280,R=LAND.r+1.2,g=new THREE.PlaneGeometry(2*R,2*R,n,n);g.rotateX(-Math.PI/2);
  const p=g.attributes.position;
  // A nonplanar height field makes the grid diagonal meaningful.
  for(let i=0;i<p.count;i++){const x=p.getX(i)+LAND.x,z=p.getZ(i)+LAND.z;p.setXYZ(i,x,Math.sin(x*3)*Math.cos(z*2),z);}
  setGroundSurface(g);
  const mesh=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  for(const k of [25,45,65,85,105,125,145]){
    const x=PEAK_WAY[k].x+.087,z=PEAK_WAY[k].z+.037;
    const ray=new THREE.Raycaster(new THREE.Vector3(x,100,z),new THREE.Vector3(0,-1,0));
    const hit=ray.intersectObject(mesh)[0];
    assert.ok(hit);assert.ok(Math.abs(hit.point.y-mountainSurface(x,z))<1e-4);
  }
});
test('water ribbon samples both banks and the center, and stays connected',()=>{
  const pts=[{x:0,z:0,y:0},{x:0,z:1,y:0},{x:0,z:2,y:0}],ground=(x,z)=>x*3-z;
  const m=drapedRill(THREE,pts,()=>.2,new THREE.MeshBasicMaterial(),ground),p=m.geometry.attributes.position;
  assert.equal(p.count,15);assert.equal(m.geometry.index.count,48);
  for(let i=0;i<p.count;i++)assert.ok(p.getY(i)-ground(p.getX(i),p.getZ(i))>=.0449);
  assert.notEqual(p.getY(0),p.getY(4));
});
test('mountain water mask includes rills and the drop, not distant land',()=>{
  for(const r of RILLS)for(const p of r)assert.ok(peakWaterDist(p.x,p.z)<1e-6);
  assert.equal(peakWaterDist(FALLS.lip.x,FALLS.lip.z),0);
  assert.ok(peakWaterDist(0,0)>10);
});
test('summit weather is colder and windier while lowland weather remains unchanged',()=>{
  const w={kind:'clear',tempC:6,windKmh:24};
  assert.deepEqual(peakAir({x:0,z:0},w),w);
  const mid=peakAir(PEAK_WAY[90],w),top=peakAir(PEAK_WAY.at(-1),w);
  assert.ok(mid.tempC<6&&mid.tempC>0);assert.equal(top.tempC,0);assert.equal(top.windKmh,43.2);
});
