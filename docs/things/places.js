// The six places the island's rules know about. Their positions come from life.js, so the frog walks to what it sees.
import { blades, boulder, foliage, layOn, lump } from '../handmade.js?v=20261221zzzzzzzzzzzzh';
import { between } from '../gathering.js?v=20261221zzzzzzzzzzzzh';
import { thinsEach } from '../thinned.js?v=20261221zzzzzzzzzzzzh';
import { PLACES, CAFE } from '../life.js?v=20261221zzzzzzzzzzzzh';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzh';
import { makeCafeRoof } from '../caferoof.js?v=20261221zzzzzzzzzzzzh';

export default function (ctx) {
  const { THREE, scene } = ctx;
  const std = (color, rough = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const out = (p, d) => { const r = Math.hypot(p.x, p.z) || 1; return { x: p.x + (p.x / r) * d, z: p.z + (p.z / r) * d, ox: p.x / r, oz: p.z / r }; };
  const add = (m, x, y, z) => { m.position.set(x, y, z); scene.add(m); return m; };

  // the bug patch: clover and small tufts
  {
    const p = PLACES.bugpatch;
    scene.add(layOn(THREE, p.x, p.z, 1.75, 0x83a868, heightAt, { s: 2 }));
    const tuft = blades(THREE, 0.36, 6, 0.024, 0.09); tuft.translate(0, -0.16, 0);
    const m = std(0x5c8a47); m.side = THREE.DoubleSide;
    for (let i = 0; i < 26; i++) {
      const a = i * 2.399, r = 0.2 + (i % 7) * 0.2;
      const t = new THREE.Mesh(tuft, m);
      t.position.set(p.x + Math.cos(a) * r, heightAt(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r) + 0.15, p.z + Math.sin(a) * r);
      t.rotation.z = Math.sin(i) * 0.3;
      scene.add(t);
    }
  }

  // the puddle itself is drawn with the rest of the moving water (waterfx.js)

  // the hill is part of the ground itself (terrain.js), so whoever goes there walks up it

  // the pond shallows: a muddy bank with reeds and a few flat stepping stones
  {
    const P = PLACES.shallows, y = heightAt(P.x, P.z);
    scene.add(layOn(THREE, P.x, P.z, 1.4, 0x6b5a44, heightAt, { s: 4 })); const down = (dx, dz) => heightAt(P.x + dx, P.z + dz);
    for (let i = 0; i < 14; i++) {
      const a = i * 0.9, r = 1.0 + ((i * 37) % 7) * 0.12, h = 0.7 + ((i * 53) % 5) * 0.14;
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, h, 5), std(0x7f9a4f)), P.x + Math.cos(a) * r, down(Math.cos(a) * r, Math.sin(a) * r) + h / 2 - 0.02, P.z + Math.sin(a) * r);
      if (i % 3 === 0) add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 6), std(0x5b4030)), P.x + Math.cos(a) * r, down(Math.cos(a) * r, Math.sin(a) * r) + h, P.z + Math.sin(a) * r);
    }
    [[-0.3, 0.2], [0.35, -0.1], [0.05, -0.55]].forEach(([dx, dz], i) => { const st = add(new THREE.Mesh(boulder(THREE, 0.25, i + 3), std(0x8a8a84, 0.95, { vertexColors: true })), P.x + dx, down(dx, dz) + 0.03, P.z + dz); st.scale.set(1, 0.36, 0.84); st.rotation.y = i * 1.3; });
  }
  // the old log: moss on top, small toadstools down its side
  {
    const P = PLACES.log, y = heightAt(P.x, P.z);
    const g = new THREE.Group(); g.position.set(P.x, y, P.z); g.rotation.y = 0.5; scene.add(g);
    const put = (geo, mat, x, yy, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, yy, z); g.add(m); return m; };
    put(lump(THREE, 0.34, 1.0, 0.34, { k: 9, amp: 0.045, s: 6, taper: 0.88, w: 26, h: 22, freq: 1.6 }), std(0x6b4a32), 0, 0.3, 0).rotation.z = Math.PI / 2;
    for (const [x, zz, k] of [[-0.62, 0.05, 1.2], [0.12, -0.08, 0.9], [0.68, 0.06, 0.75]]) { const mo = put(foliage(THREE, 0.2, x * 5 + 7), std(0x5f8a45, 1, { vertexColors: true }), x, 0.53, zz); mo.scale.set(1.6 * k, 0.5, 1.15); }
    put(new THREE.CircleGeometry(0.3, 12), std(0xc9a77a), 1.004, 0.3, 0).rotation.y = Math.PI / 2;
    for (const [x, z, k] of [[-0.4, 0.34, 1], [0.4, 0.36, 0.8], [0.9, 0.3, 0.6]]) {
      put(new THREE.CylinderGeometry(0.03, 0.04, 0.14 * k, 6), std(0xe9e2cf), x, 0.07 * k, z);
      put(new THREE.SphereGeometry(0.09 * k, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), std(0xc4573f), x, 0.14 * k, z);
    }
  }
  // the berry bush: a low heap of leafy branches, with red and purple berries in small bunches sitting on the leaves
  {
    const P = PLACES.berrybush, y = heightAt(P.x, P.z);
    let sd = 23; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    const lumps = [[0, 0.5, 0, 0.68], [0.55, 0.36, 0.2, 0.5], [-0.52, 0.38, 0.26, 0.5], [0.1, 0.34, 0.6, 0.48], [-0.2, 0.36, -0.55, 0.52], [0.46, 0.4, -0.42, 0.46], [-0.18, 0.82, 0.1, 0.42]];
    const g = new THREE.Group(); g.position.set(P.x, y, P.z); scene.add(g);
    const heart = std(0x2f5430, 1);
    for (const [x, h, z, r] of lumps) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.94, 2), heart); m.position.set(x, h, z); g.add(m); }
    // a point on the outside of the bush, and which way is out
    const skin = () => { for (let k = 0; k < 40; k++) { const l = lumps[Math.floor(rnd() * lumps.length)], a = rnd() * 6.283, v = rnd() * 1.5 - 0.5, s = Math.sqrt(Math.max(0, 1 - v * v)), n = new THREE.Vector3(Math.cos(a) * s, v, Math.sin(a) * s), p = new THREE.Vector3(l[0], l[1], l[2]).addScaledVector(n, l[3] * 0.95); if (p.y > 0.08 && lumps.every((o) => o === l || Math.hypot(p.x - o[0], p.y - o[1], p.z - o[2]) > o[3] * 0.95)) return { p, n }; } return null; };
    const lg = new THREE.SphereGeometry(0.11, 6, 4), leaves = new THREE.InstancedMesh(lg, std(0xffffff, 0.9), 420), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), spin = new THREE.Quaternion();
    const greens = [0x47753d, 0x3b6636, 0x55864a, 0x6a9a55].map((c) => new THREE.Color(c)); let n = 0;
    for (let i = 0; i < 420; i++) { const o = skin(); if (!o) continue; const t = o.n.clone().add(new THREE.Vector3((rnd() - 0.5) * 0.9, 0.25, (rnd() - 0.5) * 0.9)).normalize(); q.setFromUnitVectors(up, t).multiply(spin.setFromAxisAngle(up, rnd() * 6)); m4.compose(o.p, q, new THREE.Vector3(1.25, 0.22, 0.75).multiplyScalar(0.8 + rnd() * 0.5)); leaves.setMatrixAt(n, m4); leaves.setColorAt(n++, greens[Math.floor(rnd() * 4)]); }
    leaves.count = n; g.add(leaves);
    const red = std(0xb83a4a, 0.4), purple = std(0x5a3a8a, 0.4), bg = new THREE.SphereGeometry(0.05, 10, 8), berries = [];
    for (let i = 0; i < 13; i++) { const o = skin(); if (!o) continue; const mat = i % 3 ? red : purple; for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(bg, mat); b.position.copy(o.p).addScaledVector(o.n, 0.035).add(new THREE.Vector3((rnd() - 0.5) * 0.11, -k * 0.045, (rnd() - 0.5) * 0.11)); g.add(b); berries.push(b); } } thinsEach(berries, 'berrybush', 'berries');
    // while he picks, it does not hide him from whoever looks on
    let thin = 0, was = -1; const mats = [heart, leaves.material, red, purple], mid = { x: P.x, y: y + 0.5, z: P.z };
    ctx.onFrame((t, dt) => { const f = ctx.frog.position, near = Math.hypot(f.x - P.x, f.z - P.z) < 2.6, aim = near && between(ctx.camera.position, { x: f.x, y: f.y + 0.75, z: f.z }, mid, 1.45) ? 1 : 0; thin += (aim - thin) * (1 - Math.exp(-(dt || 0.016) * 5)); const k = thin < 0.02 ? 0 : thin; if (Math.abs(k - was) < 0.004) return; was = k; for (const m of mats) { if (m.transparent !== k > 0) { m.transparent = k > 0; m.needsUpdate = true; } m.opacity = 1 - 0.8 * k; } });
  }

  // the internet cafe: a building he can walk into, with a computer desk at the back and a reading nook along the side
  {
    const g = new THREE.Group();
    g.position.set(CAFE.c.x, 0, CAFE.c.z);
    g.rotation.y = CAFE.a; // front (+z) faces the middle of the island
    const HW = CAFE.hw, HD = CAFE.hd, WALL = 1.0, TOP = 1.95, T = 0.14, DOOR = CAFE.door; // low walls, then glass up to the roof, so you can see him inside
    const put = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    const box = (w, h, d, color, x, y, z, rough) => put(new THREE.BoxGeometry(w, h, d), std(color, rough), x, y, z);
    const plaster = 0xe3d3b4, wood = 0x7a5b44, darkwood = 0x5a3d2e;

    // floor, and walls with a door gap in the front one
    box(2 * HW, 0.06, 2 * HD, 0xb99a72, 0, 0.03, 0);
    box(2 * HW, WALL, T, plaster, 0, WALL / 2, -HD);                          // back
    box(T, WALL, 2 * HD, plaster, -HW, WALL / 2, 0);                          // left
    box(T, WALL, 2 * HD, plaster, HW, WALL / 2, 0);                           // right
    box(HW - DOOR, WALL, T, plaster, -(HW + DOOR) / 2, WALL / 2, HD);         // front, left of the door
    box(HW - DOOR, WALL, T, plaster, (HW + DOOR) / 2, WALL / 2, HD);          // front, right of the door
    for (const s of [-1, 1]) box(HW - DOOR + 0.15, 0.1, 0.1, darkwood, s * ((HW + DOOR) / 2 + 0.075), WALL + 0.05, HD + 0.02); // a ledge along the top of the front, either side of the doorway and never across it
    box(2 * HW + 0.3, 0.1, 0.1, darkwood, 0, WALL + 0.05, -HD - 0.02);
    // posts and beams, and the shingle roof on them (caferoof.js)
    for (const [x, z] of [[-HW, -HD], [HW, -HD], [-HW, HD], [HW, HD], [-DOOR, HD], [DOOR, HD], [-HW, 0], [HW, 0]]) box(0.12, TOP - WALL, 0.12, darkwood, x, (TOP + WALL) / 2, z); // posts
    box(2 * DOOR + 0.2, 0.1, 0.12, darkwood, 0, TOP - 0.05, HD);                // beam over the door
    for (const z of [-HD, HD]) box(2 * HW + 0.2, 0.1, 0.12, darkwood, 0, TOP, z);
    for (const x of [-HW, HW]) box(0.12, 0.1, 2 * HD + 0.2, darkwood, x, TOP, 0);
    makeCafeRoof(THREE, g, darkwood);
    const glass = new THREE.MeshStandardMaterial({ color: 0xbfe0f5, roughness: 0.2, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false });
    // glass above the low walls, all round (the front has the door gap)
    for (const [w, x, z, ry] of [[2 * HW, 0, -HD, 0], [2 * HD, -HW, 0, Math.PI / 2], [2 * HD, HW, 0, Math.PI / 2], [HW - DOOR, -(HW + DOOR) / 2, HD, 0], [HW - DOOR, (HW + DOOR) / 2, HD, 0]]) {
      const pane = put(new THREE.PlaneGeometry(w, TOP - WALL), glass, x, (TOP + WALL) / 2, z); pane.rotation.y = ry;
    }
    // a sloped canopy over the door, striped
    for (let i = 0; i < 8; i++) {
      const a = put(new THREE.BoxGeometry(0.4, 0.05, 0.7), std(i % 2 ? 0xf3ead8 : 0xc4573f), -1.4 + i * 0.4 + 0.2, TOP + 0.02, HD + 0.44);
      a.rotation.x = 0.3;
    }
    // sign
    {
      const c = document.createElement('canvas'); c.width = 256; c.height = 64;
      const x = c.getContext('2d');
      x.fillStyle = '#2b3a4a'; x.fillRect(0, 0, 256, 64);
      x.fillStyle = '#d7f0ff'; x.font = 'bold 34px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('NET CAFE', 128, 34);
      put(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }), 0, 2.55, HD + 0.1);
      put(new THREE.BoxGeometry(1.6, 0.46, 0.04), std(darkwood), 0, 2.55, HD + 0.07);
      for (const x of [-0.6, 0.6]) box(0.06, 0.5, 0.05, darkwood, x, 2.16, HD + 0.03); // it stands on the beam over the door
    }
    // warm light inside, a cool glow at the door
    const lamp = new THREE.PointLight(0xffd9a0, 1.0, 7); lamp.position.set(0, 1.6, 0); g.add(lamp);
    const lamp2 = new THREE.PointLight(0x9fd4ff, 0.5, 4); lamp2.position.set(-1.5, 1.0, -1.2); g.add(lamp2);
    // a chimney up the back wall, and an aerial and a dish on poles from the beam behind
    box(0.34, 3.15, 0.3, 0x8a6a58, 2.2, 1.575, -HD - 0.2); box(0.42, 0.08, 0.38, 0x6f5546, 2.2, 3.17, -HD - 0.2);
    put(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 6), std(0x555555), -2.4, 2.7, -HD - 0.08);
    put(new THREE.CylinderGeometry(0.02, 0.02, 0.75, 6), std(0x555555), -2.0, 2.3, -HD - 0.08);
    const dish = put(new THREE.SphereGeometry(0.28, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xdadada, 0.4), -2.0, 2.68, -HD - 0.04); dish.rotation.x = -1.2;
    // string lights along the front edge
    for (let i = 0; i < 13; i++) {
      const col = [0xffd36b, 0xff9a8a, 0x9fe0b0, 0x9fc4ff][i % 4];
      put(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4 }), -2.9 + i * 0.483, TOP - 0.05 - Math.sin((i / 12) * Math.PI) * 0.12, HD + 0.2);
    }
    // planters by the door and a chalkboard
    for (const x of [-1.7, 1.7]) {
      put(new THREE.CylinderGeometry(0.2, 0.15, 0.28, 12), std(0xb5704f), x, 0.14, HD + 0.35);
      put(new THREE.SphereGeometry(0.22, 10, 8), std(0x5c8a47), x, 0.42, HD + 0.35);
      put(new THREE.SphereGeometry(0.07, 8, 6), std(0xf6a8c0), x + 0.08, 0.6, HD + 0.4);
    }
    {
      const c2 = document.createElement('canvas'); c2.width = 128; c2.height = 160;
      const x2 = c2.getContext('2d');
      x2.fillStyle = '#2d3a33'; x2.fillRect(0, 0, 128, 160);
      x2.fillStyle = '#f1efe6'; x2.font = 'bold 22px sans-serif'; x2.textAlign = 'center';
      x2.fillText('OPEN', 64, 36); x2.font = '15px sans-serif';
      x2.fillText('free wifi', 64, 70); x2.fillText('tea & books', 64, 96); x2.fillText('no croaking', 64, 122);
      put(new THREE.BoxGeometry(0.5, 0.62, 0.04), std(wood), 2.5, 0.4, HD + 0.55);
      const board = put(new THREE.PlaneGeometry(0.45, 0.56), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2) }), 2.5, 0.4, HD + 0.575);
      board.rotation.x = -0.12;
    }
    // little tables with parasols out the front, either side of the path
    for (const side of [-1, 1]) {
      const tx = side * 2.6, tz = HD + 1.3;
      put(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 20), std(0xe9dcc2), tx, 0.62, tz);
      put(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 8), std(0x6b5a48), tx, 0.3, tz);
      put(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), std(0x6b5a48), tx, 0.62, tz);
      put(new THREE.ConeGeometry(0.75, 0.3, 12), std(side < 0 ? 0x4a86a8 : 0xd69a3a), tx, 1.2, tz);
      for (const k of [-1, 1]) put(new THREE.CylinderGeometry(0.17, 0.17, 0.32, 12), std(0x7a5b44), tx + k * 0.6, 0.16, tz + 0.05);
      put(new THREE.CylinderGeometry(0.08, 0.06, 0.1, 10), std(0xf1ece2), tx - 0.1, 0.7, tz + 0.1);
    }

    // ---- inside: the computer desk, back left ----
    const px = CAFE.local(CAFE.pc).x;
    box(1.7, 0.06, 0.62, wood, px, 0.5, -HD + 0.45);
    for (const dx of [-0.78, 0.78]) box(0.06, 0.5, 0.52, darkwood, px + dx, 0.25, -HD + 0.45);
    box(0.5, 0.42, 0.4, 0x3a3f47, px + 0.5, 0.25, -HD + 0.45);                // the tower under the desk
    box(0.14, 0.2, 0.1, 0x2b2f36, px, 0.6, -HD + 0.5);                          // stand
    box(1.0, 0.66, 0.07, 0x2b2f36, px, 0.95, -HD + 0.5);                        // monitor
    box(0.5, 0.025, 0.16, 0xcfd3d8, px, 0.54, -HD + 0.75);                      // keyboard
        const screen = document.createElement('canvas'); screen.width = 256; screen.height = 160;
    const sx = screen.getContext('2d');
    const tex = new THREE.CanvasTexture(screen);
    const wrap = (txt, w, max) => { const out = []; let line = ''; for (const word of String(txt || '').split(' ')) { if (sx.measureText(line + word).width > w && line) { out.push(line.trim()); line = ''; } line += word + ' '; if (out.length >= max) break; } if (out.length < max && line.trim()) out.push(line.trim()); return out; };
    const draw = (b) => {
      sx.fillStyle = '#0f1b2a'; sx.fillRect(0, 0, 256, 160);
      sx.fillStyle = '#1f3550'; sx.fillRect(0, 0, 256, 18);
      sx.fillStyle = '#9fd4ff'; sx.font = '11px monospace'; sx.textAlign = 'left';
      sx.fillText(b && b.url ? b.url.replace(/^https:\/\//, '').slice(0, 38) : b ? `${b.source || 'search'}: ${b.query || ''}` : 'welcome to NET CAFE', 6, 13);
      sx.fillStyle = '#f1efe6'; sx.font = 'bold 15px sans-serif';
      if (!b) { sx.fillStyle = '#7aa7d0'; sx.font = '14px sans-serif'; sx.fillText('what shall we look up?', 14, 80); tex.needsUpdate = true; return; }
      let y = 40;
      for (const l of wrap(b.title || b.query, 236, 2)) { sx.fillText(l, 10, y); y += 19; }
      sx.fillStyle = '#c9d6e4'; sx.font = '12px sans-serif'; y += 4;
      for (const l of wrap(b.extract || b.error || '', 236, 6)) { sx.fillText(l, 10, y); y += 15; }
      tex.needsUpdate = true;
    };

    draw(null);
        window.addEventListener('frog-mind', (e) => { const b = e.detail && e.detail.browsing; draw(b && b.at && !b.reading && Date.now() - b.at < 6 * 3600000 ? b : null); });
    put(new THREE.PlaneGeometry(0.9, 0.56), new THREE.MeshBasicMaterial({ map: tex }), px, 0.95, -HD + 0.5 + 0.04);
    // a stool at the desk, pushed in a little
    put(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), std(0x3f6b8a), px + 0.9, 0.38, -HD + 1.1);
    put(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), std(0x555555), px + 0.9, 0.19, -HD + 1.1);

    // ---- inside: the counter, front left ----
    box(0.6, 0.85, 1.7, wood, -HW + 0.45, 0.43, 1.0);
    box(0.7, 0.05, 1.8, 0xe9dcc2, -HW + 0.45, 0.87, 1.0);
    put(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 12), std(0xb0b6bc, 0.4, { metalness: 0.6 }), -HW + 0.45, 1.0, 0.6);   // the kettle
    for (const z of [1.1, 1.35, 1.6]) put(new THREE.CylinderGeometry(0.06, 0.05, 0.09, 10), std(0xf1ece2), -HW + 0.45, 0.94, z);
    // a big plant in the corner
    put(new THREE.CylinderGeometry(0.28, 0.2, 0.4, 12), std(0xb5704f), -HW + 0.45, 0.2, -1.0);
    put(new THREE.SphereGeometry(0.4, 12, 10), std(0x4f8a47), -HW + 0.45, 0.75, -1.0);

    // ---- inside: the reading nook, along the right wall ----
    const nz = CAFE.local(CAFE.nook).z, nx = CAFE.local(CAFE.nook).x;
    const rug = put(new THREE.CircleGeometry(0.95, 28), std(0xa8493d), nx, 0.07, nz); rug.rotation.x = -Math.PI / 2;
    const rug2 = put(new THREE.CircleGeometry(0.6, 28), std(0xe9c87a), nx, 0.075, nz); rug2.rotation.x = -Math.PI / 2;
    box(0.34, 1.6, 2.6, wood, HW - 0.25, 0.8, nz);                              // the bookcase
    for (const y of [0.4, 0.8, 1.2, 1.55]) box(0.38, 0.04, 2.62, darkwood, HW - 0.25, y, nz);
    const spine = [0xb5493d, 0x3f6b8a, 0xd9a43a, 0x5c8a47, 0x7a4f8a, 0xe9dcc2, 0x2f5d62];
    let n = 0;
    for (const y of [0.6, 1.0, 1.4]) {
      let z = nz - 1.15;
      while (z < nz + 1.15) {
        const w = 0.07 + ((n * 37) % 5) * 0.015, h = 0.26 + ((n * 53) % 4) * 0.035;
        box(0.22, h, w, spine[n % spine.length], HW - 0.4, y - 0.18 + h / 2, z + w / 2, 0.8);
        z += w + 0.012; n += 1;
        if (n % 9 === 0) z += 0.16;
      }
    }
    put(new THREE.CylinderGeometry(0.22, 0.22, 0.34, 14), std(0x4a86a8), nx - 0.1, 0.24, nz + 1.0).scale.set(1, 1, 1);  // a pouf to sit on
    put(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 16), std(wood), nx - 0.35, 0.45, nz - 1.05);                           // a little side table
    put(new THREE.CylinderGeometry(0.03, 0.04, 0.4, 8), std(darkwood), nx - 0.35, 0.22, nz - 1.05);
    put(new THREE.CylinderGeometry(0.07, 0.055, 0.09, 10), std(0xf1ece2), nx - 0.35, 0.51, nz - 1.05);
    put(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6), std(0x555555), HW - 0.55, 0.75, nz + 1.15);                    // a floor lamp
    put(new THREE.ConeGeometry(0.22, 0.28, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffc566, emissiveIntensity: 0.9, side: THREE.DoubleSide }), HW - 0.55, 1.55, nz + 1.15);
    const nookLamp = new THREE.PointLight(0xffd08a, 0.7, 3.5); nookLamp.position.set(HW - 0.9, 1.4, nz + 1.0); g.add(nookLamp);
    scene.add(g);
  }

  // the mailbox
  {
    const o = out(PLACES.mailbox, 0.9);
    const post = add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.0, 10), std(0x6b5a48)), o.x, 0.5, o.z);
    const box = add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.4), std(0xb04a3a, 0.6)), o.x, 1.08, o.z);
    box.rotation.y = Math.atan2(-o.ox, -o.oz);
    const flag = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.12), std(0xf2c14e)), o.x + 0.3, 1.22, o.z);
    flag.rotation.y = box.rotation.y;
  }
}
