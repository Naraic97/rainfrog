// The pond: water that shimmers, lily pads, reeds on the bank, and ripples where the frog swims.
import { waterDisc, waterMaterial } from './water.js?v=20261221zzg';
import { POND, WATER_Y, heightAt, underBuilding } from './terrain.js?v=20261221zzg';

export function makePond(THREE, scene, sky) {
  const g = new THREE.Group();
  const water = new THREE.Mesh(waterDisc(THREE, POND.x, POND.z, WATER_Y, 0, POND.r + 0.9, heightAt), waterMaterial(THREE, { sky }));
  water.position.set(POND.x, WATER_Y, POND.z);
  g.add(water);

  // lily pads
  const padGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.02, 14, 1, false, 0.5, Math.PI * 1.85);
  const padMat = new THREE.MeshStandardMaterial({ color: 0x5f8f4a, roughness: 0.8 });
  const pads = [];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + 0.7, r = 0.5 + ((i * 37) % 10) / 10 * (POND.r - 1.2);
    const p = new THREE.Mesh(padGeo, padMat);
    p.position.set(POND.x + Math.cos(a) * r, WATER_Y + 0.02, POND.z + Math.sin(a) * r);
    p.rotation.y = i * 1.3; p.scale.setScalar(0.7 + (i % 3) * 0.25);
    g.add(p); pads.push(p);
    if (i % 4 === 1) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf6b8d0, roughness: 0.6 }));
      f.position.set(p.position.x + 0.05, WATER_Y + 0.08, p.position.z); g.add(f);
    }
  }

  // reeds and cattails round the bank
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x6f8f4a, roughness: 1, side: THREE.DoubleSide });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x7a5538, roughness: 0.9 });
  const reeds = [], stemG = new THREE.CylinderGeometry(0.011, 0.02, 1, 6), headG = new THREE.CapsuleGeometry(0.034, 0.16, 4, 8), tipG = new THREE.CylinderGeometry(0.004, 0.008, 0.12, 5); stemG.translate(0, 0.5, 0);
  // a long blade that arches over at the end
  const leafG = new THREE.PlaneGeometry(0.05, 1, 1, 8); { const p = leafG.attributes.position; for (let k = 0; k < p.count; k++) { const v = p.getY(k) + 0.5; p.setXYZ(k, p.getX(k) * (1 - v * v), v, v * v * v * 0.3); } leafG.computeVertexNormals(); }
  for (let i = 0; i < 26; i++) {
    const a = i * 0.62 + (i % 3) * 0.1, r = POND.r + 0.3 + ((i * 53) % 10) / 10 * 0.9;
    const x = POND.x + Math.cos(a) * r, z = POND.z + Math.sin(a) * r;
    if (Math.hypot(x - 9, z + 8.4) < 1.4 || underBuilding(x, z, 0.35)) continue;
    const h = 0.7 + ((i * 29) % 10) / 10 * 0.7;
    // stem, leaves and head are one plant that bends from the root
    const plant = new THREE.Group(), stem = new THREE.Mesh(stemG, reedMat); stem.scale.y = h; plant.add(stem);
    for (let k = 0; k < 3; k++) { const l = new THREE.Mesh(leafG, reedMat); l.scale.y = h * (0.6 + ((i * 7 + k * 5) % 10) / 28); l.rotation.set(0, k * 2.1 + i, 0); l.rotateX(0.16 + (k % 2) * 0.12); plant.add(l); }
    if (i % 3 === 0) { const c = new THREE.Mesh(headG, headMat); c.position.y = h - 0.02; plant.add(c); const tip = new THREE.Mesh(tipG, reedMat); tip.position.y = h + 0.13; plant.add(tip); }
    plant.position.set(x, heightAt(x, z) - 0.02, z); plant.userData.tilt = [Math.cos(i * 1.7) * 0.09, Math.sin(i) * 0.09]; plant.rotation.set(plant.userData.tilt[0], 0, plant.userData.tilt[1]);
    g.add(plant); reeds.push(plant);
  }
  // stones on the bank
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9a9a92, roughness: 1 });
  for (let i = 0; i < 7; i++) {
    const a = 3.9 + i * 0.5, r = POND.r + 0.15 + (i % 2) * 0.4;
    const x = POND.x + Math.cos(a) * r, z = POND.z + Math.sin(a) * r;
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.18 + (i % 3) * 0.06, 8, 6), stoneMat);
    s.scale.y = 0.6; s.position.set(x, heightAt(x, z) + 0.05, z); g.add(s);
  }

  // ripples that follow the frog when it is in the water
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.0, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.visible = false; g.add(m); rings.push(m);
  }
  scene.add(g);

  return {
    update(t, frogPos, swimming) {
      pads.forEach((p, i) => { p.position.y = WATER_Y + 0.02 + Math.sin(t * 0.9 + i) * 0.008; });
      reeds.forEach((r, i) => { r.rotation.z = r.userData.tilt[1] + Math.sin(t * 0.8 + i * 0.7) * 0.035; });
      rings.forEach((m, i) => {
        m.visible = swimming > 0.3;
        if (!m.visible) return;
        const u = ((t * 0.7 + i / 3) % 1);
        m.position.set(frogPos.x, WATER_Y + 0.03, frogPos.z);
        m.scale.setScalar(0.5 + u * 1.7);
        m.material.opacity = (1 - u) * 0.45;
      });
    },
  };
}
