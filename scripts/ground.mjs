// Goes over the whole island and says what does not rest on the ground: anything that hangs in the air on the low side of a slope, or is swallowed by it.
//   node scripts/ground.mjs           says what it found (worker/test.mjs runs this)
//   node scripts/ground.mjs --all     with the worst of every kind
// Nothing here knows where the hills are, so it holds for any ground that docs/terrain.js makes.
import { register } from 'node:module';
const docs = new URL('../docs/', import.meta.url), bad = [], said = [], all = process.argv.includes('--all');
// "three" is the page's own copy, and the ?v= on the page's imports is left off, so that everything here shares one of each module
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, n) { if (s === 'three') return { url: ${JSON.stringify(new URL('vendor/three.min.js', docs).href)}, format: 'module', shortCircuit: true }; const r = await n(s, c); return r.url.includes('/docs/') ? { ...r, url: r.url.split('?')[0], format: 'module' } : r; }`));
const pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {}, width: 9, data: new Uint8ClampedArray(4 * 512 * 512) })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ getContext: () => pen, style: {} }) }; globalThis.window = { addEventListener() {}, dispatchEvent() {} };
const at = (f) => import(new URL(f, docs).href), THREE = await import('three');
const T = await at('terrain.js'), S = await at('stance.js'), R = await at('resting.js'), L = await at('life.js');
const v = new THREE.Vector3(), M = new THREE.Matrix4(), n2 = (x) => Math.round(x * 100) / 100;
const note = (what, x, z, how) => bad.push(`${what} at ${n2(x)}, ${n2(z)}: ${how}`);
// the points of a thing with how high each is over the ground, and which of them are its foot (its lowest layer, allowing for the way it is tipped)
function look(list, x, z) {
  const pts = []; for (const [geo, m] of list) { const p = geo.attributes.position, step = Math.max(1, Math.floor(p.count / 260)); for (let i = 0; i < p.count; i += step) { v.fromBufferAttribute(p, i).applyMatrix4(m); pts.push([v.x, v.y, v.z]); } }
  let r = 0.05; for (const p of pts) r = Math.max(r, Math.hypot(p[0] - x, p[2] - z)); const t = R.tipOf(x, z, Math.min(1.2, r)); let lo = Infinity; for (const p of pts) lo = Math.min(lo, p[3] = p[1] - t.x * (p[0] - x) - t.z * (p[2] - z));
  let low = Infinity, foot = -Infinity, top = -Infinity; for (const p of pts) { const g = p[1] - S.standAt(p[0], p[2]); low = Math.min(low, g); top = Math.max(top, g); if (p[3] < lo + 0.03) foot = Math.max(foot, g); } return { low, foot, top, steep: Math.hypot(t.x, t.z), x, z };
}
const partsOf = (g) => { g.updateMatrixWorld(true); const l = []; g.traverse((o) => { if (!o.isMesh || !o.geometry || !o.visible) return; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); l.push([o.geometry, M.clone().premultiply(o.matrixWorld)]); } else l.push([o.geometry, o.matrixWorld]); }); return l; };

// (nobody stands on the steep of the high peak or puts anything down there. The path up it is ground like any other, and is looked over by itself)
const onPeak = (x, z) => Math.hypot(x - L.PEAK.x, z - L.PEAK.z) < 11.6;

// ---- the ground itself: no steps in it, and drawn where it really is ----
{ let jump = 0, where = ''; const walk = (cx, cz, R0) => { for (let a = 0; a < 6.283; a += 0.05) for (let r = 0; r < R0; r += 0.05) { const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, d = Math.abs(S.standAt(x, z) - S.standAt(x + 0.01, z)); if (d > jump && !L.steepAt({ x, z })) { jump = d; where = `${n2(x)}, ${n2(z)}`; } } }; walk(0, 0, L.ISLAND_RADIUS); walk(L.ISLE.x, L.ISLE.z, 14); said.push(`biggest step in the ground ${jump.toFixed(3)} at ${where}`); if (jump > 0.06) bad.push(`the ground jumps ${jump.toFixed(2)} at ${where}`); }

// ---- everything that grows or lies there ----
const scene = new THREE.Scene(), makers = { wilds: async () => (await at('wilds.js')).makeWilds(THREE, scene, {}), flora: async () => (await at('flora.js')).makeFlora(THREE, scene), trees: async () => (await at('trees.js')).makeTrees(THREE, scene), scenery: async () => (await at('things/scenery.js')).default({ THREE, scene, frog: new THREE.Group(), onFrame() {} }) };
for (const [name, make] of Object.entries(makers)) { const had = new Set(scene.children); await make(); let k = 0;
  for (const im of scene.children) { if (had.has(im) || !im.isInstancedMesh) continue; k += 1; const seen = [], step = Math.max(1, Math.floor(im.count / 700)); for (let i = 0; i < im.count; i += step) { im.getMatrixAt(i, M); if (Math.abs(M.determinant()) < 1e-10) continue; const m = M.clone(); seen.push(look([[im.geometry, m]], m.elements[12], m.elements[14])); }
    // a batch is of things that stand on the ground if it does so where the ground is level. (Blossoms, crowns and the like never touch it)
    const level = seen.filter((q) => q.steep < 0.12).map((q) => q.low).sort((a, b) => a - b), rooted = level.length > 0 && level[Math.floor(level.length * 0.8)] < 0.02; if (!rooted) continue;
    const own = level.length ? seen.filter((q) => q.steep < 0.12).reduce((a, q) => Math.max(a, q.foot), 0) : 0, worst = seen.reduce((a, q) => (q.foot > a.foot ? q : a), seen[0]); said.push(`${name} ${k} ${im.geometry.type} (${seen.length}): foot at most ${n2(worst.foot)} off the ground, ${n2(own)} where it is level`);
    if (name === 'trees' && im.geometry.type !== 'CylinderGeometry') continue;
    for (const q of seen) if (q.low > (onPeak(q.x, q.z) ? 0.12 : 0.05) && q.low > own + 0.02) note(`${name} ${k} (${im.geometry.type})`, q.x, q.z, `hangs ${n2(q.low)} over the ground`); else if (q.foot > Math.max(0.12, own + 0.06) && q.low > -0.02) note(`${name} ${k} (${im.geometry.type})`, q.x, q.z, `one side is ${n2(q.foot)} off the ground`); } }

// (a stiff thing lies across the crest of a hill with its ends clear of it, so more is let pass there)
// ---- anything that can be put down, built, or walk, on every kind of ground there is ----
const mat = new THREE.MeshBasicMaterial(), box = (w, h, d, x = 0, y = h / 2, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }, group = (...l) => { const g = new THREE.Group(); g.add(...l); return g; }, tube = (r, h) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 12), mat); m.position.y = h / 2; return m; };
const KINDS = {
  cup: [R.settle, () => group(tube(0.12, 0.25))], slab: [R.settle, () => group(box(0.9, 0.1, 0.6))], sticks: [R.settle, () => group(...[-0.2, 0, 0.2].map((z) => box(1.1, 0.05, 0.05, 0, 0.025, z)))], mat: [R.settle, () => group(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 1.2, 8, 1, 6).translate(0, 0.025, 0), mat))], cairn: [R.settle, () => group(...[0.26, 0.19, 0.12].map((r, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat); m.position.y = 0.2 + i * 0.16; return m; }))],
  poles: [R.settle, () => group(...[-0.2, 0, 0.2].map((z) => box(1.1, 0.05, 0.05, 0, 0.025, z))), true],
  roof: [R.settle, () => group(box(1.5, 0.05, 1.2, 0, 0.45, 0), box(0.1, 0.45, 0.1, -0.6), box(0.1, 0.45, 0.1, 0.6))],
  post: [R.found, () => group(tube(0.04, 1.1))], bench: [R.found, () => group(box(0.8, 0.07, 0.32, 0, 0.33), box(0.07, 0.3, 0.28, -0.32), box(0.07, 0.3, 0.28, 0.32))], hut: [R.found, () => group(tube(0.95, 1.4))], wall: [R.follow, () => group(...[-1.2, -0.6, 0, 0.6, 1.2].map((x) => box(0.6, 0.5, 0.4, x)))],
};
const spots = []; for (const [c, r] of [[L.LAND, 32.2], [L.ISLE, 11]]) for (let x = -r; x <= r; x += 1.1) for (let z = -r; z <= r; z += 1.1) if (Math.hypot(x, z) < r && T.heightAt(c.x + x, c.z + z) > -0.3 && !onPeak(c.x + x, c.z + z)) spots.push([c.x + x, c.z + z]);
for (const [name, [put, make, stiff]] of Object.entries(KINDS)) { let worst = 0, deep = 0; const proto = make(); spots.forEach(([x, z], i) => { const g = put === R.settle ? proto : make(); /* the same one, set down again and again */ if (!proto.userData.shapes) proto.userData.shapes = proto.children.map((c) => c.geometry);
  put(THREE, g, x, z, i * 0.7, stiff); const u = R.underside(THREE, g), inv = (g.updateMatrixWorld(true), g.matrixWorld), list = partsOf(g), q = look(list, x, z); worst = Math.max(worst, q.low); let off = 0; const base = u.pts.filter((p) => p[1] < u.lo + 0.02); if (put === R.settle) for (const p of base) { v.set(...p).applyMatrix4(inv); off = Math.max(off, v.y - S.standAt(v.x, v.z)); } if (list.some(([geo]) => !proto.userData.shapes || !proto.userData.shapes.includes(geo))) off = Math.min(off, q.foot); deep = Math.max(deep, off);
  if (q.low > 0.03) note(name, x, z, `hangs ${n2(q.low)} over the ground`); else if (off > (stiff ? 0.35 : 0.12)) note(name, x, z, `one side is ${n2(off)} off the ground`); if (q.top < u.h * 0.45) note(name, x, z, `only ${n2(q.top)} of ${n2(u.h)} shows`); }); said.push(`${name}: ${spots.length} spots, lowest point at most ${n2(worst)} up, foot at most ${n2(deep)} up`); }
// Quill's nest, and a wall of each kind he builds round it. (On a bank it is dug in on purpose, den.js, so only what floats counts, and only where he could settle)
{ const { makeDen } = await at('den.js'), sc = new THREE.Scene(), den = makeDen(THREE, sc, T.heightAt); let worst = 0, n = 0; for (const [x, z] of spots.filter((_, i) => i % 3 === 0)) { const t = R.tipOf(x, z, 1); if (Math.hypot(t.x, t.z) > 0.35) continue; n += 1; const Q = { denAt: { x, z }, den: 2, built: [{ kind: 'stones', side: 'left', n: 1 }, { kind: 'log', side: 'back', n: 1 }, { kind: 'earth', side: 'right', n: 1 }], nest: {} }; den.draw(Q); den.group.updateMatrixWorld(true);
  den.group.children.forEach((o, i) => { if (!o.isInstancedMesh || i < 3) return; for (let j = 0; j < o.count; j++) { o.getMatrixAt(j, M); const q = look([[o.geometry, M.clone().premultiply(o.matrixWorld)]], x, z); worst = Math.max(worst, q.low); if (q.low > 0.13) note("Quill's nest", x, z, `a piece hangs ${n2(q.low)} over the ground`); } }); } said.push(`Quill's nest: ${n} spots, pieces at most ${n2(worst)} up`); }
// whoever walks (Quill puts each foot up or down as well, quill.js): small steps all over, and no foot in the air or under the turf, and no twitch from one step to the next
{ const stance = S.makeStance(THREE), g = new THREE.Group(); for (const [who, k, r] of [['Quill', 0.7, 0.18], ['a visitor', 0.9, 0.2]]) { let gap = 0, twitch = 0; for (let a = 0; a < 6.283; a += 0.35) { const tip = { x: 0, z: 0 }; let was = null; for (let s = -31.6; s < 31.6; s += 0.03) { const x = L.LAND.x + Math.cos(a) * s, z = L.LAND.z + Math.sin(a) * s; if (onPeak(x, z)) { was = null; continue; } stance.stand(g, x, z, -a + Math.PI / 2, tip, 0.02, k, r); g.updateMatrixWorld(true); for (const [fx, fz] of [[-0.15, 0.1], [0.15, 0.1]]) { v.set(fx, 0, fz).applyMatrix4(g.matrixWorld); const d = v.y - S.standAt(v.x, v.z); if (Math.abs(d) > gap) gap = Math.abs(d); if (Math.abs(d) > 0.13 + (who === 'Quill' ? 0.05 : 0)) note(who, x, z, `a foot is ${n2(d)} off the ground`); }
  if (was !== null) twitch = Math.max(twitch, Math.abs(g.position.y - was)); was = g.position.y; } } said.push(`${who}: feet at most ${n2(gap)} off, ${n2(twitch)} up or down in a step`); if (twitch > 0.12) bad.push(`${who} twitches ${n2(twitch)} in one step`); } }
if (all || bad.length) console.log(said.join('\n'));
if (bad.length) { const by = new Map(); for (const b of bad) { const k = b.split(' at ')[0]; by.set(k, [...(by.get(k) || []), b]); } for (const [k, l] of by) console.log(`\n${k}: ${l.length}\n  ${l.slice(0, 4).join('\n  ')}`); }
console.log(bad.length ? `\n${bad.length} things do not rest on the ground` : 'everything rests on the ground'); process.exit(bad.length ? 1 : 0);
