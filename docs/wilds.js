// The land further out: a stony shore, a deep wood, a marsh and a high ridge, the rough ground between them, and the sea all round.
// Plain scenery from fixed seeds. Nearly everything is drawn in batches, so it costs a phone little, and what is out of view costs nothing.
import { PLACES } from './life.js?v=20261221zr';
import { waterDisc, waterMaterial } from './water.js?v=20261221zr';
import { heightAt, SEA_Y, MARSH_POOLS } from './terrain.js?v=20261221zr';
const P = PLACES, near = (x, z, p) => Math.hypot(x - p.x, z - p.z);
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// the colour of the ground out there (multiplies the grass green)
export function tint(c, x, z, r) {
  if (r < 14) return;
  const mix = (cr, cg, cb, k) => { c.r += (cr - c.r) * k; c.g += (cg - c.g) * k; c.b += (cb - c.b) * k; };
  const spot = (Math.sin(x * 3.1 + z * 1.7) + Math.sin(x * 1.3 - z * 2.9)) * 0.25;
  mix(0.98, 0.97, 0.84, 0.35 * ease(15, 18, r));
  mix(0.78, 0.5, 0.45, 0.92 * (1 - ease(5, 9, near(x, z, P.wood) + spot)));
  mix(0.66, 0.64, 0.52, 0.85 * (1 - ease(3.5, 7.5, near(x, z, P.marsh) + spot)));
  const rk = 1 - ease(3, 6.5, near(x, z, P.ridge) + spot * 2);
  if (rk > 0) { const h = heightAt(x, z), band = h > 2.3 && h < 2.65 ? [1.55, 1.3, 1.4] : h > 1.45 && h < 1.8 ? [1.25, 0.72, 0.55] : [1.1, 0.93, 1.12]; mix(band[0], band[1], band[2], 0.9 * rk); }
  mix(1.42, 1.14, 1.06, ease(22.2 + spot, 23.6 + spot, r)); // sand all round the edge
  mix(1.17, 0.94, 1.1, 0.95 * (1 - ease(4, 7.5, near(x, z, { x: P.shore.x + 1.5, z: P.shore.z }) + spot)));
  if (r > 24) mix(0.7, 0.72, 0.75, ease(24, 25, r));
}

export function makeWilds(THREE, scene, sky) {
  let seed = 4242; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 1, ...o });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), col = new THREE.Color();
  const solids = [];
  // draw a list of { x, y, z, sx, sy, sz, rx, ry, rz, c } as one batch
  const batch = (geo, mat, list) => {
    if (!list.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((t, i) => { m.compose(v.set(t.x, t.y, t.z), q.setFromEuler(e.set(t.rx || 0, t.ry || 0, t.rz || 0, t.yx ? 'YXZ' : 'XYZ')), s.set(t.sx, t.sy ?? t.sx, t.sz ?? t.sx)); im.setMatrixAt(i, m); if (t.c !== undefined) im.setColorAt(i, col.set(t.c)); });
    im.computeBoundingSphere(); scene.add(im); return im;
  };
  const ring = (n, p, r0, r1, f) => { const out = []; for (let i = 0; i < n; i++) { const a = rand() * 6.283, r = Math.sqrt(r0 * r0 + rand() * (r1 * r1 - r0 * r0)), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (Math.hypot(x, z) > 24.4) continue; const t = f(x, z, heightAt(x, z), r); if (t) out.push(...[].concat(t)); } return out; };
  const pick = (l) => l[Math.floor(rand() * l.length)];

  // ---- trees: the rough ground between, and the wood ----
  const trees = [];
  const tryTree = (x, z, big) => {
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < (big ? 1.25 : 2.1))) return;
    const y = heightAt(x, z); if (y < -0.15) return;
    trees.push({ x, z, y, s: big ? 1.45 + rand() * 0.95 : 0.8 + rand() * 0.8, pine: rand() > (big ? 0.42 : 0.55), rot: rand() * 6, big, up: big ? (1.35 + rand() * 0.3) : 0 }); // in the wood the branches start high, so there is a floor to walk on
  };
  for (let i = 0; i < 900 && trees.length < 34; i++) { const a = rand() * 6.283, r = 2.7 + rand() * 4.6; const x = P.wood.x + Math.cos(a) * r, z = P.wood.z + Math.sin(a) * r, d = Math.hypot(x, z); if (d > 23.2 || d < 15.4) continue; if (Math.abs(x * P.wood.z - z * P.wood.x) / Math.hypot(P.wood.x, P.wood.z) < 1.35) continue; /* a way through between the trunks */ tryTree(x, z, true); }
  const wild = (x, z) => near(x, z, P.shore) > 6 && near(x, z, P.marsh) > 6.5 && near(x, z, P.ridge) > 5.5;
  for (let i = 0; i < 1600 && trees.length < 84; i++) { const a = rand() * 6.283, r = 15.6 + rand() * 7, x = Math.cos(a) * r, z = Math.sin(a) * r; if (near(x, z, P.wood) < 7 || !wild(x, z)) continue; if (Math.sin(a * 5 + 1) + rand() < 0.5) continue; tryTree(x, z, false); }
  for (const t of trees) solids.push({ x: t.x, z: t.z, r: 0.2 * t.s + 0.06 });
  batch(new THREE.CylinderGeometry(0.08, 0.14, 1, 7), std(0xffffff), trees.map((t) => ({ x: t.x, y: t.y + (0.62 + t.up * 0.5) * t.s, z: t.z, sx: t.s, sy: t.s * (1.5 + t.up), ry: t.rot, c: t.big ? 0x57422f : 0x6a4d36 })));
  const round = trees.filter((t) => !t.pine), pine = trees.filter((t) => t.pine), greens = [0x4f8049, 0x5b8c50, 0x47754a, 0x6a9455];
  const blob = new THREE.IcosahedronGeometry(0.62, 2);
  batch(blob, std(0xffffff), round.flatMap((t0) => { const c = pick(greens), t = { ...t0, y: t0.y + t0.up * t0.s }; return [{ x: t.x, y: t.y + 1.5 * t.s, z: t.z, sx: t.s * 1.05, sy: t.s * 0.9, c }, { x: t.x + Math.cos(t.rot) * 0.36 * t.s, y: t.y + 1.22 * t.s, z: t.z + Math.sin(t.rot) * 0.36 * t.s, sx: t.s * 0.75, c }, { x: t.x - Math.sin(t.rot) * 0.34 * t.s, y: t.y + 1.34 * t.s, z: t.z - Math.cos(t.rot) * 0.34 * t.s, sx: t.s * 0.7, c }]; }));
  batch(new THREE.ConeGeometry(0.55, 0.95, 9), std(0xffffff), pine.flatMap((t) => { const c = pick([0x346a4b, 0x3b7452, 0x2f5f47]); return [0, 1, 2].map((k) => ({ x: t.x, y: t.y + (1.15 + t.up + k * 0.5) * t.s, z: t.z, sx: t.s * (1 - k * 0.24), sy: t.s * (1 - k * 0.1), ry: t.rot + k, c })); }));

  // ---- the floor of the wood: ferns, dead leaves, a fallen trunk, bracket fungus ----
  const leafG = new THREE.CircleGeometry(0.09, 5); leafG.rotateX(-Math.PI / 2);
  batch(leafG, std(0xffffff, { side: THREE.DoubleSide }), ring(420, P.wood, 0.3, 6.6, (x, z, y) => ({ x, y: y + 0.03 + rand() * 0.03, z, sx: 0.7 + rand() * 1.1, rx: (rand() - 0.5) * 0.7, ry: rand() * 6, c: pick([0x8a5a34, 0x9c6b3a, 0x6f4a2e, 0xa9803f]) })));
  const frond = new THREE.ConeGeometry(0.09, 0.75, 4); frond.scale(1, 1, 0.25); frond.translate(0, 0.37, 0);
  batch(frond, std(0x5c8a4a), ring(34, P.wood, 1.4, 6.6, (x, z, y) => Array.from({ length: 7 }, (_, k) => ({ x, y, z, sx: 1, sy: 0.7 + rand() * 0.5, yx: true, rx: 0.95, ry: (k / 7) * 6.283 + rand() * 0.4, rz: 0 }))));
  {
    const g = new THREE.Group(), bark = std(0x5d4633), x = P.wood.x + 1.9, z = P.wood.z + 1.2; g.position.set(x, heightAt(x, z) + 0.2, z); g.rotation.y = 0.7;
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 2.6, 10), bark); t.rotation.z = Math.PI / 2; g.add(t);
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.05, 10), std(i % 2 ? 0xd9b98a : 0xc79a5e)); f.position.set(-0.9 + i * 0.42, 0.06 + (i % 2) * 0.1, 0.27); g.add(f); }
    scene.add(g); solids.push({ x, z, r: 0.5 });
  }

  // ---- stones: the shore, the ridge, and here and there between ----
  const stoneG = new THREE.DodecahedronGeometry(0.4, 0), pebG = new THREE.IcosahedronGeometry(0.16, 1);
  const greys = [0x8d8c88, 0x9b9993, 0x77787a, 0xa8a39a, 0x6d6f73];
  batch(pebG, std(0xffffff), ring(620, { x: P.shore.x + 1.2, z: P.shore.z }, 0.2, 6.2, (x, z, y) => (Math.hypot(x, z) < 18.6 + rand() * 1.8 ? null : { x, y: y + 0.03, z, sx: 0.5 + rand() * rand() * 1.9, sy: 0.35 + rand() * 0.35, sz: 0.5 + rand() * 1.0, ry: rand() * 6, c: pick([...greys, 0xc4bcae, 0x54565b]) })));
  const boulders = [];
  const rock = (x, z, k, c, lift = 0.12) => { boulders.push({ x, y: heightAt(x, z) + lift * k, z, sx: k * (1 + rand() * 0.5), sy: k * (0.7 + rand() * 0.6), sz: k, rx: rand() * 0.6, ry: rand() * 6, rz: rand() * 0.5, c }); if (k > 0.5) solids.push({ x, z, r: 0.45 * k }); };
  for (const [dx, dz, k] of [[2.4, -3.2, 1.7], [3.1, -2.2, 1.1], [2.2, 4.2, 1.5], [1.2, 5.0, 0.9], [-2.2, -4.0, 0.8]]) rock(P.shore.x + dx, P.shore.z + dz, k, pick(greys));
  for (let i = 0; i < 46; i++) { const a = rand() * 6.283, r = 2.0 + rand() * 3.6, x = P.ridge.x + Math.cos(a) * r, z = P.ridge.z - 0.6 + Math.sin(a) * r, h = heightAt(x, z); if (Math.hypot(x, z) > 24 || Math.hypot(x, z) < 15.2) continue; rock(x, z, 0.4 + rand() * rand() * 1.7, h > 2.3 && h < 2.65 ? 0xe9e5da : h > 1.45 && h < 1.8 ? 0xa35a3c : pick(greys)); }
  for (let i = 0; i < 40; i++) { const a = rand() * 6.283, r = 15.8 + rand() * 7.4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (wild(x, z)) rock(x, z, 0.35 + rand() * rand() * 1.3, pick(greys)); }
  batch(stoneG, std(0xffffff, { flatShading: true }), boulders);
  // slate: thin sheets all leaning one way where the bed of it breaks the surface, with split pieces lying below
  {
    const sheet = new THREE.CylinderGeometry(0.62, 0.7, 0.055, 5), cs = [0x4d5560, 0x5b6470, 0x454c57, 0x666e7a, 0x505a61], list = [];
    for (let i = 0; i < 5; i++) {
      const a = 2.2 + i * 1.15, x0 = P.ridge.x + Math.cos(a) * 2.0, z0 = P.ridge.z + Math.sin(a) * 2.0, lean = 0.95 + rand() * 0.2, turn = 0.5 + (rand() - 0.5) * 0.3, n = 9 + Math.floor(rand() * 4), nx = Math.cos(turn), nz = -Math.sin(turn);
      for (let k = 0; k < n; k++) { const o = (k - n / 2) * 0.115, side = (rand() - 0.5) * 0.35, x = x0 + nx * o + nz * side, z = z0 + nz * o - nx * side, big = 0.6 + rand() * 0.75 * (1 - Math.abs(k - n / 2) / n); list.push({ x, y: heightAt(x, z) + 0.1 * big, z, sx: big, sy: 0.7 + rand() * 0.8, sz: big * (0.7 + rand() * 0.5), yx: true, ry: turn, rx: (rand() - 0.5) * 0.12, rz: -lean + (rand() - 0.5) * 0.1, c: pick(cs) }); }
      for (let k = 0; k < 7; k++) { const b = rand() * 6.283, r = 0.8 + rand() * 0.8, x = x0 + Math.cos(b) * r, z = z0 + Math.sin(b) * r; list.push({ x, y: heightAt(x, z) + 0.02, z, sx: 0.15 + rand() * 0.25, sy: 0.7, sz: 0.12 + rand() * 0.2, ry: rand() * 6, rx: (rand() - 0.5) * 0.4, rz: (rand() - 0.5) * 0.4, c: pick(cs) }); }
    }
    batch(sheet, std(0xffffff, { flatShading: true, roughness: 0.8 }), list);
  }
  // the ledge under the beach: pale grey rock in thick steps, with old shells in it
  batch(new THREE.BoxGeometry(1, 0.22, 0.9), std(0xffffff), Array.from({ length: 7 }, (_, i) => { const a = -0.75 + i * 0.25, r = 23.1 + (i % 2) * 0.35, x = Math.cos(0.21 + a * 0.3) * r, z = Math.sin(0.21 + a * 0.3) * r; return { x, y: heightAt(x, z) - 0.02 + (i % 3) * 0.05, z, sx: 1.7, sy: 1.3, sz: 2.5 + (i % 3) * 0.3, rx: (i % 2) * 0.05, ry: -0.21 - a * 0.3 + ((i % 3) - 1) * 0.09, c: i % 2 ? 0xc6c3b8 : 0xb6b3a8 }; }));
  batch(new THREE.TorusGeometry(0.07, 0.022, 5, 12), std(0xe2ded2), Array.from({ length: 16 }, (_, i) => { const a = 0.21 + (-0.8 + i * 0.105) * 0.3, r = 22.75 + (i % 3) * 0.3, x = Math.cos(a) * r, z = Math.sin(a) * r; return { x, y: heightAt(x, z) + 0.14 + (i % 3) * 0.05, z, sx: 0.55 + (i % 4) * 0.2, rx: 1.45, rz: i }; }));
  // two pines the wind has bent
  for (const [dx, dz, k] of [[1.6, -2.6, 1], [-1.4, 2.5, 0.8]]) {
    const g = new THREE.Group(), x = P.ridge.x + dx, z = P.ridge.z + dz; g.position.set(x, heightAt(x, z) - 0.05, z); g.scale.setScalar(k);
    const path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.1, 0.6, 0), new THREE.Vector3(0.5, 1.15, 0.05), new THREE.Vector3(1.15, 1.45, 0.1)]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(path, 12, 0.07, 6), std(0x5f4835)));
    for (const [a, b, c, r] of [[0.65, 1.42, 0, 0.36], [1.1, 1.58, 0.1, 0.44], [1.5, 1.5, 0, 0.3]]) { const f = new THREE.Mesh(blob, std(0x3f6d4d)); f.position.set(a, b, c); f.scale.set(r * 2, r * 0.8, r * 1.5); g.add(f); }
    scene.add(g); solids.push({ x, z, r: 0.16 });
  }
  const tuftG = new THREE.IcosahedronGeometry(0.2, 1);
  batch(tuftG, std(0xffffff), ring(70, P.ridge, 1.6, 6.4, (x, z, y) => (Math.hypot(x, z) < 15.4 ? null : { x, y: y + 0.05, z, sx: 0.7 + rand() * 0.8, sy: 0.5 + rand() * 0.4, ry: rand() * 6, c: pick([0x8e6a94, 0x7b5c86, 0x6d7a4c, 0x9a76a0]) })));

  // ---- driftwood and weed along the shore ----
  batch(new THREE.CylinderGeometry(0.05, 0.09, 1, 6), std(0xffffff), ring(13, { x: P.shore.x + 1.4, z: P.shore.z }, 0.9, 4.8, (x, z, y) => (Math.hypot(x, z) < 20 ? null : { x, y: y + 0.09, z, sx: 0.7 + rand() * 1.2, sy: 0.6 + rand() * 1.4, rx: Math.PI / 2 + (rand() - 0.5) * 0.16, ry: 0, rz: rand() * 6, c: pick([0xb8ab98, 0xc7bba8, 0x9f9382]) })));
  batch(leafG, std(0xffffff, { side: THREE.DoubleSide, roughness: 0.45 }), ring(90, { x: P.shore.x + 1.8, z: P.shore.z }, 0.6, 5.6, (x, z, y) => (Math.hypot(x, z) < 21.6 ? null : { x, y: y + 0.07, z, sx: 0.8 + rand(), sz: 2.4 + rand() * 3, ry: rand() * 6, rx: (rand() - 0.5) * 0.08, c: pick([0x4a4a2a, 0x5a4c26, 0x39452c]) })));

  // ---- the marsh: still pools, reeds, bulrushes, tussocks ----
  const poolM = waterMaterial(THREE, { sky, shallow: 0x7d8f78, deep: 0x4b5f55, clear: 0.2, wave: 0.07, foam: 0 });
  for (const p of MARSH_POOLS) { if (Math.hypot(p.x, p.z) > 24) continue; const g = new THREE.RingGeometry(0.001, 1, 48, 7); g.rotateX(-Math.PI / 2); const v = g.attributes.position, d = new Float32Array(v.count);
    for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i), a = Math.atan2(z, x), k = p.r * (1 + 0.13 * Math.sin(a * 3 + p.x) + 0.08 * Math.sin(a * 5 + p.z)); d[i] = (1 - Math.hypot(x, z)) * 0.34; v.setXYZ(i, x * k, 0, z * k); }
    g.setAttribute('depth', new THREE.BufferAttribute(d, 1)); const w = new THREE.Mesh(g, poolM); w.position.set(p.x, heightAt(p.x, p.z) + 0.07, p.z); scene.add(w); }
  const reedG = new THREE.CylinderGeometry(0.012, 0.022, 1, 4); reedG.translate(0, 0.5, 0);
  const reeds = MARSH_POOLS.flatMap((p) => ring(30, p, p.r * 0.85, p.r + 0.55, (x, z, y) => ({ x, y, z, sx: 1, sy: 0.7 + rand() * 0.9, rx: (rand() - 0.5) * 0.24, rz: (rand() - 0.5) * 0.24, c: pick([0x8a9a55, 0x9aa562, 0x748a4c, 0xb3a86a]) })));
  batch(reedG, std(0xffffff), reeds);
  batch(new THREE.CapsuleGeometry(0.035, 0.14, 3, 6), std(0x5b3d27), reeds.filter((_, i) => i % 4 === 0).map((t) => ({ x: t.x + Math.sin(-t.rz) * t.sy, y: t.y + t.sy * 0.98, z: t.z + Math.sin(t.rx) * t.sy, sx: 1 })));
  const blade = new THREE.ConeGeometry(0.035, 0.5, 4); blade.translate(0, 0.25, 0);
  batch(blade, std(0xffffff), ring(56, P.marsh, 0.8, 6.4, (x, z, y) => (MARSH_POOLS.some((p) => near(x, z, p) < p.r) ? null : Array.from({ length: 8 }, (_, k) => { const c = pick([0x7d8f4a, 0x93994f, 0x6b7f45]); return { x: x + Math.cos(k * 0.785) * 0.07, y, z: z + Math.sin(k * 0.785) * 0.07, sx: 1, sy: 0.7 + rand() * 0.7, rx: Math.sin(k * 0.785) * 0.55, rz: -Math.cos(k * 0.785) * 0.55, c }; }))));
  for (const [dx, dz] of [[-0.4, -2.4], [4.3, -0.6]]) { const x = P.marsh.x + dx, z = P.marsh.z + dz, t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.2, 0.8, 7), std(0x6d6255)); t.position.set(x, heightAt(x, z) + 0.36, z); t.rotation.z = 0.14; scene.add(t); solids.push({ x, z, r: 0.22 }); }

  // ---- long grass on the rough ground ----
  const grassG = new THREE.ConeGeometry(0.045, 0.42, 4); grassG.translate(0, 0.2, 0);
  const grass = []; for (let i = 0; i < 2400 && grass.length < 900; i++) { const a = rand() * 6.283, r = Math.sqrt(230 + rand() * 280), x = Math.cos(a) * r, z = Math.sin(a) * r; if (near(x, z, P.wood) < 5.5 || near(x, z, P.shore) < 5.5 || near(x, z, P.ridge) < 4) continue; grass.push({ x, y: heightAt(x, z), z, sx: 1, sy: 0.6 + rand() * 0.9, rx: (rand() - 0.5) * 0.5, rz: (rand() - 0.5) * 0.5, c: pick([0x86a35f, 0x9aab66, 0x779a5b, 0xb0ad70]) }); }
  batch(grassG, std(0xffffff), grass);

  // ---- the sea ----
  const seaM = waterMaterial(THREE, { sky, shallow: 0x9fcfc6, deep: 0x4f8ea0, clear: 0.5, wave: 0.3, scale: 2.4, foam: 0.7 });
  const sea = new THREE.Mesh(waterDisc(THREE, 0, 0, SEA_Y, 21, 95, heightAt, 180, 60), seaM); sea.position.y = SEA_Y; scene.add(sea);
  // slow lines of foam that come in and fade at the edge
  const foam = [0, 1, 2].map((k) => {
    const n = 160, pos = [], idx = []; for (let i = 0; i <= n; i++) { const a = (i / n) * 6.2832, w = 0.12 * Math.sin(a * 9 + k * 2) + 0.09 * Math.sin(a * 23 + k); for (const o of [0, 0.1 + 0.06 * Math.sin(a * 31 + k * 3)]) pos.push(Math.cos(a) * (1 + (w + o) / 24.6), 0, Math.sin(a) * (1 + (w + o) / 24.6)); if (i < n) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const f = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })); f.position.y = SEA_Y + 0.02; scene.add(f); return f;
  });
  // how far in under the trees somebody is, 0 to 1: the view comes down below the branches there
  return { solids, tall: trees.map((t) => ({ x: t.x, z: t.z, r: t.big ? 0.16 * t.s : 0.66 * t.s })), canopy: (x, z) => 1 - ease(3.5, 7.5, near(x, z, P.wood)), update(t) { foam.forEach((f, k) => { const u = (t * 0.07 + k / 3) % 1, r = 26 - 1.7 * u; f.scale.set(r, 1, r); f.material.opacity = 0.5 * Math.sin(u * Math.PI); }); } };
}
