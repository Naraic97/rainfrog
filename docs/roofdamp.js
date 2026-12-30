// The roof of his home when the wet has got into it: a dark patch over where he sleeps, drops coming off it, the earth hanging lower, and whatever he has put on or under it.
// How wet it is and what is there come from the island (worker/src/roof.js). This only draws it.
export function makeRoofDamp(THREE, { out, dome, R, H, lump }) {
  const BACK = Math.PI, TH = 0.95, A = 0.62, T = 0.36; // the patch: round the back wall, how high, how far to each side and up and down
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const std = (color, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: 1, ...x });
  // a point on the inside (or outside) of the dome
  const at = (a, th, r, h, k = 1) => new THREE.Vector3(Math.sin(a) * Math.pow(Math.cos(th), 0.8) * r * k, Math.sin(th) * h * k, Math.cos(a) * Math.pow(Math.cos(th), 0.8) * r * k);
  const edge = (w) => 1 + 0.22 * Math.sin(w * 3 + 1) + 0.13 * Math.sin(w * 7 + 2);
  function blob(size, sag, r, h, k, mat) {
    const NR = 8, NW = 36, pos = [], idx = [];
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NW; j++) {
      const u = i / NR, w = (j / NW) * Math.PI * 2, e = u * size * edge(w), a = BACK + Math.cos(w) * A * e, th = TH + Math.sin(w) * T * e, belly = sag * Math.max(0, 1 - u * u) * (1 + 0.12 * Math.sin(w * 5) * u);
      const p = at(a, th, r, h, k * (k < 1 ? 1 : lump(a, th / (Math.PI / 2)))), m = 1 - belly * 0.14; pos.push(p.x * m, p.y - belly * 0.3, p.z * m);
    }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NW; j++) { const p = i * (NW + 1) + j, q = p + NW + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return new THREE.Mesh(geo, mat);
  }
  const inside = new THREE.Group(), outside = new THREE.Group(); dome.add(inside); out.add(outside);
  const r = R - 0.2, h = H - 0.2, drops = [], dropGeo = new THREE.SphereGeometry(0.035, 8, 6), dropMat = std(0xbfe0ee, { roughness: 0.15, emissive: 0x2a4652 });
  let pool = null, was = '';
  // somewhere on the back of the mound, for what he lays there
  const onTop = (n, make) => { for (let i = 0; i < n; i++) { const a = BACK + (rnd() - 0.5) * 1.3, th = 0.55 + rnd() * 0.65, p = at(a, th, R, H, 1.045 * lump(a, th / (Math.PI / 2))), m = make(i); m.position.copy(p); m.lookAt(p.x * 2, p.y * 2, p.z * 2); outside.add(m); } };
  function set(v) {
    const sig = v ? [v.stage, v.clay > 0.05, v.mud > 0.05, v.reeds > 0.05, v.bark > 0.05, v.leaves > 0.05, v.prop].join() : ''; if (sig === was) return; was = sig;
    for (const g of [inside, outside]) for (const c of [...g.children]) { g.remove(c); c.traverse((o) => { if (o.geometry && o.geometry !== dropGeo) o.geometry.dispose(); }); }
    drops.length = 0; pool = null; seed = 7; if (!v) return;
    const s = v.stage || 0, sag = s >= 3 ? (v.prop ? 0.55 : 1) : 0;
    if (s) { // like the rest of the inside it is only there from the inside. Looked in on from above, with the roof off, it hung over him as a black slab
      inside.add(blob([0, 0.75, 0.9, 1][s], sag, r, h, 0.992, std(0x3b2a1d, { transparent: true, opacity: s > 1 ? 0.95 : 0.8, side: THREE.BackSide, depthWrite: false })));
      inside.add(blob([0, 0.4, 0.55, 0.62][s], sag * 1.04, r, h, 0.985, std(0x24170e, { transparent: true, opacity: 0.7, side: THREE.BackSide, depthWrite: false })));
    }
    if (s >= 2) {
      for (let i = 0; i < (s === 3 ? 5 : 3); i++) { const a = BACK + (rnd() - 0.5) * 0.7, th = TH + (rnd() - 0.3) * 0.3, p = at(a, th, r, h, 0.97), m = new THREE.Mesh(dropGeo, dropMat); m.scale.y = 1.8; inside.add(m); drops.push({ m, x: p.x * (1 - sag * 0.1), z: p.z * (1 - sag * 0.1), top: p.y - sag * 0.3 - 0.05, t: rnd() * 3, every: 2.2 + rnd() * 2 }); }
      pool = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), std(0x2c2118, { roughness: 0.25, transparent: true, opacity: 0.8 })); pool.rotation.x = -Math.PI / 2; pool.scale.y = 0.6; pool.position.set(0, 0.075, -1.35); inside.add(pool);
    }
    if (s >= 3) for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.03 + rnd() * 0.05, 0), std(0x4a3423, { flatShading: true })); m.position.set((rnd() - 0.5) * 1.1, 0.09, -1.05 - rnd() * 0.6); inside.add(m); }
    if (v.prop) { const top = at(BACK, TH, r, h).multiplyScalar(0.86), m = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, top.y, 7), std(0x7a5a3a)); m.position.set(0.12, top.y / 2, top.z); inside.add(m); }
    if (v.clay > 0.05) outside.add(blob(0.5 + 0.7 * Math.min(1, v.clay), 0, R, H, 1.028, std(0x9a938a, { side: THREE.DoubleSide })));
    if (v.mud > 0.05) outside.add(blob(0.5 + 0.7 * Math.min(1, v.mud), 0, R, H, 1.036, std(0x6a4f37, { side: THREE.DoubleSide })));
    if (v.leaves > 0.05) onTop(Math.round(30 + 90 * v.leaves), () => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.11, 6), std(rnd() > 0.5 ? 0xa88a45 : 0x8a6a32, { side: THREE.DoubleSide })); m.scale.y = 0.55; return m; });
    if (v.reeds > 0.05) onTop(Math.round(20 + 60 * v.reeds), () => { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.62, 5), std(k ? 0xc9a85a : 0xb8964a)); s2.position.set((k - 1) * 0.045, 0, 0.01 * k); s2.rotation.z = (rnd() - 0.5) * 0.25; g.add(s2); } return g; });
    if (v.bark > 0.05) onTop(Math.round(3 + 10 * v.bark), () => new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.5, 0.05), std(0x5a4331, { flatShading: true })));
  }
  // the drops: each waits, then falls
  function update(dt) {
    for (const d of drops) { d.t = (d.t + dt) % d.every; const f = d.t - (d.every - 0.6), y = f < 0 ? d.top : d.top - 0.5 * 11 * f * f; d.m.position.set(d.x, Math.max(0.09, y), d.z); d.m.visible = f < 0 ? d.t > d.every * 0.4 : y > 0.09; }
  }
  return { set, update };
}
