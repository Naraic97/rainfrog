// The land over the water, and what he goes there on. From home there is nothing to be seen of it, but for a low grey line on a few very clear days. The rest is only
// built when somebody comes near it. Fixed scenery from fixed numbers, drawn in batches. The frog cannot change this file.
import { K } from './widen.js?v=20261221zzzzzzzzzzzzl';
import { nearestLast, thins } from './thinned.js?v=20261221zzzzzzzzzzzzl';
import { boulder, foliage } from './handmade.js?v=20261221zzzzzzzzzzzzl';
import { windy } from './breeze.js?v=20261221zzzzzzzzzzzzl';
import { ISLE, PLACES, farClear } from './life.js?v=20261221zzzzzzzzzzzzl';
import { addSolids } from './solid.js?v=20261221zzzzzzzzzzzzl';
import { waterDisc, waterMaterial } from './water.js?v=20261221zzzzzzzzzzzzl';
import { heightAt, SEA_Y, seaAt, CONE, HOT_POOLS, COLD_POOL, FAR_HOLE } from './terrain.js?v=20261221zzzzzzzzzzzzl';
import { lieOn, reachOf, givesWay } from './resting.js?v=20261221zzzzzzzzzzzzl';
const P = PLACES, near = (x, z, p) => Math.hypot(x - p.x, z - p.z), ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const dice = (s) => { let a = s; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// the cave opens toward the middle of the land and the pools
export const HOLLOW = { x: P.hollow.x, z: P.hollow.z, r: 2.25, open: Math.atan2(ISLE.z + 3 - P.hollow.z, ISLE.x - P.hollow.x) };

function groundOf(THREE) {
  const S = 36, g = new THREE.PlaneGeometry(S, S, 190, 190); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 4), c = new THREE.Color(), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + ISLE.x, z = p.getZ(i) + ISLE.z; p.setXYZ(i, x, heightAt(x, z), z); }
  g.computeVertexNormals(); const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = p.getY(i), slope = 1 - n.getY(i), wob = Math.sin(x * 2.3 + z * 1.1) * 0.5 + Math.sin(x * 0.9 - z * 2.7) * 0.5, mix = (hex, k) => { if (k > 0) c.lerp(t.set(hex), Math.min(1, k)); };
    c.set(0x3a383b); mix(0x4b4744, 0.5 + wob * 0.4); // cinders
    const gr = near(x, z, P.grove); mix(0x5d7a42, 0.95 * (1 - ease(4.6, 7.2, gr + wob * 0.7))); mix(0x4c6b3c, 0.5 * (1 - ease(1, 5, gr)));
    mix(0x53663f, 0.55 * ease(0.45, 0.9, Math.sin(x * 0.8 + 2) * Math.cos(z * 0.75) + wob * 0.2) * (h < 0.6 && h > 0 ? 1 : 0)); // moss, here and there
    const up = ease(0.5, 1.1, h); mix(0x4a3a37, up * 0.8); mix(0x7a3f30, up * ease(0.2, 0.9, Math.sin(h * 5.2 + wob * 0.8)) * 0.65); const c0 = near(x, z, CONE); mix(0xc8b23f, 0.75 * (1 - ease(1.0, 2.1, c0 + wob * 0.35))); mix(0x211d20, 0.9 * (1 - ease(0.4, 1.1, c0)));
    for (const q of HOT_POOLS) { const d = near(x, z, q) - q.r + wob * 0.1; mix(0xd9d2c0, 0.85 * (1 - ease(0.55, 1.25, d))); mix(0xd8a03c, 0.95 * (1 - ease(0.25, 0.6, d))); mix(0xb65a34, 0.9 * (1 - ease(0.02, 0.28, d))); mix(0x5fb0ad, 0.95 * (1 - ease(-q.r * 0.7, -0.1, d))); }
    { const d = near(x, z, { x: P.springs.x + 0.4, z: P.springs.z - 0.4 }); mix(wob > 0.25 ? 0xc06a4a : wob > -0.2 ? 0xd0b566 : 0xcfc6b8, 0.5 * (1 - ease(2.6, 4.3, d)) * (h > 0 ? 1 : 0)); }
    mix(0x26252a, 0.9 * (1 - ease(-0.05, 0.12, h - 0.0)) * (gr > 3 && near(x, z, P.springs) > 4.5 ? 1 : 0)); if (h < SEA_Y + 0.08 && gr > 3) c.multiplyScalar(0.75); // wet black sand
    if (slope > 0.12 && h > 0.2) c.multiplyScalar(1 - Math.min(0.25, (slope - 0.12) * 0.7));
    const k = 0.94 + 0.12 * Math.abs(Math.sin(x * 13.7 + z * 7.3) * Math.sin(z * 17.1 - x * 5.9)); col.set([c.r * k, c.g * k, c.b * k, 1 - ease(14.2, 17.4, near(x, z, ISLE))], i * 4); // out under the sea it goes from sight before it ends
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 4)); const out = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95, transparent: true })); out.renderOrder = -5; return out;
}

// steam: soft round puffs that come up, spread and are gone
function steamOf(THREE, scene, from) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.45, 'rgba(255,255,255,0.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv), puffs = from.flatMap((f, k) => Array.from({ length: f.n }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false })); scene.add(s); return { s, f, u0: i / f.n + k * 0.137, a: i * 2.4 + k }; }));
  return (t, day, wind) => { for (const q of puffs) { const u = (t * q.f.v + q.u0) % 1, r = q.f.r * 0.6; q.s.position.set(q.f.x + Math.cos(q.a) * r + wind * u * u * 1.6 + Math.sin(t * 0.5 + q.a) * 0.12 * u, q.f.y + u * q.f.h, q.f.z + Math.sin(q.a) * r + wind * u * u * 0.5); q.s.scale.setScalar(q.f.s * (0.45 + 1.25 * u)); q.s.material.opacity = q.f.o * Math.sin(Math.PI * Math.min(1, u * 1.05)) * (0.45 + 0.55 * day); } };
}

function build(THREE, scene, sky) {
  const rand = dice(7919), G = new THREE.Group(), std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 1, ...o }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color(), pick = (l) => l[Math.floor(rand() * l.length)];
  scene.add(G);
  const batch = (geo, mat, list) => { if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((t, i) => { m.compose(v.set(t.x, t.y, t.z), q.setFromEuler(e.set(t.rx || 0, t.ry || 0, t.rz || 0, 'YXZ')), s.set(t.sx, t.sy ?? t.sx, t.sz ?? t.sx)); im.setMatrixAt(i, lieOn(m, reachOf(geo, t.sx, t.sz ?? t.sx), givesWay(geo, t.sx, t.sy ?? t.sx))); if (t.c !== undefined) im.setColorAt(i, col.set(t.c)); }); im.computeBoundingSphere(); G.add(im); return im; };
  const ring = (n, p, r0, r1, f) => { const out = []; for (let i = 0; i < n; i++) { const a = rand() * 6.283, r = Math.sqrt(r0 * r0 + rand() * (r1 * r1 - r0 * r0)), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, t = HOT_POOLS.some((w) => near(x, z, w) < w.r + 0.4) ? null : f(x, z, heightAt(x, z), r); if (t) out.push(...[].concat(t)); } return out; };
  const clear = (x, z, pad = 1.5) => near(x, z, FAR_HOLE) > 1.6 && Object.values(P).every((p) => !p.isle || near(x, z, p) > pad) && HOT_POOLS.every((h) => near(x, z, h) > h.r + 0.45) && near(x, z, COLD_POOL) > COLD_POOL.r + 0.4 && near(x, z, HOLLOW) > 2.9;
  G.add(groundOf(THREE));
  // ---- the sea on this side ----
  const sea = new THREE.Mesh(waterDisc(THREE, ISLE.x, ISLE.z, SEA_Y, 9, 90, (x, z) => heightAt(x, z) - 0.9 * ease(15.5, 23, Math.hypot(x - ISLE.x, z - ISLE.z)), 200, 90), waterMaterial(THREE, { sky, shallow: 0x7fc6c0, deep: 0x4f8ea0, clear: 0.5, wave: 0.3, scale: 2.4, foam: 0.75, tide: true })); G.userData.sea = sea; sea.position.set(ISLE.x, SEA_Y, ISLE.z); G.add(sea);
  // for pointing at what lies about: where each is, and the place it is counted in. Gives back what to tell when some have been taken
  const odd = [], lies = (id, place, h, r, list, more = {}) => { const mine = list.map((t, i) => ({ id: `plant:${id}@${place}`, x: t.x, y: t.y, z: t.z, h, r: r * (t.sx || 1), i, ...more })); odd.push(...mine); return (n) => { for (const p of mine) p.gone = p.i >= n; }; };
  // ---- the pools ----
  const hotM = waterMaterial(THREE, { sky, shallow: 0xd98f45, deep: 0x2fa3c0, clear: 0.3, wave: 0.06, foam: 0.15 }), coldM = waterMaterial(THREE, { sky, shallow: 0x9cc9b4, deep: 0x3f7f86, clear: 0.3, wave: 0.05, foam: 0 });
  for (const [p, mat] of [...HOT_POOLS.map((h) => [h, hotM]), [COLD_POOL, coldM]]) { const w = new THREE.Mesh(waterDisc(THREE, p.x, p.z, 0.04, 0, p.r + 0.35, heightAt, 48, 9), mat); w.position.set(p.x, 0.04, p.z); G.add(w); lies(p === COLD_POOL ? 'coldspring' : 'hotpool', p === COLD_POOL ? 'grove' : 'springs', 0.02, p.r * 0.95, [{ x: p.x, y: 0.04, z: p.z }]); }
  // ---- stones ----
  const dark = [0x2d2b2f, 0x3a373a, 0x454145, 0x4d4743], stone = boulder(THREE, 0.42, 21), vc = { vertexColors: true }, list = [];
  for (let i = 0; i < 150; i++) { const a = rand() * 6.283, r = 3 + rand() * 11.5, x = ISLE.x + Math.cos(a) * r, z = ISLE.z + Math.sin(a) * r, h = heightAt(x, z), k = 0.25 + rand() * rand() * 1.1; if (h < -0.5 || !clear(x, z, 1.7) || near(x, z, P.blackshore) < 3) continue; list.push({ x, y: h + 0.1 * k, z, sx: k * (1 + rand() * 0.5), sy: k * (0.6 + rand() * 0.6), sz: k, rx: rand() * 0.6, ry: rand() * 6, rz: rand() * 0.5, c: h > 1.2 ? pick([0x5a3a33, 0x4a3a37, 0x6b4438]) : pick(dark) }); }
  batch(stone, std(0xffffff, vc), list);
  // black glass: broken faces, each catching the light by itself
  const shard = new THREE.IcosahedronGeometry(0.2, 0), glass = std(0xffffff, { roughness: 0.08, metalness: 0.35, flatShading: true });
  const lump = (x, z, k) => ({ x, y: heightAt(x, z) + 0.06 * k, z, sx: k * (0.7 + rand() * 0.9), sy: k * (0.6 + rand() * 0.7), sz: k * (0.6 + rand() * 0.6), rx: rand() * 3, ry: rand() * 6, rz: rand() * 3, c: pick([0x141319, 0x1b1922, 0x211d26, 0x17191f]) });
  const shards = nearestLast('blackshore', ring(46, P.blackshore, 1.2, 5.6, (x, z, h) => (h < -0.5 ? null : lump(x, z, 0.35 + rand() * rand() * 1.9)))); thins(batch(shard, glass, shards), 'blackshore', 'glass', 1, lies('blackglass', 'blackshore', 0.05, 0.2, shards));
  const loose = [...ring(34, CONE, 2.6, 6.6, (x, z) => (clear(x, z, 1.3) ? lump(x, z, 0.4 + rand() * 1.4) : null)), ...ring(16, HOLLOW, 3, 4.6, (x, z, h) => (h < 0 ? null : lump(x, z, 0.4 + rand())))]; batch(shard, glass, loose); lies('blackglass', 'elsewhere', 0.05, 0.2, loose);
  // grey stones full of holes, along the tide line, and small dark pebbles under everything
  const peb = new THREE.IcosahedronGeometry(0.13, 1);
  batch(peb, std(0xffffff), ring(700, ISLE, 10.4, 14.2, (x, z, h) => (h > 0.12 || h < -0.5 ? null : { x, y: h + 0.02, z, sx: 0.35 + rand() * 0.8, sy: 0.3 + rand() * 0.3, sz: 0.4 + rand() * 0.6, ry: rand() * 6, c: rand() < 0.2 ? pick([0xb1afa7, 0xc2c0b8, 0x9d9b95]) : pick([0x2b2a2e, 0x38363a, 0x1f1e22, 0x4a4548]) })));
  const pum = ring(26, P.blackshore, 0.8, 5.2, (x, z, h) => (h > 0.1 || h < -0.4 ? null : { x, y: h + 0.05, z, sx: 1.1 + rand() * 1.2, sy: 0.9 + rand() * 0.6, sz: 1 + rand(), rx: rand(), ry: rand() * 6, c: pick([0xb4b2aa, 0xc6c4bc, 0xa6a49d]) })), light = nearestLast('blackshore', pum); thins(batch(peb, std(0xffffff), light), 'blackshore', 'pumice', 1, lies('pumice', 'blackshore', 0.05, 0.13, light));
  thins(batch(new THREE.SphereGeometry(0.016, 5, 4), std(0x55534f), light.flatMap((t) => Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, b = 0.25 + (i / 9) * 1.1, r = 0.125; return { x: t.x + Math.cos(a) * Math.sin(b) * r * t.sx, y: t.y + Math.cos(b) * r * t.sy, z: t.z + Math.sin(a) * Math.sin(b) * r * t.sz, sx: 1 }; }))), 'blackshore', 'pumice', 9);
  // columns of rock, six-sided, standing together where the north-east side breaks off into the sea
  { const six = new THREE.CylinderGeometry(0.34, 0.34, 1, 6), l = []; for (let i = 0; i < 9; i++) for (let k = 0; k < 4; k++) { const a = -0.98 + i * 0.075 + (k % 2) * 0.037, r = 11.4 + k * 0.56, x = ISLE.x + Math.cos(a) * r, z = ISLE.z + Math.sin(a) * r, h = 0.5 + 1.5 * Math.exp(-(((i - 4) / 2.8) ** 2)) * (0.55 + rand() * 0.6) * (1 - k * 0.12); l.push({ x, y: heightAt(x, z) + h / 2 - 0.1, z, sx: 1, sy: h, sz: 1, ry: 0.3, c: pick([0x3c3b41, 0x47454b, 0x34333a, 0x504d50]) }); } batch(six, std(0xffffff, { flatShading: true }), l); for (const t of l) lies('columns', 'isle', t.sy, 0.34, [{ ...t, y: t.y - t.sy / 2 }]); }
  // heavy stones with a green skin, round the rim
  { const heavy = [], skin = []; for (let i = 0; i < 9; i++) { const a = 0.5 + i * 0.69, r = 1.95 + (i % 3) * 0.42, x = CONE.x + Math.cos(a) * r, z = CONE.z + Math.sin(a) * r, k = 0.55 + (i % 4) * 0.14; if (near(x, z, P.vents) < 1.0) continue; const y = heightAt(x, z) + 0.1 * k; heavy.push({ x, y, z, sx: k * 1.15, sy: k, sz: k, ry: i, c: 0x57504e }); for (let j = 0; j < 11; j++) { const b = j * 2.4, u = 0.15 + (j / 11) * 1.15, R = 0.4 * k; skin.push({ x: x + Math.cos(b) * Math.sin(u) * R * 1.02, y: y + Math.cos(u) * R * 0.8, z: z + Math.sin(b) * Math.sin(u) * R * 0.98, sx: k * (0.55 + rand() * 0.6), sy: k * 0.42, sz: k * (0.5 + rand() * 0.6), rx: Math.sin(b) * u, rz: -Math.cos(b) * u, c: pick([0x3fae84, 0x2f9a8c, 0x58bf8e, 0x2c8fa0]) }); } } batch(stone, std(0xffffff, vc), heavy); lies('greenstone', 'vents', 0.1, 0.42, heavy); batch(new THREE.IcosahedronGeometry(0.17, 1), std(0xffffff, { roughness: 0.6 }), skin); }
  const yellow = ring(120, CONE, 0.9, 1.9, (x, z, h) => ({ x, y: h + 0.02, z, sx: 0.6 + rand() * 1.2, sy: 0.6 + rand() * 1.8, rx: rand(), ry: rand() * 6, c: pick([0xe5cf3e, 0xf0e06a, 0xcdb02f]) })); batch(new THREE.OctahedronGeometry(0.05, 0), std(0xffffff, { flatShading: true, roughness: 0.4 }), yellow); lies('sulphur', 'vents', 0.05, 0.08, yellow);
  // ---- the grove ----
  const joints = 9, prof = []; for (let i = 0; i <= joints; i++) { const y = i / joints, r = 0.062 * (1 - y * 0.55); prof.push([r * 0.94, y - 0.006], [r * 1.22, y], [r * 0.94, y + 0.008]); if (i < joints) prof.push([r * 0.97, y + 0.055]); }
  const caneG = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(Math.max(0.004, r), Math.max(0, y))), 9), canes = [], C = P.grove;
  for (let i = 0; i < 130 && canes.length < 58; i++) { const a = rand() * 6.283, r = 1.9 + Math.sqrt(rand()) * 3.4, x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r; if (Math.cos(a - Math.atan2(ISLE.z - C.z, ISLE.x - C.x)) > 0.72 || near(x, z, COLD_POOL) < 1.15 || heightAt(x, z) < 0 || canes.some((k) => near(x, z, k) < 0.24)) continue; canes.push({ x, y: heightAt(x, z) - 0.03, z, sx: 0.8 + rand() * 0.75, sy: 2.7 + rand() * 2.1, rx: (rand() - 0.5) * 0.16, ry: rand() * 6, rz: (rand() - 0.5) * 0.16, c: pick([0x7fa04a, 0x8fae52, 0x6d9142, 0xa9ab55, 0xb8b160]) }); }
  for (const k of canes) k.sz = k.sx; canes.splice(0, canes.length, ...nearestLast('grove', canes)); thins(batch(caneG, std(0xffffff, { roughness: 0.45 }), canes), 'grove', 'canes', 1, (n) => canes.forEach((k, i) => { k.gone = i >= n; }));
  const leaf = new THREE.PlaneGeometry(0.1, 0.62, 1, 3); leaf.translate(0, -0.31, 0); { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const u = -p.getY(i) / 0.62; p.setX(i, p.getX(i) * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1))); p.setZ(i, -u * u * 0.12); } leaf.computeVertexNormals(); }
  const top = (k, u) => { v.set(0, k.sy * u, 0).applyQuaternion(q.setFromEuler(e.set(k.rx, k.ry, k.rz, 'YXZ'))); return { x: k.x + v.x, y: k.y + v.y, z: k.z + v.z }; };
  thins(batch(leaf, windy(std(0xffffff, { side: THREE.DoubleSide }), { hang: 0.4 }), canes.flatMap((k) => Array.from({ length: 17 }, (_, i) => { const t = top(k, 0.5 + (i / 17) * 0.5); return { ...t, sx: 1 + rand() * 0.7, sy: 0.8 + rand() * 0.7, ry: rand() * 6.283, rx: -0.5 - rand() * 0.9, c: pick([0x6f9a3f, 0x86ad4c, 0x5c8638, 0x9dba5a]) }; }))), 'grove', 'canes', 17);
  // gourds on their vines, over the ground and up the canes
  const gp = [[0.001, 0], [0.13, 0.02], [0.215, 0.1], [0.225, 0.19], [0.17, 0.28], [0.1, 0.345], [0.095, 0.39], [0.11, 0.44], [0.075, 0.5], [0.022, 0.525], [0.018, 0.6], [0.001, 0.61]], gourd = new THREE.LatheGeometry(gp.map(([r, y]) => new THREE.Vector2(r, y)), 16), gs = [], vl = [], vineM = std(0x5b7a35);
  for (let i = 0; i < 6; i++) { const a = 0.75 + i * 0.36 + (i > 2 ? 0.5 : 0), pts = []; for (let k = 0; k < 7; k++) { const r = 1.7 + k * 0.42, b = a + Math.sin(k * 1.3 + i) * 0.17, x = C.x + Math.cos(b) * r, z = C.z + Math.sin(b) * r; pts.push(new THREE.Vector3(x, heightAt(x, z) + 0.05 + 0.05 * Math.sin(k * 2), z)); } G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.022, 5), vineM));
    for (let k = 0; k < 7; k++) for (let j = 0; j < 2; j++) vl.push({ x: pts[k].x + (rand() - 0.5) * 0.4, y: pts[k].y + 0.1 + rand() * 0.08, z: pts[k].z + (rand() - 0.5) * 0.4, sx: 0.8 + rand() * 0.6, rx: (rand() - 0.5) * 0.6, ry: rand() * 6, rz: (rand() - 0.5) * 0.6, c: pick([0x6d9a45, 0x7fae50, 0x5d8a3c]) });
    for (const k of [2, 4, 6]) if (rand() < 0.85) { const t = pts[k]; gs.push({ x: t.x + 0.16, y: heightAt(t.x + 0.16, t.z + 0.1) + (i % 2 ? 0.2 : 0), z: t.z + 0.1, sx: 0.8 + rand() * 0.55, rz: i % 2 ? 1.35 : (rand() - 0.5) * 0.3, ry: rand() * 6, c: pick([0xa9793b, 0x8fa650, 0xc49a55, 0xb98a45, 0x9db35c]) }); } }
  const vleaf = new THREE.CircleGeometry(0.17, 7); vleaf.rotateX(-Math.PI / 2); batch(vleaf, std(0xffffff, { side: THREE.DoubleSide }), vl); for (const k of gs) { k.sy = k.sx; k.sz = k.sx; } batch(gourd, std(0xffffff, { roughness: 0.5 }), gs);
  // the low tree with the knobbly orange fruit
  { const x = C.x + 2.5, z = C.z + 0.5, y = heightAt(x, z), T = new THREE.Group(); T.position.set(x, y, z); const bark = std(0x7b6552), path = (a) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a.map((t) => new THREE.Vector3(...t))), 12, a.r || 0.09, 7), bark), a1 = [[0, -0.1, 0], [0.08, 0.5, 0.03], [-0.05, 1.0, 0]], a2 = [[-0.02, 0.85, 0], [0.4, 1.2, 0.2], [0.7, 1.5, 0.25]], a3 = [[-0.04, 0.9, 0], [-0.45, 1.3, -0.15], [-0.7, 1.55, -0.2]]; a1.r = 0.13; a2.r = 0.06; a3.r = 0.06; T.add(path(a1), path(a2), path(a3)); G.add(T);
    const f = foliage(THREE, 0.62, 5), fm = std(0xffffff, vc), crown = [[0, 1.75, 0, 0.95], [0.75, 1.65, 0.25, 0.8], [-0.72, 1.7, -0.2, 0.82], [0.1, 1.65, -0.62, 0.7], [0.05, 1.6, 0.62, 0.72]]; batch(f, windy(fm, { hang: 0.12 }), crown.map(([cx, cy, cz, k], i) => ({ x: x + cx, y: y + cy, z: z + cz, sx: k * 1.1, sy: k * 0.72, sz: k * 1.05, ry: i, c: pick([0x4f8f55, 0x5a9a58, 0x46844f]) })));
    const fr = [], kn = []; for (let i = 0; i < 17; i++) { const [cx, cy, cz, k] = crown[i % 5], a = i * 2.4, F = { x: x + cx + Math.cos(a) * 0.52 * k, y: y + cy - 0.28 * k - (i % 3) * 0.05, z: z + cz + Math.sin(a) * 0.52 * k }; if (i > 13) { F.x = x + Math.cos(a) * 0.9; F.z = z + Math.sin(a) * 0.9; F.y = heightAt(F.x, F.z) + 0.1; } fr.push({ ...F, sx: 1, sy: 1.15, sz: 1 }); for (let j = 0; j < 14; j++) { const b = j * 2.4, u = Math.acos(1 - (2 * (j + 0.5)) / 14); kn.push({ x: F.x + Math.cos(b) * Math.sin(u) * 0.115, y: F.y + Math.cos(u) * 0.13, z: F.z + Math.sin(b) * Math.sin(u) * 0.115, sx: 1 }); } } batch(new THREE.SphereGeometry(0.115, 12, 9), std(0xe8892b, { roughness: 0.6 }), fr); batch(new THREE.SphereGeometry(0.024, 6, 5), std(0xf4a944, { roughness: 0.6 }), kn); }
  // low red and green things that hold on between the stones
  { const blade = new THREE.ConeGeometry(0.035, 0.3, 4); blade.translate(0, 0.15, 0); batch(blade, std(0xffffff), ring(130, ISLE, 2, 12.5, (x, z, h) => (h < 0.02 || h > 1.1 || !clear(x, z, 1.4) || near(x, z, CONE) < 4.6 ? null : Array.from({ length: 9 }, (_, k) => ({ x, y: h, z, sx: 1, sy: 0.6 + rand() * 0.7, ry: k * 0.7, rx: 0.35 + (k % 3) * 0.33, c: pick([0x7d8f45, 0x9a5a3c, 0x8f4a3a, 0x6c8546]) }))))); }
  // ---- the red towers: earth carried up a mouthful at a time, ribbed and knobbly, and one old one broken open ----
  const T0 = P.mounds, outA = Math.atan2(T0.z - ISLE.z, T0.x - ISLE.x), trails = [];
  {
    // where the outside of one is, at a height and an angle
    const skin = (seed, a, y) => { const rib = 1 + 0.2 * (1 - y) * Math.sin(a * 5 + seed + y * 2) + 0.09 * Math.sin(a * 11 + y * 13 + seed) + 0.05 * Math.sin(y * 31 + a * 3), r = 0.46 * Math.pow(Math.max(0, 1 - y), 0.62) * rib + 0.12 * Math.pow(1 - y, 6); return [Math.cos(a) * r + 0.07 * Math.sin(y * 3 + seed), Math.sin(a) * r + 0.05 * Math.sin(y * 4 + seed * 2)]; };
    // cut: how much of it is left standing (1 is all of it). Its foot is at 0 and it is one high and about one wide
    const tower = (seed, cut = 1) => {
      const g = new THREE.CylinderGeometry(1, 1, 1, 30, 26, true), p = g.attributes.position, c = new Float32Array(p.count * 3), k0 = new THREE.Color(), k1 = new THREE.Color(0x6e3a26);
      for (let i = 0; i < p.count; i++) {
        const u = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), y = u * cut * (cut < 1 ? 1 - 0.22 * u * (1 + Math.sin(a * 2 + seed)) * 0.5 - 0.05 * u * Math.sin(a * 7) : 1);
        const [x, z] = skin(seed, a, y); p.setXYZ(i, x, y, z); k0.set(0xa85c3a).lerp(k1, 0.5 + 0.5 * Math.sin(a * 11 + y * 13 + seed)).multiplyScalar(0.82 + 0.25 * y); c.set([k0.r, k0.g, k0.b], i * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
    };
    const mudM = std(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), holes = [], crumbs = [], pos = (a, r) => ({ x: T0.x + Math.cos(outA + a) * r, z: T0.z + Math.sin(outA + a) * r });
    // the angles are counted from the way that looks out to sea, so the side he comes from is left open
    const towers = [[0.1, 2.2, 2.7, 1.5, 1], [1.05, 2.5, 1.9, 1.25, 1], [-0.85, 2.35, 1.5, 1.05, 1], [1.95, 2.1, 0.8, 0.7, 1], [-1.75, 2.0, 1.75, 1.3, 0.5]].map(([a, r, h, w, cut], i) => {
      const q0 = pos(a, r), y = heightAt(q0.x, q0.z) - 0.06, o = new THREE.Mesh(tower(i * 1.7 + 1, cut), mudM); o.position.set(q0.x, y, q0.z); o.scale.set(w, h, w); o.rotation.y = i * 1.3; o.castShadow = true; G.add(o);
      if (cut === 1) for (let k = 0; k < 9; k++) { const u = 0.18 + ((k * 0.37) % 0.6), [sx, sz] = skin(i * 1.7 + 1, k * 2.4, u), C = Math.cos(i * 1.3), S = Math.sin(i * 1.3), d = 0.028 + rand() * 0.018, f = w - (d * 0.55) / Math.hypot(sx, sz); holes.push({ x: q0.x + (sx * C + sz * S) * f, y: y + u * h, z: q0.z + (sz * C - sx * S) * f, sx: d }); }
      else { // the rooms inside the old one, and what has come off it
        for (let k = 0; k < 14; k++) { const b = k * 2.4, rr = Math.sqrt(k / 14) * 0.3 * w; holes.push({ x: q0.x + Math.cos(b) * rr, y: y + h * cut * 0.66, z: q0.z + Math.sin(b) * rr, sx: 0.05 + rand() * 0.04, sy: 0.05 }); }
        const floor = new THREE.Mesh(new THREE.CircleGeometry(0.4 * w, 20), std(0x7a4229)); floor.rotation.x = -Math.PI / 2; floor.position.set(q0.x, y + h * cut * 0.66, q0.z); G.add(floor);
        for (let k = 0; k < 34; k++) { const b = rand() * 6.283, rr = 0.55 + rand() * 0.75, x = q0.x + Math.cos(b) * rr, z = q0.z + Math.sin(b) * rr; crumbs.push({ x, y: heightAt(x, z) + 0.02, z, sx: 0.25 + rand() * 0.7, sy: 0.25 + rand() * 0.4, sz: 0.3 + rand() * 0.6, rx: rand() * 3, ry: rand() * 6, c: pick([0xa85c3a, 0x8f4c30, 0xb56a45]) }); }
      }
      return { ...q0, w, h, cut };
    });
    batch(new THREE.SphereGeometry(1, 8, 6), std(0x24110b), holes); batch(new THREE.IcosahedronGeometry(0.13, 0), std(0xffffff, { flatShading: true }), crumbs);
    // the covered tunnels, over the ground from each tower that is lived in
    for (const [i, w] of towers.entries()) if (w.cut === 1) for (let k = 0; k < 2; k++) {
      const a = Math.atan2(T0.z - w.z, T0.x - w.x) + (k ? 0.75 : -0.7) + i * 0.1, pts = Array.from({ length: 7 }, (_, j) => { const r = 0.42 * w.w + j * 0.27, b = a + Math.sin(j * 1.1 + i) * 0.16, x = w.x + Math.cos(b) * r, z = w.z + Math.sin(b) * r; return new THREE.Vector3(x, heightAt(x, z) + 0.012, z); });
      const line = new THREE.CatmullRomCurve3(pts); G.add(new THREE.Mesh(new THREE.TubeGeometry(line, 26, 0.034, 6), std(0x96502f))); trails.push(line);
    }
    // dry yellow grass
    const straw = new THREE.ConeGeometry(0.018, 0.52, 4); straw.translate(0, 0.26, 0); batch(straw, windy(std(0xffffff), { hang: 0.2 }), ring(60, T0, 1.5, 4.3, (x, z, h) => (h < 0.03 || towers.some((w) => near(x, z, w) < 0.62 * w.w) ? null : Array.from({ length: 8 }, (_, k) => ({ x: x + (rand() - 0.5) * 0.14, y: h, z: z + (rand() - 0.5) * 0.14, sx: 1, sy: 0.6 + rand() * 0.8, ry: k * 0.8, rx: 0.1 + rand() * 0.35, c: pick([0xc9b368, 0xb79c52, 0xd8c581, 0xa99a58]) })))));
    for (const w of towers) lies('tower', 'mounds', w.h * w.cut * 0.85, 0.3 * w.w, [{ x: w.x, y: w.y || heightAt(w.x, w.z), z: w.z }]);
    addSolids(towers.map((w) => ({ x: w.x, z: w.z, r: 0.42 * w.w })));
  }
  // the pale ones, going up and down beside their tunnels
  const PALE = 44, pale = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 6, 5), std(0xf0e3c4, { roughness: 0.5 }), PALE), walk = new THREE.Vector3(), face = new THREE.Vector3(); pale.frustumCulled = false; G.add(pale);
  const palesGo = (t) => { for (let i = 0; i < PALE; i++) { const c = trails[i % trails.length], back = i % 3 === 0, u0 = (t * (0.018 + (i % 5) * 0.003) + i * 0.618) % 1, u = back ? 1 - u0 : u0; c.getPointAt(u, walk); c.getTangentAt(u, face); const s0 = back ? -0.06 : 0.06, x = walk.x - face.z * s0, z = walk.z + face.x * s0; m.compose(v.set(x, heightAt(x, z) + 0.018, z), q.setFromEuler(e.set(0, Math.atan2(face.x, face.z), 0, 'YXZ')), s.set(0.75, 0.7, 1.7)); pale.setMatrixAt(i, m); } pale.instanceMatrix.needsUpdate = true; };
  // ---- the hollow: smooth black rock, open on one side ----
  const cave = new THREE.Group(); cave.position.set(HOLLOW.x, heightAt(HOLLOW.x, HOLLOW.z) - 0.12, HOLLOW.z); cave.rotation.y = -HOLLOW.open; G.add(cave); // along its own x is out of the mouth
  const shell = (R, wide) => { const g0 = new THREE.SphereGeometry(R, 44, 18, Math.PI + wide / 2, Math.PI * 2 - wide, 0, Math.PI / 2 + 0.06), p = g0.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.05 * Math.sin(x * 3.1 + y * 2) * Math.cos(z * 2.7) + 0.03 * Math.sin(y * 7 + x * 2); p.setXYZ(i, x * k, y * k * 1.06, z * k); } g0.computeVertexNormals(); return g0; };
  const MOUTH = 1.75, inM = std(0x57525a, { side: THREE.BackSide, roughness: 0.55 }), outM = std(0x37343a, { side: THREE.FrontSide }); cave.add(new THREE.Mesh(shell(HOLLOW.r, MOUTH), inM)); const over = new THREE.Mesh(shell(HOLLOW.r + 0.5, MOUTH + 0.16), outM); cave.add(over);
  const lipM = std(0x413d43), lips = [], marks = [], lipG = boulder(THREE, 0.42, 33); for (let i = 0; i <= 8; i++) { const u = (i / 8) * Math.PI, a = MOUTH / 2 + 0.03, y = Math.sin(u), sd = Math.cos(u); const R = HOLLOW.r + 0.24, th = Math.acos(Math.min(1, y * 0.97)), xx = Math.sin(th) * R; const l = new THREE.Mesh(lipG, lipM); l.position.set(i === 0 || i === 8 ? Math.cos(a) * R : Math.max(0.05, Math.cos(a) * xx), y * R * 1.02, sd === 0 ? 0 : Math.sign(sd) * Math.sin(a) * xx); l.scale.set(0.95 + (i % 3) * 0.2, 0.9 + (i % 2) * 0.3, 0.95); l.rotation.set(i, i * 2, i * 0.7); lips.push(l); cave.add(l); }
  { const cap = new THREE.Mesh(lipG, lipM); cap.position.set(0.35, HOLLOW.r + 0.42, 0); cap.scale.set(2.6, 0.95, 2.9); lips.push(cap); cave.add(cap); }
  // the fire that somebody had here once: the stones, what is left of it, and the marks they made
  { const st = boulder(THREE, 0.42, 5); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, k = new THREE.Mesh(st, std(i % 2 ? 0x6d6a6c : 0x5a565a)); k.position.set(0.95 + Math.cos(a) * 0.44, 0.2, -0.75 + Math.sin(a) * 0.44); k.scale.setScalar(0.3 + (i % 3) * 0.05); k.rotation.set(i, i * 1.7, 0); cave.add(k); }
    const ash = new THREE.Mesh(new THREE.CircleGeometry(0.4, 18), std(0x8b8886)); ash.rotation.x = -Math.PI / 2; ash.position.set(0.95, 0.15, -0.75); cave.add(ash); const coal = std(0x151315); for (let i = 0; i < 7; i++) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.2 + (i % 3) * 0.08, 6), coal); k.position.set(0.95 + Math.cos(i * 2.4) * 0.05 * i, 0.18, -0.75 + Math.sin(i * 2.4) * 0.05 * i); k.rotation.set(1.45, i * 1.1, 0.1); cave.add(k); }
    const mk = new THREE.BoxGeometry(0.022, 0.15, 0.02), chalk = std(0xd8d3c4), rows = [15, 15, 12]; rows.forEach((n, r) => { for (let i = 0; i < n; i++) { const a = Math.PI - 0.62 + i * 0.052 + Math.floor(i / 5) * 0.07, y = 1.12 - r * 0.24, R = Math.sqrt(Math.max(0.1, HOLLOW.r ** 2 - (y / 1.06) ** 2)) * 0.955, k = new THREE.Mesh(mk, chalk); k.position.set(Math.cos(a) * R, y + 0.1, Math.sin(a) * R); k.rotation.set(0, -a, (i % 3 - 1) * 0.08); k.rotation.order = 'YXZ'; marks.push(k); cave.add(k); } }); }
  // a thin white fur of needles, low down on the driest part of the wall, clear of the marks
  { const tuft = new THREE.ConeGeometry(0.011, 0.11, 4), white = std(0xf1f0ea, { roughness: 0.5 }), n = 420, fur = new THREE.InstancedMesh(tuft, white, n), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const c = i % 6, u = Math.sqrt(rand()) * (0.16 + (c % 3) * 0.06), v = rand() * 6.283, a = Math.PI + 0.5 + c * 0.14 + Math.cos(v) * u, y = 0.42 + (c % 2) * 0.16 + Math.sin(v) * u * 0.9, R = Math.sqrt(Math.max(0.1, HOLLOW.r ** 2 - (y / 1.06) ** 2)) * 0.965; o.position.set(Math.cos(a) * R, y, Math.sin(a) * R); o.rotation.set(rand() * 0.8 - 0.4, -a, 1.5708 + rand() * 0.7 - 0.35, 'YXZ'); o.scale.setScalar(0.6 + rand() * 0.8); o.updateMatrix(); fur.setMatrixAt(i, o.matrix); } marks.push(fur); cave.add(fur); }
  // ---- a round hole in the soft earth under the canes, with the earth thrown out behind it. Somebody lives in it (worker/src/farfrog.js) ----
  { const y = (x, z) => heightAt(FAR_HOLE.x + x, FAR_HOLE.z + z), H0 = new THREE.Group(), soil = std(0x5a4433), dry = std(0x725a42), clod = new THREE.IcosahedronGeometry(1, 1); H0.position.set(FAR_HOLE.x, 0, FAR_HOLE.z); G.add(H0);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(0.5, 30), new THREE.MeshBasicMaterial({ color: 0x120c09 })); pit.rotation.x = -Math.PI / 2 + 0.3; pit.position.set(0, y(0, 0) + 0.2, 0); H0.add(pit);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, back = Math.max(0, -Math.sin(a)), b = new THREE.Mesh(clod, i % 3 ? soil : dry), r = 0.53 + 0.04 * Math.sin(i * 5); b.position.set(Math.cos(a) * r, y(Math.cos(a) * r, Math.sin(a) * r) + 0.03 + back * 0.24, Math.sin(a) * r); b.scale.set(0.12 + 0.03 * Math.sin(i * 3.1), 0.09 + back * 0.11, 0.12); b.rotation.set(i, i * 2.1, 0); H0.add(b); }
    for (let i = 0; i < 60; i++) { const a = -Math.PI / 2 + (rand() - 0.5) * 1.5, r = 0.7 + rand() * rand() * 1.3, x = Math.cos(a) * r, z = Math.sin(a) * r, b = new THREE.Mesh(clod, i % 2 ? soil : dry), s = 0.03 + rand() * 0.06 * (2.2 - r); b.position.set(x, y(x, z) + 0.01, z); b.scale.set(s, s * 0.7, s); H0.add(b); } }
  // ---- a small dark lizard. It keeps still until it does not ----
  const liz = new THREE.Group(); { const M = std(0x2f3a3c, { roughness: 0.5 }), T = std(0x2f7f97, { roughness: 0.4 }), b = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 4, 10), M); b.rotation.x = Math.PI / 2; b.scale.z = 0.8; b.position.y = 0.07; const h = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), M); h.scale.set(0.85, 0.7, 1.35); h.position.set(0, 0.095, 0.2); const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.065, -0.12), new THREE.Vector3(0.03, 0.045, -0.28), new THREE.Vector3(-0.03, 0.03, -0.44), new THREE.Vector3(0.05, 0.02, -0.58)]), 14, 0.022, 6), T); liz.add(b, h, tail); for (const [x, z] of [[1, 0.1], [-1, 0.1], [1, -0.09], [-1, -0.09]]) { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.09, 3, 5), M); l.rotation.z = x * 1.15; l.position.set(x * 0.085, 0.04, z); liz.add(l); } for (const x of [1, -1]) { const y = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 5), std(0xf0c33c, { roughness: 0.2 })); y.position.set(x * 0.043, 0.115, 0.225); liz.add(y); } liz.scale.setScalar(1.35); G.add(liz); }
  const spots = [[-1.8, -4.4], [-10, 0.4], [-1.5, 5.6], [8.1, 1.7], [3.2, 7.4], [-6.6, 5.2]].map(([x, z]) => ({ x: ISLE.x + x, z: ISLE.z + z })); const L = { i: 0, from: spots[0], u: 1, t0: 0 };
  const steam = steamOf(THREE, G, [...HOT_POOLS.map((h) => ({ x: h.x, y: 0.05, z: h.z, r: h.r, n: 5, v: 0.13, h: 2.1, s: 1.1 + h.r * 0.6, o: 0.55 })), { x: CONE.x, y: heightAt(CONE.x, CONE.z) + 0.2, z: CONE.z, r: 0.7, n: 9, v: 0.08, h: 5.6, s: 2.1, o: 0.6 }, ...[[-1.6, 1.5], [0.4, -2.3], [2.2, 0.7]].map(([x, z]) => ({ x: CONE.x + x, y: heightAt(CONE.x + x, CONE.z + z), z: CONE.z + z, r: 0.12, n: 4, v: 0.3, h: 1.5, s: 0.5, o: 0.42 }))]);
  const grows = [...canes.map((k) => ({ of: k, id: 'plant:cane', x: k.x, y: k.y, z: k.z, h: k.sy, r: 0.12 })), ...gs.map((k) => ({ id: 'plant:gourd', x: k.x, y: k.y, z: k.z, h: 0.4, r: 0.26 })), { id: 'plant:screwpine', x: C.x + 2.5, y: heightAt(C.x + 2.5, C.z + 0.5), z: C.z + 0.5, h: 1.2, r: 0.2 }, { id: 'plant:screwpine', x: C.x + 2.5, y: heightAt(C.x + 2.5, C.z + 0.5) + 1.6, z: C.z + 0.5, h: 0.3, r: 1.0 }]; // for pointing at them
  lies('cave', 'hollow', HOLLOW.r * 0.5, HOLLOW.r * 0.8, [{ x: HOLLOW.x, y: heightAt(HOLLOW.x, HOLLOW.z), z: HOLLOW.z }], { tree: true }); grows.push(...odd);
  return { G, grows, update(t, frog, cam, day, wind) {
    steam(t, day, wind);
    if (near(cam.x, cam.z, T0) < 14) palesGo(t);
    // with him inside, the near wall is left out so that he can be seen
    const inside = near(frog.x, frog.z, HOLLOW) < 2.5 || near(cam.x, cam.z, HOLLOW) < 3.2, front = Math.cos(Math.atan2(cam.z - HOLLOW.z, cam.x - HOLLOW.x) - HOLLOW.open) > 0.6; over.visible = !(inside && !front); [...lips, ...marks].forEach((l) => { l.visible = over.visible; });
    const at = spots[L.i]; if (L.u >= 1 && (near(frog.x, frog.z, at) < 2.6 || t - L.t0 > 45)) { L.from = at; L.i = (L.i + 1 + Math.floor(rand() * (spots.length - 1))) % spots.length; L.u = 0; L.t0 = t; }
    const to = spots[L.i], len = near(L.from.x, L.from.z, to); if (L.u < 1) L.u = Math.min(1, L.u + (0.016 * 3.6) / Math.max(1, len)); const x = L.from.x + (to.x - L.from.x) * L.u, z = L.from.z + (to.z - L.from.z) * L.u; liz.position.set(x, heightAt(x, z) + 0.02, z); if (L.u < 1) liz.rotation.y = Math.atan2(to.x - L.from.x, to.z - L.from.z) + Math.sin(t * 24) * 0.14; liz.scale.y = 1.35 * (L.u >= 1 && (t % 7) < 0.9 ? 1.12 : 1);
  } };
}

// What he is on. His own thing if it lies flat enough to sit on, or else logs, canes or gourds side by side, by what he calls it
function craftOf(THREE, o, own) {
  const name = `${(o && o.name) || ''} ${(o && (o.note || o.desc)) || ''}`, g = new THREE.Group(); let mine = null; try { mine = o && o.model && own ? own(o) : null; } catch { mine = null; }
  if (mine) { const box = new THREE.Box3().setFromObject(mine), z = box.getSize(new THREE.Vector3()); if (Math.max(z.x, z.z) > z.y * 2.2 && Math.min(z.x, z.z) > Math.max(z.x, z.z) * 0.42) { const k = 2.7 / Math.max(z.x, z.z); mine.scale.multiplyScalar(k); mine.position.set(0, -box.min.y * k, 0); g.add(mine); g.userData.deck = Math.min(0.42, (box.max.y - box.min.y) * k); return g; } }
  const cane = /\b(canes?|bamboo|reeds?|rush\w*)\b/i.test(name), n = cane ? 11 : 6, r = cane ? 0.1 : 0.19, std = (c, q = 1) => new THREE.MeshStandardMaterial({ color: c, roughness: q }), geo = new THREE.CylinderGeometry(r, r * 0.93, 2.5, 12);
  for (let i = 0; i < n; i++) { const l = new THREE.Mesh(geo, std(cane ? [0x8ea24f, 0xa9ab55, 0x7d9446][i % 3] : [0xa89a86, 0x97886f, 0xb5a893][i % 3], cane ? 0.5 : 1)); l.rotation.x = Math.PI / 2; l.position.set((i - (n - 1) / 2) * r * 2.02, r, ((i * 37) % 5 - 2) * 0.05); l.scale.y = 0.94 + ((i * 13) % 7) * 0.02; g.add(l); const end = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 12), std(cane ? 0x5d6230 : 0xd3bd97)); for (const s of [1, -1]) { const e = end.clone(); e.position.set(l.position.x, r, l.position.z + s * (1.251 * l.scale.y)); if (s < 0) e.rotation.y = Math.PI; g.add(e); } }
  const W = n * r * 2.02; for (const z of [-0.8, 0.8]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, W + 0.16, 8), std(0x7d684d)); bar.rotation.z = Math.PI / 2; bar.position.set(0, r * 2 + 0.05, z); g.add(bar); for (let i = 0; i < n; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12), std(0xcbb27c)); c.position.set((i - (n - 1) / 2) * r * 2.02, r * 2 + 0.05, z); c.rotation.y = Math.PI / 2; g.add(c); } }
  if (/\bgourds?\b/i.test(name)) for (const s of [1, -1]) for (const z of [-0.75, 0, 0.75]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), std(0xb98a45, 0.5)); b.position.set(s * (W / 2 + 0.18), 0.12, z); g.add(b); }
  if (/\bsails?\b/i.test(name)) { const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.3, 8), std(0x7d684d)); mast.position.set(0, 1.4, -0.95); const cl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3, 8, 8), new THREE.MeshStandardMaterial({ color: 0xc9b58c, roughness: 1, side: THREE.DoubleSide })); const p = cl.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.24 * (1 - (p.getX(i) / 0.65) ** 2)); cl.geometry.computeVertexNormals(); cl.position.set(0, 1.75, -0.9); g.add(mast, cl); }
  g.userData.deck = r * 2 + 0.02; return g;
}

// own: how a thing of his is drawn (creations.js). homeOnly: what need not be drawn from over there
export function makeIsle(THREE, scene, sky, { own, homeOnly = [] } = {}) {
  let land = null, raft = null, raftKey = '';
  // the low grey line. Only on the days for it, and never more than a little darker than the sky behind it
  const line = (() => { const n = 40, pos = [], idx = [], W = 13; for (let i = 0; i <= n; i++) { const u = i / n, h = (0.42 * Math.sin(Math.PI * u) ** 0.6 + 0.95 * Math.exp(-(((u - 0.62) / 0.11) ** 2)) + 0.05 * Math.sin(u * 23)) * Math.min(1, u * 14, (1 - u) * 14); pos.push(0, -0.3, (u - 0.5) * W, 0, h, (u - 0.5) * W); if (i < n) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const l = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x9aa6ad, transparent: true, opacity: 0, fog: false, depthWrite: false, side: THREE.DoubleSide })); l.position.set(70, 0.2, 15.2); l.rotation.y = -0.21; l.visible = false; scene.add(l); return l; })(); let shown = 0;
  return {
    spots: () => (land && land.G.visible ? land.grows.filter((g) => !g.gone && !(g.of && g.of.gone)) : []),
    // how high the water stands under him when he is on it, and how it tips him; null on dry land
    afloat(p, t, craft, now) {
      const SEA = seaAt(now);
      const on = p.sail === 'raft', key = on ? `${(craft && craft.id) || ''}${(craft && craft.name) || ''}` : ''; if (key !== raftKey) { if (raft) scene.remove(raft); raft = on ? craftOf(THREE, craft, own) : null; if (raft) scene.add(raft); raftKey = key; }
      if (!p.sail) return null; const ground = heightAt(p.x, p.z), bob = Math.sin(t * 0.9) * 0.05 + Math.sin(t * 1.7 + 1) * 0.025, tip = { x: Math.sin(t * 0.8 + 0.6) * 0.07, z: Math.sin(t * 1.1) * 0.06 };
      if (!raft) return { y: Math.max(ground, SEA - 0.02 + bob * 0.5), tip: { x: 0, z: 0 }, wet: ground < SEA - 0.12 };
      const y = Math.max(ground + 0.02, SEA - 0.13 + bob); raft.position.set(p.x, y, p.z); raft.rotation.set(tip.z, p.yaw || 0, -tip.x, 'XYZ'); return { y: y + raft.userData.deck, tip, wet: false };
    },
    update(t, dt, { cam, frog, now, seed, weather, day, wind = 0, fog = 0 }) {
      const over = cam.x > 45; if (!land && frog.x > 24 * K) land = build(THREE, scene, sky);
      if (land) { land.G.userData.sea.position.y = seaAt(now); land.G.visible = frog.x > 24 * K; // from the home shore there is no looking for it with the camera
      if (land.G.visible) land.update(t, frog, cam, day, wind); }
      for (const o of homeOnly) if (o) o.visible = !over; if (land) for (const o of land.G.children) if (o.geometry && o.geometry.attributes && o.geometry.attributes.depth && o.position.x === ISLE.x) o.visible = over; // one sea at a time
      const want = !over && cam.x < 40 && farClear(now, seed, weather) ? 1 : 0; shown += (want - shown) * Math.min(1, dt * 0.6); line.visible = shown > 0.02; if (line.visible) { line.material.color.copy(sky).multiplyScalar(0.72); line.material.color.b *= 1.06; line.material.opacity = 0.42 * shown * day * (1 - fog); }
    },
  };
}
