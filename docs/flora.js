// Trees, boulders and flower patches scattered over the terrain, plus worn dirt paths between the places.
// Plain scenery from fixed seeds, so every visitor sees the same island.
import { heightAt, nearWater } from './terrain.js?v=20261221w';
import { PLACES, CAFE } from './life.js?v=20261221w';

// the paths people (and frogs) wear: from the middle to each place that is used
export const PATHS = [['burrow'], ['bugpatch'], ['puddle'], ['hill'], ['mailbox'], ['pond']].map(([id]) => ({ a: { x: 0, z: 0 }, b: PLACES[id] })).concat([{ a: { x: 0, z: 0 }, b: CAFE.doorOut }]); // the cafe path ends at its door
export function pathDistance(x, z) {
  let best = 9;
  for (const { a, b } of PATHS) {
    const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz;
    const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / L2));
    best = Math.min(best, Math.hypot(x - (a.x + dx * u), z - (a.z + dz * u)));
  }
  return best;
}

export function makeFlora(THREE, scene) {
  let seed = 11;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spots = Object.values(PLACES).filter((p) => p !== PLACES.cafe && p !== PLACES.nook).concat([{ x: CAFE.c.x, z: CAFE.c.z }, { x: CAFE.c.x, z: CAFE.c.z }]);
  const inCafeZone = (x, z) => Math.hypot(x - CAFE.c.x, z - CAFE.c.z) < 5.2;
  const free = (x, z, pad = 2.6) => Math.hypot(x, z) < 15.2 && Math.hypot(x, z) > 2.6 && !nearWater(x, z, 1.6) && pathDistance(x, z) > 0.9 && spots.every((p) => Math.hypot(p.x - x, p.z - z) > pad) && !inCafeZone(x, z);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  const std = (c, r = 1) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

  // trees: a trunk, and two kinds of crown (round and pointed)
  const trees = [];
  let guard = 0;
  while (trees.length < 46 && guard++ < 4000) {
    const a = rand() * Math.PI * 2, r = 4 + Math.sqrt(rand()) * 11.2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!free(x, z, 3.4)) continue;
    const h = heightAt(x, z);
    if (h < 0.55 && rand() > 0.25) continue; // mostly up on the hills
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 1.5)) continue;
    trees.push({ x, z, y: h, s: 0.8 + rand() * 0.9, pine: rand() > 0.5, rot: rand() * 6 });
  }
  const trunkG = new THREE.CylinderGeometry(0.08, 0.13, 1, 7);
  const roundG = new THREE.IcosahedronGeometry(0.62, 1);
  const pineG = new THREE.ConeGeometry(0.55, 1.5, 8);
  const trunks = new THREE.InstancedMesh(trunkG, std(0x6a4d36), trees.length);
  const rounds = trees.filter((t) => !t.pine), pines = trees.filter((t) => t.pine);
  const roundM = new THREE.InstancedMesh(roundG, std(0x5f9a58), Math.max(1, rounds.length));
  const pineM = new THREE.InstancedMesh(pineG, std(0x3f7a56), Math.max(1, pines.length));
  trees.forEach((t) => { t.k = 1; });
  const writeTrees = () => {
    const qr = new THREE.Quaternion(), qi = new THREE.Quaternion();
    trees.forEach((t, i) => { const k = t.k; qr.setFromEuler(e.set(0, t.rot, 0)); m.compose(pos.set(t.x, t.y + 0.5 * t.s * k, t.z), qr, sc.set(t.s * k, t.s * k * (t.pine ? 1.2 : 1.5), t.s * k)); trunks.setMatrixAt(i, m); });
    rounds.forEach((t, i) => { const k = t.k; m.compose(pos.set(t.x, t.y + 1.25 * t.s * k, t.z), qi, sc.set(t.s * 1.1 * k, t.s * 0.95 * k, t.s * 1.1 * k)); roundM.setMatrixAt(i, m); });
    pines.forEach((t, i) => { const k = t.k; m.compose(pos.set(t.x, t.y + 1.7 * t.s * k, t.z), qi, sc.set(t.s * k, t.s * 1.2 * k, t.s * k)); pineM.setMatrixAt(i, m); });
    trunks.instanceMatrix.needsUpdate = roundM.instanceMatrix.needsUpdate = pineM.instanceMatrix.needsUpdate = true;
  };
  roundM.count = rounds.length; pineM.count = pines.length;
  writeTrees();
  scene.add(trunks, roundM, pineM);

  // boulders, bigger and rougher on the slopes
  const rockG = new THREE.DodecahedronGeometry(0.4, 0);
  const rocks = [];
  guard = 0;
  while (rocks.length < 34 && guard++ < 3000) {
    const a = rand() * Math.PI * 2, r = 3 + Math.sqrt(rand()) * 12;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!free(x, z, 2.2)) continue;
    rocks.push({ x, z, y: heightAt(x, z), s: 0.35 + rand() * rand() * 1.6, rot: rand() * 6 });
  }
  const rockM = new THREE.InstancedMesh(rockG, std(0x8d8c84), rocks.length);
  rocks.forEach((t, i) => { q.setFromEuler(e.set(rand() * 0.6, t.rot, rand() * 0.6)); m.compose(pos.set(t.x, t.y + 0.1 * t.s, t.z), q, sc.set(t.s * 1.3, t.s * 0.8, t.s)); rockM.setMatrixAt(i, m); });
  scene.add(rockM);

  // flower patches in the low, open ground
  const petalG = new THREE.SphereGeometry(0.06, 6, 5);
  const cols = [0xf6d45c, 0xf2a0c0, 0xffffff, 0xa9a0f0, 0xf08a5d];
  const flowers = [];
  guard = 0;
  while (flowers.length < 200 && guard++ < 6000) {
    const cx = Math.cos(rand() * 6.28) * (3 + rand() * 11), cz = Math.sin(rand() * 6.28) * (3 + rand() * 11);
    const col = cols[Math.floor(rand() * cols.length)];
    for (let k = 0; k < 7; k++) {
      const x = cx + (rand() - 0.5) * 1.6, z = cz + (rand() - 0.5) * 1.6;
      if (!free(x, z, 1.8) || heightAt(x, z) > 1.1) continue;
      flowers.push({ x, z, y: heightAt(x, z), col });
    }
  }
  const flowerM = new THREE.InstancedMesh(petalG, new THREE.MeshStandardMaterial({ roughness: 0.6 }), flowers.length || 1);
  const cc = new THREE.Color();
  flowers.forEach((f, i) => { m.compose(pos.set(f.x, f.y + 0.16, f.z), q.identity(), sc.set(1, 1, 1)); flowerM.setMatrixAt(i, m); flowerM.setColorAt(i, cc.setHex(f.col)); });
  flowerM.count = flowers.length;
  scene.add(flowerM);

  // trees are solid: they never fade, shrink or move out of the way
  return {
    update() { /* nothing to do */ },
    solids: [...trees.map((t) => ({ x: t.x, z: t.z, r: 0.2 * t.s + 0.05 })), ...rocks.map((r) => ({ x: r.x, z: r.z, r: 0.5 * r.s }))],
  };
}
