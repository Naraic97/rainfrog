// The things he is working with, in front of him while he works: what is being worked is held out before him, and what he works it with is in his other hand.
// Both move with what he does (dipped in the water, tapped, wound round). Only drawing: what he does is decided elsewhere. The frog cannot change this file.
import { BOW, sizeOf, isBow } from './turns.js?v=20261221zzzzzzzzzzzzf';
const FRESH = 4 * 60_000;
// what he has in his hands for this piece of work, out of his pack or off the shelves. What lies on the ground is worked where it lies
export function atHand(work, S, now) {
  if (!work || !Array.isArray(work.ids) || !(now - work.at < FRESH)) return [];
  const all = [...((S && S.pack) || []), ...((S && S.workshop && S.workshop.items) || []).filter((i) => i.where === 'bench' || i.where === 'shelf')];
  return work.ids.map((id) => all.find((i) => i.id === id)).filter((i) => i && !(i.wv && i.wv.on)).slice(0, 2);
}
// how long each is, beside him, who is about two high and two wide. A bow is as long as he is wide, and a seed is a seed
const TINY = /\b(?:seeds?|pips?|beads?|berr(?:y|ies)|spine|tooth|buttons?)\b/i, SMALL = /\b(?:pebbles?|nuts?|acorns?|cones?|shell|crumbs|pinch|compass|watch|moss|lump|tuft)\b/i, LIGHT = /\b(?:feather|leaf|leaves|label|scrap|bark|petals?|cord|string|twine|ribbon)\b/i, SHORT = /\b(?:pieces|pegs?|short)\b/i;
export const lengthIn = (o) => { const n = String((o && o.name) || ''); return isBow(o) ? BOW : TINY.test(n) ? 0.16 : SHORT.test(n) ? 0.66 : SMALL.test(n) ? 0.32 : LIGHT.test(n) ? 0.5 : sizeOf('', o); };
// how each of the two lies in his hands, in his own size: x to his right hand, y up, z in front of him, clear of his round belly. What is worked is in his left hand, and what he works it with in his right
export function moves(kind, t, a = 0.9, b = null) {
  const Z = 1.5, one = b === null, A = { x: one ? 0 : -0.3, y: 0.56 + Math.sin(t * 1.4) * 0.012, z: Z, rx: 0.2, ry: 0, rz: 0 }, B = { x: 0.42, y: 0.66, z: Z, rx: 0.2, ry: 0, rz: 0.85 };
  if (kind === 'wash' || kind === 'pan') { const d = 0.5 + 0.5 * Math.sin(t * 1.8), s = kind === 'pan' ? Math.sin(t * 5) * 0.07 : Math.sin(t * 3.6) * 0.05; A.x += s; A.y = 0.5 - 0.42 * d; A.rx = 0.35 * d; B.y = 0.56 - 0.4 * d; }
  else if (kind === 'tap' || kind === 'pound' || kind === 'knap') { const h = Math.max(0, Math.sin(t * (kind === 'tap' ? 7.5 : 5.2))); A.y = 0.42; B.x = 0.5 - 0.3 * h; B.y = 0.95 - 0.3 * h; B.rz = 0.85 - 0.5 * h; }
  else if (kind === 'weave') { const q = t * 2.6; B.x = 0.22 + Math.cos(q) * 0.16; B.y = 0.68 + Math.sin(q) * 0.14; B.rz = 0.85 + Math.sin(q) * 0.3; }
  else if (one) { A.y = 0.68 + Math.sin(t * 0.9) * 0.05; A.ry = Math.sin(t * 0.7) * 0.3; A.rx = 0.45 + Math.sin(t * 0.5) * 0.2; } // he only turns it over and looks at it
  else { const near = 0.5 + 0.5 * Math.sin(t * 1.6); B.x = 0.5 - 0.1 * near; }
  // each hand is where the thing is: on both ends of a single one, and on the outer end of each of two
  const grip = (P, d, len) => { const r = Math.max(0.1, 0.4 * len) * d, c = Math.cos(P.rz), s = Math.sin(P.rz), q = Math.cos(P.ry), w = Math.sin(P.ry); return [P.x + r * c * q, P.y + r * s - 0.05, P.z - r * c * w - 0.06]; };
  return { at: one ? [A] : [A, B], L: grip(A, -1, Math.min(a, 1.3)), R: one ? grip(A, 1, Math.min(a, 1.3)) : grip(B, 1, b) };
}
export function makeAtWork(THREE, scene, build) {
  let key = '', got = [];
  // turned so that its long side goes from hand to hand, in the middle of itself, and as long as it is
  const fit = (o) => { let g; try { g = build(o); } catch { g = build({ ...o, model: null, art: null }); } const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), len = lengthIn(o), a = new THREE.Group(), b = new THREE.Group(); g.position.sub(mid); b.add(g); b.scale.setScalar(len / (Math.max(size.x, size.y, size.z) || 1)); if (size.z > size.x * 1.15) b.rotation.y = Math.PI / 2; a.add(b); a.rotation.order = 'YXZ'; a.userData = { inHands: true, len }; scene.add(a); return a; };
  return {
    // returns the ids of what is in his hands, so that it is not drawn on its shelf as well, and where his hands are for it
    update(t, things, kind, frog, scale = 0.7) {
      const k = things.map((o) => `${o.id}:${o.name}:${o.state || ''}:${o.model ? o.model.big || 1 : 0}`).join('|');
      if (k !== key) { for (const g of got) scene.remove(g); key = k; got = things.map(fit); }
      if (!got.length) return { ids: [], play: null };
      const M = moves(kind, t, got[0].userData.len, got[1] ? got[1].userData.len : null), sin = Math.sin(frog.yaw), cos = Math.cos(frog.yaw);
      got.forEach((g, i) => { const m = M.at[i]; g.position.set(frog.x + (sin * m.z + cos * m.x) * scale, frog.y + m.y * scale, frog.z + (cos * m.z - sin * m.x) * scale); g.rotation.set(m.rx, frog.yaw + m.ry, m.rz); g.scale.setScalar(scale); });
      return { ids: things.map((o) => o.id), play: { k: 1, hands: [M.L, M.R], bend: 0.1, nod: 0, sway: 0, puff: 0, foot: 0, mouth: 0 } };
    },
  };
}
