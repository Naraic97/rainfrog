// Grass and bushes to fill out the island. Plain scenery: nothing here decides anything.
import { blades, lump, lit } from '../handmade.js?v=20261221zzzzb';
import { PLACES, CAFE } from '../life.js?v=20261221zzzzb';
import { heightAt, nearWater, underBuilding } from '../terrain.js?v=20261221zzzzb';
import { addSolids } from '../solid.js?v=20261221zzzzb';

export default function (ctx) {
  const { THREE, scene } = ctx;
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const spots = Object.values(PLACES);
  const clear = (x, z) => Math.hypot(x, z) > 2.2 && !nearWater(x, z, 0.4) && spots.every((p) => Math.hypot(p.x - x, p.z - z) > 3.2) && Math.hypot(x - CAFE.c.x, z - CAFE.c.z) > 6.2 && Math.hypot(x - CAFE.doorOut.x, z - CAFE.doorOut.z) > 3.2; // nothing grows in the cafe's yard or across its doorstep

  const tuft = blades(THREE, 0.34, 5, 0.022, 0.08); tuft.translate(0, -0.19, 0);
  const grass = new THREE.InstancedMesh(tuft, new THREE.MeshStandardMaterial({ color: 0x7fa86a, roughness: 1, side: THREE.DoubleSide }), 560);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), pos = new THREE.Vector3();
  let n = 0;
  while (n < 560) {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 16.4;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z)) continue;
    const s = 0.6 + rand() * 0.7;
    e.set((rand() - 0.5) * 0.3, rand() * 6, (rand() - 0.5) * 0.3);
    q.setFromEuler(e);
    m.compose(pos.set(x, heightAt(x, z) + 0.18 * s, z), q, sc.setScalar(underBuilding(x, z, 0.1) ? 0.0001 : s));
    grass.setMatrixAt(n++, m);
  }
  scene.add(grass);

  const bush = lit(THREE, lump(THREE, 0.6, 0.6, 0.6, { amp: 0.07, s: 6, w: 22, h: 14, freq: 2.2 }), 0.72, 1.1);
  const bushes = [];
  let placed = 0;
  while (placed < 22) {
    const a = rand() * Math.PI * 2, r = 4 + rand() * 11;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!clear(x, z)) continue;
    const b = new THREE.Mesh(bush, new THREE.MeshStandardMaterial({ color: 0x5f8f5a, roughness: 1, transparent: true, vertexColors: true }));
    const s = 0.7 + rand() * 0.8;
    if (underBuilding(x, z, 0.7 * s)) { placed++; continue; } // not through somebody's wall
    b.scale.set(s * 1.3, s * 0.8, s * 1.3);
    b.position.set(x, heightAt(x, z) + 0.25 * s, z);
    scene.add(b);
    bushes.push({ mesh: b, r: 0.6 * s * 1.3 });
    addSolids([{ x, z, r: 0.6 * s * 1.3 * 0.85 }]); // a bush is a solid green mound: nobody walks through it
    placed++;
  }

  // a bush that is between the camera and the frog fades out, so the frog is never hidden
  const { camera, frog, onFrame } = ctx;
  onFrame((t, dt) => {
    const c = camera.position, f = frog.position;
    const dx = f.x - c.x, dz = f.z - c.z;
    const len2 = dx * dx + dz * dz || 1;
    for (const b of bushes) {
      const bx = b.mesh.position.x - c.x, bz = b.mesh.position.z - c.z;
      const u = (bx * dx + bz * dz) / len2; // how far along the way to the frog
      const off = Math.hypot(bx - dx * u, bz - dz * u);
      const blocking = u > 0 && u < 1 && off < b.r + 0.5;
      const mat = b.mesh.material;
      mat.opacity += ((blocking ? 0.18 : 1) - mat.opacity) * (1 - Math.exp(-dt * 6));
      mat.depthWrite = mat.opacity > 0.9;
    }
  });
}
