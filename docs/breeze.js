// The wind, for everything that can be moved by it. How hard it blows and where from is the island's own weather (worker/src/climate.js), and this is what is seen of it:
// leaves and stems lean away from it, give and come back as the gusts go over, and when it blows harder there are bits in the air. On a still day nothing stirs.
// The frog cannot change this file.
import * as THREE from 'three';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzn';
// x, z: which way it is going. s: how hard, 0 still, 0.33 a breeze, 1 a gale. run: how far it has blown by now, so that its pace can change without a jump
export const air = { x: 0.77, z: 0.64, s: 0, run: 0 };
export const airUniform = { value: new THREE.Vector4(0.77, 0.64, 0, 0) };
const U = airUniform, FROM = 230;
export function blow(w, dt) {
  const k = Number(w && w.windKmh) || 0, want = Math.min(1.35, Math.max(0, k - 3) / 38), a = ((Number.isFinite(w && w.windFrom) ? w.windFrom : FROM) + 180) * Math.PI / 180, e = 1 - Math.exp(-dt * 0.5);
  air.s += (want - air.s) * e; const x = air.x + (Math.sin(a) - air.x) * e, z = air.z + (-Math.cos(a) - air.z) * e, l = Math.hypot(x, z) || 1; air.x = x / l; air.z = z / l; air.run += dt * (0.5 + 2.2 * air.s); U.value.set(air.x, air.z, air.s, air.run);
}
// how strong it is just here, just now (the same sum as in the shader below)
export const gustAt = (x, z) => { const a = x * air.x + z * air.z; return 0.55 + 0.3 * Math.sin(a * 0.42 - air.run * 1.15) + 0.15 * Math.sin(a * 0.95 + (x - z) * 0.23 - air.run * 2.1); };
const HEAD = `uniform vec4 uAir;
float airGust(vec2 p) { float a = dot(p, uAir.xy); return 0.55 + 0.3 * sin(a * 0.42 - uAir.w * 1.15) + 0.15 * sin(a * 0.95 + (p.x - p.y) * 0.23 - uAir.w * 2.1); }
`;
// lean: how far all of it goes over. hang: how much further the loose end goes (a stem by its height, a hanging twig by its depth). flutter: how the leaves shiver
export function windy(mat, { lean = 0, hang = 0, up = 1, flutter = 0 } = {}) {
  const f = (v) => v.toFixed(4), before = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (before) before.call(mat, sh, r); sh.uniforms.uAir = U; sh.vertexShader = HEAD + sh.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(transformed, 1.0);
      ${flutter ? `mvPosition.xyz += normal * ${f(flutter)} * uAir.z * sin(uAir.w * 9.0 + position.x * 23.0 + position.y * 17.0 + position.z * 29.0);` : ''}
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition; vec2 airRoot = instanceMatrix[3].xz;
      #else
        vec2 airRoot = modelMatrix[3].xz;
      #endif
      mvPosition = modelMatrix * mvPosition;
      float airG = airGust(airRoot), airH = clamp(${f(up)} * position.y, 0.0, 1.6), airK = uAir.z * (${f(lean)} + ${f(hang)} * airH * airH);
      mvPosition.xz += uAir.xy * airK * (0.25 + 1.1 * airG) + vec2(-uAir.y, uAir.x) * airK * 0.22 * sin(uAir.w * 2.6 + airRoot.x * 1.3 + airRoot.y);
      mvPosition.y -= airK * airH * 0.16 * airG;
      mvPosition = viewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
  };
  mat.customProgramCacheKey = () => `air${lean}|${hang}|${up}|${flutter}|${before ? 1 : 0}`; return mat;
}
// what it carries along: a dead leaf now and then in a breeze, and a good many in a gale
export function makeDrift(scene) {
  const N = 34, geo = new THREE.CircleGeometry(0.055, 6); geo.scale(1.45, 0.8, 1); const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide }), N), c = new THREE.Color(), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(); m.frustumCulled = false;
  const r = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; for (let i = 0; i < N; i++) m.setColorAt(i, c.set(['#9c6b3a', '#a9803f', '#8a5a34', '#b08d4a', '#7f8d4a'][i % 5])); scene.add(m); const long = 22;
  return { update(t, at) {
    const n = air.s < 0.2 ? 0 : Math.min(N, Math.round(2 + Math.max(0, air.s - 0.2) * 30)); m.count = n; m.visible = n > 0; if (!n) return;
    for (let i = 0; i < n; i++) { const go = (r(i, 1) * long + air.run * (1.1 + r(i, 2) * 0.8) * 1.6) % long, u = go / long, side = (r(i, 3) - 0.5) * 13 + Math.sin(air.run * 0.7 + i) * 0.8, along = go - long / 2, x = at.x + air.x * along - air.z * side, z = at.z + air.z * along + air.x * side, hop = Math.abs(Math.sin(air.run * (0.8 + r(i, 4) * 0.7) + i * 2.1)), fade = Math.min(1, u * 8, (1 - u) * 8);
      P.set(x, Math.max(-0.1, heightAt(x, z)) + 0.08 + hop * (0.25 + 1.5 * air.s * r(i, 5)), z); E.set(air.run * (2 + r(i, 6) * 3) + i, air.run * 1.3 + i * 2, Math.sin(air.run * 2 + i)); m.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S.setScalar(Math.max(0.001, fade) * (0.8 + r(i, 7) * 0.6)))); }
    m.instanceMatrix.needsUpdate = true; } };
}
