// The island's flowers and small plants. Each kind is grown here from stems, leaves and petals into one light piece of geometry, so a meadow
// of them costs a phone very little. To add a new plant, write one more entry in KINDS: `g` is its greenery, `b` is its flowers.
import * as THREE from 'three';
import { airUniform as U } from './breeze.js?v=20261221zzzzzzzzzzzzt';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
// a heap of coloured triangles
class Cut {
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, ca, cb = ca, cc = cb) { for (const v of [a, b, c]) this.p.push(v.x, v.y, v.z); for (const k of [ca, cb, cc]) this.c.push(k.r, k.g, k.b); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const k = n.getY(i) < 0 ? -1 : 1, x = n.getX(i) * k * 0.7, y = n.getY(i) * k * 0.7 + 0.45, z = n.getZ(i) * k * 0.7, l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } return g; }
}
const col = (h) => new THREE.Color(h);
// a stem from a to b that bows by `bow`; returns the points along it
function stem(out, a, b, bow, r, c, n = 4) {
  const mid = a.clone().lerp(b, 0.55).add(bow), curve = new THREE.QuadraticBezierCurve3(a, mid, b), pts = [];
  for (let i = 0; i <= n; i++) pts.push(curve.getPoint(i / n));
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
    const at = (p, k, w) => V(p.x + Math.cos(k * 2.094) * w, p.y, p.z + Math.sin(k * 2.094) * w), w0 = r * (1 - 0.4 * i / n), w1 = r * (1 - 0.4 * (i + 1) / n);
    const p = at(pts[i], j, w0), q = at(pts[i], j + 1, w0), s = at(pts[i + 1], j, w1), t = at(pts[i + 1], j + 1, w1);
    out.tri(p, s, q, c); out.tri(q, s, t, c);
  }
  return { pts, top: pts[n], dir: curve.getTangent(1) };
}
// one petal or leaf: from `at`, reaching along `dir`, bent toward `up` by `cup`, with a fold down the middle
function blade(out, at, dir, up, len, wide, cup, c0, c1 = c0, widest = 0.55, blunt = 0.35) {
  const side = V().crossVectors(dir, up).normalize(), pt = (u, w, lift) => at.clone().addScaledVector(dir, len * u).addScaledVector(up, cup * len * u * u + lift).addScaledVector(side, w * wide);
  const a = pt(0, 0, 0), l = pt(widest, 0.5, wide * 0.12), r = pt(widest, -0.5, wide * 0.12), m = pt(widest, 0, 0), tl = pt(0.93, 0.5 * blunt, wide * 0.08), tr = pt(0.93, -0.5 * blunt, wide * 0.08), t = pt(1, 0, 0);
  const cm = c0.clone().lerp(c1, 0.6);
  out.tri(a, l, m, c0, cm, cm); out.tri(a, m, r, c0, cm, cm); out.tri(l, tl, m, cm, c1, cm); out.tri(m, tl, t, cm, c1, c1); out.tri(m, t, tr, cm, c1, c1); out.tri(m, tr, r, cm, c1, cm);
}
function dome(out, at, up, r, h, c, c2 = c) {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, up), P = (a, rr, y) => V(Math.cos(a) * rr, y, Math.sin(a) * rr).applyQuaternion(q).add(at), n = 7;
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = ((i + 1) / n) * 6.2832; out.tri(P(a, r, 0), P(a, r * 0.7, h * 0.7), P(b, r, 0), c); out.tri(P(b, r, 0), P(a, r * 0.7, h * 0.7), P(b, r * 0.7, h * 0.7), c); out.tri(P(a, r * 0.7, h * 0.7), P(0, 0, h), P(b, r * 0.7, h * 0.7), c, c2, c); }
}
// petals in a ring round a flower that faces `up`
function ring(out, at, up, n, len, wide, open, c0, c1, o = {}) {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, up);
  for (let i = 0; i < n; i++) { const a = ((i + (o.turn || 0)) / n) * 6.2832, d = V(Math.cos(a) * Math.cos(open), Math.sin(open), Math.sin(a) * Math.cos(open)).applyQuaternion(q), u = V(-Math.cos(a) * Math.sin(open), Math.cos(open), -Math.sin(a) * Math.sin(open)).applyQuaternion(q); blade(out, at.clone().addScaledVector(d, o.from || 0), d, u, len, wide, o.cup === undefined ? 0.2 : o.cup, c0, c1, o.widest || 0.6, o.blunt === undefined ? 0.6 : o.blunt); }
}
const leafRing = (g, rnd, n, len, wide, c0, c1, lift = 0.5, y = 0.01) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rnd() * 0.6, d = V(Math.cos(a), lift * (0.6 + rnd() * 0.6), Math.sin(a)).normalize(); blade(g, V(Math.cos(a) * 0.01, y, Math.sin(a) * 0.01), d, UP, len * (0.75 + rnd() * 0.4), wide, -0.45, c0, c1, 0.6, 0.45); } };
const GREEN = col(0x4f7d3c), GREEN2 = col(0x6d9c4e), DEEP = col(0x3d6a38), PALE = col(0x8fb36a);

export const KINDS = {
  // a tall white daisy with a yellow middle
  daisy(g, b, rnd) {
    leafRing(g, rnd, 6, 0.15, 0.05, DEEP, GREEN2, 0.35);
    for (const [x, z, h] of [[0.03, 0.02, 0.46], [-0.07, -0.03, 0.34]]) { const s = stem(g, V(x * 0.3, 0, z * 0.3), V(x * 1.6, h, z * 1.6), V(-x * 0.6, 0, z * 0.4), 0.009, GREEN), up = s.dir.clone().add(V(rnd() - 0.5, 0.6, rnd() - 0.5).multiplyScalar(0.5)).normalize(); blade(g, s.pts[1], V(x > 0 ? 1 : -1, 0.6, 0.2).normalize(), UP, 0.08, 0.022, -0.3, GREEN, GREEN2); ring(b, s.top, up, 13, 0.09, 0.034, 0.05, col(0xffffff), col(0xf4f1e6), { from: 0.025, cup: -0.1, blunt: 0.7 }); dome(b, s.top, up, 0.034, 0.022, col(0xe9a920), col(0xf7cf45)); }
  },
  // buttercups: thin branching stems, five shiny cupped petals
  buttercup(g, b, rnd) {
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + rnd(), d = V(Math.cos(a), 0.55, Math.sin(a)).normalize(); for (const t of [-0.45, 0, 0.45]) blade(g, V(0, 0.01, 0).addScaledVector(d, 0.03), V(Math.cos(a + t), 0.55, Math.sin(a + t)).normalize(), UP, 0.11, 0.028, -0.4, GREEN, GREEN2, 0.65, 0.5); }
    const main = stem(g, V(0, 0, 0), V(0.02, 0.26, 0), V(0.02, 0, 0.02), 0.008, GREEN);
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + rnd(), s = stem(g, main.pts[2 + (i % 3)], V(Math.cos(a) * 0.1, 0.34 + i * 0.045, Math.sin(a) * 0.1), V(0, -0.02, 0), 0.006, GREEN2, 3), up = s.dir.clone().add(UP).normalize(); ring(b, s.top, up, 5, 0.062, 0.062, 0.62, col(0xf0b51c), col(0xffd93b), { cup: 0.25, blunt: 0.85 }); dome(b, s.top, up, 0.02, 0.026, col(0xc8a21c), col(0xe8cc4a)); }
  },
  // pink campion: pairs of leaves up the stem, petals notched like little hearts
  campion(g, b, rnd) {
    leafRing(g, rnd, 5, 0.14, 0.045, DEEP, GREEN, 0.5);
    for (const [x, z, h] of [[0.05, 0.03, 0.44], [-0.05, 0.05, 0.37], [0, -0.07, 0.3]]) { const s = stem(g, V(0, 0, 0), V(x * 1.7, h, z * 1.7), V(-x * 0.5, 0, -z * 0.5), 0.009, col(0x6b6f45)); for (const k of [1, 2]) for (const m of [1, -1]) blade(g, s.pts[k], V(m * Math.cos(k), 0.5, m * Math.sin(k)).normalize(), UP, 0.075, 0.026, -0.35, GREEN, GREEN2); const up = s.dir.clone().add(V(x * 5, 0.5, z * 5)).normalize(); dome(g, s.top.clone().addScaledVector(up, -0.035), up, 0.018, 0.035, col(0x7a4a58)); for (const t of [-0.13, 0.13]) ring(b, s.top, up, 5, 0.075, 0.04, 0.12, col(0xd9668f), col(0xf5a3c4), { cup: 0, turn: t, blunt: 0.75, widest: 0.7 }); dome(b, s.top, up, 0.012, 0.012, col(0xfdeef4)); }
  },
  // bluebells: strap leaves, and bells hanging along one side of an arching stem
  bluebell(g, b, rnd) {
    leafRing(g, rnd, 6, 0.27, 0.03, DEEP, GREEN2, 1.5);
    const a0 = rnd() * 6.28, lean = V(Math.cos(a0), 0, Math.sin(a0));
    const s = stem(g, V(0, 0, 0), V(lean.x * 0.17, 0.42, lean.z * 0.17), V(-lean.x * 0.04, 0.12, -lean.z * 0.04), 0.01, col(0x5d7a4a), 7);
    for (let i = 0; i < 7; i++) {
      const p = s.pts[Math.min(7, 2 + Math.floor(i * 0.8))].clone(), w = (i % 2 ? 1 : -1) * 0.022, sd = V(-lean.z, 0, lean.x), top = p.clone().addScaledVector(lean, 0.028).addScaledVector(sd, w).add(V(0, -0.006, 0)), size = 1 - i * 0.07, n = 6;
      stem(g, p, top, V(0, 0.012, 0), 0.003, col(0x6a6a8a), 2);
      const R = (k, r, y) => V(top.x + Math.cos(k / n * 6.283) * r * size, top.y - y * size, top.z + Math.sin(k / n * 6.283) * r * size), c0 = col(0x6a62c4), c1 = col(0x9c94ee);
      for (let k = 0; k < n; k++) { b.tri(R(k, 0.007, 0), R(k, 0.019, 0.022), R(k + 1, 0.007, 0), c0); b.tri(R(k + 1, 0.007, 0), R(k, 0.019, 0.022), R(k + 1, 0.019, 0.022), c0); b.tri(R(k, 0.019, 0.022), R(k, 0.02, 0.05), R(k + 1, 0.019, 0.022), c0, c1, c0); b.tri(R(k + 1, 0.019, 0.022), R(k, 0.02, 0.05), R(k + 1, 0.02, 0.05), c0, c1, c1); b.tri(R(k, 0.02, 0.05), R(k + 0.5, 0.036, 0.06), R(k + 1, 0.02, 0.05), c1); }
    }
  },
  // an orange poppy: four papery petals round a dark middle, and a bud with its head hung down
  poppy(g, b, rnd) {
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + rnd() * 0.4, d = V(Math.cos(a), 0.6, Math.sin(a)).normalize(); blade(g, V(0, 0.01, 0), d, UP, 0.16, 0.024, -0.5, GREEN, PALE); for (const t of [-0.6, 0.6]) blade(g, V(0, 0.01, 0).addScaledVector(d, 0.07), V(Math.cos(a + t), 0.5, Math.sin(a + t)).normalize(), UP, 0.06, 0.016, -0.3, GREEN, PALE); }
    const s = stem(g, V(0, 0, 0), V(0.05, 0.42, 0.02), V(-0.04, 0, 0.03), 0.008, col(0x6f8a4c)), up = V(0.25, 1, 0.1).normalize();
    ring(b, s.top, up, 2, 0.1, 0.15, 0.55, col(0x5a2418), col(0xf0713c), { cup: 0.3, blunt: 0.95 }); ring(b, s.top, up, 2, 0.095, 0.145, 0.72, col(0x5a2418), col(0xf58a52), { cup: 0.25, turn: 0.5, blunt: 0.95 }); dome(b, s.top.clone().addScaledVector(up, 0.01), up, 0.022, 0.032, col(0x3a2b30), col(0x77885a));
    const k = stem(g, V(0, 0, 0), V(-0.11, 0.25, -0.05), V(-0.01, 0.17, 0), 0.006, col(0x6f8a4c), 5); dome(g, k.top, V(-0.3, -1, 0).normalize(), 0.02, 0.05, col(0x7f9a5a), PALE);
  },
  // the other poppy: grey-blue wavy leaves clasping a tall stem, one wide pale lilac flower with a dark middle, and round smooth heads with a flat lid
  greypoppy(g, b, rnd) {
    const LEAF = col(0x7f9e92), LEAF2 = col(0xa9c2b6), s = stem(g, V(0, 0, 0), V(0.03, 0.8, 0.01), V(-0.02, 0, 0.02), 0.014, LEAF);
    for (let i = 0; i < 8; i++) { const a = i * 2.4 + rnd() * 0.3; blade(g, V(0, 0.04 + i * 0.07, 0), V(Math.cos(a), 0.45, Math.sin(a)).normalize(), UP, 0.27 - i * 0.018, 0.085, -0.35, LEAF, LEAF2); }
    ring(b, s.top, UP, 4, 0.17, 0.23, 0.6, col(0x3a1f48), col(0xc9b2e2), { cup: 0.35, blunt: 0.95 }); dome(b, s.top.clone().add(V(0, 0.01, 0)), UP, 0.035, 0.05, col(0x6f8f7c), col(0xa9c2a6));
    for (const [x, y, z] of [[-0.19, 0.62, 0.07], [0.17, 0.55, -0.12]]) { const k = stem(g, V(0, 0.18, 0), V(x, y, z), V(x * 0.3, 0.05, z * 0.3), 0.01, LEAF, 5); dome(b, k.top, UP, 0.06, 0.11, col(0x8aa694), col(0xb5cbbb)); ring(b, k.top.clone().add(V(0, 0.11, 0)), UP, 9, 0.03, 0.018, 0.05, col(0x6d7f62), col(0x8f9b78)); }
  },
  sage(g, b, rnd) {
    const leaf = col(0x839c87), light = col(0xb1ca93), bloom = col(0xb2a1d1);
    for (let i=0;i<5;i++){ const a=i*2.4+rnd()*.3, d=V(Math.cos(a),.45,Math.sin(a)).normalize(); blade(g,V(0,.04+i*.035,0),d,UP,.17,.065,-.3,leaf,light); }
    for(let i=0;i<3;i++){const a=i*2.4, h=.22+i*.07, s=stem(g,V(0,0,0),V(Math.cos(a)*.06,h,Math.sin(a)*.06),V(0,.05,0),.006,leaf); ring(b,s.top,UP,5,.04,.07,.4,col(0xcac074),bloom,{cup:.25,blunt:.8}); dome(b,s.top,UP,.012,.02,col(0xd3c276),bloom);}
  },
  chamomile(g, b, rnd) {
    const leaf = col(0x5d985a), light = col(0xb1ca93), bloom = col(0xf2ebd4);
    for (let i=0;i<5;i++){ const a=i*2.4+rnd()*.3, d=V(Math.cos(a),.45,Math.sin(a)).normalize(); blade(g,V(0,.04+i*.035,0),d,UP,.17,.065,-.3,leaf,light); }
    for(let i=0;i<3;i++){const a=i*2.4, h=.22+i*.07, s=stem(g,V(0,0,0),V(Math.cos(a)*.06,h,Math.sin(a)*.06),V(0,.05,0),.006,leaf); ring(b,s.top,UP,5,.04,.07,.4,col(0xcac074),bloom,{cup:.25,blunt:.8}); dome(b,s.top,UP,.012,.02,col(0xd3c276),bloom);}
  },
  lavender(g, b, rnd) {
    const leaf = col(0x839c87), light = col(0xb1ca93), bloom = col(0xb2a1d1);
    for (let i=0;i<5;i++){ const a=i*2.4+rnd()*.3, d=V(Math.cos(a),.45,Math.sin(a)).normalize(); blade(g,V(0,.04+i*.035,0),d,UP,.17,.065,-.3,leaf,light); }
    for(let i=0;i<3;i++){const a=i*2.4, h=.22+i*.07, s=stem(g,V(0,0,0),V(Math.cos(a)*.06,h,Math.sin(a)*.06),V(0,.05,0),.006,leaf); ring(b,s.top,UP,5,.04,.07,.4,col(0xcac074),bloom,{cup:.25,blunt:.8}); dome(b,s.top,UP,.012,.02,col(0xd3c276),bloom);}
  },
  lemonbalm(g, b, rnd) {
    const leaf = col(0x5d985a), light = col(0xb1ca93), bloom = col(0xb2a1d1);
    for (let i=0;i<5;i++){ const a=i*2.4+rnd()*.3, d=V(Math.cos(a),.45,Math.sin(a)).normalize(); blade(g,V(0,.04+i*.035,0),d,UP,.17,.065,-.3,leaf,light); }
    for(let i=0;i<3;i++){const a=i*2.4, h=.22+i*.07, s=stem(g,V(0,0,0),V(Math.cos(a)*.06,h,Math.sin(a)*.06),V(0,.05,0),.006,leaf); ring(b,s.top,UP,5,.04,.07,.4,col(0xcac074),bloom,{cup:.25,blunt:.8}); dome(b,s.top,UP,.012,.02,col(0xd3c276),bloom);}
  },
  lotus(g, b, rnd) {
    const leaf = col(0x5d985a), light = col(0xb1ca93), bloom = col(0x7586e1);
    for (let i=0;i<5;i++){ const a=i*2.4+rnd()*.3, d=V(Math.cos(a),.45,Math.sin(a)).normalize(); blade(g,V(0,.04+i*.035,0),d,UP,.27,.18,-.3,leaf,light); }
    for(let i=0;i<3;i++){const a=i*2.4, h=.22+i*.07, s=stem(g,V(0,0,0),V(Math.cos(a)*.06,h,Math.sin(a)*.06),V(0,.05,0),.006,leaf); ring(b,s.top,UP,5,.04,.07,.4,col(0xcac074),bloom,{cup:.25,blunt:.8}); dome(b,s.top,UP,.012,.02,col(0xd3c276),bloom);}
  },
  coca(g, b, rnd) {
    const leaf = col(0x5d985a), light = col(0xb1ca93), bloom = col(0xb2a1d1);
    for (let i=0;i<5;i++){ const a=i*2.4+rnd()*.3, d=V(Math.cos(a),.45,Math.sin(a)).normalize(); blade(g,V(0,.04+i*.035,0),d,UP,.17,.065,-.3,leaf,light); }
    for(let i=0;i<3;i++){const a=i*2.4, h=.22+i*.07, s=stem(g,V(0,0,0),V(Math.cos(a)*.06,h,Math.sin(a)*.06),V(0,.05,0),.006,leaf); ring(b,s.top,UP,5,.04,.07,.4,col(0xcac074),bloom,{cup:.25,blunt:.8}); dome(b,s.top,UP,.012,.02,col(0xd3c276),bloom);}
  },
  nightshade(g, b, rnd) {
    const leaf = col(0x5d985a), light = col(0xb1ca93), bloom = col(0x624b77);
    for (let i=0;i<5;i++){ const a=i*2.4+rnd()*.3, d=V(Math.cos(a),.45,Math.sin(a)).normalize(); blade(g,V(0,.04+i*.035,0),d,UP,.17,.065,-.3,leaf,light); }
    for(let i=0;i<3;i++){const a=i*2.4, h=.22+i*.07, s=stem(g,V(0,0,0),V(Math.cos(a)*.06,h,Math.sin(a)*.06),V(0,.05,0),.006,leaf); ring(b,s.top,UP,5,.04,.07,.4,col(0xcac074),bloom,{cup:.25,blunt:.8}); dome(b,s.top,UP,.012,.02,col(0xd3c276),bloom);}
  },
  henbane(g, b, rnd) {
    const leaf = col(0x5d985a), light = col(0xb1ca93), bloom = col(0xd5cb93);
    for (let i=0;i<5;i++){ const a=i*2.4+rnd()*.3, d=V(Math.cos(a),.45,Math.sin(a)).normalize(); blade(g,V(0,.04+i*.035,0),d,UP,.17,.065,-.3,leaf,light); }
    for(let i=0;i<3;i++){const a=i*2.4, h=.22+i*.07, s=stem(g,V(0,0,0),V(Math.cos(a)*.06,h,Math.sin(a)*.06),V(0,.05,0),.006,leaf); ring(b,s.top,UP,5,.04,.07,.4,col(0xcac074),bloom,{cup:.25,blunt:.8}); dome(b,s.top,UP,.012,.02,col(0xd3c276),bloom);}
  },
  // nettle: a square upright stalk, toothed heart-shaped leaves in pairs, each pair turned across the last, and green catkins hanging where they join
  nettle(g, b, rnd) {
    const S = col(0x5d7a3e), L = col(0x2f5c30), L2 = col(0x4c8040), s = stem(g, V(0, 0, 0), V(0.05 * (rnd() - 0.5), 0.92, 0.05 * (rnd() - 0.5)), V(0.02, 0, 0.01), 0.013, S, 9), up = (y) => { const k = Math.min(8.999, (y / 0.92) * 9), i = Math.floor(k); return s.pts[i].clone().lerp(s.pts[i + 1], k - i); };
    for (let w = 0; w < 9; w++) { const y = 0.16 + w * 0.092, size = w < 2 ? 0.13 + w * 0.03 : 0.2 - (w - 2) * 0.02; for (const h of [0, Math.PI]) { const a = w * 1.571 + h + rnd() * 0.2, d = V(Math.cos(a), 0.12 + w * 0.05, Math.sin(a)).normalize(), at = up(y).addScaledVector(d, 0.03); stem(g, up(y), at, V(0, 0, 0), 0.004, S, 1); blade(g, at, d, UP, size, size * 0.62, -0.38, L, L2, 0.32, 0.12);
        const sd = V(-d.z, 0, d.x).normalize(); for (let t = 0; t < 4; t++) for (const m of [1, -1]) { const u = 0.28 + t * 0.17, e = at.clone().addScaledVector(d, size * u).addScaledVector(UP, -0.38 * size * u * u).addScaledVector(sd, m * size * 0.3 * (1.12 - u * 0.95)); blade(g, e, d.clone().addScaledVector(sd, m * 0.8).normalize(), UP, size * 0.13, size * 0.09, -0.2, L, L2, 0.3, 0.1); }
        if (w > 3 && w < 8) for (const m of [0.5, -0.5]) stem(b, up(y), up(y).add(V(Math.cos(a + m) * 0.055, -0.055, Math.sin(a + m) * 0.055)), V(0, 0.02, 0), 0.0045, col(0x9fae6a), 3); } }
  },
  // dock: big plain leaves with wavy edges and a pale rib, all from the ground, and one rusty seed stalk
  dock(g, b, rnd) {
    for (let i = 0; i < 8; i++) { const a = i * 2.4 + rnd() * 0.4, d = V(Math.cos(a), 0.55 + (i % 3) * 0.25, Math.sin(a)).normalize(), len = 0.3 + rnd() * 0.1; blade(g, V(Math.cos(a) * 0.02, 0.01, Math.sin(a) * 0.02), d, UP, len, 0.125, -0.5, DEEP, GREEN2, 0.5, 0.4); blade(g, V(Math.cos(a) * 0.02, 0.018, Math.sin(a) * 0.02), d, UP, len * 0.9, 0.012, -0.5, PALE, PALE, 0.5, 0.3); }
    const s = stem(g, V(0, 0, 0), V(0.03, 0.55, 0.02), V(-0.02, 0, 0.01), 0.009, col(0x8a5a3a), 8); for (let i = 0; i < 34; i++) { const a = i * 2.4, p = s.pts[3 + (i % 6)].clone().add(V(Math.cos(a) * 0.022, (i % 5) * 0.012, Math.sin(a) * 0.022)); dome(b, p, V(Math.cos(a), 0.4, Math.sin(a)).normalize(), 0.012, 0.012, col(0x8f4a2c), col(0xb06a3e)); }
  },
  // hemp: a straight stalk, whorls of long toothed-looking fingers, and thick green flower heads
  hemp(g, b, rnd) {
    const s = stem(g, V(0, 0, 0), V(0.01, 1, 0), V(0.01, 0, 0), 0.016, col(0x5f7f43), 8);
    for (let w = 0; w < 7; w++) { const y = 0.14 + w * 0.115, size = (w < 2 ? 0.75 + w * 0.2 : 1.08 - (w - 2) * 0.13) * 0.3; for (const h of [0, Math.PI]) { const a = w * 1.57 + h + rnd() * 0.3, out = V(Math.cos(a), 0.45, Math.sin(a)).normalize(), at = V(0, y, 0).addScaledVector(out, size * 0.42); stem(g, V(0, y, 0), at, V(0, 0.01, 0), 0.005, GREEN2, 2); for (let f = -3; f <= 3; f++) { const t = f * 0.42; blade(g, at, V(Math.cos(a + t), 0.12 - Math.abs(f) * 0.03, Math.sin(a + t)).normalize(), UP, size * (1 - Math.abs(f) * 0.19), size * 0.13, -0.35, DEEP, GREEN2, 0.45, 0.12); } } }
    for (let i = 0; i < 26; i++) { const y = 0.8 + (i / 26) * 0.24, a = i * 2.4, r = 0.035 * (1.15 - i / 26); blade(b, V(Math.cos(a) * r * 0.3, y, Math.sin(a) * r * 0.3), V(Math.cos(a), 1.1, Math.sin(a)).normalize(), UP, 0.06, 0.026, 0.1, PALE, i % 4 ? col(0xa9c67e) : col(0xc98a4a), 0.5, 0.3); }
  },
  // barley: many thin stems from one root, long narrow leaves, a bristly head bowed over on each
  barley(g, b, rnd) {
    const G1 = col(0x9aa24a), G2 = col(0xd2b05c), E = col(0xd9b562), E2 = col(0xf0d58c);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.03 + 0.012 * i, h = 0.62 + rnd() * 0.16, lean = V(Math.cos(a), 0, Math.sin(a)), s = stem(g, lean.clone().multiplyScalar(r * 0.5), lean.clone().multiplyScalar(r * 2.6).add(V(0, h, 0)), lean.clone().multiplyScalar(-0.03).add(V(0, 0.1, 0)), 0.007, i % 2 ? G1 : G2, 5); blade(g, s.pts[2], lean.clone().add(V(0, 0.9, 0)).normalize(), UP, 0.22, 0.016, -0.6, G1, G2);
      const d = lean.clone().multiplyScalar(0.9).add(V(0, 0.35, 0)).normalize(), sd = V(-lean.z, 0, lean.x); for (let k = 0; k < 7; k++) { const at = s.top.clone().addScaledVector(d, k * 0.019).add(V(0, -k * k * 0.0016, 0)); for (const m of [1, -1]) { blade(b, at, d.clone().addScaledVector(sd, m * 0.55).normalize(), UP, 0.035, 0.015, 0.1, E, E2); blade(b, at, d.clone().addScaledVector(sd, m * 0.22).normalize(), UP, 0.13, 0.0035, 0.05, E2, E2); } } }
  },
  // flax: a sheaf of thin stems with narrow leaves, and sky-blue flowers of five petals
  flax(g, b, rnd) {
    for (let i = 0; i < 8; i++) { const a = i * 2.4, lean = V(Math.cos(a), 0, Math.sin(a)), s = stem(g, lean.clone().multiplyScalar(0.02), lean.clone().multiplyScalar(0.05 + 0.014 * i).add(V(0, 0.52 + rnd() * 0.14, 0)), V(0, 0.05, 0), 0.0055, GREEN2, 7); for (let k = 1; k < 7; k++) blade(g, s.pts[k], V(Math.cos(a + k * 2.4), 0.9, Math.sin(a + k * 2.4)).normalize(), UP, 0.055, 0.01, 0, GREEN, GREEN2); const up = lean.clone().multiplyScalar(0.4).add(UP).normalize(); if (i % 4 < 3) { ring(b, s.top, up, 5, 0.05, 0.05, 0.35, col(0x5f7fd0), col(0x9db8f2), { blunt: 0.9, cup: 0.1 }); dome(b, s.top, up, 0.008, 0.008, col(0xf0e6a0)); } else dome(b, s.top, up, 0.018, 0.03, col(0xb59a5a)); }
  },
  // elder: a lanky bush, leaves in fives, flat bunches of black berries on red stalks
  elder(g, b, rnd) {
    const W = col(0x8a7a5e), R = col(0x8a2f3a), K = col(0x221a33), K2 = col(0x3b2c55);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + rnd() * 0.4, lean = V(Math.cos(a), 0, Math.sin(a)), s = stem(g, lean.clone().multiplyScalar(0.03), lean.clone().multiplyScalar(0.26 + rnd() * 0.12).add(V(0, 0.62 + rnd() * 0.3, 0)), V(0, 0.16, 0), 0.016, W, 5); for (let k = 2; k < 6; k++) { const c = a + (k % 2 ? 0.8 : -0.8), d = V(Math.cos(c), 0.25, Math.sin(c)).normalize(), sd = V(-d.z, 0, d.x), at = s.pts[k]; blade(g, at.clone().addScaledVector(d, 0.1), d, UP, 0.12, 0.05, -0.2, DEEP, GREEN2, 0.4, 0.2); for (const [u, m] of [[0.05, 1], [0.05, -1], [0.1, 1], [0.1, -1]]) blade(g, at.clone().addScaledVector(d, u), d.clone().multiplyScalar(0.5).addScaledVector(sd, m).normalize(), UP, 0.09, 0.04, -0.2, DEEP, GREEN2, 0.4, 0.2); }
      const t = s.top; for (let k = 0; k < 13; k++) { const e = k * 2.4, q = 0.022 * Math.sqrt(k), at = t.clone().add(V(Math.cos(e) * q, -0.045 - q * 0.25, Math.sin(e) * q)); if (k % 3 === 0) stem(b, t, at, V(0, 0, 0), 0.0025, R, 2); dome(b, at, V(0, -1, 0), 0.013, 0.018, K, K2); dome(b, at, UP, 0.013, 0.01, K2, K2); } }
  },
  // a small crooked apple tree with hard little fruits
  apple(g, b, rnd) {
    const W = col(0x6b5844); const t = stem(g, V(0, 0, 0), V(0.05, 0.46, 0.02), V(-0.07, 0, 0.03), 0.034, W, 5);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + rnd() * 0.4, d = V(Math.cos(a), 0, Math.sin(a)), s = stem(g, t.pts[3 + (i % 3)], t.top.clone().addScaledVector(d, 0.26 + rnd() * 0.1).add(V(0, 0.16 + rnd() * 0.26, 0)), V(0, 0.08, 0), 0.012, W, 4); for (let k = 1; k < 5; k++) for (let j = 0; j < 4; j++) { const c = a + j * 1.57 + k; blade(g, s.pts[k], V(Math.cos(c), 0.45 - j * 0.15, Math.sin(c)).normalize(), UP, 0.1, 0.058, -0.15, DEEP, j % 2 ? GREEN2 : PALE, 0.5, 0.35); } const at = s.pts[3].clone().add(V(0, -0.05, 0)), c1 = i % 2 ? col(0xc2452f) : col(0xa9b548), c2 = i % 2 ? col(0xd98a4a) : col(0xc9543a); dome(b, at, UP, 0.036, 0.03, c1, c2); dome(b, at, V(0, -1, 0), 0.036, 0.034, c2, c1); }
  },
  // hops: rough stems winding up round each other, broad leaves, papery hanging cones
  hop(g, b, rnd) {
    for (let v = 0; v < 3; v++) { let p = V(Math.cos(v * 2.1) * 0.05, 0, Math.sin(v * 2.1) * 0.05); for (let i = 1; i <= 14; i++) { const a = v * 2.1 + i * 0.75, r = 0.07 + 0.03 * Math.sin(i), q = V(Math.cos(a) * r, i * 0.078, Math.sin(a) * r); stem(g, p, q, V(0, 0, 0), 0.007, col(0x6f7f45), 1); const d = V(Math.cos(a), 0.15, Math.sin(a)).normalize(); if (i % 2) for (const t of [-0.7, 0, 0.7]) blade(g, q, V(Math.cos(a + t), 0.12, Math.sin(a + t)).normalize(), UP, t ? 0.09 : 0.12, 0.055, -0.25, DEEP, GREEN2, 0.5, 0.2); else if (i > 4) { const at = q.clone().addScaledVector(d, 0.05).add(V(0, -0.02, 0)); for (let k = 0; k < 4; k++) dome(b, at.clone().add(V(0, -k * 0.017, 0)), V(0, -1, 0), 0.022 - Math.abs(k - 1) * 0.005, 0.02, col(0x9fb35e), col(0xd0d995)); } p = q; } }
  },
};
// Small meadow plants, grouped into the same two wind-animated batches as the old flora.
const globeFlower=(g,b,rnd,{h,leaf,colour,clusters=3})=>{
  leafRing(g,rnd,7,leaf,.025,DEEP,GREEN2,.45);
  for(let i=0;i<clusters;i++){
    const a=rnd()*6.28,p=stem(g,V(0,0,0),V(Math.cos(a)*.09,h*(.7+rnd()*.3),Math.sin(a)*.09),V(0,.01,0),.006,GREEN,3);
    for(let j=0;j<8;j++){
      const a=j*2.4,r=.018+.007*(j%3),at=p.top.clone().add(V(Math.cos(a)*r,(j%3)*.012,Math.sin(a)*r));
      ring(b,at,UP,5,.028,.024,.1,col(colour),col(colour).lerp(PALE,.12),{cup:.1});
    }
  }
};
KINDS.thrift=(g,b,r)=>globeFlower(g,b,r,{h:.33,leaf:.18,colour:0xe58aad,clusters:4});
KINDS.clover=(g,b,r)=>{ globeFlower(g,b,r,{h:.27,leaf:.11,colour:0xb85294,clusters:2}); for(let i=0;i<6;i++){const a=i*1.05,at=V(Math.cos(a)*.05,.09,Math.sin(a)*.05);for(let j=0;j<3;j++)blade(g,at,V(Math.cos(a+j*2.09),.3,Math.sin(a+j*2.09)).normalize(),UP,.075,.038,-.25,GREEN,GREEN2,.57,.85);}};
KINDS.trefoil=(g,b,r)=>globeFlower(g,b,r,{h:.24,leaf:.12,colour:0xeac327,clusters:3});
KINDS.yarrow=(g,b,r)=>{globeFlower(g,b,r,{h:.48,leaf:.18,colour:0xf1eac9,clusters:5});};
KINDS.meadowgrass=(g,b,r)=>{for(let i=0;i<9;i++){const a=i*2.4+r(),h=.18+r()*.35,d=V(Math.cos(a)*.3,.8,Math.sin(a)*.3).normalize();blade(g,V(Math.cos(a)*.026,0,Math.sin(a)*.026),d,UP,h,.02,-.25,col(0x7f9860),col(0xaeb27a),.35,.08);if(i%3===0){const s=stem(g,V(0,0,0),V(Math.cos(a)*.07,h+.09,Math.sin(a)*.07),V(0,0,0),.004,col(0x9c9a69),3);dome(g,s.top,UP,.012,.065,col(0xc4b282));}}};
export const FLOWERS = ['buttercup', 'campion', 'daisy', 'bluebell', 'poppy'];

const made = new Map();
// the geometry of one plant, greenery and flowers apart. `v` picks one of a few individuals, so they are not all the same.
export function plantParts(kind, v = 0) {
  const key = `${kind}${v}`;
  if (!made.has(key)) { let s = 97 + v * 131; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 4; i++) rnd(); const g = new Cut(), b = new Cut(); (KINDS[kind] || KINDS.daisy)(g, b, rnd); made.set(key, { green: g.geo(), bloom: b.geo() }); }
  return made.get(key);
}
// they nod in the wind, more at the top than at the foot
export const wind = { value: 0 };
export function plantMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = wind; sh.uniforms.uAir = U;
    // petals and leaves are thin: light comes through, so their undersides are not dark
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n      normal = normalize(vNormal);');
    sh.vertexShader = 'uniform float uT; uniform vec4 uAir;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 root = vec3(0.0);
      #ifdef USE_INSTANCING
        root = instanceMatrix[3].xyz;
      #endif
      float nod = position.y * position.y * 0.22;
      float gust = 0.55 + 0.3 * sin(dot(root.xz, uAir.xy) * 0.42 - uAir.w * 1.15) + 0.15 * sin(uAir.w * 2.1 + root.x);
      transformed.xz += uAir.xy * nod * uAir.z * (1.4 + 4.2 * gust);
      transformed.x += nod * uAir.z * 1.5 * sin(uAir.w * 3.1 + root.x * 1.7 + root.z);
      transformed.z += nod * uAir.z * 1.5 * cos(uAir.w * 2.7 + root.z * 1.9);`);
  };
  return m;
}
// which kind a planted or picked thing is: by its name if it says, otherwise one of the wild flowers, always the same for the same plant
export function kindFor(name, species, h) {
  if (KINDS[species] && species !== 'daisy') return species;
  if (species === 'hemp' || /\b(hemp|cannabis|marijuana|weed)\b/i.test(name || '')) return 'hemp';
  return FLOWERS.find((k) => new RegExp(`\\b${k}`, 'i').test(name || '')) || FLOWERS[Math.floor(h * FLOWERS.length) % FLOWERS.length];
}
