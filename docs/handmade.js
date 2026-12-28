// How a thing made by hand looks. The design says "a box of stone here, a cylinder of sticks there"; this gives each part the shape that stuff really has when somebody
// with two hands has worked it: worn stones, sticks that bend and taper, thick uneven clay that is hollow if it is a pot, reeds in bundles, skins that sag.
// Only drawing, the same every time for the same thing. The frog cannot change this file.
import { buildRope, cleanRope } from './ropes.js?v=20261221zzzzzzzzzzzzp';
import { blockPart as block } from './blocks.js?v=20261221zzzzzzzzzzzzp';
import { kindOf, drawThing } from './drawn.js?v=20261221zzzzzzzzzzzzp';
import { shapeOf, guessOf, drawShaped } from './shaped.js?v=20261221zzzzzzzzzzzzp';
const TAU = Math.PI * 2;
const rnd = (s) => { const v = Math.sin(s * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const wave = (x, y, z, s) => Math.sin(x * 2.3 + s * 1.7) * Math.sin(y * 2.9 + s * 2.3) * 0.6 + Math.sin(z * 3.1 + s * 3.1 + x * 1.3) * 0.5 + Math.sin(x * 5.3 - y * 4.1 + z * 4.7 + s) * 0.22;
// points that lie on top of each other share one normal, so there is no seam down the back and no star at the poles
export function smooth(geo) {
  geo.computeVertexNormals(); const p = geo.attributes.position, n = geo.attributes.normal, at = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`; const v = at.get(k); if (v) v.push(i); else at.set(k, [i]); }
  for (const l of at.values()) if (l.length > 1) { let x = 0, y = 0, z = 0; for (const i of l) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const d = Math.hypot(x, y, z) || 1; for (const i of l) n.setXYZ(i, x / d, y / d, z / d); }
  return geo;
}
// a little darker near the ground and in the hollows, and never quite the same colour twice
function shadeIt(THREE, geo, s, much = 0.09, low = 0.2, streak = false) {
  geo.computeBoundingBox(); const b = geo.boundingBox, p = geo.attributes.position, c = new Float32Array(p.count * 3), H = Math.max(1e-4, b.max.y - b.min.y);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = 1 + much * (streak ? Math.sin(x * 60 + s) * Math.sin(z * 55 + s * 2) + wave(x, y * 3, z, s) * 0.4 : wave(x * 5, y * 5, z * 5, s)) - low * (1 - Math.min(1, ((y - b.min.y) / H) * 2.2)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = Math.max(0.35, v); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
// a lump between a ball and a block: e how square it is seen from above, k how square from the side, amp how uneven, taper how much narrower at the top
export function lump(THREE, hx, hy, hz, { e = 2, k = 2, amp = 0.05, s = 1, taper = 1, w = 20, h = 12, freq = 1 } = {}) {
  const g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.pow(Math.pow(Math.pow(Math.abs(x), e) + Math.pow(Math.abs(z), e), k / e) + Math.pow(Math.abs(y), k), -1 / k), X = x * r, Y = y * r, Z = z * r, t = 1 + (taper - 1) * (Y + 1) / 2, a = 1 + amp * wave(X * freq, Y * freq, Z * freq, s);
    p.setXYZ(i, X * hx * t * a, Y * hy * (1 + amp * 0.5 * wave(Z, X, Y, s + 4)), Z * hz * t * a);
  }
  return smooth(g);
}
// a length of branch, standing up: thicker at the foot, a slow bend in it, a knot or two, cut ends
function branch(THREE, r0, r1, len, s, bend = 0.05) {
  const N = 9, M = 9, pos = [], idx = [], b1 = (rnd(s) - 0.5) * 2 * bend * len, b2 = (rnd(s + 1) - 0.5) * 2 * bend * len, kn = 0.2 + rnd(s + 2) * 0.6;
  const cx = (v) => Math.sin(v * Math.PI) * b1, cz = (v) => Math.sin(v * Math.PI) * b2;
  for (let j = 0; j <= M; j++) { const v = j / M, bump = Math.exp(-(((v - kn) / 0.06) ** 2)) * 0.22, r = (r0 + (r1 - r0) * v) * (1 + bump + 0.07 * Math.sin(v * 17 + s)); for (let i = 0; i < N; i++) { const a = (i / N) * TAU, q = r * (1 + 0.07 * Math.sin(a * 3 + s + v * 4)); pos.push(cx(v) + Math.cos(a) * q, (v - 0.5) * len, cz(v) + Math.sin(a) * q); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); idx.push(a, a + N, b, b, a + N, b + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); smooth(g);
  // the ends are separate, so that they stay flat and can be paler
  const caps = []; for (const v of [0, 1]) { const c = new THREE.CircleGeometry((v ? r1 : r0) * 0.97, 9); c.rotateX(v ? -Math.PI / 2 : Math.PI / 2); c.translate(cx(v), (v - 0.5) * len, cz(v)); caps.push(c); }
  return { g, caps };
}
// something hollow: outside, over a thick round lip, down the inside to its floor
function vessel(THREE, rb, rt, h, s) {
  const t = Math.max(0.018, Math.min(rb, rt) * 0.2), y0 = -h / 2, y1 = h / 2, belly = (v) => Math.sin(v * Math.PI) * 0.07 * Math.max(rb, rt), pts = [[0.001, y0], [rb * 0.82, y0], [rb * 0.97, y0 + h * 0.03]];
  for (let i = 1; i <= 7; i++) { const v = i / 7; pts.push([rb + (rt - rb) * v + belly(v), y0 + h * (0.03 + 0.92 * v)]); }
  pts.push([rt + t * 0.35, y1 - t * 0.2], [rt + t * 0.1, y1 + t * 0.35], [rt - t * 0.45, y1 + t * 0.35], [rt - t * 0.95, y1 - t * 0.25]);
  for (let i = 6; i >= 1; i--) { const v = i / 7; pts.push([Math.max(0.01, rb + (rt - rb) * v + belly(v) - t), y0 + t + (h - t) * (0.02 + 0.92 * v)]); }
  pts.push([rb * 0.55, y0 + t], [0.001, y0 + t]);
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 26), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), q = 1 + 0.028 * Math.sin(a * 2 + s) + 0.018 * Math.sin(a * 5 + s * 2 + y * 9) + 0.012 * Math.sin(y * 55 + s); p.setXYZ(i, x * q, y + 0.012 * h * Math.sin(a * 3 + s) * ((y - y0) / h), z * q); }
  return smooth(g);
}
const HOLLOW = /\b(bowls?|cups?|pots?|jars?|jugs?|vessels?|basins?|dish(?:es)?|beakers?|buckets?|troughs?|rain-?cups?|hollow|nest|mortar)\b/i;
const NATURAL = new Set(['flesh', 'stone', 'sticks', 'planks', 'clay', 'firedclay', 'mud', 'lime', 'reeds', 'leaves', 'rawhide', 'leather', 'cloth', 'bark', 'bone', 'charcoal', 'cord', 'paper', 'resin', 'ochre', 'feather']);
const ROUGH = { stone: 0.95, clay: 0.92, mud: 1, firedclay: 0.8, sticks: 0.95, planks: 0.85, reeds: 0.95, leaves: 1, rawhide: 0.7, leather: 0.75, bone: 0.55, charcoal: 1 };
// which part of the thing is its body, if the thing is a hollow one: the biggest upright round part
export function bodyOf(parts, name) {
  // a pot is hollow whatever he calls it: shaped of clay, wider at the top than at the foot, and nothing lying across it
  const pot = parts.length > 2 && !/\b(bench|seat|stool|table|face|lid|bell|cairn|tower|post|sign|step)\b/i.test(name || '') && parts.some((p) => p.shape === 'frustum' && ['clay', 'mud', 'firedclay'].includes(p.mat) && p.size[2] >= p.size[0] * 1.08 && p.size[1] > 0.15 && p.size[0] > 0.25);
  if (!HOLLOW.test(name || '') && !pot) return -1; let best = -1, big = 0;
  parts.forEach((p, i) => { if (!['frustum', 'cylinder', 'dome', 'sphere'].includes(p.shape) || !['clay', 'firedclay', 'stone', 'bark', 'mud', undefined].includes(p.mat) || Math.abs((p.rot || [])[0] || 0) > 0.4 || Math.abs((p.rot || [])[2] || 0) > 0.4) return; const v = p.size[0] * p.size[0] * p.size[1]; if (v > big && p.size[1] > 0.1) { big = v; best = i; } });
  return best;
}
// many shapes as one, each with a colour of its own
function together(THREE, list, rough) {
  const pos = [], col = [], c = new THREE.Color(); for (const [g0, hex, s] of list) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position; c.set(hex); g.computeBoundingBox(); const lo = g.boundingBox.min.y, H = Math.max(1e-4, g.boundingBox.max.y - lo); for (let i = 0; i < p.count; i++) { const v = 0.84 + 0.2 * ((p.getY(i) - lo) / H) + 0.05 * wave(p.getX(i) * 6, p.getY(i) * 6, p.getZ(i) * 6, s); pos.push(p.getX(i), p.getY(i), p.getZ(i)); col.push(c.r * v, c.g * v, c.b * v); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, flatShading: true }));
}
const GREYS = ['#8f8f86', '#a19c8e', '#7d807d', '#968c7d', '#878d8b', '#aaa598', '#74756f'];
// a wall of loose stones, as somebody lays one with nothing to hold it: broad flat footings, then stones of every size with each joint crossed by the one above, small ones
// wedged in the gaps, and a rough top that is never level. It follows what has been designed: as long, as deep and as high in each place, and no higher than he has got
export function dryWall(THREE, parts) {
  const B = parts.map((p) => ({ x0: p.pos[0] - p.size[0] / 2, x1: p.pos[0] + p.size[0] / 2, y1: p.pos[1] + p.size[1] / 2, z: p.pos[2], d: p.size[2], h: p.size[1] })), x0 = Math.min(...B.map((b) => b.x0)), x1 = Math.max(...B.map((b) => b.x1)), Z = B.reduce((a, b) => a + b.z, 0) / B.length;
  const top = (x) => Math.max(0, ...B.filter((b) => x >= b.x0 - 0.03 && x <= b.x1 + 0.03).map((b) => b.y1)), high = Math.max(...B.map((b) => b.y1)), up = B.filter((b) => b.y1 > 0.2), deep = Math.max(0.26, ...(up.length ? up : B).map((b) => Math.min(0.42, b.d))), list = [];
  const stone = (x, y, z, w, h, d, s, o = {}) => { const g = lump(THREE, w / 2, h / 2, d / 2, { e: 3.4 + rnd(s) * 1.6, k: 3 + rnd(s + 1) * 1.6, amp: 0.1 + rnd(s + 2) * 0.05, s, w: 9, h: 6, taper: 0.86 + rnd(s + 3) * 0.2 }); g.rotateZ(o.lean ?? (rnd(s + 4) - 0.5) * 0.13); g.rotateY((rnd(s + 5) - 0.5) * 0.3); g.translate(x, y, z); list.push([g, GREYS[Math.floor(rnd(s + 6) * GREYS.length)], s]); };
  let y = 0, s = 11 + x1 * 3, row = 0;
  while (y < high - 0.05 && row < 12) {
    const foot = row === 0, hc = foot ? 0.17 : (0.19 - 0.075 * (y / Math.max(0.4, high))) * (0.85 + rnd(s + row) * 0.35), D = foot ? deep * 1.55 : deep * (1.18 - 0.36 * (y / high));
    for (let x = x0 - rnd(s + row * 7) * 0.12 + (row % 2) * 0.07, k = 0; x < x1 - 0.04 && k < 40; k++) {
      s += 1.37; const w = Math.min(hc * (1.15 + rnd(s) * (foot ? 1.7 : 1.5)), x1 - x + 0.06), cx = x + w / 2, T = top(cx); x += w * 0.97; if (T < y + hc * 0.45) continue; const h = Math.min(hc * (0.88 + rnd(s + 0.3) * 0.36), T - y + 0.05);
      if (foot && D > 0.42) { stone(cx, y + h / 2, Z - D * 0.24, w * 1.04, h, D * 0.56, s); stone(cx + 0.05, y + h * 0.48, Z + D * 0.25, w, h * 0.95, D * 0.54, s + 50); } else stone(cx, y + h / 2, Z + (rnd(s + 0.6) - 0.5) * 0.05, w * 1.05, h * 1.08, D * (0.9 + rnd(s + 0.7) * 0.22), s);
      if (rnd(s + 0.9) < 0.42) for (const f of [-1, 1]) if (rnd(s + f) < 0.6) stone(x, y + hc * (0.2 + rnd(s + 2 * f) * 0.6), Z + f * D * 0.47, 0.065, 0.055, 0.06, s + 90 + f); // a wedge in the gap
    }
    y += hc * 0.96; row += 1;
  }
  // stones on their edges along the top, where it has got to its height, and one or two that have rolled off
  if (high > 0.42) for (let x = x0 + 0.08; x < x1 - 0.05;) { s += 2.11; const w = 0.09 + rnd(s) * 0.11, T = top(x + w / 2); if (T > high * 0.82 && rnd(s + 3) > 0.16) stone(x + w / 2, T + 0.035 + rnd(s + 1) * 0.03, Z, w, 0.12 + rnd(s + 2) * 0.07, deep * (0.72 + rnd(s + 4) * 0.25), s, { lean: (rnd(s + 5) - 0.5) * 0.55 }); x += w * (0.95 + rnd(s + 6) * 0.35); }
  for (let k = 0; k < 3; k++) stone(x0 + (x1 - x0) * rnd(k + 5.5), 0.045, Z + (k % 2 ? 1 : -1) * (deep + 0.16 + rnd(k + 8) * 0.16), 0.13 + rnd(k) * 0.07, 0.09, 0.12, k + 300);
  const g = new THREE.Group(); g.add(together(THREE, list, 0.96)); return g;
}
export const isDryWall = (parts, name) => /\b(wall|screen|wind ?break|dyke|dike)\b/i.test(name || '') && parts.length > 0 && parts.filter((p) => p.mat === 'stone' && p.shape === 'box').length >= parts.length * 0.7;
// a flake struck off a flint: a thin dark leaf of glassy stone with sharp edges, a ridge or two down its back, thick at the end it was struck from, where a bit of pale rind is left
export function flintFlakes(THREE, name, n = 5) {
  const many = n > 1 && /\b(chips|flakes)\b/i.test(name), list = [], one = (L, W, H, x, z, turn, s) => {
    const N = 9, rim = [], pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c); for (let i = 0; i < N; i++) { const a = (i / N) * TAU, u = Math.cos(a), w = W * (0.62 + 0.38 * (1 - u) / 2) * (0.88 + rnd(s + i) * 0.24); rim.push([u * L * (u > 0 ? 0.62 : 0.46) * (0.93 + rnd(s + i * 3) * 0.14), 0.012 + 0.02 * rnd(s + i * 5), Math.sin(a) * w * 0.5]); }
    const r1 = [-L * 0.26, H, W * 0.05], r2 = [L * 0.2, H * 0.62, -W * 0.06], u0 = [0, 0, 0]; for (let i = 0; i < N; i++) { const a = rim[i], b = rim[(i + 1) % N], near = (a[0] + b[0]) / 2 > -L * 0.04 ? r2 : r1; tri(b, a, near); tri(a, b, u0); } for (const f of [1, -1]) { const e = rim.filter((q) => Math.sign(q[2]) === f || q[2] === 0).sort((p, q) => Math.abs(p[0]) - Math.abs(q[0]))[0]; if (f > 0) tri(r1, e, r2); else tri(r1, r2, e); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.rotateY(turn); g.translate(x, 0, z); list.push([g, ['#5d5d64', '#686469', '#565e65'][Math.floor(rnd(s + 2) * 3)], s]);
  };
  if (many) for (let k = 0; k < n; k++) one(0.3 + rnd(k + 2) * 0.14, 0.17, 0.05, Math.cos(k * 2.3) * (0.2 + (k > 4 ? 0.13 : 0)), Math.sin(k * 2.3) * (0.17 + (k > 4 ? 0.13 : 0)), k * 1.7, k * 9 + 3); else one(0.9, 0.66, 0.13, 0, 0, 0.3, [7, 19, 31, 43][String(name).length % 4]);
  const m = together(THREE, list, 0.38); m.material.flatShading = true; m.material.side = THREE.DoubleSide; const g = new THREE.Group(); g.add(m); return g;
}
export const isFlake = (name) => /\bflint\b.*\b(flakes?|chips?)\b|\b(flakes?|chips?) of flint\b/i.test(name || '') && !/\b(knife|axe|handle|haft\w*)\b/i.test(name || '');
// a piece of skin: a soft sheet with a cut, uneven edge that lies in folds; dried hide is pale and stiff and turns up at the rim; a cap has kept the shape of what it dried on
export function skinPiece(THREE, name) {
  const stiff = /\b(raw|dried|stiff)/i.test(name) || /\bhide\b/i.test(name), cap = /\bcap\b/i.test(name), R = 12, N = 34, pos = [], idx = [], up = (u, a) => cap ? 0.34 * Math.sqrt(Math.max(0, 1 - u ** 3)) + 0.012 * Math.sin(a * 7) * u : stiff ? 0.05 + 0.11 * u * u * (0.7 + 0.5 * Math.sin(a * 3 + 1)) + 0.012 * Math.sin(u * 9 + a) : 0.055 + 0.05 * Math.sin(Math.cos(a) * u * 6.5 + 0.8) * (0.4 + u * 0.6) + 0.026 * Math.sin(Math.sin(a) * u * 9 + Math.cos(a) * 3);
  for (let j = 0; j <= R; j++) for (let i = 0; i < N; i++) { const u = j / R, a = (i / N) * TAU, e = cap ? 0.42 * (1 + 0.04 * Math.sin(a * 5)) : 0.48 * (1 + 0.13 * Math.sin(a * 2 + 0.6) + 0.07 * Math.sin(a * 5 + 2) + 0.035 * Math.sin(a * 11)); pos.push(Math.cos(a) * u * e * (cap ? 1 : 1.12), Math.max(0.008, up(u, a)), Math.sin(a) * u * e); }
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N); idx.push(a, b, a + N, b, b + N, a + N); }
  const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); top.setIndex(idx); smooth(top); shadeIt(THREE, top, 5, 0.1, 0.22);
  const under = top.clone(); under.translate(0, -0.016, 0); const col = stiff ? '#d3bf96' : '#6d4429', M = (c, side) => new THREE.MeshStandardMaterial({ color: c, roughness: stiff ? 0.62 : 0.82, vertexColors: true, side }), g = new THREE.Group(); g.add(new THREE.Mesh(top, M(col, THREE.DoubleSide)), new THREE.Mesh(under, M(stiff ? '#b9a27a' : '#b08a64', THREE.DoubleSide))); return g;
}
export const isSkin = (name) => /\b(leather|raw ?hide|hides?|pelt)\b/i.test(name || '') && !/\b(drum|bag|pouch|strap|thong|belt|cord|strips?|lace|shoe|boot|jacket|bound|book|rack|ball)\b/i.test(name || '') && !(shapeOf(name) && shapeOf(name).form !== 'hat');
// what is drawn from what it is called, whatever anybody has designed for it
export const isNamed = (name) => isFlake(name) || isSkin(name) || !!kindOf(name);
export const byName = (THREE, name, model) => (isFlake(name) ? flintFlakes(THREE, name, (model && model.n) || 5) : isSkin(name) && !/\bstitched\b/i.test(name) ? skinPiece(THREE, name) : drawThing(THREE, name, { lump, shadeIt, smooth, branch }, model));
// a thing nobody has drawn, or could: something that will do, from whatever its name lets on
export const drawAnyway = (THREE, name) => drawShaped(THREE, guessOf(name), { lump, shadeIt, smooth });
export const blockPart = (THREE, p, i) => block(THREE, p, i, { shadeIt, smooth, vessel, flintFlakes });
// the meshes for one part, or null when the plain shape is the right one (things that were made in a factory)
export function handPart(THREE, p, i, { hollow = false, laid = false } = {}) {
  if (!NATURAL.has(p.mat) || p.glow) return null; const [x, y, z] = p.size, s = i * 3.7 + x * 11 + y * 7 + 1, out = [], M = p.mat;
  const paint = (geo, o = {}) => { const c = new THREE.Color(o.color || p.color); if (o.pale) c.lerp(new THREE.Color(0xead9b4), o.pale); if (o.dark) c.multiplyScalar(o.dark); const m = new THREE.Mesh(shadeIt(THREE, geo, s, o.much ?? 0.08, o.low ?? 0.18, o.streak), new THREE.MeshStandardMaterial({ color: c, roughness: ROUGH[M] ?? 0.9, metalness: 0, vertexColors: true, side: o.both ? THREE.DoubleSide : THREE.FrontSide })); out.push(m); return m; };
  if (M === 'flesh') { // what is alive or was: smooth, long in one direction, with thin flat fins, and a shrimp curled round on itself
    if (p.shape === 'torus') { const N = 26, K = 9, pos = [], idx = [], R = x / 2, V = new THREE.Vector3(); for (let a = 0; a <= N; a++) { const f = a / N, w = -0.5 + f * 4.4, th = y / 2 * (0.5 + 0.62 * Math.sin(Math.min(1, f * 1.5 + 0.12) * 1.5708)) * (1 - 0.72 * f * f) * (1 + 0.06 * Math.cos(f * 44)), r = R * (1 - 0.16 * f); for (let b = 0; b < K; b++) { const q = (b / K) * TAU; V.set(Math.cos(w) * (r + Math.cos(q) * th), Math.sin(q) * th * 0.9, Math.sin(w) * (r + Math.cos(q) * th)); pos.push(V.x, V.y, V.z); if (a < N) { const A = a * K + b, B = a * K + ((b + 1) % K); idx.push(A, B, A + K, B, B + K, A + K); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); out.push(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.4, side: THREE.DoubleSide }))); return out; }
    const g = p.shape === 'cone' ? new THREE.ConeGeometry(x / 2, y, 16) : new THREE.SphereGeometry(0.5, 22, 14); if (p.shape === 'cone') g.scale(1, 1, z / x); else g.scale(x, y, z); out.push(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.42, metalness: p.metal || 0 }))); return out;
  }
  if (M === 'stone' && p.shape === 'box' && laid && Math.max(x, y, z) > 0.24) { // a wall of stone is a lot of stones: courses of them, each lying across the joint below
    const hy = Math.max(1, Math.round(y / 0.17)), h = y / hy, nz = Math.max(1, Math.round(z / 0.3)), d = z / nz; for (let q = 0; q < hy; q++) { const nx = Math.max(1, Math.round(x / 0.3) - (x > 0.8 && q % 2 ? 1 : 0)), w = x / nx; for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const S = s + q * 13 + a * 5 + b * 3, wide = w * (0.98 + rnd(S) * 0.1), tall = h * (1.04 + rnd(S + 1) * 0.12), g = lump(THREE, wide / 2, tall / 2, (d * (1 + rnd(S + 2) * 0.14)) / 2, { e: 3.1, k: 2.9, amp: 0.085, s: S, w: 14, h: 9 }); g.rotateY((rnd(S + 3) - 0.5) * 0.16); g.translate((a + 0.5) * w - x / 2 + (rnd(S + 4) - 0.5) * 0.03, (q + 0.5) * h - y / 2, (b + 0.5) * d - z / 2 + (rnd(S + 5) - 0.5) * 0.04); paint(g, { dark: 0.86 + rnd(S + 6) * 0.3 }); } } return out;
  }
  const round = p.shape === 'cylinder' || p.shape === 'frustum' || p.shape === 'capsule' || p.shape === 'cone', top = p.shape === 'frustum' ? z : p.shape === 'cone' ? 0.02 : x;
  if (hollow) { if (p.shape === 'dome' || p.shape === 'sphere') paint(vessel(THREE, x * 0.28, x / 2, Math.min(y, x * 0.7), s), { low: 0.25 }); else paint(vessel(THREE, x / 2, Math.max(0.05, top / 2), y, s), { low: 0.25 }); return out; }
  if (M === 'sticks' || (M === 'planks' && round) || M === 'bone') {
    const pale = M === 'bone' ? 0 : 0.55; let L = y, r0 = x / 2, r1 = p.shape === 'frustum' ? z / 2 : p.shape === 'cone' ? x * 0.06 : x * 0.42, turn = null;
    if (p.shape === 'box') { const d = [x, y, z], ax = d.indexOf(Math.max(...d)), o = d.filter((_, k) => k !== ax); if (Math.max(...d) < Math.max(...o) * 2.2 || Math.max(...o) > Math.min(...o) * 2.6) {
      // a flat board of sticks is a row of sticks side by side
      const long = ax, w = d.indexOf([...d].sort((a, b) => b - a)[1]) === long ? (long + 1) % 3 : d.indexOf([...d].sort((a, b) => b - a)[1]), th = Math.max(0.03, Math.min(...d)), n = Math.max(2, Math.min(9, Math.round(d[w] / Math.max(0.05, th * 1.05))));
      for (let q = 0; q < n; q++) { const b = branch(THREE, th * 0.52, th * 0.44, d[long] * (0.94 + rnd(s + q) * 0.1), s + q * 5, 0.012), grp = [b.g, ...b.caps]; for (const [k, g] of grp.entries()) { if (long === 0) g.rotateZ(Math.PI / 2); if (long === 2) g.rotateX(Math.PI / 2); const off = [0, 0, 0]; off[w] = ((q + 0.5) / n - 0.5) * d[w]; g.translate(...off); paint(g, { pale: k ? pale : 0, streak: !k, low: 0.1, dark: k ? 1 : 0.9 + rnd(s + q * 2) * 0.2 }); } } return out; }
      L = d[ax]; r0 = Math.max(...o) / 2; r1 = r0 * 0.84; turn = ax; }
    if (p.shape === 'sphere' || p.shape === 'dome' || p.shape === 'torus') return null; if (L < r0 * 1.2) { paint(lump(THREE, r0, L / 2, r0, { k: 7, amp: 0.02, s })); return out; }
    const b = branch(THREE, r0, r1, L, s, r0 > 0.09 ? 0.015 : 0.035); [b.g, ...b.caps].forEach((g, k) => { if (turn === 0) g.rotateZ(Math.PI / 2); if (turn === 2) g.rotateX(Math.PI / 2); paint(g, { pale: k ? pale : 0, streak: !k, low: 0.08 }); }); return out;
  }
  if (M === 'reeds' && (p.shape === 'box' || round) && Math.min(x, y, p.shape === 'box' ? z : x) > 0.02) {
    // reeds never come one thick piece at a time: laid side by side, or in a bundle, or standing round a point as thatch
    if (p.shape === 'cone' || (p.shape === 'frustum' && top < x * 0.75)) { const n = 26; paint(lump(THREE, x / 2 * 0.94, y / 2, x / 2 * 0.94, { k: 6, taper: Math.max(0.05, top / x), amp: 0.02, s }), { dark: 0.72 }); for (let q = 0; q < n; q++) { const a = (q / n) * TAU, rb = x / 2, rt = top / 2 + 0.01, L = Math.hypot(rb - rt, y) * (1.02 + rnd(s + q) * 0.12), b = branch(THREE, 0.022 * x + 0.008, 0.012, L, s + q, 0.02).g; b.rotateZ(Math.atan2(rb - rt, y)); b.translate((rb + rt) / 2, 0, 0); b.rotateY(-a); paint(b, { dark: 0.88 + rnd(s + q * 3) * 0.28, low: 0.12 }); } return out; }
    if (p.shape === 'box') { const d = [x, y, z], ord = [0, 1, 2].sort((a, b) => d[b] - d[a]), th = Math.max(0.025, Math.min(0.06, d[ord[2]])), n = Math.max(3, Math.min(16, Math.round(d[ord[1]] / (th * 0.95)))); for (let q = 0; q < n; q++) { const b = branch(THREE, th * 0.55, th * 0.4, d[ord[0]] * (0.93 + rnd(s + q) * 0.14), s + q, 0.02).g; if (ord[0] === 0) b.rotateZ(Math.PI / 2); if (ord[0] === 2) b.rotateX(Math.PI / 2); const off = [0, 0, 0]; off[ord[1]] = ((q + 0.5) / n - 0.5) * d[ord[1]]; b.translate(...off); paint(b, { dark: 0.86 + rnd(s + q * 3) * 0.3, low: 0.05 }); } return out; }
    if (x > 0.07) { const n = 7; for (let q = 0; q < n; q++) { const a = (q / (n - 1)) * TAU, r = q ? x * 0.33 : 0, b = branch(THREE, x * 0.19, x * 0.13, y * (0.94 + rnd(s + q) * 0.14), s + q, 0.02).g; b.translate(Math.cos(a) * r, 0, Math.sin(a) * r); paint(b, { dark: 0.86 + rnd(s + q * 3) * 0.3, low: 0.08 }); } return out; }
    paint(branch(THREE, x / 2, top / 2, y, s, 0.04).g, { low: 0.05 }); return out;
  }
  if (M === 'leaves' && p.shape !== 'torus') {
    const hz = p.shape === 'box' ? z : x, up = p.shape === 'dome' ? y / 2 : 0; const base = lump(THREE, x / 2 * 0.86, y / 2 * 0.86, hz / 2 * 0.86, { amp: 0.1, s, w: 14, h: 9 }); base.translate(0, up, 0); paint(base, { dark: 0.62 });
    const n = Math.max(14, Math.min(46, Math.round((x * hz + x * y + y * hz) * 70))), pos = [], col = []; const v = new THREE.Vector3(), nn = new THREE.Vector3(), q = new THREE.Quaternion(), f = new THREE.Vector3(0, 0, 1), L = Math.max(0.045, Math.min(0.13, Math.cbrt(x * y * hz) * 0.3)), leaf = [[0, -1, 0], [0.5, 0, 0.16], [0, 1, 0], [0, -1, 0], [0, 1, 0], [-0.5, 0, 0.16]];
    for (let j = 0; j < n; j++) { const t = 1 - (2 * (j + 0.5)) / n, a = j * 2.39996, r = Math.sqrt(1 - t * t); nn.set(Math.cos(a) * r, t, Math.sin(a) * r); q.setFromUnitVectors(f, nn); const sp = rnd(s + j) * TAU, c = 0.75 + rnd(s + j * 1.7) * 0.45; for (const [lx, ly, lz] of leaf) { v.set((lx * Math.cos(sp) - ly * Math.sin(sp)) * L, (lx * Math.sin(sp) + ly * Math.cos(sp)) * L, lz * L).applyQuaternion(q); pos.push(v.x + nn.x * x / 2 * 0.92, v.y + nn.y * y / 2 * 0.92 + up, v.z + nn.z * hz / 2 * 0.92); col.push(c, c, c); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); out.push(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: p.color, roughness: 1, vertexColors: true, side: THREE.DoubleSide }))); return out;
  }
  if (p.shape === 'torus') { const t = Math.max(0.01, y / 5), g = new THREE.TorusGeometry(x / 2, t, 9, 30), q = g.attributes.position, uneven = M === 'cord' || M === 'reeds' ? 0.05 : 0.14; for (let k = 0; k < q.count; k++) { const a = Math.atan2(q.getY(k), q.getX(k)), f = 1 + (M === 'cord' ? 0.012 * Math.sin(a * 46) : 0.02 * Math.sin(a * 3 + s) + 0.012 * Math.sin(a * 7 + s)); const cx = Math.cos(a) * x / 2, cy = Math.sin(a) * x / 2, d = 1 + uneven * Math.sin(a * 4 + s); q.setXYZ(k, (cx + (q.getX(k) - cx) * d) * f, (cy + (q.getY(k) - cy) * d) * f, q.getZ(k) * d); } paint(smooth(g), { low: 0.05 }); return out; }
  const hard = M === 'stone', thin = ['rawhide', 'leather', 'cloth', 'paper', 'bark'].includes(M), amp = hard ? 0.075 : M === 'mud' ? 0.06 : thin ? 0.015 : M === 'planks' ? 0.012 : 0.035, hz = p.shape === 'box' ? z : x;
  if (p.shape === 'box') paint(lump(THREE, x / 2, y / 2, hz / 2, { e: hard ? 3.6 : M === 'planks' ? 14 : thin ? 7 : 5, k: hard ? 3.4 : M === 'planks' ? 14 : 5, amp, s, w: 24, h: 14 }), { streak: M === 'planks' });
  else if (round) paint(p.shape === 'capsule' ? lump(THREE, x / 2, y / 2, x / 2, { k: 3, amp, s, w: 18, h: 14 }) : lump(THREE, x / 2, y / 2, x / 2, { k: hard ? 4 : 8, amp: hard ? amp * 0.8 : amp * 0.7, s, taper: Math.max(0.04, top / x), w: 24, h: 16 }));
  else { const g = lump(THREE, x / 2, p.shape === 'dome' ? y : x / 2, x / 2, { amp: hard ? 0.09 : amp, s, w: 18, h: p.shape === 'dome' ? 16 : 12 }); if (p.shape === 'dome') { const q = g.attributes.position; for (let k = 0; k < q.count; k++) if (q.getY(k) < 0) q.setY(k, 0); smooth(g); } paint(g); }
  return out;
}
// ---- the land's own stones and leaves, from the same hand ----
export const boulder = (THREE, r, s = 3) => { const g = lump(THREE, r, r * 0.8, r * 0.94, { e: 2.7, k: 2.6, amp: 0.1, s, w: 14, h: 10, freq: 1.25 }); return shadeIt(THREE, g, s, 0.1, 0.22); };
// light from above on the top of it, and dim underneath
export function lit(THREE, g, low = 0.7, high = 1.1) { g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(low + (high - low) * ((p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1)) ** 0.8, i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }
export const white = (THREE, g) => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };
export const foliage = (THREE, r, s = 2) => lit(THREE, lump(THREE, r, r, r, { amp: 0.085, s, w: 16, h: 11, freq: 2.3 }));
// a tuft: a few blades from one root, each leaning its own way and curling over at the tip. Stands on y = 0
// a leafy lump: a dark heart of one or more round parts, [x, y, z, r] each, with small leaves standing out all over them. One shape, coloured by whoever draws it
export function leafy(THREE, lobes, n = 120, leaf = 0.13, s = 1, flat = 1) {
  const pos = [], nor = [], col = [], lo = Math.min(...lobes.map((l) => l[1] - l[3] * flat)), hi = Math.max(...lobes.map((l) => l[1] + l[3] * flat)), up = (y) => 0.62 + 0.5 * Math.max(0, Math.min(1, (y - lo) / (hi - lo || 1))) ** 0.8;
  lobes.forEach(([x, y, z, r], i) => { const g = lump(THREE, r * 0.94, r * 0.94 * flat, r * 0.94, { amp: 0.09, s: s + i, w: 14, h: 9, freq: 2.1 }).toNonIndexed(), p = g.attributes.position, q = g.attributes.normal; for (let k = 0; k < p.count; k++) { const Y = p.getY(k) + y, c = up(Y) * 0.72; pos.push(p.getX(k) + x, Y, p.getZ(k) + z); nor.push(q.getX(k), q.getY(k), q.getZ(k)); col.push(c, c, c); } });
  const area = lobes.reduce((a, l) => a + l[3] * l[3], 0), V = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), P = [[0, -0.7, 0], [0.42, 0, 0.12], [0, 1, 0.05], [0, -0.7, 0], [0, 1, 0.05], [-0.42, 0, 0.12]];
  lobes.forEach(([x, y, z, r], i) => { const m = Math.round((n * r * r) / area); for (let j = 0; j < m; j++) {
    const t = 1 - (2 * (j + 0.5)) / m, a = j * 2.39996 + i, w = Math.sqrt(1 - t * t); N.set(Math.cos(a) * w, t, Math.sin(a) * w); V.set(x + N.x * r, y + N.y * r * flat, z + N.z * r); if (lobes.some((l, k) => k !== i && Math.hypot(V.x - l[0], (V.y - l[1]) / flat, V.z - l[2]) < l[3] * 0.9)) continue; // not inside the next one
    T.set(rnd(s + j) - 0.5, rnd(s + j * 1.3) * 0.9 - 0.75, rnd(s + j * 1.9) - 0.5).normalize(); B.crossVectors(N, T).normalize(); T.crossVectors(B, N).addScaledVector(N, 0.32).normalize(); const L = leaf * (0.75 + rnd(s + j * 2.7) * 0.6), c = up(V.y) * (0.82 + rnd(s + j * 3.1) * 0.42);
    for (const [u, v, h] of P) { pos.push(V.x + (B.x * u + T.x * v + N.x * h) * L, V.y + (B.y * u + T.y * v + N.y * h) * L, V.z + (B.z * u + T.z * v + N.z * h) * L); nor.push(N.x, N.y * 0.8 + 0.2, N.z); col.push(c, c, c); }
  } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
}
export function blades(THREE, h, n = 5, w = 0.03, spread = 0.07) {
  const pos = [], nor = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.4, H = h * (0.6 + 0.4 * rnd(i + 3)), out = 0.16 + rnd(i + 9) * 0.42, rx = Math.cos(a) * spread * rnd(i + 5), rz = Math.sin(a) * spread * rnd(i + 5), sx = -Math.sin(a), sz = Math.cos(a), P = (v, side) => { const b = out * H * v * v, W = w * (1 - v * v) * side; return [rx + Math.cos(a) * b + sx * W, H * v * (1 - 0.14 * v * out), rz + Math.sin(a) * b + sz * W]; }; const st = [0, 0.4, 0.75, 1]; for (let k = 0; k < 3; k++) { const A = P(st[k], 1), B = P(st[k], -1), C = P(st[k + 1], 1), D = P(st[k + 1], -1); pos.push(...A, ...B, ...C); if (k < 2) pos.push(...B, ...D, ...C); for (let q = 0; q < (k < 2 ? 6 : 3); q++) nor.push(Math.cos(a) * 0.35, 0.9, Math.sin(a) * 0.35); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}
// stones set one against the next along the edge of some water, on the side he worked from
export function stoneEdge(THREE, c, rx, rz, from, arc, heightAt, s = 5) {
  const g = new THREE.Group(), n = Math.round((arc * (rx + rz)) / 2 / 0.31); for (let i = 0; i < n; i++) { const a = from - arc / 2 + (arc * (i + 0.5)) / n + (rnd(s + i) - 0.5) * 0.06, w = 0.15 + rnd(s + i * 2) * 0.05, h = 0.085 + rnd(s + i * 3) * 0.05, m = new THREE.Mesh(shadeIt(THREE, lump(THREE, w, h, w * 0.72, { e: 3, k: 2.8, amp: 0.09, s: s + i, w: 14, h: 9 }), i, 0.1, 0.2), new THREE.MeshStandardMaterial({ color: new THREE.Color(['#8f8f86', '#9b988c', '#7f827d', '#a09a8b'][i % 4]), roughness: 0.95, vertexColors: true })), x = c.x + Math.cos(a) * rx, z = c.z + Math.sin(a) * rz; m.position.set(x, heightAt(x, z) + h * 0.55, z); m.rotation.set((rnd(i) - 0.5) * 0.2, -a + Math.PI / 2 + (rnd(s + i * 5) - 0.5) * 0.3, (rnd(i + 7) - 0.5) * 0.2); g.add(m); }
  return g;
}
// a patch of something lying on the ground: it goes up and down with it, and its edge is not a circle. Its colour thins out at the rim
export function layOn(THREE, x, z, r, color, heightAt, { lift = 0.03, s = 1, uneven = 0.16, rough = 1 } = {}) {
  const R = 10, N = 40, pos = [], idx = [], alpha = []; for (let j = 0; j <= R; j++) for (let i = 0; i < N; i++) { const a = (i / N) * TAU, q = j / R, k = r * q * (1 + uneven * q * (0.6 * Math.sin(a * 3 + s) + 0.4 * Math.sin(a * 5 + s * 2.3))), px = Math.cos(a) * k, pz = Math.sin(a) * k; pos.push(px, heightAt(x + px, z + pz) + lift, pz); alpha.push(1, 1, 1, q > 0.95 ? 0 : q > 0.85 ? 0.6 : 1); if (j < R) { const A = j * N + i, B = j * N + ((i + 1) % N); idx.push(A, B, A + N, B, B + N, A + N); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(alpha, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: rough, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.position.set(x, 0, z); return m;
}

// vines, cord, and things that have been tied: drawn from how they really are
export const ropeThing = (THREE, R) => buildRope(THREE, cleanRope(R), { lump, shadeIt, branch }), ropeOk = cleanRope;
