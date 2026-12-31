// Trees, boulders and flower patches scattered over the terrain, plus worn dirt paths between the places.
// Plain scenery from fixed seeds, so every visitor sees the same island.
import { REEDS } from './reeds.js?v=20261221zzzzzzzzzzzzt';
import { NETTLES, DOCKS } from './nettles.js?v=20261221zzzzzzzzzzzzt';
import { boulder } from './handmade.js?v=20261221zzzzzzzzzzzzt';
import { drawn, heightAt as groundAt, underBuilding as built } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { plantParts, plantMaterial, wind, FLOWERS } from './plants.js?v=20261221zzzzzzzzzzzzt';
import { wide } from './widen.js?v=20261221zzzzzzzzzzzzt';
import { PLACES, CAFE } from './life.js?v=20261221zzzzzzzzzzzzt';

import { pathDistance, clearingLayout } from './trees.js?v=clearing1';
import { lieOn } from './resting.js?v=20261221zzzzzzzzzzzzt';
export { pathDistance };
const { heightAt, underBuilding } = drawn, put = (l) => l.forEach((t) => Object.assign(t, wide(t.x, t.z))); // thrown on the first drawing of the island, and then moved to where they are now

export function makeFlora(THREE, scene) {
  const { rocks, flowers } = clearingLayout();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  const std = (c, r = 1) => new THREE.MeshStandardMaterial({ color: c, roughness: r });

  // boulders, bigger and rougher on the slopes
  const rockG = boulder(THREE, 0.42, 5);
  rocks.forEach((t) => { t.off = [[12.15, -0.5], [8.19, -1.16], [8.3, 7.39]].some(([a, b]) => Math.hypot(t.x - a, t.z - b) < 0.05) /* they stood in the only near ways from the burrow to the old log, to the pond, and to the south */ || underBuilding(t.x, t.z, 0.66 * t.s + 0.35) || REEDS.some((q) => { const p = wide(t.x, t.z); return Math.hypot(q.x - p.x, q.z - p.z) < 0.6 * t.s + 0.12; }); }); put(rocks); // hidden, not removed, so the rest of the island stays where it is
  const rockM = new THREE.InstancedMesh(rockG, new THREE.MeshStandardMaterial({ color: 0x95948b, roughness: 0.95, vertexColors: true }), rocks.length);
  rocks.forEach((t, i) => { q.setFromEuler(e.set(t.tiltX, t.rot, t.tiltZ)); m.compose(pos.set(t.x, t.y + 0.1 * t.s, t.z), q, sc.set(t.s * 1.3, t.s * 0.8, t.s).multiplyScalar(t.off ? 0.0001 : 1)); rockM.setMatrixAt(i, lieOn(m, t.s * 0.35, t.s > 0.6 ? 0.5 : 1)); });
  scene.add(rockM);

  put(flowers);
  // every kind comes as two individuals, each drawn as one batch; size, turn and shade vary from plant to plant
  const plantMat = plantMaterial(), batches = [];
  let fs = 5; const fr = () => { fs = (fs * 16807) % 2147483647; return fs / 2147483647; }; // its own dice, so nothing else on the island moves
  FLOWERS.forEach((kind, ci) => { for (let v = 0; v < 2; v++) {
    const list = flowers.filter((f, i) => f.col === ci && i % 2 === v).map((f) => ({ ...f, s: 0.8 + fr() * 0.55, a: fr() * 6.283, tilt: (fr() - 0.5) * 0.22, shade: 0.86 + fr() * 0.14 }));
    if (!list.length) continue;
    const parts = plantParts(kind, v), pair = [parts.green, parts.bloom].map((geo) => { const im = new THREE.InstancedMesh(geo, plantMat, list.length); im.frustumCulled = false; scene.add(im); return im; });
    batches.push({ list, pair });
  } });
  // the clump by the old log: it is as thick as the island says it is
  const clump = [['nettle', NETTLES, 1.15], ['dock', DOCKS, 1]].flatMap(([kind, all, s]) => [0, 1].map((v) => { const list = all.filter((f) => f.i % 2 === v).map((f) => ({ ...f, y: groundAt(f.x, f.z), s: s * (0.82 + fr() * 0.36), a: fr() * 6.283, tilt: (fr() - 0.5) * 0.16 })), parts = plantParts(kind, v), pair = [parts.green, parts.bloom].map((geo) => { const im = new THREE.InstancedMesh(geo, plantMat, list.length); im.frustumCulled = false; scene.add(im); return im; }); return { kind, list, pair }; }));
  let stand = -1; const cut = (n) => { if (n === stand) return; stand = n; for (const { kind, list, pair } of clump) list.forEach((f, i) => { const k = kind === 'nettle' && f.i >= n ? f.s * 0.12 : f.s; m.compose(pos.set(f.x, f.y - 0.01, f.z), q.setFromEuler(e.set(f.tilt, f.a, f.tilt * 0.6)), sc.set(k, k, k)); lieOn(m, 0.16); for (const im of pair) { im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; } }); };
  cut(NETTLES.length);
  const shade = new THREE.Color();
  let kept = '';
  // nothing grows up through the things he has made: the flowers under them are left out
  function clear(things) {
    const key = (things || []).map((c) => `${c.x},${c.z}`).join('|') || 'none';
    if (key === kept) return;
    kept = key;
    for (const { list, pair } of batches) list.forEach((f, i) => { const gone = built(f.x, f.z, 0.22) || (things || []).some((c) => Math.hypot(c.x - f.x, c.z - f.z) < 0.85), k = gone ? 0.0001 : f.s; f.gone = gone; m.compose(pos.set(f.x, f.y - 0.01, f.z), q.setFromEuler(e.set(f.tilt, f.a, f.tilt * 0.6)), sc.set(k, k, k)); lieOn(m, 0.16); for (const im of pair) { im.setMatrixAt(i, m); im.setColorAt(i, shade.setScalar(f.shade)); im.instanceMatrix.needsUpdate = true; } });
  }
  clear([]);

  return {
    update(cam, at, dt) { wind.value += dt || 0; },
    clear, cut,
    // where they stand just now, for pointing at them
    spots: () => [...rocks.filter((t) => !t.off).map((t) => ({ id: 'plant:boulder@open', x: t.x, y: t.y, z: t.z, h: 0.15 * t.s, r: 0.4 * t.s })), ...batches.flatMap(({ list }) => list.filter((f) => !f.gone).map((f) => ({ id: `plant:${FLOWERS[f.col]}`, x: f.x, y: f.y, z: f.z, h: 0.42 * f.s, r: 0.13 }))), ...clump.flatMap(({ kind, list }) => list.map((f) => ({ id: `plant:${kind}`, x: f.x, y: f.y, z: f.z, h: (kind === 'nettle' ? (f.i >= stand ? 0.12 : 0.95) : 0.4) * f.s, r: kind === 'nettle' ? 0.17 : 0.24 })))],
    solids: [...rocks.filter((r) => !r.off).map((r) => ({ x: r.x, z: r.z, r: 0.5 * r.s }))],
  };
}
