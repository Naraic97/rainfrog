import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../docs/vendor/three.min.js';
import { heightAt, PEAK_WAY, trailHalfWidth, RILLS, FALLS, peakWaterDist, BROOKS, peakWay, SEA_Y } from '../docs/terrain.js';
import { waterDisc } from '../docs/water.js';
import { LAND, peakAir, PEAK, PLACES, route, clampIsland } from '../docs/life.js';
import { NORTH_COVES, coastInset, inland, seaward, coveCrosses } from '../docs/widen.js';
import { TREES } from '../docs/trees.js';
import { mountainSurface, setGroundSurface, drapedRill, coastalShingle, trailWear, trailDressing, coveHabitat } from '../docs/grounddetail.js';

test('western brook banks and shelter do not interrupt the mountain trail',()=>{
  for(let i=10;i<PEAK_WAY.length;i++){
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

test('upper ascent never exceeds a 60 percent grade and old route coordinates remain stable',()=>{
  for(let i=1;i<PEAK_WAY.length;i++){
    const a=PEAK_WAY[i-1],b=PEAK_WAY[i],run=Math.hypot(b.x-a.x,b.z-a.z);
    assert.ok((b.y-a.y)/run<=.600001, 'grade at '+i);
    const u=i/150,theta=1.45+u*Math.PI*4.2,r=9.6-9*u;
    assert.equal(b.x,PEAK.x+Math.cos(theta)*r);assert.equal(b.z,PEAK.z+Math.sin(theta)*r);
  }
  assert.equal(PEAK_WAY.at(-1).y,PEAK.h);
});
test('walking shelf stays broad and cross-slope near the middle is gentle',()=>{
  for(const i of [10,20,30,44,56,70,86,98,105,117,128,139]){
    const p=PEAK_WAY[i],a=PEAK_WAY[i-1],b=PEAK_WAY[i+1],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);
    assert.ok(trailHalfWidth(i)>=.69);
    const y=heightAt(p.x,p.z),left=heightAt(p.x+dz/L*.45,p.z-dx/L*.45),right=heightAt(p.x-dz/L*.45,p.z+dx/L*.45);
    assert.ok(Math.abs(left-y)<.35&&Math.abs(right-y)<.35,'tread at '+i);
  }
});

test('merged waterfall inlet ends in a flat common cross-section rather than a torn cliff edge',()=>{
  const pts=Array.from({length:16},(_,i)=>({x:0,z:i*.1,y:2}));
  // An extreme cross-slope represents a cliff cutting beneath one bank.
  const ground=(x,z)=>2+x*10;
  const join={dx:0,dz:1,half:.13,rows:6};
  const mesh=drapedRill(THREE,pts,()=>.11,new THREE.MeshBasicMaterial(),ground,join),p=mesh.geometry.attributes.position;
  for(let i=p.count-5;i<p.count;i++){
    assert.ok(Math.abs(p.getY(i)-2)<.00001);
    assert.ok(Math.abs(p.getZ(i)-1.5)<.00001);
  }
  assert.ok(Math.abs(p.getX(p.count-5)-.13)<1e-6);
  assert.ok(Math.abs(p.getX(p.count-1)+.13)<1e-6);
  assert.ok(Math.abs(p.getY(0)-p.getY(4))>1.5);
});

test('shingle pockets cover the north-west low shore without painting inland or other beaches',()=>{
  let strong=0,weak=0;
  for(let a=-2.8;a<-1.1;a+=.05)for(let d=.4;d<5;d+=.2){
    const x=LAND.x+(LAND.r-d)*Math.cos(a),z=LAND.z+(LAND.r-d)*Math.sin(a),v=coastalShingle(x,z);
    assert.ok(v>=0&&v<=1);
    if(v>.5)strong++;if(v<.05)weak++;
  }
  assert.ok(strong>20&&weak>20,'varied strong and weak pockets');
  assert.equal(coastalShingle(0,0),0);
  assert.equal(coastalShingle(LAND.x+LAND.r-1,LAND.z),0);
  assert.equal(coastalShingle(LAND.x,LAND.z-LAND.r-1),0);
});

test('each small cove is genuinely indented and lies between high and low tide',()=>{
  for(const c of NORTH_COVES){
    const p=(a,d)=>({x:LAND.x+(LAND.r-d)*Math.cos(a),z:LAND.z+(LAND.r-d)*Math.sin(a)});
    const outer=p(c.angle,.1),beach=p(c.angle,c.depth),back=p(c.angle,c.depth+1.3);
    assert.ok(inland(outer.x,outer.z)<-1);
    assert.ok(heightAt(outer.x,outer.z)<SEA_Y-.2);
    assert.ok(Math.abs(inland(beach.x,beach.z))<1e-6);
    assert.ok(heightAt(beach.x,beach.z)>SEA_Y-.24&&heightAt(beach.x,beach.z)<SEA_Y+.18);
    assert.ok(heightAt(back.x,back.z)>SEA_Y+.18);
    for(const a of [c.angle-c.left-.03,c.angle+c.right+.03]){
      const q=p(a,.8);assert.ok(Math.abs(inland(q.x,q.z)-.8)<1e-6);
    }
    const ray=seaward(beach.x,beach.z),l=Math.hypot(beach.x,beach.z);
    assert.ok(Math.abs(inland(ray*beach.x/l,ray*beach.z/l))<1e-5);
    assert.equal(coastInset(c.angle),c.depth);
  }
});
test('cove profiles leave mapped landmarks, the route and existing trees on the same inland ground',()=>{
  for(const p of [...Object.values(PLACES),...PEAK_WAY,...TREES]){
    if(!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;
    const d=LAND.r-Math.hypot(p.x-LAND.x,p.z-LAND.z);
    if(p.x>45)continue;
    assert.ok(Math.abs(inland(p.x,p.z)-d)<1e-6,`changed existing location ${p.x},${p.z}`);
  }
});
test('coves have different habitats and no tint reaches inland or the mountain',()=>{
  const p=(c,d)=>({x:LAND.x+(LAND.r-c.depth-d)*Math.cos(c.angle),z:LAND.z+(LAND.r-c.depth-d)*Math.sin(c.angle)});
  const a=p(NORTH_COVES[0],1),b=p(NORTH_COVES[1],1);
  assert.ok(coveHabitat(a.x,a.z).rock>.8&&coveHabitat(a.x,a.z).sand===0);
  assert.ok(coveHabitat(b.x,b.z).sand>.8&&coveHabitat(b.x,b.z).rock===0);
  assert.deepEqual(coveHabitat(PEAK.x,PEAK.z),{rock:0,sand:0,wet:0});
  assert.deepEqual(coveHabitat(0,0),{rock:0,sand:0,wet:0});
});
test('trail gravel is deterministic, small, embedded, and never puts scenery across running water',()=>{
  const first=trailDressing(heightAt);assert.deepEqual(first,trailDressing(heightAt));
  assert.ok(first.stones.length>300&&first.stones.length<750);
  assert.ok(first.tufts.length>8&&first.tufts.length<150);
  for(const p of [...first.stones,...first.tufts]){
    const w=peakWay(p.x,p.z);
    assert.ok(w.d<=1.14*trailHalfWidth(w.k)+1e-6);
    assert.ok(peakWaterDist(p.x,p.z)>=.55);
    assert.ok(p.y<=heightAt(p.x,p.z)&&heightAt(p.x,p.z)-p.y<.025);
  }
  assert.ok(first.stones.every(p=>p.sy<.075));
  assert.ok(first.tufts.every(p=>{const w=peakWay(p.x,p.z);return w.d>.86*trailHalfWidth(w.k);}));
  for(const i of [20,44,70,100,120,140]){
    const p=PEAK_WAY[i],h=trailHalfWidth(i);
    assert.ok(trailWear(p.x,p.z,{k:i,d:0})>.95);
    assert.equal(trailWear(p.x,p.z,{k:i,d:h*1.35}),0);
  }
});


test('Mizzle and Quill route around each cove on a dry bank rather than taking a water shortcut',()=>{
  for(const c of NORTH_COVES){
    const p=(a,d)=>({x:LAND.x+(LAND.r-d)*Math.cos(a),z:LAND.z+(LAND.r-d)*Math.sin(a)});
    const a=p(c.angle-c.left*1.02,.78),b=p(c.angle+c.right*1.02,.78);
    assert.ok(coveCrosses(a,b));
    for(const slim of [false,true]){
      const r=route(a,b,[],slim);assert.ok(r.length>1,'bank detour');
      for(let i=0;i<r.length;i++){
        const from=i?r[i-1]:a,to=r[i];
        for(let k=0;k<=100;k++){
          const x=from.x+(to.x-from.x)*k/100,z=from.z+(to.z-from.z)*k/100;
          assert.ok(inland(x,z)>.47, 'route remains inland');
          assert.ok(heightAt(x,z)>SEA_Y+.15,'walk stays above typical high tide');
        }
      }
    }
    const q=clampIsland(p(c.angle,0));
    assert.ok(Math.abs(inland(q.x,q.z))<1e-6);
  }
});
test('sea depth mesh uses finer nearshore samples without increasing distant water density',()=>{
  const mat=waterDisc(THREE,0,0,-.42,32,120,(x,z)=>Math.hypot(x,z)/100,480,64,{edge:44,steps:40});
  const p=mat.attributes.position,d=mat.attributes.depth;
  assert.equal(p.count,481*65);
  const r=(row)=>Math.hypot(p.getX(row*481),p.getZ(row*481));
  assert.ok(Math.abs(r(0)-32)<1e-5&&Math.abs(r(40)-44)<1e-5&&Math.abs(r(64)-120)<1e-5);
  assert.ok(r(10)-r(9)<.31&&r(45)-r(44)>3);
  for(const i of [0,5000,10000,p.count-1])assert.ok(Math.abs(d.getX(i)+.42+Math.hypot(p.getX(i),p.getZ(i))/100)<1e-6);
});
