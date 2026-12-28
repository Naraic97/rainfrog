// Caterpillars, chrysalises, butterflies and moths. Each has its own traits (worker/src/brood.js): colours, pattern, wing shape, size. The caterpillar wears
// the same colours it will fly in, and young ones take after their parents. Here they are only placed and drawn. The frog cannot change this file.
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzf';
const hash = (a, b) => { let h = Math.imul((a | 0) ^ 0x9e3779b9, 16777619) ^ (b | 0); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const LEG = 5200;
// where one with wings is just now. Everyone works it out alike from the clock
export function wingAt(b, now, up) {
  const s = b.n || 1, spot = (k) => { const a = hash(s, k) * 6.283, r = 0.6 + hash(s, k + 7777) * 2.8, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, sits = hash(s, k + 999) < 0.35; return { x, z, y: heightAt(x, z) + (sits ? 0.34 : 0.7 + hash(s, k + 333) * 1.1), sits }; };
  if (!up) { const p = spot(Math.floor(b.at / 6e6)); return { x: p.x, y: heightAt(p.x, p.z) + 0.3, z: p.z, rest: true, yaw: hash(s, 5) * 6.283 }; }
  const k = Math.floor(now / LEG), u = (now % LEG) / LEG, a = spot(k), b2 = spot(k + 1), v = a.sits ? Math.max(0, (u - 0.45) / 0.55) : u, e = v * v * (3 - 2 * v), w = Math.sin(v * Math.PI);
  return { x: a.x + (b2.x - a.x) * e + Math.sin(u * 17 + s) * 0.14 * w, y: a.y + (b2.y - a.y) * e + Math.sin(u * 23 + s) * 0.13 * w + w * 0.25, z: a.z + (b2.z - a.z) * e + Math.cos(u * 14 + s) * 0.14 * w, rest: a.sits && u < 0.45, yaw: Math.atan2(b2.x - a.x, b2.z - a.z) };
}
export const awake = (b, day) => (b.g.cold ? day < 0.45 : day > 0.4);
const hsl = (h, s, l, a = 1) => `hsla(${Math.round(h * 360)},${Math.round(s * 100)}%,${Math.round(l * 100)}%,${a})`;
const tone = (g, k) => { const c = g.c[k]; return hsl(c[0], c[1], c[2]); };
// one side's wings, painted from its traits: the fore wing above, the hind wing below, the body along the left edge
export function paintWing(g) {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), dark = tone(g, 2);
  const fore = () => { x.beginPath(); x.moveTo(2, 66); if (g.wing === 0) x.bezierCurveTo(12, 20, 60, 4, 118, 12); else if (g.wing === 1) x.bezierCurveTo(8, 26, 50, -4, 108, 4); else x.bezierCurveTo(20, 30, 70, 14, 124, 24); if (g.wing === 2) x.bezierCurveTo(104, 34, 108, 48, 92, 66); else x.bezierCurveTo(124, 34, 108, 62, 88, 70); x.bezierCurveTo(56, 78, 24, 74, 2, 66); };
  const hind = () => { x.beginPath(); x.moveTo(2, 64); x.bezierCurveTo(30, 60, 74, 62, 90, 74); if (g.wing === 1) { x.bezierCurveTo(94, 92, 82, 104, 74, 106); x.lineTo(72, 126); x.lineTo(62, 110); } else if (g.wing === 2) { for (let i = 0; i < 5; i++) { const a = 0.15 + i * 0.32, r = 78 - i * 3; x.quadraticCurveTo(12 + Math.cos(a) * (r + 12), 60 + Math.sin(a) * (r - 8), 6 + Math.cos(a + 0.24) * r, 58 + Math.sin(a + 0.24) * (r - 8)); } } else x.bezierCurveTo(96, 98, 70, 122, 44, 116); x.bezierCurveTo(24, 110, 8, 90, 2, 64); };
  for (const [k, shape, col, cx, cy] of [[0, hind, 1, 10, 66], [1, fore, 0, 6, 62]]) {
    x.save(); shape(); x.fillStyle = tone(g, col); x.fill(); x.clip();
    const G = x.createRadialGradient(cx, cy, 4, cx, cy, 80); G.addColorStop(0, hsl(g.c[2][0], g.c[2][1], g.c[2][2], 0.75)); G.addColorStop(0.35, hsl(g.c[2][0], g.c[2][1], g.c[2][2], 0)); x.fillStyle = G; x.fillRect(0, 0, S, S);
    if (g.pat === 1 || g.pat === 4) for (let i = 0; i < g.num; i++) { x.strokeStyle = i % 2 ? dark : tone(g, 3); x.lineWidth = 3 + g.fat * 6; x.beginPath(); x.arc(cx, cy, 34 + i * (62 / g.num), -1.6, 1.7); x.stroke(); }
    if (g.pat === 2) for (let i = 0; i < g.num * 3; i++) { const a = -1.1 + hash(g.s, i) * 2.4, r = 26 + hash(g.s, i + 50) * 76; x.fillStyle = i % 3 ? dark : tone(g, 3); x.beginPath(); x.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3 + g.fat * 6, 2.5 + g.fat * 5, a, 0, 7); x.fill(); }
    if (g.pat === 0 || g.pat === 4) { x.strokeStyle = dark; x.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const a = k ? -1.15 + i * 0.16 : 0.02 + i * 0.19; x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 52, cx + Math.cos(a) * 126, cy + Math.sin(a) * 118); x.stroke(); } }
    if (g.eyes) { const ex = k ? 78 : 56, ey = k ? 36 : 92, r = 8 + g.fat * 6; for (const [q, f] of [[1.35, tone(g, 3)], [1, dark], [0.55, hsl((g.c[1][0] + 0.5) % 1, 0.6, 0.6)], [0.22, '#fff']]) { x.fillStyle = f; x.beginPath(); x.arc(ex, ey, r * q, 0, 7); x.fill(); } }
    shape(); x.strokeStyle = dark; x.lineWidth = 6 + g.edge * 14; x.stroke();
    if (g.edge > 0.45) for (let i = 0; i < 9; i++) { const a = k ? -0.75 + i * 0.13 : 0.1 + i * 0.19, r = k ? 104 - i : 82 - i * 3; x.fillStyle = tone(g, 3); x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.86, 2.2, 0, 7); x.fill(); }
    x.restore();
  }
  return c;
}
export function makeFlutter(THREE, scene) {
  const have = new Map(), ball = new THREE.SphereGeometry(1, 10, 8), quad = new THREE.PlaneGeometry(1, 1); quad.translate(0.5, 0, 0);
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...o }), stemM = M(0x6d8a48), leafM = M(0x7fa055, { side: THREE.DoubleSide }), col = (g, k) => new THREE.Color().setHSL(g.c[k][0], g.c[k][1], g.c[k][2]);
  const stemG = new THREE.CylinderGeometry(0.012, 0.018, 0.62, 6), leafG = new THREE.CircleGeometry(0.11, 10); stemG.translate(0, 0.31, 0); leafG.scale(0.55, 1, 1); leafG.translate(0, 0.11, 0);
  // the plant it feeds on: it goes from full to nibbled to bare
  function plant(b) { const p = new THREE.Group(); p.add(new THREE.Mesh(stemG, stemM)); const left = b.stage === 'cat' ? Math.round(9 - (b.grow || 0) * 7) : b.stage === 'egg' ? 9 : 2; for (let i = 0; i < left; i++) { const l = new THREE.Mesh(leafG, leafM); l.position.y = 0.08 + i * 0.055; l.rotation.set(0, i * 2.4, 0); l.rotateX(1.0); p.add(l); } return p; }
  function build(b) {
    const g = b.g, o = { b, key: `${b.stage}|${Math.round((b.grow || 0) * 8)}`, root: new THREE.Group(), segs: [] };
    if (b.stage !== 'adult') { o.root.add(plant(b)); o.root.position.set(b.x, heightAt(b.x, b.z) - 0.01, b.z); o.root.rotation.y = hash(b.n, 3) * 6.283; }
    if (b.stage === 'egg') for (let i = 0; i < 6; i++) { const e = new THREE.Mesh(ball, M(0xf2ead0)); e.scale.setScalar(0.013); e.position.set(0.02 + (i % 3) * 0.022, 0.4, 0.03 + Math.floor(i / 3) * 0.022); o.root.add(e); }
    if (b.stage === 'cat') {
      const n = 9, L = 0.6 + 0.8 * (b.grow || 0), r = 0.036 * L * (g.size || 1), A = M(col(g, 0)), B = M(col(g, 1)), D = M(col(g, 2));
      for (let i = 0; i < n; i++) { const s = new THREE.Mesh(ball, i === 0 ? D : (g.pat === 1 || g.pat === 4) && i % 2 ? B : A); s.scale.set(r * (i === n - 1 ? 0.75 : 1), r, r); o.root.add(s); o.segs.push(s);
        if (i && !g.wool) for (const q of [-1, 1]) { const d = new THREE.Mesh(ball, g.pat === 2 ? D : M(col(g, 3))); d.scale.setScalar(0.28); d.position.set(0, 0.72, q * 0.55); s.add(d); }
        if (i && g.wool) for (let h = 0; h < 14; h++) { const w = new THREE.Mesh(hair, i % 3 ? B : D); w.rotation.set((hash(h, i) - 0.5) * 3, 0, (hash(h, i + 40) - 0.5) * 2.4); s.add(w); } }
      for (const q of [-1, 1]) { const e = new THREE.Mesh(ball, M(0x111111, { roughness: 0.2 })); e.scale.setScalar(0.24); e.position.set(-0.75, 0.35, q * 0.5); o.segs[0].add(e); }
      o.r = r;
    }
    if (b.stage === 'pupa' || b.stage === 'empty') { const c = M(col(g, 1).lerp(new THREE.Color(0x8a7a4a), 0.6), { transparent: b.stage === 'empty', opacity: b.stage === 'empty' ? 0.45 : 1 }), h = new THREE.Group(); [[0, 0.05, 0.036], [0.05, 0.055, 0.047], [0.1, 0.05, 0.043], [0.145, 0.04, 0.028], [0.175, 0.03, 0.014]].forEach(([y, sy, r]) => { const s = new THREE.Mesh(ball, c); s.scale.set(r, sy, r); s.position.y = -0.19 + y; h.add(s); }); if (b.stage === 'empty') { const k = new THREE.Mesh(ball, M(0x2a2118)); k.scale.set(0.02, 0.05, 0.02); k.position.set(0.026, -0.17, 0); h.add(k); } h.position.set(0.05, 0.52, 0); o.hang = h; o.root.add(h); }
    if (b.stage === 'adult') {
      const t = new THREE.CanvasTexture(paintWing(g)); t.colorSpace = THREE.SRGBColorSpace; o.tex = t; const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.8 }), k = 0.3 * (g.size || 1);
      o.body = new THREE.Group(); o.wings = [1, -1].map((s) => { const h = new THREE.Group(), w = new THREE.Mesh(quad, m); w.rotation.x = -Math.PI / 2; w.rotation.z = s > 0 ? 0 : 0; w.scale.set(k, k, 1); h.add(w); h.scale.x = s; o.body.add(h); return h; });
      const d = M(col(g, 2)); for (const [z, r, l] of [[0.05, 0.02, 0.026], [0, 0.026, 0.045], [-0.08, 0.018, 0.075]]) { const s = new THREE.Mesh(ball, d); s.scale.set(r, r, l); s.position.z = -z; o.body.add(s); }
      for (const s of [-1, 1]) { const a = new THREE.Mesh(hair, d); a.scale.set(0.05, 0.055, 0.05); a.position.z = -0.07; a.rotation.set(-1.0, 0, -s * 0.5); o.body.add(a); }
      o.root.add(o.body);
    }
    scene.add(o.root); return o;
  }
  const hair = new THREE.CylinderGeometry(0.03, 0.06, 1, 4); hair.translate(0, 1.2, 0);
  const drop = (o) => { scene.remove(o.root); if (o.tex) o.tex.dispose(); };
  return {
    update(now, t, brood, day) {
      const ids = new Set();
      for (const b of brood || []) {
        const id = b.id + (b.stage === 'empty' ? 'e' : ''); ids.add(id); let o = have.get(id); if (!o || o.key !== `${b.stage}|${Math.round((b.grow || 0) * 8)}`) { if (o) drop(o); o = build(b); have.set(id, o); }
        if (b.stage === 'cat') { const up = 0.3 + 0.16 * Math.sin(now / 41000 + b.n), hump = 0.5 + 0.5 * Math.sin(t * 1.5 + b.n), gap = o.r * (1.45 - hump * 0.35); o.segs.forEach((s, i) => { const v = i / 8, arch = Math.sin(v * Math.PI) * hump * o.r * 1.5; s.position.set((i - 4) * gap, up + o.r + arch, 0.02 + Math.sin(v * 5 + t * 0.7) * o.r * 0.25); }); }
        if (o.hang) o.hang.rotation.z = Math.sin(t * 1.1 + b.n) * 0.05;
        if (b.stage === 'adult') { const p = wingAt(b, now, awake(b, day)); o.root.position.set(p.x, p.y, p.z); const want = p.yaw + Math.PI; let dy = Math.atan2(Math.sin(want - (o.yaw ?? want)), Math.cos(want - (o.yaw ?? want))); o.yaw = (o.yaw ?? want) + dy * 0.08; o.root.rotation.y = o.yaw; const f = p.rest ? (b.g.cold ? -0.12 : 0.95 + 0.35 * Math.sin(t * 1.1 + b.n)) : 0.35 + Math.sin(t * (b.g.cold ? 24 : 15) + b.n) * 0.95; o.wings[0].rotation.z = f; o.wings[1].rotation.z = -f; o.body.rotation.x = p.rest ? 0 : 0.2; }
      }
      for (const [id, o] of have) if (!ids.has(id)) { drop(o); have.delete(id); }
    },
  };
}
