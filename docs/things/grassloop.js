import { wide } from '../widen.js?v=20261221zzzzzzzzzzzzn';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzn';

export default function (ctx) {
  const { THREE, scene } = ctx;
  const mat = new THREE.MeshStandardMaterial({ color: 0xb8a878, roughness: 1 });

  // a flat ring of dry grass lying on the ground at the edge of the marsh path,
  // a marker for where the loop was carried from
  const { x, z } = wide(-7.5, 3.4);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 16), mat);
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(1, 1, 0.5);
  ring.position.set(x, heightAt(x, z) + 0.04, z);
  scene.add(ring);
}
