// What grows where, for pointing at it: a line from the foot of each plant to its top, and how far off the line still counts. What the plants are is not written here.
// The frog cannot change this file.
import { TREES } from './trees.js?v=20261221zzzzzzzzzzzzp';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzp';
// a tree is its trunk and its crown
const WOOD = new Map(TREES.map((t) => [t.id, [
  { id: `plant:tree:${t.id}`, tree: true, x: t.x, y: t.y, z: t.z, h: t.tall * 0.6, r: Math.max(0.14, t.thick * 0.6) },
  { id: `plant:tree:${t.id}`, tree: true, x: t.x, y: t.y + t.tall * 0.62, z: t.z, h: t.tall * 0.34, r: (t.kind === 'hazel' ? 0.4 : 0.5) * t.s },
]]));
export const treeSpots = (state) => TREES.flatMap((t) => { const S = (state || {})[t.id]; return S && S.down ? [{ ...WOOD.get(t.id)[0], h: 0.3, r: Math.max(0.2, t.thick * 0.7) }] : WOOD.get(t.id); });
// a fire, and the black ring where one was. A tree that burned is a tree again once it is cold
export const fireSpots = (L) => (L.fireCards ? L.fires || [] : []).filter((f) => !f.tree || f.state !== 'out').map((f) => ({ id: `plant:fire@${f.id}`, x: f.x, y: heightAt(f.x, f.z) + (f.state === 'flames' ? 0.35 : 0.08), z: f.z, r: 0.6 }));
// the nearest plant under the pointer. A small one in front of a tree is meant before the tree, and what is behind a rise of the ground is not seen
export function plantAt(ray, list, V, W) {
  const o = ray.origin, d = ray.direction; let best = null;
  for (const p of list) {
    const dx = p.x - o.x, dz = p.z - o.z, away = dx * d.x + (p.y - o.y) * d.y + dz * d.z; if (away < 0.2 || away > 60) continue;
    const r = p.r + (p.tree ? 0 : Math.min(0.12, away * 0.008)); // a little kinder to a finger when it is far off
    V.set(p.x, p.y, p.z); W.set(p.x, p.y + p.h, p.z); const off = Math.sqrt(ray.distanceSqToSegment(V, W)); if (off > r) continue;
    const k = away + (p.tree ? 0.4 : 0) + (off / r) * 0.5; if (!best || k < best.k) best = { k, t: away, who: p.id };
  }
  if (!best) return null;
  for (let t = 1; t < best.t - 1; t += 0.4) if (heightAt(o.x + d.x * t, o.z + d.z * t) > o.y + d.y * t + 0.05) return null;
  return best;
}
