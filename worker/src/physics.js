// Would it stand? A drawing of a thing is looked at the way the ground would look at it: what touches what, what is held up by what, and whether its weight is over what it stands on.
// What would hang in the air comes down until it meets something. What would fall over falls over, and lies the way it fell. It never says what a thing should look like.
import { rotation } from '../../docs/shapes.js';
const TOL = 0.028, TAU = Math.PI * 2, HEAVY = { stone: 2.6, metal: 7, clay: 1.9, firedclay: 1.9, mud: 1.7, glass: 2.4, lime: 1.6, bone: 1.7, planks: 0.65, sticks: 0.65, charcoal: 0.4, leather: 0.9, rawhide: 0.9, bark: 0.4, reeds: 0.25, leaves: 0.15, feather: 0.05, cloth: 0.3, cord: 0.6, paper: 0.5 };
const mul = (R, v) => R.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]), tmul = (R, v) => [0, 1, 2].map((k) => R[0][k] * v[0] + R[1][k] * v[1] + R[2][k] * v[2]);
const radii = (p) => { const [x, , z] = p.size; return p.shape === 'frustum' ? [x / 2, z / 2] : p.shape === 'bowl' ? [z / 2, x / 2] : p.shape === 'cone' ? [x / 2, 0.004] : [x / 2, x / 2]; }; // at the foot, at the top
const ROUND = new Set(['cylinder', 'frustum', 'cone', 'capsule', 'wrap', 'plait', 'bowl']), FLAT = new Set(['box', 'sheet', 'chip']);
const arc = (p, u) => [(u - 0.5) * p.size[0], p.size[1] * (Math.sin(Math.PI * u) - 0.5), 0];
// points on the skin of a part, in its own frame
function skin(p) {
  const [x, y, z] = p.size, out = [];
  if (FLAT.has(p.shape)) { const n = 6; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const a = i / n - 0.5, b = j / n - 0.5; for (const s of [-0.5, 0.5]) out.push([a * x, s * y, b * z], [a * x, b * y, s * z], [s * x, a * y, b * z]); } }
  else if (ROUND.has(p.shape)) { const [r0, r1] = radii(p); for (let i = 0; i <= 8; i++) for (let k = 0; k < 20; k++) { const v = i / 8, a = k / 20 * TAU, r = r0 + (r1 - r0) * v; out.push([Math.cos(a) * r, (v - 0.5) * y, Math.sin(a) * r]); } for (const [s, r] of [[-0.5, r0], [0.5, r1]]) for (const f of [0, 0.5]) for (let k = 0; k < 10; k++) out.push([Math.cos(k / 10 * TAU) * r * f, s * y, Math.sin(k / 10 * TAU) * r * f]); }
  else if (p.shape === 'torus') { const t = Math.max(0.01, y / 5); for (let i = 0; i < 28; i++) for (let k = 0; k < 6; k++) { const a = i / 28 * TAU, b = k / 6 * TAU, r = x / 2 + Math.cos(b) * t; out.push([Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * t]); } }
  else if (p.shape === 'bent') { for (let i = 0; i <= 24; i++) { const c = arc(p, i / 24); for (let k = 0; k < 6; k++) { const b = k / 6 * TAU; out.push([c[0], c[1] + Math.cos(b) * z / 2, Math.sin(b) * z / 2]); } } }
  else { const dome = p.shape === 'dome', r = x / 2, h = dome ? y : r; for (let i = 0; i <= 10; i++) for (let k = 0; k < 18; k++) { const v = dome ? i / 10 * Math.PI / 2 : (i / 10 - 0.5) * Math.PI, a = k / 18 * TAU; out.push([Math.cos(a) * Math.cos(v) * r, Math.sin(v) * h, Math.sin(a) * Math.cos(v) * r]); } if (dome) for (let k = 0; k < 10; k++) out.push([Math.cos(k / 10 * TAU) * r * 0.5, 0, Math.sin(k / 10 * TAU) * r * 0.5]); }
  return out;
}
// how far a point is outside a part (less than nothing: inside it), in the part's own frame
function off(p, [a, b, c]) {
  const [x, y, z] = p.size;
  if (FLAT.has(p.shape)) { const q = [Math.abs(a) - x / 2, Math.abs(b) - y / 2, Math.abs(c) - z / 2]; return Math.hypot(...q.map((v) => Math.max(0, v))) + Math.min(0, Math.max(...q)); }
  if (ROUND.has(p.shape)) { const [r0, r1] = radii(p), v = Math.max(0, Math.min(1, b / y + 0.5)), dr = Math.hypot(a, c) - (r0 + (r1 - r0) * v), dy = Math.abs(b) - y / 2; return Math.hypot(Math.max(0, dr), Math.max(0, dy)) + Math.min(0, Math.max(dr, dy)); }
  if (p.shape === 'torus') return Math.hypot(Math.hypot(a, b) - x / 2, c) - Math.max(0.01, y / 5);
  if (p.shape === 'bent') { let d = 9; for (let i = 0; i <= 24; i++) { const q = arc(p, i / 24); d = Math.min(d, Math.hypot(a - q[0], b - q[1], c)); } return d - z / 2; }
  const r = x / 2, h = p.shape === 'dome' ? y : r, k = Math.hypot(a / r, b / h, c / r), d = (k - 1) * Math.min(r, h); return p.shape === 'dome' ? Math.max(d, -b) : d;
}
const volume = (p) => { const [x, y, z] = p.size, [a, b] = radii(p); return p.shape === 'box' || p.shape === 'sheet' ? x * y * z : p.shape === 'chip' ? x * y * z * 0.4 : p.shape === 'torus' ? 2 * 9.87 * (x / 2) * Math.max(0.01, y / 5) ** 2 : p.shape === 'sphere' ? 4.19 * (x / 2) ** 3 : p.shape === 'dome' ? 2.09 * (x / 2) ** 2 * y : p.shape === 'bent' ? 3.14 * (z / 2) ** 2 * (x + y) : p.shape === 'wrap' ? 3.14 * x * y * 0.02 : (3.14 * y * (a * a + a * b + b * b)) / 3 * (p.shape === 'bowl' ? 0.4 : 1); };
const weigh = (p) => Math.max(1e-6, volume(p) * (HEAVY[p.mat] || (p.metal > 0.5 ? 5 : 1)));
function body(p) { const R = rotation(p.rot || [0, 0, 0]), at = (v) => mul(R, v).map((q, k) => q + p.pos[k]), pts = skin(p).map(at), c = at(p.shape === 'dome' ? [0, p.size[1] * 0.38, 0] : p.shape === 'cone' ? [0, -p.size[1] * 0.25, 0] : [0, 0, 0]); return { p, R, pts, w: weigh(p), c, low: Math.min(...pts.map((q) => q[1])) }; }
const outside = (B, q) => off(B.p, tmul(B.R, q.map((v, k) => v - B.p.pos[k])));
function meet(A, B, tol = TOL) { const l = []; for (const q of A.pts) if (outside(B, q) <= tol) l.push(q); for (const q of B.pts) if (outside(A, q) <= tol) l.push(q); return l; }
// how far a spot on the ground is from being over the footprint of these points (0: over it)
export function overhang([x, z], pts) {
  const P = pts.map((q) => [q[0], q[2] ?? q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (!P.length) return 9; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && cr(h.at(-2), h.at(-1), p) <= 1e-9) h.pop(); h.push(p); } h.pop(); return h; };
  const H = [...half(P), ...half([...P].reverse())]; if (!H.length) return Math.hypot(x - P[0][0], z - P[0][1]); let inside = H.length > 2, best = [9, null];
  for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1e-9, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)), qx = a[0] + dx * u, qz = a[1] + dz * u, d = Math.hypot(x - qx, z - qz); if (d < best[0]) best = [d, [qx, qz]]; if (cr(a, b, [x, z]) < 0) inside = false; }
  overhang.at = best[1]; overhang.in = inside ? best[0] : 0; return inside ? 0 : best[0];
}
// it stands if its weight is over its footprint, and not so near the edge of it that a breath would have it over (a ball is allowed to be a ball)
const topples = (c, low, foot) => overhang([c[0], c[2]], foot) > 0.02 || overhang.in < 0.07 * (c[1] - low);
function groups(B) { const root = B.map((_, i) => i), find = (i) => { while (root[i] !== i) i = root[i]; return i; }, hits = {}; for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const l = meet(B[i], B[j]); if (l.length) { hits[`${i},${j}`] = l; root[find(i)] = find(j); } } const G = new Map(); B.forEach((_, i) => { const r = find(i); G.set(r, [...(G.get(r) || []), i]); }); return { G: [...G.values()], hits }; }
const centre = (l) => { const W = l.reduce((a, b) => a + b.w, 0); return [0, 1, 2].map((k) => l.reduce((a, b) => a + b.c[k] * b.w, 0) / W); };
const nameOf = (p, i) => (p.is ? `the ${String(p.is).replace(/^the\s+/i, '')}` : `part ${i + 1} (${p.shape})`), LOOSE = new Set(['stone', 'clay', 'firedclay', 'planks', 'bone', 'metal']), TIES = new Set(['wrap', 'plait']);
// what is wrong with it, in plain words. Nothing: it stands
export function faults(parts) {
  const B = (parts || []).map(body), out = []; if (!B.length) return ['There is nothing there.'];
  const { G, hits } = groups(B);
  for (const g of G) { const l = g.map((i) => B[i]), low = Math.min(...l.map((b) => b.low)); if (low > TOL) { out.push(`${cap(g.map((i) => nameOf(parts[i], i)).slice(0, 3).join(' and '))} ${g.length > 1 ? 'touch' : 'touches'} nothing that is held up: ${g.length > 1 ? 'they hang' : 'it hangs'} in the air.`); continue; }
    const c = centre(l), foot = l.flatMap((b) => b.pts.filter((q) => q[1] < TOL)); if (topples(c, low, foot)) out.push(`${G.length > 1 ? cap(nameOf(parts[g[0]], g[0])) : 'It'} would fall over: its weight is not over what it stands on.`); }
  // a loose heavy piece on top of others stays there only if its middle is over them, unless something ties it
  B.forEach((b, i) => { if (!LOOSE.has(parts[i].mat) || b.low < TOL) return; const mine = Object.entries(hits).filter(([k]) => k.split(',').includes(String(i))), by = mine.map(([k]) => k.split(',').map(Number).find((q) => q !== i)); if (!mine.length || by.some((j) => TIES.has(parts[j].shape) || parts[j].mat === 'cord') || (parts[i].mat !== 'stone' && by.some((j) => parts[j].mat === parts[i].mat))) return; const pts = mine.flatMap(([, l]) => l); if (pts.some((q) => q[1] > b.c[1] + 0.02)) return; if (overhang([b.c[0], b.c[2]], pts) > 0.03) out.push(`${cap(nameOf(parts[i], i))} would slide off: its middle is not over what it rests on.`); });
  return out;
}
const cap = (s) => s[0].toUpperCase() + s.slice(1), r3 = (v) => Math.round(v * 1000) / 1000;
const euler = (R) => { const y = Math.asin(Math.max(-1, Math.min(1, R[0][2]))); return Math.abs(R[0][2]) < 0.99999 ? [Math.atan2(-R[1][2], R[2][2]), y, Math.atan2(-R[0][1], R[0][0])] : [Math.atan2(R[2][1], R[1][1]), y, 0]; };
const turn = ([ux, , uz], a) => { const c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [[t * ux * ux + c, -s * uz, t * ux * uz], [s * uz, c, -s * ux], [t * ux * uz, s * ux, t * uz * uz + c]]; }, times = (A, C) => A.map((r) => [0, 1, 2].map((k) => r[0] * C[0][k] + r[1] * C[1][k] + r[2] * C[2][k]));
// lets go of it, and gives back how it comes to rest
export function letFall(parts) {
  let P = (parts || []).map((p) => ({ ...p, pos: [...p.pos], rot: [...(p.rot || [0, 0, 0])] })); if (!P.length) return P;
  // what is wholly inside another part was never seen
  { const B = P.map(body); const keep = P.filter((_, i) => !B.some((b, j) => j !== i && b.w > B[i].w && B[i].pts.every((q) => outside(b, q) < -0.004))); if (keep.length) P = keep; }
  { const low = Math.min(...P.map((p) => body(p).low)); if (Math.abs(low) > 0.004) P.forEach((p) => { p.pos[1] -= low; }); }
  for (let n = 0; n < P.length + 2; n++) { // down, the lowest first, until it meets something
    const B = P.map(body), { G } = groups(B), up = G.filter((g) => Math.min(...g.map((i) => B[i].low)) > TOL).sort((a, b) => Math.min(...a.map((i) => B[i].low)) - Math.min(...b.map((i) => B[i].low)))[0]; if (!up) break;
    const rest = B.filter((_, i) => !up.includes(i)); let d = 0; for (; d < 3; d += 0.02) { const low = Math.min(...up.map((i) => B[i].low)) - d; if (low <= 0.004) break; if (rest.some((b) => up.some((i) => B[i].pts.some((q) => outside(b, [q[0], q[1] - d, q[2]]) <= 0.004)))) break; } if (d < 0.001) d = 0.01; for (const i of up) P[i].pos[1] -= d; }
  const { G } = groups(P.map(body));
  for (const g of G) for (let n = 0; n < 90; n++) { // over it goes, a little at a time, about the edge it is standing on
    const l = g.map((i) => body(P[i])), low = Math.min(...l.map((b) => b.low)), c = centre(l), foot = l.flatMap((b) => b.pts.filter((q) => q[1] < low + 0.02)); if (!topples(c, low, foot)) break;
    const [px, pz] = overhang.at || [foot[0][0], foot[0][2]], way = overhang.in > 0 ? -1 : 1, dx = (c[0] - px) * way + (n ? 0 : 1e-5), dz = (c[2] - pz) * way, L = Math.hypot(dx, dz) || 1, Q = turn([dz / L, 0, -dx / L], 0.05), piv = [px, low, pz]; for (const i of g) { const p = P[i]; p.pos = mul(Q, p.pos.map((v, k) => v - piv[k])).map((v, k) => v + piv[k]); p.rot = euler(times(Q, rotation(p.rot))); } const now = Math.min(...g.map((i) => body(P[i]).low)); for (const i of g) P[i].pos[1] -= now; }
  return P.map((p) => ({ ...p, pos: p.pos.map(r3), rot: p.rot.map(r3) }));
}
