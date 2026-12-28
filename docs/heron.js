// The heron, as it looks: long legs, a grey back, a neck that folds and shoots out. Where it is comes from heron-move.js and what it does from worker/src/heron.js. Only drawing here.
// The frog cannot change this file.
import * as THREE from 'three';
import { heightAt, POND, WATER_Y } from './terrain.js?v=20261221zzzzzzzzzzzzi';
import { ringMaterial } from './water.js?v=20261221zzzzzzzzzzzzi';
import { heronAt } from './heron-move.js?v=20261221zzzzzzzzzzzzi';
const std = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), V = (x, y, z) => new THREE.Vector3(x, y, z), ink = new THREE.MeshBasicMaterial({ color: 0x2a1c12, side: THREE.BackSide });
const ball = (r, m, x, y, z, s = [1, 1, 1], line = 1.05) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); o.position.set(x, y, z); o.scale.set(...s); if (line) { const h = new THREE.Mesh(o.geometry, ink); h.scale.setScalar(line); o.add(h); } return o; };
const rod = (r0, r1, len, m) => { const g = new THREE.CylinderGeometry(r0, r1, len, 8); g.translate(0, -len / 2, 0); return new THREE.Mesh(g, m); };
// the neck as a line of points from the shoulders (y up, z forward), for each way it is held; the last is where the head sits. A third number is how far to the side
const POSE = {
  drawn: [[0, 0], [0.1, 0.14], [0.02, 0.28], [-0.1, 0.36], [-0.06, 0.48], [0.08, 0.52]], // folded back, looking down
  tall: [[0, 0], [0.12, 0.2], [0.08, 0.44], [0.02, 0.66], [0.04, 0.86], [0.12, 0.98]],
  stab: [[0, 0], [0.22, 0.02], [0.44, -0.12], [0.62, -0.34], [0.76, -0.58], [0.88, -0.8]],
  watch: [[0, 0], [0.17, 0.14], [0.28, 0.32], [0.42, 0.45], [0.58, 0.46], [0.7, 0.38]], // stretched out over the water, beak down
  dip: [[0, 0], [0.24, 0], [0.47, -0.16], [0.63, -0.4], [0.72, -0.66], [0.76, -0.9]],
  gulp: [[0, 0], [0.1, 0.2], [0.08, 0.44], [0.04, 0.66], [0.06, 0.86], [0.12, 0.99]],
  preen: [[0, 0], [0.12, 0.17, 0.04], [0.12, 0.33, 0.12], [0.0, 0.4, 0.24], [-0.14, 0.33, 0.32], [-0.24, 0.2, 0.33]],
  fly: [[0, 0], [0.12, 0.1], [0.06, 0.2], [0.02, 0.16], [0.12, 0.1], [0.24, 0.12]],
};
// how the head is held in each: down is more, and round to the side
const HEAD = { drawn: 0.28, tall: 0, stab: 0.85, watch: 0.8, dip: 0.75, gulp: -0.95, preen: 0.75, fly: 0 }, TILT = { stab: 0.5, dip: 0.55, watch: 0.06 };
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
  const prey = ball(0.05, std(0xaeb8b4, 0.35), 0, -0.02, 0.47, [2.6, 0.75, 0.6], 0); prey.visible = false; H.add(prey); // what it has just caught, crosswise
  const legs = [1, -1].map((s) => { const hip = new THREE.Group(), knee = new THREE.Group(); hip.position.set(s * 0.1, -0.16, -0.06); const thigh = rod(0.05, 0.024, 0.52, shank); hip.add(thigh); knee.position.y = -0.52; const shin = rod(0.02, 0.018, 0.6, shank); knee.add(shin, ball(0.032, shank, 0, 0, 0, [1, 1, 1], 0)); const foot = new THREE.Group(); foot.position.y = -0.58; for (const a of [-0.5, 0, 0.5, Math.PI]) { const t = rod(0.013, 0.006, a === Math.PI ? 0.12 : 0.22, shank); t.rotation.order = 'YXZ'; t.rotation.set(-1.5, a, 0); foot.add(t); } knee.add(foot); hip.add(knee); B.add(hip); return { hip, knee, foot, s }; });
  const w = Object.fromEntries(Object.keys(POSE).map((q) => [q, q === 'drawn' ? 1 : 0])), keys = Object.keys(POSE), at = V(0, 0, 0); let last = 0, one = 0, fluff = 0;
  // k: { fly, walk, stab: 0..1 how far out the neck is, near: it is watching somebody, do: what it is about (heron-move.js), step: how far it has walked, got: there is something in its beak }
  function tick(t, k = {}) {
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t; const fly = k.fly || 0, want = Object.fromEntries(keys.map((q) => [q, 0])); want[fly ? 'fly' : k.stab > 0 ? 'stab' : k.dip || k.do === 'wipe' ? 'dip' : k.near && !k.walk ? 'tall' : { watch: 'watch', eye: 'watch', sneak: 'watch', grab: 'watch', wade: 'watch', peck: 'watch', swallow: 'gulp', preen: 'preen' }[k.do] || 'drawn'] = 1; for (const q of keys) w[q] += (want[q] - w[q]) * Math.min(1, dt * (w.stab > 0.05 || w.dip > 0.05 || want.stab || want.dip ? 16 : 2.4));
    prey.visible = !!k.got;
    const sum = keys.reduce((a, q) => a + w[q], 0) || 1, pts = POSE.drawn.map((_, i) => { let z = 0, y = 0, x = 0; for (const q of keys) { z += POSE[q][i][0] * w[q] / sum; y += POSE[q][i][1] * w[q] / sum; x += (POSE[q][i][2] || 0) * w[q] / sum; } return V(x, y + 0.1, z + 0.36); }), mix = (o) => keys.reduce((a, q) => a + (o[q] || 0) * w[q], 0) / sum, c = new THREE.CatmullRomCurve3(pts);
    neck.forEach((o, i) => { c.getPoint(i / (N - 1), at); o.position.copy(at); }); c.getPoint(1, at); H.position.copy(at); const cross = k.do === 'spit' || k.do === 'wipe', busy = fly || k.stab || k.dip || k.got || cross || k.do === 'hold' || k.do === 'grab' || k.do === 'swallow'; H.rotation.order = 'YXZ'; H.rotation.x = mix(HEAD) + (k.do === 'preen' ? Math.sin(t * 7) * 0.12 : 0); const look = busy ? 0 : k.do === 'preen' ? 2.7 : k.near ? Math.sin(t * 0.3) * 0.5 : Math.sin(Math.floor(t / 7) * 2.1) * (k.do === 'watch' ? 0.16 : 0.35); H.rotation.y += (look - H.rotation.y) * Math.min(1, dt * (busy ? 16 : 3)); if (cross) H.rotation.y = k.do === 'spit' ? Math.sin(t * 15) * 0.5 * Math.max(0, Math.sin(t * 2.2)) ** 0.5 : Math.sin(t * 3.4) * 0.75; one += ((k.do === 'rest' && !k.near && !k.walk && !fly ? 1 : 0) - one) * Math.min(1, dt * 1.5); fluff += ((k.do === 'rest' || k.do === 'preen' ? 1 : 0) - fluff) * Math.min(1, dt); trunk.scale.set(0.8 + 0.07 * fluff, 0.86 + 0.06 * fluff, 1.65);
    wings.forEach(({ w: g1, shut, open, s }) => { shut.visible = !fly; open.visible = !!fly; g1.rotation.z = fly ? s * (Math.sin(t * 5) * 0.55 + 0.12) : 0; });
    const tilt = fly ? 0.1 : mix(TILT), st = k.step === undefined ? t * 1.7 : k.step * 5.2; legs.forEach(({ hip, knee, foot, s }, i) => { if (fly) { hip.rotation.x = 1.35; knee.rotation.x = 0.1; foot.rotation.x = 1.2; return; } const u = k.walk ? Math.sin(st + i * Math.PI) : 0, up = k.walk ? Math.max(0, Math.cos(st + i * Math.PI)) : i ? one * 1.25 : 0; const lift = -u * 0.3 - up * 0.5; hip.rotation.x = lift - tilt; knee.rotation.x = up * 1.1; foot.rotation.x = -(lift + knee.rotation.x) * 0.8; /* it leans over its feet, which stay where they are */ });
    B.rotation.x = tilt; B.position.y = 1.28 + (fly ? Math.sin(t * 5 + 2) * 0.05 : k.walk ? Math.abs(Math.sin(st)) * 0.02 : Math.sin(t * 1.1) * 0.006);
  }
  tick(0); return { g, tick, H };
}
export function makeHeron(scene) { // e: { wet, thunderAt }: in the rain it stands drawn in, and at a clap of thunder it is all neck

  let b = null, yaw = 0, seenStab = 0, stabT = -9, at = null, step = 0, splashed = 0; const out = { group: null, at: null, beak: V(0, 0, 0) };
  // rings on the pond round its legs, and where its beak has gone in
  const rings = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.84, 1, 40, 3), ringMaterial(THREE, 0.84, POND)); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return { m, t0: -9, big: 1 }; }); let ringN = 0, ringAt = 0;
  const ring = (x, z, t, big) => { if (Math.hypot(x - POND.x, z - POND.z) > POND.r - 0.2) return; const r = rings[ringN++ % rings.length]; r.m.position.set(x, WATER_Y + 0.01, z); r.t0 = t; r.big = big; };
  return Object.assign(out, { update(h, now, t, dt, frog, e = {}) {
    for (const r of rings) { const u = (t - r.t0) / 1.8; r.m.visible = u >= 0 && u < 1; if (r.m.visible) { r.m.scale.setScalar(0.12 + u * r.big); r.m.material.opacity = (1 - u) * 0.45; } }
    const p = heronAt(h, now); if (!p || p.gone) { if (b) b.g.visible = false; out.group = null; out.at = null; at = null; return null; }
    if (!b) { b = heronBody(); b.g.scale.setScalar(1.55); const hit = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial()); hit.visible = false; hit.position.y = 1.4; b.g.add(hit); scene.add(b.g); yaw = p.yaw ?? 0; }
    if (h.stab && h.stab !== seenStab) { seenStab = h.stab; if (now - h.stab < 120_000) stabT = t; } // the page hears of it a little late, and plays it when it does
    // when it has changed its mind the page hears of that late too: then it walks to where it is by now, and is not simply there
    let walk = p.walk, late = null; const gap = at ? Math.hypot(p.x - at.x, p.z - at.z) : 0; if (!at || p.fly || at.fly || gap > 4) at = { x: p.x, z: p.z }; else { const k = Math.min(1, (0.7 * dt) / (gap || 1)); if (k < 1 && gap > 0.02) { walk = 1; late = Math.atan2(p.x - at.x, p.z - at.z); } step += gap * k; at.x += (p.x - at.x) * k; at.z += (p.z - at.z) * k; } at.fly = p.fly;
    const near = frog && h.phase !== 'toad' && (h.phase === 'stalking' || (h.phase !== 'eating' && Math.hypot(frog.x - at.x, frog.z - at.z) < 3)), to = near && !walk ? Math.atan2(frog.x - at.x, frog.z - at.z) : late ?? p.yaw ?? Math.atan2(POND.x - at.x, POND.z - at.z); yaw += Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)) * Math.min(1, dt * (p.fly ? 4 : 1.4));
    const dip = (p.do === 'peck' || p.do === 'grab') && p.since > 350 && p.since < 850; if (dip && t - splashed > 3) { splashed = t; ring(at.x + Math.sin(yaw) * 1.7, at.z + Math.cos(yaw) * 1.7, t, 1.1); } if (walk && t > ringAt) { ringAt = t + 1.3; ring(at.x, at.z, t, 0.7); }
    b.g.visible = true; b.g.position.set(at.x, heightAt(at.x, at.z) + p.up, at.z); b.g.rotation.y = yaw; const startled = e.thunderAt && now - e.thunderAt >= 0 && now - e.thunderAt < 4000; b.tick(t, { fly: p.fly, walk, near: (near && h.phase !== 'toad') || startled, do: e.wet && h.phase !== 'toad' && p.do !== 'peck' && p.do !== 'swallow' && !walk ? 'rest' : p.do, step, dip, got: (p.do === 'peck' && p.got && p.since > 700) || (p.do === 'swallow' && h.phase !== 'eating' && p.since < 2600), stab: t - stabT < 0.5 ? 1 : 0 }); b.H.localToWorld(out.beak.set(0, -0.02, 0.44)); out.beak.yaw = yaw; out.group = b.g; out.at = p; return p;
  } });
}
