import { wide } from '../widen.js?v=20261221zzzzzzzzzzzzk';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzk';

export default function (ctx) {
  const { THREE, scene, onFrame } = ctx;
  const { x, z } = wide(1.42, 0.62);
  const base = heightAt(x, z);

  const mat = new THREE.MeshStandardMaterial({
    color: 0xcfe6ee,
    roughness: 0.1,
    transparent: true,
    opacity: 0.85,
  });

  // three beads at the leaf tips of the sprout, each on its own staggered beat
  const tips = [[-0.05, 0.3, 0.02], [0.04, 0.32, 0.0], [-0.01, 0.28, 0.05]];
  const beads = tips.map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mat);
    scene.add(m);
    return m;
  });

  onFrame((t) => {
    tips.forEach(([dx, dy, dz], i) => {
      const k = ((t + i * 1.1) % 3.0) / 3.0;
      const m = beads[i];
      m.position.set(x + dx, base + dy - k * 0.22, z + dz);
      m.visible = k < 0.8;
    });
  });
}
