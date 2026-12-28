// Water that moves: the puddle itself (it grows a little in the rain), raindrop ripples on the pond and the puddle, splashes when the frog
// goes into the water or sits in the puddle, and a drip trail while it swims. Only drawing, no data. The frog cannot change this file.
import { iceOn, waterMaterial, ringMaterial } from './water.js?v=20261221zzzzzzzzzzzzl';
import { POND, WATER_Y, heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzl';
import { PLACES } from './life.js?v=20261221zzzzzzzzzzzzl';

export function makeWaterFx(THREE, scene, sky) {
  const g = new THREE.Group();
  const P = { x: PLACES.puddle.x, z: PLACES.puddle.z };
  const puddleY = heightAt(P.x, P.z) + 0.025;
  // the puddle: a shallow shine on the ground, rounder and wider when it has been raining
  // the same moving water as the pond, only a hand deep, with an uneven edge
  const pg = new THREE.RingGeometry(0.001, 1, 72, 14); pg.rotateX(-Math.PI / 2); { const v = pg.attributes.position, d = new Float32Array(v.count); for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i), a = Math.atan2(z, x), k = 1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7); d[i] = (1 - Math.hypot(x, z)) * 0.3; v.setXYZ(i, x * k, 0, z * k); } pg.setAttribute('depth', new THREE.BufferAttribute(d, 1)); }
  const puddle = new THREE.Mesh(pg, waterMaterial(THREE, { sky, shallow: 0x93b9b4, deep: 0x4d8496, clear: 0.26, wave: 0.11, scale: 0.7, foam: 0.25, ice: 'puddle', far: 0.3 }));
  puddle.position.set(P.x, puddleY, P.z); puddle.scale.set(1.75, 1, 1.4); g.add(puddle);

  // a pool of rings that spread and fade
  const rings = [];
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 44, 4), ringMaterial(THREE, 0.82, POND));
    m.rotation.x = -Math.PI / 2; m.visible = false; g.add(m);
    rings.push({ m, life: 0, max: 1, r0: 0.05, r1: 0.4, y: 0, op: 0.5 });
  }
  let ringAt = 0;
  const ring = (x, y, z, r0, r1, max, op) => { const r = rings[ringAt++ % rings.length]; r.m.position.set(x, y, z); r.life = max; r.max = max; r.r0 = r0; r.r1 = r1; r.op = op; r.m.visible = true; };

  // droplets thrown up by a splash
  const drops = [];
  const dropGeo = new THREE.SphereGeometry(0.035, 6, 5), dropMat = new THREE.MeshBasicMaterial({ color: 0xdff2fa, transparent: true, opacity: 0.85, depthWrite: false });
  for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(dropGeo, dropMat); m.visible = false; g.add(m); drops.push({ m, v: new THREE.Vector3(), life: 0, floor: 0 }); }
  let dropAt = 0;
  const splash = (x, y, z, n, power) => {
    for (let i = 0; i < n; i++) {
      const d = drops[dropAt++ % drops.length], a = Math.random() * Math.PI * 2, s = (0.35 + Math.random() * 0.7) * power;
      d.m.position.set(x, y, z); d.v.set(Math.cos(a) * s, (1.2 + Math.random() * 1.4) * power, Math.sin(a) * s); d.life = 1.2; d.floor = y - 0.01; d.m.visible = true;
    }
  };
  scene.add(g);

  let wasIn = 0, nextDrip = 0, nextSoak = 0, nextRain = 0, last = 0;
  const inPuddle = (x, z) => Math.hypot(x - P.x, z - P.z) < 1.15;
  return {
    puddle: P,
    // frog: {x,z}, swimming 0..1, mode, wet: is it raining, level: how good at swimming (0 to 5)
    update(t, dt, frog, swimming, mode, wet, level = 0) {
      const step = Math.min(0.1, dt || 0.016);
      // the puddle fills a little in the rain and shrinks as it dries
      const want = wet && iceOn('puddle').x < 0.4 ? 2.0 : iceOn('puddle').x >= 0.4 ? puddle.scale.x : 1.75;
      puddle.scale.x += (want - puddle.scale.x) * Math.min(1, step * 0.4); puddle.scale.z = puddle.scale.x * 0.8;
      // raindrops land on the water
      if (wet && t > nextRain) {
        nextRain = t + 0.12 + Math.random() * 0.16;
        const pondShut = iceOn('pond').x > 0.4, puddleShut = iceOn('puddle').x > 0.4;
        if (Math.random() < 0.65) { if (!pondShut) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (POND.r - 0.3); ring(POND.x + Math.cos(a) * r, WATER_Y + 0.01, POND.z + Math.sin(a) * r, 0.03, 0.3, 0.9, 0.45); } }
        else if (!puddleShut) { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * puddle.scale.x * 0.8; ring(P.x + Math.cos(a) * r, puddleY + 0.01, P.z + Math.sin(a) * r * 0.8, 0.03, 0.22, 0.8, 0.5); }
      }
      // going into or out of the pond: a splash, bigger when he is stronger at it
      const inNow = swimming > 0.35 ? 1 : 0;
      if (inNow !== wasIn && iceOn('pond').x >= 1) wasIn = inNow; if (inNow !== wasIn) { splash(frog.x, WATER_Y + 0.03, frog.z, 10 + level * 2, 0.9 + level * 0.12); ring(frog.x, WATER_Y + 0.01, frog.z, 0.2, 1.6, 1.3, 0.5); wasIn = inNow; }
      // swimming: drips off the strokes (more when he is a stronger swimmer)
      if (inNow && t > nextDrip) { nextDrip = t + (level >= 3 ? 0.35 : 0.7); splash(frog.x, WATER_Y + 0.05, frog.z, 2, 0.5); }
      // sitting in the puddle: now and then a little splash and a ring
      if (mode === 'soak' && iceOn('puddle').x < 1 && inPuddle(frog.x, frog.z) && t > nextSoak) { nextSoak = t + 1.6 + Math.random(); splash(frog.x, puddleY + 0.04, frog.z, 4, 0.45); ring(frog.x, puddleY + 0.012, frog.z, 0.15, 0.7, 1.1, 0.5); }
      // draw the rings and droplets
      for (const r of rings) {
        if (r.life <= 0) { r.m.visible = false; continue; }
        r.life -= step; const u = 1 - Math.max(0, r.life) / r.max;
        r.m.scale.setScalar(r.r0 + (r.r1 - r.r0) * u); r.m.material.opacity = (1 - u) * r.op;
      }
      for (const d of drops) {
        if (d.life <= 0) { d.m.visible = false; continue; }
        d.life -= step; d.v.y -= 6 * step; d.m.position.addScaledVector(d.v, step);
        if (d.m.position.y < d.floor) d.life = 0;
      }
    },
  };
}
