// Read the actual triangle surface instead of the underlying analytic hill.
// Keep PlaneGeometry's fixed grid: snow footprints rely on its cell topology.
import { PEAK, LAND } from './life.js?v=20261221zzzzzzzzzzzzt';
import { heightAt, peakWay, peakWaterDist, trailHalfWidth, PEAK_WAY } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { inland, coastInset, NORTH_COVES } from './widen.js?v=20261221zzzzzzzzzzzzt';
let ground;
export function setGroundSurface(geometry) {
  const p=geometry.attributes.position, n=geometry.parameters.widthSegments, step=geometry.parameters.width/n, row=n+1;
  const x0=LAND.x-geometry.parameters.width/2, z0=LAND.z-geometry.parameters.height/2;
  ground=(x,z)=>{
    const u=(x-x0)/step,v=(z-z0)/step,i=Math.floor(u),j=Math.floor(v);
    if(i<0||j<0||i>=n||j>=n)return heightAt(x,z);
    const a=u-i,b=v-j,k=j*row+i;
    const A=p.getY(k),B=p.getY(k+1),C=p.getY(k+row),D=p.getY(k+row+1);
    return a+b<=1?A+(B-A)*a+(C-A)*b:D+(C-D)*(1-a)+(B-D)*(1-b);
  };
}
export function mountainSurface(x,z) {
  // The coastal corner vertices are folded into a circular edge. Only sample
  // the regular portion of the mesh, and leave the rest of the island alone.
  return ground && Math.hypot(x-PEAK.x,z-PEAK.z)<PEAK.r+1.5 && Math.hypot(x-LAND.x,z-LAND.z)<LAND.r-0.5 ? ground(x,z) : heightAt(x,z);
}
// A draped ribbon, subdivided across the flow as well as along it. Both
// banks and the centre sit on the same drawn terrain as a standing frog.
export function drapedRill(THREE, pts, w, material, surface=mountainSurface, join=null) {
  const pos=[],uv=[],index=[],N=5;let run=0;
  pts.forEach((p,i)=>{
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;
    // At the brink, use the waterfall's own transverse direction and level.
    // Sampling the vertical cliff along either bank makes a dangling triangle.
    const u=join?Math.max(0,1-(pts.length-1-i)/(join.rows||12)):0,k=u*u*(3-2*u);
    let dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
    if(k){dx=dx*(1-k)+join.dx*k;dz=dz*(1-k)+join.dz*k;const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;}
    if(i)run+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z,p.y-pts[i-1].y);
    for(let j=0;j<N;j++){
      const s=2*j/(N-1)-1,width=w(i)*(1-k)+(join?.half??w(i))*k,x=p.x-dz*width*s,z=p.z+dx*width*s;
      const y=surface(x,z)+0.045+0.025*(1-s*s);
      pos.push(x,y*(1-k)+p.y*k,z);uv.push(j/(N-1),-run/2.4);
      if(i&&j){const k=i*N+j;index.push(k-N-1,k-N,k-1,k-N,k,k-1);}
    }
  });
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
  return new THREE.Mesh(g,material);
}

const ease=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
// North-west pocket beaches: the strip varies along the coast, leaving grassy
// headlands between shingle tongues. The terrain and navigable shore do not move.
export function coastalShingle(x,z) {
  const d=inland(x,z),a=Math.atan2(z-LAND.z,x-LAND.x),north=ease(-0.65,-1.04,a)*ease(-2.95,-2.64,a);
  if(!north||d<0.2||d>5)return 0;
  const pocket=Math.max(0.5+0.5*Math.sin(a*17+0.9),ease(0.1,1.3,coastInset(a))),edge=1.3+2.6*pocket+0.23*Math.sin(x*2.1+z*1.6);
  const h=heightAt(x,z);return north*(1-ease(edge-0.8,edge+0.65,d))*ease(-0.30,-0.12,h)*(1-ease(0.7,1.5,h));
}


// A worn, irregular middle with natural soft shoulders (all on the existing
// walkable shelf). Colours and decoration use the same tread width.
export function trailWear(x,z,trail=peakWay(x,z)) {
  const half=trailHalfWidth(trail.k);
  const irregular=.065*Math.sin(x*2.1+z*1.9)+.045*Math.sin(x*5.3-z*4.1);
  const u=(trail.d+irregular)/half;
  return (1-ease(.48,1.0,u))*ease(1.5,9,trail.k);
}
// Fixed-seed, very low gravel and occasional side tufts. Use the displayed
// ground triangles, not the steeper analytic cut, and leave all streams clear.
export function trailDressing(surface=mountainSurface) {
  let seed=871932;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
  const stones=[],tufts=[],rock=[0x807b71,0xb1a593,0x958b7e,0x9c9992,0xc0b5a1],grass=[0x90945e,0x797d4d,0xb1a773];
  for(let i=7;i<PEAK_WAY.length-3;i++){
    const a=PEAK_WAY[i],b=PEAK_WAY[i+1],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
    for(let j=0;j<5;j++){
      const k=rand(),side=rand()<.5?-1:1,half=trailHalfWidth(i+k),o=side*half*(j<2?.14+rand()*.70:.72+rand()*.39),x=a.x+dx*k-dz/l*o,z=a.z+dz*k+dx/l*o;
      const y=surface(x,z),w=peakWay(x,z),rel=w.d/trailHalfWidth(w.k);
      if(y<.4||rel>1.14||peakWaterDist(x,z)<.55)continue;
      const size=.025+rand()*rand()*(rel<.62?.062:.115);
      // Never bridge the edge of a near-vertical rock or hover over a drop.
      if([[size,0],[-size,0],[0,size],[0,-size]].some(([u,v])=>Math.abs(surface(x+u,z+v)-y)>size*.64))continue;
      stones.push({x,z,y:y-size*.12,sx:size*(1.2+rand()*.55),sy:size*(.28+rand()*.23),sz:size*(.75+rand()*.45),ry:rand()*6.28,c:rock[Math.floor(rand()*rock.length)]});
      if(j>=2&&rel>.86&&y<7.6&&rand()<.17){
        tufts.push({x,z,y:y-.016,sx:.45+rand()*.35,sy:.24+rand()*.35,sz:.45,ry:rand()*6.28,c:grass[Math.floor(rand()*grass.length)]});
      }
    }
  }
  return {stones,tufts};
}

// The west cove has exposed dull rock at either shoulder; the north cove
// collects finer pale sand. Both grade from wet waterline to dry backshore.
export function coveHabitat(x,z) {
  const d=inland(x,z);
  if(d< -1.5||d>4||z>0)return {rock:0,sand:0,wet:0};
  const a=Math.atan2(z-LAND.z,x-LAND.x),weight=(c)=>1-ease(.3,1.1,Math.abs(a-c.angle)/(a<c.angle?c.left:c.right));
  const edge=ease(-1.5,-.6,d)*(1-ease(1.9,4,d));
  const rock=weight(NORTH_COVES[0])*edge,sand=weight(NORTH_COVES[1])*edge;
  if(!rock&&!sand)return {rock:0,sand:0,wet:0};
  const h=heightAt(x,z);return {rock,sand,wet:1-ease(-.62,-.19,h)};
}
export function coveTint(c,x,z) {
  const {rock,sand,wet}=coveHabitat(x,z);
  if(!rock&&!sand)return;
  const n=.07*Math.sin(x*5.1+z*3.6)*Math.cos(z*7.9);
  const mix=(r,g,b,k)=>{c.r+=(r-c.r)*k;c.g+=(g-c.g)*k;c.b+=(b-c.b)*k;};
  mix(.99-.23*wet+n,.83-.22*wet+n,1.00-.21*wet+n,rock*.85);
  mix(1.65-.39*wet+n,1.30-.32*wet+n,1.08-.26*wet+n,sand*.95);
}
