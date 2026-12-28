// What lives in the water: how each looks (the same shapes in the water, in a trap and in his hands), and drawing them where they live. Only drawing.
// The frog cannot change this file.
import { POND, WATER_Y, STREAM, heightAt, seaAt } from './terrain.js?v=20261221zzzzzzzzzzzzs';
import { buildModel } from './shapes.js?v=20261221zzzzzzzzzzzzs';
import { BEASTS } from './beasts.js?v=20261221zzzzzzzzzzzzs';
import { iceOn } from './water.js?v=20261221zzzzzzzzzzzzs';
import { PLACES } from './life.js?v=20261221zzzzzzzzzzzzs';
export { BEASTS };
// under the surface and not on it: the water's own colour comes through whatever is swimming in it, and nothing on it shines
export function sunk(THREE, g, through = 0.66, tint = 0x3d6470) {
  const done = new Map(); g.traverse((o) => { if (!o.isMesh) return; o.renderOrder = 2; let m = done.get(o.material); if (!m) { m = o.material.clone(); m.transparent = true; m.opacity = through; m.roughness = 1; m.metalness = 0; if (m.color) m.color.lerp(new THREE.Color(tint), 0.34); done.set(o.material, m); } o.material = m; }); return g;
}
export function makeFish(THREE, scene) {
  const make = (kind, fit) => { const g = buildModel(THREE, { parts: BEASTS[kind] }, fit), h = new THREE.Group(); h.add(g); h.visible = false; scene.add(h); return h; };
  const pond = Array.from({ length: 6 }, (_, i) => sunk(THREE, make('fish', 0.44 + (i % 3) * 0.06))), swims = pond.map((_, i) => ({ x: POND.x + Math.cos(i) * 1.2, z: POND.z + Math.sin(i) * 1.2, yaw: i, v: 0.3, beat: i })); let last = null, shut = false, run = [make('shrimps', 0.24), make('shrimps', 0.22), make('crayfish', 0.42), make('crayfish', 0.36)], sea = [make('crab', 0.34), make('shrimps', 0.24)];
  const at = (i) => { const p = STREAM[Math.min(STREAM.length - 1, Math.round(STREAM.length * i))]; return p; };
  return {
    // live: how many of each there are, and how high the stream is
    update(t, live, frog, now = Date.now()) {
      const L = live || {}, near = (x, z, r) => frog && Math.hypot(frog.x - x, frog.z - z) < r;
      const dt = last === null ? 0.016 : Math.max(0, Math.min(0.1, t - last)); last = t;
      // a small shoal that is always on its way somewhere: a few quick strokes, a glide, a turn. When he comes near they are off, every one its own way
      const cx = POND.x + Math.cos(t * 0.21) * 1.65 + Math.sin(t * 0.47) * 0.4, cz = POND.z + Math.sin(t * 0.29) * 1.5;
      // under ice they are only dim shapes, and slow; under thick ice, or white, there is nothing to see
      const I = iceOn('pond'), lid = I.x >= 1; if (lid !== shut) { shut = lid; for (const g of pond) g.traverse((o) => { if (o.isMesh) o.renderOrder = lid ? -1 : 2; }); }
      pond.forEach((g, i) => {
        g.visible = i < Math.min(6, L.fish ?? 4) && !(lid && (I.y > 0.04 || I.x > 5)); if (!g.visible) return; const s = swims[i];
        let wx = cx + Math.cos(i * 2.1 + t * 0.17) * (0.35 + (i % 3) * 0.2) - s.x, wz = cz + Math.sin(i * 2.1 + t * 0.17) * (0.35 + (i % 3) * 0.2) - s.z, fast = 0;
        for (const [k, o] of swims.entries()) { if (k === i || k >= (L.fish ?? 4)) continue; const dx = s.x - o.x, dz = s.z - o.z, d = Math.hypot(dx, dz) || 0.01; if (d < 0.42) { wx += (dx / d) * (0.42 - d) * 5; wz += (dz / d) * (0.42 - d) * 5; } }
        if (frog) { const dx = s.x - frog.x, dz = s.z - frog.z, d = Math.hypot(dx, dz) || 0.01; if (d < 1.9) { fast = 1 - d / 1.9; wx += (dx / d) * fast * 9; wz += (dz / d) * fast * 9; } }
        const rx = s.x - POND.x, rz = s.z - POND.z, r = Math.hypot(rx, rz); if (r > 2.3) { wx -= (rx / r) * (r - 2.3) * 8; wz -= (rz / r) * (r - 2.3) * 8; }
        const want = Math.atan2(-wz, wx), turn = Math.atan2(Math.sin(want - s.yaw), Math.cos(want - s.yaw)), stroke = Math.max(0, Math.sin(t * 1.25 + i * 1.3)) ** 2;
        s.v += ((0.2 + stroke * 0.55 + fast * 1.7) - s.v) * Math.min(1, dt * (fast ? 9 : 3)); s.yaw += turn * Math.min(1, dt * (1.6 + s.v * 2.4)); s.beat += dt * (5 + s.v * 20);
        { const v = lid ? s.v * 0.3 : s.v; s.x += Math.cos(s.yaw) * v * dt; s.z -= Math.sin(s.yaw) * v * dt; } { const r2 = Math.hypot(s.x - POND.x, s.z - POND.z); if (r2 > 2.75) { s.x = POND.x + ((s.x - POND.x) / r2) * 2.75; s.z = POND.z + ((s.z - POND.z) / r2) * 2.75; } }
        g.position.set(s.x, WATER_Y - 0.09 - (i % 2) * 0.014, s.z); g.rotation.y = s.yaw + Math.sin(s.beat) * (0.1 + Math.min(0.16, s.v * 0.2));
      });
      const n = [(L.shrimps ?? 0) > 0, (L.shrimps ?? 0) > 3, (L.crayfish ?? 0) > 0, (L.crayfish ?? 0) > 1], flow = (L.level ?? 0) > 0.06;
      run.forEach((g, i) => { g.visible = flow && n[i]; if (!g.visible) return; const p = at([0.42, 0.55, 0.48, 0.62][i]), dart = Math.max(0, Math.sin(t * 0.37 + i * 2.1) - 0.86) * 4; g.position.set(p.x + Math.cos(i * 2.4) * 0.22 + dart * 0.12, heightAt(p.x, p.z) + 0.03, p.z + Math.sin(i * 2.4) * 0.22); g.rotation.y = i * 1.9 + Math.sin(t * 0.4 + i) * 0.3; });
      sea.forEach((g, i) => { g.visible = (i ? L.prawns : L.crabs) !== 0; const x = PLACES.shore.x - 0.6 + i * 1.3, z = PLACES.shore.z + 1.7 - i * 0.6, w = Math.sin(t * 0.21 + i * 2) * 0.45; g.position.set(x, Math.max(seaAt(now), heightAt(x, z + w)) + 0.02, z + w); g.rotation.y = i ? 0.8 : 0; });
    },
  };
}
