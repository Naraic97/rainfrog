import { wide } from '../widen.js?v=20261221zzzzzzzzzzzze';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzze';

export default function (ctx) {
  const { THREE, scene, onFrame } = ctx;
  const { x, z } = wide(-4.5, 4.5);
  const base = heightAt(x, z);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xcfe6ee,
    roughness: 0.1,
    transparent: true,
    opacity: 0.85,
  });

  // four beads on the rim of the rain-catcher bowl, each dripping in turn on a slow beat
  const n = 4;
  const beads = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), mat);
    scene.add(m);
    beads.push({ m, a: i * Math.PI * 2 / n + 0.4, off: i * 0.25 });
  }

  onFrame((t) => {
    for (const b of beads) {
      const k = (t * 0.5 + b.off) % 1;
      b.m.position.set(x + 0.36 * Math.cos(b.a), base + 0.2 - k * 0.15, z + 0.36 * Math.sin(b.a));
      b.m.visible = k < 0.8;
    }
  });
}
