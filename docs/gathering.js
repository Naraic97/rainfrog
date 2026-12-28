// How he picks and gathers: which hand goes where, when it has hold of something, where he puts it, and what is seen of it. Up at a bush he eats as he picks.
// Gathering for his pack he stoops, takes hold, pulls it loose and lays it in the crook of his other arm. On a high place he shades his eyes. Only drawing. The frog cannot change this file.
const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); }, mix = (a, b, u) => a + (b - a) * u, go = (A, B, u) => A.map((v, i) => mix(v, B[i], u)), hump = (u) => Math.sin(Math.PI * Math.max(0, Math.min(1, u)));
const dice = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
// what sort of thing it is, by its name
export function sortOf(name) {
  const n = String(name || '');
  return /\b(reeds?|rush(?:es)?|grass\w*|stalks?|stems?|nettles?|straw|vines?|withies|canes?|toothed|cattails?|bulrush\w*)\b/i.test(n) ? 'stems' : /\b(sticks?|twigs?|branch(?:es)?|wood|driftwood|roots?|bark|poles?)\b/i.test(n) ? 'sticks' : /\b(lea(?:f|ves)|moss|flowers?|petals?|ferns?|feathers?|fur|fluff|down)\b/i.test(n) ? 'soft' : /\b(berr(?:y|ies)|hips?|haws?|fruit)\b/i.test(n) ? 'berries' : 'lumps';
}
export function kindOf(p) { return p.use === 'pick' ? (p.place === 'heath' ? 'low' : 'bush') : p.use === 'gather' ? 'gather' : p.use === 'lookout' ? 'lookout' : null; }
export const REST = [[-0.62, 0.42, 1.12], [0.62, 0.42, 1.12]];
// everything follows from the time t, in seconds, so nothing jumps. hands: left and right, in his own measure; held: the piece between his fingers; lap: how the arm with the bundle lies
export function picking(kind, t, sort = 'lumps') {
  if (kind === 'lookout') { const c = (t % 11) / 11, up = smooth(c / 0.08) * (1 - smooth((c - 0.62) / 0.08)); return { k: up, hands: [null, go([0.95, 0.75, 0.75], [0.66, 1.74, 0.98], up)], bend: -0.05 * up, sway: 0, mouth: 0, look: null, held: null }; }
  if (kind === 'gather') {
    const T = sort === 'stems' ? 4 : 3.4, n = Math.floor(t / T), u = t / T - n, x = 0.12 + dice(n) * 0.5, tall = sort === 'stems', grip = [x, tall ? 0.5 : 0.1, 1.5 + dice(n + 9) * 0.16], lap = [-0.42, 0.5, 1.2], lay = [-0.12, 0.62, 1.34], rest = [0.5, 0.5, 1.2];
    const down = smooth(u / 0.24), tug = u > 0.28 && u < 0.52 ? Math.sin(((u - 0.28) / 0.24) * Math.PI * (tall ? 4 : 2)) : 0, up = smooth((u - 0.52) / 0.22), back = smooth((u - 0.82) / 0.16), low = down * (1 - up);
    let R = go(rest, grip, down); R = go(R, lay, up); R[1] += 0.16 * hump((u - 0.52) / 0.22) + (tall ? 0.05 : 0.025) * Math.abs(tug); R[2] -= (tall ? 0.09 : 0.03) * Math.abs(tug); R = go(R, rest, back);
    return { k: 1, hands: [[lap[0], lap[1] - 0.12 * low, lap[2]], R], bend: 0.07 + 0.25 * low - (tall ? 0.05 * Math.abs(tug) : 0), sway: -0.05 * low, mouth: 0, look: { x: mix(-0.06, 0.16, low), y: mix(-0.32, -0.5, low) }, held: u > 0.34 && u < 0.84 ? { at: R, grown: tall ? 0 : smooth((u - 0.34) / 0.06) || 0.01, up: tall } : null, bundle: [lap[0] + 0.1, lap[1] - 0.12 * low + 0.08, lap[2] + 0.12] };
  }
  // one hand holds the twig aside while the other picks; then they change over
  const T = 4.2, n = Math.floor(t / T), u = t / T - n, s = n % 2 ? -1 : 1, low = kind === 'low', far = low ? [0.3 + dice(n) * 0.2, 0.2, 1.5] : [0.24 + dice(n) * 0.34, 0.74 + dice(n + 5) * 0.42, 1.5], lips = [0.1, 0.84, 1.16], rest = [0.62, low ? 0.4 : 0.6, 1.16];
  const out = smooth(u / 0.24), pull = u > 0.28 && u < 0.44 ? hump((u - 0.28) / 0.16) : 0, home = smooth((u - 0.44) / 0.2), off = smooth((u - 0.7) / 0.2), chew = u > 0.68 ? 0.5 + 0.5 * Math.sin((u - 0.68) * T * 11) : 0;
  let P = go(rest, far, out); P[2] -= 0.12 * pull; P[1] -= 0.05 * pull; P = go(P, lips, home); P = go(P, rest, off);
  const hold = low ? [0.55, 0.3 - 0.06 * out, 1.3] : [0.6, 0.82 - 0.05 * pull, 1.36], O = go(rest, hold, smooth(u / 0.16) * (1 - smooth((u - 0.5) / 0.2))), stoop = low ? 0.26 * out * (1 - home) : 0.06 * out * (1 - home), put = (h, side) => [h[0] * side, h[1], h[2]];
  const A = put(P, s), D = put(O, -s); return { k: 1, hands: s > 0 ? [D, A] : [A, D], bend: 0.03 + stoop, sway: -s * 0.05 * out * (1 - home), mouth: u > 0.56 && u < 0.7 ? 0.6 * hump((u - 0.56) / 0.14) : u >= 0.7 && u < 0.95 ? 0.14 * chew : 0, look: { x: s * 0.22 * out * (1 - home), y: low ? -0.45 : -0.16 }, held: u > 0.36 && u < 0.655 ? { at: A, grown: 1, berry: true } : null };
}
const TINT = { stems: ['#8c9a52', '#a39a5c', '#7a8a48'], sticks: ['#7a5a3c', '#8c6a48', '#6a4c34'], soft: ['#8a8a48', '#a5793f', '#7f8f4e'], berries: ['#a93a48', '#5a3a8a', '#a93a48'], lumps: ['#8f8d86', '#a29b8c', '#7b7a76'] };
const ownTint = (name) => (/\bclay|mud|earth\b/i.test(name) ? ['#9a6a4a', '#8a5c40', '#a67654'] : /\bflints?\b/i.test(name) ? ['#4a4a4c', '#d8d3c6', '#3c3c40'] : /\bmoss\b/i.test(name) ? ['#6f8450', '#7f9258', '#5f7446'] : /\bdead leaves|dry leaves\b/i.test(name) ? ['#a5793f', '#8a5f35', '#b58a4a'] : /\bfeathers?|fluff|down\b/i.test(name) ? ['#a8a49c', '#d8d3c8', '#8a8680'] : /\bcharcoal\b/i.test(name) ? ['#2a2826', '#363330', '#1f1d1c'] : null);
export function makeGathering(THREE, scene) {
  const root = new THREE.Group(), held = new THREE.Group(), lap = new THREE.Group(); root.add(held, lap); root.visible = false; scene.add(root); let key = '';
  const piece = (sort, n, name) => {
    const col = (ownTint(name) || TINT[sort])[n % 3], m = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9, side: THREE.DoubleSide }); let geo;
    if (sort === 'stems') geo = new THREE.CylinderGeometry(0.014, 0.022, 1.05, 6); else if (sort === 'sticks') geo = new THREE.CylinderGeometry(0.028, 0.04, 0.72, 7); else if (sort === 'berries') geo = new THREE.SphereGeometry(0.055, 12, 8); else if (sort === 'soft') { geo = new THREE.SphereGeometry(0.11, 10, 6); geo.scale(1.2, 0.3, 0.8); } else { geo = new THREE.IcosahedronGeometry(0.11, 1); geo.scale(1.15, 0.8, 0.95); }
    const o = new THREE.Mesh(geo, m); o.castShadow = true; return o;
  };
  const wipe = (g) => { for (const c of [...g.children]) { g.remove(c); c.geometry.dispose(); c.material.dispose(); } };
  return { // what his hands do now, or nothing when he is not picking
    update(t, p, at, size) {
      const kind = p ? kindOf(p) : null; if (!kind) { root.visible = false; return null; }
      const name = String(p.gather || ''), sort = kind === 'gather' ? sortOf(name) : 'berries', P = picking(kind, t, sort), k = `${kind}|${name}`, long = sort === 'stems' || sort === 'sticks';
      if (k !== key) { key = k; wipe(held); wipe(lap); held.add(piece(sort, 0, name)); if (kind === 'gather') for (let i = 0; i < 6; i++) { const o = piece(sort, i, name), a = i * 2.4; if (long) { o.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.045 + 0.03, 0); o.rotation.set(0.12 * Math.sin(a), 0.14 * Math.cos(a * 1.7), Math.PI / 2 - 0.45); } else { o.position.set(Math.cos(a) * 0.1, 0.02 + (i > 2 ? 0.1 : 0), Math.sin(a) * 0.08); o.rotation.set(a, a * 2, 0); } lap.add(o); } }
      root.visible = kind !== 'lookout'; root.position.set(at.x, at.y, at.z); root.rotation.y = at.yaw; root.scale.setScalar(size);
      held.visible = !!P.held; if (P.held) { const h = P.held; held.position.set(h.at[0], h.at[1] - (h.berry ? -0.02 : 0.02), h.at[2] + (h.berry ? 0.17 : 0.14)); held.scale.setScalar(h.up ? 1 : h.grown); const lean = h.up ? smooth((h.at[1] - 0.5) / 0.15) : 0; held.rotation.set(0, 0, h.up ? lean * 1.1 : sort === 'sticks' ? 1.3 : 0); }
      const have = kind === 'gather' ? Math.min(6, Math.floor((p.u || 0) * 7)) : 0; lap.children.forEach((o, i) => { o.visible = i < have; }); if (P.bundle) lap.position.set(...P.bundle);
      return { play: { k: P.k, hands: P.hands, bend: P.bend, nod: 0, sway: P.sway, puff: 0, foot: 0, mouth: P.mouth }, gaze: P.look, feel: kind === 'gather' ? 'busy' : null };
    },
  };
}
// a bush that stands between him and whoever looks on is seen through while he is at it
export function between(cam, who, bush, r) { const dx = who.x - cam.x, dy = who.y - cam.y, dz = who.z - cam.z, L = dx * dx + dy * dy + dz * dz || 1, u = Math.max(0, Math.min(1, ((bush.x - cam.x) * dx + (bush.y - cam.y) * dy + (bush.z - cam.z) * dz) / L)); return u < 0.985 && Math.hypot(cam.x + dx * u - bush.x, cam.y + dy * u - bush.y, cam.z + dz * u - bush.z) < r; }
