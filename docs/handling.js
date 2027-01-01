// Carrying things: he takes a thing out, holds it in front of him on the way, stoops (or reaches up) and it goes where it is going; and the same
// the other way about when he picks something up. Only drawing: what he does is decided elsewhere. The frog cannot change this file.
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { liftOf, settle, isStiff } from './resting.js?v=20261221zzzzzzzzzzzzt';
import { HOME } from './life.js?v=20261221zzzzzzzzzzzzt';
const ease = (v) => { const x = Math.max(0, Math.min(1, v)); return x * x * (3 - 2 * x); };
// The active pose already identifies the object he is turning. Recover its visual
// even if the worker's hands record has not arrived yet, without inventing an object.
export function lapHands(p, sim, state, now) {
  if (p.sleeping || p.mode === 'walk' || p.stay !== 'turn' || !String(p.hold || '').startsWith('lap:')) return null;
  const a = sim && sim.act, seg = a && (a.segs || []).find(g => g.use === 'stay' && g.what === 'turn' && g.hold === p.hold && now >= g.start && now < g.end);
  if (!seg) return null;
  const id = p.hold.slice(4), item = [...(state.pack || []), ...(state.out || []).filter(o => o.place === 'burrow' && !o.gone)].find(o => o.id === id);
  if (!item) return null;
  return { id: p.hold, act: 'turn', at: a.start, x: Number.isFinite(item.x) ? item.x : p.x, z: Number.isFinite(item.z) ? item.z : p.z, y: item.y, item, shows: id };
}
// h: what he is handling { id, act, x, z, y, up, item }. p: where he is and what he is doing (life.pose)
export function handlingAt(h, p, done) {
  const none = { carry: 0, stoop: 0, up: 0, show: false, hide: false, done: false };
  if (!h || done || p.sleeping) return none;
  if (['readbook', 'type', 'sleep', 'nap'].includes(p.mode)) return { ...none, hide: h.act !== 'pick', ground: h.act === 'pick' }; // his hands are full, or resting: it is put away until he gets up to see to it
  if (h.act === 'turn') { const on = p.hold === h.id, k = on ? ease(p.u / 0.06) * (1 - ease((p.u - 0.94) / 0.06)) : 0; return { ...none, carry: k, show: k > 0.02, k, hide: k > 0.02 }; } // taken up from where it lies, looked at from all sides, and put back there
  const here = p.use === 'work' && p.hold === h.id, u = here ? p.u : -1, down = here ? ease((u - 0.38) / 0.2) * (1 - ease((u - 0.68) / 0.2)) : 0, high = liftOf(h) > 1.2;
  const pose = { stoop: high ? 0 : down, up: high ? down : 0 };
  if (h.act === 'pick') { const got = ease((u - 0.58) / 0.16); return { ...none, ...pose, carry: here ? Math.max(down * 0.6, got * (1 - ease((u - 0.9) / 0.1))) : 0, show: here && u > 0.5 && u < 0.97, k: got, hide: false, ground: !here || u <= 0.5, done: here && u >= 0.97 && !h.trip }; }
  if (h.trip) { const put = h.shelf ? 0 : ease((u - 0.44) / 0.18); return { ...none, ...pose, carry: h.shelf ? 1 : 1 - ease((u - 0.62) / 0.14), show: true, k: 1 - put, hide: true }; } // it is with him till it is really there, and never out of sight between the two
  const put = ease((u - 0.44) / 0.18); return { ...none, ...pose, carry: 1 - ease((u - 0.62) / 0.14), show: u < 0.62 || h.act === 'plant' && u < 0.66, k: 1 - put, hide: u < 0.62, sink: h.act === 'plant' ? put : 0, done: here && u >= 0.66 };
}
// the way a thing lies that he has not picked up yet: as it lay before he thought of it (creations.js), and never the way he happens to face
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
export const liesTurned = (h) => (liftOf(h) ? Math.atan2(-h.x, -h.z) : Number(h.y) ? Math.atan2(HOME.x - h.x, HOME.z - h.z) : hash(h.shows || (h.item || h).id) * 6.28);
export function makeHandling(THREE, scene, build) {
  let cur = null, g = null, since = 0, doneId = null, rest = null; const turned = new THREE.Quaternion(); const at = new THREE.Vector3(), to = new THREE.Vector3();
  const floor = (h) => ((h.y || 0) > 0 || Math.hypot(h.x - HOME.x, h.z - HOME.z) < HOME.r ? heightAt(HOME.x, HOME.z) + HOME.lift + (h.y || 0.04) : heightAt(h.x, h.z)) + liftOf(h);
  return {
    // returns how his body is held, and the id of what should not be seen lying there yet
    update(t, h, p, frog, heading, landing = null) {
      const key = h ? `${h.id}|${h.at}` : null;
      if (key !== cur) { if (g) scene.remove(g); g = null; rest = null; cur = key; since = t; if (h) { g = build(h.item || { id: h.id, name: '' }); g.visible = false; scene.add(g); } }
      const s = handlingAt(h, p, doneId === key); if (s.done) doneId = key; if (!g) return s;
      g.visible = s.show || !!s.ground;
      g.userData.inHands = !s.ground && s.k > 0.5; if (g.visible) {
        if (landing && h.act === 'put') to.copy(landing.position); else to.set(h.x, floor(h) - (s.sink || 0) * 0.12, h.z); at.set(frog.x + Math.sin(heading) * 1.16, frog.y + 0.2 + Math.sin(t * 5) * 0.012 * (p.mode === 'walk' ? 3 : 1), frog.z + Math.cos(heading) * 0.86);
        const k = s.ground ? 0 : s.k; g.position.lerpVectors(to, at, k); g.position.y += Math.sin(k * Math.PI) * 0.12;
        const out = h.act === 'pick' || h.act === 'turn' ? 1 : ease((t - since) / 1.1); g.scale.setScalar(Math.max(0.01, out)); g.rotation.y = heading + (h.act === 'plant' ? 0 : 0.3); g.rotation.z = (s.sink || 0) * 1.25 * (h.act === 'plant' ? 1 : 0);
        if (landing && h.act === 'put') { // approach the very same position, scale and orientation as the shelf item
          g.scale.lerp(landing.scale, 1 - k); turned.copy(g.quaternion); g.quaternion.slerpQuaternions(landing.quaternion, turned, k);
        }
        if (h.act === 'turn') g.rotation.set(Math.sin(t * 0.7) * 0.5 * k, heading + (Math.sin(t * 0.45) * 1.3 + 0.3) * k, Math.sin(t * 0.55 + 1) * 0.35 * k);
        if (h.act === 'pick' && k < 1) { // on the ground it keeps still while he turns about, and only comes round to him as he lifts it
          if (!rest) { const was = g.position.clone(), now = g.quaternion.clone(), a = liesTurned(h), open = !liftOf(h) && !Number(h.y) && heightAt(h.x, h.z) > -0.08 && Math.hypot(h.x - HOME.x, h.z - HOME.z) >= HOME.r; if (open) settle(THREE, g, h.x, h.z, a, isStiff((h.item || {}).name)); else g.rotation.set(0, a, 0); rest = { q: g.quaternion.clone(), y: open ? g.position.y : to.y }; g.position.copy(was); g.quaternion.copy(now); }
          turned.copy(g.quaternion); g.quaternion.slerpQuaternions(rest.q, turned, k); g.position.y += (rest.y - to.y) * (1 - k);
        }
      }
      return { ...s, hidden: s.hide || (h.act === 'pick') ? h.shows || h.id : null };
    },
  };
}
