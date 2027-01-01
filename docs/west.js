// The land behind the high ridge: the open heath with the leaning stone, the lake with its two brooks and the old alder, and the rough ground all along the coast from there round to the wood
// and the marsh. Plain scenery from fixed seeds, given as it lies now (terrain.js has the shape of the ground). The frog cannot change this file.
import { nearestLast, thins } from './thinned.js?v=20261221zzzzzzzzzzzzt';
import { windy } from './breeze.js?v=20261221zzzzzzzzzzzzt';
import { PLACES, LAND } from './life.js?v=20261221zzzzzzzzzzzzt';
import { waterMaterial, withDepth, waterDisc } from './water.js?v=20261221zzzzzzzzzzzzt';
import { inland, narrow, coastInset, NORTH_COVES } from './widen.js?v=20261221zzzzzzzzzzzzt';
import { mountainSurface, drapedRill, coastalShingle, coveHabitat } from './grounddetail.js?v=peakdetail1';
import { strip, runs } from './stream.js?v=20261221zzzzzzzzzzzzt';
import { foliage } from './handmade.js?v=20261221zzzzzzzzzzzzt';
import { leafOn } from './leaves.js?v=20261221zzzzzzzzzzzzt';
import { makePeak, onPeak } from './peak.js?v=20261221zzzzzzzzzzzzt';
import { TREES, pathHere } from './trees.js?v=20261221zzzzzzzzzzzzt';
import { heightAt, streamAt, lakeOut, brookAt, peakWay, BROOKS, RILLS, FALLS, SINK, LAKE, ISLET, HEATH, LEANER, ALDER } from './terrain.js?v=20261221zzzzzzzzzzzzt';
const near = (x, z, p) => Math.hypot(x - p.x, z - p.z), ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// the thin sandy ways over the heath: they come up from under the ridge, meet by the leaning stone and go on toward the sea and down to the brook
const WAYS = [[[-26.8, -4.4], [-31.4, -5], [HEATH.x, HEATH.z], [-38.7, -7.2], [-39.9, -10]], [[HEATH.x, HEATH.z], [-37.3, -1.6], [-35.5, 0.8], [-35.2, 3.6]], [[-38.7, -7.2], [-35.9, -9.4], [-33.1, -11]]];
export function heathWay(x, z) { let d = 9; for (const W of WAYS) for (let i = 0; i < W.length - 1; i++) { const [ax, az] = W[i], [bx, bz] = W[i + 1], dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * u, z - az - dz * u)); } return d + 0.12 * Math.sin(x * 2.3 + z * 1.9); }
const heathy = (x, z) => 1 - ease(4.6, 7.6, Math.hypot(x - HEATH.x, (z - HEATH.z) * 0.74) + 0.4 * Math.sin(x * 1.3 + z * 0.7));
// the colour of the ground there (multiplies the grass green)
export function westTint(c, x, z) {
  const shingle=coastalShingle(x,z);
  if (shingle) {const n=Math.sin(x*3.3+z*2.7)*Math.sin(z*4.3)*0.06;c.r+=(1.28+n-c.r)*shingle*.88;c.g+=(1.08+n-c.g)*shingle*.88;c.b+=(0.94+n-c.b)*shingle*.88;}
  if (x > -16) return; const mix = (r, g, b, k) => { c.r += (r - c.r) * k; c.g += (g - c.g) * k; c.b += (b - c.b) * k; }, spot = 0.25 * (Math.sin(x * 3.1 + z * 1.7) + Math.sin(x * 1.3 - z * 2.9));
  const k = heathy(x, z); if (k > 0) { mix(0.98, 0.74, 0.86, 0.72 * k); mix(1.5, 1.16, 1.12, 0.85 * k * (1 - ease(0.22, 0.62, heathWay(x, z)))); }
  const o = lakeOut(x, z); if (o < 2.4) { mix(1.12, 0.98, 0.92, 0.8 * (1 - ease(0.2, 1.5, o + spot * 0.5))); if (o < 0) mix(0.8, 0.86, 0.84, 0.7 * ease(0, -2, o)); if (near(x, z, ISLET) < ISLET.r) mix(0.94, 1.02, 0.84, 0.8); }
  const b = brookAt(x, z).d; if (b < 1.4) mix(b < 0.55 ? 0.92 : 0.8, b < 0.55 ? 0.8 : 0.9, b < 0.55 ? 0.8 : 0.62, 0.8 * Math.min(1, (1.4 - b) / 0.8));
}

export function makeWest(THREE, { scene, sky, batch, std, lies, mark, standing, stoneG, grassG, blade, reedG }) {
  let a0 = 60607; const rand = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, pick = (l) => l[Math.floor(rand() * l.length)], solids = [], leaves = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  const at = (x, z, o) => ({ x, y: heightAt(x, z), z, ...o }), dry = (x, z, m = 0.3) => lakeOut(x, z) > m && brookAt(x, z).d > 0.75 && streamAt(x, z).d > 0.9;
  const some = (n, tries, f) => { const out = []; for (let i = 0; i < tries && out.length < n; i++) { const t = f(); if (t) out.push(t); } return out; };
  // ---- the heath ----
  const inHeath = () => { const a = rand() * 6.283, r = Math.sqrt(rand()) * 7.4; return [HEATH.x + Math.cos(a) * r, HEATH.z + (Math.sin(a) * r) / 0.74]; }, bare = (x, z, m) => heathWay(x, z) < m || near(x, z, HEATH) < 1.5 || near(x, z, LEANER) < 2.5 || inland(x, z) < 2.2 || brookAt(x, z).d < 0.9;
  const cushion = foliage(THREE, 0.3, 3), sprig = new THREE.ConeGeometry(0.035, 0.2, 4); sprig.translate(0, 0.1, 0);
  const heather = nearestLast('heath', some(560, 3000, () => { const [x, z] = inHeath(); if (rand() > heathy(x, z) * 1.15 || bare(x, z, 0.5)) return null; const k = 0.55 + rand() * 0.75; return at(x, z, { sx: k, sy: k * (0.5 + rand() * 0.3), sz: k * (0.8 + rand() * 0.4), ry: rand() * 6, c: pick([0x8f6d94, 0x7f5f86, 0x9a7a9c, 0x75586f, 0x86685e, 0x74804f, 0x6d7a4c]) }); }));
  mark('heather', 0.16, 0.24, heather, true); thins(batch(cushion, windy(std(0xffffff), { flutter: 0.01 }), heather, true), 'heath', 'flowers', 1, standing('heather', heather));
  batch(sprig, std(0xffffff), heather.filter((t) => t.c !== 0x74804f && t.c !== 0x6d7a4c).flatMap((t) => Array.from({ length: 4 }, () => { const a = rand() * 6.283, r = 0.2 * t.sx * rand(); return { x: t.x + Math.cos(a) * r, y: t.y + 0.15 * t.sy, z: t.z + Math.sin(a) * r, sx: 0.8, sy: 0.7 + rand() * 0.6, rx: (rand() - 0.5) * 0.7, rz: (rand() - 0.5) * 0.7, c: pick([0xa584aa, 0xb394b4, 0x967399]) }; })), true);
  // low wiry bushes with small dark berries, nearest to where he stands to eat
  const wiry = nearestLast('heath', some(40, 900, () => { const a = rand() * 6.283, r = 1.3 + rand() * 4.4, x = HEATH.x + Math.cos(a) * r, z = HEATH.z + Math.sin(a) * r; return bare(x, z, 0.42) && near(x, z, HEATH) > 1.5 ? null : near(x, z, LEANER) < 2.4 ? null : at(x, z, { sx: 0.75 + rand() * 0.35, sy: 0.5 + rand() * 0.2, ry: rand() * 6, c: pick([0x4f6d3c, 0x587843, 0x476336, 0x7a4f3c]) }); }));
  mark('bilberry', 0.18, 0.26, wiry, true); batch(cushion, windy(std(0xffffff), { flutter: 0.012 }), wiry, true);
  const berries = wiry.flatMap((t) => Array.from({ length: 6 }, () => { const a = rand() * 6.283, e = 0.25 + rand() * 0.9, R = 0.29; return { x: t.x + Math.cos(a) * Math.cos(e) * R * t.sx, y: t.y + Math.sin(e) * R * t.sy + 0.03, z: t.z + Math.sin(a) * Math.cos(e) * R * t.sx, sx: 0.8 + rand() * 0.5, c: pick([0x2b2a4d, 0x35345f, 0x232243]) }; }));
  thins(batch(new THREE.SphereGeometry(0.026, 8, 6), std(0xffffff, { roughness: 0.55 }), berries, true), 'heath', 'berries', 6);
  // the leaning stone: a great slab with its back edge on the ground, held up in front by another, and the dry hollow under it. One goes in from the front
  {
    const g = new THREE.Group(), rough = (w, h, d, s) => { const q = new THREE.BoxGeometry(w, h, d, 9, 5, 8), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 3.1 + s) * Math.cos(z * 2.7 + s) * 0.5 + Math.sin(x * 7 + y * 5 + z * 6 + s) * 0.3, e = 1 - 0.13 * Math.abs((2 * x) / w) ** 3 * Math.abs((2 * z) / d) ** 3; p.setXYZ(i, x * e + 0.04 * n, y * (1 + 0.16 * n), z * e + 0.05 * n); } q.computeVertexNormals(); return q; };
    const y0 = heightAt(LEANER.x, LEANER.z), slab = new THREE.Mesh(rough(3.3, 0.42, 2.5, 1), std(0x8c8a84)), post = new THREE.Mesh(rough(0.62, 1.5, 0.66, 4), std(0x7f7d79)), foot = new THREE.Mesh(rough(0.7, 0.55, 0.8, 7), std(0x86837b));
    slab.position.set(0, 0.88, -0.32); slab.rotation.x = -0.52; slab.rotation.z = 0.05; post.position.set(-1.28, 0.62, 0.55); post.rotation.z = -0.06; foot.position.set(1.42, 0.2, 0.62); foot.rotation.y = 0.5;
    const pad = new THREE.Mesh(foliage(THREE, 0.5, 3), std(0x74804f)); pad.position.set(0.8, 1.16, -0.2); pad.scale.set(1.2, 0.22, 0.8); pad.rotation.x = -0.52; for (const m of [slab, post, foot]) { m.castShadow = m.receiveShadow = true; }
    g.add(slab, post, foot, pad); g.position.set(LEANER.x, y0, LEANER.z); g.rotation.y = 0.55; scene.add(g);
    const c = Math.cos(0.55), s = Math.sin(0.55), W = (x, z) => ({ x: LEANER.x + x * c + z * s, z: LEANER.z - x * s + z * c }); for (const [x, z, r] of [[-1.2, -1.2, 0.36], [-0.4, -1.3, 0.36], [0.4, -1.3, 0.36], [1.2, -1.2, 0.36], [-1.28, 0.5, 0.3], [1.42, 0.62, 0.34]]) solids.push({ ...W(x, z), r });
    lies('leaningstone', 'heath', 0.8, 0.9, [{ ...g.position, x: LEANER.x, z: LEANER.z, y: y0 + 0.6 }], 1, false, true);
  }

  // ---- the lake ----
  const lakeM = waterMaterial(THREE, { sky, shallow: 0x86bdb0, deep: 0x1f5a6e, clear: 0.62, wave: 0.12, scale: 1.5, foam: 0.12, ice: 'lake', far: LAKE.deep });
  { const g = new THREE.RingGeometry(0.001, 1, 120, 30), p = g.attributes.position; g.rotateX(-Math.PI / 2); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.hypot(p.getX(i), p.getZ(i)); let rim = 0.8; while (rim < 1.3 && lakeOut(LAKE.x + Math.cos(a) * rim * LAKE.rx, LAKE.z + Math.sin(a) * rim * LAKE.rz) < 0.28) rim += 0.01; p.setXYZ(i, Math.cos(a) * k * rim * LAKE.rx, 0, Math.sin(a) * k * rim * LAKE.rz); } g.computeVertexNormals();
    const m = new THREE.Mesh(withDepth(THREE, g, LAKE.x, LAKE.z, LAKE.y, heightAt), lakeM); m.position.set(LAKE.x, LAKE.y, LAKE.z); m.renderOrder = 1; scene.add(m); lies('lakewater', 'lake', 0.02, 2.4, [{ x: LAKE.x + 1.5, y: LAKE.y, z: LAKE.z + 0.4 }], 1, false, true); }
  // round stones in the shallows and along the edge
  const greys = [0x8d8c88, 0x9b9993, 0x77787a, 0xa8a39a, 0xb9ae9c, 0x6d6f73], peb = new THREE.IcosahedronGeometry(0.1, 1), round = (lo, hi) => { const a = rand() * 6.283, k = 0.7 + rand() * 0.6, x = LAKE.x + Math.cos(a) * LAKE.rx * k, z = LAKE.z + Math.sin(a) * LAKE.rz * k, o = lakeOut(x, z); return o > lo && o < hi ? [x, z] : null; };
  const stones = nearestLast('lake', some(330, 4000, () => { const q = round(-0.9, 0.55); return q && at(...q, { sx: 0.5 + rand() * rand() * 1.7, sy: 0.4 + rand() * 0.3, sz: 0.5 + rand() * 0.8, ry: rand() * 6, c: pick(greys) }); })); for (const t of stones) t.y += 0.02; thins(batch(peb, std(0xffffff), stones, true), 'lake', 'stones'); lies('lakestones', 'lake', 0.05, 0.16, stones, 5, false, true);
  // reeds along the west and the north of it, away from where the brooks run and from the open bank
  const reeds = nearestLast('lake', some(150, 5000, () => { const q = round(-0.5, 0.35); if (!q || near(...q, PLACES.lake) < 3 || brookAt(...q).d < 0.8 || Math.sin(Math.atan2(q[1] - LAKE.z, q[0] - LAKE.x) * 3 + 0.8) < 0.1) return null; return at(...q, { sx: 1, sy: 0.9 + rand() * 0.9, rx: (rand() - 0.5) * 0.24, rz: (rand() - 0.5) * 0.24, c: pick([0x8a9a55, 0x9aa562, 0x748a4c, 0xb3a86a]) }); }));
  mark('reeds', 1, 0.09, reeds, true); thins(batch(reedG, windy(std(0xffffff), { hang: 0.34 }), reeds, true), 'lake', 'reeds', 1, standing('reeds', reeds));
  // the islet: grass, a flat stone
  batch(blade, windy(std(0xffffff, { side: THREE.DoubleSide }), { hang: 0.75 }), some(46, 400, () => { const a = rand() * 6.283, r = Math.sqrt(rand()) * ISLET.r * 0.9; return at(ISLET.x + Math.cos(a) * r, ISLET.z + Math.sin(a) * r, { sx: 1, sy: 0.6 + rand() * 0.5, ry: rand() * 6, rx: (rand() - 0.5) * 0.7, rz: (rand() - 0.5) * 0.7, c: pick([0x86a35f, 0x9aab66, 0x779a5b]) }); }), true);
  // the old alder: the bank has gone from under it, and it stands on its roots like a hand on its fingers, with a dry space inside
  {
    const y0 = heightAt(ALDER.x, ALDER.z), g = new THREE.Group(), bark = std(0x5a4c40), top = 1.28, open = Math.atan2(PLACES.lake.z - ALDER.z, PLACES.lake.x - ALDER.x); g.position.set(ALDER.x, y0, ALDER.z);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, top - 0.12, 0), V(0.05, top + 0.7, 0.03), V(-0.12, top + 1.5, 0.12), V(-0.02, top + 2.3, 0.05)]), 14, 0.21, 9), bark)); const knob = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10), bark); knob.position.set(0, top - 0.06, 0); knob.scale.y = 0.62; g.add(knob);
    for (let i = 0; i < 7; i++) { const a = open + 0.95 + (i / 6) * 4.38, R = 1.16 + 0.12 * Math.sin(i * 2.3), c = Math.cos(a), s = Math.sin(a), fx = ALDER.x + c * R, fz = ALDER.z + s * R, dy = heightAt(fx, fz) - y0; g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, top - 0.04, 0), V(c * 0.5, top - 0.08, s * 0.5), V(c * (R - 0.12), top * 0.52 + dy * 0.5, s * (R - 0.12)), V(c * R, dy - 0.12, s * R)]), 14, 0.075 + 0.02 * (i % 3), 7), bark)); solids.push({ x: fx, z: fz, r: 0.12 }); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.5 + 0.25 * (i % 3), h = top + 1.0 + 0.16 * i; g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.05, h, 0.05), V(Math.cos(a) * r * 0.6, h + 0.42, Math.sin(a) * r * 0.6), V(Math.cos(a) * r * 1.25, h + 0.75, Math.sin(a) * r * 1.25)]), 8, 0.045, 5), bark)); }
    const crown = foliage(THREE, 0.62, 4), leaf = windy(std(0x5f7f45), { lean: 0.1, flutter: 0.02 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i < 8 ? 0.72 : 0, m = new THREE.Mesh(crown, leaf); m.position.set(Math.cos(a) * r, top + 1.75 + 0.16 * (i % 4) + (i === 8 ? 0.65 : 0), Math.sin(a) * r); m.scale.set(1, 0.74, 1); m.castShadow = true; leaves.push(m); g.add(m); }
    scene.add(g); lies('oldalder', 'lake', 0.9, 0.7, [{ x: ALDER.x, y: y0 + 1.2, z: ALDER.z }], 1, false, true);
  }

  // ---- the brooks: stones in the bed, and water that never stops, for they come from the high ground and out of the lake ----
  const beds = BROOKS.flatMap((B) => some(130, 400, () => { const k = rand() * (B.length - 1.01), i = Math.floor(k), a = B[i], b = B[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1, o = (rand() - 0.5) * 1.3, x = a.x + (b.x - a.x) * (k - i) - ((b.z - a.z) / L) * o, z = a.z + (b.z - a.z) * (k - i) + ((b.x - a.x) / L) * o; return lakeOut(x, z) < -0.3 ? null : at(x, z, { sx: 0.5 + rand() * rand() * 1.7, sy: 0.4 + rand() * 0.3, sz: 0.5 + rand() * 0.8, ry: rand() * 6, c: pick(greys) }); })); batch(peb, std(0xffffff), beds, true); lies('cobbles', 'lake', 0.05, 0.16, beds, 5, false, true);
  const tex = runs(THREE, rand), brookM = new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: 0.86, roughness: 0.16, metalness: 0.08 });
  BROOKS.forEach((B,n)=>scene.add(strip(THREE,B.map(p=>({x:p.x,y:p.y-.03,z:p.z})),
    i=>.42*(.91+.13*Math.sin(i*.63)+.07*Math.sin(i*1.7))*Math.min(1,.4+i/4)*
      (n===1?1+.23*ease(24,32,B[i].z):n===2?1-.75*ease(B.length-6,B.length-1,i):1),brookM)));
  // ---- off the mountain: thin threads over the rock, the fall where two of them meet, and the pool it drops into ----
  const down = (L, n = 32) => [...L.slice(1).flatMap((b, i) => Array.from({ length: n }, (_, k) => { const a = L[i], u = k / n, x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; return { x, z, y: mountainSurface(x, z) + 0.07 }; })), { ...L.at(-1), y: mountainSurface(L.at(-1).x, L.at(-1).z) + 0.07 }];
  // The tributaries combine before the brink. The final row of the merged
  // ribbon shares the level, width and cross-section of the falling sheet.
  const primary = RILLS[0], fork = RILLS[1], a = primary.at(-2), lip = FALLS.lip;
  const merge = {x:a.x+(lip.x-a.x)*.76,z:a.z+(lip.z-a.z)*.76};
  const dx=FALLS.pool.x-lip.x,dz=FALLS.pool.z-lip.z,run=Math.hypot(dx,dz)||1;
  const sheeting={dx:dx/run,dz:dz/run,half:.13,rows:12};
  const path=down(primary);
  scene.add(drapedRill(THREE,path,i=>.11+.025*Math.sin(i*.21),brookM,mountainSurface,sheeting));
  const tributary=down([...fork.slice(0,-1),merge]);
  scene.add(drapedRill(THREE,tributary,i=>.105*(1-.55*ease(tributary.length-14,tributary.length-1,i)),brookM));
  scene.add(drapedRill(THREE,down(RILLS[2]),i=>.11+.025*Math.sin(i*.21),brookM));
  // (it leaps clear of the rock where the face falls back, and lies over the ribs of it where they stand out)
  // The plunge pool and its outflow must meet at the same water level.
  const drop = down([FALLS.lip, FALLS.pool], 56), y0 = drop[0].y, y1 = BROOKS[2][0].y - 0.03;
  for (let i = 0; i < drop.length; i++) { const u = i / (drop.length - 1); drop[i].y = Math.max(drop[i].y + 0.1 * Math.sin(Math.PI * u), y0 + (y1 - y0) * (0.1*u+0.9*u*u)); }
  drop[0].y = y0; drop.at(-1).y = y1;
  scene.add(strip(THREE, drop, (i) => 0.13 + 0.30 * (i/(drop.length-1)) ** 1.5 + 0.012 * Math.sin(i * 0.3), new THREE.MeshStandardMaterial({ map: tex, color: 0xeaf6fa, emissive: 0x6d8a94, emissiveIntensity: 0.35, transparent: true, opacity: 0.94, roughness: 0.2, side: THREE.DoubleSide })));
  const poolM=waterMaterial(THREE,{sky,shallow:0x9fc4c1,deep:0x527c81,clear:.48,wave:.08,foam:.10,far:.45});
  const pool=new THREE.Mesh(waterDisc(THREE,FALLS.pool.x,FALLS.pool.z,y1,0,1.04,heightAt,40,12),poolM);
  pool.position.set(FALLS.pool.x,y1,FALLS.pool.z); pool.renderOrder=1; scene.add(pool);
  // where it goes under: dark wet stones round a hole in the bed
  const sink = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), std(0x55585a, { flatShading: true }), 7); for (let i = 0; i < 7; i++) { const a = 0.5 + i * 0.75, x = SINK.x + Math.cos(a) * 0.55, z = SINK.z + Math.sin(a) * 0.55, k = 0.17 + 0.05 * Math.sin(i * 2.3); sink.setMatrixAt(i, new THREE.Matrix4().makeScale(k, k * 0.7, k).setPosition(x, heightAt(x, z) + k * 0.2, z)); } scene.add(sink);
  const froth = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xf4fbfd, emissive: 0x8aa4ad, emissiveIntensity: 0.3, roughness: 0.6 }), 26), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.09 * Math.sqrt(i), x = FALLS.pool.x + Math.cos(a) * r, z = FALLS.pool.z - 0.25 + Math.sin(a) * r * 0.55, k = 0.13 - i * 0.003; froth.setMatrixAt(i, M.compose(new THREE.Vector3(x, Math.max(y1, heightAt(x, z)) + 0.03, z), Q, new THREE.Vector3(k, k * 0.6, k))); }
  scene.add(froth);

  // ---- the rough ground along the new coast ----
  const fresh = (x, z) => { const p = narrow(x, z); return Math.hypot(p.x, p.z) > 22.6; }, anywhere = (lo) => { const a = rand() * 6.283, r = Math.sqrt(rand()) * 32.4, x = -5 + Math.cos(a) * r, z = Math.sin(a) * r; return inland(x, z) > lo && !(x > 14 && Math.abs(z) < 19) && fresh(x, z) && dry(x, z) ? [x, z] : null; };
  const tall = batch(grassG, windy(std(0xffffff, { side: THREE.DoubleSide }), { hang: 1.05 }), some(820, 9000, () => { const q = anywhere(1.7); if (!q || heathy(...q) > 0.35 || near(...q, PLACES.wood) < 6 || near(...q, PLACES.lake) < 1.4) return null; return at(...q, { sx: 1, sy: 0.6 + rand() * 0.9, rx: (rand() - 0.5) * 0.5, rz: (rand() - 0.5) * 0.5, c: pick([0x86a35f, 0x9aab66, 0x779a5b, 0xb0ad70]) }); }).filter((t) => !(onPeak(t.x, t.z) && t.y > 1.2)), true); if (tall) tall.userData.grass = true;
  const rocks = some(26, 900, () => { const q = anywhere(1.2); if (!q || near(...q, HEATH) < 3.6 || near(...q, LEANER) < 3.6 || near(...q, PLACES.lake) < 3 || near(...q, ALDER) < 3 || TREES.some((t) => near(...q, t) < 1.9)) return null; const k = 0.35 + rand() * rand() * 1.4; return at(...q, { k, sx: k * (1 + rand() * 0.5), sy: k * (0.7 + rand() * 0.6), sz: k, rx: rand() * 0.4, ry: rand() * 6, rz: rand() * 0.4, c: pick(greys) }); }).filter((t) => !onPeak(t.x, t.z)); const peak = makePeak(THREE, { batch, std, stoneG, grassG }); solids.push(...peak.solids); scene.add(peak.over);
  for (const b of rocks) { b.y += 0.12 * b.k; if (b.k > 0.5) solids.push({ x: b.x, z: b.z, r: 0.45 * b.k }); } batch(stoneG, std(0xffffff, { vertexColors: true }), rocks, true); lies('boulder', 'heath', 0.12, 0.34, rocks, 1, false, true);
  // Coastal pockets lie above high tide, including the low strip at the
  // mountain's foot. Use a finer, jittered grid and a separate random seed.
  // Keep stones small and nonblocking; no new collectible resources yet.
  let shoreSeed=926318;const sr=()=>{shoreSeed=shoreSeed*16807%2147483647;return shoreSeed/2147483647};
  const shoreGrass=[],shoreScrub=[],shoreStones=[];
  const clearCoast=(x,z)=>{const h=heightAt(x,z),d=inland(x,z);return d>.42&&d<10&&h>-.23&&h<2.4&&(!onPeak(x,z)||(h<1.5&&peakWay(x,z).d>1.35))&&dry(x,z)&&heathy(x,z)<.32&&heathWay(x,z)>.85&&pathHere(x,z)>.85&&TREES.every(t=>near(x,z,t)>.85)&&Object.values(PLACES).every(p=>!Number.isFinite(p.x)||near(x,z,p)>1.25);};
  for(let gz=-39;gz<-6;gz+=.67)for(let gx=-47;gx<12;gx+=.67){
    const x=gx+(sr()-.5)*.62,z=gz+(sr()-.5)*.62,coast=inland(x,z),h=heightAt(x,z);
    if(!clearCoast(x,z))continue;
    const slope=Math.max(...[[.25,0],[-.25,0],[0,.25],[0,-.25]].map(([a,b])=>Math.abs(h-heightAt(x+a,z+b))));
    if(slope>.29)continue;
    const shingle=coastalShingle(x,z),habitat=coveHabitat(x,z),patch=.5+.5*Math.sin(x*.75+z*.45)*Math.sin(z*.8);
    if(sr()<Math.min(.94,.24+shingle*.68+patch*.12)*(1-.78*habitat.sand)){
      const count=shingle>.55?3:1;
      for(let k=0;k<count;k++){
        const px=x+(sr()-.5)*.58,pz=z+(sr()-.5)*.58;if(!clearCoast(px,pz))continue;
        const size=.17+sr()*sr()*.43;
        shoreStones.push(at(px,pz,{sx:size*(1+sr()*.4),sy:size*(.35+sr()*.28),sz:size*(.8+sr()*.8),ry:sr()*6,c:[0x8e8c84,0xa4a193,0xb3aa94,0x777a77,0x92988b][Math.floor(sr()*5)]}));
      }
    }
    if(h<-.13||coast<1.25||sr()>(.30+.49*patch)*(1-.78*shingle)*(1-.65*habitat.sand))continue;
    const size=.7+sr()*.85,c=[0x81945c,0xa0a771,0x728651,0xb6ad76][Math.floor(sr()*4)];
    shoreGrass.push(at(x,z,{sx:size,sy:.55+sr()*.7,sz:size,ry:sr()*6,c}));
    if(coast>1.8&&h>-.06&&sr()<.32*(1-shingle))shoreScrub.push(at(x,z,{sx:1.5+sr()*1.8,sy:.55+sr()*.55,sz:1.2+sr()*1.5,ry:sr()*6,c:[0x63784a,0x83915d,0x8a8a65][Math.floor(sr()*3)]}));
  }
  // Worn low slabs on the two arms of the rocky inlet. They sit inside the
  // intertidal band, not on the clear sandy entrance or walking ground.
  const cove=NORTH_COVES[0],ledges=[];
  let rockSeed=72931;const rr=()=>{rockSeed=rockSeed*16807%2147483647;return rockSeed/2147483647;};
  for(const side of [-1,1])for(let i=0;i<20;i++){
    const a=cove.angle+side*(side<0?cove.left:cove.right)*(.58+rr()*.52);
    const d=-.7+rr()*1.2,r=LAND.r-coastInset(a)-d;
    const x=LAND.x+r*Math.cos(a),z=LAND.z+r*Math.sin(a),y=heightAt(x,z);
    if(y>-.13||y<-.83||!dry(x,z))continue;
    const k=.22+rr()*.48;
    ledges.push({x,z,y:y-.015,sx:k*1.35,sy:k*.44,sz:k*.95,ry:-a+rr()*.46,c:[0x777b7b,0x858581,0x9c9890][Math.floor(rr()*3)]});
  }
  batch(stoneG,std(0xffffff,{vertexColors:true}),ledges,true);
  const coastal=batch(grassG,windy(std(0xffffff,{side:THREE.DoubleSide}),{hang:.8}),shoreGrass,true);if(coastal)coastal.userData.grass=true;
  batch(cushion,windy(std(0xffffff),{flutter:.012}),shoreScrub,true);
  batch(stoneG,std(0xffffff,{vertexColors:true}),shoreStones,true);
  return { solids, update(t, now) { tex.offset.y = (t * 0.5) % 1; const on = leafOn('hazel', now); for (let i = 0; i < leaves.length; i++) { leaves[i].visible = on > (i + 0.5) / leaves.length; } } };
}
