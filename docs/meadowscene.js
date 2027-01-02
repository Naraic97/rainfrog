import {MEADOW,MEADOW_KINDS,meadowLayout,meadowStore,bloomShare} from './meadow.js';
import {heightAt,brookAt,underBuilding} from './terrain.js?v=20261221zzzzzzzzzzzzt';
import {inland} from './widen.js?v=20261221zzzzzzzzzzzzt';
import {mountainSurface} from './grounddetail.js?v=peakdetail1';
import {plantParts,plantMaterial} from './plants.js?v=20261221zzzzzzzzzzzzt';
import {TREES} from './trees.js?v=20261221zzzzzzzzzzzzt';

export function makeMeadow(THREE,scene){
  const points=meadowLayout({height:mountainSurface,inland,brook:(x,z)=>brookAt(x,z).d,blocked:(x,z)=>underBuilding(x,z,.22)||TREES.some(t=>Math.hypot(x-t.x,z-t.z)<.26)});
  const mat=plantMaterial(), dummy=new THREE.Object3D(), colour=new THREE.Color(), groups=[];
  for(const [kind,K] of Object.entries(MEADOW_KINDS)){
    const list=points.filter(p=>p.kind===kind).sort((a,b)=>Math.hypot(b.x-MEADOW.x,b.z-MEADOW.z)-Math.hypot(a.x-MEADOW.x,a.z-MEADOW.z));
    if(!list.length)continue;
    const parts=plantParts(kind,0),ims=[parts.green,parts.bloom].map(g=>{const m=new THREE.InstancedMesh(g,mat,list.length);scene.add(m);return m;});
    groups.push({kind,K,list,ims});
  }
  let key='',stock={},things=[],lastNow=0,lastWeather={},lastPoll=0,dirty=true;
  function update(now,weather={}){
    lastNow=now;lastWeather=weather;
    if(!dirty&&now-lastPoll<1000)return;lastPoll=now;dirty=false;
    const bkey=groups.map(g=>Math.round(bloomShare(g.kind,now,weather)*100)).join(',');
    const next=bkey+'|'+JSON.stringify(stock)+'|'+things.map(o=>o.x+','+o.z).join('|');
    if(next===key)return;key=next;
    for(const {kind,list,ims} of groups){
      const share=stock[meadowStore(kind)]?.share??1,remain=Math.round(list.length*share),bloom=bloomShare(kind,now,weather);
      list.forEach((p,i)=>{p.gone=i>=remain||things.some(o=>Math.hypot(p.x-o.x,p.z-o.z)<.8);p.flowering=p.bloom<bloom;
        dummy.position.set(p.x,p.y-.012,p.z);dummy.rotation.set(0,p.a,0);colour.setScalar(p.shade);
        for(let j=0;j<2;j++){dummy.scale.setScalar((p.gone || (j===1 && !p.flowering)) ? .0001 : p.s);dummy.updateMatrix();ims[j].setMatrixAt(i,dummy.matrix);ims[j].setColorAt(i,colour);}
      });
      for(const m of ims){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;m.computeBoundingSphere();}
    }
  }
  // Pollinators are only active in warm, relatively dry daylight. A tiny
  // independent group keeps their render cost bounded even at the island zoom.
  const bees=new THREE.Group(),bodyG=new THREE.SphereGeometry(1,7,5),bodyM=new THREE.MeshStandardMaterial({color:0xcda34d}),darkM=new THREE.MeshStandardMaterial({color:0x4a3b25}),wingM=new THREE.MeshStandardMaterial({color:0xe5e5cc,transparent:true,opacity:.65}),wingG=new THREE.SphereGeometry(1,5,4);
  for(let i=0;i<4;i++){const b=new THREE.Group(),body=new THREE.Mesh(bodyG,bodyM);body.scale.set(.047,.035,.065);b.add(body);const dark=new THREE.Mesh(bodyG,darkM);dark.scale.set(.04,.037,.023);b.add(dark);for(const side of [-1,1]){const w=new THREE.Mesh(wingG,wingM);w.position.set(side*.043,.025,0);w.scale.set(.048,.009,.025);b.add(w);}bees.add(b);}
  scene.add(bees);bees.visible=false;
  return {sync(s,o){dirty=true;stock=s?.meadow||{};things=(o||[]).filter(x=>Number.isFinite(x.x)&&Number.isFinite(x.z));update(lastNow||Date.now(),lastWeather);},update(now,w,t,day){
    update(now,w);
    bees.visible=day>.42&&w.tempC>=10&&!['rain','storm','snow'].includes(w.kind)&&(w.windKmh||0)<32&&groups.some(g=>g.list.some(p=>p.flowering&&!p.gone));
    if(bees.visible)bees.children.forEach((b,i)=>{const a=t*(.59+i*.038)+i*1.7,x=MEADOW.x+Math.cos(a)*2.3,z=MEADOW.z+Math.sin(a*1.05)*3.7;b.position.set(x,heightAt(x,z)+.45+.14*Math.sin(t*2+i),z);b.rotation.y=-a;});
  },spots(){return groups.flatMap(({kind,K,list})=>list.filter(p=>!p.gone).map(p=>({id:'plant:'+kind+'@meadow',x:p.x,y:p.y,z:p.z,h:K.height*p.s,r:.13})));}};
}
