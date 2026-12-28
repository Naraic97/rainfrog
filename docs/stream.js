// The stream: its stony bed, and the water when there is any. How much there is comes from the real rain (worker/src/water.js).
// Channels he has dug are drawn here too. The frog cannot change this file.
import { nearestLast, thins } from './thinned.js?v=20261221zzzzzzzzzzzzq';
import { STREAM, streamAt, heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzq';
import { lieOn } from './resting.js?v=20261221zzzzzzzzzzzzq';
export function streamTint(c, x, z) { if (x > 6 || z < -6) return; const d = streamAt(x, z).d; if (d < 1.5) { const k = Math.min(1, (1.5 - d) / 0.9) * 0.8, s = d < 0.6; c.r += ((s ? 0.92 : 0.8) - c.r) * k; c.g += ((s ? 0.78 : 0.88) - c.g) * k; c.b += ((s ? 0.78 : 0.6) - c.b) * k; } }
// a flat strip along some points: [{ x, y, z }], so wide
export function strip(THREE, pts, w, material) {
  const pos = [], uv = [], idx = []; let run = 0;
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L, ww = typeof w === 'function' ? w(i) : w; if (i) run += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
    for (const s of [-1, 1]) { pos.push(p.x + nx * ww * s, p.y, p.z + nz * ww * s); uv.push(s < 0 ? 0 : 1, -run / 2.4); } if (i < pts.length - 1) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material); material.side = THREE.DoubleSide; return m;
}
// running water, seen from above
export function runs(THREE, rand) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#7fb4c0'; g.fillRect(0, 0, 64, 256);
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
export const streamHalf = (level) => (i) => (0.3 + 0.24 * level) * (0.85 + 0.2 * Math.sin(i * 1.7)) * Math.min(1, 0.35 + i / 5), brookHalf = (i) => 0.42 * (0.85 + 0.2 * Math.sin(i * 1.7)) * Math.min(1, 0.4 + i / 5);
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
  return {
    get level() { return level; },
    spots: () => beds.slice(0, left).filter((_, i) => i % 3 === 0).map((b) => ({ id: 'plant:cobbles@stream', x: b.x, y: heightAt(b.x, b.z), z: b.z, h: 0.05, r: 0.16 })), // for pointing at them
    set(flow, channels) {
      const s = `${Math.round((flow || 0) * 20)}|${JSON.stringify(channels || [])}`; if (s === sig) return; sig = s; level = flow || 0;
      if (water) { scene.remove(water); water.geometry.dispose(); water = null; }
      if (level > 0.02) { water = strip(THREE, STREAM.map((p) => ({ x: p.x, y: p.y - 0.09 + 0.12 * level, z: p.z })), streamHalf(level), mat); scene.add(water); }
      dug.clear();
      for (const ch of channels || []) { const p = (ch.pts || []).map((q) => ({ x: q.x, y: heightAt(q.x, q.z) + 0.025, z: q.z })); if (p.length < 2) continue; dug.add(strip(THREE, p, 0.24, mud)); const wet = p.slice(0, Math.max(0, ch.wet || 0)); if (wet.length > 1) dug.add(strip(THREE, wet.map((q) => ({ ...q, y: q.y + 0.02 })), 0.15, chMat)); }
    },
    update(t, at) { tex.offset.y = (t * (0.28 + 0.5 * level)) % 1; return level > 0.02 ? Math.max(0, 1 - Math.max(0, streamAt(at.x, at.z).d - 1) / 8) * (0.35 + 0.65 * level) : 0; },
  };
}
