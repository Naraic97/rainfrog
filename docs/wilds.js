// The land further out: a stony shore, a deep wood, a marsh and a high ridge, the rough ground between them, and the sea all round.
// Plain scenery from fixed seeds. Nearly everything is drawn in batches, so it costs a phone little, and what is out of view costs nothing.
import { nearestLast, thins } from './thinned.js?v=20261221zzzzzzzzzzzzt';
import { boulder, blades, foliage } from './handmade.js?v=20261221zzzzzzzzzzzzt';
import { windy } from './breeze.js?v=20261221zzzzzzzzzzzzt';
import { wildDice, TREES, windfallSource } from './trees.js?v=branch31';
import { PLACES as NOW, DRAWN } from './life.js?v=20261221zzzzzzzzzzzzt';
import { waterDisc, waterMaterial, setTide } from './water.js?v=20261221zzzzzzzzzzzzt';
import { wide, narrow, moved, K, LAND, inland } from './widen.js?v=20261221zzzzzzzzzzzzt';
import { underBuilding as beneathRoof, inWater, drawn, heightAt as groundAt, SEA_Y, seaAt, coastOut, PEAK, peakWay } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { makeWest, westTint } from './west.js?v=20261221zzzzzzzzzzzzt';
import { layStones } from './stance.js?v=20261221zzzzzzzzzzzzt';
import { lieOn, reachOf, givesWay } from './resting.js?v=20261221zzzzzzzzzzzzt';
// nearly all of it is laid out on the first drawing of the island, where the dice were thrown, and moved to where it is now as it is drawn (batch, lies, mark)
const { heightAt, sandy, MARSH_POOLS } = drawn, P = DRAWN, near = (x, z, p) => Math.hypot(x - p.x, z - p.z);
// where a thing on that drawing is now. of: the spot of the clump, or the stone, that it belongs to and keeps by
const put = (t) => { if (!t.of) return wide(t.x, t.z); const [x, z] = t.of, p = wide(x, z); return { x: p.x + t.x - x, z: p.z + t.z - z }; };
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// the colour of the ground out there (multiplies the grass green)
export function tint(c, x, z, r) {
  if (r < 14) return; westTint(c, x, z); r = coastOut(x, z); ({ x, z } = narrow(x, z));
  const mix = (cr, cg, cb, k) => { c.r += (cr - c.r) * k; c.g += (cg - c.g) * k; c.b += (cb - c.b) * k; };
  const spot = (Math.sin(x * 3.1 + z * 1.7) + Math.sin(x * 1.3 - z * 2.9)) * 0.25;
  mix(0.98, 0.97, 0.84, 0.35 * ease(15, 18, r));
  mix(0.78, 0.5, 0.45, 0.92 * (1 - ease(5, 9, near(x, z, P.wood) + spot)));
  mix(0.66, 0.64, 0.52, 0.85 * (1 - ease(3.5, 7.5, near(x, z, P.marsh) + spot)));
  const rk = 1 - ease(3, 6.5, near(x, z, P.ridge) + spot * 2);
  if (rk > 0) { const h = heightAt(x, z), band = h > 2.3 && h < 2.65 ? [1.55, 1.3, 1.4] : h > 1.45 && h < 1.8 ? [1.25, 0.72, 0.55] : [1.1, 0.93, 1.12]; mix(band[0], band[1], band[2], 0.9 * rk); }
  mix(1.42, 1.14, 1.06, ease(22.2 + spot, 23.6 + spot, r)); // sand all round the edge
  mix(1.0, 0.74, 0.93, 0.95 * (1 - ease(4, 7.5, near(x, z, { x: P.shore.x + 1.5, z: P.shore.z }) + spot)));
  { const k = x > 8 && z < 0 ? sandy(x, z) : 0; if (k > 0) { const h = heightAt(x, z), wet = ease(-0.2 + spot * 0.12, -0.36 + spot * 0.12, h), rib = 0.05 * Math.sin((r + spot * 0.5) * 11) * wet; mix(2.12 + rib, 1.4 + rib, 1.24 + rib, k); mix(1.42 + rib, 1.0 + rib, 0.96 + rib, 0.8 * k * wet); } } // pale sand, darker and ribbed where the water has been
  if (r > 24) mix(0.7, 0.72, 0.75, ease(24, 25, r));
}

// a piece of driftwood: bent, and worn thin at one end
function driftwood(THREE) {
  const bough = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.5, 0, 0], [-0.2, 0.03, 0.05], [0.15, 0.02, -0.03], [0.5, 0.05, 0.06]].map((v) => new THREE.Vector3(...v))), 14, 0.05, 7); { const p = bough.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 - 0.62 * (p.getX(i) + 0.5); p.setY(i, 0.02 + (p.getY(i) - 0.02) * k); p.setZ(i, p.getZ(i) * (0.4 + 0.6 * k)); } bough.computeVertexNormals(); }
  return bough;
}
// the stony shore: old layers of pale rock broken along their cracks, shingle that gets smaller toward the land, and what the sea has left. Dice of its own here too
// the ants' heap: needles, twigs and earth, with the ants themselves going over it and out along their roads. It has dice of its own, so nothing else moves for it
function makeHeap(THREE, batch, std, scene) {
  let a0 = 4711; const rand = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, pick = (l) => l[Math.floor(rand() * l.length)], H = { x: NOW.antheap.x + 0.85, z: NOW.antheap.z + 0.99 }, R = 0.48, TOP = 0.47;
  // how high the heap is at a distance from its middle, and at an angle round it
  const up = (r, a) => { const u = Math.min(1, r / R); return TOP * (Math.pow(1 - u, 1.15) - 0.42 * Math.exp(-((u / 0.15) ** 2))) * (1 + 0.05 * Math.sin(a * 5) + 0.03 * Math.sin(a * 11 + r * 9)); }, skin = (x, z) => { const r = Math.hypot(x - H.x, z - H.z); return r < R ? groundAt(x, z) + Math.max(0, up(r, Math.atan2(z - H.z, x - H.x)) - 0.03) : groundAt(x, z); };
  { const q = new THREE.RingGeometry(0.001, R, 40, 14); q.rotateX(-Math.PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundAt(H.x + x, H.z + z) - 0.03 + up(Math.hypot(x, z), Math.atan2(z, x))); } q.computeVertexNormals(); const m = new THREE.Mesh(q, std(0x6b4a30, { side: THREE.DoubleSide })); m.position.set(H.x, 0, H.z); m.castShadow = true; scene.add(m); }
  const bits = [], doors = []; for (let i = 0; i < 60; i++) { const a = rand() * 6.283, r = R * 1.12 * Math.sqrt(rand()), x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r; bits.push({ x, y: skin(x, z) + 0.008, z, sx: 0.8 + rand() * 0.9, sy: 0.6 + rand() * 1.3, rx: 1.1 + rand() * 0.9, ry: rand() * 6.283, rz: (rand() - 0.5) * 0.6, c: pick([0x8a5f38, 0xa3774a, 0x6f4a2c, 0xb58a58, 0x5a3d26]) }); }
  batch(new THREE.CylinderGeometry(0.0045, 0.0045, 0.085, 4), std(0xffffff), bits, true);
  // crumbs of earth they have carried up, thickest on the slopes and spilling out round the foot
  const crumbs = []; for (let i = 0; i < 700; i++) { const a = rand() * 6.283, r = R * (0.13 + 1.1 * Math.pow(rand(), 0.7)), x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r, k = 0.5 + rand() * rand() * 1.3; crumbs.push({ x, y: skin(x, z) + 0.003, z, sx: k, sy: k * 0.8, ry: rand() * 6.283, c: pick([0x7a5638, 0x8c6543, 0x6b4a30, 0x9a7350, 0x5e4029]) }); }
  batch(new THREE.IcosahedronGeometry(0.012, 0), std(0xffffff), crumbs, true);
  // the way in at the top, and a few smaller ones down the sides
  doors.push({ x: H.x, y: skin(H.x, H.z) + 0.012, z: H.z, sx: 0.062, sy: 0.016 });
  for (let i = 0; i < 5; i++) { const a = i * 2.4, r = R * (0.32 + 0.09 * i), x = H.x + Math.cos(a) * r, z = H.z + Math.sin(a) * r; doors.push({ x, y: skin(x, z), z, sx: 0.02 + rand() * 0.007, sy: 0.014 }); } batch(new THREE.SphereGeometry(1, 8, 6), std(0x1d120b), doors, true);
  // four roads, each from near the top of the heap down and out through the grass. The first goes past where he stands to eat
  const N = 150, ALL = 220, back = Math.atan2(NOW.antheap.z - H.z, NOW.antheap.x - H.x), roads = [back + 0.28, back + 1.9, back - 1.5, back + 3.3].map((a, k) => Array.from({ length: 41 }, (_, j) => { const r = 0.07 + j * (k ? 0.05 : 0.07), b = a + Math.sin(j * 0.21 + k) * 0.13, x = H.x + Math.cos(b) * r, z = H.z + Math.sin(b) * r; return [x, skin(x, z) + 0.014, z]; }));
  const g = new THREE.SphereGeometry(0.0125, 6, 5), ants = new THREE.InstancedMesh(g, std(0x24130e, { roughness: 0.45 }), ALL), o = new THREE.Object3D(); ants.frustumCulled = false; scene.add(ants);
  return { solid: { x: H.x, z: H.z, r: 0.34 }, update(t) {
    for (let i = 0; i < N; i++) {
      const L = roads[i % 4], home = i % 8 > 3, u0 = (t * (0.012 + (i % 5) * 0.0016) + i * 0.618) % 1, f = (home ? 1 - u0 : u0) * 39.99, j = Math.floor(f), w = f - j, A = L[j], B = L[j + 1], dx = B[0] - A[0], dz = B[2] - A[2], d = Math.hypot(dx, dz) || 1, s = (home ? -1 : 1) * 0.022 + Math.sin(i * 7.1) * 0.012;
      o.position.set(A[0] + dx * w - (dz / d) * s, A[1] - 0.004 + (B[1] - A[1]) * w, A[2] + dz * w + (dx / d) * s); o.rotation.set(-Math.atan2(B[1] - A[1], d), Math.atan2(dx, dz), 0, 'YXZ'); o.scale.set(0.8, 0.75, 1.9); o.updateMatrix(); ants.setMatrixAt(i, o.matrix);
    }
    // and the rest go about all over the outside of it
    for (let i = N; i < ALL; i++) {
      const way = i % 2 ? 1 : -1, at = (q) => { const a = i * 2.4 + way * q * (0.05 + (i % 5) * 0.012), r = R * (0.14 + 0.8 * (((i * 0.618) % 1) * 0.85 + 0.15 * (0.5 + 0.5 * Math.sin(q * 0.23 + i)))); return [H.x + Math.cos(a) * r, H.z + Math.sin(a) * r]; }, [x, z] = at(t), [x1, z1] = at(t + 0.4), y = skin(x, z), run = Math.hypot(x1 - x, z1 - z) || 0.01;
      o.position.set(x, y + 0.012, z); o.rotation.set(-Math.atan2(skin(x1, z1) - y, run), Math.atan2(x1 - x, z1 - z), 0, 'YXZ'); o.scale.set(0.8, 0.75, 1.9); o.updateMatrix(); ants.setMatrixAt(i, o.matrix);
    }
    ants.instanceMatrix.needsUpdate = true;
  } };
}
function makeShore(THREE, batch, std, leafG, stoneG, scene, sky, lies) {
  let a0 = 51797; const rand = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, pick = (l) => l[Math.floor(rand() * l.length)], S = P.shore, mid = Math.atan2(S.z, S.x) + 0.02, on = (r, a) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; return { x, z, y: heightAt(x, z) }; }, line = (a) => 21.75 + 0.3 * Math.sin(a * 19 + 1) + 0.15 * Math.sin(a * 43);
  // a slab with broken edges and a worn, uneven top. Where two faces meet they are moved alike, so it stays whole
  const slab = new THREE.BoxGeometry(1, 1, 1, 7, 2, 6); { const p = slab.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 9.1 + z * 5.3) * 0.5 + Math.sin(z * 12.7 - x * 4.1) * 0.5, out = Math.max(Math.abs(x), Math.abs(z)) * 2, corner = Math.abs(x * z) * 4; p.setXYZ(i, x * (1 - 0.16 * corner + 0.13 * n * out), y + (y > 0.4 ? 0.16 * n - 0.22 * out ** 6 : 0), z * (1 - 0.16 * corner - 0.12 * n * out)); } slab.computeVertexNormals(); }
  const rockM = std(0xffffff, { flatShading: true }), layers = [];
  for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) { if (rand() < 0.14 + row * 0.08) { rand(); continue; } const a = mid + (i - 6) * 0.036 + (rand() - 0.5) * 0.016 + row * 0.012, q = on(22.75 + row * 0.62 + (rand() - 0.5) * 0.35 + 0.35 * Math.sin(i * 1.3), a); layers.push({ ...q, y: q.y + 0.05 + (rand() - 0.5) * 0.09, sx: 0.55 + rand() * 0.45, sy: 0.24 + rand() * 0.16, sz: 0.65 + rand() * 0.5, yx: true, ry: -a + (rand() - 0.5) * 0.5, rx: (rand() - 0.5) * 0.12, rz: -0.13 + (rand() - 0.5) * 0.1, c: pick(row > 1 ? [0x7f7f74, 0x8b8a7d, 0x757a6e] : [0xb3afa2, 0xa7a396, 0xbdb8aa, 0x9d9b91]) }); }
  batch(slab, rockM, layers); lies('shellrock', 'shore', 0.12, 0.4, layers);
  // rings and ribs in the rock that were shells once
  batch(new THREE.TorusGeometry(0.05, 0.016, 5, 12), std(0xd9d4c6), layers.filter((_, i) => i % 2 === 0).map((t) => ({ x: t.x + (rand() - 0.5) * 0.3, y: t.y + t.sy * 0.5 + 0.005, z: t.z + (rand() - 0.5) * 0.3, of: [t.x, t.z], sx: 0.7 + rand() * 0.6, rx: Math.PI / 2 })));
  // shingle: big round ones by the water, small ones higher up, all lying close
  const greys = [0x8d8c88, 0x9b9993, 0x77787a, 0xa8a39a, 0x6d6f73, 0xc4bcae, 0x5b5d61, 0x9a8778, 0xb9b4aa], peb = new THREE.IcosahedronGeometry(0.1, 1), shingle = (n, r0, r1, k0, k1) => Array.from({ length: n }, () => { const u = rand(), a = mid + (rand() + rand() - 1) * 0.27, r = r0 + u * (r1 - r0), k = (k0 + (k1 - k0) * u) * (0.6 + rand() * 0.8), q = on(r, a); return { ...q, y: q.y + 0.03 * k, sx: k * (0.9 + rand() * 0.6), sy: k * (0.5 + rand() * 0.25), sz: k, ry: rand() * 6, rx: (rand() - 0.5) * 0.4, c: pick(greys) }; });
  const lay = (left) => layStones(NOW.shore, 9, [...layers.map((t) => ({ ...moved(t), flat: true })), ...left.map((t) => ({ ...moved(t), r: 0.1 })), ...big.map((t) => ({ ...moved(t), r: 0.42 }))]);
  const small = nearestLast('shore', shingle(1500, 18.9, 22.6, 0.45, 1.25)), big = shingle(95, 20.6, 23.4, 0.22, 0.5);
  const someLeft = lies('shingle', 'shore', 0.05, 0.22, small, 4); lies('shingle', 'shore', 0.1, 0.16, big);
  thins(batch(peb, std(0xffffff), small), 'shore', 'stones', 1, (n) => { lay(small.slice(0, n)); someLeft(n); }); batch(stoneG, std(0xffffff, { vertexColors: true }), big);
  lay(small); // so that he stands on them, and not in them up to his mouth
  // still pools between the rocks
  const pool = new THREE.CircleGeometry(1, 28); pool.rotateX(-Math.PI / 2); pool.setAttribute('depth', new THREE.BufferAttribute(new Float32Array(pool.attributes.position.count).fill(0.16), 1)); const poolM = waterMaterial(THREE, { sky, shallow: 0x7fa39a, deep: 0x476b68, clear: 0.35, wave: 0.04, foam: 0 });
  for (const [r, d, k] of [[21.95, -0.085, 0.42], [22.1, 0.075, 0.34]]) { const q = on(r, mid + d), w = new THREE.Mesh(pool, poolM); w.scale.set(k, 1, k * 0.72); lies('seapool', 'shore', 0.12, k * 0.8, [{ ...q, y: q.y + 0.09 }]); const o = wide(q.x, q.z); w.position.set(o.x, q.y + 0.09, o.z); w.rotation.y = -mid; scene.add(w); batch(stoneG, std(0xffffff, { vertexColors: true }), Array.from({ length: 13 }, (_, i) => { const b = i / 13 * 6.283, x = q.x + Math.cos(b) * k * 1.06, z = q.z + Math.sin(b) * k * 0.95; return { x, y: heightAt(x, z) + 0.05, z, of: [q.x, q.z], sx: 0.22 + rand() * 0.2, sy: 0.2 + rand() * 0.12, sz: 0.22 + rand() * 0.12, ry: rand() * 6, c: pick(greys) }; })); }
  // driftwood: bent, worn thin at one end and silver, lying the way the water left it, along the top of the last tide
  const bough = driftwood(THREE);
  const boughs = nearestLast('shore', Array.from({ length: 9 }, (_, i) => { const a = mid + (i - 4) * 0.052 + (rand() - 0.5) * 0.03, q = on(line(a) - 0.3 - rand() * 0.5, a), k = i === 3 ? 2.3 : 0.6 + rand() * 0.8; return { ...q, y: q.y + 0.05 * k + 0.02, sx: k, sy: k * 0.9, sz: k * 0.9, yx: true, ry: Math.PI / 2 - a + (rand() - 0.5) * 0.9, rz: (rand() - 0.5) * 0.08, c: pick([0xc7bba8, 0xb8ab98, 0xd2c8b8, 0xa99d8b]) }; })); thins(batch(bough, std(0xffffff), boughs), 'shore', 'driftwood', 1, lies('driftwood', 'shore', 0.1, 0.12, boughs, 1, true));
  // weed: in heaps along that line, and hanging over the outer rocks
  const weed = (q, n, wide, long) => Array.from({ length: n }, () => { const x = q.x + (rand() - 0.5) * wide, z = q.z + (rand() - 0.5) * wide; const on = q.y0 && Math.hypot(x - q.x, z - q.z) < Math.min(q.sx, q.sz ?? q.sx) * 0.3 ? q.y0 : -9, y = heightAt(x, z) + 0.05; return { x, y: Math.max(on, y) + rand() * (on > y ? 0.02 : 0.05), z, ...(on > y ? { of: [q.x, q.z] } : {}), sx: 0.35 + rand() * 0.5, sz: long * (0.7 + rand() * 0.8), ry: rand() * 6, rx: (rand() - 0.5) * 0.5, c: pick([0x4a4a2a, 0x5a4c26, 0x39452c, 0x6a5a2c]) }; });
  const weeds = nearestLast('shore', [...Array.from({ length: 16 }, () => { const a = mid + (rand() - 0.5) * 0.48; return weed(on(line(a), a), 14, 0.55, 1.3); }).flat(), ...layers.filter((t) => Math.hypot(t.x, t.z) > 23.4).flatMap((t) => weed({ ...t, y0: t.y + t.sy * 0.5 }, 8, 0.5, 1.2))]); thins(batch(leafG, std(0xffffff, { side: THREE.DoubleSide, roughness: 0.4 }), weeds), 'shore', 'weed', 1, lies('seaweed', 'shore', 0.05, 0.13, weeds));
}
// what lies on the beach. It has dice of its own, so that nothing else on the island moves for it
function makeSands(THREE, batch, std, leafG, grassG, lies) {
  let a0 = 90210; const rand = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, pick = (l) => l[Math.floor(rand() * l.length)], S = P.sands, mid = Math.atan2(S.z, S.x), at = (r, a) => { const x = Math.cos(a) * r, z = Math.sin(a) * r; return { x, z, y: heightAt(x, z) }; };
  const some = (n, f) => { const out = []; for (let i = 0; i < n; i++) { const t = f(i); if (t && sandy(t.x, t.z) > 0.5) out.push(t); } return out; }, line = (a) => 21.1 + 0.28 * Math.sin(a * 17) + 0.16 * Math.sin(a * 41); // where the last high water stopped
  // stiff grass on the humps, in clumps
  const stiff = nearestLast('sands', Array.from({ length: 34 }, () => at(15.6 + rand() * 2.5, mid + (rand() - 0.5) * 0.5)).filter((c) => near(c.x, c.z, S) < 6.4).flatMap((c) => Array.from({ length: 7 }, (_, k) => { const x = c.x + Math.cos(k * 0.9) * 0.16 * rand(), z = c.z + Math.sin(k * 0.9) * 0.16 * rand(); return { x, y: heightAt(x, z) - 0.02, z, of: [c.x, c.z], sx: 0.9, sy: 1.1 + rand() * 0.8, rx: Math.sin(k * 0.9) * 0.36, rz: -Math.cos(k * 0.9) * 0.36, c: pick([0xb9bd84, 0xa8b27a, 0xc8c593]) }; })), 7); thins(batch(grassG, windy(std(0xffffff, { side: THREE.DoubleSide }), { hang: 1.0 }), stiff), 'sands', 'grass', 7, lies('beachgrass', 'sands', 0.6, 0.24, stiff, 7));
  // the line of weed, with bits of shell caught in it
  const line1 = nearestLast('sands', some(230, () => { const a = mid + (rand() - 0.5) * 0.5, t = at(line(a) + (rand() - 0.5) * 0.3, a); return { ...t, y: t.y + 0.025, sx: 0.5 + rand() * 0.7, sz: 1.4 + rand() * 2.2, ry: -a + (rand() - 0.5) * 1.3, rx: (rand() - 0.5) * 0.12, c: pick([0x4d3f26, 0x5e4c2a, 0x3f4428, 0x6d5a35]) }; })); thins(batch(leafG, std(0xffffff, { side: THREE.DoubleSide, roughness: 0.6 }), line1), 'sands', 'weed', 1, lies('seaweed', 'sands', 0.04, 0.14, line1));
  // shells: half a cockle is a small ribbed dome, and the long ones are turned to a point
  const cockle = new THREE.SphereGeometry(0.07, 12, 5, 0, 6.2832, 0, 1.5708); { const p = cockle.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.07 * Math.cos(Math.atan2(p.getZ(i), p.getX(i)) * 12); p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.62, p.getZ(i) * k * 0.86); } cockle.computeVertexNormals(); }
  const lying = (n, far, f) => some(n, () => { const a = mid + (rand() - 0.5) * 0.5, t = at(line(a) + (rand() - 0.4) * far, a); return { ...t, ...f(t) }; });
  const round = nearestLast('sands', lying(80, 2.6, (t) => ({ y: t.y + 0.005, sx: 0.6 + rand() * 0.8, ry: rand() * 6, rx: (rand() - 0.5) * 0.5, c: pick([0xf4ead8, 0xe9d2b4, 0xe3b9a0, 0xfaf5ea, 0xcfc3b4]) }))); thins(batch(cockle, std(0xffffff, { roughness: 0.6, side: THREE.DoubleSide }), round), 'sands', 'shells', 1, lies('shells', 'sands', 0.05, 0.08, round));
  const long = nearestLast('sands', lying(16, 2.2, (t) => ({ y: t.y + 0.03, sx: 0.8 + rand() * 0.5, rx: 1.5, rz: rand() * 6, yx: true, c: pick([0xe8d3ae, 0xd9b48c, 0xf0e4cf]) }))); thins(batch(new THREE.ConeGeometry(0.035, 0.17, 8), std(0xffffff, { roughness: 0.55 }), long), 'sands', 'shells', 1, lies('shells', 'sands', 0.04, 0.09, long));
  // one long pale piece of a tree that the sea has had for years, and some small ones
  const logs = nearestLast('sands', [{ ...at(20.2, mid + 0.13), k: 2.1, ry: Math.PI / 2 - mid + 0.45, c: 0xc9bfae }, { ...at(20.5, mid + 0.085), k: 0.9, ry: Math.PI / 2 - mid - 0.6, c: 0xbcb09c }, ...some(5, () => { const a = mid + (rand() - 0.5) * 0.4; return { ...at(line(a), a), k: 0.45 + rand() * 0.5, ry: rand() * 6, c: 0xb8ab98 }; })].map(({ k, ...t }) => ({ ...t, y: t.y + 0.04 * k, sx: k, sy: k * 0.9, sz: k * 0.9, yx: true }))); thins(batch(driftwood(THREE), std(0xffffff), logs), 'sands', 'driftwood', 1, lies('driftwood', 'sands', 0.1, 0.12, logs, 1, true));
  // little coils that something under the wet sand has left
  const coils = some(26, () => { const a = mid + (rand() - 0.5) * 0.44, t = at(21.7 + rand() * 0.9, a); return { ...t, y: t.y + 0.012, sx: 0.7 + rand() * 0.6, rx: Math.PI / 2 }; }); batch(new THREE.TorusGeometry(0.035, 0.012, 5, 12), std(0xb7a27a), coils); lies('wormcast', 'sands', 0.02, 0.07, coils);
}

export function makeWilds(THREE, scene, sky) {
  const rand = wildDice; // it goes on from where the trees left off (trees.js)
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 1, ...o });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  const solids = [];
  // draw a list of { x, y, z, sx, sy, sz, rx, ry, rz, c } as one batch
  const batch = (geo, mat, list, here = false) => { // here: they are given as they lie now
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((t, i) => { const at = here ? t : put(t); m.compose(v.set(at.x, t.y, at.z), q.setFromEuler(e.set(t.rx || 0, t.ry || 0, t.rz || 0, t.yx ? 'YXZ' : 'XYZ')), s.set(t.sx, t.sy ?? t.sx, t.sz ?? t.sx)); im.setMatrixAt(i, lieOn(m, reachOf(geo, t.sx, t.sz ?? t.sx), givesWay(geo, t.sx, t.sy ?? t.sx))); if (t.c !== undefined) im.setColorAt(i, col.set(t.c)); });
    im.computeBoundingSphere(); scene.add(im); return im;
  };
  const ring = (n, p, r0, r1, f) => { const out = []; for (let i = 0; i < n; i++) { const a = rand() * 6.283, r = Math.sqrt(r0 * r0 + rand() * (r1 * r1 - r0 * r0)), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (Math.hypot(x, z) > 24.4) continue; const t = f(x, z, heightAt(x, z), r); if (t) out.push(...[].concat(t)); } return out; };
  const pick = (l) => l[Math.floor(rand() * l.length)];
  const spots = [], mark = (id, h, r, list, here = false) => { const had = new Set(); for (const t of list) { const k = `${t.x},${t.z}`; if (!had.has(k)) { had.add(k); spots.push({ id: `plant:${id}`, k, y: t.y, ...(here ? { x: t.x, z: t.z } : put(t)), h: h * (id === 'reeds' ? t.sy : 1), r }); } } return list; }, // for pointing at them
    standing = (id, list) => (n) => { const up = new Set(list.slice(0, n).map((t) => `${t.x},${t.z}`)); for (const p of spots) if (p.id === `plant:${id}`) p.gone = !up.has(p.k); }; // and not at those he has taken

  // the same for what lies about, one in so many of them. long: it lies stretched out along its own x, so it is found all along it. Gives back what to tell when some have been taken
  const lies = (id, place, h, r, list, every = 1, long = false, here = false) => {
    const mine = []; list.forEach((t, i) => { if (i % every) return; const at = here ? t : put(t); for (const u of long ? [-0.4, -0.2, 0, 0.2, 0.4] : [0]) mine.push({ id: `plant:${id}@${place}`, x: at.x + Math.cos(t.ry || 0) * u * (t.sx || 1), y: t.y, z: at.z - Math.sin(t.ry || 0) * u * (t.sx || 1), h, r: long ? Math.max(0.09, r * t.sx * 0.7) : r, i }); });
    for (const p of mine) spots.push(p); return (n) => { for (const p of mine) p.gone = p.i >= n; };
  };
  const wild = (x, z) => near(x, z, P.shore) > 6 && near(x, z, P.marsh) > 6.5 && near(x, z, P.ridge) > 5.5;

  const blob = foliage(THREE, 0.62, 4);
  // ---- the floor of the wood: ferns, dead leaves, a fallen trunk, bracket fungus ----
  const leafG = new THREE.CircleGeometry(0.09, 5); leafG.rotateX(-Math.PI / 2);
  batch(leafG, std(0xffffff, { side: THREE.DoubleSide }), nearestLast('wood', ring(420, P.wood, 0.3, 6.6, (x, z, y) => ({ x, y: y + 0.03 + rand() * 0.03, z, sx: 0.4 + rand() * 0.6, sz: 0.55, rx: (rand() - 0.5) * 0.7, ry: rand() * 6, c: pick([0x8a5a34, 0x9c6b3a, 0x6f4a2e, 0xa9803f]) }))));
  const frond = new THREE.ConeGeometry(0.09, 0.75, 4); frond.scale(1, 1, 0.25); frond.translate(0, 0.37, 0);
  const ferns = mark('fern', 0.4, 0.38, nearestLast('wood', ring(34, P.wood, 1.4, 6.6, (x, z, y) => Array.from({ length: 7 }, (_, k) => ({ x, y, z, sx: 1, sy: 0.7 + rand() * 0.5, yx: true, rx: 0.95, ry: (k / 7) * 6.283 + rand() * 0.4, rz: 0 }))), 7)); thins(batch(frond, windy(std(0x5c8a4a), { hang: 0.16 }), ferns), 'wood', 'ferns', 7, standing('fern', ferns));
  {
    const g = new THREE.Group(), bark = std(0x5d4633), x = P.wood.x + 1.9, z = P.wood.z + 1.2; const at = wide(x, z); g.position.set(at.x, heightAt(x, z) + 0.2, at.z); g.rotation.y = 0.7;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.6, 10), bark); t.rotation.z = Math.PI / 2; g.add(t);
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.05, 10), std(i % 2 ? 0xd9b98a : 0xc79a5e)); f.position.set(-0.9 + i * 0.42, 0.06 + (i % 2) * 0.1, 0.27); g.add(f); }
    scene.add(g); solids.push({ ...at, r: 0.5 }); lies('fallentrunk', 'wood', 0.05, 0.28, [{ x, y: g.position.y, z, ry: 0.7, sx: 2.6 }], 1, true);
  }

  // ---- stones: the shore, the ridge, and here and there between ----
  const stoneG = boulder(THREE, 0.42, 9), pebG = new THREE.IcosahedronGeometry(0.16, 2);
  const greys = [0x8d8c88, 0x9b9993, 0x77787a, 0xa8a39a, 0x6d6f73];
  thins(batch(pebG, std(0xffffff), nearestLast('shore', ring(620, { x: P.shore.x + 1.2, z: P.shore.z }, 0.2, 6.2, (x, z, y) => (Math.hypot(x, z) < 18.6 + rand() * 1.8 ? null : { x, y: y + 0.03, z, sx: 0.5 + rand() * rand() * 1.9, sy: 0.35 + rand() * 0.35, sz: 0.5 + rand() * 1.0, ry: rand() * 6, c: pick([...greys, 0xc4bcae, 0x54565b]) })))), 'shore', 'stones');
  const boulders = [];
  const WAY_UP = [[-17.25, -3.45], [-17.24, -2.18]]; // two of them shut the only way up on to the ridge: those are small stones he can step over
  const rock = (x, z, k, c, lift = 0.12) => { const bare = sandy(x, z) > 0.1; if (WAY_UP.some(([a, b]) => Math.hypot(a - x, b - z) < 0.05)) k = 0.3; const at = wide(x, z); if (Math.hypot(at.x - PEAK.x, at.z - PEAK.z) < PEAK.r) k = Math.min(k, 0.3); const b = { x, y: heightAt(x, z) + lift * k, z, sx: k * (1 + rand() * 0.5), sy: k * (0.7 + rand() * 0.6), sz: k, rx: rand() * 0.6, ry: rand() * 6, rz: rand() * 0.5, c }; if (bare) return; { const at = wide(x, z), w = Math.hypot(at.x - PEAK.x, at.z - PEAK.z) < PEAK.r + 1.5 ? peakWay(at.x, at.z).d : 99; if (w < 0.8) return; if (k > 0.45 && w < 1.8 + 0.45 * k) { const q = 0.45 / k; b.sx *= q; b.sy *= q; b.sz *= q; b.y -= lift * (k - 0.45); k = 0.45; } } /* the way up the mountain is left clear */ boulders.push(b); if (k > 0.5) solids.push({ ...wide(x, z), r: 0.45 * k }); };
  for (const [dx, dz, k] of [[2.4, -3.2, 1.7], [3.1, -2.2, 1.1], [2.2, 4.2, 1.5], [1.2, 5.0, 0.9], [-2.2, -4.0, 0.8]]) rock(P.shore.x + dx, P.shore.z + dz, k, pick(greys));
  for (let i = 0; i < 46; i++) { const a = rand() * 6.283, r = 2.0 + rand() * 3.6, x = P.ridge.x + Math.cos(a) * r, z = P.ridge.z - 0.6 + Math.sin(a) * r, h = heightAt(x, z); if (Math.hypot(x, z) > 24 || Math.hypot(x, z) < 15.2) continue; rock(x, z, 0.4 + rand() * rand() * 1.7, h > 2.3 && h < 2.65 ? 0xe9e5da : h > 1.45 && h < 1.8 ? 0xa35a3c : pick(greys)); }
  for (let i = 0; i < 40; i++) { const a = rand() * 6.283, r = 15.8 + rand() * 7.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (wild(x, z)) rock(x, z, 0.35 + rand() * rand() * 1.3, pick(greys)); }
  batch(stoneG, std(0xffffff, { vertexColors: true }), boulders); for (const b of boulders) lies(b.c === 0xe9e5da ? 'chalk' : b.c === 0xa35a3c ? 'redrock' : 'boulder', 'ridge', 0.1 * b.sy, 0.36 * b.sz, [b]);
  // slate: thin sheets all leaning one way where the bed of it breaks the surface, with split pieces lying below
  {
    const sheet = new THREE.CylinderGeometry(0.62, 0.7, 0.055, 5), cs = [0x4d5560, 0x5b6470, 0x454c57, 0x666e7a, 0x505a61], list = [];
    for (let i = 0; i < 5; i++) {
      const a = 2.2 + i * 1.15, x0 = P.ridge.x + Math.cos(a) * 2.0, z0 = P.ridge.z + Math.sin(a) * 2.0, lean = 0.95 + rand() * 0.2, turn = 0.5 + (rand() - 0.5) * 0.3, n = 9 + Math.floor(rand() * 4), nx = Math.cos(turn), nz = -Math.sin(turn);
      for (let k = 0; k < n; k++) { const o = (k - n / 2) * 0.115, side = (rand() - 0.5) * 0.35, x = x0 + nx * o + nz * side, z = z0 + nz * o - nx * side, big = 0.6 + rand() * 0.75 * (1 - Math.abs(k - n / 2) / n); list.push({ x, y: heightAt(x, z) + 0.1 * big, z, sx: big, sy: 0.7 + rand() * 0.8, sz: big * (0.7 + rand() * 0.5), yx: true, ry: turn, rx: (rand() - 0.5) * 0.12, rz: -lean + (rand() - 0.5) * 0.1, c: pick(cs) }); }
      for (let k = 0; k < 7; k++) { const b = rand() * 6.283, r = 0.8 + rand() * 0.8, x = x0 + Math.cos(b) * r, z = z0 + Math.sin(b) * r; list.push({ x, y: heightAt(x, z) + 0.02, z, sx: 0.15 + rand() * 0.25, sy: 0.7, sz: 0.12 + rand() * 0.2, ry: rand() * 6, rx: (rand() - 0.5) * 0.4, rz: (rand() - 0.5) * 0.4, c: pick(cs) }); }
    }
    batch(sheet, std(0xffffff, { flatShading: true, roughness: 0.8 }), list); lies('slate', 'ridge', 0.2, 0.2, list);
  }
  // Each piece represents one unit of the existing local reserve. Keep its
  // position stable across updates and leave every other scenery seed alone.
  {
    let seed = 78123;
    const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const limb = driftwood(THREE), bark = std(0xffffff);
    const sources = new Map();
    const twig = new THREE.CylinderGeometry(0.72,1,1,5);
    const up = new THREE.Vector3(0,1,0), start = new THREE.Vector3(), delta = new THREE.Vector3();
    function addBranches(place, sorted) {
      if (!sorted.length) return;
      const im = new THREE.InstancedMesh(twig,bark,sorted.length*4);
      const parents = [];
      sorted.forEach((piece,i) => {
        const distance = t => Math.hypot(piece.x-t.x,piece.z-t.z);
        const tree = TREES.reduce((a,b) => distance(a) <= distance(b) ? a : b);
        parents.push(tree.id);
        if (!sources.has(tree.id)) sources.set(tree.id,windfallSource(tree));
        const cos = Math.cos(piece.ry), sin = Math.sin(piece.ry);
        function point(target,[u,v],lift) {
          const x = piece.x + ((u-0.45)*cos + v*sin)*piece.sx;
          const z = piece.z + (v*cos - (u-0.45)*sin)*piece.sx;
          return target.set(x,groundAt(x,z)+lift,z);
        }
        const segments = sources.get(tree.id)(i);
        const lift = segments[0].radius*piece.sx*0.85;
        segments.forEach(({a,b,c,radius},j) => {
          point(start,a,lift);
          point(delta,b,lift).sub(start);
          const r = radius*piece.sx, length = delta.length();
          start.addScaledVector(delta,0.5);
          m.compose(start,q.setFromUnitVectors(up,delta.normalize()),s.set(r,length+0.45*r,r));
          im.setMatrixAt(4*i+j,m);
          im.setColorAt(4*i+j,col.set(c));
        });
      });
      im.userData.parentTrees = parents;
      im.computeBoundingSphere();
      scene.add(im);
      const update = lies('sticks',place,0.1,0.12,sorted,1,true,true);
      thins(im,place,'sticks',4,n => update(n/4));
    }
    for (const [place, count, inner, outer] of [
      ['wood',60,1,6], ['log',16,1.3,3.6], ['hill',5,1,3],
      ['workshop',20,3.4,5.2], ['blackshore',10,0.8,3.2]
    ]) {
      const beach = place === 'blackshore', p = NOW[place], pieces = [];
      const kind = beach ? 'driftwood' : 'sticks';
      for (let i = 0; i < count * 20 && pieces.length < count; i++) {
        const a = next() * Math.PI * 2, r = Math.sqrt(inner**2 + next() * (outer**2 - inner**2));
        const x = p.x + r*Math.cos(a), z = p.z + r*Math.sin(a), y = groundAt(x,z);
        if (!Number.isFinite(y) || y < SEA_Y + 0.04 || inWater(x,z) || beneathRoof(x,z,0.45) ||
            pieces.some(t => Math.hypot(x-t.x,z-t.z) < 0.6)) continue;
        const ry = next()*Math.PI, length = (beach ? 0.9 : 0.52) + next()**2 * 0.94;
        const dx = Math.cos(ry)*length/2, dz = -Math.sin(ry)*length/2;
        const ends = [groundAt(x-dx,z-dz), groundAt(x+dx,z+dz)];
        if (ends.some(h => !Number.isFinite(h) || Math.abs(h-y)>0.22)) continue;
        const width = length * (beach ? 1.16 : 0.76);
        pieces.push({x,z,y:y+width*0.045, sx:length, sy:width, sz:width, yx:true, ry,
          c: 0xd2bda1});
      }
      const sorted = nearestLast(place,pieces);
      if (!beach) { addBranches(place,sorted); continue; }
      thins(batch(limb,bark,sorted,true),place,kind,1,lies(kind,place,0.1,0.12,sorted,1,true,true));
    }
  }
  makeShore(THREE, batch, std, leafG, stoneG, scene, sky, lies);
  const heap = makeHeap(THREE, batch, std, scene); solids.push(heap.solid); lies('antheap', 'antheap', 0.3, 0.42, [{ ...heap.solid, y: groundAt(heap.solid.x, heap.solid.z) }], 1, false, true);
  // two pines the wind has bent
  for (const [dx, dz, k] of [[1.6, -2.6, 1], [-1.4, 2.5, 0.8]]) {
    const g = new THREE.Group(), x = P.ridge.x + dx, z = P.ridge.z + dz, at = wide(x, z); g.position.set(at.x, heightAt(x, z) - 0.05, at.z); g.scale.setScalar(k);
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, 0.6, 0), new THREE.Vector3(0.5, 1.15, 0.05), new THREE.Vector3(1.15, 1.45, 0.1)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 12, 0.07, 6), std(0x5f4835)));
    for (const [a, b, c, r] of [[0.65, 1.42, 0, 0.36], [1.1, 1.58, 0.1, 0.44], [1.5, 1.5, 0, 0.3]]) { const f = new THREE.Mesh(blob, std(0x3f6d4d)); f.position.set(a, b, c); f.scale.set(r * 2, r * 0.8, r * 1.5); g.add(f); }
    scene.add(g); solids.push({ ...at, r: 0.16 }); lies('windpine', 'ridge', 1.1 * k, 0.16, [g.position], 1, false, true); lies('windpine', 'ridge', 0.1, 0.5 * k, [0.65, 1.1, 1.5].map((a) => ({ x: at.x + a * k, y: g.position.y + 1.45 * k, z: at.z })), 1, false, true);
  }
  const tuftG = new THREE.IcosahedronGeometry(0.2, 1);
  const tufts = nearestLast('ridge', ring(70, P.ridge, 1.6, 6.4, (x, z, y) => (Math.hypot(x, z) < 15.4 ? null : { x, y: y + 0.05, z, sx: 0.7 + rand() * 0.8, sy: 0.5 + rand() * 0.4, ry: rand() * 6, c: pick([0x8e6a94, 0x7b5c86, 0x6d7a4c, 0x9a76a0]) }))); mark('heather', 0.12, 0.24, tufts.filter((t) => t.c !== 0x6d7a4c)); thins(batch(tuftG, std(0xffffff), tufts), 'ridge', 'flowers', 1, standing('heather', tufts));

  // (these throws used to place the driftwood and the weed, which makeShore does now. They are still made, so that everything placed after them stays where it was)
  ring(13, { x: P.shore.x + 1.4, z: P.shore.z }, 0.9, 4.8, (x, z, y) => (Math.hypot(x, z) < 20 ? null : { x, y: y + 0.09, z, sx: 0.7 + rand() * 1.2, sy: 0.6 + rand() * 1.4, rx: Math.PI / 2 + (rand() - 0.5) * 0.16, ry: 0, rz: rand() * 6, c: pick([0xb8ab98, 0xc7bba8, 0x9f9382]) }));
  ring(90, { x: P.shore.x + 1.8, z: P.shore.z }, 0.6, 5.6, (x, z, y) => (Math.hypot(x, z) < 21.6 ? null : { x, y: y + 0.07, z, sx: 0.8 + rand(), sz: 2.4 + rand() * 3, ry: rand() * 6, rx: (rand() - 0.5) * 0.08, c: pick([0x4a4a2a, 0x5a4c26, 0x39452c]) }));

  // ---- the marsh: still pools, reeds, bulrushes, tussocks ----
  const poolM = waterMaterial(THREE, { sky, shallow: 0x7d8f78, deep: 0x4b5f55, clear: 0.2, wave: 0.07, foam: 0, ice: 'marsh', far: 0.34 });
  // water lies level, so a pool reaches only as far as there is ground to hold it, and does not stand out over a bank
  const holds = (p, a, rim) => { const y = heightAt(p.x, p.z) - 0.05; let q = 0.1; while (q < rim && heightAt(p.x + Math.cos(a) * q, p.z + Math.sin(a) * q) > y) q += 0.04; return q; };
  for (const p of MARSH_POOLS) { if (Math.hypot(p.x, p.z) > 24) continue; const g = new THREE.RingGeometry(0.001, 1, 48, 7); g.rotateX(-Math.PI / 2); const v = g.attributes.position, d = new Float32Array(v.count);
    for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i), a = Math.atan2(z, x), rim = p.r * (1 + 0.13 * Math.sin(a * 3 + p.x) + 0.08 * Math.sin(a * 5 + p.z)), k = Math.min(rim, holds(p, a, rim)); d[i] = (1 - Math.hypot(x, z)) * 0.34; v.setXYZ(i, x * k, 0, z * k); }
    g.setAttribute('depth', new THREE.BufferAttribute(d, 1)); const w = new THREE.Mesh(g, poolM); const at = wide(p.x, p.z); w.position.set(at.x, heightAt(p.x, p.z) + 0.07, at.z); scene.add(w); lies('bogpool', 'marsh', 0.02, p.r * 0.8, [w.position], 1, false, true); }
  const reedG = new THREE.CylinderGeometry(0.012, 0.022, 1, 4); reedG.translate(0, 0.5, 0);
  const reeds = MARSH_POOLS.flatMap((p) => ring(30, p, p.r * 0.85, p.r + 0.55, (x, z, y) => ({ x, y, z, sx: 1, sy: 0.7 + rand() * 0.9, rx: (rand() - 0.5) * 0.24, rz: (rand() - 0.5) * 0.24, c: pick([0x8a9a55, 0x9aa562, 0x748a4c, 0xb3a86a]) })));
  const reedsNow = mark('reeds', 1, 0.09, nearestLast('marsh', reeds)); thins(batch(reedG, windy(std(0xffffff), { hang: 0.34 }), reedsNow), 'marsh', 'reeds', 1, standing('reeds', reedsNow));
  thins(batch(new THREE.CapsuleGeometry(0.035, 0.14, 3, 6), windy(std(0x5b3d27), { lean: 0.34 }), reedsNow.filter((_, i) => i % 4 === 0).map((t) => ({ x: t.x + Math.sin(-t.rz) * t.sy, y: t.y + t.sy * 0.98, z: t.z + Math.sin(t.rx) * t.sy, of: [t.x, t.z], sx: 1 }))), 'marsh', 'reeds');
  const blade = blades(THREE, 0.55, 3, 0.02, 0.03);
  batch(blade, windy(std(0xffffff, { side: THREE.DoubleSide }), { hang: 0.75 }), ring(56, P.marsh, 0.8, 6.4, (x, z, y) => (MARSH_POOLS.some((p) => near(x, z, p) < p.r) ? null : Array.from({ length: 8 }, (_, k) => { const c = pick([0x7d8f4a, 0x93994f, 0x6b7f45]); const bx = x + Math.cos(k * 0.785) * 0.07, bz = z + Math.sin(k * 0.785) * 0.07; return { x: bx, y: heightAt(bx, bz), z: bz, of: [x, z], sx: 1, sy: 0.7 + rand() * 0.7, rx: Math.sin(k * 0.785) * 0.55, rz: -Math.cos(k * 0.785) * 0.55, c }; }))));
  for (const [dx, dz] of [[-0.4, -2.4], [4.3, -0.6]]) { const x = P.marsh.x + dx, z = P.marsh.z + dz, t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.8, 7), std(0x6d6255)), at = wide(x, z); t.position.set(at.x, heightAt(x, z) + 0.36, at.z); t.rotation.z = 0.14; scene.add(t); solids.push({ ...at, r: 0.22 }); }

  // ---- long grass on the rough ground ----
  const grassG = blades(THREE, 0.46, 5, 0.024, 0.09);
  const grass = []; for (let i = 0; i < 2400 && grass.length < 900; i++) { const a = rand() * 6.283, r = Math.sqrt(230 + rand() * 280), x = Math.cos(a) * r, z = Math.sin(a) * r; if (near(x, z, P.wood) < 5.5 || near(x, z, P.shore) < 5.5 || near(x, z, P.ridge) < 4) continue; grass.push({ x, y: heightAt(x, z), z, sx: 1, sy: 0.6 + rand() * 0.9, rx: (rand() - 0.5) * 0.5, rz: (rand() - 0.5) * 0.5, c: pick([0x86a35f, 0x9aab66, 0x779a5b, 0xb0ad70]) }); }
  const tall = batch(grassG, windy(std(0xffffff, { side: THREE.DoubleSide }), { hang: 1.05 }), grass.filter((t) => sandy(t.x, t.z) < 0.15)); if (tall) tall.userData.grass = true; // (paths.js)
  makeSands(THREE, batch, std, leafG, grassG, lies);
  const west = makeWest(THREE, { scene, sky, batch, std, lies, mark, standing, stoneG, grassG, blade, reedG }); solids.push(...west.solids);

  // ---- the sea ----
  const seaM = waterMaterial(THREE, { sky, shallow: 0x9fcfc6, deep: 0x4f8ea0, clear: 0.5, wave: 0.3, scale: 2.4, foam: 0.7, tide: true }), bed = (x, z) => groundAt(x, z) - 0.9 * ease(1.2, 10.8, -inland(x, z)); // it goes on getting deeper, so the far water looks deep at low tide too
  const sea = new THREE.Mesh(waterDisc(THREE, LAND.x, LAND.z, SEA_Y, LAND.r - 6, 100 * K, bed, 240, 90), seaM); sea.position.set(LAND.x, SEA_Y, LAND.z); scene.add(sea);
  // slow lines of foam that come in and fade at the edge
  const foam = [0, 1, 2].map((k) => {
    const n = 160, pos = [], idx = []; for (let i = 0; i <= n; i++) { const a = (i / n) * 6.2832, w = 0.12 * Math.sin(a * 9 + k * 2) + 0.09 * Math.sin(a * 23 + k); for (const o of [0, 0.1 + 0.06 * Math.sin(a * 31 + k * 3)]) pos.push(Math.cos(a) * (1 + (w + o) / 24.6), 0, Math.sin(a) * (1 + (w + o) / 24.6)); if (i < n) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const f = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); f.position.set(LAND.x, SEA_Y + 0.02, LAND.z); scene.add(f); return f;
  });
  // how far in under the trees somebody is, 0 to 1: the view comes down below the branches there
  return { solids, get spots() { return spots.filter((p) => !p.gone); }, sea, foam, canopy: (x, z) => { const p = narrow(x, z); return 1 - ease(3.5, 7.5, near(p.x, p.z, P.wood)); }, update(t, now) { heap.update(t); west.update(t, now); const y = seaAt(now), up = y - SEA_Y; setTide(up); sea.position.y = y; foam.forEach((f, k) => { const u = (t * 0.07 + k / 3) % 1, r = LAND.r + 2.4 - 1.7 * u - up * 3; f.position.y = y + 0.02; f.scale.set(r, 1, r); f.material.opacity = 0.5 * Math.sin(u * Math.PI); }); } };
}
