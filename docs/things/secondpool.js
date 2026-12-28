import { wide } from '../widen.js?v=20261221zzzzzzzzzzzzh';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzh';

export default function (ctx) {
  const { THREE, scene, onFrame } = ctx;
  const { x, z } = wide(-2.6, -3.8);

  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 18),
    new THREE.MeshStandardMaterial({ color: 0x9cc6cf, roughness: 0.25, transparent: true, opacity: 0.75 })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(x, heightAt(x, z) + 0.03, z);
  scene.add(pool);

  // one ring on a slower beat than the rain-catcher, so the two never match
  const mat = new THREE.MeshBasicMaterial({
    color: 0xdff3f8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, heightAt(x, z) + 0.08, z);
  scene.add(ring);

  onFrame((t) => {
    const a = t % 4.5;
    const r = 0.1 + Math.min(a, 2.2) * 0.22;
    ring.scale.set(r, r, 1);
    mat.opacity = a < 2.6 ? 0.45 * (1 - a / 2.6) : 0;
  });
}
