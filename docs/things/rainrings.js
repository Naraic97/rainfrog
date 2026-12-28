import { wide } from '../widen.js?v=20261221zzzzzzzzzzzzi';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzi';

export default function (ctx) {
  const { THREE, scene, onFrame } = ctx;
  const { x, z } = wide(-4.5, 4.5);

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

  // a fainter second ring follows the first by half a second
  const mat2 = new THREE.MeshBasicMaterial({
    color: 0xdff3f8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ring2 = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32), mat2);
  ring2.rotation.x = -Math.PI / 2;
  ring2.position.set(x, heightAt(x, z) + 0.07, z);
  scene.add(ring2);

  // the drop lands at a fixed moment in each three-second cycle (see raincatcher.js);
  // a is how many seconds ago it landed
  onFrame((t) => {
    let a = (t % 3.0) - 2.85;
    if (a < 0) a += 3.0;
    const r = 0.06 + Math.min(a, 1.6) * 0.2;
    ring.scale.set(r, r, 1);
    mat.opacity = a < 2 ? 0.6 * (1 - a / 2) : 0;

    const b = a - 0.5;
    if (b < 0) {
      ring2.scale.set(0.06, 0.06, 1);
      mat2.opacity = 0;
    } else {
      const r2 = 0.06 + Math.min(b, 1.6) * 0.2;
      ring2.scale.set(r2, r2, 1);
      mat2.opacity = b < 1.6 ? 0.3 * (1 - b / 1.6) : 0;
    }
  });
}
