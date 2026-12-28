// Tadpoles and water beetles in the shallows. A few always potter about; when he hunts, the ones he has stirred up bolt (life.js, critterAt).
import { PLACES, critterAt } from './life.js?v=20261221zzzzzzzzzzzze';
import { POND, WATER_Y } from './terrain.js?v=20261221zzzzzzzzzzzze';

export function makeCritters(THREE, scene) {
  const skin = new THREE.MeshStandardMaterial({ color: 0x2f3834, roughness: 1, transparent: true, opacity: 0.72 }), shell = new THREE.MeshStandardMaterial({ color: 0x1d2b22, roughness: 0.2, metalness: 0.35 }), pale = new THREE.MeshStandardMaterial({ color: 0xa9b8ac, transparent: true, opacity: 0.6 });
  const headG = new THREE.SphereGeometry(0.075, 12, 8), tailG = new THREE.BufferGeometry(), legG = new THREE.CylinderGeometry(0.006, 0.004, 0.13, 4), eyeG = new THREE.SphereGeometry(0.014, 6, 5);
  tailG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.012, 0, 0.0, 0.05, -0.1, 0, -0.04, -0.1, 0, 0.045, -0.17, 0, -0.035, -0.17, 0, 0.004, -0.29], 3)); tailG.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4]); tailG.computeVertexNormals();
  const tailM = new THREE.MeshStandardMaterial({ color: 0x47544f, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.5 });
  function one() {
    const g = new THREE.Group(), tad = new THREE.Group(), bug = new THREE.Group();
    const h = new THREE.Mesh(headG, skin); h.scale.set(0.9, 0.72, 1.2); const tail = new THREE.Mesh(tailG, tailM); tail.position.z = -0.06; tad.add(h, tail);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(eyeG, pale); e.position.set(s * 0.045, 0.035, 0.05); tad.add(e); }
    const b = new THREE.Mesh(headG, shell); b.scale.set(0.85, 0.55, 1.25); const n = new THREE.Mesh(headG, shell); n.scale.setScalar(0.45); n.position.z = 0.095; bug.add(b, n);
    const legs = []; for (const s of [-1, 1]) for (const z of [0.05, 0, -0.05]) { const l = new THREE.Mesh(legG, shell); l.position.set(s * 0.09, 0, z); l.rotation.z = 1.571; bug.add(l); legs.push({ l, s, z }); }
    tad.traverse((o) => { o.renderOrder = 2; }); // seen through the water: drawn after it and faintly, so its colour comes through them
    g.add(tad, bug); g.visible = false; scene.add(g);
    return { g, tad, bug, tail, legs, x: 0, z: 0, yaw: 0, vis: 0 };
  }
  const prey = [0, 1, 2, 3].map(one), idle = [0, 1, 2, 3, 4, 5].map(one);
  // mud stirred up where he rummages, and drops thrown up in the chase
  const mud = [...Array(7)].map(() => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.3, 14), new THREE.MeshBasicMaterial({ color: 0x6b5a40, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; });
  const dropG = new THREE.SphereGeometry(0.03, 6, 5), dropM = new THREE.MeshStandardMaterial({ color: 0xcfe9f2, roughness: 0.1, transparent: true, opacity: 0.85 }), drops = [...Array(16)].map(() => { const d = new THREE.Mesh(dropG, dropM); d.visible = false; scene.add(d); return { d, born: -9, v: new THREE.Vector3() }; });
  const strike = new THREE.Vector3(); let nextDrop = 0, di = 0;
  function place(c, x, z, y, kind, t, fast, i) {
    const dx = x - c.x, dz = z - c.z; if (Math.hypot(dx, dz) > 0.0015) { const want = Math.atan2(dx, dz), d = Math.atan2(Math.sin(want - c.yaw), Math.cos(want - c.yaw)); c.yaw += d * 0.35; }
    c.x = x; c.z = z; c.g.position.set(x, y, z); c.g.rotation.y = c.yaw; c.tad.visible = kind === 'tadpole'; c.bug.visible = !c.tad.visible;
    c.tail.rotation.y = Math.sin(t * (fast ? 34 : 9) + i) * (fast ? 0.7 : 0.4);
    for (const l of c.legs) l.l.rotation.y = Math.sin(t * (fast ? 30 : 7) + l.z * 40) * 0.5 * l.s;
  }
  return {
    update(now, t, p, frog, seg, seed) {
      const c = p.chase || null, P = PLACES.shallows;
      idle.forEach((o, i) => {
        const a = t * (0.1 + 0.03 * i) * (i % 2 ? 1 : -1) + i * 1.9, r = 0.5 + 0.2 * Math.sin(t * 0.23 + i * 2) + i * 0.16, d = Math.hypot(P.x - POND.x, P.z - POND.z), kx = POND.x + ((P.x - POND.x) / d) * 1.9, kz = POND.z + ((P.z - POND.z) / d) * 1.9;
        let x = kx + Math.cos(a) * r, z = kz + Math.sin(a * 1.2) * r; const s = Math.hypot(x - frog.group.position.x, z - frog.group.position.z); // they keep out of his way
        if (s < 1.3) { x += ((x - frog.group.position.x) / (s || 1)) * (1.3 - s); z += ((z - frog.group.position.z) / (s || 1)) * (1.3 - s); }
        { const w = Math.hypot(x - POND.x, z - POND.z), m = 2.8 - (i % 3) * 0.2; if (w > m) { x = POND.x + ((x - POND.x) / w) * m; z = POND.z + ((z - POND.z) / w) * m; } } o.g.visible = true; o.g.scale.setScalar(0.85 + (i % 3) * 0.12);
        place(o, o.x ? o.x + (x - o.x) * 0.06 : x, o.z ? o.z + (z - o.z) * 0.06 : z, WATER_Y + (i % 4 === 3 ? 0.012 : -0.045), i % 4 === 3 ? 'beetle' : 'tadpole', t, s < 1.6, i);
      });
      prey.forEach((o, j) => {
        if (!c || !seg) { o.g.visible = false; o.x = 0; return; }
        const w = critterAt(seg, c.k, j, c.u, seed); let x = w.x, z = w.z, y = WATER_Y + (w.kind === 'tadpole' ? -0.03 : 0.015), show = w.out && c.u < 0.96, size = 1.35;
        if (j === 0 && c.u >= 0.7) { // the one he is after
          frog.strikePoint(strike);
          if (c.hit) { const v = Math.min(1, (c.u - 0.7) / 0.035); x += (strike.x - x) * v; y += (strike.y - y) * v; z += (strike.z - z) * v; if (c.u > 0.735) show = false; } else { const v = Math.min(1, (c.u - 0.72) / 0.1), a = Math.atan2(POND.z - z, POND.x - x) + 0.5; if (v > 0) { x += Math.cos(a) * v * 1.1; z += Math.sin(a) * v * 1.1; } if (c.u > 0.83) show = false; }
        } else if (j > 0) { const v = Math.max(0, (c.u - 0.5) / 0.3); size *= Math.max(0.01, 1 - v); if (v >= 1) show = false; }
        o.g.visible = show; o.g.scale.setScalar(size); place(o, x, z, y, w.kind, t, true, j);
      });
      const digging = c && c.stage === 'rummage';
      mud.forEach((m, i) => { const u = (t * 0.45 + i / 7) % 1; m.material.opacity += ((digging || (c && c.stage === 'bolt') ? (1 - u) * 0.34 : 0) - m.material.opacity) * 0.2; m.visible = m.material.opacity > 0.01; if (c) { const a = i * 2.4; m.position.set(c.x + Math.sin(c.yaw) * 0.8 + Math.cos(a) * u * 0.5, WATER_Y + 0.012 + i * 0.001, c.z + Math.cos(c.yaw) * 0.8 + Math.sin(a) * u * 0.5); m.scale.setScalar(0.5 + u * 1.5); } });
      if (c && t > nextDrop && (c.stage === 'chase' || c.stage === 'pounce' || digging)) { nextDrop = t + (c.stage === 'pounce' ? 0.015 : digging ? 0.16 : 0.07); const o = drops[di++ % drops.length], a = Math.random() * 6.28; o.born = t; o.d.position.set(p.x + Math.cos(a) * 0.8, WATER_Y + 0.05, p.z + Math.sin(a) * 0.8); o.v.set(Math.cos(a) * 0.7, 1.5 + Math.random() * 1.3, Math.sin(a) * 0.7); o.y0 = o.d.position.clone(); }
      for (const o of drops) { const s = t - o.born; o.d.visible = s >= 0 && s < 0.7; if (o.d.visible) o.d.position.set(o.y0.x + o.v.x * s, o.y0.y + o.v.y * s - 4 * s * s, o.y0.z + o.v.z * s); }
    },
  };
}
