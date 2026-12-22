// Quill the hedgehog as a character: a small, round, upright creature with big eyes, drawn the same storybook way as the frog.
// He has a life of his own (life.quillAt says where he is and what he is doing from the clock). Here he walks there,
// looks at the frog when they are together, nods while he talks, and curls up in his den at night.
// Cannot be changed by the frog.
import { heightAt } from './terrain.js?v=20261221zzb';

const SPEED = 1.5;

export function makeQuill(THREE, scene, life) {
  const std = (color, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough });
  const outlineMat = new THREE.MeshBasicMaterial({ color: 0x2f1d12, side: THREE.BackSide });
  const part = (geo, mat, x, y, z, sc = [1, 1, 1], outline = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sc[0], sc[1], sc[2]);
    if (outline) { const h = new THREE.Mesh(geo, outlineMat); h.scale.setScalar(outline); m.add(h); }
    return m;
  };
  const sph = (r, seg = 16) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));
  const back = std(0x6b4f3a), spine = std(0x3f2e22), tip = std(0xd8c19a), skin = std(0xe8cfa6), belly = std(0xf1dfbd), pink = std(0xe99a8c), dark = std(0x24170f, 0.4), white = std(0xffffff, 0.3);

  const root = new THREE.Group();
  const g = new THREE.Group(); // the body, tilted and bobbed while he walks
  root.add(g);

  // the round back and its spines
  g.add(part(sph(0.4, 20), back, 0, 0.52, -0.07, [1.02, 1.08, 0.98], 1.03));
  const spikeGeo = new THREE.ConeGeometry(0.05, 0.27, 5);
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 110; i++) {
    const a = i * 2.399, y = 0.2 + ((i * 0.618) % 1) * 0.68; // golden-angle spread over the back and sides
    const ring = Math.sqrt(Math.max(0.02, 1 - ((y - 0.52) / 0.46) ** 2));
    const dir = new THREE.Vector3(Math.sin(a) * ring, (y - 0.52) / 0.46 * 0.9, -Math.abs(Math.cos(a)) * ring * 0.95 - 0.15).normalize();
    if (dir.z > -0.05 && y < 0.78) continue; // keep the front clear for the tummy and face
    const s = new THREE.Mesh(spikeGeo, i % 4 === 0 ? tip : spine);
    s.position.set(dir.x * 0.46, 0.52 + dir.y * 0.5, -0.07 + dir.z * 0.46);
    s.quaternion.setFromUnitVectors(up, dir);
    s.scale.setScalar(0.85 + ((i * 37) % 10) / 30);
    g.add(s);
  }
  // tummy, head, snout
  g.add(part(sph(0.3), belly, 0, 0.45, 0.17, [0.95, 1.05, 0.62], 1.03));
  const head = new THREE.Group(); head.position.set(0, 0.86, 0.12); g.add(head);
  head.add(part(sph(0.27, 20), skin, 0, 0, 0, [1, 0.95, 1], 1.035));
  head.add(part(sph(0.14), skin, 0, -0.04, 0.22, [1, 0.8, 1.3], 1.05));
  const nose = part(sph(0.045, 10), dark, 0, -0.01, 0.4); head.add(nose);
  // eyes: big and round, with a shine, so he looks like someone
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(sx * 0.115, 0.07, 0.2);
    eye.add(part(sph(0.085, 14), white, 0, 0, 0, [1, 1, 0.8], 1.06));
    const pupil = part(sph(0.052, 12), dark, 0, -0.005, 0.045); eye.add(pupil);
    eye.add(part(sph(0.017, 8), white, 0.018, 0.02, 0.085));
    head.add(eye); eyes.push({ eye, pupil });
    head.add(part(sph(0.045, 10), pink, sx * 0.17, -0.07, 0.2, [1, 0.7, 0.6]));       // cheeks
    head.add(part(sph(0.07, 10), skin, sx * 0.18, 0.21, -0.02, [1, 1.1, 0.6], 1.08)); // ears
    head.add(part(sph(0.035, 8), pink, sx * 0.18, 0.21, 0.0, [1, 1.1, 0.5]));
  }
  // arms and feet
  const arms = [], feet = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * 0.3, 0.6, 0.16); g.add(arm);
    arm.add(part(sph(0.07, 10), skin, 0, -0.1, 0.02, [0.8, 1.6, 0.8], 1.08));
    arm.add(part(sph(0.06, 10), skin, 0, -0.22, 0.04, [1, 1, 1], 1.08));
    arms.push(arm);
    const foot = part(sph(0.1, 12), skin, sx * 0.15, 0.07, 0.1, [0.9, 0.55, 1.4], 1.06); root.add(foot); feet.push(foot);
  }

  root.scale.setScalar(0.95);
  root.visible = false;
  scene.add(root);

  let pos = null, heading = 0, phase = 0, walkK = 0, curl = 0, wide = 0, path = [], goalKey = '', denKey = '';
  // his nest: a heap of dry leaves that gets bigger as he brings more, and the things he keeps beside it
  const den = new THREE.Group(); scene.add(den); const leaf = new THREE.CircleGeometry(0.13, 5), browns = [0x8a5a34, 0x9c6b3a, 0x6f4a2e, 0xa9803f, 0x7a4f2c].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.DoubleSide }));
  function drawDen(Q) {
    if (!Q || !Q.denAt) return; const k = `${Q.den}|${Q.denAt.x}|${Q.denAt.z}`; if (k === denKey) return; denKey = k; den.clear();
    const n = 46 + Math.round((Q.den || 1) * 26), R = 0.5 + 0.07 * (Q.den || 1), H = 0.26 + 0.075 * (Q.den || 1), y0 = heightAt(Q.denAt.x, Q.denAt.z); let s = 31; const rr = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const under = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8, 0, 6.3, 0, 1.57), browns[2]); under.scale.set(R * 0.92, H * 0.9, R * 0.92); den.add(under);
    for (let i = 0; i < n; i++) { const a = rr() * 6.283, e = Math.pow(rr(), 0.7) * 1.45, m = new THREE.Mesh(leaf, browns[i % 5]); m.position.set(Math.cos(a) * Math.cos(e) * R, Math.sin(e) * H + 0.02, Math.sin(a) * Math.cos(e) * R); m.rotation.set(-1.57 + (rr() - 0.5) * 1.5, rr() * 6, (rr() - 0.5)); m.scale.setScalar(0.7 + rr() * 0.8); den.add(m); }
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), new THREE.MeshStandardMaterial({ color: 0x2c1f16, roughness: 1 })); const an = Math.atan2(-Q.denAt.x, -Q.denAt.z); mouth.position.set(Math.sin(an) * (R + 0.02), 0.17, Math.cos(an) * (R + 0.02)); mouth.rotation.y = an; den.add(mouth);
    den.position.set(Q.denAt.x, y0, Q.denAt.z);
  }
  const lerpAngle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  // returns where he is now and what he is doing, so the page can put his words above him
  function update(now, t, dt, o = {}) {
    const q = life.quillAt(now, o.seed || 1337, { frogListens: !!o.frogListens, home: o.home, doing: o.doing });
    if (!pos) pos = { x: q.x, z: q.z };
    // he goes round buildings, like anybody
    const goal = `${q.x.toFixed(1)},${q.z.toFixed(1)}`; if (goal !== goalKey) { goalKey = goal; path = life.route(pos, { x: q.x, z: q.z }); }
    while (path.length > 1 && Math.hypot(path[0].x - pos.x, path[0].z - pos.z) < 0.15) path.shift();
    const to = path[0] || q, far = Math.hypot(q.x - pos.x, q.z - pos.z);
    const dx = to.x - pos.x, dz = to.z - pos.z, dist = Math.hypot(dx, dz);
    drawDen(o.den);
    let moving = false;
    if (o.frog && dist < 1.7 && Math.hypot(q.x - o.frog.x, q.z - o.frog.z) < 1.55) { /* where he means to be is taken: here will do */ } else if (far > 30) { pos.x = q.x; pos.z = q.z; } // first sight, or he has been away a while
    else if (dist > 0.06) { const step = Math.min(dist, SPEED * dt * (o.fast ? 2 : 1)); pos.x += dx / dist * step; pos.z += dz / dist * step; moving = step > 0.0005; heading = lerpAngle(heading, Math.atan2(dx, dz), Math.min(1, dt * 6)); }
    // room for a round frog: he does not stand inside him
    if (o.frog) { const fx = pos.x - o.frog.x, fz = pos.z - o.frog.z, fd = Math.hypot(fx, fz); if (fd < 1.55) { const k = Math.min(1, dt * 5) * (1.55 - fd), a = fd > 0.02 ? 1 / fd : 1; pos.x += (fd > 0.02 ? fx * a : 1) * k; pos.z += (fd > 0.02 ? fz * a : 0) * k; } }
    wide += ((o.trip ? 1 : 0) - wide) * Math.min(1, dt * 0.5); for (const e of eyes) e.pupil.scale.setScalar(1 + 0.48 * wide);
    const asleep = q.asleep && !moving;
    const withFrog = q.visiting && !moving && o.frog;
    if (withFrog) heading = lerpAngle(heading, Math.atan2(o.frog.x - pos.x, o.frog.z - pos.z), Math.min(1, dt * 3));
    walkK += ((moving ? 1 : 0) - walkK) * Math.min(1, dt * 8);
    curl += ((asleep ? 1 : 0) - curl) * Math.min(1, dt * 2);
    if (moving) phase += dt * 9;

    const gy = heightAt(pos.x, pos.z);
    root.visible = true;
    root.position.set(pos.x, gy, pos.z);
    root.rotation.y = heading;
    const breathe = Math.sin(t * 2.1) * 0.015;
    g.position.y = Math.abs(Math.sin(phase)) * 0.05 * walkK - curl * 0.12;
    g.rotation.z = Math.sin(phase) * 0.07 * walkK;
    g.rotation.x = curl * 0.35 + (q.mode === 'forage' && !moving ? 0.28 + Math.sin(t * 1.5) * 0.06 : 0) + (q.mode === 'sniff' && !moving ? Math.sin(t * 3) * 0.05 : 0);
    g.scale.set(1 + curl * 0.1, 1 + breathe - curl * 0.28, 1 + curl * 0.1);
    // head: nods while he talks, glances about when he is on his own
    const talking = !!o.talking;
    head.rotation.x = (talking ? Math.sin(t * 9) * 0.09 : 0) + (q.mode === 'sit' && !moving ? Math.sin(t * 0.7) * 0.05 : 0) + curl * 0.35;
    head.rotation.y = withFrog ? Math.sin(t * 0.6) * 0.1 : Math.sin(t * 0.5) * 0.2 * (1 - curl);
    nose.position.y = -0.01 + Math.sin(t * (q.mode === 'sniff' ? 14 : 5)) * 0.008;
    // eyes close when asleep, and blink now and then
    const blink = (Math.sin(t * 0.9) > 0.985 ? 0.1 : 1);
    for (const e of eyes) { e.eye.scale.y = Math.max(0.1, (1 - curl) * blink); e.pupil.position.x = withFrog ? 0 : Math.sin(t * 0.5) * 0.012; }
    arms[0].rotation.x = Math.sin(phase) * 0.7 * walkK + (talking ? Math.sin(t * 7) * 0.5 - 0.5 : 0);
    arms[1].rotation.x = -Math.sin(phase) * 0.7 * walkK + (talking ? Math.sin(t * 6 + 1) * 0.35 - 0.3 : 0);
    arms[0].rotation.z = -0.15; arms[1].rotation.z = 0.15;
    feet[0].position.y = 0.07 + Math.max(0, Math.sin(phase)) * 0.08 * walkK;
    feet[1].position.y = 0.07 + Math.max(0, -Math.sin(phase)) * 0.08 * walkK;
    const label = moving ? (q.visiting ? 'coming over to see the frog' : 'ambling about') : q.label;
    return { x: pos.x, z: pos.z, y: gy + 1.25 - curl * 0.35, label, asleep, visiting: q.visiting, moving, with: !!withFrog };
  }
  return { update, group: root };
}
