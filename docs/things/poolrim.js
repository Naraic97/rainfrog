import { wide } from '../widen.js?v=20261221zzzzzzzzzzzze';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzze';

export default function (ctx) {
  const { THREE, scene } = ctx;

  const mat = new THREE.MeshStandardMaterial({
    color: 0x828075,
    roughness: 0.95,
  });
  const geom = new THREE.DodecahedronGeometry(1, 1);

  // seven small grey stones in a loose ring round the second pool
  const { x: cx, z: cz } = wide(-2.6, -3.8), r = 0.55;
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7 + 0.2;
    const x = cx + Math.cos(a) * r;
    const z = cz + Math.sin(a) * r;
    const m = new THREE.Mesh(geom, mat);
    m.position.set(x, heightAt(x, z) + 0.05, z);
    m.scale.set(0.08 + (i % 3) * 0.02, 0.05, 0.07);
    m.rotation.set(0.2 * i, i * 0.7, 0.1);
    scene.add(m);
  }
}
