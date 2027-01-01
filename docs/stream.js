// The stream: its stony bed, and the water when there is any. How much there is comes from the real rain (worker/src/water.js).
// Channels he has dug are drawn here too. The frog cannot change this file.
import { nearestLast, thins } from './thinned.js?v=20261221zzzzzzzzzzzzt';
import { STREAM, BROOKS, brookAt, streamAt, heightAt, MARSH_POOLS } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { lieOn } from './resting.js?v=20261221zzzzzzzzzzzzt';
import { waterMaterial } from './water.js?v=20261221zzzzzzzzzzzzt';
export function streamTint(c, x, z) { if (x > 6 || z < -6) return; const d = streamAt(x, z).d; if (d < 1.5) { const k = Math.min(1, (1.5 - d) / 0.9) * 0.8, s = d < 0.6; c.r += ((s ? 0.92 : 0.8) - c.r) * k; c.g += ((s ? 0.78 : 0.88) - c.g) * k; c.b += ((s ? 0.78 : 0.6) - c.b) * k; } }
// a flat strip along some points: [{ x, y, z }], so wide
export function strip(THREE, pts, w, material) {
  const pos = [], uv = [], idx = []; let run = 0;
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L, ww = typeof w === 'function' ? w(i) : w; if (i) run += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
    for (const s of [-1, 1]) { pos.push(p.x + nx * (Array.isArray(ww) ? ww[s < 0 ? 0 : 1] : ww) * s, p.y, p.z + nz * (Array.isArray(ww) ? ww[s < 0 ? 0 : 1] : ww) * s); uv.push(s < 0 ? 0 : 1, -run / 2.4); } if (i < pts.length - 1) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material); material.side = THREE.DoubleSide; return m;
}
// running water, seen from above
export function runs(THREE, rand, fill = '#7fb4c0') {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = fill; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 90; i++) { g.strokeStyle = rand() > 0.45 ? `rgba(255,255,255,${0.1 + rand() * 0.4})` : `rgba(60,110,125,${0.1 + rand() * 0.25})`; g.lineWidth = 0.8 + rand() * 2; const x = 4 + rand() * 56, y = rand() * 256, l = 10 + rand() * 46; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (rand() - 0.5) * 12, y + l / 2, x + (rand() - 0.5) * 6, y + l); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
// ice along both edges of water that runs: thin white shelves with a ragged inner side. rim: how much of each side of it they take, 0 to 1
export function makeRims(THREE, scene) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xd9e8ee, roughness: 0.35, transparent: true, opacity: 0.86, side: THREE.DoubleSide }), rough = (v) => { const s = Math.sin(v * 127.1) * 43758.5453; return s - Math.floor(s); }, soft = (v) => { const i = Math.floor(v), f = v - i, u = f * f * (3 - 2 * f); return rough(i) * (1 - u) + rough(i + 1) * u; }; let mesh = null, sig = '';
  return { set(rim, runs) { // runs: [{ pts, half: how wide it is to each side at a point, up: how high the water stands over the point }]
    const s = `${Math.round((rim || 0) * 25)}|${runs.map((r) => `${r.pts.length}:${Math.round(r.half(8) * 50)}`)}`; if (s === sig) return; sig = s; if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; } if (!(rim > 0.05)) return;
    const pos = [], idx = []; runs.forEach((R, n) => { for (const side of [-1, 1]) { let first = true; for (let i = 0; i < R.pts.length - 1; i++) for (let k = 0; k < 4; k++) { const u = k / 4, a = R.pts[i], b = R.pts[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (-(b.z - a.z) / L) * side, nz = ((b.x - a.x) / L) * side, w = R.half(i) * (1 - u) + R.half(i + 1) * u, id = i * 4 + k, inn = Math.max(0, w * (1 - rim * (0.5 + 0.9 * soft(id * 0.37 + side * 71 + n * 13) + 0.12 * soft(id * 0.9 + side * 31)))), x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, y = a.y + (b.y - a.y) * u + R.up + 0.012, j = pos.length / 3;
      pos.push(x + nx * (w + 0.05), y, z + nz * (w + 0.05), x + nx * inn, y, z + nz * inn); if (!first) idx.push(...(side > 0 ? [j - 2, j, j - 1, j - 1, j, j + 1] : [j - 2, j - 1, j, j - 1, j + 1, j])); first = false; } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 2; scene.add(mesh); } };
}
// Follow a connected wet cross-section, stopping at the first bank higher than
// the water. A low hollow beyond a dry ridge is not part of this flood.
export function wetReach(x, z, y, dx, dz, limit, ground = heightAt) {
  if (ground(x, z) > y) return 0;
  const n = Math.max(1, Math.ceil(limit / 0.12));
  let low = 0;
  for (let i = 1; i <= n; i++) {
    let high = limit * i / n;
    if (ground(x + dx * high, z + dz * high) > y) {
      for (let k = 0; k < 7; k++) {
        const mid = (low + high) / 2;
        if (ground(x + dx * mid, z + dz * mid) <= y) low = mid;
        else high = mid;
      }
      return low;
    }
    low = high;
  }
  return limit;
}
export function floodSections(pts, half, ground = heightAt) {
  const samples = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.16));
    for (let k = 0; k < n; k++) {
      const u = k / n;
      samples.push({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, w: half(i) * (1 - u) + half(i + 1) * u });
    }
  }
  samples.push({ ...pts.at(-1), w: half(pts.length - 1) });
  return samples.map((p, i) => {
    const a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
    return { ...p, widths: [-1, 1].map(side => wetReach(p.x, p.z, p.y, nx * side, nz * side, p.w, ground)) };
  });
}
// Flood surfaces carry actual depth at each vertex, and taper to zero at
// their outer edges. The shared still-water shader fades the shallow water
// into the bank instead of painting opaque discs or white running-water lines.
function waterSurface(THREE, pos, depth, idx, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('depth', new THREE.Float32BufferAttribute(depth, 1));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}
export function floodWater(THREE, sections, material, ground = heightAt) {
  const pos = [], depth = [], idx = [], n = 12;
  for (let i = 0; i < sections.length; i++) {
    const p = sections[i], a = sections[Math.max(0, i-1)], b = sections[Math.min(sections.length-1, i+1)];
    const L = Math.hypot(b.x-a.x, b.z-a.z) || 1, nx = -(b.z-a.z)/L, nz = (b.x-a.x)/L;
    for (let k = 0; k <= n; k++) {
      const u = 2*k/n-1, w = p.widths[u < 0 ? 0 : 1], d = w*u, x = p.x+nx*d, z = p.z+nz*d;
      pos.push(x,p.y,z); depth.push(Math.min(p.y-ground(x,z), (1-Math.abs(u))*w*0.3));
      if (i < sections.length-1 && k < n) { const j = i*(n+1)+k; idx.push(j,j+1,j+n+1,j+1,j+n+2,j+n+1); }
    }
  }
  return waterSurface(THREE,pos,depth,idx,material);
}
export function marshWater(THREE, q, f, material, ground = heightAt) {
  const y = ground(q.x + q.r * 1.3, q.z) + 0.02 + 0.03 * f, r = q.r * (1 + 0.85 * f), n = 72, rings = 12;
  if (ground(q.x,q.z) > y) return null;
  const pos = [q.x,y,q.z], depth = [y-ground(q.x,q.z)], idx = [], phase = q.x*1.2+q.z*0.3;
  const reach = Array.from({ length:n },(_,i) => {
    const a = i*2*Math.PI/n, dx = Math.cos(a), dz = Math.sin(a);
    // A shallow lobe is irregular even if the neighbouring land is flat.
    const limit = r*(0.91+0.13*Math.sin(a*3+phase)+0.075*Math.sin(a*5-phase));
    return {dx,dz,w:wetReach(q.x,q.z,y,dx,dz,limit,ground)};
  });
  for (let j=1;j<=rings;j++) for (let i=0;i<n;i++) {
    const {dx,dz,w}=reach[i], u=j/rings, x=q.x+dx*w*u, z=q.z+dz*w*u, k=1+(j-1)*n+i, next=1+(j-1)*n+(i+1)%n;
    pos.push(x,y,z); depth.push(Math.min(y-ground(x,z),(1-u)*w*0.3));
    if (j===1) idx.push(0,next,k); else idx.push(k-n,next,k,k-n,next-n,next);
  }
  return waterSurface(THREE,pos,depth,idx,material);
}
export const streamHalf = (level) => (i) => (0.3 + 0.24 * level) * (0.85 + 0.2 * Math.sin(i * 1.7)) * Math.min(1, 0.76 + i / 12), brookHalf = (i) => 0.42 * (0.85 + 0.2 * Math.sin(i * 1.7)) * Math.min(1, 0.4 + i / 5);
// One continuous strip: shared vertex at the former source, matching width
// and elevation, with a continuous UV distance and no overlapping end caps.
export function connectedRiver(level){
  const upper=BROOKS[2], n=upper.length-1, offset=-.09+.12*level, half=streamHalf(level), meet=half(0);
  const pts=[...upper.slice(0,-1).map((p,i)=>({...p,y:p.y-.03+(offset+.03)*i/n})),...STREAM.map(p=>({...p,y:p.y+offset}))];
  const width=i=>{
    if(i>=n)return half(i-n);
    const normal=(.30+.10*level)*(.93+.08*Math.sin(i*.65));
    const u=Math.max(0,Math.min(1,(i-(n-9))/9));
    return normal+(meet-normal)*u*u*(3-2*u);
  };
  return {pts,width,join:n};
}
export function makeStream(THREE, scene) {
  let seed = 77; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const beds = []; let left = Infinity;
  // stones in the bed and along the edges
  { const n = 420, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), cs = [0x8f8d86, 0xa39d92, 0x75767a, 0xb9ae9c, 0x86796a];
    const bed = beds; for (let i = 0; i < n; i++) { const k = rand() * (STREAM.length - 4), a = STREAM[Math.floor(k)], b = STREAM[Math.floor(k) + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, o = (rand() - 0.5) * 1.5, x = a.x + (b.x - a.x) * (k % 1) - ((b.z - a.z) / L) * o, z = a.z + (b.z - a.z) * (k % 1) + ((b.x - a.x) / L) * o, s = 0.5 + rand() * rand() * 1.8;
      bed.push({ x, z, m: m.compose(new THREE.Vector3(x, heightAt(x, z) + 0.02, z), q.setFromEuler(e.set(rand(), rand() * 6, rand())), new THREE.Vector3(s, s * 0.6, s * (0.7 + rand() * 0.5))).clone(), c: cs[Math.floor(rand() * cs.length)] }); }
    const lie = nearestLast('stream', bed); beds.splice(0, beds.length, ...lie); lie.forEach((t, i) => { im.setMatrixAt(i, lieOn(t.m, 0.12)); im.setColorAt(i, col.set(t.c)); }); im.computeBoundingSphere(); scene.add(thins(im, 'stream', 'stones', 1, (n) => { left = n; })); }
  const tex = runs(THREE, rand);
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: 0.88, roughness: 0.16, metalness: 0.08 }), chMat = mat.clone(), mud = new THREE.MeshStandardMaterial({ color: 0x5d4a37, roughness: 1 });
  let water = null, sig = '', level = 0, dug = new THREE.Group(); scene.add(dug);
  // ---- after much melting: the water over the banks and the marsh spread, then silt where it was, then new growth (worker/src/water.js)
  const brown = waterMaterial(THREE, { shallow: 0x93876a, deep: 0x627466, clear: 0.24, wave: 0.08, foam: 0.035, thick: 0.92 }), bog = waterMaterial(THREE, { shallow: 0x8b9679, deep: 0x53695c, clear: 0.2, wave: 0.035, foam: 0, ice: 'marsh', thick: 0.88 }), silt = new THREE.MeshStandardMaterial({ color: 0x8c7454, transparent: true, opacity: 0.7, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  // spots on both banks and round the pools, always the same ones
  let a1 = 5081; const r1 = () => { a1 = (a1 * 16807) % 2147483647; return a1 / 2147483647; };
  const bank = () => { if (r1() < 0.65) { const k = 3 + r1() * (STREAM.length - 5), a = STREAM[Math.floor(k)], b = STREAM[Math.floor(k) + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, o = (r1() < 0.5 ? -1 : 1) * (0.55 + r1() * 1.1); return { x: a.x + (b.x - a.x) * (k % 1) - ((b.z - a.z) / L) * o, z: a.z + (b.z - a.z) * (k % 1) + ((b.x - a.x) / L) * o }; }
    const q = MARSH_POOLS[Math.floor(r1() * MARSH_POOLS.length)], an = r1() * 6.283, d = q.r * (0.95 + r1() * 0.8); return { x: q.x + Math.cos(an) * d, z: q.z + Math.sin(an) * d }; };
  const scatter = (geo, mat, n, size, lift) => { const im = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const p = bank(), [sx, sy] = size(r1); o.position.set(p.x, heightAt(p.x, p.z) + lift, p.z); o.rotation.set(0, r1() * 6.283, 0); o.scale.set(sx, sy, sx * (0.6 + r1() * 0.6)); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.count = 0; im.frustumCulled = false; scene.add(im); return im; };
  const flat = new THREE.CircleGeometry(1, 9); flat.rotateX(-Math.PI / 2); const blade = new THREE.ConeGeometry(0.5, 1, 4); blade.translate(0, 0.5, 0);
  const skins = scatter(flat, silt, 380, (r) => [0.14 + r() * 0.36, 1], 0.015), shoots = scatter(blade, new THREE.MeshStandardMaterial({ color: 0x8fce4a, roughness: 0.8 }), 900, (r) => [0.05 + r() * 0.05, 0.09 + r() * 0.16], 0), blooms = scatter(new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: 0xf6e27a, roughness: 0.7 }), 140, (r) => [0.05 + r() * 0.05, 0.06], 0.14);
  // the water slows in the marsh and drops most of what it carries there: thicker, wider, and longer in going
  const deepSilt = new THREE.InstancedMesh(flat, silt, 520);
  { const o = new THREE.Object3D(); for (let i = 0; i < 520; i++) { const q = MARSH_POOLS[i % MARSH_POOLS.length], an = r1() * 6.283, far = q.r * (0.9 + r1() * r1() * 1.5), x = q.x + Math.cos(an) * far, z = q.z + Math.sin(an) * far, s = 0.25 + r1() * 0.5; o.position.set(x, heightAt(x, z) + 0.018 + r1() * 0.006, z); o.rotation.set(0, r1() * 6.283, 0); o.scale.set(s, 1, s * (0.6 + r1() * 0.6)); o.updateMatrix(); deepSilt.setMatrixAt(i, o.matrix); } deepSilt.count = 0; deepSilt.frustumCulled = false; scene.add(deepSilt); }
  let spread = null, was = '';
  const after = (S, now) => {
    const f = (S && S.flood) || 0, age = S && S.silt ? (now - S.silt) / 86400_000 : 9, mud = f > 0.05 ? 0 : Math.max(0, Math.min(1, (6 - age) / 3)), thick = f > 0.05 ? 0 : Math.max(0, Math.min(1, (10 - age) / 5)), up = f > 0.2 ? 0 : (S && S.flush) || 0, sig2 = `${Math.round(f * 10)}|${Math.round(mud * 10)}|${Math.round(thick * 10)}|${Math.round(up * 10)}`;
    if (sig2 === was) return; was = sig2; skins.count = Math.round(380 * mud); deepSilt.count = Math.round(520 * thick); shoots.count = Math.round(900 * up); blooms.count = Math.round(140 * Math.max(0, up - 0.3) / 0.7);
    if (spread) { scene.remove(spread); spread.traverse((o) => o.geometry && o.geometry.dispose()); spread = null; } if (!(f > 0.05)) return;
    spread = new THREE.Group();
    const sections = floodSections(STREAM.map((p) => ({ x: p.x, y: p.y - 0.01 + 0.14 * f, z: p.z })), (i) => streamHalf(1)(i) * (1 + 2.4 * f));
    spread.add(floodWater(THREE, sections, brown));
    for (const q of MARSH_POOLS) { const o = marshWater(THREE, q, f, bog); if (o) spread.add(o); }
    scene.add(spread);
  };
  return {
    after,
    get level() { return level; },
    spots: () => beds.slice(0, left).filter((_, i) => i % 3 === 0).map((b) => ({ id: 'plant:cobbles@stream', x: b.x, y: heightAt(b.x, b.z), z: b.z, h: 0.05, r: 0.16 })), // for pointing at them
    set(flow, channels) {
      const s = `${Math.round((flow || 0) * 20)}|${JSON.stringify(channels || [])}`; if (s === sig) return; sig = s; level = flow || 0;
      if (water) { scene.remove(water); water.geometry.dispose(); water = null; }
      if (level > 0.02) { const river=connectedRiver(level); water = strip(THREE, river.pts, river.width, mat); scene.add(water); }
      dug.clear();
      for (const ch of channels || []) { const p = (ch.pts || []).map((q) => ({ x: q.x, y: heightAt(q.x, q.z) + 0.025, z: q.z })); if (p.length < 2) continue; dug.add(strip(THREE, p, 0.24, mud)); const wet = p.slice(0, Math.max(0, ch.wet || 0)); if (wet.length > 1) dug.add(strip(THREE, wet.map((q) => ({ ...q, y: q.y + 0.02 })), 0.15, chMat)); }
    },
    update(t, at) { tex.offset.y = (t * (0.28 + 0.5 * level + (spread ? 0.5 : 0))) % 1; return level > 0.02 ? Math.max(0, 1 - Math.max(0, Math.min(streamAt(at.x, at.z).d, brookAt(at.x,at.z).n===2?brookAt(at.x,at.z).d:99) - 1) / 8) * (0.35 + 0.65 * level) : 0; },
  };
}
