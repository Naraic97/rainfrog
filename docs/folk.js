// The small creatures that come by: a snail, a moth, a robin, a beetle, a mouse and a toad. Each is one particular animal with a mark of its own, and moves in its own way.
// Only drawing: when they come is in life.js, what passes between them and the others is in worker/src/folk.js. The frog cannot change this file.
import * as THREE from 'three';
import { heightAt } from './terrain.js?v=20261221zzr';
import { clearSpot } from './life.js?v=20261221zzr';
const std = (c, r = 0.85, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o }), V = (x, y, z) => new THREE.Vector3(x, y, z), ink = new THREE.MeshBasicMaterial({ color: 0x2a1c12, side: THREE.BackSide });
const ball = (r, m, x, y, z, s = [1, 1, 1], line = 1.05) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), m); o.position.set(x, y, z); o.scale.set(...s); if (line) { const h = new THREE.Mesh(o.geometry, ink); h.scale.setScalar(line); o.add(h); } return o; };
const tube = (pts, r, m, taper = 0) => { const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, 40, r, 10); if (taper) { const p = g.attributes.position, q = V(), n = 41; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 11) / (n - 1), a = c.getPointAt(u); q.fromBufferAttribute(p, i).sub(a).multiplyScalar(1 - u * taper).add(a); p.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); } return new THREE.Mesh(g, m); };
const eye = (r, x, y, z, big = true) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(ball(r, std(big ? 0x17120e : 0xffffff, 0.2), 0, 0, 0, [1, 1, 1], big ? 0 : 1.08)); g.add(ball(r * 0.32, std(0xffffff, 0.2), r * 0.3 * Math.sign(x || 1), r * 0.45, r * 0.72, [1, 1, 1], 0)); return g; };
// every body faces +z. tick(t, k): t the time, k: { go: 0..1 moving, near: 0..1 the frog is close }
export const BODY = {
  snail() {
    const g = new THREE.Group(), skin = std(0xcdb393, 0.45), shell = std(0xa8683a, 0.4), band = std(0x5f3a22, 0.45), foot = ball(0.12, skin, 0, 0.055, 0.02, [0.72, 0.42, 2.25]); g.add(foot);
    const neck = tube([V(0, 0.06, 0.16), V(0, 0.12, 0.25), V(0, 0.18, 0.3)], 0.06, skin, 0.15); g.add(neck, ball(0.062, skin, 0, 0.185, 0.31, [1, 0.95, 1.1]));
    const pts = []; for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * 15.2, r = 0.145 * Math.pow(1 - u, 0.85) + 0.004; pts.push(V(u * 0.075, 0.2 + Math.cos(a) * r, -0.03 + Math.sin(a) * r)); }
    const G = new THREE.Group(); for (const s of [1, -1]) { const w = tube(pts.map((p) => V(p.x * s, p.y, p.z)), 0.062, shell, 0.86), b = tube(pts.map((p) => V((p.x + 0.02) * s, p.y, p.z)), 0.047, band, 0.86); G.add(w, b); } g.add(G);
    const chip = ball(0.028, std(0xeee2cb), 0.05, 0.345, 0.03, [1, 0.7, 1.4], 0); G.add(chip); // the mark it is known by
    const horns = [-1, 1].map((s) => { const h = new THREE.Group(); h.position.set(s * 0.028, 0.215, 0.32); h.add(tube([V(0, 0, 0), V(s * 0.02, 0.06, 0.02), V(s * 0.035, 0.115, 0.03)], 0.011, skin, 0.3), ball(0.018, std(0x2a1c12, 0.3), s * 0.036, 0.12, 0.031, [1, 1, 1], 0)); g.add(h); return h; });
    return { g, tick(t, k) { foot.scale.z = 2.25 + Math.sin(t * 1.6) * 0.12 * k.go; const pull = k.shy || 0; horns.forEach((h, i) => { h.scale.setScalar(Math.max(0.15, 1 - pull)); h.rotation.z = Math.sin(t * 0.9 + i * 2) * 0.18; h.rotation.x = Math.sin(t * 0.7 + i) * 0.15; }); G.rotation.z = Math.sin(t * 0.8) * 0.035; } };
  },
  moth() {
    const g = new THREE.Group(), B = new THREE.Group(); B.position.y = 0.55; g.add(B); const fur = std(0xcab794, 1), dk = std(0x7d674b, 1); B.add(ball(0.055, fur, 0, 0, 0.03, [1, 1, 1.25]), ball(0.046, dk, 0, -0.01, -0.08, [0.9, 0.85, 2.1]), ball(0.04, fur, 0, 0.012, 0.1), eye(0.015, 0.03, 0.02, 0.125), eye(0.015, -0.03, 0.02, 0.125));
    const wing = (w, l, c1, c2, spot) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w * 0.3, l * 0.75, w * 0.85, l * 1.05, w, l * 0.72); s.bezierCurveTo(w * 1.06, l * 0.35, w * 0.8, -l * 0.12, 0, -l * 0.1); const o = new THREE.Group(); const base = new THREE.Mesh(new THREE.ShapeGeometry(s, 18), std(c1, 1, { side: THREE.DoubleSide })); o.add(base); const inner = new THREE.Mesh(new THREE.ShapeGeometry(s, 18), std(c2, 1, { side: THREE.DoubleSide })); inner.scale.set(0.8, 0.8, 1); inner.position.set(0.012, 0.01, 0.002); o.add(inner); for (const d of [1, -1]) { const r = new THREE.Mesh(new THREE.CircleGeometry(0.026, 18), std(spot, 0.8, { side: THREE.DoubleSide })); r.position.set(w * 0.62, l * 0.42, d * 0.004 + 0.002); const e = new THREE.Mesh(new THREE.CircleGeometry(0.012, 14), std(0x241a12, 0.6, { side: THREE.DoubleSide })); e.position.set(w * 0.62, l * 0.42, d * 0.006 + 0.002); o.add(r, e); } o.rotation.x = 1.57; return o; };
    const pairs = [1, -1].map((s) => { const p = new THREE.Group(); p.scale.x = s; const a = wing(0.26, 0.19, 0x9c8462, 0xe2d3b2, 0xd98b3a), b = wing(0.18, -0.17, 0xc9a06a, 0xefe0c0, 0xb3562c); a.position.set(0.02, 0.012, 0.03); b.position.set(0.02, 0.004, -0.02); p.add(a, b); B.add(p); return p; });
    for (const s of [1, -1]) { const f = new THREE.Group(); f.add(tube([V(s * 0.012, 0.03, 0.13), V(s * 0.05, 0.08, 0.17), V(s * 0.1, 0.1, 0.18)], 0.004, dk)); for (let i = 1; i < 7; i++) f.add(tube([V(s * (0.02 + i * 0.012), 0.04 + i * 0.009, 0.14 + i * 0.006), V(s * (0.03 + i * 0.012), 0.05 + i * 0.009, 0.165 + i * 0.006)], 0.0022, dk)); B.add(f); }
    pairs[1].children[1].visible = true; // both hind wings; the left has a piece out of its edge
    const tear = new THREE.Mesh(new THREE.CircleGeometry(0.02, 3), std(0x5a4a36, 1, { side: THREE.DoubleSide })); tear.rotation.x = 1.57; tear.position.set(-0.27, 0.018, 0.13); B.add(tear);
    return { g, tick(t, k) { const f = k.rest ? 0.12 + Math.sin(t * 1.2) * 0.1 : Math.sin(t * 24) * 0.95; pairs[0].rotation.z = 0.25 + f; pairs[1].rotation.z = -(0.25 + f); B.position.y = (k.rest ? 0.12 : 0.62 + Math.sin(t * 1.7) * 0.14 + Math.sin(t * 5.1) * 0.03); } };
  },
  robin() {
    const g = new THREE.Group(), B = new THREE.Group(); B.position.y = 0.2; g.add(B); const br = std(0x8a6b4b), red = std(0xdd6326), wh = std(0xf0e8da), dk = std(0x4f3b2a), gr = std(0x9aa3a5);
    B.add(ball(0.155, br, 0, 0, 0, [0.92, 0.95, 1.12]), ball(0.125, wh, 0, -0.045, 0.05, [0.95, 0.85, 0.95], 0), ball(0.118, red, 0, 0.035, 0.085, [1, 1.08, 0.85], 0));
    const H = new THREE.Group(); H.position.set(0, 0.17, 0.07); B.add(H); H.add(ball(0.1, br, 0, 0, 0), ball(0.088, red, 0, -0.018, 0.034, [0.98, 0.98, 0.9], 0), ball(0.05, gr, 0.078, -0.035, 0.0, [0.4, 1, 1], 0), ball(0.05, gr, -0.078, -0.035, 0.0, [0.4, 1, 1], 0), eye(0.019, 0.062, 0.018, 0.07), eye(0.019, -0.062, 0.018, 0.07));
    const bill = [1, -1].map((s) => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.07, 8), dk); c.rotation.x = 1.57; c.scale.z = 0.5; c.position.set(0, -0.004 + s * 0.005, 0.135); H.add(c); return c; });
    const wings = [1, -1].map((s) => { const w = new THREE.Group(); w.position.set(s * 0.128, 0.03, 0.02); for (let i = 0; i < 5; i++) { const f = ball(0.06, i % 2 ? dk : br, s * 0.008 * i, -0.02 * i, -0.045 * i, [0.22, 0.75, 1.55 - i * 0.12], 0); f.rotation.x = 0.28; w.add(f); } B.add(w); return w; });
    const tail = new THREE.Group(); tail.position.set(0, 0.0, -0.15); for (let i = -1; i < 2; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.16), i ? br : dk); f.position.set(i * 0.024, 0, -0.07); f.rotation.y = i * -0.12; tail.add(f); } B.add(tail); const mark = ball(0.018, wh, 0.13, 0.05, -0.06, [0.4, 1, 2.2], 0); B.add(mark); // one white feather
    const legs = [1, -1].map((s) => { const l = new THREE.Group(); l.position.set(s * 0.05, 0.09, 0.02); l.add(tube([V(0, 0, 0), V(0, -0.05, -0.012), V(0, -0.085, 0.004)], 0.0065, dk)); for (const a of [-0.5, 0, 0.5, 3.14]) l.add(tube([V(0, -0.085, 0.004), V(Math.sin(a) * 0.022, -0.088, 0.004 + Math.cos(a) * 0.022), V(Math.sin(a) * 0.04, -0.088, 0.004 + Math.cos(a) * 0.04)], 0.0045, dk)); g.add(l); return l; });
    return { g, tick(t, k) { const hop = k.go > 0.2 ? Math.abs(Math.sin(t * 9)) : 0, bob = Math.sin(t * 2.3) > 0.93 ? 0.35 : 0; B.position.y = 0.2 + hop * 0.09 + Math.sin(t * 3) * 0.003; legs.forEach((l) => { l.position.y = 0.09 + hop * 0.07; }); B.rotation.x = -0.12 + bob; tail.rotation.x = 0.35 + bob * 1.4 + Math.sin(t * 7) * 0.05; H.rotation.y = Math.round(Math.sin(t * 0.9) * 2) * 0.35; H.rotation.z = Math.round(Math.sin(t * 0.53) * 1.4) * 0.22; const sing = k.sing ? Math.abs(Math.sin(t * 13)) * 0.3 : 0; bill[0].rotation.x = 1.57 - sing; bill[1].rotation.x = 1.57 + sing; wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * hop * -0.35; }); } };
  },
  beetle() {
    const g = new THREE.Group(), B = new THREE.Group(); B.position.y = 0.075; g.add(B); const sh = std(0x1d4a4e, 0.18, { metalness: 0.55 }), dk = std(0x14191d, 0.35), rim = std(0x6d4fa0, 0.2, { metalness: 0.6 });
    for (const s of [1, -1]) { const w = ball(0.105, sh, s * 0.03, 0.012, -0.03, [0.68, 0.62, 1.22], 1.04); w.rotation.y = s * 0.05; B.add(w); for (let i = 0; i < 4; i++) B.add(tube([V(s * (0.014 + i * 0.02), 0.073 - i * i * 0.0045, 0.06), V(s * (0.018 + i * 0.022), 0.08 - i * i * 0.005, -0.03), V(s * (0.01 + i * 0.012), 0.045 - i * i * 0.003, -0.135)], 0.0028, dk)); }
    B.add(ball(0.07, rim, 0, 0.012, 0.09, [1.12, 0.62, 0.62]), ball(0.045, dk, 0, 0.004, 0.145, [1.05, 0.72, 0.8]), eye(0.011, 0.036, 0.014, 0.16), eye(0.011, -0.036, 0.014, 0.16)); B.add(ball(0.016, std(0xe9c451, 0.5), 0.05, 0.068, -0.05, [1, 0.4, 1], 0)); // a yellow spot on one side only
    for (const s of [1, -1]) B.add(tube([V(s * 0.02, 0.01, 0.17), V(s * 0.05, 0.05, 0.22), V(s * 0.085, 0.06, 0.25)], 0.0045, dk), tube([V(s * 0.012, -0.005, 0.175), V(s * 0.026, -0.006, 0.2), V(s * 0.006, -0.006, 0.215)], 0.006, dk));
    const legs = []; for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const l = new THREE.Group(); l.position.set(s * 0.06, -0.01, 0.07 - i * 0.075); l.add(tube([V(0, 0, 0), V(s * 0.06, 0.03, (1 - i) * 0.03), V(s * 0.115, -0.062, (1 - i) * 0.06)], 0.0085, dk, 0.4)); B.add(l); legs.push([l, s, i]); }
    return { g, tick(t, k) { legs.forEach(([l, s, i]) => { l.rotation.y = Math.sin(t * 15 + i * 2.1 + (s > 0 ? 0 : Math.PI)) * 0.38 * Math.max(0.08, k.go); }); B.rotation.z = Math.sin(t * 15) * 0.02 * k.go; B.rotation.x = k.tip ? 0 : 0; } };
  },
  mouse() {
    const g = new THREE.Group(), B = new THREE.Group(); g.add(B); const fur = std(0xa07a52, 1), pale = std(0xefe3cf, 1), pk = std(0xdf9c8c), dk = std(0x1d1511, 0.3);
    B.add(ball(0.13, fur, 0, 0.125, -0.05, [0.88, 0.9, 1.2]), ball(0.108, pale, 0, 0.095, -0.03, [0.86, 0.82, 1.15], 0)); const H = new THREE.Group(); H.position.set(0, 0.185, 0.115); B.add(H);
    H.add(ball(0.085, fur, 0, 0, 0, [0.95, 0.9, 1.05]), ball(0.052, fur, 0, -0.02, 0.07, [0.8, 0.75, 1.2], 0), ball(0.044, pale, 0, -0.04, 0.062, [0.9, 0.6, 1.3], 0), ball(0.013, pk, 0, -0.012, 0.133, [1, 1, 1], 0), eye(0.021, 0.055, 0.02, 0.045), eye(0.021, -0.055, 0.02, 0.045));
    const ears = [1, -1].map((s) => { const e = new THREE.Group(); e.position.set(s * 0.06, 0.07, -0.02); e.add(ball(0.055, fur, 0, 0.02, 0, [1, 1.05, 0.28]), ball(0.042, pk, 0, 0.02, 0.012, [1, 1.05, 0.2], 0)); e.rotation.z = -s * 0.35; H.add(e); return e; }); ears[0].children[1].scale.y = 0.8; ears[0].add(ball(0.016, std(0x7b5a3a, 1), 0.045, 0.05, 0.004, [1, 1, 1], 0)); // a nick out of one ear
    for (const s of [1, -1]) for (let i = -1; i < 2; i++) H.add(tube([V(s * 0.018, -0.02, 0.115), V(s * 0.06, -0.018 + i * 0.012, 0.13), V(s * 0.1, -0.016 + i * 0.03, 0.12)], 0.0012, dk));
    const tail = tube([V(0, 0.08, -0.18), V(0.05, 0.03, -0.27), V(0.1, 0.03, -0.36), V(0.05, 0.05, -0.45)], 0.013, pk, 0.8); B.add(tail); const paws = [1, -1].map((s) => { const p = ball(0.021, pk, s * 0.042, 0.11, 0.12, [0.8, 1, 0.9]); B.add(p); g.add(ball(0.03, pk, s * 0.07, 0.016, 0.0, [0.8, 0.5, 1.6])); return p; });
    return { g, tick(t, k) { B.position.y = k.go > 0.2 ? Math.abs(Math.sin(t * 14)) * 0.035 : 0; const wash = k.go < 0.2 && Math.sin(t * 0.55) > 0.2; paws.forEach((p, i) => { p.position.y = wash ? 0.18 + Math.sin(t * 11 + i * 1.2) * 0.025 : 0.11; p.position.z = wash ? 0.215 : 0.12; }); B.rotation.x = wash ? -0.22 : 0.05; H.rotation.x = wash ? 0.3 + Math.sin(t * 11) * 0.06 : Math.sin(t * 1.3) * 0.08; H.position.y = 0.185 + Math.sin(t * 17) * 0.0015; ears.forEach((e, i) => { e.rotation.x = Math.sin(t * 2.1 + i * 3) > 0.9 ? 0.4 : 0; }); tail.rotation.y = Math.sin(t * 1.4) * 0.25; } };
  },
  toad() {
    const g = new THREE.Group(), B = new THREE.Group(); g.add(B); const sk = std(0x8d7a50, 0.95), pale = std(0xd9ca9d, 0.9), wart = std(0x6b5a38, 1), gold = std(0xd99a2e, 0.25);
    B.add(ball(0.24, sk, 0, 0.17, -0.03, [1.15, 0.72, 1.08]), ball(0.2, pale, 0, 0.12, 0.02, [1.1, 0.6, 1.08], 0)); const H = new THREE.Group(); H.position.set(0, 0.245, 0.15); B.add(H); H.add(ball(0.15, sk, 0, 0, 0, [1.22, 0.68, 0.95])); const th = ball(0.1, pale, 0, -0.055, 0.05, [1.25, 0.6, 0.9], 0); H.add(th);
    for (const s of [1, -1]) { const e = new THREE.Group(); e.position.set(s * 0.105, 0.082, 0.045); e.add(ball(0.052, sk, 0, 0, -0.008), ball(0.044, gold, s * 0.012, 0.004, 0.014, [1, 1, 1], 0), ball(0.028, std(0x120d08, 0.2), s * 0.02, 0.004, 0.036, [1.35, 0.55, 0.7], 0)); H.add(e); H.add(ball(0.055, wart, s * 0.13, 0.02, -0.075, [0.6, 0.55, 1.35], 0)); }
    H.add(tube([V(-0.155, -0.02, 0.07), V(-0.08, -0.03, 0.132), V(0, -0.026, 0.146), V(0.08, -0.03, 0.132), V(0.155, -0.02, 0.07)], 0.006, wart)); H.add(ball(0.012, wart, 0.03, 0.02, 0.142, [1, 1, 0.5], 0), ball(0.012, wart, -0.03, 0.02, 0.142, [1, 1, 0.5], 0));
    for (let i = 0; i < 46; i++) { const a = i * 2.4, e = 0.25 + ((i * 0.618) % 1) * 1.15; B.add(ball(0.011 + ((i * 7) % 5) * 0.0028, i % 3 ? wart : sk, Math.cos(a) * Math.cos(e) * 0.272, 0.17 + Math.sin(e) * 0.17, -0.03 + Math.sin(a) * Math.cos(e) * 0.256, [1, 0.7, 1], 0)); }
    B.add(tube([V(0, 0.345, 0.04), V(0, 0.345, -0.08), V(0, 0.28, -0.2)], 0.008, std(0xe3cf7a, 0.9))); // a yellow line all down its back
    for (const s of [1, -1]) { B.add(ball(0.1, sk, s * 0.22, 0.09, -0.12, [0.72, 0.72, 1.35]), ball(0.055, sk, s * 0.2, 0.022, 0.02, [0.8, 0.38, 1.7]), ball(0.05, sk, s * 0.19, 0.1, 0.14, [0.72, 1.6, 0.72])); for (const k of [-1, 0, 1]) B.add(ball(0.018, sk, s * 0.2 + k * 0.024, 0.014, 0.2, [0.7, 0.6, 2], 0), ball(0.018, sk, s * 0.2 + k * 0.03, 0.014, 0.11, [0.7, 0.6, 2], 0)); }
    return { g, tick(t, k) { const hop = k.go > 0.2 ? Math.max(0, Math.sin(t * 3.2)) : 0; B.position.y = hop * 0.13; B.rotation.x = -hop * 0.22; th.scale.y = 0.6 + (0.5 + 0.5 * Math.sin(t * 9)) * (k.sing ? 0.6 : 0.12); B.scale.y = 1 + Math.sin(t * 1.9) * 0.012; H.rotation.y = Math.sin(t * 0.3) * 0.12; } };
  },
};
// how far each goes from where it settled, and how it goes about it
const GAIT = { snail: [0.7, 0.012], moth: [1.2, 0.5], robin: [1.5, 0.23], beetle: [1.0, 0.11], mouse: [1.4, 0.2], toad: [0.6, 0.05] };
export function makeVisitors(scene, life) {
  let cur = null; const out = { group: null, kind: null, x: 0, z: 0, yaw: 0 };
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), new THREE.MeshBasicMaterial());
  return Object.assign(out, {
    update(now, t, dt, seed, frog, still) {
      const v = life.visitorAt(now, seed);
      if (!v || !BODY[v.kind]) { if (cur) { scene.remove(cur.b.g); cur = null; } out.group = null; out.kind = null; return v; } // the hedgehog is Quill, who is drawn by himself (quill.js)
      if (!cur || cur.id !== v.id) { if (cur) scene.remove(cur.b.g); const b = BODY[v.kind](), at = clearSpot({ x: v.x, z: v.z }); b.g.scale.setScalar(1.35); const h = hit.clone(); h.visible = false; h.position.y = 0.3; b.g.add(h); scene.add(b.g); cur = { id: v.id, b, at, x: at.x, z: at.z, yaw: 0, go: 0, shy: 0 }; }
      // it goes from one spot to the next, and waits a while at each. Where to comes from the clock, so everybody sees the same
      const [reach, sp] = GAIT[v.kind], leg = Math.floor(now / 14000), r = (k) => life.rnd(seed, leg * 60000, 900 + k), a = r(1) * 6.283, d = Math.sqrt(r(2)) * reach, met = frog && Math.hypot(frog.x - cur.x, frog.z - cur.z) < 1.9, tx = cur.at.x + Math.cos(a) * d, tz = cur.at.z + Math.sin(a) * d, dx = tx - cur.x, dz = tz - cur.z, far = Math.hypot(dx, dz), go = far > 0.05 && !(met && v.kind !== 'moth');
      if (far > 6) { cur.x = tx; cur.z = tz; } else if (go) { const s = Math.min(far, sp * 2.4 * dt * (v.kind === 'mouse' ? 2 : 1)); cur.x += (dx / far) * s; cur.z += (dz / far) * s; }
      const want = met ? Math.atan2(frog.x - cur.x, frog.z - cur.z) : go ? Math.atan2(dx, dz) : cur.yaw; cur.yaw += Math.atan2(Math.sin(want - cur.yaw), Math.cos(want - cur.yaw)) * Math.min(1, dt * (v.kind === 'snail' ? 0.8 : 5)); cur.go += ((go ? 1 : 0) - cur.go) * Math.min(1, dt * 6); cur.shy += ((met && frog.moving ? 0.8 : 0) - cur.shy) * Math.min(1, dt * 1.5);
      const y = heightAt(cur.x, cur.z), k = Math.min(1, (now - v.start) / 20000, (v.end - now) / 20000); cur.b.g.position.set(cur.x, y, cur.z); cur.b.g.rotation.y = cur.yaw; cur.b.g.scale.setScalar(Math.max(0.01, 1.35 * k));
      cur.b.tick(t, { go: cur.go, shy: cur.shy, rest: v.kind === 'moth' && r(3) < 0.3 && cur.go < 0.2, sing: (v.kind === 'robin' && r(4) < 0.35) || (v.kind === 'toad' && r(4) < 0.25) });
      out.group = cur.b.g; out.kind = v.kind; out.x = cur.x; out.z = cur.z; out.yaw = cur.yaw; return v;
    },
  });
}
