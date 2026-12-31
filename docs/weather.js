// Rain, snow and a greyer sky, drawn from the real weather that the always-on part reports.
// Everything here is only for looking at: the weather rules that touch the frog live in life.js.
import { air } from './breeze.js?v=20261221zzzzzzzzzzzzt';
import { sheltered } from './caferoof.js?v=20261221zzzzzzzzzzzzt';

const LOOK = {
  // grey: how far the sky goes grey, dark: how much the light dims, rain/snow: how heavy, fog: how thick
  clear: { grey: 0, dark: 0 },
  partly: { grey: 0.15, dark: 0 },
  overcast: { grey: 0.45, dark: 0.08 },
  fog: { grey: 0.6, dark: 0.05, fog: 1 },
  drizzle: { grey: 0.5, dark: 0.12, rain: 0.4 },
  rain: { grey: 0.65, dark: 0.2, rain: 1 },
  storm: { grey: 0.85, dark: 0.38, rain: 1.4 },
  snow: { grey: 0.5, dark: 0.05, snow: 1 },
  blizzard: { grey: 0.8, dark: 0.26, snow: 1.9 }, // a storm when it is freezing
};

export function makeWeather(THREE, scene) {
  const N = 320, W = 20, H = 9;
  const seed = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xb4c8d8, transparent: true, opacity: 0.5 }));
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.13, transparent: true, opacity: 0.9, depthWrite: false }));
  snow.material.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.a *= 1.0 - smoothstep(0.22, 0.5, length(gl_PointCoord - 0.5));'); }; // soft and round, not square
  snow.frustumCulled = false;
  snow.visible = false;
  scene.add(snow);

  // the look for a kind of weather, eased so it does not jump when the weather changes
  const cur = { grey: 0, dark: 0, fog: 0 };

  let first = true;
  function update(t, dt, center, info) {
    const look = LOOK[!info ? 'clear' : info.kind === 'storm' && info.tempC <= 1 ? 'blizzard' : info.kind] || LOOK.clear;
    const k = first ? 1 : 1 - Math.exp(-dt * 0.8); first = false;
    cur.grey += (look.grey - cur.grey) * k;
    cur.dark += (look.dark - cur.dark) * k;
    cur.fog += ((look.fog || 0) - cur.fog) * k;

    const rainAmt = look.rain || 0, snowAmt = look.snow || 0;
    rain.visible = rainAmt > 0;
    snow.visible = snowAmt > 0;
    if (rain.visible) {
      const n = Math.floor(N * Math.min(1, rainAmt * 0.8));
      const a = rainGeo.attributes.position.array;
      const speed = 9 + rainAmt * 3;
      const lx = air.x * (0.02 + 0.55 * air.s), lz = air.z * (0.02 + 0.55 * air.s); // it comes down slantwise, the way the wind takes it
      for (let i = 0; i < N; i++) {
        const j = i * 6;
        if (i >= n) { a[j] = a[j + 1] = a[j + 2] = a[j + 3] = a[j + 4] = a[j + 5] = 0; continue; }
        const y = H - ((t * speed + seed(i, 3) * H * 3) % H);
        const x = center.x + (seed(i, 1) - 0.5) * W, z = center.z + (seed(i, 2) - 0.5) * W;
        const f = (H * 0.5 - y) / 0.55; a[j] = x + lx * f; a[j + 1] = y; a[j + 2] = z + lz * f;
        a[j + 3] = a[j] - lx; a[j + 4] = y + 0.55; a[j + 5] = a[j + 2] - lz;
        if (sheltered(a[j], y, a[j + 2]) || sheltered(a[j + 3], y + 0.55, a[j + 5])) a[j + 1] = a[j + 4] = -30; // it stops at a roof
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    if (snow.visible) {
      const a = snowGeo.attributes.position.array;
      for (let i = 0; i < N; i++) {
        const y = H - ((t * (0.9 + seed(i, 4) * 0.6) * (0.5 + 0.5 * snowAmt) + seed(i, 3) * H * 3) % H);
        a[i * 3] = center.x + (seed(i, 1) - 0.5) * W + Math.sin(t * 0.7 + i) * 0.4 + air.x * air.s * 1.6 * (H * 0.5 - y);
        a[i * 3 + 1] = y;
        a[i * 3 + 2] = center.z + (seed(i, 2) - 0.5) * W + Math.cos(t * 0.6 + i) * 0.4 + air.z * air.s * 1.6 * (H * 0.5 - y);
        if (sheltered(a[i * 3], y, a[i * 3 + 2])) a[i * 3 + 1] = -30;
      }
      snowGeo.attributes.position.needsUpdate = true;
    }
    cur.rain = rainAmt; return cur;
  }
  return { update, cur };
}
