// Quill at something with a thing in it: he goes for what he needs, brings it in his mouth, puts it down, sees to it, and it holds or it does not.
// The same steps are used on the island while it happens and for looking at it again later (quillwatch.js). What he had and what came of it is kept by the island
// (worker/src/quilldoes.js). This only draws it, and decides nothing. The frog cannot change this file.
const clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (u) => { const k = clamp(u); return k * k * (3 - 2 * k); }, hump = (u) => Math.sin(clamp(u) * Math.PI), mix = (a, b, u) => a + (b - a) * u;
export const ACTS = ['fetch', 'press', 'build', 'dig', 'bring', 'apart'];
const BRING = 4.2, AT = 0.8; // coming with it and putting it down; and how far in front of him the thing lies
const LEAN = 1.05; // how steeply a thing stands that is pushed up against his nest
const DO = { fetch: 6, press: 9, build: 6.5, dig: 9, bring: 0.6, apart: 9 }, SEE = 3, AFTER = 3.6;
const carries = (sc) => ['press', 'build', 'bring'].includes(sc.act) && !(sc.act === 'build' && sc.end === 'none') && (sc.parts || []).length > 0;
export const startOf = (sc) => (carries(sc) ? BRING : 0);
export const lengthOf = (sc) => startOf(sc) + (DO[sc.act] || 6) + SEE + AFTER;
// where the end of it begins: what is played on the island once it is known how it came out
export const endFrom = (sc) => startOf(sc) + (DO[sc.act] || 6);
const still = () => ({ pitch: 0, roll: 0, up: 0, hx: 0, hy: 0, arms: [0, 0], open: 0, soft: 0, sniff: 0, hit: null, prop: null });
const nosing = (P, t) => { P.pitch = 0.32; P.hx = 0.12 + Math.sin(t * 2.6) * 0.08; P.hy = Math.sin(t * 1.4) * 0.32; P.sniff = 1; };
// where each of them lies before him: one in the middle, or side by side
const spot = (i, n) => ({ x: n > 1 ? (i - (n - 1) / 2) * 0.36 : 0, y: 0, z: AT, ry: 0.35 * (i - (n - 1) / 2), rx: 0, rz: 0, in: 'ground', spread: 0, squash: 1, s: 1 });
// him at work on it, s seconds in, over and over for as long as it takes. S is what is filled in
function work(sc, S, s, u) {
  const P = S.P, n = S.items.length;
  if (sc.act === 'fetch') { nosing(P, s); const c = s % 3; if (c < 0.5) { P.hx = -hump(c * 2) * 0.35; P.hit = { k: 'hands', n: Math.floor(s / 3) }; } S.items.forEach((o) => { o.show = false; }); }
  else if (sc.act === 'press') { // one paw and then the other, with his weight on it
    const by = sc.way, k = Math.sin(s * 5), in2 = smooth(u * 2.5); P.pitch = 0.36 + 0.05 * Math.abs(k); P.hx = 0.16; P.roll = k * 0.05; P.arms = [-0.85 - 0.45 * Math.max(0, k), -0.85 - 0.45 * Math.max(0, -k)];
    S.items.forEach((o, i) => { o.x *= mix(1, 0.3, in2); o.z = mix(o.z, AT - 0.1, in2); o.y = i * 0.05 * in2; o.squash = 1 - 0.28 * in2 - 0.1 * Math.abs(k); });
    if (by === 'fold') { P.arms = [-1.05, -1.05]; P.hx = 0.3 + 0.12 * k; P.roll = 0; } // held down with both paws, and pushed over with his nose
    if (by === 'gnaw') { P.arms = [-1, -1]; P.hx = 0.34 + 0.05 * Math.sin(s * 22) * (s % 2.4 < 1.7 ? 1 : 0); P.hy = 0.22 * Math.sin(s * 0.9); P.roll = 0; const up = in2 * (1 - smooth((u - 0.9) / 0.1)); S.items.forEach((o, i) => { o.squash = 1; if (!i) { o.y = 0.34 * up; o.z = mix(o.z, 0.62, up); o.ry += 0.25 * Math.sin(s * 0.9) * up; } }); } // up between his paws and into the side of his mouth
    if (by === 'tie') { P.arms = [-1, -0.7]; P.hx = 0.24 + 0.14 * Math.sin(s * 2.4); P.hy = 0.42 * Math.cos(s * 2.4); P.roll = 0.08 * Math.cos(s * 2.4); }
  } else if (sc.act === 'build') { // nose under it, and up against the rest
    const c = (s % 3.2) / 3.2, push = hump(c * 1.4), up = smooth(u * 1.5); P.pitch = 0.18 + 0.16 * push; P.hx = 0.18 - 0.34 * push; P.arms = [-0.7 - 0.6 * push, -0.7 - 0.6 * push]; P.roll = Math.sin(s * 7) * 0.03 * push;
    S.items.forEach((o) => { o.z += 0.16 * up; if (sc.side !== 'inside') { o.rx = -LEAN * up - 0.1 * push; o.y = 0.1 * up + 0.04 * push; } else o.squash = 1 - 0.25 * up; }); S.nest = 1;
  } else if (sc.act === 'dig') {
    const lean = sc.held && n, first = n && !lean ? 3 : 0, stick = S.items[0]; if (stick && !lean) { stick.x = mix(0, 0.55, smooth(s / first)); stick.ry = mix(0.2, 1.1, smooth(s / first)); stick.z = AT - 0.05 + 0.1 * smooth(s / first); }
    if (s < first) { P.pitch = 0.34; P.hx = 0.2; P.hy = -mix(0, 0.45, smooth(s / first)); P.sniff = 1; } // a push with the nose, and it is out of his way
    else { P.pitch = 0.38; P.hx = 0.1; P.arms = [-1.2 + Math.sin(s * 9) * 0.75, -1.2 - Math.sin(s * 9) * 0.75]; P.roll = Math.sin(s * 9) * 0.05; P.hit = { k: 'dig', n: Math.floor(s * 2.8) }; }
    if (lean && u < 0.6) { const c = (s % 1.8) / 1.8, push = hump(c * 1.3), slip = sc.held === 'slips' ? smooth((c - 0.6) / 0.2) * (1 - smooth((c - 0.85) / 0.15)) : 0; P.arms = [-0.5, -0.5]; P.pitch = 0.2 + 0.2 * push; P.hx = 0.1 + 0.32 * push - 0.2 * slip; P.hy = 0.5 * slip; P.roll = 0.1 * slip; P.hit = push > 0.9 && sc.held === 'digs' ? { k: 'dig', n: Math.floor(s / 1.8) } : null; stick.in = 'mouth'; stick.poke = 1 - 0.6 * slip; } // the stick in his mouth and his weight on it
    else if (lean) { stick.x = 0.55; stick.ry = 1.1; stick.z = AT + 0.05; }
    const from = lean && sc.held === 'slips' ? DO.dig * 0.6 : first; S.hole = smooth((u * DO.dig - from) / (DO.dig - from));
  } else if (sc.act === 'apart') {
    const old = S.items[0], [stick, flint] = S.got; const down = smooth((s - 0.6) / 0.9) * (1 - smooth((s - 1.7) / 0.8)), gone = s > 3.4, f = clamp((s - 3.4) / 0.42), again = s > 5; P.pitch = 0.36 * down; P.hx = 0.12 * down; P.sniff = s < 1.5 ? 1 : 0;
    if (old) { old.show = !gone; if (s > 1.6) { old.in = 'mouth'; } }
    if (stick) { stick.show = gone; if (!again) stick.in = 'mouth'; else { const p = hump(((s - 5) % 2) / 1.5); stick.x = -0.14 + 0.08 * p; stick.z = AT; stick.ry = 0.1; P.pitch = 0.3 + 0.08 * p; P.hx = 0.18; P.hy = 0.14 - 0.2 * p; } }
    if (flint) { flint.show = gone; flint.x = 0.42; flint.z = AT; flint.y = 0.72 * (1 - f * f); flint.rz = (1 - f) * 2; } if (gone && !again) { P.hx = 0.3; P.hy = -0.35; P.pitch = 0.06; }
  }
}
// How it came out. e: 0 to 1 as it shows; t: seconds since he took his paws off it
function outcome(sc, S, t, e) {
  const P = S.P, held = ['made', 'held'].includes(sc.end), fell = sc.end === 'fell';
  if (sc.act === 'fetch') { if (sc.end === 'got') { for (const o of S.items) o.in = 'mouth'; P.hx = -0.16 * hump(t / 1.2); P.pitch = 0.05; } else { for (const o of S.items) o.show = false; P.pitch = -0.04; P.hy = Math.sin(t * 1.5) * 0.5; P.hx = t < SEE ? -0.12 : 0.24 * e; P.sniff = 1; } }
  if (sc.act === 'press') { S.items.forEach((o, i) => { o.x *= 0.3; o.z = AT - 0.1; o.y = i * 0.05; o.squash = 0.72; });
    if (held && S.got[0]) { S.items.forEach((o) => { o.show = false; }); Object.assign(S.got[0], { show: true, x: 0, y: 0.03 * hump(t / 0.7), z: AT - 0.05, squash: 1 }); }
    else if (fell) S.items.forEach((o, i) => { const k = smooth(t / 0.9); o.spread = k; o.squash = mix(0.72, 0.9, k); o.x += (i - (S.items.length - 1) / 2) * 0.45 * k; o.y *= 1 - k; }); }
  if (sc.act === 'build') { S.nest = 1; S.items.forEach((o) => { o.z += 0.16; const lean = sc.side !== 'inside'; if (held) { if (lean) { o.rx = -LEAN; o.y = 0.1; } else o.squash = 0.75; } else if (fell) { const k = smooth((t - 0.5) / 0.6); o.rx = lean ? -LEAN * (1 - k) : 0; o.y = lean ? 0.1 * (1 - k) : 0; o.z -= 0.2 * k; o.spread = 0.8 * k; } else o.show = false; }); }
  if (sc.act === 'dig') { const o = S.items[0]; if (o) { o.x = 0.55; o.ry = 1.1; o.z = AT + 0.05; } S.hole = sc.end === 'dug' ? 1 : mix(1, 0.3, smooth(t / 1.5)); }
  if (sc.act === 'apart') { const [stick, flint] = S.got; for (const o of S.items) o.show = false; if (stick) Object.assign(stick, { show: true, x: -0.14, z: AT, ry: 0.1 }); if (flint) Object.assign(flint, { show: true, x: 0.42, z: AT }); }
  // he sits up and looks at it; and then he is pleased, in his way, or he is not
  if (sc.act !== 'fetch') { P.pitch = mix(0.22, held || sc.end === 'dug' ? -0.02 : 0.1, e); P.hx = mix(0.22, held ? 0.06 : 0.26, e); P.hy = t < SEE ? Math.sin(t * 2) * 0.2 : 0; P.sniff = t < SEE ? 1 : 0; if (held && t > SEE) { P.up = 0.1 * Math.abs(Math.sin((t - SEE) * 5)) * (1 - smooth((t - SEE) / 1.3)); P.soft = 0.4; } if (!held && t > SEE && sc.end !== 'dug') P.roll = Math.sin((t - SEE) * 14) * 0.05 * (1 - smooth((t - SEE) / 0.9)); }
}
const blank = (sc) => { const n = (sc.parts || []).length; return { P: still(), x: 0, z: 0, yaw: 0, walk: 0, hole: 0, nest: sc.act === 'build' ? 1 : 0, part: 'do', items: (sc.parts || []).map((_, i) => ({ ...spot(i, n), show: true })), got: [].concat(sc.got || []).map((_, i) => ({ ...spot(i, 1), show: false })) }; };
// the whole of it, s seconds after it began
export function play(sc, s) {
  const S = blank(sc), b = startOf(sc), d = DO[sc.act] || 6; s = Math.max(0, Math.min(s, lengthOf(sc)));
  if (s < b) { // he comes in from the side with the last of it in his mouth. The rest he has brought already
    const u = smooth(s / 2.3), turn = smooth((s - 2.1) / 0.7), dip = hump((s - 2.7) / 1.4), last = S.items.at(-1); S.part = 'bring'; S.x = mix(-2.6, 0, u); S.yaw = mix(Math.PI / 2, 0, turn); S.walk = s < 2.5 ? 1 : 0; S.P.pitch = 0.4 * dip; S.P.hx = 0.05 + 0.1 * dip; if (last && s < 3.4) last.in = 'mouth'; S.items.forEach((o, i) => { o.stage = i < S.items.length - 1; }); return S; }
  s -= b; if (s < d) { work(sc, S, s, s / d); return S; }
  s -= d; S.part = s < SEE ? 'see' : 'after'; outcome(sc, S, s, smooth((s - SEE) / 0.8));
  if (sc.act === 'bring' && s > SEE) { const k = s - SEE; S.yaw = Math.PI * 0.75 * smooth(k / 0.8); const g = Math.max(0, k - 0.8) * 0.9; S.x = Math.sin(S.yaw) * g; S.z = Math.cos(S.yaw) * g; S.walk = k > 0.8 ? 1 : 0; S.P = still(); S.items.forEach((o) => { o.stage = true; }); }
  if (sc.act === 'fetch' && sc.end === 'got' && s > SEE - 1) { const k = s - SEE + 1; S.yaw = (Math.PI / 2) * smooth(k / 0.8); S.x = Math.max(0, k - 0.6) * 0.42; S.walk = k > 0.6 ? 1 : 0; }
  return S;
}
// him at it on the island, before anybody knows how it will come out: a stretch of work, and then a look at it. The thing is there from the start
export function during(use, s) {
  const d = (DO[use.act] || 6), c = s % (d + 2.4), S = blank(use); work(use, S, Math.min(c, d), s > d ? 1 : c / d); if (c > d) { S.P = still(); S.P.hx = 0.24; S.P.pitch = 0.08; S.P.hy = Math.sin(s * 1.6) * 0.25; S.P.sniff = 1; } return S;
}

// ---------- the things themselves ----------
// What lies about is loose: nobody has tied it up for him
const rnd = (s) => { const v = Math.sin(s * 91.7 + 47.3) * 43758.5453; return v - Math.floor(v); };
const RAW = { log: 1, sticks: 1, reeds: 1, leaves: 1, earth: 1, flowers: 1 }, NAMED = { bark: 'a piece of rough grey bark', stones: 'some stones', moss: 'a clump of moss', feathers: 'a long grey feather' };
function loose(THREE, o) {
  const g = new THREE.Group(), n = String(o.name || '').toLowerCase(), M = (c, side) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, ...(side ? { side: THREE.DoubleSide } : {}) }), add = (geo, mat, p, r = [0, 0, 0], s = [1, 1, 1]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.scale.set(...s); g.add(m); return m; };
  const rod = (len, r, c, p, ry, rz = 0, bend = 0) => { const pts = Array.from({ length: 6 }, (_, i) => { const u = i / 5 - 0.5; return new THREE.Vector3(u * len, bend * (0.25 - u * u) * 4 + Math.sin(u * 9 + len * 7) * r * 0.5, Math.sin(u * 6 + len * 5) * r * 0.7); }); return add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, r, 7), M(c), p, [0, ry, rz]); };
  if (o.kind === 'log') { add(new THREE.CylinderGeometry(0.1, 0.112, 0.6, 14), M(0x5f4a35), [0, 0.1, 0], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 14), M(0xa07c52), [s * 0.3, 0.1, 0], [0, 0, Math.PI / 2]); add(new THREE.SphereGeometry(0.06, 9, 6), M(0x5c7a3a), [0.08, 0.19, 0.02], [0, 0, 0], [1.7, 0.4, 1]); }
  else if (o.kind === 'sticks' && (/\broots?\b/.test(n) || /\b(?:stick|twig|branch)\b/.test(n))) { const c = /\broot/.test(n) ? 0x5b4030 : /grey/.test(n) ? 0x8b867c : 0x7a6248; rod(0.62, 0.026, c, [0, 0.03, 0], 0.12); rod(0.24, 0.017, c, [0.17, 0.04, 0.07], -0.6); if (/\broot/.test(n)) rod(0.2, 0.014, c, [0.2, 0.035, -0.08], 0.75); }
  else if (o.kind === 'sticks') { const red = /bramble|thorn/.test(n), cs = red ? [0x7a3f35, 0x5e6b35, 0x8a4a3c] : [0x7a6248, 0x8d7253, 0x655039]; for (let i = 0; i < 5; i++) { const y = 0.022 + 0.026 * Math.floor(i / 2), a = -0.35 + rnd(i) * 0.7; rod(0.5 + rnd(i + 3) * 0.12, red ? 0.012 : 0.018, cs[i % 3], [(rnd(i + 7) - 0.5) * 0.08, y, (i - 2) * 0.055], a, 0, red ? 0.05 : 0); if (red) for (let k = 0; k < 4; k++) add(new THREE.ConeGeometry(0.008, 0.032, 5), M(0xb98a6a), [(k - 1.5) * 0.11, y + 0.045, (i - 2) * 0.055 - (k - 1.5) * 0.11 * Math.sin(a)]); } }
  else if (o.kind === 'reeds' && /bracken|fern/.test(n)) for (let i = 0; i < 3; i++) { const f = new THREE.Group(), c = [0x8a6a34, 0x6f7a38, 0x9a7440][i]; f.add(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.6, 5).rotateZ(Math.PI / 2), M(0x6b4f2c))); for (let k = 0; k < 11; k++) for (const s of [-1, 1]) { const l = 0.15 * (1 - k / 12), m = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), M(c)); m.scale.set(0.016, 0.004, l / 2); m.position.set(-0.24 + k * 0.05, 0, s * l / 2); m.rotation.y = s * 0.35; f.add(m); } f.position.set(0, 0.015 + i * 0.02, (i - 1) * 0.06); f.rotation.y = (i - 1) * 0.4; g.add(f); }
  else if (o.kind === 'reeds') { const c = /green|ivy|vine|rush/.test(n) ? [0x7d8f45, 0x90a050] : [0xc9ae66, 0xb99a52, 0xd6c182]; for (let i = 0; i < 15; i++) rod(0.46 + rnd(i) * 0.16, 0.0065, c[i % c.length], [(rnd(i + 5) - 0.5) * 0.1, 0.01 + 0.012 * Math.floor(i / 4), (rnd(i + 9) - 0.5) * 0.2], (rnd(i + 2) - 0.5) * 0.7, 0, 0.02); }
  else if (o.kind === 'leaves') { const c = [0x9a6a35, 0x7f5528, 0xb08243, 0x8c6b3a, 0xa5793f, 0x6f4a26], geo = new THREE.SphereGeometry(0.1, 10, 5); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.045 * Math.sqrt(i); add(geo, M(c[i % 6]), [Math.cos(a) * r, 0.13 - r * 0.6 + rnd(i) * 0.02, Math.sin(a) * r], [(rnd(i + 1) - 0.5) * 0.9, a, (rnd(i + 4) - 0.5) * 0.9], [1, 0.1, 0.6]); } }
  else if (o.kind === 'flowers') { const c = /berr|hip|haw/.test(n) ? 0x9c2f2f : /acorn|nut|cone/.test(n) ? 0x8a5f33 : 0xe0c65a; for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.045, 10, 8), M(c), [Math.cos(i * 1.9) * 0.07, 0.045 + (i > 3 ? 0.06 : 0), Math.sin(i * 1.9) * 0.07], [0, 0, 0], [1, 0.9, 1]); }
  else { const c = /clay/.test(n) ? 0xa9775e : /sand/.test(n) ? 0xcdb98a : 0x59422f; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 * Math.sqrt(i); add(new THREE.DodecahedronGeometry(0.062 - i * 0.002, 0), M(c), [Math.cos(a) * r, 0.05 + (i < 3 ? 0.06 : 0), Math.sin(a) * r], [i, i * 2, 0]); } }
  for (const m of g.children) m.userData.at = m.position.clone(); g.userData.loose = true; return g;
}
export function looks(THREE, o, build, big = 1) {
  let g; const n = String(o.name || '').toLowerCase();
  if (o.kind && RAW[o.kind] && !o.model) g = loose(THREE, o);
  else { const as = o.model ? o : { ...o, name: o.kind === 'stones' ? (/flint/.test(n) ? 'a knobbly flint' : /shell/.test(n) ? 'a shell' : NAMED.stones) : o.kind === 'bark' ? (/birch|white/.test(n) ? 'a sheet of birch bark' : NAMED.bark) : NAMED[o.kind] || o.name }; delete as.kind; try { g = build(as); } catch { g = build({ name: as.name }); } }
  const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), inner = new THREE.Group(), out = new THREE.Group(), k = Math.min(1.1 * big, (/stick|spear|root/.test(n) && !/sticks/.test(n) ? 0.72 : /\bflake/.test(n) ? 0.24 : 0.54 * big) / Math.max(size.x, size.y, size.z)); g.position.sub(new THREE.Vector3(mid.x, box.min.y, mid.z)); inner.add(g); inner.scale.setScalar(k); out.add(inner); out.rotation.order = 'YXZ'; out.userData = { h: size.y * k, g }; return out;
}
// to: what he stands on, so that all of it leans with the ground as he does. bite: the place in front of his mouth
export function makeQuillProps(THREE, to, bite, build) {
  let key = '', items = [], got = []; const all = new THREE.Group(), A = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion(), E = new THREE.Euler(), E1 = new THREE.Quaternion(); all.visible = false; to.add(all);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.3, 26), new THREE.MeshStandardMaterial({ color: 0x2c1e14, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); hole.rotation.x = -Math.PI / 2; hole.position.set(0, 0.025, AT); all.add(hole);
  const heap = new THREE.Group(), clod = new THREE.DodecahedronGeometry(0.06, 0), soil = new THREE.MeshStandardMaterial({ color: 0x5d4531, roughness: 1 }); for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(clod, soil), a = i * 0.2856 + rnd(i) * 0.1, r = 0.31 + rnd(i + 2) * 0.07; m.position.set(Math.cos(a) * r, 0.02 + rnd(i + 4) * 0.02, AT + Math.sin(a) * r); m.rotation.set(i, i * 2, 0); m.scale.setScalar(0.6 + rnd(i + 6) * 0.7); heap.add(m); } all.add(heap);
  const nest = new THREE.Group(), leaf = new THREE.SphereGeometry(0.12, 9, 5), tones = [0x9a6a35, 0x7f5528, 0x8c6b3a, 0x6f4a26].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })); for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(leaf, tones[i % 4]), a = i * 2.4, y = rnd(i) * 0.4, r = 0.54 - y * 0.45; m.position.set(Math.cos(a) * r, y, 1.52 + Math.sin(a) * r); m.scale.set(1, 0.14, 0.65); m.rotation.set((rnd(i + 1) - 0.5) * 1.2, a, 0.5); nest.add(m); } all.add(nest);
  const clear = () => { for (const g of [...items, ...got]) all.remove(g); items = []; got = []; };
  const stays = (g, S, x0, y, z0, ry) => { const c = Math.cos(S.yaw), s = Math.sin(S.yaw), x = x0 - S.x, z = z0 - S.z; g.position.set(x * c - z * s, y, x * s + z * c); g.rotation.y = ry - S.yaw; };
  const put = (g, o, S, stage) => { g.visible = !!(o && o.show); if (!g.visible) return;
    if (o.in === 'mouth') { bite.getWorldPosition(A); all.worldToLocal(A); bite.getWorldQuaternion(Q); all.getWorldQuaternion(R).invert(); g.quaternion.copy(R.multiply(Q)); g.scale.setScalar(0.78); g.position.set(A.x, A.y - g.userData.h * 0.39, A.z); if (o.poke) { g.quaternion.copy(E1.setFromEuler(E.set(0.95 * o.poke, -Math.PI / 2 * o.poke, 0, 'XYZ'))); g.position.y -= 0.2 * o.poke; g.position.z += 0.14 * o.poke; } return; } // poke: one end of it in the ground before him
    g.position.set(o.x, o.y, o.z); g.rotation.set(o.rx, o.ry, o.rz); if (o.stage && stage) stays(g, S, o.x, o.y, o.z, o.ry); g.scale.set(1, o.squash, 1); // what stays where it lies while he moves
    const G = g.userData.g; if (G.userData.loose) for (const m of G.children) { const h = m.userData.at; m.position.set(h.x * (1 + 1.3 * o.spread), mix(h.y, Math.min(h.y, 0.03), o.spread), h.z * (1 + 1.3 * o.spread)); } };
  return {
    hide() { all.visible = false; }, get on() { return all.visible; }, clear() { clear(); key = ''; all.visible = false; },
    // stage: there is no island round him, so the nest he brings it to is drawn too
    update(id, sc, S, stage = false) {
      if (id !== key) { clear(); key = id; items = (sc.parts || []).map((o) => looks(THREE, o, build, sc.act === 'build' ? 1.35 : 1)); got = [].concat(sc.got || []).map((o) => looks(THREE, o, build)); for (const g of [...items, ...got]) all.add(g); }
      all.visible = true; all.updateWorldMatrix(true, false); items.forEach((g, i) => put(g, S.items[i], S, stage)); got.forEach((g, i) => put(g, S.got[i], S, stage));
      hole.visible = heap.visible = S.hole > 0.03; hole.scale.setScalar(0.35 + 0.65 * S.hole); heap.children.forEach((m, i) => { m.visible = i / 22 < S.hole; }); nest.visible = stage && !!S.nest; if (nest.visible) stays(nest, S, 0, 0, 0, 0);
    },
  };
}
