// A go at fire, played as the pieces of work it was (worker/src/legs.js): what he uses lies round him on the ground, he takes up what he needs for each piece, puts it
// down again and takes up the next, and nothing jumps from one place to another. Every place here follows from how far along he is, and from nothing else. Only drawing.
const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); }, mix = (a, b, u) => a + (b - a) * u, near = (p, d) => [p.x + d[0], p.y + d[1], p.z + d[2]];
const mixAll = (a, b, u) => { const o = {}; for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz', 's']) o[k] = mix(a[k] ?? (k === 's' ? 1 : 0), b[k] ?? (k === 's' ? 1 : 0), u); return o; };
const TOP = /\b(?:cup|bowl|dish|mortar)\b/i, FLINT = /\b(?:flint|flake|chips?|blade|knife)\b/i, STONE = /\b(?:stone|rock|slate|slab)\b/i;
export const BOW = 1.7, AT = { x: -0.04, z: 1.62 }, PILE = { x: 0.52, z: 1.72 };
export const isBow = (o) => { const h = String((o && o.name) || '').split(/\b(?:with|tied|bound|on|in|from|for)\b/i)[0]; return /\bbow\b/i.test(h) && !/\b(?:stick|drill|broken|bowl)\b/i.test(h); };
// how long each thing is, beside him, who is about two high and two wide. A small cup is as wide as both his hands, and a chip of flint is as long as two of his fingers
export const sizeOf = (role, o) => { const n = (o && o.name) || ''; return role === 'bow' ? BOW : role === 'cap' ? 0.4 : role === 'pile' ? 0.32 : role === 'pinch' ? 0.15 : role === 'heap' ? 0.3 : role === 'slab' ? 0.95 : role === 'bed' ? 0.72 : TOP.test(n) ? 0.54 : FLINT.test(n) ? (/\bchips?\b/i.test(n) ? 0.2 : 0.26) : STONE.test(n) ? 0.72 : role === 'up' ? 0.58 : /\b(?:short|peg)\b/i.test(n) ? 0.74 : 0.95; };
const REST = { wood: { x: -0.86, z: 1.3, ry: 0.75 }, edge: { x: 0.24, z: 2.12, ry: 0.4 }, base: { x: -0.6, z: 1.85, ry: 0.15 }, up: { x: 0.72, z: 2.02, ry: 0.35 }, bow: { x: 1.16, z: 1.5, ry: 0.95 }, cap: { x: 0.98, z: 1.02, ry: 0.3 } };
// every thing that is in it, once: what it is, how big, and where it lies while he does not need it
export function laidOut(sc) {
  const all = {}, add = (key, o, role, lies) => { if (o && !all[key]) all[key] = { o, role, big: sizeOf(role, o), lies: REST[lies] }; return o ? key : null; }, id = (o) => (o ? `i${o.id}` : null);
  const onIt = sc.legs.find((l) => l.slab || l.bed) || {}; add('slab', onIt.slab, 'slab', null); add('bed', onIt.bed, 'bed', null); // the flat stone, and what he spread on it, under all the rest
  const legs = sc.legs.map((l) => { const w = id(l.work), t = id(l.tool) === w && w ? `${w}/2` : id(l.tool);
    if (l.act === 'scrape') return { ...l, w: add(w, l.work, 'wood', 'wood'), t: add(t, l.tool, 'edge', 'edge') };
    if (l.act === 'pack') { add('pile', l.tool, 'pile', null); add('pinch', l.tool, 'pinch', null); add('heap', l.tool, 'heap', null); return { ...l, w: add(w, l.work, 'base', 'base'), t: 'pinch' }; }
    if (l.heap) add('heap', l.heap, 'heap', null); return { ...l, w: add(w, l.work, 'base', 'base'), t: add(t, l.tool, 'up', 'up'), b: add('bow', l.bow, 'bow', 'bow'), k: add('cap', l.cap, 'cap', 'cap') }; });
  return { all, legs };
}
const known = new WeakMap(), of = (sc) => { if (!known.has(sc)) known.set(sc, laidOut(sc)); return known.get(sc); };
export const thingsOf = (sc) => of(sc).all;
// how high and how long each thing turned out to be when it was drawn (scene.js puts it here)
const drawnAs = new Map(); export const measured = (at, key, half, len) => { drawnAs.set(`${at}/${key}`, { half, len }); if (drawnAs.size > 200) drawnAs.delete(drawnAs.keys().next().value); };
export function posed(sc, C, t) {
  const { all, legs } = of(sc), j = C.leg || 0, leg = legs[j], H = (k) => drawnAs.get(`${sc.at}/${k}`) || { half: 0.05, len: (all[k] || {}).big || 0.5 };
  const slabTop = all.slab ? H('slab').half * 1.9 : 0, FL = slabTop + (all.bed ? H('bed').half * 1.8 : 0);
  const rest = (k) => { const l = all[k].lies || PILE; return { x: l.x, y: H(k).half, z: l.z, ry: l.ry || 0, rx: 0, rz: 0, s: 1 }; }, based = (k) => ({ x: AT.x, y: FL + H(k).half, z: AT.z, ry: 0, rx: 0, rz: 0, s: 1 }), topOf = (l) => FL + (l.w ? H(l.w).half * 2 * (TOP.test((l.work || {}).name || '') ? 0.6 : 0.96) : 0.01);
  // one piece of work, h of the way through one go of it
  const doing = (l, h, i, n) => {
    const put = {}, a = Math.sin(h * Math.PI * 2);
    if (l.act === 'scrape') { // the far end of the stick points down and away. The edge goes along it from his hand to the end, and comes back above it
      const rz = -0.3, W = { x: 0.1, y: 0.47, z: 1.46, rx: 0, ry: -0.12, rz }, L = H(l.w).len, g = h < 0.6 ? smooth(h / 0.6) : 1 - smooth((h - 0.6) / 0.4), up = h > 0.6 ? Math.sin(((h - 0.6) / 0.4) * Math.PI) * 0.1 : 0, s = mix(-0.08, 0.4, g) * L, P = { x: W.x + s * Math.cos(rz), y: W.y + s * Math.sin(rz) + 0.07 + up, z: W.z + 0.03 + s * 0.12 };
      put[l.w] = W; put[l.t] = { ...P, rx: 0.2, ry: 0.3, rz: -0.9 }; return { put, L: [W.x - 0.4 * L * Math.cos(rz), W.y - 0.4 * L * Math.sin(rz) + 0.02, W.z - 0.05], R: [P.x + 0.08, P.y + 0.1, P.z - 0.07], bend: 0.12 + 0.03 * g, sway: 0.02 * g, look: { x: 0.02 + 0.06 * g, y: -0.42 }, W: { x: P.x, y: P.y - 0.14, z: P.z } };
    }
    const base = l.w ? based(l.w) : { x: AT.x, y: 0, z: AT.z }, top = topOf(l); if (l.w) put[l.w] = base;
    if (l.act === 'pack') { // down to the little heap, a pinch between his fingers, over, in, and two pats
      const p = { x: PILE.x, y: 0.1, z: PILE.z }, q = { x: AT.x + 0.03, y: top + 0.07, z: AT.z }, u = h < 0.28 ? 1 - smooth(h / 0.28) : h < 0.36 ? 0 : smooth((h - 0.36) / 0.3), pat = h > 0.7 ? 0.05 * Math.abs(Math.sin(((h - 0.7) / 0.3) * Math.PI * 2)) : 0, f = { x: mix(p.x, q.x, u), y: mix(p.y, q.y, u) + Math.sin(u * Math.PI) * 0.26 + pat, z: mix(p.z, q.z, u) };
      put.pinch = { ...f, y: f.y - 0.03, s: h > 0.32 && h < 0.7 ? 1 : 0 }; return { put, L: [AT.x - 0.3, FL + Math.max(0.16, H(l.w).half * 1.6), AT.z - 0.06], R: [f.x + 0.02, f.y + 0.1, f.z - 0.08], bend: 0.18 + 0.04 * u, sway: (1 - u) * 0.03, look: { x: mix(0.14, 0, u), y: -0.5 }, W: { ...base, y: top } };
    }
    const S = H(l.t).len, y0 = top + 0.01, x = AT.x + 0.02, end = y0 + S, tired = 1 - 0.18 * (i / Math.max(1, n)), saw = a * 0.27 * tired, mid = y0 + S * 0.52, press = Math.sin(t * 9) * 0.004; put[l.t] = { x, y: y0 + S / 2, z: AT.z, rx: 0, ry: 0, rz: Math.PI / 2, spin: saw * 26 }; if (l.k) put.cap = { x, y: end + 0.05, z: AT.z, rx: 0, ry: 0.3, rz: 0 };
    if (l.b) { put.bow = { x: x + saw, y: mid, z: AT.z + 0.13, rx: 0, ry: Math.PI, rz: 0 }; return { put, L: [x, end + (l.k ? 0.12 : 0.05) + press, AT.z - 0.05], R: [x + BOW * 0.45 + saw, mid + 0.01, AT.z + 0.0], bend: 0.2, sway: saw * 0.09, look: { x: 0, y: -0.48 }, W: { ...base, y: top } }; }
    const down = end - 0.04 - S * 0.4 * (((C.go + h) / 3) % 1), r = 0.115; put[l.t].spin = a * 5; return { put, L: [x - r, down + 0.03, AT.z - a * 0.1], R: [x + r, down - 0.03, AT.z + a * 0.1], bend: 0.18, sway: 0, look: { x: 0, y: -0.48 }, W: { ...base, y: top } };
  };
  // his hands on the things where they lie, before he lifts them or as he lets them go. What stands ready already is not taken up twice
  const lying = (l, k) => { const before = legs.slice(0, l === leg ? j : legs.indexOf(l)).some((x) => x.w === k && x.act !== 'scrape'); return before && k === l.w && l.act !== 'scrape' ? based(k) : rest(k); };
  const atRest = (l) => { const put = {}, hand = (k, side) => { const p = k && lying(l, k); return p ? near(p, [side * 0.02, 0.09, -0.07]) : [side * 0.62, 0.3, 1.2]; }; for (const k of [l.w, l.t, l.b, l.k]) if (k && k !== 'pinch') put[k] = lying(l, k); return { put, L: hand(l.act === 'drill' && l.b ? l.t && (all[l.t].lies.x < 0.3 ? l.t : l.k || l.t) : l.w, -1), R: l.act === 'pack' ? [PILE.x, 0.24, PILE.z - 0.08] : l.b ? (() => { const p = rest(l.b); return [p.x + 0.1, 0.16, p.z - 0.3]; })() : hand(l.t, 1), bend: 0.24, sway: 0, look: { x: 0.05, y: -0.5 }, W: { ...AT, y: 0.2 } }; };
  const blend = (A, B, u, lift = 0.14) => { const arc = Math.sin(u * Math.PI) * lift, put = {}; for (const k of new Set([...Object.keys(A.put), ...Object.keys(B.put)])) { const a = A.put[k] || (all[k].lies ? rest(k) : { ...B.put[k], s: 0 }), b = B.put[k] || (all[k].lies ? rest(k) : { ...A.put[k], s: 0 }), far = Math.hypot(a.x - b.x, a.z - b.z) > 0.05; put[k] = mixAll(a, b, u); if (far) put[k].y += arc * (all[k].role === 'base' ? 0.4 : 1); if (a.spin || b.spin) put[k].spin = mix(a.spin || 0, b.spin || 0, u); } const v = (p, q) => p.map((x, i) => mix(x, q[i], u) + (i === 1 ? arc : 0)); return { put, L: v(A.L, B.L), R: v(A.R, B.R), bend: mix(A.bend, B.bend, u), sway: mix(A.sway, B.sway, u), look: { x: mix(A.look.x, B.look.x, u), y: mix(A.look.y, B.look.y, u) }, W: B.W }; };
  const down = sc.mood === 'down', glad = sc.mood === 'proud', idle = { put: {}, L: [-0.78, 0.36, 1.05], R: [0.78, 0.36, 1.05], bend: 0.04, sway: 0, look: { x: 0, y: -0.3 }, W: { ...AT, y: 0.2 } }, looks = () => { const S = atRest(leg); if (leg.w && leg.act !== 'scrape') S.put[leg.w] = based(leg.w); return { ...S, L: [-0.42, 0.24 + Math.sin(t * 1.3) * 0.006, 1.36], R: [0.44, 0.24, 1.36], bend: 0.3, sway: Math.sin(t * 1.1) * 0.012, look: { x: -0.03, y: -0.55 }, W: { ...AT, y: topOf(leg) } }; };
  let P; const last = () => doing(leg, 1, C.n - 1, C.n);
  if (C.part === 'take') { const u = C.u, before = j ? atRest(legs[j - 1]) : idle; P = u < 0.42 ? blend({ ...before, put: atRest(leg).put }, atRest(leg), smooth(u / 0.42), 0.05) : blend(atRest(leg), doing(leg, 0, 0, C.n), smooth((u - 0.42) / 0.58)); }
  else if (C.part === 'lay') P = blend(doing(leg, 1, C.n - 1, C.n), { ...atRest(leg), put: { ...atRest(leg).put, ...(leg.w && leg.act !== 'scrape' ? { [leg.w]: based(leg.w) } : {}) } }, smooth(C.u));
  else if (C.part === 'do') P = doing(leg, C.h, C.i, C.n);
  else if (C.part === 'pause') P = C.u < 0.4 ? blend(last(), looks(), smooth(C.u / 0.4)) : C.u < 0.6 ? looks() : blend(looks(), doing(leg, 0, 0, C.n), smooth((C.u - 0.6) / 0.4));
  else if (C.part === 'see') P = blend(last(), looks(), smooth(C.u / 0.42));
  else { const S = looks(), E = { ...S, bend: glad ? 0.06 : down ? 0.24 : 0.14, look: glad ? { x: 0, y: -0.12 } : down ? { x: 0, y: -0.55 } : { x: 0, y: -0.36 }, L: [-0.62, glad ? 0.5 : 0.28, 1.2], R: [0.62, glad ? 0.5 : 0.28, 1.2] }; P = blend(S, E, smooth(C.u * 2.5 - 0.6), 0); }
  // the rest of his things lie where they lie; the shavings gather, go over pinch by pinch, and stay under what he spins
  const put = P.put; for (const k of Object.keys(all)) if (all[k].lies && !put[k]) { const stands = legs.slice(0, j).some((l) => l.w === k && l.act === 'pack'); put[k] = stands ? based(k) : rest(k); }
  if (all.slab) put.slab = { x: AT.x, y: H('slab').half, z: AT.z, ry: 0.2 }; if (all.bed) put.bed = { x: AT.x, y: slabTop + H('bed').half, z: AT.z, ry: 0 };
  const pk = legs.findIndex((l) => l.act === 'pack'), scr = legs.findIndex((l) => l.act === 'scrape'), so = C.part === 'do' ? (C.i + C.h) / C.n : C.part === 'take' ? 0 : 1, came = scr < 0 || j > scr ? 1 : so, went = pk < 0 ? 1 : j > pk ? 1 : j < pk ? 0 : C.part === 'do' ? (C.i + smooth((C.h - 0.66) / 0.1)) / C.n : C.part === 'take' ? 0 : 1, taken = pk < 0 || j < pk ? 0 : j > pk ? 1 : C.part === 'do' ? (C.i + (C.h > 0.32 ? 1 : 0)) / C.n : C.part === 'take' ? 0 : 1;
  if (all.pile) put.pile = { x: PILE.x, y: H('pile').half * 0.8, z: PILE.z, ry: 0.4, s: Math.max(0, Math.cbrt(came) * Math.cbrt(Math.max(0, 1 - taken * 0.97))) };
  const inIt = legs.find((l) => l.act !== 'scrape'); if (all.heap) put.heap = { x: AT.x + 0.03, y: topOf(inIt || leg) + H('heap').half * 0.35, z: AT.z, ry: 1, s: Math.cbrt(went) * (j === legs.length - 1 && leg.act === 'drill' && C.part !== 'take' ? 0.86 : 1) };
  return { W: P.W, T: { x: 0, y: 0, z: 0 }, B: null, L: P.L, R: P.R, bend: P.bend, nod: 0, sway: P.sway, puff: 0, mouth: 0, jolt: 0, apart: 0, look: P.look, feel: C.part === 'after' ? sc.mood : C.part === 'see' ? 'curious' : 'busy', put, glow: { x: AT.x + 0.05, y: topOf(leg) + (all.heap ? H('heap').half * 0.9 : 0) + 0.01, z: AT.z + 0.03 } };
}
