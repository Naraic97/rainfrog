// The cafe's roof: old wooden shingles on a gentle pitch, dark as the beams, with moss where it stays damp. In the rain it goes darker, drops hop on it and run off the
// eaves. It clears away while he is inside or the view looks through it, so that he can always be seen. The workshop's roof
// is here too, made the same way. Only drawing, no data. The frog cannot change this file.
import { CAFE, HOME, SHED } from './life.js?v=20261221zzzzzzzzzzzzt';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { lump } from './handmade.js?v=20261221zzzzzzzzzzzzt';

export const EAVE = 2.08, RIDGE = 2.82; // how high it is at the edge and in the middle
const OVER = 0.24, HALF = CAFE.hd + OVER, WIDE = 2 * CAFE.hw + 0.44, SLOPE = Math.hypot(HALF, RIDGE - EAVE), TILT = Math.atan2(RIDGE - EAVE, HALF);
export const roofAt = (z) => RIDGE - (RIDGE - EAVE) * Math.min(1, Math.abs(z) / HALF);
const homeY = heightAt(HOME.x, HOME.z) + HOME.lift;
const seed = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

// is this spot under a roof: in the cafe, the workshop or his home? No rain or snow is drawn there
export function sheltered(x, y, z) {
  if (y > 3) return false;
  const l = CAFE.local({ x, z });
  if (Math.abs(l.x) < WIDE / 2 && Math.abs(l.z) < HALF && y < roofAt(l.z)) return true;
  if (Math.hypot(x - HOME.x, z - HOME.z, (y - homeY) * (HOME.r / 2.55)) < HOME.r - 0.1) return true;
  const a = (x - SHED.x) * SHED.oz - (z - SHED.z) * SHED.ox, b = (x - SHED.x) * SHED.ox + (z - SHED.z) * SHED.oz;
  return y < 1.8 && Math.abs(a) < 1.42 && Math.abs(b) < 1.12;
}
// does the roof stand in the way: is he in there, or does the line from the eye to what it looks at go through it?
export function roofInWay(eye, to, frog) {
  const near = (p, d) => { const l = CAFE.local(p); return Math.abs(l.x) < CAFE.hw + d && Math.abs(l.z) < CAFE.hd + d; };
  if (near(frog, 0.3) || near(to, 0.3)) return true;
  for (let i = 1; i < 40; i++) { const k = i / 40, l = CAFE.local({ x: to.x + (eye.x - to.x) * k, z: to.z + (eye.z - to.z) * k }), y = to.y + (eye.y - to.y) * k; if (Math.abs(l.x) < WIDE / 2 && Math.abs(l.z) < HALF && y < roofAt(l.z) + 0.8) return true; } // and a little over it, for he is wider than a line
  return false;
}

// The workshop's roof slopes one way, from the open front down to the back wall. These are in the shed's own measures: z runs from the back to the front
const SHED_W = 3.2, BACK = -1.36, FRONT = 1.44, LEAN = 0.22, LONG = (FRONT - BACK) / Math.cos(LEAN);
export const shedRoofAt = (z) => 1.76 + (z + 1.05) * Math.tan(LEAN); // its underside: it rests on the back wall
const shedLocal = (p) => ({ x: (p.x - SHED.x) * SHED.oz - (p.z - SHED.z) * SHED.ox, z: -(p.x - SHED.x) * SHED.ox - (p.z - SHED.z) * SHED.oz }), shedY = heightAt(SHED.x, SHED.z);
// it is only in the way when it really hides what is looked at. Mizzle works in front of it, so from most sides it stays
export function shedRoofInWay(eye, to) {
  const a = shedLocal(to), b = shedLocal(eye);
  if (Math.abs(a.x) < 1.4 && Math.abs(a.z) < 1.1 && to.y - shedY < 2.3) return true; // looking in at the shelves
  for (let i = 1; i < 60; i++) { const k = i / 60, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k, y = to.y + (eye.y - to.y) * k - shedY, h = shedRoofAt(z); if (Math.abs(x) < SHED_W / 2 + 0.3 && z > BACK - 0.2 && z < FRONT + 0.1 && y > h - 0.5 && y < h + 0.6) return true; }
  return false;
}

let roof = null, shed = null;
export function makeShedRoof(THREE, hut, wood, dark) {
  const bar = (to, mat, w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.x = rx; to.add(m); return m; };
  const mid = (FRONT + BACK) / 2;
  // what always stands: the beam on the front posts, the rafters, and boards that close the side walls up to the slope
  bar(hut, dark, 2.94, 0.09, 0.1, 0, shedRoofAt(1.05) - 0.07, 1.05); for (const x of [-1.35, 1.35]) bar(hut, dark, 0.12, shedRoofAt(1.05) - 1.88, 0.12, x, (shedRoofAt(1.05) + 1.86) / 2, 1.05); // slim, so that the top shelf can be seen under it
  for (const x of [-1.35, -0.45, 0.45, 1.35]) bar(hut, dark, 0.07, 0.07, LONG - 0.12, x, shedRoofAt(mid) - 0.03, mid, -LEAN);
  for (const x of [-1.35, 1.35]) for (let i = 0; i < 9; i++) { const z = -1.1 + ((i + 0.5) * 2.09) / 9, h = shedRoofAt(z) - 1.75; if (h > 0.02) bar(hut, wood, 0.08, h, 2.09 / 9 - 0.012, x, 1.75 + h / 2, z); }

  // what clears away: boards underneath, shingles over them, moss low down at the back
  const top = new THREE.Group(); top.position.set(0, shedRoofAt(FRONT), FRONT); top.rotation.x = -LEAN; hut.add(top); // in here z is 0 at the high front edge and goes down to -LONG
  const mats = [], fades = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true, ...o }); mats.push(m); return m; };
  const old = fades({ color: 0xffffff }), moss = fades({ color: 0xffffff, roughness: 1 }), under = fades({ color: 0x6b4c39 }), trim = fades({ color: 0x5b432e });
  bar(top, under, SHED_W - 0.06, 0.03, LONG - 0.04, 0, 0.02, -LONG / 2);
  const PATCHES = [[-1.1, 2.3, 0.5], [0.3, 2.55, 0.42], [1.25, 1.9, 0.45], [-0.5, 1.2, 0.26], [-1.4, 0.7, 0.24]], damp = (x, d) => Math.max(0, ...PATCHES.map(([px, pd, r]) => 1 - Math.hypot(x - px, d - pd) / (r * 1.5)));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), base = new THREE.Color(0x6a5140), grey = new THREE.Color(0x978775), green = new THREE.Color(0x5d6b38);
  const ROWS = 8, COLS = 12, step = LONG / ROWS, w = SHED_W / COLS, list = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS + (r % 2); c++) { // every other row starts with a half one, so the joints never line up
    const a = Math.max(-SHED_W / 2, -SHED_W / 2 + (c - (r % 2) / 2) * w), b = Math.min(SHED_W / 2, -SHED_W / 2 + (c + 1 - (r % 2) / 2) * w); list.push({ r, x: (a + b) / 2, wide: (b - a) * 0.95 });
  }
  const shingles = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), old, list.length);
  list.forEach(({ r, x, wide }, n) => {
    const long = step * 1.4, d = Math.min(LONG - long / 2 + 0.05, (r + 0.68) * step) + (seed(n, 2) - 0.5) * 0.05;
    P.set(x, 0.075, -d); E.set(0.09 + (seed(n, 3) - 0.5) * 0.03, (seed(n, 4) - 0.5) * 0.05, 0); shingles.setMatrixAt(n, M.compose(P, Q.setFromEuler(E), S.set(wide, 0.035, long)));
    shingles.setColorAt(n, C.copy(base).lerp(grey, 0.1 + 0.6 * seed(n, 5) * seed(n, 6)).multiplyScalar(0.85 + 0.35 * seed(n, 7)).lerp(green, 0.5 * Math.min(1, damp(x, d) * 1.6)));
  });
  top.add(shingles);
  const tufts = []; PATCHES.forEach(([px, pd, r], k) => { for (let i = 0; i < 44 * r; i++) { const a = seed(i, k + 11) * 6.283, q = r * Math.sqrt(seed(i, k + 31)), x = px + Math.cos(a) * q, d = pd + Math.sin(a) * q; if (Math.abs(x) < SHED_W / 2 - 0.08 && d < LONG - 0.08) tufts.push([x, d, (0.07 + 0.08 * seed(i, k + 51)) * (1.25 - (q / r) * 0.6), i + k * 40]); } });
  const cushions = new THREE.InstancedMesh(lump(THREE, 1, 0.42, 1, { amp: 0.12, s: 3, w: 10, h: 7, freq: 2 }), moss, tufts.length);
  tufts.forEach(([x, d, r, n], i) => { P.set(x, 0.1, -d); E.set(0, seed(n, 8) * 6, 0); cushions.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S.set(r, r * 0.8, r * 0.85))); cushions.setColorAt(i, C.set([0x5f7a34, 0x6f8a3c, 0x4f6a34, 0x7c9145][n % 4])); });
  top.add(cushions);
  bar(top, trim, SHED_W + 0.06, 0.15, 0.05, 0, 0.045, 0.01); for (const x of [-1, 1]) bar(top, trim, 0.05, 0.13, LONG, (x * SHED_W) / 2, 0.04, -LONG / 2); // a board along the front edge and down each side
  shed = { top, mats, bare: mats.map((m) => m.color.clone()), wet: 0, k: null };
  return shed;
}
export function makeCafeRoof(THREE, group, dark) {
  const wood = new THREE.MeshStandardMaterial({ color: dark, roughness: 0.9 });
  const bar = (to, mat, w, h, d, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.x = rx; to.add(m); return m; };
  // what always stands: a few thin rafters and the ridge pole. Few, so they do not hide him from above
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) bar(group, wood, 0.07, 0.07, SLOPE - 0.04, -CAFE.hw + 0.1 + (i * (2 * CAFE.hw - 0.2)) / 3, (RIDGE + EAVE) / 2 - 0.09, (s * HALF) / 2, s * TILT);
  bar(group, wood, WIDE - 0.1, 0.09, 0.09, 0, RIDGE - 0.1, 0);

  // what clears away: the shingles, the moss, the boards along the ridge and at the two ends
  const top = new THREE.Group(); group.add(top);
  const mats = [], fades = (o) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.95, transparent: true, ...o }); mats.push(m); return m; };
  const old = fades({ color: 0xffffff }), moss = fades({ color: 0xffffff, roughness: 1 }), trim = fades({ color: dark }), ends = fades({ color: 0x6b4c39, side: THREE.DoubleSide });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
  // a spot on a slope: d is how far down from the ridge, up is how far off the surface
  const on = (s, x, d, up) => P.set(x, RIDGE - d * Math.sin(TILT) + up * Math.cos(TILT), s * (d * Math.cos(TILT) + up * Math.sin(TILT)));
  // damp corners, where the moss is: more of it at the back, which faces away from the middle of the island, and low down
  const PATCHES = [[-1, -2.3, 1.9, 0.62], [-1, -0.6, 2.2, 0.5], [-1, 1.2, 1.2, 0.55], [-1, 2.5, 2.1, 0.5], [-1, -1.5, 0.6, 0.34], [1, -2.6, 2.0, 0.5], [1, 2.3, 1.5, 0.52], [1, 0.7, 0.5, 0.34], [1, -1.0, 1.2, 0.26]];
  const damp = (s, x, d) => Math.max(0, ...PATCHES.map(([a, px, pd, r]) => (a === s ? 1 - Math.hypot(x - px, d - pd) / (r * 1.5) : 0)));
  const ROWS = 9, COLS = 23, step = SLOPE / ROWS, w = WIDE / COLS, list = [];
  for (const s of [-1, 1]) for (let r = 0; r < ROWS; r++) for (let c = 0; c <= COLS; c++) {
    const n = list.length, off = r % 2 ? 0 : 0.5; let x = -WIDE / 2 + (c + off) * w, wide = w * (0.9 + 0.08 * seed(n, 1)); if (x > WIDE / 2 - w * 0.2) continue; x = Math.max(x, -WIDE / 2 + w * 0.4); list.push({ s, r, x, wide, n });
  }
  const shingles = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), old, list.length);
  list.forEach(({ s, r, x, wide, n }, i) => {
    const long = step * 1.45, d = (r + 0.62) * step + (seed(n, 2) - 0.5) * 0.045; // each row lies over the top of the one below it, and none of them quite straight
    on(s, x, d, 0.035); E.set(s * (TILT - 0.07 + (seed(n, 3) - 0.5) * 0.04), (seed(n, 4) - 0.5) * 0.05, 0); shingles.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S.set(wide, 0.035, long)));
    C.set(dark).lerp(new THREE.Color(0x8d7d6e), 0.12 + 0.5 * seed(n, 5) * seed(n, 6)).multiplyScalar(0.92 + 0.35 * seed(n, 7)).lerp(new THREE.Color(0x5d6b38), 0.55 * Math.min(1, damp(s, x, d) * 1.6)); shingles.setColorAt(i, C);
  });
  top.add(shingles);
  const tufts = []; PATCHES.forEach(([s, px, pd, r], k) => { for (let i = 0; i < 26 * r * 2; i++) { const a = seed(i, k + 11) * 6.283, q = r * Math.sqrt(seed(i, k + 31)), x = px + Math.cos(a) * q * 1.25, d = pd + Math.sin(a) * q; if (Math.abs(x) < WIDE / 2 - 0.08 && d > 0.1 && d < SLOPE - 0.05) tufts.push([s, x, d, (0.09 + 0.1 * seed(i, k + 51)) * (1.25 - q / r * 0.6), i + k * 40]); } });
  const cushions = new THREE.InstancedMesh(lump(THREE, 1, 0.42, 1, { amp: 0.12, s: 3, w: 10, h: 7, freq: 2 }), moss, tufts.length);
  tufts.forEach(([s, x, d, r, n], i) => { on(s, x, d, 0.06); E.set(s * TILT, seed(n, 8) * 6, 0, 'XYZ'); cushions.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S.set(r, r * 0.8, r * 0.85))); cushions.setColorAt(i, C.set([0x5f7a34, 0x6f8a3c, 0x4f6a34, 0x7c9145][n % 4])); });
  top.add(cushions);
  for (const s of [-1, 1]) { bar(top, trim, WIDE + 0.04, 0.035, 0.2, 0, RIDGE + 0.05, s * 0.08, s * (TILT + 0.05)); for (const x of [-1, 1]) bar(top, trim, 0.05, 0.13, SLOPE + 0.05, (x * WIDE) / 2, (RIDGE + EAVE) / 2, (s * HALF) / 2, s * TILT); }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = -CAFE.hd + ((i + 0.5) * 2 * CAFE.hd) / 9, h = roofAt(z) - 0.06 - (EAVE - 0.1); if (h > 0.03) bar(top, ends, 0.04, h, (2 * CAFE.hd) / 9 - 0.015, s * CAFE.hw, EAVE - 0.1 + h / 2, z); } // boards up to the ridge at each end

  // drops: some hop where they land on the wood, the rest run off and fall from the eaves
  const line = (n, opacity) => { const g = new THREE.BufferGeometry(), at = new Float32Array(n * 6); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xdcebf2, transparent: true, opacity, depthWrite: false })); m.frustumCulled = false; m.visible = false; group.add(m); return { m, at, n }; };
  roof = { top, mats, bare: mats.map((m) => m.color.clone()), drips: line(46, 0.8), hops: line(60, 0.7), wet: 0, k: null };
  return roof;
}

// one roof: darker when wet, and clearing away or coming back softly
function look(R, dt, wet, inWay) {
  R.wet += (wet - R.wet) * (1 - Math.exp(-dt * (wet > R.wet ? 0.8 : 0.06))); if (R.wet < 0.02 && !wet) R.wet = 0;
  const want = inWay ? 0 : 1; if (R.k === null) R.k = want; R.k += (want - R.k) * (1 - Math.exp(-dt * 4)); if (Math.abs(want - R.k) < 0.01) R.k = want;
  R.top.visible = R.k > 0; R.mats.forEach((m, i) => { m.opacity = R.k; m.color.copy(R.bare[i]).multiplyScalar(1 - 0.28 * R.wet); m.roughness = 0.95 - 0.35 * R.wet; });
}
export const roofShut = () => !!roof && roof.k > 0.5; // it hides what is under it from above
// t, dt: the clock. rain: how hard, 0 to about 1.4. The eaves go on dripping for a while after it stops
export function updateCafeRoof(t, dt, rain, eye, to, frog) {
  const wet = Math.min(1, rain); if (shed) look(shed, dt, wet, shedRoofInWay(eye, to));
  const R = roof; if (!R) return; look(R, dt, wet, roofInWay(eye, to, frog));
  const { drips, hops } = R; drips.m.visible = R.wet > 0; hops.m.visible = wet > 0 && R.k > 0.5;
  if (drips.m.visible) { for (let i = 0; i < drips.n; i++) {
    const c = t * (0.7 + 0.5 * seed(i, 1)) + seed(i, 2) * 5, n = Math.floor(c), k = (c - n) * 1.4, y = EAVE - 0.03 - 4.4 * k * k, show = y > 0.05 && seed(i, n % 50) < R.wet, j = i * 6;
    drips.at[j] = drips.at[j + 3] = (seed(i, 3) - 0.5) * WIDE; drips.at[j + 2] = drips.at[j + 5] = (i % 2 ? 1 : -1) * (HALF + 0.03); drips.at[j + 1] = show ? y : -9; drips.at[j + 4] = show ? y + 0.04 + 0.14 * k : -9;
  } drips.m.geometry.attributes.position.needsUpdate = true; }
  if (hops.m.visible) { for (let i = 0; i < hops.n; i++) {
    const c = t * (2.2 + seed(i, 1)) + seed(i, 2) * 5, n = Math.floor(c) % 997, k = c - Math.floor(c), z = (seed(i, n + 3) - 0.5) * 2 * HALF * 0.96, a = seed(n, i) * 6.283, d = 0.07 * k, y = seed(i + 9, n) < wet ? roofAt(z) + 0.06 + 0.42 * k * (1 - k) : -9, j = i * 6, x = (seed(n, i + 5) - 0.5) * WIDE * 0.97;
    hops.at[j] = x + Math.cos(a) * d; hops.at[j + 1] = y; hops.at[j + 2] = z + Math.sin(a) * d; hops.at[j + 3] = x + Math.cos(a) * (d + 0.02); hops.at[j + 4] = y + 0.035; hops.at[j + 5] = z + Math.sin(a) * (d + 0.02);
  } hops.m.geometry.attributes.position.needsUpdate = true; }
}
