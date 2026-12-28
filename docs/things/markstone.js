import { wide } from '../widen.js?v=20261221zzzzzzzzzzzzg';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzg';

export default function (ctx) {
  const { THREE, scene } = ctx;
  const mat = new THREE.MeshStandardMaterial({ color: 0x8d8a80, roughness: 0.95 });
  const geom = new THREE.DodecahedronGeometry(1, 1);

  // a small two-stone marker by the edge of the second pool
  const { x, z } = wide(-3.5, -4.6);
  const h = heightAt(x, z);
  const base = new THREE.Mesh(geom, mat);
  base.position.set(x, h + 0.08, z);
  base.scale.set(0.14, 0.09, 0.12);
  base.rotation.set(0.1, 0.4, 0);
  scene.add(base);

  const top = new THREE.Mesh(geom, mat);
  top.position.set(x + 0.01, h + 0.18, z);
  top.scale.set(0.1, 0.07, 0.09);
  top.rotation.set(-0.2, 1.1, 0.1);
  scene.add(top);
}
