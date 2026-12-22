// The pond: water that shimmers, lily pads, reeds on the bank, and ripples where the frog swims.
import { POND, WATER_Y, heightAt } from './terrain.js?v=20261221zf';

export function makePond(THREE, scene) {
  const g = new THREE.Group();
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(POND.r + 0.5, 64),
    new THREE.MeshStandardMaterial({ color: 0x5f9fb8, roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.82 }),
  );
  water.rotation.x = -Math.PI / 2;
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
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x6f8f4a, roughness: 1 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0x7a5538, roughness: 0.9 });
  const reeds = [];
  for (let i = 0; i < 26; i++) {
    const a = i * 0.62 + (i % 3) * 0.1, r = POND.r + 0.3 + ((i * 53) % 10) / 10 * 0.9;
    const x = POND.x + Math.cos(a) * r, z = POND.z + Math.sin(a) * r;
    if (Math.hypot(x - 9, z + 8.4) < 1.4) continue;
    const h = 0.7 + ((i * 29) % 10) / 10 * 0.7;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, h, 5), reedMat);
    stem.position.set(x, heightAt(x, z) + h / 2, z);
    stem.rotation.z = Math.sin(i) * 0.12; stem.rotation.x = Math.cos(i * 1.7) * 0.12;
    g.add(stem); reeds.push(stem);
    if (i % 3 === 0) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 6), headMat); c.position.set(x, heightAt(x, z) + h + 0.02, z); g.add(c); }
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
      water.material.color.setHSL(0.54, 0.38, 0.5 + Math.sin(t * 0.7) * 0.015);
      pads.forEach((p, i) => { p.position.y = WATER_Y + 0.02 + Math.sin(t * 0.9 + i) * 0.008; });
      reeds.forEach((r, i) => { r.rotation.z = Math.sin(i) * 0.12 + Math.sin(t * 0.8 + i * 0.7) * 0.05; });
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
