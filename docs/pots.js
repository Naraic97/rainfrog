// Things hollowed out of clay with two hands: pots, bowls, cups, jars and dishes. Each is one wall with an outside and an inside, so a hole in it goes right through and
// the dark within can be seen. The shape follows what is so of the thing (has it a neck, a hole, a handle; is it wet, dry or baked; how crude it is) and nothing is added
// that is not said of it. The frog cannot change this file.
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, rnd = (s) => { const v = Math.sin(s * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
// the outside of the wall from the middle of the foot up to the rim, as [out, up]
const FORMS = {
  round: [[0, 0], [0.13, 0], [0.2, 0.025], [0.29, 0.11], [0.33, 0.23], [0.305, 0.35], [0.23, 0.44], [0.16, 0.485]],
  pot: [[0, 0], [0.15, 0], [0.21, 0.025], [0.28, 0.12], [0.305, 0.24], [0.285, 0.36], [0.265, 0.42]],
  jar: [[0, 0], [0.13, 0], [0.18, 0.025], [0.25, 0.16], [0.27, 0.32], [0.235, 0.47], [0.17, 0.55], [0.165, 0.6], [0.185, 0.64]],
  cup: [[0, 0], [0.11, 0], [0.15, 0.02], [0.18, 0.12], [0.195, 0.24], [0.205, 0.31]],
  bowl: [[0, 0], [0.12, 0], [0.18, 0.02], [0.28, 0.1], [0.34, 0.2], [0.36, 0.26]],
  dish: [[0, 0], [0.2, 0], [0.27, 0.015], [0.35, 0.05], [0.39, 0.1]],
};
const NECK = [[0.115, 0.525], [0.105, 0.57], [0.112, 0.615], [0.128, 0.645]];
const SKIN = { wet: '#7d5b47', damp: '#94705a', dry: '#b8977b', baked: '#a65f42' };
export const cleanPot = (P) => (P && FORMS[P.form] ? { form: P.form, ...(P.neck ? { neck: 1 } : {}), holes: clamp(Math.round(P.holes) || 0, 0, 5), ...(P.handles ? { handles: clamp(Math.round(P.handles) || 1, 1, 2) } : {}), ...(P.lid ? { lid: 1 } : {}), state: SKIN[P.state] ? P.state : 'damp', crude: clamp(Number(P.crude) || 0, 0, 1), ...(P.cracks ? { cracks: 1 } : {}), ...(P.slump ? { slump: 1 } : {}), ...(P.thumbs ? { thumbs: 1 } : {}), ...(P.size ? { size: clamp(Number(P.size) || 1, 0.6, 1.4) } : {}), seed: (Number(P.seed) || 1) % 997 } : null);
export function buildPot(THREE, P) {
  const g = new THREE.Group(), s0 = P.seed || 1, prof = [...FORMS[P.form], ...(P.neck && ['round', 'pot'].includes(P.form) ? NECK : [])].map((p) => [...p]); if (P.neck && P.form === 'pot') prof.splice(0, 8, ...FORMS.round, ...NECK.slice(0, 0));
  const pts = P.neck && P.form === 'pot' ? [...FORMS.round, ...NECK] : prof, curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'), M = 104, N = 62, line = curve.getSpacedPoints(400), L = curve.getLength(), top = pts.at(-1)[1], wall = P.form === 'cup' ? 0.022 : P.form === 'dish' ? 0.024 : mix(0.026, 0.036, P.crude), k = P.crude;
  // a point of the wall: a round it, s from foot to rim, and how far in from the outside (0) to the inside (1)
  const at = (s) => { const f = clamp(s, 0, 1) * 400, i = Math.min(399, Math.floor(f)), p = line[i], q = line[i + 1]; return [mix(p.x, q.x, f - i), mix(p.y, q.y, f - i)]; };
  const dents = P.thumbs || k > 0.3 ? Array.from({ length: 34 }, (_, i) => ({ a: i * 2.4 + rnd(i + s0) * 0.5, s: 0.36 + 0.5 * ((i + 0.5) / 34) + (rnd(i * 3 + s0) - 0.5) * 0.05, d: (0.008 + 0.009 * rnd(i * 7 + s0)) * (0.5 + k) })) : [];
  const turn = (d) => Math.atan2(Math.sin(d), Math.cos(d));
  // holes: where, how big, and a ragged edge to them if they were cut by hand. The first faces whoever looks at it
  const holes = Array.from({ length: P.holes || 0 }, (_, i) => ({ a: 0.42 + (i ? i * (TAU / Math.max(3, P.holes)) : 0), s: ['dish', 'bowl'].includes(P.form) ? 0.72 : P.neck || P.form === 'round' ? 0.6 : 0.62, r: 0.058 }));
  const edge = (h, q) => h.r * (1 + (0.02 + 0.05 * k) * Math.sin(3 * q + s0) + 0.035 * k * Math.sin(5 * q + s0 * 2)), rel = (h, a, s) => { const r = at(h.s)[0] || 0.1; return [turn(a - h.a) * r, (s - h.s) * L]; };
  function place(a, s, w) {
    const [r0, y0] = at(s), [r1, y1] = at(s - 0.012), [r2, y2] = at(s + 0.012), l = Math.hypot(r2 - r1, y2 - y1) || 1, nx = (y2 - y1) / l, ny = -(r2 - r1) / l; let r = r0, y = y0;
    if (w) { const th = s < 0.3 ? wall * 1.25 : wall; r = Math.max(0, r - nx * th); y = Math.max(wall * 0.9, y - ny * th); }
    const h = y / top, body = Math.min(1, r / 0.12); r *= 1 + k * (0.05 * Math.sin(2 * a + s0) + 0.03 * Math.sin(3 * a + s0 * 2 + y * 5) + 0.012 * Math.sin(7 * a + y * 23)); y += k * body * h * (0.018 * Math.sin(a * 2 + s0 * 3) + 0.012 * Math.sin(a * 3 + s0));
    if (!w) for (const d of dents) { if (holes.some((o) => Math.hypot(...rel(o, d.a, d.s)) < 0.13)) continue; const u = turn(a - d.a) * r0 / 0.05, v = (s - d.s) * L / 0.04, q = u * u + v * v; if (q < 7) r -= d.d * Math.exp(-q) - d.d * 0.35 * Math.exp(-((Math.sqrt(q) - 1.5) ** 2) * 3); }
    if (P.slump) { r *= 1 + 0.22 * Math.sin(Math.PI * clamp(1 - h, 0, 1)) ; y *= 0.68 + 0.07 * Math.sin(a + s0); }
    return [r * Math.sin(a) + k * 0.05 * h * Math.sin(s0), y, r * Math.cos(a) + k * 0.05 * h * Math.cos(s0 * 1.7)];
  }
  const inHole = (a, s) => holes.find((h) => { const [u, v] = rel(h, a, s); return Math.hypot(u, v) < edge(h, Math.atan2(v, u)); });
  const A = [], S = [], cut = []; for (let j = 0; j <= N; j++) for (let i = 0; i < M; i++) { const a = (i / M) * TAU, s = j / N; A.push(a); S.push(s); cut.push(!!inHole(a, s)); }
  const id = (i, j) => j * M + ((i + M) % M), kept = (i, j) => j >= 0 && j < N && ![id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)].some((q) => cut[q]), rim = new Set();
  for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) if (!kept(i, j)) for (const q of [id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)]) if (!cut[q]) rim.add(q);
  for (const q of rim) { let best = null; for (const h of holes) { const [u, v] = rel(h, A[q], S[q]), d = Math.hypot(u, v); if (!best || d < best.d) best = { h, u, v, d }; } const w = Math.atan2(best.v, best.u), e = edge(best.h, w), r = at(best.h.s)[0]; A[q] = best.h.a + (Math.cos(w) * e) / r; S[q] = best.h.s + (Math.sin(w) * e) / L; }
  const base = new THREE.Color(SKIN[P.state]), dark = new THREE.Color('#1d130d'), c = new THREE.Color(), rough = P.state === 'wet' ? 0.5 : 0.93;
  const tint = (a, s, w, p) => { const n = 0.5 * Math.sin(a * 5 + s * 17 + s0) + 0.5 * Math.sin(a * 11 - s * 29); c.copy(base).multiplyScalar(0.96 + 0.05 * n); if (P.state === 'baked') { const f = Math.exp(-((turn(a - s0) / 0.8) ** 2) - (((s - 0.6) / 0.25) ** 2)); c.lerp(dark, f * 0.5); } if (P.state === 'damp') c.lerp(new THREE.Color(SKIN.dry), clamp(s * 1.5 - 0.95 + 0.1 * n, 0, 0.55)); if (w) c.lerp(dark, clamp((['dish', 'bowl'].includes(P.form) ? 0.25 : P.neck ? 1.3 : 0.8) * (1 - p[1] / top) + 0.1, 0, 0.9)); return [c.r, c.g, c.b]; };
  const mesh = (pos, col, idx, side) => { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); G.computeVertexNormals(); const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: side || THREE.DoubleSide })); m.castShadow = true; g.add(m); return m; };
  const skins = [0, 1].map((w) => { const pos = [], col = [], idx = []; for (let q = 0; q < A.length; q++) { const p = place(A[q], S[q], w); pos.push(...p); col.push(...tint(A[q], S[q], w, p)); } for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) if (kept(i, j)) { const a = id(i, j), b = id(i + 1, j), d = id(i, j + 1), e = id(i + 1, j + 1); if (w) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); } mesh(pos, col, idx, THREE.FrontSide); return pos; });
  const P3 = (w, q) => skins[w].slice(q * 3, q * 3 + 3);
  { // the top of the wall, rounded over by wet fingers, and the cut faces of the holes
    const pos = [], col = [], idx = [], R = 6; for (let i = 0; i < M; i++) { const o = P3(0, id(i, N)), n = P3(1, id(i, N)), mid = o.map((v, q) => (v + n[q]) / 2), hw = Math.hypot(o[0] - n[0], o[1] - n[1], o[2] - n[2]) / 2; for (let j = 0; j <= R; j++) { const u = (j / R) * Math.PI, e = o.map((v, q) => mid[q] + (v - mid[q]) * Math.cos(u)); pos.push(e[0], e[1] + Math.sin(u) * hw * 0.8, e[2]); col.push(...tint(A[id(i, N)], 1, 0, e)); } }
    for (let i = 0; i < M; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = ((i + 1) % M) * (R + 1) + j; idx.push(a, b, a + 1, b, b + 1, a + 1); } mesh(pos, col, idx);
    const hp = [], hc = [], hi = [], side = (a, b) => { const n = hp.length / 3; for (const [w, q] of [[0, a], [0, b], [1, a], [1, b]]) { const p = P3(w, q); hp.push(...p); const t = tint(A[q], S[q], 0, p); hc.push(...t.map((v) => v * (w ? 0.4 : 0.82))); } hi.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); };
    for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) if (kept(i, j)) { if (!kept(i - 1, j)) side(id(i, j), id(i, j + 1)); if (!kept(i + 1, j)) side(id(i + 1, j), id(i + 1, j + 1)); if (j > 0 && !kept(i, j - 1)) side(id(i, j), id(i + 1, j)); if (j < N - 1 && !kept(i, j + 1)) side(id(i, j + 1), id(i + 1, j + 1)); }
    if (hi.length) mesh(hp, hc, hi);
  }
  const plain = () => new THREE.MeshStandardMaterial({ color: P.state === 'damp' ? base.clone().lerp(new THREE.Color(SKIN.dry), 0.25) : base, roughness: rough, side: THREE.DoubleSide });
  for (let i = 0; i < (P.handles || 0); i++) { const a = 1.75 + i * Math.PI, lo = place(a, 0.5, 0), hi = place(a, 0.8, 0), o = (p, d) => new THREE.Vector3(p[0] + Math.sin(a) * d, p[1], p[2] + Math.cos(a) * d), t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([o(lo, -0.015), o(lo, 0.07), o([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], 0.12), o(hi, 0.08), o(hi, -0.015)]), 28, 0.026, 9), plain()); t.castShadow = true; g.add(t); }
  if (P.lid) { const [r, y] = at(1), l = new THREE.Mesh(new THREE.LatheGeometry([[0.001, 0.075], [0.03, 0.07], [0.034, 0.045], [r * 0.8, 0.026], [r * 1.04, 0.004], [r * 1.02, -0.006], [0.001, -0.006]].map(([a, b]) => new THREE.Vector2(a, b)), 40), plain()); l.position.y = y + 0.02; g.add(l); }
  if (P.cracks) for (let i = 0; i < 4; i++) { let a = rnd(i + s0 * 2) * TAU, s = 0.97; const q = []; for (let j = 0; j < 9; j++) { const p = place(a, s, 0), l = Math.hypot(p[0], p[2]) || 1; q.push(new THREE.Vector3(p[0] * (1 + 0.0008 / l), p[1], p[2] * (1 + 0.0008 / l))); a += (rnd(i * 9 + j) - 0.5) * 0.09; s -= 0.03 + 0.02 * rnd(i * 5 + j); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q), 40, 0.0028, 4), new THREE.MeshStandardMaterial({ color: '#2f2017', roughness: 1 }))); }
  g.scale.setScalar(P.size || 1); g.userData.pot = true; return g;
}
