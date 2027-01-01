// Standing on ground that is not level: which way it tips, how a body leans with it, and where each foot comes down. Only drawing.
// The frog cannot change this file.
import { mountainSurface } from './grounddetail.js?v=peakdetail1';
import { heightAt, inWater, lakeOut, LAKE, WATER_Y } from './terrain.js?v=20261221zzzzzzzzzzzzt';
// Loose stones that lie on the ground (the stony shore): how high they come, so that whoever goes there stands on them and not in them. The hills themselves know nothing of it
const CELL = 0.12, heaps = [];
// list: { x, y, z, sx, sy, sz, ry, rx, rz, flat, r }: a flat slab (a box one across, scaled) or a round stone (a ball of radius r, scaled)
export function layStones(at, wide, list) {
  const n = Math.ceil((2 * wide) / CELL) + 1, x0 = at.x - wide, z0 = at.z - wide; let h = new Float32Array(n * n);
  for (const s of list) {
    const R = s.r || 0.5, far = Math.max(s.sx, s.sz) * R * (s.flat ? 1.42 : 1), c = Math.cos(s.ry || 0), q = Math.sin(s.ry || 0);
    for (let j = Math.max(0, Math.ceil((s.z - far - z0) / CELL)); j < n && z0 + j * CELL <= s.z + far; j++) for (let i = Math.max(0, Math.ceil((s.x - far - x0) / CELL)); i < n && x0 + i * CELL <= s.x + far; i++) {
      const dx = x0 + i * CELL - s.x, dz = z0 + j * CELL - s.z, u = (dx * c - dz * q) / (s.sx * R), v = (dx * q + dz * c) / (s.sz * R), d = u * u + v * v;
      if (s.flat ? Math.max(Math.abs(u), Math.abs(v)) > 1 : d > 1) continue;
      const top = s.flat ? s.y + s.sy * 0.46 + u * s.sx * R * Math.tan(s.rz || 0) - v * s.sz * R * Math.tan(s.rx || 0) : s.y + s.sy * R * Math.sqrt(1 - d);
      h[j * n + i] = Math.max(h[j * n + i], top - heightAt(x0 + i * CELL, z0 + j * CELL));
    }
  }
  // the small gaps are bridged by whoever stands on them, so it is smoothed a little
  for (let k = 0; k < 2; k++) { const o = new Float32Array(n * n); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { let a = 0; for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) a += h[(j + b) * n + i + e] * (b ? 1 : 2) * (e ? 1 : 2); o[j * n + i] = a / 16; } h = o; }
  const old = heaps.findIndex((o) => o.x0 === x0 && o.z0 === z0), heap = { x0, z0, n, h }; if (old < 0) heaps.push(heap); else heaps[old] = heap; // laid again when some of them have been taken
}
export function stonesAt(x, z) {
  for (const { x0, z0, n, h } of heaps) {
    const u = (x - x0) / CELL, v = (z - z0) / CELL, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) continue;
    const a = u - i, b = v - j, k = j * n + i; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + n] * (1 - a) + h[k + n + 1] * a) * b;
  }
  return 0;
}
// what is under a foot there: the ground, or the stones that lie on it
// ice that carries him: over the pond and the lake what he stands on is the top of it, and not the bottom
let pondIce = false, lakeIce = false; export const setIceFloor = (ice) => { pondIce = !!(ice && ice.pond >= 1); lakeIce = !!(ice && ice.lake >= 1); };
export const onIce = (x, z) => (pondIce || lakeIce) && inWater(x, z) && (lakeOut(x, z) < 0 ? lakeIce : pondIce);
export const standAt = (x, z) => (onIce(x, z) ? (lakeOut(x, z) < 0 ? LAKE.y : WATER_Y) + 0.015 : mountainSurface(x, z) + stonesAt(x, z));
export const slopeAt = (x, z, s = 0.45) => ({ x: (mountainSurface(x + s, z) - mountainSurface(x - s, z)) / (2 * s), z: (mountainSurface(x, z + s) - mountainSurface(x, z - s)) / (2 * s) });
// how far he leans: with a gentle slope most of the way, but on a steep one he keeps himself up and does not go over on his face. The slope his body is tipped to
export const leanOf = (slope, k = 0.6, most = 0.55) => { const s = Math.hypot(slope.x, slope.z), q = s > 1e-4 ? (most * Math.tanh((k * s) / most)) / s : k; return { x: slope.x * q, z: slope.z * q }; };
// where his feet are, and points round the underside of his body, in his own measure (frog.js)
const FOOT = { side: 0.55, fwd: 0.62 }, BODY = { a: 1.08, b: 0.95, c: 1.0, y: 1 };
const UNDER = [0.25, 0.6, 0.95, 1.3].flatMap((v) => Array.from({ length: 10 }, (_, i) => { const w = i * 0.62832; return [Math.cos(w) * Math.sin(v) * BODY.a, BODY.y - Math.cos(v) * BODY.b, Math.sin(w) * Math.sin(v) * BODY.c]; }));
export function makeStance(THREE) {
  const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), a = new THREE.Quaternion(), b = new THREE.Quaternion(), p = new THREE.Vector3();
  return {
    // turn a body to face `heading` and tip it with the ground, k of the way (1: flat to the slope, 0: bolt upright)
    lean(g, heading, slope, k) { n.set(-slope.x * k, 1, -slope.z * k).normalize(); a.setFromAxisAngle(up, heading); b.setFromUnitVectors(up, n); g.quaternion.copy(b).multiply(a); },
    // a small body with its feet close under it: put on the ground at x, z, tipped k of the way with it, and let down so that the feet on the low side reach it.
    // was: { x, z }, the tip it had a moment ago, which this eases, so that nobody twitches as the ground changes under them. r: how far out its feet are
    stand(g, x, z, heading, was, dt, k, r) {
      const s = slopeAt(x, z, Math.max(0.12, r)), e = was.set ? 1 - Math.exp(-dt * 9) : 1; was.set = true; was.x += (s.x - was.x) * e; was.z += (s.z - was.z) * e;
      let y = 0; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r]]) y += standAt(x + a, z + b) / 4; // the ground under his feet, and not under the middle of him: in a dip the one is higher than the other
      this.lean(g, heading, was, k); g.position.set(x, y - (1 - k) * Math.hypot(was.x, was.z) * r * 0.6, z); return was;
    },
    // How he stands there, once g (his body, drawn at `scale`) has been leaned with leanOf(slope): how far up he has to come so that his round body rests on the ground
    // and not in it (y: the ground under the middle of him), and for each foot how far under him it is drawn back, how far up or down it goes, and how it is turned to lie flat
    footing(g, x, y, z, slope, scale) {
      let lift = 0;
      for (const [bx, by, bz] of UNDER) { p.set(bx, by, bz).multiplyScalar(scale).applyQuaternion(g.quaternion); lift = Math.max(lift, standAt(x + p.x, z + p.z) - y - p.y - 0.06); }
      const s = Math.hypot(slope.x, slope.z), back = 0.3 * Math.min(1, Math.max(0, (s - 0.4) / 1.1)); // the steeper it is, the closer under him he keeps them, or they would hang in the air
      n.set(0, 1, 0).applyQuaternion(g.quaternion); const per = scale * (n.y - slope.x * n.x - slope.z * n.z); // how much nearer the ground a foot comes for each bit it goes down
      b.copy(g.quaternion).invert(); n.set(-slope.x, 1, -slope.z).applyQuaternion(b); const pitch = Math.atan2(n.z, n.y), roll = -Math.atan2(n.x, n.y);
      return { lift, feet: [-1, 1].map((q) => { p.set(q * FOOT.side, 0, FOOT.fwd - back).multiplyScalar(scale).applyQuaternion(g.quaternion); return { up: Math.max(-0.5, Math.min(0.5, (standAt(x + p.x, z + p.z) - y - lift - p.y) / per)), back, pitch, roll }; }) };
    },
  };
}
// a shadow that lies on the ground as it goes, up a bank and over it, and not a flat plate cut in half by the hill
export function makeGroundShadow(THREE, r, opacity = 0.16) {
  const N = 28, rings = [0, 0.4, 0.75, 1], pos = [], idx = []; rings.forEach((q) => { for (let i = 0; i < N; i++) pos.push(Math.cos((i / N) * 6.28319) * r * q, 0, Math.sin((i / N) * 6.28319) * r * q); });
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const p = j * N + i, q = j * N + ((i + 1) % N); idx.push(p, q, p + N, q, q + N, p + N); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.frustumCulled = false;
  // floor: a level floor to lie on instead (indoors, or up on a bench)
  // slope: how the ground tips there, so that on a steep bank it stays as round as he is and is not drawn out long down the hill
  m.lay = (x, z, floor = null, slope = { x: 0, z: 0 }) => { m.position.set(x, 0, z); const p = geo.attributes.position, s = Math.hypot(slope.x, slope.z), ux = s ? slope.x / s : 0, uz = s ? slope.z / s : 0, q = 1 / Math.sqrt(1 + s * s) - 1;
    for (let i = 0; i < p.count; i++) { const along = (pos[i * 3] * ux + pos[i * 3 + 2] * uz) * q, dx = pos[i * 3] + along * ux, dz = pos[i * 3 + 2] + along * uz; p.setXYZ(i, dx, (floor === null ? standAt(x + dx, z + dz) : floor) + 0.022, dz); } p.needsUpdate = true; };
  return m;
}
