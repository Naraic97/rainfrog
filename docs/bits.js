// Small things that plain blocks cannot show: a cone with its scales out or folded down, winged seeds, and a sheet curled round on itself with a hollow in it.
// How each one is just now comes from the island. Only drawing. The frog cannot change this file.
import { cleanAsm, buildAsm } from './asm.js?v=20261221zzzzzzzzz';
import { cleanSewn, buildSewn } from './sewnbit.js?v=20261221zzzzzzzzz';
const num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d), HOLDS = ['tied', 'sewn', 'stuck', 'pinned'];
export function cleanBit(b) {
  if (!b) return null; if (b.k === 'sewn') return cleanSewn(b); if (b.k === 'asm') return cleanAsm(b); if (b.k === 'felt') return { k: 'felt', form: b.form === 'sheet' ? 'sheet' : 'pad', fed: b.fed ? 1 : 0, s: num(b.s, 0, 999, 1) }; if (b.k === 'cone') return { k: 'cone', open: num(b.open, 0, 1, 1), n: num(b.n, 1, 2, 1) }; if (b.k === 'seeds') return { k: 'seeds' };
  return b.k === 'round' ? { k: 'round', w: num(b.w, 0.15, 0.8, 0.4), h: num(b.h, 0.08, 0.8, 0.3), held: HOLDS.includes(b.held) ? b.held : 'tied', ...(b.tar ? { tar: 1 } : {}) } : null;
}
export function buildBit(THREE, b) {
  if (b.k === 'sewn') return buildSewn(THREE, b); if (b.k === 'asm') return buildAsm(THREE, b);
  const g = new THREE.Group(), std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, side: THREE.DoubleSide, ...o }), add = (geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], to = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.scale.set(...s); to.add(m); return m; };
  if (b.k === 'felt') { // a soft brown lump cut from inside something, or the same beaten out thin with ragged edges
    const thin = b.form === 'sheet', R = thin ? 0.4 : 0.26, T = thin ? 0.016 : 0.085, U = 56, W = 14, pos = [], col = [], idx = [], c = new THREE.Color(b.fed ? '#8a7561' : '#96683d'), q = new THREE.Color(), nz = (x) => { const v = Math.sin(x * 91.7 + b.s) * 4375.3; return v - Math.floor(v); };
    const rim = (a) => R * (1 + 0.1 * Math.sin(a * 2 + b.s) + 0.06 * Math.sin(a * 3 + b.s * 2) + (thin ? 0.035 * Math.sin(a * 11 + b.s) : 0.02 * Math.sin(a * 7)));
    for (const f of [1, -1]) { const o = pos.length / 3; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const a = (i / U) * Math.PI * 2, k = j / W, r = rim(a) * k, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.82, lift = thin ? 0.03 + 0.03 * Math.sin(x * 9 + b.s) * k + 0.025 * Math.cos(z * 10) * k : T; pos.push(x, Math.max(0.004, lift + f * T * Math.sqrt(Math.max(0, 1 - k ** 5)) + 0.004 * nz(i % U + j * 60)), z); q.copy(c).offsetHSL(0, 0, (nz((i % U) * 3 + j * 17) - 0.5) * 0.05 - (k > 0.93 ? -0.03 : 0)); col.push(q.r, q.g, q.b); } for (let j = 0; j < W; j++) for (let i = 0; i < U; i++) { const a = o + j * (U + 1) + i; idx.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1); } }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); G.computeVertexNormals(); add(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }));
    if (!thin) for (let i = 0; i < 90; i++) { const a = nz(i) * 6.283, r = rim(a) * (0.94 + 0.05 * nz(i + 7)); add(new THREE.CylinderGeometry(0.0022, 0.001, 0.035, 3), std(i % 2 ? 0xb98a5a : 0x7d5530), [Math.cos(a) * r, (thin ? 0.035 : T) + 0.01 * nz(i + 3), Math.sin(a) * r * 0.82], [Math.PI / 2 * nz(i + 5), 0, -a + nz(i + 9)]); }
    return g;
  }
  if (b.k === 'cone') {
    const scale = new THREE.SphereGeometry(0.055, 8, 6), a = std(0x9a6d43), c = std(0x7c5432), tip = std(0xb98f5e), core = std(0x3d281a);
    for (let k = 0; k < b.n; k++) { const G = new THREE.Group(), o = b.open; G.position.set(b.n > 1 ? k * 0.36 - 0.18 : 0, 0.11 + 0.03 * o, k * 0.05); G.rotation.set(1.25, 0, k ? -0.7 : 0.5); g.add(G); add(new THREE.SphereGeometry(0.075, 10, 8), core, [0, 0, 0], [0, 0, 0], [1, 1.9, 1], G);
      for (let i = 0; i < 44; i++) { const u = i / 43, t = i * 2.39996, y = -0.14 + 0.3 * u, r = (0.092 * Math.sqrt(Math.max(0.03, 1 - ((u - 0.33) / 0.7) ** 2))), H = new THREE.Group(); H.position.set(0, y, 0); H.rotation.y = -t; G.add(H); const L = new THREE.Group(); L.position.x = r * 0.7; L.rotation.z = 1.32 - 1.02 * o * (1 - 0.35 * u); H.add(L); const s = 0.75 + 0.35 * (1 - u); add(scale, i % 2 ? a : c, [0.04 * s, 0, 0], [0, 0, 0], [0.95 * s, 0.2, 0.78 * s], L); add(scale, tip, [0.082 * s, 0.004, 0], [0, 0, 0], [0.2 * s, 0.17, 0.4 * s], L); } }
  } else if (b.k === 'seeds') {
    const w = new THREE.Shape(); w.moveTo(0, -0.012); w.bezierCurveTo(0.06, -0.05, 0.17, -0.045, 0.19, 0.0); w.bezierCurveTo(0.17, 0.03, 0.07, 0.03, 0, 0.014); const wing = new THREE.ShapeGeometry(w, 10), wm = std(0xc99a63, { transparent: true, opacity: 0.9 }), sd = std(0x3b281b);
    [[-0.17, 0.02, 0.3], [0.03, 0.12, 1.5], [0.1, -0.09, 3.4], [-0.06, -0.12, 5.0], [0.18, 0.06, 0.9]].forEach(([x, z, r], i) => { const G = new THREE.Group(); G.position.set(x, 0.016 + 0.004 * i, z); G.rotation.y = r; g.add(G); add(new THREE.SphereGeometry(0.026, 9, 7), sd, [0, 0, 0], [0, 0, 0], [1.2, 0.6, 0.8], G); add(wing, wm, [0.015, 0.003, 0], [-1.5, 0, 0], [1, 1, 1], G); });
  } else {
    const R = b.w / 2, r = R * 0.84, out = std(0xe9e2d3), ins = std(0xc58f5a), cut = std(0xb07d4c), line = std(0x6b5a4a), cord = std(0x8a7446), F = (s) => r + (R - r) * s; // s: how far up
    add(new THREE.CylinderGeometry(R, r, b.h, 40, 1, true), out, [0, b.h / 2, 0]); add(new THREE.CylinderGeometry(R - 0.018, r - 0.018, b.h - 0.004, 40, 1, true), ins, [0, b.h / 2, 0]); add(new THREE.CircleGeometry(r - 0.01, 36), ins, [0, 0.02, 0], [-Math.PI / 2, 0, 0]); add(new THREE.RingGeometry(R - 0.019, R, 40), cut, [0, b.h, 0], [-Math.PI / 2, 0, 0]);
    add(new THREE.CylinderGeometry(R + 0.014, r + 0.014, b.h * 0.985, 14, 1, true, 0.25, 0.75), out, [0, b.h / 2, 0]); // where the one edge laps over the other
    for (let i = 0; i < 9; i++) { const a = 1.4 + i * 0.63, s = 0.15 + ((i * 0.37) % 0.75); add(new THREE.BoxGeometry(0.05 + 0.03 * (i % 3), 0.009, 0.006), line, [Math.sin(a) * F(s), b.h * s, Math.cos(a) * F(s)], [0, a, 0]); }
    const edge = (s, o = 0.02) => [Math.sin(0.27) * (F(s) + o), b.h * s, Math.cos(0.27) * (F(s) + o)];
    if (b.tar || b.held === 'stuck') add(new THREE.BoxGeometry(0.035, b.h * 0.97, 0.014), std(0x1d1512, { roughness: 0.35 }), edge(0.5, 0.026), [-0.02, 0.27, 0]);
    if (b.held === 'tied') for (const s of [0.68, 0.76]) add(new THREE.TorusGeometry(F(s) + 0.02, 0.013, 7, 44), cord, [0, b.h * s, 0], [Math.PI / 2, 0, 0]); else if (b.held === 'sewn') for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.007, 0.007, 0.06, 5), cord, edge(0.12 + i * 0.15, 0.018), [0, 0.27, i % 2 ? 0.9 : -0.9]); else if (b.held === 'pinned') add(new THREE.CylinderGeometry(0.011, 0.004, Math.min(0.24, b.h), 6), std(0x7a5c3a), edge(0.7, 0.022), [0, 0.27, 1.2]);
  }
  return g;
}
