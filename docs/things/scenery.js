// Grass and bushes to fill out the island. Plain scenery: nothing here decides anything.
import { PLACES } from '../life.js';

export default function (ctx) {
  const { THREE, scene } = ctx;
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spots = Object.values(PLACES);
  const clear = (x, z) => Math.hypot(x, z) > 2.2 && spots.every((p) => Math.hypot(p.x - x, p.z - z) > 3.2);

  const tuft = new THREE.ConeGeometry(0.05, 0.26, 5);
  const grass = new THREE.InstancedMesh(tuft, new THREE.MeshStandardMaterial({ color: 0x7fa86a, roughness: 1 }), 260);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  let n = 0;
  while (n < 260) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 10.4;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z)) continue;
    const s = 0.6 + rand() * 0.7;
    e.set((rand() - 0.5) * 0.3, rand() * 6, (rand() - 0.5) * 0.3);
    q.setFromEuler(e);
    m.compose(pos.set(x, 0.18 * s, z), q, sc.set(s, s, s));
    grass.setMatrixAt(n++, m);
  }
  scene.add(grass);

  const bush = new THREE.SphereGeometry(0.6, 16, 12);
  const mat = new THREE.MeshStandardMaterial({ color: 0x5f8f5a, roughness: 1 });
  let placed = 0;
  while (placed < 9) {
    const a = rand() * Math.PI * 2, r = 4 + rand() * 6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z)) continue;
    const b = new THREE.Mesh(bush, mat);
    const s = 0.7 + rand() * 0.8;
    b.scale.set(s * 1.3, s * 0.8, s * 1.3);
    b.position.set(x, 0.25 * s, z);
    scene.add(b);
    placed++;
  }
}
