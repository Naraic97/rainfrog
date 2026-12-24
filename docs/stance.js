// Standing on ground that is not level: which way it tips, how a body leans with it, and where each foot comes down. Only drawing.
// The frog cannot change this file.
import { heightAt } from './terrain.js?v=20261221zzzzzzzj';
export const slopeAt = (x, z, s = 0.45) => ({ x: (heightAt(x + s, z) - heightAt(x - s, z)) / (2 * s), z: (heightAt(x, z + s) - heightAt(x, z - s)) / (2 * s) });
export function makeStance(THREE) {
  const up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), a = new THREE.Quaternion(), b = new THREE.Quaternion();
  return {
    // turn a body to face `heading` and tip it with the ground, k of the way (1: flat to the slope, 0: bolt upright)
    lean(g, heading, slope, k) { n.set(-slope.x * k, 1, -slope.z * k).normalize(); a.setFromAxisAngle(up, heading); b.setFromUnitVectors(up, n); g.quaternion.copy(b).multiply(a); },
  };
}
// Where his feet come down (`side` out from the middle, `fwd` ahead of it, in island units) against where a body leaning k with the slope would put them,
// and how far up he has to come so that no part of him that is low down is in the ground
export function footing(x, y, z, heading, slope, k, { side = 0.385, fwd = 0.434, back = 0.42, belly = 0.09 } = {}) {
  const s = Math.sin(heading), c = Math.cos(heading), plane = (dx, dz) => y + k * (slope.x * dx + slope.z * dz);
  const feet = [-1, 1].map((q) => { const dx = c * q * side + s * fwd, dz = -s * q * side + c * fwd; return heightAt(x + dx, z + dz) - plane(dx, dz); });
  let lift = Math.max(0, (feet[0] + feet[1]) / 2);
  for (const [dx, dz] of [[-s * back, -c * back], [c * back, -s * back], [-c * back, s * back]]) lift = Math.max(lift, heightAt(x + dx, z + dz) - plane(dx, dz) - belly);
  return { lift, feet: feet.map((f) => Math.max(-0.3, Math.min(0.3, f - lift))) };
}
// a shadow that lies on the ground as it goes, up a bank and over it, and not a flat plate cut in half by the hill
export function makeGroundShadow(THREE, r, opacity = 0.16) {
  const N = 28, rings = [0, 0.4, 0.75, 1], pos = [], idx = []; rings.forEach((q) => { for (let i = 0; i < N; i++) pos.push(Math.cos((i / N) * 6.28319) * r * q, 0, Math.sin((i / N) * 6.28319) * r * q); });
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const p = j * N + i, q = j * N + ((i + 1) % N); idx.push(p, q, p + N, q, q + N, p + N); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.frustumCulled = false;
  // floor: a level floor to lie on instead (indoors, or up on a bench)
  m.lay = (x, z, floor = null) => { m.position.set(x, 0, z); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (floor === null ? heightAt(x + p.getX(i), z + p.getZ(i)) : floor) + 0.022); p.needsUpdate = true; };
  return m;
}
