// Woven and tied things, drawn from how each one was put together: what it is of, how wide the gaps are, how it leans, and whether it has a loop on it.
// How it is just now comes from the island. Only drawing. The frog cannot change this file.
const num = (v, a, b, d) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d), hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : d);
export function cleanWoven(b) {
  if (!b || b.k !== 'woven') return null;
  return { k: 'woven', as: b.as === 'frame' ? 'frame' : 'basket', of: ['willow', 'rod', 'vine', 'bark', 'reed', 'grass'].includes(b.of) ? b.of : 'reed', n: Math.round(num(b.n, 3, 4, 4)), small: b.small ? 1 : 0, deep: b.deep ? 1 : 0, loop: b.loop ? 1 : 0, sling: b.sling ? 1 : 0, slack: b.slack ? 1 : 0, rough: num(b.rough, 0, 1, 0.5), c: hex(b.c, '#8f7a45'), c2: hex(b.c2, '#a58f58'), t: hex(b.t, '#8d8a4c'), s: num(b.s, 0, 999, 1) };
}
export function buildWoven(THREE, b) {
  const g = new THREE.Group(), rnd = (i) => { const x = Math.sin(i * 127.1 + b.s * 3.7) * 43758.5453; return x - Math.floor(x); }, V = (p) => new THREE.Vector3(...p), pos = [], nor = [], col = [], idx = [], q = new THREE.Color();
  // every strand goes into one shape, so that a whole basket costs no more to draw than a stone
  const strand = (pts, r, color, { closed = false, seg = 40, round = 5 } = {}) => {
    const G = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), closed), seg, r, round, closed), P = G.attributes.position, N = G.attributes.normal, at = pos.length / 3;
    q.set(color).offsetHSL(0, 0, (rnd(at + 3) - 0.5) * 0.09); for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); const k = 0.93 + 0.07 * Math.sin(i * 0.9); col.push(q.r * k, q.g * k, q.b * k); }
    for (let i = 0; i < G.index.count; i++) idx.push(at + G.index.getX(i)); G.dispose();
  };
  if (b.as === 'frame') {
    const H = 0.92, W = 0.44, r = 0.026, wob = b.slack ? 0.09 : 0.03 * b.rough, Y = (x, y, k) => [x + wob * (rnd(k) - 0.5) * 2, y, 0.02 * (rnd(k + 9) - 0.5)];
    const pole = (a, c, k, w = r) => strand([a, [(a[0] + c[0]) / 2 + 0.02 * (rnd(k) - 0.5), (a[1] + c[1]) / 2, (a[2] + c[2]) / 2 + 0.015 * (rnd(k + 5) - 0.5)], c], w, k % 2 ? b.c : b.c2, { seg: 10, round: 7 });
    const A3 = b.n < 4, top = A3 ? 0.035 : W / 2 - 0.04, L0 = Y(-W / 2, 0, 1), L1 = Y(-top, H, 2), R0 = Y(W / 2, 0, 3), R1 = Y(top, H, 4), on = (A, B2, k) => A.map((v, i) => v + (B2[i] - v) * k), ties = [];
    if (A3) { L1[0] = 0.05; R1[0] = -0.05; R0[2] += 0.03; R1[2] += 0.045; } pole(L0, L1, 1); pole(R0, R1, 2); // three make a corner at each crossing; with four, one goes slantwise
    const cross = (ka, kb, k) => { const a = on(L0, L1, ka), c = on(R0, R1, kb), d = [(c[0] - a[0]) * 0.13, (c[1] - a[1]) * 0.13]; pole([a[0] - d[0], a[1] - d[1], a[2] + 0.045], [c[0] + d[0], c[1] + d[1], c[2] + 0.045], k, r * 0.9); ties.push(a, c); };
    cross(0.2, 0.17, 3); if (A3) ties.push(on(L0, L1, 0.82)); else cross(0.25, 0.76, 5);
    for (const [i, p] of ties.entries()) for (let t = 0; t < 3; t++) { const a = (i % 2 ? 1 : -1) * 0.75 + t * 0.12, R = 0.047, l = []; for (let k = 0; k < 8; k++) { const u = (k / 8) * Math.PI * 2; l.push([p[0] + Math.cos(u) * Math.cos(a) * R, p[1] + Math.cos(u) * Math.sin(a) * R + (t - 1) * 0.012, p[2] + 0.022 + Math.sin(u) * R * 1.05]); } strand(l, 0.008, b.t, { closed: true, seg: 14, round: 4 }); }
    if (b.loop) for (const m of [-1, 1]) { const side = m < 0 ? [L0, L1] : [R0, R1], up = on(...side, 0.72), low = on(...side, 0.2), x = up[0]; strand([[up[0], up[1], up[2] + 0.02], [x, H * 0.77, -0.15], [x + m * 0.05, H * 0.52, -0.28], [low[0] * 0.95, H * 0.24, -0.16], [low[0], low[1], low[2] + 0.02]], 0.014, b.t, { seg: 26 }); }
  } else {
    const k = b.small ? 0.74 : 1, R = 0.33 * k, r0 = 0.2 * k, H = (b.deep ? 0.5 : 0.34) * k, fine = b.of === 'reed' || b.of === 'grass' || b.of === 'bark', w = (fine ? 0.0135 : 0.0155) * (0.75 + 0.25 * k), gap = w * (b.slack ? 2.75 : 1.7 + 0.5 * b.rough), rows = Math.min(18, Math.floor(H / gap)), S = 15; // an odd number of uprights, so that each row goes the other way from the one below
    const lean = (0.04 + (b.slack ? 0.05 : 0)) * b.rough, rad = (v) => r0 + (R - r0) * Math.sin(Math.min(1, v) * Math.PI / 2) * (1 - 0.06 * v), off = (v) => [lean * v * Math.cos(b.s), lean * v * Math.sin(b.s)];
    for (let i = 0; i < S; i++) { const a = (i / S) * Math.PI * 2 + 0.05 * b.rough * (rnd(i) - 0.5), p = [[0.03 * Math.cos(a), 0.016, 0.03 * Math.sin(a)], [r0 * 0.8 * Math.cos(a), 0.016, r0 * 0.8 * Math.sin(a)]]; for (const v of [0.12, 0.45, 0.8, 1]) { const o = off(v), h = v === 1 ? 1.03 + 0.12 * b.rough * rnd(i + 30) : v; p.push([rad(v) * Math.cos(a) + o[0], 0.02 + H * h, rad(v) * Math.sin(a) + o[1]]); } strand(p, w * 0.8, b.c, { seg: 16, round: 5 }); }
    for (let j = 0; j < 5; j++) { const R2 = r0 * (0.26 + 0.17 * j), l = []; for (let i = 0; i < S * 2; i++) { const a = (i / (S * 2)) * Math.PI * 2; l.push([R2 * Math.cos(a), 0.018 + 0.011 * Math.cos((i + j) * Math.PI / 2), R2 * Math.sin(a)]); } strand(l, w * 0.85, j % 2 ? b.c2 : b.c, { closed: true, seg: 40, round: 4 }); }
    for (let j = 0; j < rows; j++) { const v = (j + 0.5) / rows, o = off(v), l = [], dip = b.rough * 0.012 + (b.slack ? 0.01 : 0); for (let i = 0; i < S; i++) { const a = (i / S) * Math.PI * 2, out = rad(v) + ((i + j) % 2 ? 1 : -1) * w * 0.95; l.push([out * Math.cos(a) + o[0], 0.03 + H * v + dip * Math.sin(a * 2 + j * 1.7 + b.s), out * Math.sin(a) + o[1]]); } strand(l, w, (j * 7 + Math.floor(b.s)) % 3 ? b.c : b.c2, { closed: true, seg: 60, round: 5 }); }
    { const o = off(1); for (const s of [0, 1]) { const l = []; for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, t = a * 9 + s * Math.PI; l.push([(rad(1) + Math.cos(t) * w * 0.8) * Math.cos(a) + o[0], 0.02 + H + Math.sin(t) * w * 0.8, (rad(1) + Math.cos(t) * w * 0.8) * Math.sin(a) + o[1]]); } strand(l, w * 0.85, s ? b.c : b.c2, { closed: true, seg: 90, round: 5 }); }
      if (b.sling) { const R1 = rad(1), at = (a, y, out) => [Math.sin(a) * (R1 + out), 0.02 + H * y, Math.cos(a) * (R1 + out)]; for (const m of [-1, 1]) strand([at(m * 0.75, 0.84, 0.0), at(m * 0.75, 1.1, 0.0), at(m * 0.74, 1.05, 0.05), at(m * 0.72, 0.6, 0.05), at(m * 0.5, 0.2, 0.04), at(m * 0.26, 0.6, 0.05), at(m * 0.22, 1.05, 0.05), at(m * 0.22, 1.1, 0.0), at(m * 0.22, 0.84, 0.0)], 0.012, b.t, { seg: 46 }); } else if (b.loop) { const up = H + 0.27 * k; for (const s of [0, 1]) { const l = []; for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI, t = i * 1.1 + s * Math.PI; l.push([Math.cos(a) * rad(1) + o[0], 0.02 + H - 0.05 + Math.sin(a) * (up - H + 0.05) + Math.cos(t) * w * 0.55, Math.sin(t) * w * 0.8 + o[1]]); } strand(l, w * 0.9, s ? b.t : b.c2 === b.t ? b.c : b.t, { seg: 44, round: 5 }); } } }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx);
  const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 })); m.castShadow = true; g.add(m); return g;
}
// on his back, with its loops over his shoulders. body: what it sits on, and it goes where that goes
export function makeOnBack(THREE, body) {
  const at = new THREE.Group(); at.visible = false; body.add(at); let key = '';
  const clear = () => { for (const c of [...at.children]) { at.remove(c); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } };
  return { group: at, set(pack, hide) {
    const l = (pack || []).map((i) => i && i.model && cleanWoven(i.model.bit)).filter(Boolean), F = l.find((b) => b.as === 'frame' && b.loop), B = l.find((b) => b.as === 'basket' && b.sling) || (F && l.find((b) => b.as === 'basket')), k = F || B ? JSON.stringify([F || 0, B || 0]) : '';
    if (k !== key) { key = k; clear(); if (k) {
      if (F) { const f = buildWoven(THREE, { ...F, loop: 0 }); f.scale.setScalar(1.35); f.position.set(0, 0.42, -1.1); f.rotation.set(-0.1, Math.PI, 0); at.add(f); }
      if (B) { const f = buildWoven(THREE, { ...B, loop: 0, sling: 0 }); f.scale.set(1.5, 1.7, 1.3); f.position.set(0, F ? 0.62 : 0.6, F ? -1.62 : -1.5); f.rotation.x = -0.06; at.add(f); }
      const m = new THREE.MeshStandardMaterial({ color: (F || B).t, roughness: 0.95 }), A = 1.1, Y = 0.97, Z = 1.03, on = (x, y, back) => [x, y, (back ? -1 : 1) * Z * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - ((y - 1) / Y) ** 2))];
      const band = (pts, r = 0.032) => at.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 70, r, 7), m));
      for (const s of [-1, 1]) band([F ? [s * 0.27, 1.38, -1.08] : [s * 0.26, 1.2, -1.12], on(s * 0.38, 1.55, true), on(s * 0.55, 1.76, true), on(s * 0.62, 1.76, false), on(s * 0.75, 1.5, false), on(s * 0.88, 1.15, false), on(s * 0.99, 0.8, false), on(s * 0.99, 0.72, true), on(s * 0.7, 0.62, true), [s * 0.28, F ? 0.66 : 0.8, -1.1]]);
    } }
    at.visible = !!k && !hide;
  } };
}
