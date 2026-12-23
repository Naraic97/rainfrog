// A willow, drawn from how far it has grown (0 to 1): a bare twig with buds, a few soft shoots, a bush of upright rods, a young tree,
// and in the end a weeping willow with its branches hanging to the ground. Every tree has its own shape, from its id.
import * as THREE from 'three';

const smooth = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
export const willowGrowth = (c) => Math.max(0, Math.min(1, (Number(c && c.grown) || 0) / (14 * 24)));
export const willowStep = (c) => Math.round(willowGrowth(c) * (willowGrowth(c) < 0.12 ? 240 : 60)); // it is drawn again each time it has grown a little, more often while it is small

// one narrow leaf, folded a little along its middle, hanging from its stalk at the origin
function leafGeometry() {
  const g = new THREE.BufferGeometry();
  const p = [0, 0, 0, 0.16, -0.32, 0.03, 0, -0.36, 0, -0.16, -0.32, 0.03, 0, -1, 0.05];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3));
  g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 3, 4, 2]);
  g.computeVertexNormals();
  return g;
}

// many thin tubes drawn as one, so a grown tree stays light on a phone
function merge(list) {
  let nv = 0, ni = 0; for (const x of list) { nv += x.attributes.position.count; ni += x.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let v = 0, i = 0;
  for (const x of list) { pos.set(x.attributes.position.array, v * 3); nor.set(x.attributes.normal.array, v * 3); for (let k = 0; k < x.index.count; k++) idx[i + k] = x.index.array[k] + v; v += x.attributes.position.count; i += x.index.count; x.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}

export function buildWillow(id, growth, month = new Date().getUTCMonth()) {
  let seed = 7; for (const ch of String(id)) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
  seed = (seed % 2147483646) + 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const g = Math.max(0, Math.min(1, growth));
  const root = new THREE.Group(); root.name = 'willow';
  const weep = smooth(0.14, 0.45, g), tree = smooth(0.16, 0.6, g), leafy = smooth(0.06, 0.2, g);
  const young = new THREE.Color(0x84894a), old = new THREE.Color(0x6f5d47);
  const bark = new THREE.MeshStandardMaterial({ color: young.clone().lerp(old, tree), roughness: 0.95, flatShading: g > 0.4 });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x9a9a4e, roughness: 0.8 });
  const autumn = month === 9 || month === 10;
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, side: THREE.DoubleSide });
  const greens = (autumn ? [0xc7b04a, 0xb9a043, 0xd3bd5c] : [0x86a94f, 0x9bbb60, 0x739a48, 0xa9c573]).map((x) => new THREE.Color(x));

  // the trunk: a twig to begin with, thickening and leaning a little as it grows
  const H = 0.42 + 2.35 * Math.pow(g, 0.8), r0 = 0.018 + 0.19 * Math.pow(g, 1.7), lean = (rnd() - 0.5) * 0.3 * (0.3 + g);
  const trunkCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.05, 0), new THREE.Vector3(lean * 0.4, H * 0.35, lean * 0.15), new THREE.Vector3(lean * 0.3, H * 0.7, -lean * 0.3), new THREE.Vector3(lean, H, 0)]);
  const sides = g > 0.25 ? 10 : 6, segs = 12;
  const tg = new THREE.TubeGeometry(trunkCurve, segs, r0, sides, false);
  { // taper it, and flare the foot
    const p = tg.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, c = trunkCurve.getPointAt(u), k = lerp(1, lerp(0.55, 0.45, tree), u) * (1 + 0.55 * tree * Math.pow(1 - u, 6));
      for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; v.fromBufferAttribute(p, n).sub(c); const knob = 1 + 0.12 * tree * Math.sin(j * 2.5 + i * 0.6); v.multiplyScalar(k * (j === sides ? 1 + 0.12 * tree * Math.sin(i * 0.6) : knob)).add(c); p.setXYZ(n, v.x, v.y, v.z); }
    }
    tg.computeVertexNormals();
  }
  root.add(new THREE.Mesh(tg, bark));

  // buds along the twig while it is bare
  if (g < 0.14) {
    const wake = smooth(0.008, 0.045, g), open = smooth(0.018, 0.1, g), budMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xb89c52).lerp(new THREE.Color(0x9cc455), wake), roughness: 0.6 }), tipMat = new THREE.MeshStandardMaterial({ color: 0x9ed04f, roughness: 0.6, side: THREE.DoubleSide }), small = open > 0 ? leafGeometry() : null;
    const n = 8;
    for (let i = 0; i < n; i++) {
      const u = 0.28 + (i / n) * 0.7, c = trunkCurve.getPointAt(u), a = i * 2.4, b = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), budMat);
      const fat = (0.62 + 0.4 * wake) * (1 - 0.72 * open); b.scale.set(0.8 * fat, (1.6 + 0.7 * wake) * fat, 0.8 * fat); b.position.set(c.x + Math.cos(a) * 0.02, c.y + 0.015, c.z + Math.sin(a) * 0.02); b.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      root.add(b);
      // the bud splits: a green point first, then two or three small leaves out of it
      if (wake > 0.05) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.013 * (0.5 + wake), 0.05 * wake * (1 - open), 6), tipMat); t.position.set(c.x + Math.cos(a) * 0.034, c.y + 0.035 + 0.04 * wake, c.z + Math.sin(a) * 0.034); t.rotation.copy(b.rotation); root.add(t); }
      if (small) for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(small, tipMat), s = 0.17 * Math.pow(open, 0.6) * (1 - k * 0.16); l.scale.set(s * 0.8, s, s); l.position.set(c.x + Math.cos(a) * 0.036, c.y + 0.045, c.z + Math.sin(a) * 0.036); l.rotation.set(2.45 - k * 0.45, 0, 0); const h = new THREE.Group(); h.rotation.y = -a + 1.57 + (k - 1) * 0.9; h.position.copy(l.position); l.position.set(0, 0, 0); h.add(l); root.add(h); }
    }
  }
  if (g < 0.045) return root;

  // limbs: they climb out of the trunk, arch over, and carry the hanging rods
  const limbs = Math.round(lerp(4, 16, smooth(0.04, 0.7, g)));
  const leafG = leafGeometry(), Y = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(), m4 = new THREE.Matrix4();
  for (let i = 0; i < limbs; i++) {
    const swing = new THREE.Group(); swing.name = 'limb'; swing.userData.phase = rnd() * 6; root.add(swing);
    const a = (i / limbs) * Math.PI * 2 + (rnd() - 0.5) * 0.5, up = i % 3 === 0 ? 1 : 0.8 + rnd() * 0.2;
    const from = trunkCurve.getPointAt(lerp(0.35, 0.62, tree) + rnd() * (1 - lerp(0.35, 0.62, tree)) * 0.98);
    const reach = lerp(0.1 + g * 0.6, 1.05 + rnd() * 0.45, tree) * (i % 3 === 0 ? 0.5 : i % 3 === 1 ? 0.78 : 1), rise = lerp(0.3 + g * 1.1, (i % 3 === 0 ? 0.6 : i % 3 === 1 ? 0.5 : 0.28) * up + rnd() * 0.15, tree);
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const tip = from.clone().addScaledVector(dir, reach).add(new THREE.Vector3(0, rise, 0));
    const curve = new THREE.QuadraticBezierCurve3(from, from.clone().addScaledVector(dir, reach * 0.35).add(new THREE.Vector3(0, rise * lerp(1.02, 1.5, tree), 0)), tip);
    const lr = Math.max(0.008, r0 * lerp(0.5, 0.3, tree));
    const lg = new THREE.TubeGeometry(curve, 8, lr, 6, false);
    { const p = lg.attributes.position, v = new THREE.Vector3(); for (let s = 0; s <= 8; s++) { const c = curve.getPointAt(s / 8), k = lerp(1, 0.12, s / 8); for (let j = 0; j <= 6; j++) { const n = s * 7 + j; v.fromBufferAttribute(p, n).sub(c).multiplyScalar(k).add(c); p.setXYZ(n, v.x, v.y, v.z); } } }
    swing.add(new THREE.Mesh(lg, bark));

    const rods = Math.round(lerp(2, 24, smooth(0.08, 0.8, g))), perRod = Math.round(lerp(7, 26, smooth(0.08, 0.7, g)));
    const leaves = new THREE.InstancedMesh(leafG, leafMat, rods * perRod + 90), tubes = [];
    let n = 0;
    const putLeaf = (at, hang, spread, size) => {
      e.set((rnd() - 0.5) * spread, rnd() * Math.PI * 2, (rnd() - 0.5) * spread); q2.setFromEuler(e); q.setFromUnitVectors(new THREE.Vector3(0, -1, 0), hang).multiply(q2);
      m4.compose(at, q, new THREE.Vector3(size * 0.62, size, size)); leaves.setMatrixAt(n, m4); leaves.setColorAt(n, greens[Math.floor(rnd() * greens.length)]); n += 1;
    };
    const ls = lerp(0.1, 0.165, tree) * lerp(0.5, 1, leafy);
    for (let k = 0; k < rods; k++) {
      const u = rods === 1 ? 1 : lerp(0.3, 1, (k + 0.4 + rnd() * 0.6) / rods), at = curve.getPointAt(Math.min(1, u));
      const out = a + (rnd() - 0.5) * 2.2, o = new THREE.Vector3(Math.cos(out), 0, Math.sin(out));
      // young rods stand up; as the tree ages they lengthen and hang, down to just above the grass
      const drop = Math.max(0.15, (at.y - 0.1) * lerp(0.5, 0.8 + Math.pow(rnd(), 0.6) * 0.2, tree));
      const endUp = at.clone().addScaledVector(o, 0.1 + 0.15 * g).add(new THREE.Vector3(0, 0.25 + g * 0.5, 0));
      const endDown = at.clone().addScaledVector(o, 0.06 + rnd() * 0.12).addScaledVector(dir, 0.1 * tree).add(new THREE.Vector3(0, -drop, 0));
      const end = endUp.lerp(endDown, weep), mid = at.clone().addScaledVector(o, 0.14 + 0.05 * weep).addScaledVector(dir, 0.12 * weep).add(new THREE.Vector3(0, lerp(0.14, -drop * 0.12, weep), 0));
      const rc = new THREE.QuadraticBezierCurve3(at, mid, end);
      tubes.push(new THREE.TubeGeometry(rc, 6, 0.0055, 3, false));
      for (let l = 0; l < perRod; l++) { const v = (l + 0.6) / perRod, pt = rc.getPointAt(v), tan = rc.getTangentAt(v); const hang = tan.clone().lerp(new THREE.Vector3(0, -1, 0), 0.35 + 0.45 * weep).normalize(); putLeaf(pt, hang, lerp(1.5, 0.62, weep), ls * (0.75 + rnd() * 0.5)); }
    }
    // a soft cap of short leafy twigs along the top of each limb, so the crown is a green dome and not bare wood
    const cap = Math.round(lerp(8, 90, smooth(0.15, 0.7, g)));
    for (let k = 0; k < cap; k++) {
      const at = curve.getPointAt(lerp(0.3, 1, rnd())), sp = lerp(0.03, 0.2, tree);
      at.x += (rnd() - 0.5) * sp * 2; at.z += (rnd() - 0.5) * sp * 2; at.y += rnd() * sp * 0.3;
      putLeaf(at, new THREE.Vector3((rnd() - 0.5) * 0.7 + dir.x * 0.4, -1, (rnd() - 0.5) * 0.7 + dir.z * 0.4).normalize(), 0.7, ls * (0.9 + rnd() * 0.5));
    }
    if (tubes.length) swing.add(new THREE.Mesh(merge(tubes), rodMat));
    leaves.count = n; leaves.instanceMatrix.needsUpdate = true;
    swing.add(leaves);
  }
  return root;
}
// the breeze: each limb moves a little on its own time
export function swayWillow(group, t, wind = 1) {
  group.traverse((o) => { if (o.name === 'limb') { o.rotation.z = Math.sin(t * 0.8 + o.userData.phase) * 0.014 * wind; o.rotation.x = Math.cos(t * 0.63 + o.userData.phase * 1.7) * 0.012 * wind; } });
}
