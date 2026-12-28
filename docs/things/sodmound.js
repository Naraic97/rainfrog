import { wide } from '../widen.js?v=20261221zzzzzzzzzzzze';
import { heightAt } from '../terrain.js?v=20261221zzzzzzzzzzzze';

export default function (ctx) {
  const { THREE, scene } = ctx;
  const soil = new THREE.MeshStandardMaterial({ color: 0x6b5a44, roughness: 1 });
  const turf = new THREE.MeshStandardMaterial({ color: 0x7a9a58, roughness: 1 });
  const stalk = new THREE.MeshStandardMaterial({ color: 0x9ab26a, roughness: 1 });

  // a low sod house, a green mound with stalks bending out at the eaves
  const { x, z } = wide(-4.2, 1.2);
  const h = heightAt(x, z);

  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), soil);
  mound.position.set(x, h, z);
  mound.scale.set(1, 0.4, 0.8);
  scene.add(mound);

  const top = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), turf);
  top.position.set(x, h + 0.02, z);
  top.scale.set(1, 0.42, 0.8);
  scene.add(top);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const ex = x + Math.cos(a) * 0.46, ez = z + Math.sin(a) * 0.37;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.12, 4), stalk);
    s.position.set(ex, h + 0.06, ez);
    s.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
    scene.add(s);
  }
}
