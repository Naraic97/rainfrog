// Grass and bushes to fill out the island. Plain scenery: nothing here decides anything.
import { rainCatcherClear } from './raincatcher.js?v=clearbowl1';
import { blades, leafy } from '../handmade.js?v=20261221zzzzzzzzzzzzt';
import { DRAWN as PLACES, CAFE_DRAWN as CAFE } from '../life.js?v=20261221zzzzzzzzzzzzt';
import { wide } from '../widen.js?v=20261221zzzzzzzzzzzzt';
import { drawn, heightAt as groundAt } from '../terrain.js?v=20261221zzzzzzzzzzzzt';
import { addSolids } from '../solid.js?v=20261221zzzzzzzzzzzzt';
import { windy } from '../breeze.js?v=20261221zzzzzzzzzzzzt';
import { lieOn } from '../resting.js?v=20261221zzzzzzzzzzzzt';

const { heightAt, nearWater, underBuilding } = drawn; // the dice are thrown on the first drawing of the island, and what they place is moved to where it is now
export default function (ctx) {
  const { THREE, scene } = ctx;
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spots = Object.values(PLACES).filter((p) => p !== PLACES.antheap);
  const clear = (x, z) => Math.hypot(x, z) > 2.2 && !nearWater(x, z, 0.4) && spots.every((p) => Math.hypot(p.x - x, p.z - z) > 3.2) && Math.hypot(x - CAFE.c.x, z - CAFE.c.z) > 6.2 && Math.hypot(x - CAFE.doorOut.x, z - CAFE.doorOut.z) > 3.2; // nothing grows in the cafe's yard or across its doorstep

  const tuft = blades(THREE, 0.34, 5, 0.022, 0.08); tuft.translate(0, -0.19, 0);
  const grass = new THREE.InstancedMesh(tuft, windy(new THREE.MeshStandardMaterial({ color: 0x7fa86a, roughness: 1, side: THREE.DoubleSide }), { hang: 1.6 }), 560);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  let n = 0;
  while (n < 560) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 16.4;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z)) continue;
    const s = 0.6 + rand() * 0.7;
    e.set((rand() - 0.5) * 0.3, rand() * 6, (rand() - 0.5) * 0.3);
    q.setFromEuler(e);
    const at = wide(x, z); m.compose(pos.set(at.x, heightAt(x, z) + 0.18 * s, at.z), q, sc.setScalar((underBuilding(x, z, 0.1) || !rainCatcherClear(at.x, at.z, 0.29 * s)) ? 0.0001 : s));
    grass.setMatrixAt(n++, lieOn(m, 0.16 * s));
  }
  scene.add(grass);

  // bushes: low heaps of small leaves. He can push in among them, and they shake and drop a leaf or two when he does
  const shapes = [leafy(THREE, [[0, 0.3, 0, 0.44], [0.36, 0.2, 0.12, 0.33], [-0.34, 0.22, 0.16, 0.34], [0.05, 0.18, -0.36, 0.33], [-0.1, 0.5, 0.02, 0.29]], 300, 0.085, 4), leafy(THREE, [[-0.12, 0.28, 0.05, 0.42], [0.3, 0.26, -0.1, 0.38], [0.02, 0.16, 0.38, 0.31], [-0.42, 0.14, -0.12, 0.27], [0.2, 0.52, 0.06, 0.26]], 300, 0.085, 9)];
  const leafM = windy(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide }), { hang: 0.14, flutter: 0.014 }), greens = [0x7aa865, 0x6c9c5c, 0x86ad62, 0x729f6b].map((c) => new THREE.Color(c));
  const bushes = [];
  let placed = 0;
  while (placed < 22) {
    const a = rand() * Math.PI * 2, r = 4 + rand() * 11;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z)) continue;
    const s = 0.7 + rand() * 0.8;
    placed++;
    if (underBuilding(x, z, 0.7 * s)) continue; // not through somebody's wall
    if ([[2.97, -7.22], [9.23, 9.36]].some(([a, b]) => Math.hypot(x - a, z - b) < 0.05)) continue; // these filled the gaps toward the pond and the south, and sent him the long way round
    const at = wide(x, z); bushes.push({ ...at, y: heightAt(x, z) - 0.05 * s, s, r: 0.78 * s, turn: rand() * 6, shake: 0, px: 0, pz: 0 });
    addSolids([{ ...at, r: 0.12 * s, wide: false }]); // only the stems at the heart of it are in his way
  }
  const heaps = shapes.map((g, k) => { const list = bushes.filter((_, i) => i % 2 === k), im = new THREE.InstancedMesh(g, leafM, list.length); list.forEach((b, i) => { b.im = im; b.i = i; im.setColorAt(i, greens[(i * 3 + k) % 4]); }); im.frustumCulled = false; scene.add(im); return im; });
  const lay = (b, t) => { const k = b.shake; e.set(Math.sin(t * 21 + b.x) * 0.045 * k + b.pz * 0.1 * k, b.turn + Math.sin(t * 17) * 0.03 * k, Math.cos(t * 19 + b.z) * 0.045 * k - b.px * 0.1 * k); q.setFromEuler(e); m.compose(pos.set(b.x + b.px * 0.09 * k, b.y, b.z + b.pz * 0.09 * k), q, sc.set(b.s * 1.22, b.s * (1 - 0.05 * k + Math.sin(t * 24) * 0.02 * k), b.s * 1.22)); b.im.setMatrixAt(b.i, lieOn(m, b.r, 0.55)); b.im.instanceMatrix.needsUpdate = true; };
  for (const b of bushes) lay(b, 0);
  const looseG = new THREE.CircleGeometry(0.045, 5); looseG.scale(0.62, 1, 1);
  const loose = Array.from({ length: 14 }, (_, i) => { const l = new THREE.Mesh(looseG, new THREE.MeshStandardMaterial({ color: greens[i % 4], side: THREE.DoubleSide, roughness: 1 })); l.visible = false; scene.add(l); return { l, t0: -9, x: 0, y: 0, z: 0, a: 0 }; });
  let next = 0; const drop = (b, t, n) => { for (let i = 0; i < n; i++) { const o = loose[next++ % loose.length], a = Math.random() * 6.28; Object.assign(o, { t0: t + i * 0.12, x: b.x + Math.cos(a) * b.r * 0.8, z: b.z + Math.sin(a) * b.r * 0.8, y: b.y + b.s * (0.5 + Math.random() * 0.3), a }); } };
  const { frog, onFrame } = ctx, was = {};
  onFrame((t, dt) => {
    // who is moving about, and which bush he is brushing against
    const quill = scene.getObjectByName('quill'), who = [['f', frog.position, 0.85], ...(quill && quill.visible ? [['q', quill.position, 0.45]] : [])].map(([id, p, r]) => { const o = was[id] || { x: p.x, z: p.z }, v = Math.hypot(p.x - o.x, p.z - o.z) / Math.max(0.001, dt); was[id] = { x: p.x, z: p.z }; return { p, r, v }; });
    for (const b of bushes) {
      let push = 0; for (const { p, r, v } of who) { const d = Math.hypot(p.x - b.x, p.z - b.z); if (d < b.r + r && v > 0.12 && v < 9) { push = Math.min(1, 0.45 + v * 0.5) * Math.min(1, (b.r + r - d) * 2.2 + 0.25); b.px = (b.x - p.x) / (d || 1); b.pz = (b.z - p.z) / (d || 1); } }
      if (push > 0.2 && b.shake < 0.25) { drop(b, t, 2 + Math.round(push * 2)); window.dispatchEvent(new CustomEvent('rf-rustle', { detail: push })); }
      const k = b.shake; b.shake += ((push > b.shake ? push : 0) - b.shake) * (1 - Math.exp(-dt * (push > b.shake ? 12 : 1.9))); if (b.shake < 0.004) b.shake = 0; if (k || b.shake) lay(b, t);
    }
    for (const o of loose) { const u = (t - o.t0) / 2.2; o.l.visible = u > 0 && u < 1.6; if (!o.l.visible) continue; const f = Math.min(1, u), gy = groundAt(o.x, o.z) + 0.03; o.l.position.set(o.x + Math.sin(u * 7 + o.a) * 0.12 * (1 - f), Math.max(gy, o.y - (o.y - gy) * f), o.z + Math.cos(u * 6 + o.a) * 0.12 * (1 - f)); o.l.rotation.set(f >= 1 ? -1.57 : Math.sin(u * 8 + o.a), o.a + u * 2, f >= 1 ? 0 : Math.cos(u * 7)); o.l.scale.setScalar(u > 1.2 ? Math.max(0.01, 1 - (u - 1.2) * 2.5) : 1); }
  });
}
