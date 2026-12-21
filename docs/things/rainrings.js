import { heightAt } from '../terrain.js';

export default function (ctx) {
  const { THREE, scene, onFrame } = ctx;
  const x = -4.5, z = 4.5;

  const mat = new THREE.MeshBasicMaterial({
    color: 0xdff3f8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, heightAt(x, z) + 0.075, z);
  scene.add(ring);

  // the drop lands at a fixed moment in each three-second cycle (see raincatcher.js);
  // a is how many seconds ago it landed
  onFrame((t) => {
    let a = (t % 3.0) - 2.85;
    if (a < 0) a += 3.0;
    const r = 0.06 + Math.min(a, 1.6) * 0.2;
    ring.scale.set(r, r, 1);
    mat.opacity = a < 2 ? 0.6 * (1 - a / 2) : 0;
  });
}
