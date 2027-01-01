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
export function drapedRill(THREE, pts, w, material, surface=mountainSurface) {
  const pos=[],uv=[],index=[],N=5;let run=0;
  pts.forEach((p,i)=>{
    const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;
    if(i)run+=Math.hypot(p.x-pts[i-1].x,p.z-pts[i-1].z,p.y-pts[i-1].y);
    for(let j=0;j<N;j++){
      const s=2*j/(N-1)-1,x=p.x-(b.z-a.z)/l*w(i)*s,z=p.z+(b.x-a.x)/l*w(i)*s;
      pos.push(x,surface(x,z)+0.045+0.025*(1-s*s),z);uv.push(j/(N-1),-run/2.4);
      if(i&&j){const k=i*N+j;index.push(k-N-1,k-N,k-1,k-N,k,k-1);}
    }
  });
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
  return new THREE.Mesh(g,material);
}
