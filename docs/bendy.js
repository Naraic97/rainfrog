// Things that give way: anything drawn on the island cut into short lengths from end to end, so that it can be bent like a bow, and broken where it breaks into the two pieces it
// was. And a ribbon or a cord that goes round a stick, turn by turn, and hangs from it. Only drawing: what bends and what breaks is decided elsewhere. The frog cannot change this file.
const rnd = (s) => { const v = Math.sin(s * 91.7 + 47.3) * 43758.5453; return v - Math.floor(v); };
export const WAY = [0.7, 0.714]; // the middle of it goes up and away from him, and the ends come back
// where a place on it goes when it is bent. x along it, y and z across it, len how long it is, turn how far it goes round in all (radians)
export function bent([x, y, z], len, turn, O = [0, 0, 0]) {
  const [wy, wz] = WAY; if (Math.abs(turn) < 1e-4) { O[0] = x; O[1] = y; O[2] = z; return O; }
  const R = len / turn, a = (x / len) * turn, s = Math.sin(a), c = Math.cos(a), d = y * wy + z * wz, e = z * wy - y * wz, up = R * (c - 1) + d * c; O[0] = (R + d) * s; O[1] = up * wy - e * wz; O[2] = up * wz + e * wy; return O;
}
// a triangle with everything that goes with its corners, cut in two along x = at: [what lies below, what lies above]
function cutAt(poly, at) {
  const lo = [], hi = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (a[0] <= at) lo.push(a); if (a[0] >= at) hi.push(a); if ((a[0] < at && b[0] > at) || (a[0] > at && b[0] < at)) { const u = (at - a[0]) / (b[0] - a[0]), m = a.map((v, k) => v + (b[k] - v) * u); m[0] = at; lo.push(m); hi.push(m); } } return [lo, hi];
}
// obj: a thing as it is drawn, its middle at 0,0,0. pale: the colour of a fresh break in it. where: how far along it breaks (0 is the middle)
export function makeBendy(THREE, obj, { pale = 0xead7ae, woody = true, hollow = false, steps = 14, where = 0.04 } = {}) {
  const g = new THREE.Group(); obj.updateMatrixWorld(true); const inv = obj.matrixWorld.clone().invert(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), NM = new THREE.Matrix3(), v = new THREE.Vector3(), n = new THREE.Vector3(), soup = [], box = new THREE.Box3();
  obj.traverse((m) => {
    if (!m.isMesh || !m.visible || !m.geometry || !m.geometry.attributes.position) return; const G = m.geometry, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, C = G.attributes.color, ix = G.index, count = ix ? ix.count : P.count, mats = Array.isArray(m.material) ? m.material : [m.material];
    for (let q = 0; q < (m.isInstancedMesh ? m.count : 1); q++) {
      M.multiplyMatrices(inv, m.matrixWorld); if (m.isInstancedMesh) { m.getMatrixAt(q, I); M.multiply(I); } NM.getNormalMatrix(M);
      const at = (i) => { const k = ix ? ix.getX(i) : i; v.fromBufferAttribute(P, k).applyMatrix4(M); if (N) n.fromBufferAttribute(N, k).applyMatrix3(NM).normalize(); else n.set(0, 1, 0); box.expandByPoint(v); return [v.x, v.y, v.z, n.x, n.y, n.z, U ? U.getX(k) : 0, U ? U.getY(k) : 0, C ? C.getX(k) : 1, C ? C.getY(k) : 1, C ? C.getZ(k) : 1]; };
      for (const part of G.groups.length && mats.length > 1 ? G.groups : [{ start: 0, count, materialIndex: 0 }]) { const mat = mats[part.materialIndex] || mats[0], end = Math.min(count, part.start + part.count); let S = soup.find((x) => x.mat === mat); if (!S) soup.push((S = { mat, tri: [] })); for (let i = part.start; i + 2 < end; i += 3) S.tri.push([at(i), at(i + 1), at(i + 2)]); }
    }
  });
  const x0 = box.min.x, len = Math.max(0.01, box.max.x - x0), mid = x0 + len / 2, snap = mid + where * len, cuts = Array.from({ length: steps - 1 }, (_, i) => x0 + (len * (i + 1)) / steps).filter((x) => Math.abs(x - snap) > len / steps / 3).concat(snap).sort((a, b) => a - b), halves = [new THREE.Group(), new THREE.Group()], meshes = []; let thick = 0.03, ring = [];
  for (const { mat, tri } of soup) {
    const out = [[], []]; for (const t of tri) { let rest = t; const lay = (p, side) => { for (let i = 1; i + 1 < p.length; i++) out[side].push(p[0], p[i], p[i + 1]); }; for (const c of cuts) { if (rest.length < 3) break; const [lo, hi] = cutAt(rest, c); if (lo.length > 2) lay(lo, c <= snap + 1e-9 ? 0 : 1); if (c === snap && lo.length > 2 && hi.length > 2) for (const p of lo) if (p[0] === c) ring.push(p); rest = hi; } if (rest.length > 2) lay(rest, 1); }
    out.forEach((list, side) => { if (!list.length) return; const G = new THREE.BufferGeometry(), put = (name, from, k) => { const a = new Float32Array(list.length * k); list.forEach((p, i) => { for (let j = 0; j < k; j++) a[i * k + j] = p[from + j]; }); G.setAttribute(name, new THREE.BufferAttribute(a, k)); }; put('position', 0, 3); put('normal', 3, 3); put('uv', 6, 2); put('color', 8, 3); const m = new THREE.Mesh(G, mat); m.castShadow = true; m.frustumCulled = false; halves[side].add(m); meshes.push({ G, list }); });
  }
  // how thick it is where it breaks, and the splinters that stand out of the two ends once it has
  let cy = 0, cz = 0, wideY = 0.03, wideZ = 0.03; if (ring.length) { for (const p of ring) { cy += p[1]; cz += p[2]; } cy /= ring.length; cz /= ring.length; thick = wideY = wideZ = 0.008; for (const p of ring) { wideY = Math.max(wideY, Math.abs(p[1] - cy)); wideZ = Math.max(wideZ, Math.abs(p[2] - cz)); thick = Math.max(thick, Math.hypot(p[1] - cy, p[2] - cz)); } }
  const edge = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); let far = null, d = -1; for (const p of ring) { const v = (p[2] - cz) * c + (p[1] - cy) * q; if (v > d) { d = v; far = p; } } if (far) edge.push(new THREE.Vector2(far[2] - cz, far[1] - cy)); } // the outline of the break, so that a flat thing breaks flat and a hollow one stays hollow
  const raw = new THREE.MeshStandardMaterial({ color: pale, roughness: 0.95, side: THREE.DoubleSide }), torn = halves.map((h, side) => { const T = new THREE.Group(), out = side ? -1 : 1; if (!hollow && edge.length > 2) { const G = new THREE.BufferGeometry(), a = []; edge.forEach((e, i) => { const f = edge[(i + 1) % edge.length]; a.push(0, 0, 0, 0, e.y * 0.98, e.x * 0.98, 0, f.y * 0.98, f.x * 0.98); }); G.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); G.computeVertexNormals(); const face = new THREE.Mesh(G, raw); face.position.set(snap + out * 0.001, cy, cz); T.add(face); }
    if (woody) for (let i = 0; i < 9; i++) { const l = thick * (1.1 + rnd(i * 3 + side * 7) * 2.3), a = i * 2.4 + side, r = thick * 0.8 * Math.sqrt((i + 0.4) / 9), s = new THREE.Mesh(new THREE.ConeGeometry(thick * (0.2 + 0.16 * rnd(i + 5)), l, 4), raw); s.position.set(snap + (out * l) / 2, cy + Math.sin(a) * r, cz + Math.cos(a) * r); s.rotation.set(0, 0, -out * Math.PI / 2 + (rnd(i + side * 11) - 0.5) * 0.35); T.add(s); } T.visible = false; h.add(T); return T; });
  g.add(...halves); let was = 0; const O = [0, 0, 0];
  return {
    group: g, halves, len, mid, snap, thick, wideY, wideZ, low: Math.max(0.01, cy - box.min.y), cy, cz,
    // bent this far round. Broken, it is straight again
    bend(turn) { if (Math.abs(turn - was) < 1e-4) return; was = turn; for (const { G, list } of meshes) { const P = G.attributes.position, N = G.attributes.normal; for (let i = 0; i < list.length; i++) { const p = list[i], a = ((p[0] - mid) / len) * turn, s = Math.sin(a), c = Math.cos(a), [wy, wz] = WAY, d = p[4] * wy + p[5] * wz, e = p[5] * wy - p[4] * wz, up = d * c - p[3] * s; bent([p[0] - mid, p[1], p[2]], len, turn, O); P.setXYZ(i, O[0] + mid, O[1], O[2]); N.setXYZ(i, p[3] * c + d * s, up * wy - e * wz, up * wz + e * wy); } P.needsUpdate = N.needsUpdate = true; } },
    tear(on) { for (const t of torn) t.visible = on; },
    drop() { for (const { G } of meshes) G.dispose(); raw.dispose(); for (const t of torn) for (const m of t.children) m.geometry.dispose(); },
  };
}
// A ribbon or a cord. It is given the line it lies along each time, and is flat or round
export function makeStrand(THREE, { color = '#c4b081', flat = false, wide = 0.04, metal = 0 } = {}) {
  const N = 150, Q = flat ? 4 : 6, G = new THREE.BufferGeometry(), pos = new Float32Array((N + 1) * Q * 3), idx = []; for (let i = 0; i < N; i++) for (let k = 0; k < Q; k++) { const a = i * Q + k, b = i * Q + ((k + 1) % Q); idx.push(a, b, a + Q, b, b + Q, a + Q); }
  G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setIndex(idx); const m = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ color, roughness: flat && metal ? 0.45 : 0.9, metalness: Math.min(0.2, metal), side: THREE.DoubleSide, flatShading: flat })); m.castShadow = true; m.frustumCulled = false;
  const curve = new THREE.CatmullRomCurve3([], false, 'centripetal'), T = new THREE.Vector3(), W = new THREE.Vector3(), B = new THREE.Vector3();
  return { mesh: m, along(points) {
    curve.points = points.map((p) => new THREE.Vector3(...p)); curve.updateArcLengths(); const P = curve.getSpacedPoints(N); W.set(1, 0, 0);
    for (let i = 0; i <= N; i++) { T.subVectors(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]).normalize(); W.x += 0.12 * (W.x < 0 ? -1 : 1); W.addScaledVector(T, -W.dot(T)); if (W.lengthSq() < 1e-6) W.set(0, 1, 0).addScaledVector(T, -T.y); W.normalize(); B.crossVectors(T, W);
      for (let k = 0; k < Q; k++) { const a = ((k + 0.5) / Q) * Math.PI * 2, w = flat ? Math.sign(Math.cos(a)) * wide : Math.cos(a) * wide, b = flat ? Math.sign(Math.sin(a)) * 0.005 : Math.sin(a) * wide, j = (i * Q + k) * 3; pos[j] = P[i].x + W.x * w + B.x * b; pos[j + 1] = P[i].y + W.y * w + B.y * b; pos[j + 2] = P[i].z + W.z * w + B.z * b; } }
    G.attributes.position.needsUpdate = true; G.computeVertexNormals();
  }, drop() { G.dispose(); m.material.dispose(); } };
}
