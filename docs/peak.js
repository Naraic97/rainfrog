// The high peak in the north-west (terrain.js has its shape): the colour of its rock, what lies on it, and the slab that juts out over the path. (The snow on it comes and goes with the weather: snowlie.js.) Plain scenery from a fixed seed,
// given as it lies now. The frog cannot change this file.
import { heightAt, peakWay, PEAK, RILLS } from './terrain.js?v=20261221zzzzzzzzzzzzs';
import { SHELTERS, PEAK_WAY } from './life.js?v=20261221zzzzzzzzzzzzs';
import { windy } from './breeze.js?v=20261221zzzzzzzzzzzzs';
const ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const onPeak = (x, z) => Math.hypot(x - PEAK.x, z - PEAK.z) < PEAK.r + 1;
// the colour of the ground there (multiplies the grass green). steep: 0 on the flat
export function peakTint(c, x, z, h, steep) {
  const r = Math.hypot(x - PEAK.x, z - PEAK.z); if (r > PEAK.r + 1.2 || h < 0.4) return;
  const mix = (R, G, B, k) => { c.r += (R - c.r) * k; c.g += (G - c.g) * k; c.b += (B - c.b) * k; }, spot = 0.3 * Math.sin(x * 2.9 + z * 1.7) + 0.2 * Math.sin(x * 1.3 - z * 3.7) + 0.12 * Math.sin(x * 7.1 + z * 6.3);
  const bed = 0.5 + 0.5 * Math.sin((h * 6.2832) / 0.82 + 0.5 * Math.sin(x * 0.8 - z * 0.6) + 0.8 * spot), way = 1 - ease(0.45, 0.8, peakWay(x, z).d), g = 0.6 + 0.42 * bed + 0.1 * spot;
  mix(g, g * 0.79, g * 1.16, Math.max(ease(1.5, 2.6, h + spot), 0.9 * ease(0.16, 0.34, steep)) * (1 - ease(PEAK.r, PEAK.r + 1.2, r)));
  mix(1.32, 0.98, 1.2, way * 0.75 * ease(0.3, 1, h));
}
export function makePeak(THREE, { batch, std, stoneG, grassG }) {
  let a0 = 24681; const over = new THREE.Group(); const rand = () => { a0 = (a0 * 16807) % 2147483647; return a0 / 2147483647; }, pick = (l) => l[Math.floor(rand() * l.length)], solids = [];
  const some = (n, tries, f) => { const out = []; for (let i = 0; i < tries && out.length < n; i++) { const t = f(); if (t) out.push(t); } return out; };
  const spot = () => { const a = rand() * 6.283, r = 1.4 + Math.sqrt(rand()) * (PEAK.r - 0.8), x = PEAK.x + Math.cos(a) * r, z = PEAK.z + Math.sin(a) * r; return { x, z, y: heightAt(x, z), way: peakWay(x, z).d }; };
  const greys = [0x8d8c8e, 0x9b9996, 0x747579, 0xa5a19b, 0x67686d];
  // blocks that have come off it, thickest at the foot, and a few that stand out of the snow
  const blocks = some(150, 4000, () => { const p = spot(); if (p.way < 1.15 || Math.hypot(p.x - PEAK.x + 1.1, p.z - PEAK.z - 7) < 1.8 || Math.hypot(p.x - SHELTERS.peak.x, p.z - SHELTERS.peak.z) < 1.7 || p.y < 0.3 || rand() < p.y / 18) return null; let k = 0.2 + rand() * rand() * 0.85; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => p.y - heightAt(p.x + dx * 0.45 * k, p.z + dz * 0.45 * k) > 0.55 * k + 0.1)) k *= 0.35; if (k > 0.5 && p.way < 1.75 + 0.45 * k) k = 0.48; /* the big ones leave him room to go by */ return { ...p, k, y: p.y + 0.1 * k, sx: k * (1 + rand() * 0.5), sy: k * (0.7 + rand() * 0.7), sz: k, rx: rand() * 0.5, ry: rand() * 6, rz: rand() * 0.5, c: pick(greys) }; });
  for (const b of blocks) if (b.k > 0.5) solids.push({ x: b.x, z: b.z, r: 0.45 * b.k }); batch(stoneG, std(0xffffff, { vertexColors: true }), blocks, true);
  const scree = some(700, 8000, () => { const p = spot(); return p.way < 0.35 || p.y < 0.5 || p.y > 12 ? null : { ...p, y: p.y + 0.02, sx: 0.04 + rand() * rand() * 0.14, sy: 0.04 + rand() * 0.06, sz: 0.05 + rand() * 0.08, ry: rand() * 6, c: pick(greys) }; }); batch(stoneG, std(0xffffff, { vertexColors: true }), scree, true);
  // short dry grass in the cracks, as far up as anything grows
  batch(grassG, windy(std(0xffffff, { side: THREE.DoubleSide }), { hang: 0.6 }), some(320, 6000, () => { const p = spot(); return p.way < 0.6 || p.y < 1 || p.y > 8 || rand() < (p.y - 1) / 7.5 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => p.y - heightAt(p.x + dx * 0.2, p.z + dz * 0.2) > 0.35) ? null : { ...p, sx: 0.8, sy: 0.35 + rand() * 0.35, rx: (rand() - 0.5) * 0.6, rz: (rand() - 0.5) * 0.6, c: pick([0xb0ad70, 0x9aab66, 0xc0b27c]) }; }), true);
  // the overhang: one great slab let into the side of the mountain above the path, resting on a block at its far end, with dry grit under it
  { const q = SHELTERS.peak, out = Math.atan2(q.z - PEAK.z, q.x - PEAK.x), y = heightAt(q.x, q.z), at = (along, off, up) => ({ x: q.x + Math.cos(out) * off - Math.sin(out) * along, z: q.z + Math.sin(out) * off + Math.cos(out) * along, y: y + up });
    // rough slabs: a block with every corner knocked a little out of true, thinner toward the edge that hangs free
    const slab = (w, h, d, n) => { const g = new THREE.BoxGeometry(w, h, d, 5, 2, 5), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), j = (a) => 0.09 * Math.sin(X * 3.1 * a + Y * 5.3 + Z * 4.7 * a + n * a), edge = Math.max(0, Z / d + 0.1), k = 1 - 0.35 * (2 * X / w) ** 4 * edge; p.setXYZ(i, X * k + j(1), Y * (1 - 0.75 * edge) + j(1.7) * 0.8, Z * (1 - 0.16 * (2 * X / w) ** 2) + j(2.3)); } g.computeVertexNormals(); return g; };
    const put = (g, t) => { const o = new THREE.Mesh(g, std(t.c, { flatShading: true })); o.position.set(t.x, t.y, t.z); o.rotation.set(t.rx, Math.PI / 2 - out + (t.turn || 0), 0, 'YXZ'); o.castShadow = o.receiveShadow = true; over.add(o); };
    put(slab(3.2, 0.85, 3.2, 1), { ...at(0, -0.75, 2.1), rx: 0.08, c: 0x918f8a }); put(slab(2.4, 0.8, 2.1, 4), { ...at(-0.25, -1.25, 2.72), rx: 0.14, turn: 0.15, c: 0x9b9994 }); }
  // the old ice the water comes from: grey-white, dirty at its edges, lying in shaded clefts high on the south face
  batch(new THREE.IcosahedronGeometry(0.5, 1), std(0xffffff, { roughness: 0.25, flatShading: true }), RILLS.slice(0, 2).flatMap(([q]) => Array.from({ length: 12 }, (_, i) => { const a = i * 2.4, r = 0.17 * Math.sqrt(i), x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r * 0.7, k = 1.1 - i * 0.05; return { x, z, y: heightAt(x, z) + 0.05, sx: k, sy: k * 0.34, sz: k * 0.8, ry: a, c: i % 4 === 3 ? 0xa9b4b8 : i % 2 ? 0xd4ecf4 : 0xeaf7fb }; })));
  return { solids, over };
}
// the marks the hare left in the snow along the path (worker/src/hare.js says where they start): two long ones side by side in front, two small ones behind, and then a leap
export function makeTracks(THREE, scene) {
  let mesh = null, sig = null;
  return { sync(T) {
    const k0 = T ? T.k : null; if (k0 === sig) return; sig = k0; if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; } if (k0 === null) return;
    const g = new THREE.CircleGeometry(1, 14); g.rotateX(-Math.PI / 2); mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x8fa3bd, roughness: 1, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), 40); mesh.frustumCulled = false; mesh.renderOrder = 1;
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T3 = new THREE.Quaternion(), P = new THREE.Vector3(), N = new THREE.Vector3(), S = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); let n = 0;
    for (let j = 0; j < 10; j++) { const k = Math.min(148, k0 + j * 2.1), i = Math.floor(k), a = PEAK_WAY[i], b = PEAK_WAY[i + 1], yaw = Math.atan2(b.x - a.x, b.z - a.z), x0 = a.x + (b.x - a.x) * (k - i), z0 = a.z + (b.z - a.z) * (k - i), c = Math.cos(yaw), s = Math.sin(yaw);
      for (const [u, v, w, l] of [[0.09, 0.16, 0.045, 0.13], [-0.09, 0.16, 0.045, 0.13], [0.02, -0.1, 0.035, 0.05], [-0.015, -0.26, 0.035, 0.05]]) { const x = x0 + u * c + v * s, z = z0 - u * s + v * c, e = 0.1; N.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); T3.setFromUnitVectors(up, N); Q.setFromAxisAngle(up, yaw).premultiply(T3); M.compose(P.set(x, heightAt(x, z) + 0.015, z), Q, S.set(w, 1, l)); mesh.setMatrixAt(n++, M); } }
    mesh.count = n; scene.add(mesh);
  } };
}
// Far things are paler: the air between, with whatever is in it, takes on the colour of the sky. The island is small, so it is told to do this to the mountain alone, from well before the
// plain fog would. Nothing changes close to, or looking down on the whole island from high up.
export function hazePeak(THREE) {
  const C = THREE.ShaderChunk, f = (v) => v.toFixed(2);
  C.fog_pars_vertex += '\n#ifdef USE_FOG\n varying vec3 vHazeAt;\n#endif';
  C.fog_vertex += '\n#ifdef USE_FOG\n vHazeAt = (mvPosition.xyz - viewMatrix[3].xyz) * mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment += '\n#ifdef USE_FOG\n varying vec3 vHazeAt;\n#endif';
  C.fog_fragment += `\n#ifdef USE_FOG\n if (fogNear < 100.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 0.74 * (1.0 - smoothstep(${f(PEAK.r - 1)}, ${f(PEAK.r + 2)}, distance(vHazeAt.xz, vec2(${f(PEAK.x)}, ${f(PEAK.z)})))) * smoothstep(9.0, 28.0, vFogDepth));\n#endif`;
}
// how much further round the view has to go so that the mountain is not in front of what is looked at: 0 nearly everywhere. was: how much it was, so that it does not jump from one side to the other
export function roundPeak(at, yaw, dist, pitch, was = 0) {
  if (Math.hypot(at.x - PEAK.x, at.z - PEAK.z) > PEAK.r + dist + 1) return 0; const flat = dist * Math.cos(pitch), up = dist * Math.sin(pitch);
  const hid = (a) => { let n = -9; for (let i = 2; i <= 14; i++) { const u = i / 14, x = at.x + Math.sin(a) * flat * u, z = at.z + Math.cos(a) * flat * u; n = Math.max(n, heightAt(x, z) - (at.y - 0.2 + up * u)); } return n > -0.15; };
  if (!hid(yaw)) return 0; const side = was < 0 ? -1 : 1; for (let o = 0.15; o <= 3.15; o += 0.15) { if (!hid(yaw + side * o)) return side * (o + 0.4); if (Math.abs(was) < 0.1 && !hid(yaw - side * o)) return -side * (o + 0.4); } return 0;
}
