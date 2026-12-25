// What can be seen of a hurt: a limp, a thin red line that closes, whatever he has put over it, and now and then an old pale line that stays. Nothing is measured here. The frog cannot change this file.
const A = 1.08, B = 0.95, C = 1.0, turn = (s) => (s === 'left' ? 1 : -1); // he faces +z, so his own left is on the +x side
export function makeHurts(THREE, body, arms) {
  const mats = { open: new THREE.MeshStandardMaterial({ color: 0x9c3b34, roughness: 0.6 }), sting: new THREE.MeshStandardMaterial({ color: 0xf4e3da, roughness: 0.55 }), sore: new THREE.MeshStandardMaterial({ color: 0xd9857a, roughness: 0.7, transparent: true, opacity: 0.75 }), scar: new THREE.MeshStandardMaterial({ color: 0xf0d3b8, roughness: 0.75 }), wrap: new THREE.MeshStandardMaterial({ color: 0x7c9458, roughness: 1 }), tie: new THREE.MeshStandardMaterial({ color: 0xb79a63, roughness: 1 }) };
  const line = (len, r, m, bow = 0) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-len / 2, -len * 0.18, -bow), new THREE.Vector3(0, len * 0.05, 0.012), new THREE.Vector3(len / 2, len * 0.2, -bow)]), 14, r, 6); return new THREE.Mesh(g, m); };
  // a spot on him and the way it faces
  const spot = (part, side) => { const s = turn(side);
    if (part === 'hand') { const a = arms.find((x) => x.side === s) || arms[0]; return { on: a.pivot, p: [s * -0.03, -0.3, 0.17], n: [s * -0.1, 0.05, 1] }; }
    if (part === 'leg') return { on: body, p: [s * 0.77, 0.45, 0.42], n: [s * 0.15, 0.45, 1] };
    const x = s * (part === 'back' ? 0.3 : 0.74), y = part === 'back' ? 1.28 : 0.82, z = C * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - ((y - 1) / B) ** 2)) * (part === 'back' ? -1 : 1); return { on: body, p: [x, y, z], n: [x / A ** 2, (y - 1) / B ** 2, z / C ** 2] }; };
  let key = '', parts = [];
  const put = (h, mesh, off = 0.004) => { const s = spot(h.part, h.side), n = new THREE.Vector3(...s.n).normalize(); mesh.position.set(...s.p).addScaledVector(n, off); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); s.on.add(mesh); parts.push(mesh); };
  return { set(H) {
    const k = JSON.stringify([H && H.now, H && H.scars]); if (k === key) return; key = k; for (const m of parts) { m.removeFromParent(); m.traverse((o) => o.geometry && o.geometry.dispose()); } parts = []; if (!H) return;
    for (const h of H.now || []) if (h.wrap) { const g = new THREE.Group(), pad = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), mats.wrap); pad.scale.set(1.15, 0.85, 0.3); g.add(pad); for (const y of [-0.045, 0.05]) { const t = line(0.34, 0.011, mats.tie); t.position.set(0, y, 0.045); g.add(t); } put(h, g); } else if (h.open) put(h, line((h.word === 'bad' ? 0.3 : 0.22) * (h.part === 'hand' ? 0.62 : 1), h.word === 'bad' ? 0.018 : 0.013, mats.open, h.part === 'hand' ? 0.05 : 0.015));
    // a sting is a red patch with a few small pale lumps on it
    for (const h of H.now || []) if (h.kind === 'sting' && !h.wrap && h.word !== 'nearly healed') { const g = new THREE.Group(), k = h.part === 'hand' ? 0.62 : 1, patch = new THREE.Mesh(new THREE.SphereGeometry(0.13 * k, 14, 8), mats.sore); patch.scale.set(1.2, 0.85, 0.12); g.add(patch); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.045 * Math.sqrt(i) * k, d = new THREE.Mesh(new THREE.SphereGeometry((0.017 + (i % 3) * 0.004) * k, 8, 6), mats.sting); d.scale.z = 0.7; d.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.8, 0.013); g.add(d); } put(h, g); }
    for (const s of H.scars || []) put(s, line(0.24, 0.011, mats.scar));
  } };
}
