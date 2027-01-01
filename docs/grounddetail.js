// Read the actual triangle surface instead of the underlying analytic hill.
// Keep PlaneGeometry's fixed grid: snow footprints rely on its cell topology.
import { PEAK, LAND } from './life.js?v=20261221zzzzzzzzzzzzt';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzt';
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
const inland=(x,z)=>LAND.r-Math.hypot(x-LAND.x,z-LAND.z);
// North-west pocket beaches: the strip varies along the coast, leaving grassy
// headlands between shingle tongues. The terrain and navigable shore do not move.
export function coastalShingle(x,z) {
  const d=inland(x,z),a=Math.atan2(z-LAND.z,x-LAND.x),north=ease(-0.65,-1.04,a)*ease(-2.95,-2.64,a);
  if(!north||d<0.2||d>5)return 0;
  const pocket=0.5+0.5*Math.sin(a*17+0.9),edge=1.3+2.6*pocket+0.23*Math.sin(x*2.1+z*1.6);
  const h=heightAt(x,z);return north*(1-ease(edge-0.8,edge+0.65,d))*ease(-0.30,-0.12,h)*(1-ease(0.7,1.5,h));
}
