// The bookcase in the reading nook: four open shelves and every book that stands in them, spines out, the cafe's own and his. They can be pointed at one by one. Drawing only. The frog cannot change this file.
import * as THREE from 'three';
import { CAFE } from './life.js?v=20261221zzzzzzzzzzzzt';
import { CASE, BOARDS, TALL, CAFES, wideOf, shelved } from './covers.js?v=20261221zzzzzzzzzzzzt';
import { coverOf } from './openbook.js?v=20261221zzzzzzzzzzzzt';
import { EAVE, roofShut } from './caferoof.js?v=20261221zzzzzzzzzzzzt';
const NZ = CAFE.local(CAFE.nook).z, BACK = CAFE.hw - 0.08, FRONT = CAFE.hw - 0.42, TOP = 1.6, MOST = 170;
const titleOf = (name) => String(name || '').replace(/^a book called /i, '');
const rnd = (s, k) => ([...s].reduce((n, c) => (n * 31 + c.charCodeAt(0) + k * 7) % 9973, 7 + k) % 100) / 100;
export function makeBookcase(scene) {
  const g = new THREE.Group(); g.position.set(CAFE.c.x, 0, CAFE.c.z); g.rotation.y = CAFE.a; scene.add(g);
  const std = (c, r = 0.85) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), wood = std(0x7a5b44), dark = std(0x5a3d2e), inside = std(0x4a3427), body = new THREE.Group(); g.add(body);
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); body.add(b); return b; };
  const deep = BACK - FRONT, mid = (BACK + FRONT) / 2;
  box(0.03, TOP, 2.6, inside, BACK - 0.015, TOP / 2, NZ); for (const s of [-1, 1]) box(deep, TOP, 0.06, wood, mid, TOP / 2, NZ + s * 1.27);
  for (const y of BOARDS) box(deep, 0.035, 2.5, dark, mid, y - 0.0175, NZ); box(deep + 0.04, 0.05, 2.66, wood, mid - 0.01, TOP, NZ);
  // one box for all the covers, one for the pages between them, one for the gold lines on the backs
  const many = (mat, n) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, n); m.count = 0; m.frustumCulled = false; g.add(m); return m; };
  const covers = many(std(0xffffff, 0.7), MOST), pages = many(std(0xe9dfc6, 0.95), MOST), lines = many(new THREE.MeshStandardMaterial({ color: 0xd6b25a, roughness: 0.45, metalness: 0.3 }), MOST * 2);
  covers.setColorAt(0, new THREE.Color(1, 1, 1));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(); let all = [], was = '';
  // cafe: the cafe's own books. out: everything of his that lies about, with the books among it. open: the title of the one he has in front of him, which leaves its place empty
  function sync(cafe, out, open) {
    const his = (out || []).filter(shelved), key = JSON.stringify([(cafe || []).map((b) => [b.title, b.home]), his.map((o) => [o.id, o.x, o.z, o.up]), open]); if (key === was) return; was = key;
    const rows = BOARDS.map(() => []); for (const o of his) { const i = BOARDS.reduce((b, y, k) => (Math.abs(o.up - y) < Math.abs(o.up - BOARDS[b]) ? k : b), 0); rows[i].push({ title: titleOf(o.name), z: CAFE.local(o).z }); }
    all = []; const put = (b, i, z) => { const w = wideOf(b.title); if (b.title !== open && !b.home) all.push({ ...b, i, at: z + w / 2, w: w - 0.003 }); return z + w; };
    rows.forEach((l, i) => { let z = NZ - CASE.half; for (const b of l.sort((a, c) => a.z - c.z)) z = put(b, i, z); });
    { const wide = (cafe || []).reduce((n, b) => n + wideOf(b.title), 0); let z = NZ + CASE.half - Math.min(CAFES, wide); for (const b of cafe || []) z = put(b, 3, z); }
    all = all.slice(0, MOST); let n = 0;
    all.forEach((b, k) => {
      const h = TALL * (0.86 + 0.14 * rnd(b.title, 1)), d = 0.72 * TALL * (0.92 + 0.08 * rnd(b.title, 2)), x = FRONT + 0.025 + 0.02 * rnd(b.title, 3) + d / 2, y = BOARDS[b.i] + h / 2, set = (m, j, px, py, w, hh, dd) => m.setMatrixAt(j, M.compose(P.set(px, py, b.at), Q, S.set(dd, hh, w)));
      set(covers, k, x, y, b.w, h, d); covers.setColorAt(k, C.setHex(coverOf(b.title))); set(pages, k, x + 0.012, y + 0.002, b.w * 0.72, h - 0.004, d - 0.004);
      for (const f of [0.14, 0.84]) set(lines, n++, x - d / 2 - 0.001, BOARDS[b.i] + h * f, b.w * 0.8, 0.008, 0.004);
    });
    covers.count = pages.count = all.length; lines.count = n; for (const m of [covers, pages, lines]) m.instanceMatrix.needsUpdate = true; covers.instanceColor.needsUpdate = true; covers.computeBoundingSphere();
  }
  // what of it is pointed at: one of the books, or else the bookcase. Only from the front, and not from far off, where a tap is meant for the cafe
  const V = new THREE.Vector3();
  function hit(ray) {
    const o = g.worldToLocal(V.copy(ray.ray.origin)); if (o.x > FRONT || (o.y > EAVE && roofShut())) return null;
    const b = covers.count ? ray.intersectObject(covers)[0] : null, c = ray.intersectObject(body, true)[0], near = b && (!c || b.distance < c.distance + 0.02) ? b : c; if (!near || near.distance > 14) return null;
    return { who: near === b ? `book:${all[b.instanceId].title}` : 'case:books', d: near.distance };
  }
  return { sync, hit, group: g, standing: () => all };
}
