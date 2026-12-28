import { wide } from '../widen.js?v=20261221zzzzzzzzzzzzk';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzk';

export default function (ctx) {
  const { THREE, scene, onFrame } = ctx;
  const { x: x0, z: z0 } = wide(-4.5, 4.5);
  const spots = [[0.45, 0.2, 0.22], [-0.35, 0.4, 0.16], [0.1, -0.5, 0.19]];

  const marks = spots.map(([dx, dz, r]) => {
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(r, 16),
      new THREE.MeshBasicMaterial({ color: 0x6f8a92, transparent: true, opacity: 0, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x0 + dx, heightAt(x0 + dx, z0 + dz) + 0.02, z0 + dz);
    scene.add(m);
    return m;
  });

  // a is seconds since the drop landed (the same timing as rainrings.js)
  onFrame((t) => {
    const a = ((t % 3.0) - 2.85 + 3.0) % 3.0;
    const o = 0.05 + 0.3 * Math.max(0, 1 - a / 3.0);
    for (const m of marks) m.material.opacity = o;
  });
}
