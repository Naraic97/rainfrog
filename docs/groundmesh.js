import {meadowWeight,meadowPath} from './meadow.js';
// The turf of the island itself: how high each bit of it lies and what colour it is. It never changes while the page is open. The frog cannot change this file.
import * as life from './life.js?v=20261221zzzzzzzzzzzzt';
import { MARSH_CENTRE, marshBogAt } from './widen.js?v=20261221zzzzzzzzzzzzt';
import { underRock as heightAt, POND } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { tint as wildTint } from './wilds.js?v=20261221zzzzzzzzzzzzt';
import { streamTint } from './stream.js?v=20261221zzzzzzzzzzzzt';
import { peakTint } from './peak.js?v=20261221zzzzzzzzzzzzt';
import { setGroundSurface, coveTint } from './grounddetail.js?v=peakdetail1';
import { pathHere as pathDistance } from './trees.js?v=20261221zzzzzzzzzzzzt';

export function makeGround(THREE) {
  // the ground: a grid of points lifted by terrain.js, shaded so hills, banks and the pond read at a glance
  const { x: MX, z: MZ, r: LR } = life.LAND, R = LR + 1.2;
  const groundGeo = new THREE.PlaneGeometry(R * 2, R * 2, 280, 280);
  groundGeo.rotateX(-Math.PI / 2);
  {
    const pos = groundGeo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), z = pos.getZ(i);
      const r = Math.hypot(x, z); // (from the middle of the land, and then moved to where that is)
      if (r > R) { x *= R / r; z *= R / r; } x += MX; z += MZ; pos.setX(i, x); pos.setZ(i, z); // square corners fold into a round edge
      const h = heightAt(x, z);
      pos.setY(i, h);
      // greener in the low ground, paler and drier on the tops, sandy at the pond, darker under the water
      const dp = Math.hypot(x - POND.x, z - POND.z);
      const hill = Math.min(1, Math.max(0, h / 1.6));
      c.setRGB(1.02 - 0.12 * hill + (Math.sin(x * 0.9) * Math.cos(z * 0.8)) * 0.03, 1.0 + 0.05 * hill, 0.98 - 0.1 * hill);
      if (dp < POND.r + 1.0) { const s = Math.min(1, Math.max(0, (POND.r + 1.0 - dp) / 1.2)); c.r += 0.28 * s; c.g += 0.05 * s; c.b -= 0.12 * s; }
      if (h < -0.15) { const d = Math.min(1, -h / 0.7); c.multiplyScalar(1 - 0.35 * d); }
      wildTint(c, x, z, Math.min(Math.hypot(x, z), 25 * 1.2)); streamTint(c, x, z);
      const meadow=meadowWeight(x,z); if(meadow&&h>-.10){const trail=Math.max(0,1-Math.abs(x-meadowPath(z))/.65)*meadow,green=meadow*(1-trail);c.r+=(.93-c.r)*green*.4;c.g+=(1.13-c.g)*green*.7;c.b+=(.82-c.b)*green*.5;c.r+=(1.22-c.r)*trail*.55;c.g+=(1.02-c.g)*trail*.55;c.b+=(.76-c.b)*trail*.55;}
      col.set([c.r, c.g, c.b], i * 3);
    }
    groundGeo.computeVertexNormals();
    const nor = groundGeo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), h = pos.getY(i);
      const slope = 1 - nor.getY(i); // 0 on the flat, larger on steep ground
      let r = col[i * 3], g = col[i * 3 + 1], b = col[i * 3 + 2];
      if (slope > 0.06 && h > -0.1) { const s = Math.min(1, (slope - 0.06) / 0.16); r += (0.98 - r) * s * 0.5 - 0.05 * s; g += (0.86 - g) * s * 0.5 - 0.1 * s; b += (0.8 - b) * s * 0.55 - 0.12 * s; }
      const pd = pathDistance(x, z);
      if (pd < 0.75 && h > -0.1) { const s = Math.min(1, (0.75 - pd) / 0.35); r += (1.22 - r) * s * 0.7; g += (0.98 - g) * s * 0.7; b += (0.72 - b) * s * 0.7; }
      { const q = { r, g, b }; peakTint(q, x, z, h, slope); coveTint(q,x,z); ({ r, g, b } = q); }
      col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
    }
    groundGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));

  }
  setGroundSurface(groundGeo);
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ color: 0x9fb592, roughness: 1, vertexColors: true }));
  const pos=groundGeo.attributes.position, colors=groundGeo.attributes.color, base=colors.array.slice(), bogVerts=[];
  for(let i=0;i<pos.count;i++)if(Math.hypot(pos.getX(i)-MARSH_CENTRE.x,pos.getZ(i)-MARSH_CENTRE.z)<7.4)bogVerts.push(i);
  let wetKey='';
  ground.userData.marshWet = water=>{
    const key=water? `${Math.round((water.ground||0)*20)},${Math.round((water.flood||0)*20)}` : 'dry';
    if(key===wetKey)return;wetKey=key;
    for(const i of bogVerts){const k=Math.max(0,marshBogAt(pos.getX(i),pos.getZ(i),water)-.2)*.62;
      colors.setXYZ(i,base[i*3]*(1-.31*k),base[i*3+1]*(1-.49*k),base[i*3+2]*(1-.55*k));}
    colors.needsUpdate=true;
  };
  return ground;
}
