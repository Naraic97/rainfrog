// What he has on him, drawn where it is worn: a pouch at his hip on its strap, mittens on his hands, a cloak round his back. What he has with him comes from the island.
// Only drawing. The frog cannot change this file.
import { cleanSewn, buildSewn } from './sewnbit.js?v=20261221zzzzzzzzzzzzt';
const nm = (i) => String((i && i.name) || ''), bitOf = (i) => cleanSewn(i && i.model && i.model.bit), hex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const CLOAK = /\b(cloak|cape|blanket|shawl|poncho|robe|coat|jacket|wrap)$/i, MITT = /\b(mittens?|mitts?|gloves?)$/i, POUCH = /\b(pouch|satchel)$/i;
const STUFF = [[/\b(fur|furry|pelt|sheepskin|rabbit|fox)\b/i, '#8a6a4c', 'fur'], [/\b(leather|hide|skin)\b/i, '#8a5a34', ''], [/\b(moss|mossy)\b/i, '#6f8450', 'fur'], [/\b(lea(?:f|ves)|fern)\b/i, '#75853f', ''], [/\b(reeds?|straw|grass|rush(?:es)?)\b/i, '#b3a263', 'straw'], [/\bbark\b/i, '#7d5b3f', ''], [/\b(wool\w*|knitted|felt)\b/i, '#a59a8a', 'fur']], COLOURS = { red: '#a8433c', blue: '#4b6d8f', green: '#5c7c4c', yellow: '#cfa945', grey: '#8b8b86', gray: '#8b8b86', brown: '#7c5a3d', black: '#35322f', white: '#e4ded1', purple: '#6d527f', orange: '#c47a3c', pink: '#cf8f97' };
// the thing without what comes after it: "a cloak of moss with a pin" is a cloak
const head = (i) => nm(i).replace(/^.*?\b(?:pair|couple|set) of\s+/i, '').split(/\s+(?:with|of|made|from|for|and|that|in)\b/i)[0].trim();
function clothOf(i) {
  const n = nm(i), s = STUFF.find(([re]) => re.test(n)), named = Object.keys(COLOURS).find((k) => new RegExp(`\\b${k}\\b`, 'i').test(n)), part = ((i.model && i.model.parts) || []).map((p) => p && p.color).find(hex), b = bitOf(i);
  return { c: (b && b.c) || (named && COLOURS[named]) || part || (s ? s[1] : '#8c7a5e'), look: s ? s[2] : '' };
}
// which of the things in his pack he has on. Two single mittens make a pair, and one is worn on one hand
export function wornOf(pack) {
  const l = (pack || []).filter((i) => i && i.name && !(i.marks || []).includes('rotten')), isP = (i) => { const b = bitOf(i); return b ? b.as === 'pouch' : POUCH.test(head(i)); }, isM = (i) => { const b = bitOf(i); return b ? b.as === 'mitt' : MITT.test(head(i)); };
  const pouch = l.find(isP) || null, cloak = l.find((i) => i.wearing === true && CLOAK.test(head(i))) || null, hands = [];
  for (const i of l.filter(i => i.wearing === true && isM(i))) { hands.push(i); if (/s$/i.test(head(i))) hands.push(i); if (hands.length > 1) break; }
  return { pouch, cloak, hands: hands.slice(0, 2) };
}
const A = 1.08, B = 0.95, C = 1; // his body, a squashed ball round (0, 1, 0)
export function makeWorn(THREE, body, arms) {
  const back = new THREE.Group(), side = new THREE.Group(), mitts = arms.map((a) => { const g = new THREE.Group(); a.pivot.children[1].add(g); return g; }); body.add(back, side); let key = '';
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...o }), V = (p) => new THREE.Vector3(...p), add = (g, geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
  const rope = (g, pts, r, mat, closed = false) => add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V), closed), 80, r, 7, closed), mat);
  const wipe = (g) => { for (const c of [...g.children]) { g.remove(c); c.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); } };
  const on = (x, y, off = 1.03, front = true) => [x, y, (front ? 1 : -1) * C * off * Math.sqrt(Math.max(0, 1 - (x / (A * off)) ** 2 - ((y - 1) / (B * off)) ** 2))];
  function cloak(i) {
    const { c, look } = clothOf(i), col = new THREE.Color(c), U = 64, W = 26, pos = [], tint = [], idx = [], q = new THREE.Color();
    // a: round him from one front edge, behind his arms, over his back to the other. v: from the neck down to the hem, which hangs clear of him in folds
    const at = (u, v, out = 0) => {
      const s = u * 2 - 1, wide = 1.72 - 0.1 * Math.sin(v * Math.PI), a = s * wide, y = 1.74 - v * (1.5 + 0.03 * Math.sin(s * 17)), fold = 0.035 * v * Math.sin(s * 21 + 0.6 * Math.sin(v * 4)) + 0.018 * v * Math.sin(s * 43 + 2), k = Math.sqrt(Math.max(0, 1 - ((Math.max(y, 0.85) - 1) / (B * 1.07)) ** 2)), r = (k * 1.075 + 0.1 * v * v + fold + out);
      return [Math.sin(a) * A * r, y, -Math.cos(a) * C * r];
    };
    const lay = (out, dark) => { const o = pos.length / 3; for (let j = 0; j <= W; j++) for (let n = 0; n <= U; n++) { const p = at(n / U, j / W, out); pos.push(...p); const g = Math.sin(n * 12.9898 + j * 78.233) * 43758.5453, grain = (g - Math.floor(g) - 0.5) * (look === 'fur' ? 0.09 : look === 'straw' ? 0.03 : 0.025) + (look === 'straw' && n % 2 ? -0.06 : 0); q.copy(col).offsetHSL(0, 0, grain - dark); tint.push(q.r, q.g, q.b); }
      for (let j = 0; j < W; j++) for (let n = 0; n < U; n++) { const a = o + j * (U + 1) + n; idx.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1); } };
    lay(0.022, 0); lay(0, 0.1);
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3)); G.setIndex(idx); G.computeVertexNormals(); add(back, G, std(0xffffff, { vertexColors: true, side: THREE.DoubleSide }));
    const edge = std(col.clone().offsetHSL(0, 0, -0.07)), hem = [], neck = []; for (let n = 0; n <= 60; n++) { hem.push(at(n / 60, 1, 0.011)); neck.push(at(n / 60, 0, 0.011)); }
    rope(back, hem, look === 'fur' ? 0.045 : 0.022, edge); rope(back, neck, look === 'fur' ? 0.07 : 0.035, edge); for (const u of [0, 1]) rope(back, Array.from({ length: 12 }, (_, j) => at(u, j / 11, 0.011)), look === 'fur' ? 0.04 : 0.022, edge);
    const e = at(1, 0.33, 0.02), tie = std(0x6b5a3a); rope(back, [[-e[0], e[1], e[2]], on(-0.86, 1.12), on(-0.62, 0.86), on(-0.3, 0.73), on(0, 0.69), on(0.3, 0.73), on(0.62, 0.86), on(0.86, 1.12), e], 0.022, tie); // tied in front, under his chin
    const k = add(back, new THREE.SphereGeometry(0.05, 12, 8), tie); k.position.set(...on(0, 0.69, 1.05)); for (const s of [-1, 1]) rope(back, [on(0, 0.69, 1.05), on(s * 0.09, 0.6, 1.06), on(s * 0.11, 0.46, 1.05)], 0.017, tie);
  }
  function pouch(i) {
    const { c } = clothOf(i), b = bitOf(i) || cleanSewn({ k: 'sewn', as: 'pouch', c, close: 'fold', s: 7 }), g = buildSewn(THREE, { ...b, strap: 0 }); g.scale.setScalar(1.05); g.position.set(0.8, 0.12, 0.86); g.rotation.y = 0.72; side.add(g); // hangs in front of his right hip, clear of the arm
    const m = std(b.t2 || '#6b5a3a'), top = [0.79, 0.66, 0.84]; rope(side, [top, on(0.6, 0.66, 1.035), on(0.2, 0.56, 1.035), on(-0.32, 0.6, 1.035), on(-0.74, 0.86, 1.035), on(-0.95, 1.22, 1.04), on(-0.86, 1.5, 1.04, false), on(-0.4, 1.5, 1.04, false), on(0.3, 1.2, 1.04, false), on(0.85, 0.85, 1.04, false), on(1.03, 0.68, 1.04, true), top], 0.026, m, true);
  }
  function mitten(g, i, s) {
    const { c, look } = clothOf(i), b = bitOf(i), m = std(c), t = std((b && b.t) || new THREE.Color(c).offsetHSL(0, 0, look === 'fur' ? 0.12 : -0.1)), palm = add(g, new THREE.SphereGeometry(1, 24, 16), m); palm.scale.set(0.205, 0.135, 0.265); palm.position.set(0, -0.005, 0.085);
    const thumb = add(g, new THREE.SphereGeometry(1, 16, 10), m); thumb.scale.set(0.07, 0.07, 0.125); thumb.position.set(-s * 0.19, 0.02, 0.09); thumb.rotation.y = -s * 0.5;
    const cuff = add(g, new THREE.CylinderGeometry(0.15, 0.185, 0.17, 20, 1, true), std(c, { side: THREE.DoubleSide })); cuff.position.set(0, 0.11, -0.03); cuff.rotation.x = -0.2; const rim = add(g, new THREE.TorusGeometry(0.152, look === 'fur' ? 0.04 : 0.022, 8, 24), t); rim.position.set(0, 0.19, -0.046); rim.rotation.x = Math.PI / 2 - 0.2;
    if (b) for (let k = 0; k < 9; k++) { const a = -1.1 + (k / 8) * 2.2, st = add(g, new THREE.CapsuleGeometry(0.008, 0.035, 3, 6), t); st.position.set(Math.sin(a) * 0.207, 0.0, 0.085 + Math.cos(a) * 0.267); st.rotation.set(0.3, 0, 0.2); } // the stitches are on the outside
  }
  return { set(pack, wet, asleep) {
    const w = wornOf(pack), id = (i) => (i ? [i.id, i.name, i.model && i.model.bit, clothOf(i).c] : 0), k = JSON.stringify([id(w.pouch), id(w.cloak), w.hands.map(id)]);
    if (k !== key) { key = k; for (const g of [back, side, ...mitts]) wipe(g); if (w.cloak) cloak(w.cloak); if (w.pouch) pouch(w.pouch); w.hands.forEach((i, n) => mitten(mitts[1 - n], i, arms[1 - n].side)); }
    back.visible = !wet; side.visible = !wet && !asleep; for (const g of mitts) g.visible = !wet; // off for the water, and the pouch is laid by at night
  } };
}
