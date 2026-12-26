// What he has laid on the floor to lie on, drawn spread out: leaves lying one over the next, each a leaf of its own, or stems of grass. A small thing pulled wide
// only smears, so what is laid down is laid anew here, in the colours it had.
const LEAF = /\b(leaf|leaves|fern|bracken)\b/i, STEM = /\b(grass|hay|straw|heather)\b/i, WHOLE = /\b(mat|blanket|bed|bedding|nest)\b/i;
export const canLay = (o) => LEAF.test(o.name || '') || (STEM.test(o.name || '') && !/\b(loop|ring|hoop|basket)\b/i.test(o.name || ''));
const DRY = ['#8a5a2b', '#a8692f', '#b9803a', '#6f4721', '#99602c', '#c08f4a', '#7d4a24'], STRAW = ['#c2a45c', '#b08f49', '#d0b673', '#9c7e3e'];
// half an oak leaf, from the stalk to the tip: how far out each lobe and each bay between them goes
const OAK = [[0, 0.02], [0.1, 0.05], [0.2, 0.15], [0.27, 0.1], [0.38, 0.23], [0.46, 0.14], [0.58, 0.29], [0.67, 0.17], [0.78, 0.23], [0.86, 0.13], [0.95, 0.1], [1, 0]];
function leafGeometry(THREE, oak) {
  const half = oak ? OAK : [[0, 0.01], [0.15, 0.1], [0.35, 0.2], [0.55, 0.22], [0.78, 0.14], [1, 0]], pos = [], idx = [];
  for (const [u, w] of half) { const z = u - 0.5, bend = 0.05 * Math.sin(u * 3.1); pos.push(0, bend, z, -w, bend + 0.16 * w, z, w, bend + 0.16 * w, z); } // the rib is the low line of it, and both sides stand up a little from that
  for (let i = 0; i < half.length - 1; i++) { const a = i * 3, b = a + 3; idx.push(a, b, a + 1, a + 1, b, b + 1, a, a + 2, b, a + 2, b + 2, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat;
}
function stemGeometry(THREE) { const g = new THREE.CylinderGeometry(0.011, 0.018, 1, 5); g.rotateX(Math.PI / 2); return g; }
const seedOf = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 2147483646; return h + 1; };
// lies with its underside at y = 0. top: how high it comes in the middle, where he lies
export function laidOut(THREE, o) {
  const leaves = LEAF.test(o.name || ''), whole = WHOLE.test(o.name || ''), rx = whole ? 0.98 : 0.72, rz = whole ? 0.86 : 0.62, wet = ['fresh', 'wet', 'soaked', 'wilted'].includes(o.state);
  let s = seedOf(o.id + o.name); const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const n = Math.round((leaves ? 190 : 260) * (whole ? 1 : 0.55)), g = new THREE.Group(), geo = leaves ? leafGeometry(THREE, /\b(oak|lobed)\b/i.test(o.name || '')) : stemGeometry(THREE);
  const me = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: wet ? 0.45 : 0.9, side: THREE.DoubleSide }), n), q = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4(), c = new THREE.Color(), up = new THREE.Vector3(), sz = new THREE.Vector3(), cols = leaves ? DRY : STRAW;
  for (let i = 0; i < n; i++) {
    const k = rnd(), r = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + rnd() * 0.5, edge = r > 0.8 ? 1 : 0, L = leaves ? 0.3 + rnd() * 0.13 : 0.5 + rnd() * 0.3;
    up.set(Math.cos(a) * r * (rx - 0.1), 0.012 + 0.05 * k + 0.025 * r * r, Math.sin(a) * r * (rz - 0.1));
    e.set((rnd() - 0.5) * 0.24, leaves ? Math.PI / 2 - a + (rnd() - 0.5) * (edge ? 1.6 : 6.2) : (rnd() < 0.5 ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.3, 'YXZ'); q.setFromEuler(e);
    if (!leaves) up.multiply(sz.set(0.8, 1, 0.8)); me.setMatrixAt(i, m.compose(up, q, sz.set(leaves ? L * 1.1 : 1, leaves ? L : 1, L)));
    c.set(cols[Math.floor(rnd() * cols.length)]).multiplyScalar((wet ? 0.62 : 0.86) + 0.3 * rnd() * (0.4 + 0.6 * k)); me.setColorAt(i, c);
  }
  me.instanceMatrix.needsUpdate = true; me.receiveShadow = true; me.frustumCulled = false; g.add(me); g.userData.top = 0.075; return g;
}
// Is he on his bed? Once he is home in the middle of the room, or at the bed itself, he does whatever he does there sitting on it, and does not get off it and on
// again with every change of what he is at. Off it only to walk, to put a thing down or fetch one, or for something elsewhere in the room.
export function onBed(p, bed, home, laid) {
  if (p.sleeping) return true; if (!laid || p.mode === 'walk' || p.hold || p.sail || p.stay === 'bed' || p.stay === 'door') return false;
  return Math.hypot(p.x - home.x, p.z - home.z) < 0.75 || Math.hypot(p.x - bed.x, p.z - bed.z) < 0.95;
}
