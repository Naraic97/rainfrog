// The cafe's glass roof: two slopes of panes with a sheen on them, so that it can be seen that there is one, and still he can be seen through it.
// In the rain drops land on it, run down the slope and fall from the edge. Only drawing, no data. The frog cannot change this file.
import { CAFE, HOME, SHED } from './life.js?v=20261221zzzzzzzzzzb';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzb';

export const EAVE = 2.08, RIDGE = 2.56; // how high the glass is at the edge and in the middle
const OVER = 0.17, HALF = CAFE.hd + OVER, SLOPE = Math.hypot(HALF, RIDGE - EAVE);
export const roofAt = (z) => RIDGE - (RIDGE - EAVE) * Math.min(1, Math.abs(z) / HALF);
const U = { t: { value: 0 }, wet: { value: 0 } };
const homeY = heightAt(HOME.x, HOME.z) + HOME.lift;

// is this spot under a roof: in the cafe, the workshop or his home? No rain or snow is drawn there
export function sheltered(x, y, z) {
  if (y > 3) return false;
  const l = CAFE.local({ x, z });
  if (Math.abs(l.x) < CAFE.hw + OVER && Math.abs(l.z) < HALF && y < roofAt(l.z)) return true;
  if (Math.hypot(x - HOME.x, z - HOME.z, (y - homeY) * (HOME.r / 2.55)) < HOME.r - 0.1) return true;
  const a = (x - SHED.x) * SHED.oz - (z - SHED.z) * SHED.ox, b = (x - SHED.x) * SHED.ox + (z - SHED.z) * SHED.oz;
  return y < 1.8 && Math.abs(a) < 1.42 && Math.abs(b) < 1.12;
}

const GLSL = `
uniform float uT; uniform float uWet; varying vec2 vPane;
float gh(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
// x: rings where drops have just landed, y: drops running down and the wet they leave
vec2 rainOn(vec2 p) {
  float land = 0.0, run = 0.0;
  for (int i = 0; i < 2; i++) {
    vec2 q = p / 0.34 + float(i) * vec2(3.37, 7.71), id = floor(q); float h = gh(id + float(i) * 17.0), c = uT * 1.1 + h * 9.0, n = floor(c), k = fract(c);
    if (gh(id + n * 0.37) > uWet * 0.42) continue;
    float r = length(fract(q) - 0.5 - 0.22 * (vec2(gh(id + n), gh(id - n)) - 0.5)) * 0.34;
    land = max(land, (smoothstep(0.022, 0.0, abs(r - 0.015 - k * 0.09)) + smoothstep(0.03, 0.0, r) * step(k, 0.25)) * (1.0 - k));
  }
  float col = floor(p.x / 0.15), h = gh(vec2(col, 3.0));
  if (h < 0.25 + uWet * 0.6) {
    float x = fract(p.x / 0.15) - 0.5 - 0.18 * sin(p.y * 5.0 + h * 40.0), head = fract(uT * (0.16 + 0.2 * h) + h * 7.0) * (LONG + 0.9), back = head - p.y;
    run = smoothstep(0.17, 0.03, abs(x)) * (back > 0.0 ? 0.5 * smoothstep(0.9, 0.0, back) : 0.0) + smoothstep(0.045, 0.02, length(vec2(x * 0.15, back)));
  }
  return vec2(land, run * smoothstep(0.0, 0.3, uWet));
}`;

export function makeCafeRoof(THREE, group, dark) {
  const glass = (long, roof) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xcfe8f2, roughness: 0.2, transparent: true, opacity: roof ? 0.17 : 0.14, side: THREE.DoubleSide, depthWrite: false });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = U.t; sh.uniforms.uWet = U.wet;
      sh.vertexShader = `attribute vec2 pane; varying vec2 vPane;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane = pane;')}`;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>${GLSL.replace('LONG', long.toFixed(3))}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  float slant = vPane.x * 0.75 + vPane.y * 0.65 + (cameraPosition.x - cameraPosition.z) * 0.05, band = fract(slant / 2.1);
  float sheen = smoothstep(0.0, 0.05, band) * smoothstep(0.3, 0.24, band) + 0.7 * smoothstep(0.36, 0.38, band) * smoothstep(0.44, 0.42, band);
  float edge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.0);
  float lit = ${roof ? '0.17' : '0.08'} * sheen + 0.22 * edge;
  vec2 drops = rainOn(vPane); float water = clamp(drops.x * ${roof ? '0.75' : '0.0'} + drops.y * ${roof ? '0.55' : '0.3'}, 0.0, 0.8);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), clamp(sheen * 0.8 + water, 0.0, 1.0)); diffuseColor.a = clamp(diffuseColor.a + lit + water, 0.0, 0.85);`);
    };
    m.customProgramCacheKey = () => `cafe-glass${roof ? 'R' : 'W'}${long.toFixed(3)}`;
    return m;
  };
  // a pane with its own measure in metres: across, and down from the top
  const pane = (w, h, mat) => {
    const geo = new THREE.PlaneGeometry(w, h), P = geo.attributes.position, a = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { a[i * 2] = P.getX(i) + w / 2; a[i * 2 + 1] = h / 2 - P.getY(i); }
    geo.setAttribute('pane', new THREE.BufferAttribute(a, 2));
    return new THREE.Mesh(geo, mat);
  };
  const wide = 2 * CAFE.hw + 0.3, roof = glass(SLOPE, true), tilt = Math.atan2(RIDGE - EAVE, HALF);
  const wood = new THREE.MeshStandardMaterial({ color: dark, roughness: 0.9 }), white = new THREE.MeshStandardMaterial({ color: 0xe9ece2, roughness: 0.7 });
  const bar = (w, h, d, mat, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.x = rx; group.add(m); return m; };
  for (const s of [-1, 1]) {
    const p = pane(wide, SLOPE, roof), mid = (RIDGE + EAVE) / 2;
    p.position.set(0, mid, (s * HALF) / 2); p.rotation.set(-Math.PI / 2 + tilt, 0, 0);
    if (s < 0) { p.rotation.set(-Math.PI / 2 + tilt, 0, 0); const turn = new THREE.Group(); turn.rotation.y = Math.PI; p.position.z = HALF / 2; turn.add(p); group.add(turn); } else group.add(p);
    // the four rafters under the glass, and thin white bars between the panes. Few and thin, so they do not hide him from above
    for (let i = 0; i < 4; i++) bar(0.07, 0.07, SLOPE, wood, -CAFE.hw + 0.1 + (i * (2 * CAFE.hw - 0.2)) / 3, mid - 0.05, (s * HALF) / 2, s * tilt);
    for (let i = 0; i < 3; i++) bar(0.03, 0.03, SLOPE, white, -CAFE.hw + 0.1 + ((i + 0.5) * (2 * CAFE.hw - 0.2)) / 3, mid + 0.01, (s * HALF) / 2, s * tilt);
    bar(wide, 0.03, 0.03, white, 0, mid + 0.01, (s * HALF) / 2);
    bar(wide, 0.05, 0.05, white, 0, EAVE, s * HALF);
  }
  bar(wide, 0.07, 0.09, white, 0, RIDGE + 0.01, 0);
  // the two ends, up to the ridge
  for (const s of [-1, 1]) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, EAVE - 0.08, -HALF, 0, EAVE - 0.08, HALF, 0, RIDGE, 0]), 3));
    geo.setAttribute('pane', new THREE.BufferAttribute(new Float32Array([0, 0.5, 2 * HALF, 0.5, HALF, 0]), 2)); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, glass(1, false)); m.position.x = s * CAFE.hw; group.add(m);
  }
  // what runs off falls from the two edges
  const N = 34, dg = new THREE.BufferGeometry(), at = new Float32Array(N * 6); dg.setAttribute('position', new THREE.BufferAttribute(at, 3));
  const drips = new THREE.LineSegments(dg, new THREE.LineBasicMaterial({ color: 0xd6e8f0, transparent: true, opacity: 0.75, depthWrite: false })); drips.frustumCulled = false; drips.visible = false; group.add(drips);
  const seed = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  drips.onBeforeRender = () => {
    for (let i = 0; i < N; i++) {
      const c = U.t.value * (0.7 + 0.5 * seed(i, 1)) + seed(i, 2) * 5, n = Math.floor(c), k = (c - n) * 1.5, y = EAVE - 0.03 - 4.9 * k * k * 0.9, on = y > 0.05 && seed(i, n % 50) < U.wet.value;
      const x = (seed(i, 3) - 0.5) * wide, z = (i % 2 ? 1 : -1) * (HALF + 0.03), j = i * 6;
      at[j] = at[j + 3] = x; at[j + 2] = at[j + 5] = z; at[j + 1] = on ? y : -9; at[j + 4] = on ? y + 0.03 + 0.12 * k : -9;
    }
    dg.attributes.position.needsUpdate = true;
  };
  group.userData.drips = drips; roofs.push(drips);
  return { wall: (w, h) => pane(w, h, glass(h, false)) };
}
const roofs = [];
// how hard it rains, from 0 to about 1.4. The glass goes on dripping a little while after
export function rainOnGlass(t, dt, rain) {
  U.t.value = t % 3600; const to = Math.min(1, rain), w = U.wet; w.value += (to - w.value) * (1 - Math.exp(-dt * (to > w.value ? 0.8 : 0.06))); if (w.value < 0.02 && !to) w.value = 0;
  for (const d of roofs) d.visible = w.value > 0;
}
