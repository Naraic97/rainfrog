import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzl';

export default function (ctx) {
  const { THREE, scene } = ctx;
  const mat = new THREE.MeshStandardMaterial({ color: 0x4a3c2c, roughness: 1 });

  // a flat dark ring on the ground, a marker for where the fire-pan will sit
  // near the workshop. It is a guess at the place, not yet seen.
  const x = -4.2, z = -1.6;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 6, 14), mat);
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(1, 1, 0.5);
  ring.position.set(x, heightAt(x, z) + 0.03, z);
  scene.add(ring);
}
