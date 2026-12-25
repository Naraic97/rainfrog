// The things he is working with, in front of him while he works: what is being worked is held out before him, and what he works it with is in his other hand.
// Both move with what he does (dipped in the water, tapped, wound round). Only drawing: what he does is decided elsewhere. The frog cannot change this file.
const FRESH = 4 * 60_000;
// what he has in his hands for this piece of work, out of his pack or off the shelves. What lies on the ground is worked where it lies
export function atHand(work, S, now) {
  if (!work || !Array.isArray(work.ids) || !(now - work.at < FRESH)) return [];
  const all = [...((S && S.pack) || []), ...((S && S.workshop && S.workshop.items) || []).filter((i) => i.where === 'bench' || i.where === 'shelf')];
  return work.ids.map((id) => all.find((i) => i.id === id)).filter(Boolean).slice(0, 2);
}
// how each of the two moves, as he sees it: across (to the side of his busier hand), up, out in front, and how it tips
export function moves(kind, t) {
  if (kind === 'wash' || kind === 'pan') { const d = 0.5 + 0.5 * Math.sin(t * 1.8), s = kind === 'pan' ? Math.sin(t * 5) * 0.05 : Math.sin(t * 3.6) * 0.04; return [{ x: s, y: 0.3 - 0.34 * d, z: 0.92 + 0.08 * d, tip: 0.35 * d }, { x: 0.34, y: 0.3 - 0.3 * d, z: 0.86, tip: 0.2 }]; }
  if (kind === 'tap' || kind === 'pound' || kind === 'knap') { const h = Math.max(0, Math.sin(t * (kind === 'tap' ? 7.5 : 5.2))); return [{ x: -0.06, y: 0.3, z: 0.88, tip: 0.1 }, { x: 0.5 - 0.22 * h, y: 0.5 - 0.12 * h, z: 0.8, tip: 0.5 * h }]; }
  if (kind === 'weave') { const a = t * 2.6; return [{ x: 0, y: 0.36, z: 0.9, tip: 0.25 }, { x: Math.cos(a) * 0.13, y: 0.42 + Math.sin(a) * 0.1, z: 0.92, tip: Math.sin(a) * 0.5 }]; }
  return [{ x: 0, y: 0.36 + Math.sin(t * 1.4) * 0.012, z: 0.88, tip: 0.2 }, { x: 0.42 + Math.sin(t * 4) * 0.05, y: 0.4, z: 0.86, tip: 0.3 }];
}
export function makeAtWork(THREE, scene, build) {
  let key = '', got = [];
  return {
    // returns the ids of what is in his hands, so that it is not drawn on its shelf as well
    update(t, things, kind, frog) {
      const k = things.map((o) => `${o.id}:${o.name}:${o.state || ''}:${o.model ? o.model.big || 1 : 0}`).join('|');
      if (k !== key) { for (const g of got) scene.remove(g); key = k; got = things.map((o) => { let g; try { g = build(o); } catch { g = build({ ...o, model: null, art: null }); } g.rotation.order = 'YXZ'; const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), big = Math.max(size.x, size.y, size.z); g.scale.multiplyScalar(big > 0.85 ? 0.85 / big : 1); g.userData.inHands = true; scene.add(g); return g; }); }
      const M = moves(kind, t), sin = Math.sin(frog.yaw), cos = Math.cos(frog.yaw);
      got.forEach((g, i) => { const m = M[i]; g.position.set(frog.x + sin * m.z + cos * m.x, frog.y + m.y, frog.z + cos * m.z - sin * m.x); g.rotation.set(m.tip, frog.yaw + (i ? 0.5 : 0), 0); });
      return things.map((o) => o.id);
    },
  };
}
