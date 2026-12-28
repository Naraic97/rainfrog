import { wide } from '../widen.js?v=20261221zzzzzzzzzzzzs';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzs';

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
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.45, 24), mat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, heightAt(x, z) + 0.09, z);
  scene.add(ring);

  // a quick pulse inside the slow drop, one and a half seconds each
  onFrame((t) => {
    const a = t % 1.5;
    const s = 0.9 + a * 0.9;
    ring.scale.set(s, s, 1);
    mat.opacity = a < 1.1 ? 0.3 * (1 - a / 1.1) : 0;
  });
}
