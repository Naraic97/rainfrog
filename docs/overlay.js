// What he has laid over the top of something he built, drawn stem by stem on whatever slope the frame has: row over row, as far as he has got. Only drawing. The frog cannot change this file.
export function slopeOf(pts) {
  // which way the top falls: up to a ridge in the middle, or all to one side
  const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity]; for (const p of pts) for (const k of [0, 1]) { const v = p[k * 2]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  const mid = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2], half = [Math.max(0.3, (hi[0] - lo[0]) / 2), Math.max(0.3, (hi[1] - lo[1]) / 2)];
  const top = (k, a, b) => Math.max(0, ...pts.filter((p) => { const u = (p[k * 2] - mid[k]) / half[k]; return u >= a && u <= b; }).map((p) => p[1]));
  const S = [0, 1].map((k) => { const l = top(k, -1.01, -0.72), r = top(k, 0.72, 1.01), c = top(k, -0.3, 0.3); return { k, l, r, c, peak: c - Math.max(l, r), tilt: Math.abs(l - r) }; });
  const lean = S.find((s) => s.tilt > 0.3 && s.peak < s.tilt * 0.4), s = lean || (S[0].peak === S[1].peak ? S[half[0] <= half[1] ? 0 : 1] : S[0].peak > S[1].peak ? S[0] : S[1]);
  return { across: s.k, mid, half, lean: lean ? (s.l > s.r ? 1 : -1) : 0, eave: [s.l, s.r], ridge: lean ? Math.max(s.l, s.r) : Math.max(s.c, Math.max(s.l, s.r) + half[s.k] * 0.55) };
}
export function layOver(THREE, g, T, seed = 0.5) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), pts = [], v = new THREE.Vector3(), im = new THREE.Matrix4();
  g.traverse((o) => { const a = o.geometry && o.geometry.attributes && o.geometry.attributes.position; if (!a) return; const every = Math.max(1, Math.floor(a.count / 300)), n = o.isInstancedMesh ? o.count : 1; for (let j = 0; j < n; j++) { if (o.isInstancedMesh) o.getMatrixAt(j, im); for (let i = 0; i < a.count; i += every) { v.fromBufferAttribute(a, i); if (o.isInstancedMesh) v.applyMatrix4(im); v.applyMatrix4(o.matrixWorld).applyMatrix4(inv); pts.push([v.x, v.y, v.z]); } } });
  if (!pts.length || !(T.coat > 0.03)) return null;
  const F = slopeOf(pts), { across: k, mid, half } = F, wide = half[1 - k] + 0.14, long = half[k], sides = F.lean ? [F.lean] : [1, -1];
  let s = Math.floor(seed * 1e6) + 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const age = Math.min(1, Math.max(0, (Date.now() - (T.at || Date.now())) / (12 * 24 * 3600_000))), gold = [0xc9a85a, 0xb8964a, 0xd6b96e, 0xa98b4c].map((c) => new THREE.Color(c).lerp(new THREE.Color(0x8d8876), age * 0.75)), stems = [], ties = [];
  const at = (u, a, y) => (k === 0 ? new THREE.Vector3(mid[0] + a, y, mid[1] + u) : new THREE.Vector3(mid[0] + u, y, mid[1] + a));
  const ROWS = 5, COLS = Math.max(5, Math.round((wide * 2) / 0.24)), cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) for (const side of sides) cells.push([r, c, side]);
  cells.sort((a, b) => (T.down ? b[0] - a[0] : a[0] - b[0]) || sides.indexOf(a[2]) - sides.indexOf(b[2]) || a[1] - b[1]);
  for (const [r, c, side] of cells.slice(0, Math.round(cells.length * T.coat))) {
    // from the low edge, a little out beyond the frame, up to the ridge
    const low = F.lean ? Math.min(...F.eave) : Math.max(0.25, Math.min(F.ridge - 0.3, side > 0 ? F.eave[1] : F.eave[0])), a0 = F.lean ? side * (long + 0.16) : side * (long + 0.16), a1 = F.lean ? -side * (long + 0.05) : 0, slope = (F.ridge - low) / (F.lean ? long * 2 : long), y0 = low - slope * 0.16;
    const pt = (f, u, out) => at(u, a0 + (a1 - a0) * f, y0 + (F.ridge - y0) * f + out), u0 = -wide + ((c + 0.5) / COLS) * wide * 2 + (rnd() - 0.5) * 0.03, f0 = r / ROWS - 0.01, len = 1.75 / ROWS, sit = (rnd() - 0.5) * 0.02;
    for (let i = 0; i < 24; i++) { const e = (rnd() - 0.5) * 0.27, h = Math.sqrt(rnd()) * 0.055, b = f0 + (rnd() - 0.5) * 0.05, t = Math.min(1.02, f0 + len * (0.9 + rnd() * 0.15)); stems.push([pt(b, u0 + e * 1.12, 0.1 + sit + h), pt(t, u0 + e * 0.75, 0.035 + h * 0.6), 0.013 + rnd() * 0.008, gold[Math.floor(rnd() * 4)]]); }
    if (r === ROWS - 1) ties.push([pt(0.93, u0 - 0.12, 0.135), pt(0.93, u0 + 0.12, 0.135)]);
  }
  const Y = new THREE.Vector3(0, 1, 0), o = new THREE.Object3D(), put = (list, mat, colors) => { if (!list.length) return; const me = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 0.8, 1, 5), mat, list.length); list.forEach(([a, b, w, col], i) => { const d = b.clone().sub(a); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(Y, d.clone().normalize()); o.scale.set(w || 0.014, d.length(), w || 0.014); o.updateMatrix(); me.setMatrixAt(i, o.matrix); if (colors) me.setColorAt(i, col); }); me.castShadow = true; me.receiveShadow = true; me.frustumCulled = false; g.add(me); return me; };
  put(stems, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), true); put(ties, new THREE.MeshStandardMaterial({ color: 0x7d6a48, roughness: 1 }));
  return F;
}
