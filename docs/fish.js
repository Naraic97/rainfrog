// What lives in the water: how each looks (the same shapes in the water, in a trap and in his hands), and drawing them where they live. Only drawing.
// The frog cannot change this file.
import { POND, WATER_Y, STREAM, heightAt, SEA_Y } from './terrain.js?v=20261221zzzzc';
import { buildModel } from './shapes.js?v=20261221zzzzc';
import { PLACES } from './life.js?v=20261221zzzzc';
const S = (shape, size, pos, color, rot = [0, 0, 0], extra = {}) => ({ shape, size, pos, rot, color, metal: 0, glow: false, seg: 0, ...extra });
const F = (shape, size, pos, color, rot, extra = {}) => S(shape, size, pos, color, rot, { mat: 'flesh', ...extra });
// each lies along x, nose at +x
export const BEASTS = {
  fish: [F('sphere', [0.92, 0.27, 0.17], [0, 0.15, 0], '#7d8f7f', [0, 0, 0], { metal: 0.3 }), F('sphere', [0.82, 0.22, 0.162], [0.02, 0.108, 0], '#dcd6c4', [0, 0, 0], { metal: 0.35 }), F('sphere', [0.34, 0.13, 0.15], [0.24, 0.085, 0], '#cf8068'), F('cone', [0.3, 0.24, 0.03], [-0.5, 0.15, 0], '#8b9b88', [0, 0, -1.5708]), F('cone', [0.24, 0.12, 0.02], [-0.18, 0.29, 0], '#93a28f', [0, 0, 0.5]), F('cone', [0.2, 0.1, 0.02], [-0.18, 0.03, 0], '#a7b19e', [3.14, 0, 0.4]), ...[0.17, 0.06, -0.04].map((x) => F('cone', [0.035, 0.11, 0.02], [x, 0.31, 0], '#4f5c50', [0, 0, 0.35])), ...[1, -1].flatMap((s) => [F('cone', [0.12, 0.17, 0.02], [0.12, 0.12, s * 0.12], '#b3baa5', [s * 1.9, 0, 1.0]), F('sphere', [0.062, 0.062, 0.03], [0.34, 0.175, s * 0.052], '#e9e6d6'), F('sphere', [0.038, 0.038, 0.03], [0.345, 0.177, s * 0.062], '#15120e')])],
  crayfish: [S('capsule', [0.24, 0.46, 0.2], [0.05, 0.13, 0], '#5b4a35', [0, 0, 1.5708]), ...[0, 1, 2, 3].map((i) => S('sphere', [0.19 - i * 0.022, 0.19 - i * 0.022, 0.19 - i * 0.022], [-0.2 - i * 0.09, 0.115 - i * 0.012, 0], i % 2 ? '#665339' : '#55452f')), S('dome', [0.2, 0.04, 0.26], [-0.56, 0.05, 0], '#6a563c'), ...[1, -1].flatMap((s) => [S('capsule', [0.055, 0.26, 0.055], [0.32, 0.11, s * 0.14], '#5b4a35', [0, s * -0.5, 1.5708]), S('sphere', [0.15, 0.15, 0.15], [0.47, 0.11, s * 0.22], '#6d573a'), S('cone', [0.09, 0.2, 0.06], [0.6, 0.12, s * 0.255], '#7a6343', [0, s * -0.2, -1.5708]), S('capsule', [0.018, 0.4, 0.018], [0.42, 0.26, s * 0.06], '#3f3324', [0, s * -0.35, -1.05])]), S('sphere', [0.045, 0.045, 0.045], [0.3, 0.21, 0.06], '#15120e'), S('sphere', [0.045, 0.045, 0.045], [0.3, 0.21, -0.06], '#15120e')],
  shrimps: [0, 1, 2].flatMap((k) => { const x = [-0.27, 0.24, 0.02][k], z = [-0.12, -0.16, 0.24][k], c = ['#cbb193', '#bd9f7e', '#d8c2a2'][k], w = k * 2.1 + 0.4, P = (r, a, y) => [x + Math.cos(a - w) * r, y, z + Math.sin(a - w) * r]; return [F('torus', [0.26, 0.17, 0.26], [x, 0.075, z], c, [0, w, 0]), F('cone', [0.12, 0.1, 0.03], P(0.12, 4.05, 0.06), c, [1.5708, 0, w]), F('sphere', [0.035, 0.035, 0.035], P(0.17, -0.42, 0.13), '#15120e'), S('capsule', [0.009, 0.3, 0.009], P(0.24, -0.9, 0.12), '#8d7a5e', [1.35, 0, w + 0.5]), S('capsule', [0.009, 0.24, 0.009], P(0.22, -1.0, 0.09), '#8d7a5e', [1.5, 0, w + 0.9])]; }),
  crab: [S('sphere', [0.42, 0.42, 0.42], [0, 0.12, 0], '#5f7048', [0, 0, 0]), S('dome', [0.46, 0.1, 0.46], [0, 0.13, 0], '#6c7f52'), ...[1, -1].flatMap((s) => [S('sphere', [0.14, 0.14, 0.14], [0.26, 0.1, s * 0.2], '#748a59'), S('cone', [0.08, 0.15, 0.06], [0.37, 0.11, s * 0.17], '#8a9d6b', [0, s * 0.35, -1.5708]), ...[0, 1, 2].map((i) => S('capsule', [0.035, 0.26, 0.035], [0.08 - i * 0.12, 0.08, s * 0.28], '#56663f', [s * 1.15, 0, 0])), S('sphere', [0.045, 0.045, 0.045], [0.2, 0.2, s * 0.06], '#171a12')])],
};
export function makeFish(THREE, scene) {
  const make = (kind, fit) => { const g = buildModel(THREE, { parts: BEASTS[kind] }, fit), h = new THREE.Group(); h.add(g); h.visible = false; scene.add(h); return h; };
  const pond = Array.from({ length: 6 }, (_, i) => make("fish", 0.44 + (i % 3) * 0.06)), run = [make('shrimps', 0.24), make('shrimps', 0.22), make('crayfish', 0.42), make('crayfish', 0.36)], sea = [make('crab', 0.34), make('shrimps', 0.24)];
  const at = (i) => { const p = STREAM[Math.min(STREAM.length - 1, Math.round(STREAM.length * i))]; return p; };
  return {
    // live: how many of each there are, and how high the stream is
    update(t, live, frog) {
      const L = live || {}, near = (x, z, r) => frog && Math.hypot(frog.x - x, frog.z - z) < r;
      pond.forEach((g, i) => {
        g.visible = i < Math.min(6, L.fish ?? 4); if (!g.visible) return;
        // a small shoal that hangs, drifts and turns together, and goes off all at once when he is over them
        const scare = near(POND.x, POND.z, 2.4) ? 1 : 0, a = t * 0.09 + Math.sin(t * 0.13) * 0.9 + i * 0.16 + scare * Math.sin(t * 0.7 + i) * 0.8, r = 1.15 + Math.sin(t * 0.11 + i * 1.7) * 0.35 + (i % 3) * 0.16 + scare * 0.55, x = POND.x + Math.cos(a) * r, z = POND.z + Math.sin(a) * r;
        g.position.set(x, WATER_Y - 0.035 - (i % 2) * 0.012, z); g.rotation.y = -a - 1.5708 - Math.sin(t * 5 + i * 2) * 0.12;
      });
      const n = [(L.shrimps ?? 0) > 0, (L.shrimps ?? 0) > 3, (L.crayfish ?? 0) > 0, (L.crayfish ?? 0) > 1], flow = (L.level ?? 0) > 0.06;
      run.forEach((g, i) => { g.visible = flow && n[i]; if (!g.visible) return; const p = at([0.42, 0.55, 0.48, 0.62][i]), dart = Math.max(0, Math.sin(t * 0.37 + i * 2.1) - 0.86) * 4; g.position.set(p.x + Math.cos(i * 2.4) * 0.22 + dart * 0.12, heightAt(p.x, p.z) + 0.03, p.z + Math.sin(i * 2.4) * 0.22); g.rotation.y = i * 1.9 + Math.sin(t * 0.4 + i) * 0.3; });
      sea.forEach((g, i) => { g.visible = (i ? L.prawns : L.crabs) !== 0; const x = PLACES.shore.x - 0.6 + i * 1.3, z = PLACES.shore.z + 1.7 - i * 0.6, w = Math.sin(t * 0.21 + i * 2) * 0.45; g.position.set(x, Math.max(SEA_Y, heightAt(x, z + w)) + 0.02, z + w); g.rotation.y = i ? 0.8 : 0; });
    },
  };
}
