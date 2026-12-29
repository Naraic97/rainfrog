// The burrow, his home: a turf mound with an arched mouth, hollow inside. From outside it is a hill with a door. When he goes in, the top
// melts away so his room can be seen: a packed earth floor and an earth ledge round the back wall, dug out of the mound itself. Nothing else is put in here: whatever stands in it, he brought or made.
import { pictureFlat, artSig } from './art.js?v=20261221zzzzzzzzzzzzt';
import { HOME } from './life.js?v=20261221zzzzzzzzzzzzt';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { makeRoofDamp } from './roofdamp.js?v=20261221zzzzzzzzzzzzt';

// where on the wall there is room for a picture: the angle round from the back, and how high. The first ones are where they always were, then on round toward the door, then a row above
export const WALL_AT = [[0, 1.1], [0.45, 1.1], [-0.45, 1.1], [0.9, 1.1], [-0.9, 1.1], [1.35, 1.1], [-1.35, 1.1], [1.8, 1.1], [-1.8, 1.1], [0.3, 1.78], [-0.3, 1.78], [0.9, 1.78], [-0.9, 1.78], [1.5, 1.78], [-1.5, 1.78], [2.25, 1.1], [-2.25, 1.1]];
// how far out the wall is, this high up. Above the ledge there is room left for the pictures that hang there
const wallAt = (y) => Math.pow(Math.cos(Math.asin(Math.min(0.99, Math.max(0, y) / 2.36))), 0.8) * (HOME.r - 0.19) - (y > 0.64 ? 0.13 : 0.03);
const LEDGE_IN = HOME.r - 0.78, LEDGE_OUT = HOME.r - 0.24, LEDGE_HEIGHT = 0.42, LEDGE_TOP = LEDGE_HEIGHT + 0.05, EDGE = HOME.r - 0.83; // how deep a thing on the ledge may be, and where the ledge begins for what stands on the floor
// What stands on the ledge or the floor of his home is moved in until it is clear of the wall, made a little smaller if it is deeper than the ledge, and moved along if it stands in
// what is next to it. Only on the page, and only by a hand's breadth: where he put it stays as it was
export function settleIn(THREE, groups) {
  const base = heightAt(HOME.x, HOME.z) + HOME.lift, v = new THREE.Vector3(), m4 = new THREE.Matrix4(), on = [], piles = new Map(), back = Math.atan2(HOME.ox, HOME.oz), turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  for (const g of [...groups].sort((a, b) => (b.userData.holder || 0) - (a.userData.holder || 0))) { // what other things are kept in goes at the bottom
    const p = g.position; if (Math.hypot(p.x - HOME.x, p.z - HOME.z) > HOME.r - 0.2 || p.y < base - 0.1) continue;
    if (!g.userData.put) {
      const r = Math.hypot(p.x - HOME.x, p.z - HOME.z), a = Math.atan2(p.x - HOME.x, p.z - HOME.z), up = p.y - base > 0.3; if (r < 0.9) { g.userData.put = { free: true }; continue; }
      const shape = () => { let over = -9, r0 = 9, r1 = 0, a0 = 0, a1 = 0, y0 = Infinity; g.updateMatrixWorld(true); g.traverse((o) => { const P = o.isMesh && o.geometry.attributes.position; if (P) for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) { if (o.isInstancedMesh) o.getMatrixAt(k, m4); for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i); if (o.isInstancedMesh) v.applyMatrix4(m4); v.applyMatrix4(o.matrixWorld); const x = v.x - HOME.x, z = v.z - HOME.z, d = Math.hypot(x, z), t = turn(Math.atan2(x, z) - a); over = Math.max(over, d - (up ? wallAt(v.y - base) : EDGE)); r0 = Math.min(r0, d); r1 = Math.max(r1, d); a0 = Math.min(a0, t); a1 = Math.max(a1, t); y0 = Math.min(y0, v.y); } } }); return { over, r0, r1, a0, a1, y0 }; };
      if (up) {
        // The render-only clearance adjustment must not pull a ledge object out over the floor.
        // Try its original orientation and a quarter turn (long sticks can lie along the ledge).
        // Fit the whole footprint between the shelf's inner edge and its back, not just its depth.
        const scale = g.scale.clone(), yaw = g.rotation.y, mid = (LEDGE_IN + LEDGE_OUT) / 2, oldY = p.y;
        const radius = (r) => { p.x = HOME.x + Math.sin(a) * r; p.z = HOME.z + Math.cos(a) * r; };
        const at = (angle, f) => {
          g.rotation.y = angle; g.scale.copy(scale).multiplyScalar(f); p.y = oldY; let r = mid; radius(r);
          let s = shape(); if (Number.isFinite(s.y0)) p.y += base + LEDGE_TOP - s.y0;
          s = shape();
          // Prefer the middle of the shelf, but allow a small adjustment within it for wall clearance.
          for (let i = 0; i < 2; i++) {
            const out = Math.max(s.over, s.r1 - (LEDGE_OUT - 0.015)), into = LEDGE_IN + 0.015 - s.r0;
            if (out <= 0 && into <= 0) break;
            if (out > 0 && into > 0) break;
            r += out > 0 ? -out - 0.003 : into + 0.003; radius(r); s = shape();
          }
          return { ...s, r };
        };
        const fits = (s) => s.r0 >= LEDGE_IN + 0.015 && s.r1 <= LEDGE_OUT - 0.015 && s.over <= 0;
        let best = null;
        for (const angle of [yaw, yaw + Math.PI / 2]) {
          let lo = 0, hi = 1;
          if (fits(at(angle, 1))) lo = 1;
          else for (let i = 0; i < 9; i++) { const f = (lo + hi) / 2; if (fits(at(angle, f))) lo = f; else hi = f; }
          if (!best || lo > best.f) best = { angle, f: lo };
          if (lo === 1) break;
        }
        const f = Math.max(1 / 512, best.f), s = at(best.angle, f);
        g.userData.fit = f;
        g.userData.put = { r: s.r, y: p.y, a, up, yaw: best.angle, a0: s.a0, a1: s.a1 };
      } else {
        const s = shape(), to = r - Math.max(0, Math.min(0.45, s.over));
        g.userData.put = { r: to, y: p.y, a, up, yaw: g.rotation.y, a0: s.a0 * (r / to), a1: s.a1 * (r / to) };
      }
    }
    const heap = g.userData.pile, first = heap && !piles.has(heap);
    if (!g.userData.put.free) (g.userData.pile && piles.has(g.userData.pile) ? piles.get(g.userData.pile) : on).push({ g, ...g.userData.put, at: turn(g.userData.put.a - back) }); if (first && !g.userData.put.free) piles.set(heap, []);
  }
  for (const up of [true, false]) {
    const row = on.filter((o) => o.up === up).sort((a, b) => a.at - b.at);
    for (let n = 0; n < 12; n++) for (let i = 1; i < row.length; i++) { const p = row[i - 1], q = row[i], over = p.at + p.a1 + 0.03 - (q.at + q.a0); if (over > 0) { p.at -= over / 2; q.at += over / 2; } if (up) for (const o of [p, q]) o.at = Math.max(-2.05 - o.a0, Math.min(2.05 - o.a1, o.at)); }
    for (const o of row) { const a = o.at + back, set = (q) => { q.g.position.x = HOME.x + Math.sin(a) * q.r; q.g.position.z = HOME.z + Math.cos(a) * q.r; q.g.rotation.y = q.yaw + turn(a - q.a); }; set(o); const more = o.g.userData.pile && piles.get(o.g.userData.pile); if (!more) continue;
      // the rest of the pile lies on top of it, each a little askew
      o.g.position.y = o.y; let y = o.y; const high = (g) => { g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g); return Number.isFinite(b.max.y) ? b.max.y - b.min.y : 0; }; let under = high(o.g);
      more.forEach((q, n) => { set(q); q.g.rotation.y += (n % 2 ? -1 : 1) * (0.06 + 0.03 * n); y = Math.min(o.y + 0.45, y + under * 0.75); q.g.position.y = y + (q.y - o.y); under = high(q.g); }); }
  }
}
export function makeHome(THREE, scene) {
  const std = (c, r = 0.95, x = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...x });
  const g = new THREE.Group(), base = heightAt(HOME.x, HOME.z) + HOME.lift;
  g.position.set(HOME.x, base, HOME.z); g.rotation.y = Math.atan2(-HOME.ox, -HOME.oz); // local +z is the way out, toward the middle of the island
  scene.add(g);
  let seed = 41; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const R = HOME.r, H = 2.55, DOOR = 0.4, DH = 1.85;
  const lump = (a, u) => 1 + 0.035 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 9 + u * 7) + 0.025 * Math.cos(u * 11 + a * 3);
  const inDoor = (a, y) => Math.abs(a) < DOOR && y < DH * Math.sqrt(1 - (a / DOOR) ** 2);
  // the shell: a dome with the mouth cut out of it. a = 0 is the door.
  function shell(r, h, color) {
    const NA = 96, NU = 26, pos = [], col = [], idx = [], c = new THREE.Color();
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NA; j++) {
      const u = i / NU, a = (j / NA) * Math.PI * 2 - Math.PI, th = u * Math.PI / 2, k = lump(a, u), y = Math.sin(th) * h * (i === NU ? 1 : k), rr = Math.pow(Math.cos(th), 0.8) * r * k;
      pos.push(Math.sin(a) * rr, y, Math.cos(a) * rr); color(c, a, u, y); col.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) {
      const a = ((j + 0.5) / NA) * Math.PI * 2 - Math.PI, y = Math.sin(((i + 0.5) / NU) * Math.PI / 2) * h;
      if (inDoor(a, y)) continue;
      const p = i * (NA + 1) + j, q = p + NA + 1; idx.push(p, p + 1, q, p + 1, q + 1, q);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  }
  const turf = new THREE.Color(0x7f9f5e), turf2 = new THREE.Color(0x6b8d50), earth = new THREE.Color(0x7b6a54), dark = new THREE.Color(0x4a3b2e), warm = new THREE.Color(0x8a6b4f);
  const roof = new THREE.Group(); g.add(roof);
  const outMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true });
  const inMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.BackSide, transparent: true });
  roof.add(new THREE.Mesh(shell(R, H, (c, a, u) => { const n = 0.5 + 0.5 * Math.sin(a * 13 + u * 17); c.copy(turf).lerp(turf2, n).lerp(earth, Math.max(0, 0.75 - u * 4.5 + 0.2 * n) + (Math.abs(a) < DOOR * 1.35 && u < 0.62 ? 0.45 : 0)); }), outMat));
  roof.add(new THREE.Mesh(shell(R - 0.16, H - 0.16, (c, a, u) => c.copy(warm).lerp(dark, 0.25 + 0.5 * u)), inMat));
  const roofMats = [outMat, inMat];
  // grass and a few small flowers on top
  const blade = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.24, 4), std(0x6f9a55, 1, { transparent: true }), 90), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const petal = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 8, 6), std(0xf3ecd8, 0.8, { transparent: true }), 14);
  const onTop = (u) => { const a = rnd() * 6.28 - 3.14, th = u * Math.PI / 2, k = lump(a, u), rr = Math.pow(Math.cos(th), 0.8) * R * k; return [new THREE.Vector3(Math.sin(a) * rr, Math.sin(th) * H * k, Math.cos(a) * rr), a]; };
  for (let i = 0; i < 90; i++) { const [p, a] = onTop(0.45 + rnd() * 0.5); q.setFromEuler(e.set((rnd() - 0.5) * 0.7 + 0.3 * Math.cos(a), rnd() * 6, -0.3 * Math.sin(a))); m4.compose(p.setY(p.y + 0.07), q, new THREE.Vector3(1, 0.7 + rnd() * 0.8, 1)); blade.setMatrixAt(i, m4); }
  for (let i = 0; i < 14; i++) { const [p] = onTop(0.4 + rnd() * 0.45); m4.compose(p.setY(p.y + 0.08), q.identity(), new THREE.Vector3(1, 0.7, 1)); petal.setMatrixAt(i, m4); }
  roof.add(blade, petal); roofMats.push(blade.material, petal.material);

  // the mouth: an arch of old roots, with stones at its feet. It stays when the roof goes.
  const arch = []; for (let i = 0; i <= 16; i++) { const a = -DOOR * 1.02 + (i / 16) * DOOR * 2.04, y = DH * 1.02 * Math.sqrt(Math.max(0, 1 - (a / (DOOR * 1.02)) ** 2)), th = Math.asin(Math.min(0.99, y / H)), rr = Math.pow(Math.cos(th), 0.8) * R + 0.04; arch.push(new THREE.Vector3(Math.sin(a) * rr, y, Math.cos(a) * rr)); }
  const root = std(0x6d5138); roofMats.push(root); root.transparent = true;
  for (let k = 0; k < 3; k++) { const pts = arch.map((p, i) => new THREE.Vector3(p.x + Math.sin(i * 1.1 + k * 2) * 0.05, p.y + Math.cos(i * 1.4 + k * 2) * 0.045, p.z + 0.05 * Math.sin(i * 0.9 + k * 2.1))); roof.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.055 - k * 0.01, 6), root)); }
  const stone = std(0x8f8d83, 0.95, { flatShading: true });
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 - k * 0.04, 0), stone); b.position.set(s * (Math.sin(DOOR) * R + 0.12 + k * 0.16), 0.08, Math.cos(DOOR) * R + 0.02 - k * 0.12); b.rotation.set(k, s, k * 2); g.add(b); }

  // inside: floor, the low foot of the wall and the ledge
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R - 0.18, 48), std(0x8b7257)); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.035; g.add(floor);
  const ring = (r0, r1, h, a0, a1, mat) => { // a curved step of earth from angle a0 to a1 (a = 0 is the door)
    const s = new THREE.Shape(); s.absarc(0, 0, r1, a0 + Math.PI / 2, a1 + Math.PI / 2, false); s.absarc(0, 0, r0, a1 + Math.PI / 2, a0 + Math.PI / 2, true);
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 40 }), mat); m.rotation.x = Math.PI / 2; m.position.y = h + 0.02; return m;
  };
  // the turf bulges in and out, so the foot of the wall is only there once the roof has gone: under it, it would poke through
  const foot = ring(R - 0.24, R - 0.06, 0.62, 0.46, Math.PI * 2 - 0.46, std(0x7d664e)); g.add(foot);
  g.add(ring(LEDGE_IN, LEDGE_OUT, LEDGE_HEIGHT, 1.0, Math.PI * 2 - 1.0, [std(0xa58a68), std(0x72563d)]));
  const glow = new THREE.PointLight(0xffd9a6, 0, 5.5, 1.4); glow.position.set(0, 1.9, 0.2); g.add(glow);

  // the inside of the dome stays when the roof goes, all of it: it is only there from the inside, so whichever way he is looked in on, the near side is open and the far wall goes right up over him
  let dome = null;
  {
    const NA = 180, NU = 40, r = R - 0.19, h = H - 0.19, pos = [], col = [], idx = [], c = new THREE.Color(), low = new THREE.Color(0x9a7a58), high = new THREE.Color(0x6a5240);
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NA; j++) { const a = (j / NA) * Math.PI * 2 - Math.PI, u = i / NU, th = u * Math.PI / 2, rough = 1 + 0.008 * Math.sin(a * 11 + u * 9) + 0.006 * Math.sin(a * 23 - u * 14), rr = Math.pow(Math.cos(th), 0.8) * r * rough; pos.push(Math.sin(a) * rr, Math.sin(th) * h, Math.cos(a) * rr); c.copy(low).lerp(high, u * 0.85 + 0.09 * Math.sin(a * 7 + u * 13)); col.push(c.r, c.g, c.b); }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) { const a = ((j + 0.5) / NA) * Math.PI * 2 - Math.PI, y = Math.sin(((i + 0.5) / NU) * Math.PI / 2) * h; if (inDoor(a, y)) continue; const p = i * (NA + 1) + j, q = p + NA + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    dome = new THREE.Group(); dome.add(new THREE.Mesh(geo, std(0xffffff, 1, { vertexColors: true }))); g.add(dome);
    // the roots round the way out, seen from in here
    const pts = []; for (let i = 0; i <= 24; i++) { const k = -1 + i / 12, a = k * DOOR, y = DH * Math.sqrt(Math.max(0, 1 - k * k)), th = Math.asin(Math.min(0.99, y / h)), rr = Math.pow(Math.cos(th), 0.8) * r - 0.01; pts.push(new THREE.Vector3(Math.sin(a) * rr, y, Math.cos(a) * rr)); }
    const roots = new THREE.Group(); dome.add(roots); const eye = new THREE.Vector3(); dome.children[0].onBeforeRender = (r0, s0, cam) => { eye.setFromMatrixPosition(cam.matrixWorld); g.worldToLocal(eye); roots.visible = eye.z < Math.hypot(eye.x, eye.z) * 0.35; }; // looked in on through the door, they are not in the way
    for (let k = 0; k < 2; k++) roots.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p, i) => new THREE.Vector3(p.x + 0.03 * Math.sin(i * 1.3 + k * 2.4), p.y + 0.03 * Math.cos(i * 1.7 + k * 2), p.z - k * 0.04))), 60, 0.085 - k * 0.03, 6), std(k ? 0x5c4430 : 0x6d5138)));
  }
  const damp = makeRoofDamp(THREE, { out: roof, dome, R, H, lump });
  const walls = new Map();
  function setArt(list) {
    const live = (list || []).filter((a) => a.on === 'wall' && !a.gone);
    for (const [id, x] of walls) if (!live.some((a) => a.id === id && artSig(a) === x.s)) { g.remove(x.m); walls.delete(id); }
    for (const a of live) if (!walls.has(a.id)) {
      const [da, y] = WALL_AT[(a.spot || 0) % WALL_AT.length], an = Math.PI + da, th = Math.asin(y / (H - 0.19)), rr = Math.pow(Math.cos(th), 0.8) * (R - 0.19) - 0.09, m = pictureFlat(THREE, a, 0.88);
      m.position.set(Math.sin(an) * rr, y, Math.cos(an) * rr); m.rotation.order = 'YXZ'; m.rotation.y = an + Math.PI; m.rotation.x = y > 1.3 ? 0.82 : 0.36; g.add(m); walls.set(a.id, { m, s: artSig(a) });
    }
  }
  let see = 1;
  // open: he is inside, so the roof goes; a soft light stands in for the eyes getting used to the dark
  function update(dt, x, z, daylight) {
    damp.update(dt);
    const inside = Math.hypot(x - HOME.x, z - HOME.z) < R - 0.35;
    see += ((inside ? 0 : 1) - see) * (1 - Math.exp(-dt * 3.2));
    const o = see > 0.99 ? 1 : see;
    roof.visible = o > 0.02; foot.visible = see < 0.9; dome.visible = see < 0.9;
    for (const m of roofMats) { m.opacity = o; m.depthWrite = o > 0.95; }
    glow.intensity = (1 - see) * (0.5 + (1 - daylight) * 2.6);
  }
  // his pictures on the wall, where they are, and whether the roof is off so that anything in here can be seen
  const pictures = () => (see > 0.5 ? [] : [...walls].map(([id, w]) => { const v = w.m.getWorldPosition(new THREE.Vector3()); return { id: `art:${id}`, x: v.x, y: v.y, z: v.z, r: 0.42 }; }));
  return { outside: roof, setRoof: damp.set, pictures, get open() { return see < 0.5; }, update, setArt, lookIn: (x, z) => (walls.size && Math.hypot(x - HOME.x, z - HOME.z) < R - 0.35 ? Math.atan2(-HOME.ox, -HOME.oz) + 0.5 : null) };
}
