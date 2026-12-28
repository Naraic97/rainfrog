// How anything rests on ground that is not level. One place for all of it, so that nothing hangs in the air on the low side or is swallowed on the high side,
// whatever shape the ground has. Three ways, by what the thing is:
//   lieOn / shearOn  what grows or is spread out (grass, leaves, pebbles, a ring of stones): it follows the ground and its uprights stay upright
//   settle           one solid thing put down (a cup, a drum, a cairn): it tips with the ground under the whole of it, and beds in a little where the ground bends
//   found            what is built (a wall, a bench, a post): it stays level, and its foot goes down to the ground all round
// Only drawing. The frog cannot change this file.
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzh';
import { standAt } from './stance.js?v=20261221zzzzzzzzzzzzh';
// how high up something stands (a book on the bookcase). For a mushroom the same word is the time it came up, which is no height at all
export const liftOf = (o) => { const u = Number(o && o.up) || 0; return u > 0 && u < 30 ? u : 0; };
const RING = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
// how the ground tips under something that is r across from its middle to its edge: the plane that fits it best, not the slope at one point
export function tipOf(x, z, r = 0.3, ground = heightAt) {
  let gx = 0, gz = 0; for (const [c, s] of RING) { const h = ground(x + c * r, z + s * r); gx += h * c; gz += h * s; }
  return { x: gx / (4 * r), z: gz / (4 * r) };
}
const cap = (t, most) => { const s = Math.hypot(t.x, t.z); return s > most ? { x: (t.x / s) * most, z: (t.z / s) * most } : t; };
// a matrix is slid up and down so that what was level in it goes the way the ground goes. About its own middle, so its height there stays
function shear(e, t) { for (const j of [0, 4, 8]) e[j + 1] += t.x * e[j] + t.z * e[j + 2]; }
// one of many in a batch, just composed. (a pillar keeps its top level and only sits deeper.) r: how far it reaches. k: how far it goes with the ground; a boulder goes half way and sits deeper for the rest
export function lieOn(m, r, k = 1) {
  const e = m.elements, R = Math.min(1.2, Math.max(0.05, r)), t = cap(tipOf(e[12], e[14], R), 1.4), s = Math.hypot(t.x, t.z); if (s < 1e-3) return m;
  shear(e, { x: t.x * k, z: t.z * k }); e[13] -= (1 - k) * s * R * 0.8; return m;
}
// how far one of a batch reaches from its middle, and how far it goes with the ground, from its shape
export function reachOf(geo, sx, sz = sx) { if (!geo.userData.reach) { const p = geo.attributes.position; let q = 0; for (let i = 0; i < p.count; i++) q = Math.max(q, Math.hypot(p.getX(i), p.getZ(i))); geo.userData.reach = q || 0.1; } return geo.userData.reach * Math.max(Math.abs(sx), Math.abs(sz)); }
export const givesWay = (geo, sx, sy) => (/Cylinder/.test(geo.type) && sy > sx * 0.5 ? 0 : /Icosa|Sphere|Dodeca/.test(geo.type) && Math.min(sx, sy) > 0.3 ? 0.5 : 1);
// a whole group whose place and turn have just been set (a fire with its ring of stones)
export function shearOn(g, r) { g.matrixAutoUpdate = false; g.updateMatrix(); shear(g.matrix.elements, cap(tipOf(g.position.x, g.position.z, r), 1.4)); g.matrixWorldNeedsUpdate = true; return g; }
// a flat thing with points enough in it, laid on the ground: every point of it on the ground there
export function drape(THREE, mesh, lift = 0.03) {
  mesh.updateMatrixWorld(true); const p = mesh.geometry.attributes.position, v = new THREE.Vector3(), back = mesh.matrixWorld.clone().invert();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mesh.matrixWorld); v.y = standAt(v.x, v.z) + lift; v.applyMatrix4(back); p.setXYZ(i, v.x, v.y, v.z); }
  p.needsUpdate = true; mesh.geometry.computeVertexNormals(); return mesh;
}
// the underside of a thing in its own measure, the lowest point in each patch of it, and how wide and tall it is
export function underside(THREE, g) {
  if (g.userData.under) return g.userData.under;
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), v = new THREE.Vector3(), all = []; let lo = Infinity, hi = -Infinity, w = 0;
  const take = (geo, m) => { const p = geo.attributes.position, step = Math.max(1, Math.floor(p.count / 400)); for (let i = 0; i < p.count; i += step) { v.fromBufferAttribute(p, i).applyMatrix4(m); all.push([v.x, v.y, v.z]); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); w = Math.max(w, Math.hypot(v.x, v.z)); } };
  g.traverse((o) => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || !o.visible) return; M.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); take(o.geometry, I.premultiply(M)); } else take(o.geometry, M); });
  if (!all.length) return (g.userData.under = { pts: [[0, 0, 0]], lo: 0, w: 0.1, h: 0.1 });
  const cell = Math.max(0.02, w / 6), low = new Map(); for (const q of all) { const k = `${Math.round(q[0] / cell)},${Math.round(q[2] / cell)}`, o = low.get(k); if (!o || q[1] < o[1]) low.set(k, q); }
  return (g.userData.under = { pts: [...low.values()], lo, w, h: hi - lo });
}
// every point of a thing goes up or down by what `by` says of the spot it is over
function bend(THREE, g, by) {
  g.updateMatrixWorld(true); const v = new THREE.Vector3();
  g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position) return; const from = o.userData.unbent = o.userData.unbent || o.geometry, geo = from.clone(), p = geo.attributes.position, back = o.matrixWorld.clone().invert();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); v.y += by(v.x, v.z); v.applyMatrix4(back); p.setXYZ(i, v.x, v.y, v.z); }
    geo.computeBoundingSphere(); o.geometry = geo; });
  return g;
}
// put a solid thing down at x, z, turned to heading. stiff: it is of wood or stone and does not bend, so on the crest of a hill its ends stand clear, as they would
export const isStiff = (name) => /\b(sticks?|twigs?|branch(es)?|logs?|poles?|spears?|arrows?|planks?|boards?|wood|driftwood|stones?|slabs?|slates?|flints?|bones?|antlers?)\b/i.test(name || '');
export function settle(THREE, g, x, z, heading = 0, stiff = false) {
  g.traverse((o) => { if (o.userData.unbent) o.geometry = o.userData.unbent; }); // set down before, somewhere else: it is its own shape again
  const u = underside(THREE, g), foot = u.pts.filter((q) => q[1] < u.lo + 0.03 + u.h * 0.04), r = Math.max(0.06, ...foot.map((q) => Math.hypot(q[0], q[2]))), t = cap(tipOf(x, z, r, standAt), 1.4);
  const k = 1 - 0.65 * Math.min(1, Math.max(0, (u.h / (2 * r) - 0.7) / 1.3)); // squat things lie flat to the slope; a tall one would go over, so it is stood up straighter and dug in
  const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(-t.x * k, 1, -t.z * k).normalize(); g.quaternion.setFromUnitVectors(up, n).multiply(new THREE.Quaternion().setFromAxisAngle(up, heading)); g.position.set(x, 0, z);
  const v = new THREE.Vector3(), under = (q, y) => { v.set(q[0], y, q[2]).applyQuaternion(g.quaternion); return standAt(x + v.x, z + v.z) - v.y; }; let touch = -Infinity, all = Infinity;
  for (const q of u.pts) touch = Math.max(touch, under(q, q[1])); for (const q of foot) all = Math.min(all, under(q, u.lo)); // touch: just resting on the highest bit. all: every part of its foot on the ground
  g.position.y = Math.max(Math.min(touch, all + 0.015), touch - 0.55 * u.h);
  // a flat thing too wide for the bend in the ground (a mat, a bundle, a sheet of bark, a heap) gives with it, rather than see-saw on the top of it
  if (!stiff && u.h < 0.4 * r && touch - all > 0.04) { const at = standAt(x, z), y0 = at - u.lo * n.y; g.position.y = y0; bend(THREE, g, (vx, vz) => standAt(vx, vz) - (at - ((vx - x) * n.x + (vz - z) * n.z) / n.y)); }
  return g;
}
// a low wall, a screen, a ring: it runs with the ground as a wall over a hill does, each stone of it as high over the ground as it was made
export function follow(THREE, g, x, z, heading = 0) {
  g.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading); const y = standAt(x, z); g.position.set(x, y - underside(THREE, g).lo * g.scale.y, z); return bend(THREE, g, (vx, vz) => standAt(vx, vz) - y);
}
export const isLow = (THREE, g) => { const u = underside(THREE, g); return u.h < u.w * 1.5; }; // lower than three quarters of its width
// what is built stands level at x, z on the high side of its ground, and whatever touches the ground is carried down to it
export function found(THREE, g, x, z, heading = 0) {
  g.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading); g.position.set(x, 0, z); g.updateMatrixWorld(true);
  const u = underside(THREE, g), base = u.lo + 0.05, v = new THREE.Vector3(), foot = u.pts.filter((q) => q[1] < base).map((q) => { v.set(q[0], 0, q[2]).applyQuaternion(g.quaternion).multiply(g.scale); return standAt(x + v.x, z + v.z); });
  const high = Math.max(...foot), low = Math.min(...foot), y = high - u.lo * g.scale.y - Math.min(0.06, (high - low) * 0.3); g.position.y = y; if (high - low < 0.015) return g;
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), w = new THREE.Vector3();
  g.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position) return; let geo = null; const p = o.geometry.attributes.position, back = o.matrixWorld.clone().invert();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (w.copy(v).applyMatrix4(inv).y > base) continue; const h = standAt(v.x, v.z) - 0.03; if (h >= v.y) continue; if (!geo) geo = o.geometry.clone(); v.y = h; v.applyMatrix4(back); geo.attributes.position.setXYZ(i, v.x, v.y, v.z); }
    if (geo) { geo.computeBoundingSphere(); o.geometry = geo; } });
  g.updateMatrixWorld(true); return g;
}
