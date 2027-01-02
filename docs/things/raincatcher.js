import { wide } from '../widen.js?v=20261221zzzzzzzzzzzzt';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzzt';

export const RAIN_CATCHER = wide(-4.5, 4.5);
// Shared footprint, with a margin for the width of grass blades.
export const rainCatcherClear = (x, z, reach = 0.25) => Math.hypot(x - RAIN_CATCHER.x, z - RAIN_CATCHER.z) >= 0.38 + reach;

export default function (ctx) {
  const { THREE, scene, onFrame } = ctx;
  const { x, z } = RAIN_CATCHER;
  const g = new THREE.Group();
  g.position.set(x, heightAt(x, z), z);
  scene.add(g);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.28, 0.2, 14, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xb8a88a, roughness: 0.9, side: THREE.DoubleSide })
  );
  bowl.position.y = 0.1;
  g.add(bowl);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.28, 0.035, 14), bowl.material);
  floor.position.y = 0.018;
  g.add(floor);

  const water = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 14),
    new THREE.MeshStandardMaterial({ color: 0x8fb8c8, roughness: 0.2, transparent: true, opacity: 0.8 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.12;
  g.add(water);

  const drop = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0xcfe6ee, roughness: 0.1 })
  );
  g.add(drop);

  onFrame((t) => {
    const k = (t % 3.0) / 3.0;
    drop.position.set(0, 0.7 - k * 0.6, 0);
    drop.visible = k > 0.05 && k < 0.95;
    water.scale.setScalar(1 + (k > 0.9 ? (k - 0.9) * 0.25 : 0));
  });
}
