// Standing on ground that is not level: which way it tips, how a body leans with it, and where each foot comes down. Only drawing.
// The frog cannot change this file.
import { heightAt } from './terrain.js?v=20261221zzzzzzzzze';
export const slopeAt = (x, z, s = 0.45) => ({ x: (heightAt(x + s, z) - heightAt(x - s, z)) / (2 * s), z: (heightAt(x, z + s) - heightAt(x, z - s)) / (2 * s) });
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
    // How he stands there, once g (his body, drawn at `scale`) has been leaned with leanOf(slope): how far up he has to come so that his round body rests on the ground
    // and not in it (y: the ground under the middle of him), and for each foot how far under him it is drawn back, how far up or down it goes, and how it is turned to lie flat
    footing(g, x, y, z, slope, scale) {
      let lift = 0;
      for (const [bx, by, bz] of UNDER) { p.set(bx, by, bz).multiplyScalar(scale).applyQuaternion(g.quaternion); lift = Math.max(lift, heightAt(x + p.x, z + p.z) - y - p.y - 0.06); }
      const s = Math.hypot(slope.x, slope.z), back = 0.3 * Math.min(1, Math.max(0, (s - 0.4) / 1.1)); // the steeper it is, the closer under him he keeps them, or they would hang in the air
      n.set(0, 1, 0).applyQuaternion(g.quaternion); const per = scale * (n.y - slope.x * n.x - slope.z * n.z); // how much nearer the ground a foot comes for each bit it goes down
      b.copy(g.quaternion).invert(); n.set(-slope.x, 1, -slope.z).applyQuaternion(b); const pitch = Math.atan2(n.z, n.y), roll = -Math.atan2(n.x, n.y);
      return { lift, feet: [-1, 1].map((q) => { p.set(q * FOOT.side, 0, FOOT.fwd - back).multiplyScalar(scale).applyQuaternion(g.quaternion); return { up: Math.max(-0.5, Math.min(0.5, (heightAt(x + p.x, z + p.z) - y - lift - p.y) / per)), back, pitch, roll }; }) };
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
    for (let i = 0; i < p.count; i++) { const along = (pos[i * 3] * ux + pos[i * 3 + 2] * uz) * q, dx = pos[i * 3] + along * ux, dz = pos[i * 3 + 2] + along * uz; p.setXYZ(i, dx, (floor === null ? heightAt(x + dx, z + dz) : floor) + 0.022, dz); } p.needsUpdate = true; };
  return m;
}
