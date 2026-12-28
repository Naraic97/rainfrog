import { wide } from '../widen.js?v=20261221zzzzzzzzzzzzo';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzo';

export default function (ctx) {
  const { THREE, scene } = ctx;
  const mat = new THREE.MeshStandardMaterial({ color: 0x7d7a70, roughness: 0.95 });
  const geom = new THREE.DodecahedronGeometry(1, 1);

  // three small grey stones in a low triangle, my marker for the violet mushrooms and the clay pot
  const { x: cx, z: cz } = wide(-6.2, 2.6);
  const pts = [[0, -0.35], [0.3, 0.2], [-0.3, 0.2]];
  pts.forEach(([dx, dz], i) => {
    const x = cx + dx, z = cz + dz;
    const m = new THREE.Mesh(geom, mat);
    m.position.set(x, heightAt(x, z) + 0.06, z);
    m.scale.set(0.12 + i * 0.02, 0.07, 0.1);
    m.rotation.set(0.1 * i, i * 0.8, 0.05);
    scene.add(m);
  });
}
