// The heron, as it looks: long legs, a grey back, a neck that folds and shoots out. Where it is comes from heron-move.js and what it does from worker/src/heron.js. Only drawing here.
// The frog cannot change this file.
import * as THREE from 'three';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzb';
import { heronAt } from './heron-move.js?v=20261221zzzzzzzzb';
const std = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), V = (x, y, z) => new THREE.Vector3(x, y, z), ink = new THREE.MeshBasicMaterial({ color: 0x2a1c12, side: THREE.BackSide });
const ball = (r, m, x, y, z, s = [1, 1, 1], line = 1.05) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); o.position.set(x, y, z); o.scale.set(...s); if (line) { const h = new THREE.Mesh(o.geometry, ink); h.scale.setScalar(line); o.add(h); } return o; };
const rod = (r0, r1, len, m) => { const g = new THREE.CylinderGeometry(r0, r1, len, 8); g.translate(0, -len / 2, 0); return new THREE.Mesh(g, m); };
// the neck as a line of points from the shoulders (y up, z forward), for each way it is held; the last is where the head sits
const POSE = {
  drawn: [[0, 0], [0.1, 0.14], [0.02, 0.28], [-0.1, 0.36], [-0.06, 0.48], [0.08, 0.52]], // folded back, looking down
  tall: [[0, 0], [0.12, 0.2], [0.08, 0.44], [0.02, 0.66], [0.04, 0.86], [0.12, 0.98]],
  stab: [[0, 0], [0.22, 0.02], [0.44, -0.12], [0.62, -0.34], [0.76, -0.58], [0.88, -0.8]],
  fly: [[0, 0], [0.12, 0.1], [0.06, 0.2], [0.02, 0.16], [0.12, 0.1], [0.24, 0.12]],
};
export function heronBody() {
  const g = new THREE.Group(), B = new THREE.Group(); B.position.y = 1.28; g.add(B);
  const grey = std(0x8d98a6), dark = std(0x3f4852), pale = std(0xe6e6e0), bill = std(0xd9a441, 0.5), shank = std(0x8a7a52, 0.7), black = std(0x1d2126);
  const trunk = ball(0.3, grey, 0, 0, 0, [0.8, 0.86, 1.65]); trunk.rotation.x = -0.32; B.add(trunk, ball(0.22, pale, 0, -0.04, 0.24, [0.85, 0.95, 1], 0));
  const tail = ball(0.16, dark, 0, -0.2, -0.52, [0.75, 0.35, 1.6]); tail.rotation.x = -0.5; B.add(tail);
  for (let i = 0; i < 5; i++) { const f = ball(0.03, pale, (i - 2) * 0.035, -0.12 - (i % 2) * 0.04, 0.42, [0.5, 3.2, 0.5], 0); f.rotation.x = -0.15; B.add(f); } // the loose plumes on its breast
  const wings = [1, -1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.2, 0.08, 0.06); const shut = new THREE.Group(), open = new THREE.Group(); const c = ball(0.24, grey, s * 0.04, -0.06, -0.12, [0.32, 0.72, 1.75]); c.rotation.x = -0.36; const q = ball(0.17, dark, s * 0.055, -0.2, -0.38, [0.3, 0.5, 1.7]); q.rotation.x = -0.42; const patch = ball(0.07, black, s * 0.075, 0.0, 0.16, [0.4, 1, 1], 0); shut.add(c, q, patch); for (let i = 0; i < 11; i++) { const f = ball(0.15, i > 4 ? dark : grey, s * (0.1 + i * 0.125), -0.004 * i, -0.12 - (i < 6 ? 0.01 * i : 0.06 - (i - 6) * 0.03), [0.62, 0.09, 2 - i * 0.1], 0); f.rotation.y = s * i * -0.06; open.add(f); } w.add(shut, open); B.add(w); return { w, shut, open, s }; });
  const N = 15, neck = Array.from({ length: N }, (_, i) => { const o = ball(0.095 - i * 0.0028, i % 5 === 2 ? pale : std(0xb9bfc4), 0, 0, 0, [0.85, 1, 1], 1.07); B.add(o); return o; });
  const H = new THREE.Group(); B.add(H); H.add(ball(0.095, pale, 0, 0, 0.02, [0.82, 0.85, 1.3])); for (const s of [1, -1]) { const st = ball(0.05, black, s * 0.045, 0.045, -0.03, [0.6, 0.6, 2.4], 0); H.add(st, ball(0.024, std(0xf2cf3c, 0.3), s * 0.072, 0.018, 0.07, [0.6, 1, 1], 0), ball(0.012, black, s * 0.085, 0.018, 0.075, [0.6, 1, 1], 0)); const pl = rod(0.012, 0.002, 0.34, black); pl.position.set(s * 0.02, 0.04, -0.12); pl.rotation.x = 1.95; H.add(pl); }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.46, 10), bill); beak.rotation.x = Math.PI / 2; beak.position.set(0, -0.012, 0.35); H.add(beak);
  const legs = [1, -1].map((s) => { const hip = new THREE.Group(), knee = new THREE.Group(); hip.position.set(s * 0.1, -0.16, -0.06); const thigh = rod(0.05, 0.024, 0.52, shank); hip.add(thigh); knee.position.y = -0.52; const shin = rod(0.02, 0.018, 0.6, shank); knee.add(shin, ball(0.032, shank, 0, 0, 0, [1, 1, 1], 0)); const foot = new THREE.Group(); foot.position.y = -0.58; for (const a of [-0.5, 0, 0.5, Math.PI]) { const t = rod(0.013, 0.006, a === Math.PI ? 0.12 : 0.22, shank); t.rotation.order = 'YXZ'; t.rotation.set(-1.5, a, 0); foot.add(t); } knee.add(foot); hip.add(knee); B.add(hip); return { hip, knee, foot, s }; });
  const w = { drawn: 1, tall: 0, stab: 0, fly: 0 }, keys = Object.keys(POSE), at = V(0, 0, 0); let last = 0;
  // k: { fly, walk, stab: 0..1 how far out the neck is, near: it is watching something, down: head to the water }
  function tick(t, k = {}) {
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t; const fly = k.fly || 0, want = { drawn: 0, tall: 0, stab: 0, fly: 0 }; want[fly ? 'fly' : k.stab > 0 ? 'stab' : k.near && !k.walk ? 'tall' : 'drawn'] = 1; for (const q of keys) w[q] += (want[q] - w[q]) * Math.min(1, dt * (q === 'stab' || w.stab > 0.05 ? 16 : 2.4));
    const sum = keys.reduce((a, q) => a + w[q], 0) || 1, pts = POSE.drawn.map((_, i) => { let z = 0, y = 0; for (const q of keys) { z += POSE[q][i][0] * w[q] / sum; y += POSE[q][i][1] * w[q] / sum; } return V(0, y + 0.1, z + 0.36); }), c = new THREE.CatmullRomCurve3(pts);
    neck.forEach((o, i) => { c.getPoint(i / (N - 1), at); o.position.copy(at); }); c.getPoint(1, at); H.position.copy(at); H.rotation.x = 0.28 * w.drawn / sum + 0.85 * w.stab / sum; H.rotation.y = fly || k.stab ? 0 : k.near ? Math.sin(t * 0.3) * 0.5 : Math.sin(Math.floor(t / 7) * 2.1) * 0.35;
    wings.forEach(({ w: g1, shut, open, s }) => { shut.visible = !fly; open.visible = !!fly; g1.rotation.z = fly ? s * (Math.sin(t * 5) * 0.55 + 0.12) : 0; });
    const st = t * 1.7; legs.forEach(({ hip, knee, foot, s }, i) => { if (fly) { hip.rotation.x = 1.35; knee.rotation.x = 0.1; foot.rotation.x = 1.2; return; } const u = k.walk ? Math.sin(st + i * Math.PI) : 0, up = k.walk ? Math.max(0, Math.cos(st + i * Math.PI)) : 0; hip.rotation.x = -u * 0.3 - up * 0.5; knee.rotation.x = up * 1.1; foot.rotation.x = -(hip.rotation.x + knee.rotation.x) * 0.8; });
    B.rotation.x = fly ? 0.1 : (w.stab / sum) * 0.5; B.position.y = 1.28 + (fly ? Math.sin(t * 5 + 2) * 0.05 : k.walk ? Math.abs(Math.sin(st)) * 0.02 : Math.sin(t * 1.1) * 0.006);
  }
  tick(0); return { g, tick };
}
export function makeHeron(scene) {
  let b = null, yaw = 0, seenStab = 0, stabT = -9; const out = { group: null, at: null };
  return Object.assign(out, { update(h, now, t, dt, frog) {
    const p = heronAt(h, now); if (!p || p.gone) { if (b) b.g.visible = false; out.group = null; out.at = null; return null; }
    if (!b) { b = heronBody(); b.g.scale.setScalar(1.55); const hit = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial()); hit.visible = false; hit.position.y = 1.4; b.g.add(hit); scene.add(b.g); yaw = p.yaw ?? 0; }
    if (h.stab && h.stab !== seenStab) { seenStab = h.stab; if (now - h.stab < 120_000) stabT = t; } // the page hears of it a little late, and plays it when it does
    const near = frog && Math.hypot(frog.x - p.x, frog.z - p.z) < 9, want = p.yaw ?? (near ? Math.atan2(frog.x - p.x, frog.z - p.z) : Math.atan2(9.2 - p.x, -8.6 - p.z)); yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * Math.min(1, dt * (p.fly ? 4 : 1.4));
    b.g.visible = true; b.g.position.set(p.x, heightAt(p.x, p.z) + p.up, p.z); b.g.rotation.y = yaw; b.tick(t, { fly: p.fly, walk: p.walk, near, stab: t - stabT < 0.5 ? 1 : 0 }); out.group = b.g; out.at = p; return p;
  } });
}
