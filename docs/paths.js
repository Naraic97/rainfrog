// Ground that is walked on often: the grass on it gets thin and short, and then there is bare earth. How worn it is comes from the island's own state (life.js: wornAt). The frog cannot change this file.
import { PATHS } from './life.js?v=20261221zzzzzzzzzzzzt';
import { sandy } from './terrain.js?v=20261221zzzzzzzzzzzzt';
const EARTH = [1.08, 0.79, 0.64], ease = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// how it looks at a spot: the squares run into one another, so that a path has soft edges
export function wearOver(c, x, z) {
  const S = PATHS.cell, gx = x / S - 0.5, gz = z / S - 0.5, i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j, at = (a, b) => c[`${a},${b}`] || 0;
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}
export function makePathWear(THREE, scene, ground) {
  const pos = ground.geometry.attributes.position, col = ground.geometry.attributes.color, fresh = col.array.slice(), grass = []; let seen = null, next = 0;
  scene.traverse((o) => { if (o.isInstancedMesh && o.userData.grass) grass.push({ o, was: o.instanceMatrix.array.slice() }); });
  function lay(P, now) {
    const back = Math.pow(0.5, Math.max(0, now - P.at) / PATHS.half), c = {}; for (const [k, w] of Object.entries(P.c)) c[k] = Math.min(1, w) * back;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), w = wearOver(c, x, z), k = w > 0.04 ? ease(0.12, 0.85, w) * 0.9 * (1 - sandy(x, z)) : 0, j = i * 3;
      for (let n = 0; n < 3; n++) col.array[j + n] = fresh[j + n] + (EARTH[n] - fresh[j + n]) * k;
    }
    col.needsUpdate = true;
    // the tall blades there are trodden short, and then there are none
    for (const { o, was } of grass) {
      const m = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { const j = i * 16, k = 1 - 0.95 * ease(0.08, 0.7, wearOver(c, was[j + 12], was[j + 14])); for (let n = 0; n < 12; n++) m[j + n] = was[j + n] * k; }
      o.instanceMatrix.needsUpdate = true;
    }
  }
  return { update(sim, now) { if (now < next) return; const P = sim && sim.paths; if (!P || !P.c) { if (seen) { seen = null; lay({ at: now, c: {} }, now); } return; } const key = `${P.at}|${Object.keys(P.c).length}|${Math.floor(now / 3600_000)}`; if (key === seen) return; seen = key; next = now + 20_000; lay(P, now); } };
}
