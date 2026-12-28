// Leaves through the year. The trees that shed turn colour in autumn, drop their leaves over some weeks and stand bare until spring; what has dropped lies under
// them, and slowly goes dark and to nothing. When each kind turns, sheds and comes into leaf again is written here once, for the page and for the island's own
// count (worker/src/leaves.js), so what is drawn is what is there. The frog cannot change this file.
import { heightAt, inWater, underBuilding } from './terrain.js?v=20261221zzzzzzzzzzzzm';
import { lieOn } from './resting.js?v=20261221zzzzzzzzzzzzm';
const DAY = 86400_000, clamp = (v) => Math.min(1, Math.max(0, v)), ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// day of the year on which: the buds open, the leaves are all out, they begin to turn, the first ones drop, the last ones are down
export const SHEDS = {
  birch: [100, 125, 268, 283, 318], lime: [102, 128, 270, 280, 312], ash: [120, 145, 284, 288, 312], hazel: [85, 115, 280, 292, 328],
  beech: [108, 130, 283, 295, 332], willow: [80, 108, 290, 300, 340], oak: [112, 140, 288, 300, 345],
};
export const sheds = (kind) => !!SHEDS[kind];
export const dayOf = (now) => { const d = new Date(now); return (now - Date.UTC(d.getUTCFullYear(), 0, 1)) / DAY + 1; };
// how much of its leaves a tree of that kind has on it, 0 bare to 1 in full leaf
export function leafOn(kind, now) { const S = SHEDS[kind]; if (!S) return 1; const d = dayOf(now); return d < S[3] ? ease(S[0], S[1], d) : 1 - ease(S[3], S[4], d); }
// how far they have turned from green to their autumn colour
export function turned(kind, now) { const S = SHEDS[kind]; if (!S) return 0; const d = dayOf(now); return d < S[1] ? 0 : ease(S[2], S[3] + (S[4] - S[3]) * 0.3, d); }
// the buds on the bare twigs: from late January they swell, and in the last weeks they show green. [how big, 0 to 1, and how green]
export function buds(kind, now) { const S = SHEDS[kind]; if (!S) return [0, 0]; const d = dayOf(now); return d < 24 || d > S[1] ? [0, 0] : [0.3 + 0.7 * ease(24, S[0], d), ease(S[0] - 24, S[0] + 4, d)]; }
// what flowers on the bare wood: hazel hangs out tails from late January, a willow has soft silver knobs from the middle of February. [how far on, 0 to 1, and how yellow]
export function catkins(kind, now) { const d = dayOf(now);
  if (kind === 'hazel') return d > 325 ? [0.25, 0] : d < 88 ? [(0.25 + 0.75 * ease(18, 42, d)) * (1 - ease(76, 88, d)), ease(20, 40, d)] : [0, 0];
  if (kind === 'willow') return d > 42 && d < 104 ? [ease(42, 58, d) * (1 - ease(94, 104, d)), ease(66, 80, d)] : [0, 0]; return [0, 0]; }
// how fast they are coming down just now: the share of a full crown that drops in a day
export const dropping = (kind, now) => Math.max(0, leafOn(kind, now) - leafOn(kind, now + DAY / 4)) * 4;
// the autumn colour on the tree, and the colour of one just fallen
export const AUTUMN = { birch: 0xd9b93a, lime: 0xd6bd45, ash: 0xa9a548, hazel: 0xc79d3c, beech: 0xc1722e, willow: 0xc6b54c, oak: 0xa8662c };
const FALLEN = { birch: 0xc09a3a, lime: 0xb9963f, ash: 0x7d7a45, hazel: 0xa9823a, beech: 0xb5682c, willow: 0xa5975a, oak: 0x9a602f }, MOULD = 0x2e2118;
const SMALL = { birch: 0.6, ash: 0.62, willow: 0.6 };
// how far out from the trunk they lie
export const spread = (t) => 0.75 * t.s + 0.4 + (t.big ? 0.2 : 0);
const seedOf = (id) => Number(String(id).replace(/\D/g, '')) * 7919 + 17;

// ---------- the drawing ----------
const PER = 480, AIRBORNE = 110, BIG = 0.115;
// one leaf: a rib along the middle, and the two sides standing up a little from it
export function leafShape(THREE) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.5, -0.3, 0.07, 0.02, 0, 0, 0.5, 0, 0, -0.5, 0, 0, 0.5, 0.3, 0.07, 0.02], 3)); g.computeVertexNormals(); return g; }
export function makeLitter(THREE, scene, trees) {
  const geo = leafShape(THREE);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, side: THREE.DoubleSide }), shed = trees.filter((t) => sheds(t.kind));
  const lie = new THREE.InstancedMesh(geo, mat, shed.length * PER), fly = new THREE.InstancedMesh(geo, mat, AIRBORNE); for (const m of [lie, fly]) { m.frustumCulled = false; m.count = 0; m.receiveShadow = true; scene.add(m); }
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), c = new THREE.Color(), c2 = new THREE.Color();
  // where each leaf of each tree would lie, worked out once: the first ones are the last to go
  const beds = new Map(shed.map((t) => { let s = seedOf(t.id); const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, R = spread(t), l = [];
    for (let i = 0; i < PER * 2 && l.length < PER; i++) { const a = r() * 6.2832, u = Math.pow(r(), 0.72), d = t.thick * 0.5 + 0.05 + u * R, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, k = [r(), r(), r(), r(), r()]; if (inWater(x, z) || underBuilding(x, z, 0.15) || heightAt(x, z) < -0.12) continue; l.push({ x, z, y: heightAt(x, z), u, a: k[0] * 6.2832, tx: (k[1] - 0.5) * 0.9, tz: (k[2] - 0.5) * 0.7, s: 0.75 + k[3] * 0.55, v: k[4] }); }
    return [t.id, l]; }));
  let sig = '', near = [], nearAt = -9;
  function draw(L, down) {
    let n = 0; const wet = L.wet || [0, 0];
    for (const t of shed) { const p = (L.piles || {})[t.id]; if (!p) continue; const [amount, rot] = p, bed = beds.get(t.id), many = Math.min(bed.length, Math.round(PER * Math.min(1, amount * 1.15) * (1 - 0.4 * rot))), w = (wet[t.big ? 1 : 0] || 0) / 100, size = BIG * (SMALL[t.kind] || 1);
      for (let i = 0; i < many; i++) { const b = bed[i], deep = 0.15 * Math.min(1, amount) * (1 - b.u * b.u);
        P.set(b.x, b.y + 0.014 + deep * b.v, b.z); E.set(b.tx * (1 - 0.6 * w), b.a, b.tz * (1 - 0.6 * w), 'YXZ'); S.set(size * b.s * (t.kind === 'willow' ? 0.45 : 1), size * b.s * (1 - 0.5 * w), size * b.s * (t.kind === 'willow' ? 1.5 : 1)); lie.setMatrixAt(n, lieOn(M.compose(P, Q.setFromEuler(E), S), 0.12));
        c.set(FALLEN[t.kind]).lerp(c2.set(0x8a5a30), Math.min(1, rot * 2.2) * 0.8).lerp(c2.set(MOULD), clamp((rot - 0.3 + b.v * 0.3) * 1.5)).multiplyScalar((1 - 0.22 * w) * (0.72 + 0.36 * b.s)); lie.setColorAt(n, c); n += 1; }
    }
    lie.count = n; lie.instanceMatrix.needsUpdate = true; if (lie.instanceColor) lie.instanceColor.needsUpdate = true;
  }
  return {
    // from the always-on part: how much lies under each tree, and how far gone it is
    sync(L) { const k = JSON.stringify(L || null); if (k === sig) return; sig = k; draw(L || {}); },
    // the ones that are coming down now, near where the view is
    update(t, at, now, air) {
      if (t - nearAt > 2) { nearAt = t; near = shed.map((x) => [x, dropping(x.kind, now)]).filter(([x, d]) => d > 0.002 && Math.hypot(x.x - at.x, x.z - at.z) < 15); }
      if (!near.length) { if (fly.count) fly.count = 0; return; }
      const wind = (air && air.s) || 0, most = Math.max(...near.map((x) => x[1])), n = Math.min(AIRBORNE, Math.round((8 + 1500 * most) * (0.5 + 1.6 * wind) * Math.min(1, near.length / 3))); fly.count = n;
      for (let i = 0; i < n; i++) { const r = (k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, pace = 0.1 + 0.07 * r(1), turn = t * pace + r(2), go = turn - Math.floor(turn), round = Math.floor(turn), q = (k) => { const v = Math.sin((i + round * 31) * 4.1414 + k * 91.7) * 15731.743; return v - Math.floor(v); };
        const [tr] = near[Math.floor(q(1) * near.length)], a = q(2) * 6.2832, d = q(3) * spread(tr) * 0.9, top = tr.tall * (0.55 + 0.45 * q(4)), fall = go * top, blown = wind * fall * 1.3, x = tr.x + Math.cos(a) * d + ((air && air.x) || 0) * blown + Math.sin(t * 1.7 + i) * 0.14, z = tr.z + Math.sin(a) * d + ((air && air.z) || 0) * blown + Math.cos(t * 1.3 + i * 2) * 0.14, size = BIG * (SMALL[tr.kind] || 1) * Math.min(1, go * 12, (1 - go) * 12 + 0.25);
        P.set(x, Math.max(heightAt(x, z) + 0.02, tr.y + top - fall), z); E.set(t * (1.5 + r(5) * 2) + i, t * 0.9 + i * 2, Math.sin(t * 2.2 + i) * 1.1); S.set(size * (tr.kind === 'willow' ? 0.45 : 1), size, size * (tr.kind === 'willow' ? 1.5 : 1)); fly.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S)); fly.setColorAt(i, c.set(AUTUMN[tr.kind]).multiplyScalar(0.85 + 0.3 * r(6))); }
      fly.instanceMatrix.needsUpdate = true; if (fly.instanceColor) fly.instanceColor.needsUpdate = true;
    },
  };
}
