// Quill's home, drawn from what he has really brought to it: a nest of leaves, and round it whatever he chose, where he chose to put it.
const SIDE = { front: 0, right: Math.PI / 2, back: Math.PI, left: -Math.PI / 2 };
export function makeDen(THREE, scene, heightAt) {
  const den = new THREE.Group(); scene.add(den); let key = '';
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, ...extra });
  const leaf = (() => { const g = new THREE.BufferGeometry(), y = 0.125, w = 0.058; g.setAttribute('position', new THREE.Float32BufferAttribute([0, -y, 0, w, -0.03, 0.022, 0, 0, 0, -w, -0.03, 0.022, w * 0.8, 0.045, 0.02, -w * 0.8, 0.045, 0.02, 0, y, 0.012], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 5, 3, 4, 6, 2, 6, 5, 2]); g.computeVertexNormals(); return g; })();
  const white = std(0xffffff), thin = std(0xffffff, { side: THREE.DoubleSide }), under = std(0x6f4a2e), floorMat = std(0x8a5a34);
  const G = { stick: new THREE.CylinderGeometry(0.6, 1, 1, 5), stone: new THREE.IcosahedronGeometry(1, 0), blob: new THREE.IcosahedronGeometry(1, 1), box: new THREE.BoxGeometry(1, 1, 1), log: new THREE.CylinderGeometry(1, 1.08, 1, 10), slab: new THREE.CylinderGeometry(1, 1, 1, 7, 1, true, -0.8, 1.6), blade: new THREE.ConeGeometry(1, 1, 3), leaf };
  const PAL = { sticks: [0x6b4e36, 0x7d5d41, 0x574030, 0x8a6b4c], bark: [0x6a5140, 0x7e6450, 0xa89a86, 0x5a4335], stones: [0x8b8b86, 0xa09d94, 0x74767a, 0xb0a890], moss: [0x5f8a3c, 0x73a046, 0x4d7434, 0x86ad55], reeds: [0xb39d5b, 0x9aa355, 0xc7b06c, 0x84924a], feathers: [0xe9e4d8, 0xbfb6a6, 0x7d93b3, 0x8c7a66], flowers: [0xe8c23c, 0xc9443c, 0xe9e2ef, 0x9a7bc4], earth: [0x6b4a33, 0x7a563c, 0x5c3f2c], log: [0x6a4d38, 0x7b5c44], leaves: [0xb97a43, 0xa8683a, 0xc8954e, 0x8f5c36, 0xb5894a, 0xa3552f] };
  const o = new THREE.Object3D(), c = new THREE.Color(), v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // how much higher or lower the ground is there than under the middle of the nest, so that nothing he has built stands on air. On a bank the nest is dug in a little
  let on0 = { x: 0, z: 0, y: 0, c: 1, s: 0 }; const ground = (x, z) => Math.max(-0.9, Math.min(0.22, heightAt(on0.x + x * on0.c + z * on0.s, on0.z - x * on0.s + z * on0.c) - on0.y));
  const drape = (geo) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + ground(p.getX(i), -p.getY(i))); p.needsUpdate = true; geo.computeVertexNormals(); return geo; }; // for what is made lying in x and y, and then tipped flat
  // many of one thing in a single batch
  const batch = (geo, mat, pal, r) => { const L = []; return { put(p, q, s, set = false) { o.position.copy(p); if (!set) o.position.y += ground(p.x, p.z); o.quaternion.copy(q); o.scale.copy(s); o.updateMatrix(); L.push([o.matrix.clone(), pal[Math.floor(r() * pal.length)], 0.88 + r() * 0.24]); }, end(shadow) { if (!L.length) return; const m = new THREE.InstancedMesh(geo, mat, L.length); m.frustumCulled = false; m.castShadow = !!shadow; L.forEach(([mm, col, k], i) => { m.setMatrixAt(i, mm); m.setColorAt(i, c.set(col).multiplyScalar(k)); }); den.add(m); } }; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), aim = (d) => new THREE.Quaternion().setFromUnitVectors(Y, v.copy(d).normalize()), turn = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
  // a stick from one point to another
  const span = (b, p0, q0, w, w2 = w) => { const [p, q] = [p0, q0].map((e) => V(e.x, e.y + ground(e.x, e.z), e.z)), d = q.clone().sub(p); b.put(p.clone().add(q).multiplyScalar(0.5), aim(d), V(w, d.length(), w2), true); };

  // wear: how far it has fallen in since he left it, 0 to nearly 1. The ring sinks, and more and more of its leaves lie blown about on the ground round it
  function nest(level, wear = 0) {
    const r = dice(31), more = Math.min(6, level), C = 0.56 + 0.01 * more, tube = 0.17 + 0.016 * more;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(C, tube * 0.93, 8, 28), under), sunk = 1 - wear * 0.9; ring.rotation.x = -Math.PI / 2; ring.geometry.scale(1, 1, sunk); drape(ring.geometry); ring.position.y = tube * 0.35 * (1 - wear); if (wear < 0.7) den.add(ring); else ring.geometry.dispose();
    const floor = new THREE.Mesh(drape(new THREE.CircleGeometry(C, 24)), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.04 * (1 - wear * 0.5); if (wear < 0.85) den.add(floor); else floor.geometry.dispose();
    const n = 300 + Math.round(more * 40), b = batch(leaf, thin, PAL.leaves, r), up = V(0, 0, 0), along = V(0, 0, 0), side = V(0, 0, 0), mx = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < n + 14; i++) {
      if (wear && r() < wear * wear * 0.92) continue; const blown = wear && r() < wear;
      const a = i * 2.39996 + (r() - 0.5) * 0.3, e = -0.35 + r() * 2.9, off = i >= n || blown, d = blown ? C * 0.4 + r() * (0.7 + wear * 2.4) : off ? C + tube + 0.08 + r() * 0.4 : C + Math.cos(e) * tube;
      up.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); if (off) up.set(0, 1, 0); up.x += (r() - 0.5) * 0.4; up.z += (r() - 0.5) * 0.4; up.normalize();
      along.set(-Math.sin(a) + (r() - 0.5) * 1.3, (r() - 0.5) * 0.7, Math.cos(a) + (r() - 0.5) * 1.3); side.crossVectors(up, along).normalize(); along.crossVectors(up, side).normalize();
      q.setFromRotationMatrix(mx.makeBasis(side, along, up)); const s = 0.8 + r() * 0.5; b.put(V(Math.cos(a) * d, off ? 0.02 : (tube * 0.35 + Math.sin(e) * tube) * (1 - wear * 0.8) + 0.012, Math.sin(a) * d), q, V(s, s, s));
    }
    b.end();
  }
  // What he lays over it lies where it falls: across the back of the nest, on the rim and on whatever stands highest behind it. Nothing holds it up in the air, because he has
  // put nothing there to hold it. Only what the island says is raised (up) has a frame under it, and he has to have learned to tie first (worker/src/quillhome.js)
  const HIGH = { bark: 0.5, sticks: 0.45, log: 0.34, stones: 0.24, earth: 0.2 }; let lean = { a: Math.PI, h: 0.3 };
  const leanOf = (built) => built.filter((b) => ['back', 'left', 'right'].includes(b.side) && HIGH[b.kind]).map((b) => ({ a: SIDE[b.side], h: HIGH[b.kind], n: b.n * (b.kind === 'log' ? 3 : 1) })).sort((a, b) => b.n - a.n)[0] || { a: Math.PI, h: 0.3 };
  function laid(p, r, n, pal) {
    const on = (a, d, y) => V(Math.sin(a) * d, y, Math.cos(a) * d), at = () => lean.a + (r() - 0.5) * 1.5, top = 0.3;
    if (p.kind === 'sticks') { const b = batch(G.stick, white, pal, r), m = 2 + n * 3; for (let k = 0; k < m; k++) { if (k % 3 === 2) { const a = lean.a + (r() - 0.5) * 1.1; span(b, on(a, 1.42 + r() * 0.12, 0.01), on(a + (r() - 0.5) * 0.3, 0.6, lean.h + 0.2 + r() * 0.08), 0.02 + r() * 0.01); } else { const y = top + 0.03 * k; span(b, on(lean.a - 0.6 - r() * 0.6, 0.84 + r() * 0.12, y + r() * 0.05), on(lean.a + 0.6 + r() * 0.6, 0.84 + r() * 0.12, y + r() * 0.08), 0.02 + r() * 0.012); } } b.end(true); return; }
    if (p.kind === 'bark') { const b = batch(G.slab, thin, pal, r); for (let k = 0; k < 1 + n; k++) { const a = at(); b.put(on(a, 0.82, top + 0.12 + k * 0.03), new THREE.Quaternion().setFromAxisAngle(Y, a).multiply(turn(-1.15 + r() * 0.2, 0, (r() - 0.5) * 0.7)), V(0.2, 0.5 + r() * 0.2, 0.16)); } b.end(true); return; }
    const kind = p.kind === 'moss' ? G.blob : p.kind === 'reeds' ? G.blade : p.kind === 'flowers' ? G.stone : G.leaf, b = batch(kind, p.kind === 'feathers' ? thin : white, pal, r);
    for (let k = 0; k < (p.kind === 'reeds' ? 26 : p.kind === 'moss' ? 12 : 7) * n; k++) { const a = at(), d = 0.62 + r() * 0.34, y = top + 0.1 + r() * 0.06; if (p.kind === 'reeds') span(b, on(a, d, y), on(a + (r() - 0.5) * 0.9, d + 0.3, y - 0.12), 0.014); else if (p.kind === 'moss') b.put(on(a, d, y), turn(0, r() * 6, 0), V(0.11, 0.05, 0.1)); else if (p.kind === 'flowers') b.put(on(a, d, y), turn(r(), r() * 6, 0), V(0.035, 0.03, 0.035)); else b.put(on(a, d, y), turn(-1.4 + r() * 0.3, 0, r() * 6), V(0.8, 1.4, 1)); }
    b.end(true);
  }
  // Sticks that stand because they lean on each other, over the back half of the nest: two with their feet to either side, and the rest behind. Nothing is tied, so no two meet
  // quite in the same place, and the ends stick out past where they cross. A stick at the back stands on whatever he has put there
  let round = []; const HEAD = [0, 0.82, 0.96, 1.04];
  const foot = (a) => { const b = round.find((x) => ['back', 'left', 'right'].includes(x.side) && ['log', 'stones', 'earth'].includes(x.kind) && Math.abs(Math.atan2(Math.sin(a - SIDE[x.side]), Math.cos(a - SIDE[x.side]))) < 0.62), y = !b ? -0.04 : b.kind === 'log' ? 0.27 + 0.27 * (Math.min(3, b.n) - 1) : b.kind === 'stones' ? 0.12 * Math.min(3, b.n) : 0.1; const d = b ? 1.04 : 1.2; return V(Math.sin(a) * d, Math.min(0.55, y), Math.cos(a) * d); };
  function leans(p, r, n, pal) {
    const s = round.find((b) => b.side === 'over' && b.lean && b.kind === 'sticks') || { n: 1 }, m = Math.max(1, Math.min(3, s.n)), top = V(0.03, HEAD[m], -0.1);
    const lie = (a, f, out) => { const e = top.clone().lerp(foot(a), f); e.x += Math.sin(a) * out; e.z += Math.cos(a) * out; e.y += out * 0.8; return e; }, back = (w) => Math.PI + (r() - 0.5) * w;
    if (p.kind === 'sticks') {
      const b = batch(G.stick, white, pal, r), A = [1.12, -1.16, 2.9, 3.75, 2.2, 4.25, 3.3, 2.55, 3.95, 1.85, 4.5, 3.1, 2.35, 3.55].slice(0, [0, 4, 9, 14][m]);
      A.forEach((a, i) => { const f = foot(a + (r() - 0.5) * 0.12), side = (i % 2 ? 1 : -1) * (0.03 + r() * 0.035), t = V(top.x + Math.cos(a) * side, top.y + (r() - 0.5) * 0.06, top.z - Math.sin(a) * side), past = t.clone().sub(f).multiplyScalar(0.1 + r() * 0.16); span(b, f, t.add(past), (i < 3 ? 0.032 : 0.02 + r() * 0.01)); }); b.end(true); return;
    }
    if (p.kind === 'bark') { const b = batch(G.slab, thin, pal, r); for (let k = 0; k < 2 + n * 2; k++) { const a = back(1.7), f = 0.45 + r() * 0.35, d = top.clone().sub(foot(a)).normalize(), across = V(Math.cos(a), 0, -Math.sin(a)), out = across.clone().cross(d).normalize(), q = lie(a, f, 0.05).addScaledVector(out, -0.09); b.put(q, new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, d, out)).multiply(turn(0, 0, (r() - 0.5) * 0.4)), V(0.2, 0.42 + r() * 0.16, 0.14)); } b.end(true); return; }
    const flat = (a) => { const d = top.clone().sub(foot(a)).normalize(), across = V(Math.cos(a), 0, -Math.sin(a)), out = across.clone().cross(d).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, out, across.negate())); };
    const kind = p.kind === 'moss' ? G.blob : p.kind === 'reeds' ? G.blade : p.kind === 'flowers' ? G.stone : G.leaf, b = batch(kind, p.kind === 'feathers' ? thin : white, pal, r);
    for (let k = 0; k < (p.kind === 'reeds' ? 46 : p.kind === 'moss' ? 26 : 8) * n; k++) { const a = back(2.3), f = 0.25 + r() * 0.5, q = lie(a, f, 0.045); if (p.kind === 'reeds') span(b, q, lie(a + (r() - 0.5) * 0.35, Math.min(1, f + 0.34), 0.055), 0.015); else if (p.kind === 'moss') b.put(q, flat(a), V(0.11 + r() * 0.04, 0.035, 0.1 + r() * 0.04)); else if (p.kind === 'flowers') b.put(q, turn(r(), r() * 6, 0), V(0.035, 0.03, 0.035)); else b.put(q, new THREE.Quaternion().setFromAxisAngle(Y, a).multiply(turn(-0.8, 0, 0)), V(0.8, 1.4, 1)); }
    b.end(true);
  }
  // the frame: forked posts in the ground all round, with the way in left open between two of them, and sticks from one fork to the next for the roof to lie on
  function posts(rafters) {
    const r = dice(71), b = batch(G.stick, white, PAL.sticks, r), A = [0.62, 1.52, 2.55, 3.65, 4.75, 5.66], rim = (a, y) => V(Math.sin(a) * 1.0, y, Math.cos(a) * 1.0);
    A.forEach((a, i) => { span(b, V(Math.sin(a) * 1.09, -0.06, Math.cos(a) * 1.09), rim(a, 0.68), 0.034); const n = A[(i + 1) % 6] + (i === 5 ? 6.283 : 0); span(b, rim(a - 0.06, 0.62), rim(n + 0.06, 0.63), 0.024); if (rafters) span(b, rim(a, 0.63), rim(a + 3.0, 1.24).multiply(V(0.1, 1, 0.1)), 0.024); });
    b.end(true);
  }
  // one thing he brought, on the side he put it. n is how many times he has added to it
  function piece(p, i) {
    const r = dice(97 + i * 131 + p.kind.length * 17 + String(p.how || '').length * 7), n = Math.max(1, Math.min(4, p.n || 1)), pal = PAL[p.kind] || PAL.sticks, at = SIDE[p.side], R = 0.93;
    // a place along his side: the way in is always left open
    const spot = () => { let t = (r() - 0.5) * 1.42; if (p.side === 'front') t = (r() < 0.5 ? -1 : 1) * (0.56 + r() * 0.3); return at + t; };
    const on = (a, d, y) => V(Math.sin(a) * d, y, Math.cos(a) * d), dome = (a, k) => on(a, k * 0.88, 1.2 - 0.42 * k * k);
    if (p.side === 'over' && p.lean && !p.up && !round.some((b) => b.side === 'over' && b.up)) { leans(p, r, n, pal); return; }
    if (p.side === 'over' && !p.up) { laid(p, r, n, pal); return; }
    if (p.side === 'over') {
      if (p.kind === 'sticks') { const b = batch(G.stick, white, pal, r); for (let k = 0; k < 9 + n * 6; k++) { const a = k * 0.83 + r() * 0.3; if (k % 3 < 2) { span(b, on(a, 1.02, 0.62), on(a + 0.2, 0.1, 1.27 + r() * 0.05), 0.022 + r() * 0.012); } else { const f = 0.45 + r() * 0.4; span(b, dome(a, f), dome(a + 0.9, f), 0.018); } } b.end(true); return; }
      // lying flat against the slope of the roof
      const lie = (a, k) => new THREE.Quaternion().setFromUnitVectors(Y, v.set(Math.sin(a) * 0.955 * k, 1, Math.cos(a) * 0.955 * k).normalize()).multiply(turn(0, a, 0));
      if (p.kind === 'bark') { const b = batch(G.box, white, pal, r); for (const [f, m] of [[0.92, 11], [0.55, 7], [0.16, 3]]) for (let k = 0; k < m; k++) { if (r() > 0.42 + n * 0.16) continue; const a = ((k + r() * 0.3) / m) * 6.283, q = dome(a, f); q.y += 0.05 + (1 - f) * 0.05; b.put(q, lie(a, f).multiply(turn(0, (r() - 0.5) * 0.25, 0)), V(0.42, 0.028, 0.46)); } b.end(true); return; }
      const kind = p.kind === 'moss' ? G.blob : p.kind === 'reeds' ? G.blade : p.kind === 'flowers' ? G.stone : G.leaf, b = batch(kind, p.kind === 'feathers' ? thin : white, pal, r), m = p.kind === 'reeds' ? 70 * n : p.kind === 'moss' ? 55 * n : 10 * n;
      for (let k = 0; k < m; k++) { const a = r() * 6.283, f = Math.sqrt(r()) * 0.98, q = dome(a, f); q.y += 0.045; if (p.kind === 'moss') { q.y += 0.02; b.put(q, lie(a, f), V(0.09 + r() * 0.06, 0.055 + r() * 0.02, 0.09 + r() * 0.06)); } else if (p.kind === 'reeds') { const e = dome(a, Math.min(1.12, f + 0.4)); e.y += 0.03; span(b, q, e, 0.017); } else if (p.kind === 'flowers') b.put(q, turn(r(), r() * 6, 0), V(0.035, 0.03, 0.035)); else b.put(q, new THREE.Quaternion().setFromAxisAngle(Y, a).multiply(turn(-0.7 + r() * 0.5, 0, 0)), V(0.8, 1.6, 1)); }
      b.end(true); return;
    }
    if (p.side === 'inside') {
      const kind = p.kind === 'moss' || p.kind === 'earth' ? G.blob : p.kind === 'stones' || p.kind === 'flowers' ? G.stone : p.kind === 'reeds' ? G.blade : p.kind === 'feathers' ? G.leaf : G.stick, b = batch(kind, p.kind === 'feathers' ? thin : white, pal, r);
      for (let k = 0; k < 16 + n * 14; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.5, q = on(a, d, 0.05 + n * 0.012); if (kind === G.blob) b.put(q, turn(0, r() * 6, 0), V(0.12, 0.045, 0.11)); else if (kind === G.stone) b.put(q, turn(r(), r() * 6, r()), V(0.045, 0.03, 0.04)); else if (kind === G.leaf) b.put(q, turn(-1.5 + r() * 0.3, 0, r() * 6), V(0.8, 1.3, 1)); else b.put(q, turn(1.57, 0, r() * 6), V(0.012, 0.35, 0.012)); }
      b.end(); return;
    }
    if (p.kind === 'log') { const b = batch(G.log, white, pal, r), e = batch(G.log, white, [0xc9a67a], r); for (let k = 0; k < Math.min(3, n); k++) { const front = p.side === 'front', a = at + (front ? (k % 2 ? -1 : 1) * 0.82 : 0), w = 0.17 - k * 0.02, len = front ? 0.6 : 1.35 - k * 0.12, q = on(a, R + 0.12 - (front ? 0 : k * 0.05), w * 0.85 + (front ? 0 : k * 0.27)), t = new THREE.Quaternion().setFromAxisAngle(Y, a + (r() - 0.5) * 0.14).multiply(turn(0, 0, Math.PI / 2)); b.put(q, t, V(w, len, w)); e.put(q, t, V(w * 0.82, len + 0.012, w * 0.82)); } b.end(true); e.end(); return; }
    if (p.kind === 'sticks' || p.kind === 'reeds') { const sticks = p.kind === 'sticks', one = /\b(?:stick|root|branch|stem)\b/i.test(p.use || ''), b = batch(sticks ? G.stick : G.blade, white, pal, r); for (let k = 0; k < (sticks ? (one ? n : 2 + n * 4) : 18 + n * 18); k++) { const a = spot(), h = (sticks ? 0.72 : 0.6) + r() * 0.32; span(b, on(a, R + 0.12 + r() * 0.1, -0.02), on(a + (r() - 0.5) * 0.4, R - 0.12, h), sticks ? 0.02 + r() * 0.016 : 0.014); } b.end(true); return; }
    if (p.kind === 'bark') { const b = batch(G.slab, thin, pal, r); for (let k = 0; k < 1 + n; k++) { const a = p.side === 'front' ? spot() : at + ((k + 0.5) / (1 + n) - 0.5) * 1.2, h = 0.42 + r() * 0.24; b.put(on(a, R - 0.02, h * 0.42), new THREE.Quaternion().setFromAxisAngle(Y, a).multiply(turn(-0.42 - r() * 0.2, 0, (r() - 0.5) * 0.7)), V(0.2, h, 0.16)); } b.end(true); return; }
    if (p.kind === 'stones') { const b = batch(G.stone, white, pal, r); for (let row = 0; row < Math.min(3, n); row++) for (let k = 0; k < 8 - row; k++) { let a = at + ((k + 0.5 + row * 0.3) / 8 - 0.5) * 1.45; if (p.side === 'front') a = at + (k % 2 ? -1 : 1) * (0.55 + Math.floor(k / 2) * 0.13); const s = 0.09 + r() * 0.045; b.put(on(a, R + 0.12 - row * 0.03, s * 0.6 + row * 0.13), turn(r() * 3, r() * 6, r() * 3), V(s * 1.15, s * 0.85, s)); } b.end(true); return; }
    if (p.kind === 'earth' || p.kind === 'moss') { const e = p.kind === 'earth', b = batch(G.blob, white, pal, r); for (let k = 0; k < 9 + n * 5; k++) { const a = spot(), s = (e ? 0.17 : 0.12) + r() * 0.07; b.put(on(a, R + 0.02 + r() * 0.16, e ? 0.02 + n * 0.03 : 0.06 + r() * 0.05 * n), turn(0, r() * 6, 0), V(s, s * (e ? 0.7 + n * 0.14 : 0.62), s)); } b.end(true); return; }
    const f = p.kind === 'feathers', b = batch(f ? G.leaf : G.stone, f ? thin : white, pal, r);
    for (let k = 0; k < 5 + n * 5; k++) { const a = spot(); if (f) b.put(on(a, 0.8, 0.34 + r() * 0.12), new THREE.Quaternion().setFromAxisAngle(Y, a).multiply(turn(0.4, 0, (r() - 0.5) * 0.9)), V(0.8, 1.9, 1)); else b.put(on(a, 0.78 + r() * 0.32, r() < 0.5 ? 0.04 : 0.3), turn(r(), r() * 6, r()), V(0.045, 0.04, 0.045)); }
    b.end();
  }
  // what he has put by: a hollow in the ground with nuts in it, and a flat stone shoved most of the way over
  function store() {
    const r = dice(53), at = V(-1.35, 0, 0.75), hole = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18), std(0x3a281b)); hole.rotation.x = -Math.PI / 2; hole.position.set(at.x, 0.03 + ground(at.x, at.z), at.z); den.add(hole);
    const lip = batch(G.blob, white, PAL.earth, r); for (let k = 0; k < 8; k++) { const a = -0.4 + (k / 8) * 2.6 + r() * 0.3; lip.put(V(at.x + Math.cos(a) * 0.27, 0.02, at.z + Math.sin(a) * 0.27), turn(0, r() * 6, 0), V(0.08 + r() * 0.03, 0.045 + r() * 0.02, 0.07)); } lip.end();
    const nuts = batch(G.blob, white, [0x9a6a3a, 0x84562c, 0xb07f48], r); for (let k = 0; k < 9; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * 0.15; nuts.put(V(at.x + 0.05 + Math.cos(a) * d, 0.055, at.z + 0.05 + Math.sin(a) * d), turn(r(), r() * 6, r()), V(0.042, 0.05, 0.042)); } nuts.end();
    const slab = batch(G.stone, white, PAL.stones, r); slab.put(V(at.x - 0.1, 0.1, at.z - 0.08), turn(0.06, 0.5, -0.05), V(0.3, 0.045, 0.24)); slab.end(true);
  }
  return {
    group: den,
    draw(Q) {
      if (!Q || !Q.denAt) return; const wear = (Q.nest && Q.nest.wear) || 0, gone = !!(Q.nest && Q.nest.gone), built = (Array.isArray(Q.built) ? Q.built : []).filter((b, i, l) => !wear || wear < (b.side === 'over' ? 0.25 : 0.4 + 0.45 * ((i + 1) / l.length))), k = `${gone ? 'gone' : wear}|${Q.den}|${Q.denAt.x}|${Q.denAt.z}|${built.map((b) => `${b.kind}${b.side}${b.n}${b.up ? 'u' : b.lean ? 'l' : ''}`).join()}|${Q.store || 0}`; if (k === key) return; key = k;
      for (const m of [...den.children]) { den.remove(m); if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose(); }
      den.position.set(Q.denAt.x, heightAt(Q.denAt.x, Q.denAt.z), Q.denAt.z); den.rotation.y = Math.atan2(-Q.denAt.x, -Q.denAt.z); on0 = { x: Q.denAt.x, z: Q.denAt.z, y: den.position.y, c: Math.cos(den.rotation.y), s: Math.sin(den.rotation.y) };
      if (gone) return; lean = leanOf(built); round = built; nest(Q.den || 1, wear); { const over = built.filter((b) => b.side === 'over' && b.up); if (over.length) posts(!over.some((b) => b.kind === 'sticks')); } built.slice(0, 18).forEach((p, i) => { try { piece(p, i); } catch (e) { /* one thing that will not draw does not take the rest with it */ } });
      if (Q.store) store();
    },
  };
}
