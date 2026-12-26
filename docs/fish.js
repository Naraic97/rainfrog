// What lives in the water: how each looks (the same shapes in the water, in a trap and in his hands), and drawing them where they live. Only drawing.
// The frog cannot change this file.
import { POND, WATER_Y, STREAM, heightAt, seaAt } from './terrain.js?v=20261221zzzzzzzzzzza';
import { buildModel } from './shapes.js?v=20261221zzzzzzzzzzza';
import { PLACES } from './life.js?v=20261221zzzzzzzzzzza';
const S = (shape, size, pos, color, rot = [0, 0, 0], extra = {}) => ({ shape, size, pos, rot, color, metal: 0, glow: false, seg: 0, ...extra });
const F = (shape, size, pos, color, rot, extra = {}) => S(shape, size, pos, color, rot, { mat: 'flesh', ...extra });
// each lies along x, nose at +x
export const BEASTS = {
  fish: [F('sphere', [0.92, 0.27, 0.17], [0, 0.15, 0], '#7d8f7f', [0, 0, 0], { metal: 0.3 }), F('sphere', [0.82, 0.22, 0.162], [0.02, 0.108, 0], '#dcd6c4', [0, 0, 0], { metal: 0.35 }), F('sphere', [0.34, 0.13, 0.15], [0.24, 0.085, 0], '#cf8068'), F('cone', [0.3, 0.24, 0.03], [-0.5, 0.15, 0], '#8b9b88', [0, 0, -1.5708]), F('cone', [0.24, 0.12, 0.02], [-0.18, 0.29, 0], '#93a28f', [0, 0, 0.5]), F('cone', [0.2, 0.1, 0.02], [-0.18, 0.03, 0], '#a7b19e', [3.14, 0, 0.4]), ...[0.17, 0.06, -0.04].map((x) => F('cone', [0.035, 0.11, 0.02], [x, 0.31, 0], '#4f5c50', [0, 0, 0.35])), ...[1, -1].flatMap((s) => [F('cone', [0.12, 0.17, 0.02], [0.12, 0.12, s * 0.12], '#b3baa5', [s * 1.9, 0, 1.0]), F('sphere', [0.062, 0.062, 0.03], [0.34, 0.175, s * 0.052], '#e9e6d6'), F('sphere', [0.038, 0.038, 0.03], [0.345, 0.177, s * 0.062], '#15120e')])],
  crayfish: [S('capsule', [0.24, 0.46, 0.2], [0.05, 0.13, 0], '#5b4a35', [0, 0, 1.5708]), ...[0, 1, 2, 3].map((i) => S('sphere', [0.19 - i * 0.022, 0.19 - i * 0.022, 0.19 - i * 0.022], [-0.2 - i * 0.09, 0.115 - i * 0.012, 0], i % 2 ? '#665339' : '#55452f')), S('dome', [0.2, 0.04, 0.26], [-0.56, 0.05, 0], '#6a563c'), ...[1, -1].flatMap((s) => [S('capsule', [0.055, 0.26, 0.055], [0.32, 0.11, s * 0.14], '#5b4a35', [0, s * -0.5, 1.5708]), S('sphere', [0.15, 0.15, 0.15], [0.47, 0.11, s * 0.22], '#6d573a'), S('cone', [0.09, 0.2, 0.06], [0.6, 0.12, s * 0.255], '#7a6343', [0, s * -0.2, -1.5708]), S('capsule', [0.018, 0.4, 0.018], [0.42, 0.26, s * 0.06], '#3f3324', [0, s * -0.35, -1.05])]), S('sphere', [0.045, 0.045, 0.045], [0.3, 0.21, 0.06], '#15120e'), S('sphere', [0.045, 0.045, 0.045], [0.3, 0.21, -0.06], '#15120e')],
  shrimps: [0, 1, 2].flatMap((k) => { const x = [-0.27, 0.24, 0.02][k], z = [-0.12, -0.16, 0.24][k], c = ['#cbb193', '#bd9f7e', '#d8c2a2'][k], w = k * 2.1 + 0.4, P = (r, a, y) => [x + Math.cos(a - w) * r, y, z + Math.sin(a - w) * r]; return [F('torus', [0.26, 0.17, 0.26], [x, 0.075, z], c, [0, w, 0]), F('cone', [0.12, 0.1, 0.03], P(0.12, 4.05, 0.06), c, [1.5708, 0, w]), F('sphere', [0.035, 0.035, 0.035], P(0.17, -0.42, 0.13), '#15120e'), S('capsule', [0.009, 0.3, 0.009], P(0.24, -0.9, 0.12), '#8d7a5e', [1.35, 0, w + 0.5]), S('capsule', [0.009, 0.24, 0.009], P(0.22, -1.0, 0.09), '#8d7a5e', [1.5, 0, w + 0.9])]; }),
  crab: [S('sphere', [0.42, 0.42, 0.42], [0, 0.12, 0], '#5f7048', [0, 0, 0]), S('dome', [0.46, 0.1, 0.46], [0, 0.13, 0], '#6c7f52'), ...[1, -1].flatMap((s) => [S('sphere', [0.14, 0.14, 0.14], [0.26, 0.1, s * 0.2], '#748a59'), S('cone', [0.08, 0.15, 0.06], [0.37, 0.11, s * 0.17], '#8a9d6b', [0, s * 0.35, -1.5708]), ...[0, 1, 2].map((i) => S('capsule', [0.035, 0.26, 0.035], [0.08 - i * 0.12, 0.08, s * 0.28], '#56663f', [s * 1.15, 0, 0])), S('sphere', [0.045, 0.045, 0.045], [0.2, 0.2, s * 0.06], '#171a12')])],
};
// under the surface and not on it: the water's own colour comes through whatever is swimming in it, and nothing on it shines
export function sunk(THREE, g, through = 0.66, tint = 0x3d6470) {
  const done = new Map(); g.traverse((o) => { if (!o.isMesh) return; o.renderOrder = 2; let m = done.get(o.material); if (!m) { m = o.material.clone(); m.transparent = true; m.opacity = through; m.roughness = 1; m.metalness = 0; if (m.color) m.color.lerp(new THREE.Color(tint), 0.34); done.set(o.material, m); } o.material = m; }); return g;
}
export function makeFish(THREE, scene) {
  const make = (kind, fit) => { const g = buildModel(THREE, { parts: BEASTS[kind] }, fit), h = new THREE.Group(); h.add(g); h.visible = false; scene.add(h); return h; };
  const pond = Array.from({ length: 6 }, (_, i) => sunk(THREE, make('fish', 0.44 + (i % 3) * 0.06))), swims = pond.map((_, i) => ({ x: POND.x + Math.cos(i) * 1.2, z: POND.z + Math.sin(i) * 1.2, yaw: i, v: 0.3, beat: i })); let last = null, run = [make('shrimps', 0.24), make('shrimps', 0.22), make('crayfish', 0.42), make('crayfish', 0.36)], sea = [make('crab', 0.34), make('shrimps', 0.24)];
  const at = (i) => { const p = STREAM[Math.min(STREAM.length - 1, Math.round(STREAM.length * i))]; return p; };
  return {
    // live: how many of each there are, and how high the stream is
    update(t, live, frog, now = Date.now()) {
      const L = live || {}, near = (x, z, r) => frog && Math.hypot(frog.x - x, frog.z - z) < r;
      const dt = last === null ? 0.016 : Math.max(0, Math.min(0.1, t - last)); last = t;
      // a small shoal that is always on its way somewhere: a few quick strokes, a glide, a turn. When he comes near they are off, every one its own way
      const cx = POND.x + Math.cos(t * 0.21) * 1.65 + Math.sin(t * 0.47) * 0.4, cz = POND.z + Math.sin(t * 0.29) * 1.5;
      pond.forEach((g, i) => {
        g.visible = i < Math.min(6, L.fish ?? 4); if (!g.visible) return; const s = swims[i];
        let wx = cx + Math.cos(i * 2.1 + t * 0.17) * (0.35 + (i % 3) * 0.2) - s.x, wz = cz + Math.sin(i * 2.1 + t * 0.17) * (0.35 + (i % 3) * 0.2) - s.z, fast = 0;
        for (const [k, o] of swims.entries()) { if (k === i || k >= (L.fish ?? 4)) continue; const dx = s.x - o.x, dz = s.z - o.z, d = Math.hypot(dx, dz) || 0.01; if (d < 0.42) { wx += (dx / d) * (0.42 - d) * 5; wz += (dz / d) * (0.42 - d) * 5; } }
        if (frog) { const dx = s.x - frog.x, dz = s.z - frog.z, d = Math.hypot(dx, dz) || 0.01; if (d < 1.9) { fast = 1 - d / 1.9; wx += (dx / d) * fast * 9; wz += (dz / d) * fast * 9; } }
        const rx = s.x - POND.x, rz = s.z - POND.z, r = Math.hypot(rx, rz); if (r > 2.3) { wx -= (rx / r) * (r - 2.3) * 8; wz -= (rz / r) * (r - 2.3) * 8; }
        const want = Math.atan2(-wz, wx), turn = Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw)), stroke = Math.max(0, Math.sin(t * 1.25 + i * 1.3)) ** 2;
        s.v += ((0.2 + stroke * 0.55 + fast * 1.7) - s.v) * Math.min(1, dt * (fast ? 9 : 3)); s.yaw += turn * Math.min(1, dt * (1.6 + s.v * 2.4)); s.beat += dt * (5 + s.v * 20);
        s.x += Math.cos(s.yaw) * s.v * dt; s.z -= Math.sin(s.yaw) * s.v * dt; { const r2 = Math.hypot(s.x - POND.x, s.z - POND.z); if (r2 > 2.75) { s.x = POND.x + ((s.x - POND.x) / r2) * 2.75; s.z = POND.z + ((s.z - POND.z) / r2) * 2.75; } }
        g.position.set(s.x, WATER_Y - 0.09 - (i % 2) * 0.014, s.z); g.rotation.y = s.yaw + Math.sin(s.beat) * (0.1 + Math.min(0.16, s.v * 0.2));
      });
      const n = [(L.shrimps ?? 0) > 0, (L.shrimps ?? 0) > 3, (L.crayfish ?? 0) > 0, (L.crayfish ?? 0) > 1], flow = (L.level ?? 0) > 0.06;
      run.forEach((g, i) => { g.visible = flow && n[i]; if (!g.visible) return; const p = at([0.42, 0.55, 0.48, 0.62][i]), dart = Math.max(0, Math.sin(t * 0.37 + i * 2.1) - 0.86) * 4; g.position.set(p.x + Math.cos(i * 2.4) * 0.22 + dart * 0.12, heightAt(p.x, p.z) + 0.03, p.z + Math.sin(i * 2.4) * 0.22); g.rotation.y = i * 1.9 + Math.sin(t * 0.4 + i) * 0.3; });
      sea.forEach((g, i) => { g.visible = (i ? L.prawns : L.crabs) !== 0; const x = PLACES.shore.x - 0.6 + i * 1.3, z = PLACES.shore.z + 1.7 - i * 0.6, w = Math.sin(t * 0.21 + i * 2) * 0.45; g.position.set(x, Math.max(seaAt(now), heightAt(x, z + w)) + 0.02, z + w); g.rotation.y = i ? 0.8 : 0; });
    },
  };
}
