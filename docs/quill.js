// Quill the hedgehog as a character: a small, round, upright creature with big eyes, drawn the same storybook way as the frog.
// He has a life of his own (life.quillAt says where he is and what he is doing from the clock). Here he walks there,
// looks at the frog when they are together, nods while he talks, and curls up in his den at night.
// Cannot be changed by the frog.
import { heightAt } from './terrain.js?v=20261221zzz';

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
  const back = std(0x86664a), skin = std(0xe8cfa6), belly = std(0xf1dfbd), pink = std(0xe99a8c), dark = std(0x24170f, 0.4), white = std(0xffffff, 0.3);

  const root = new THREE.Group();
  const g = new THREE.Group(); // the body, tilted and bobbed while he walks
  root.add(g);

  // the round back, and a coat of spines over it: evenly spread, banded, all lying the way they grow, shorter toward the edge where they meet the fur
  g.add(part(sph(0.4, 28), back, 0, 0.52, -0.07, [1.02, 1.08, 0.98], 1.02));
  const spineG = new THREE.ConeGeometry(0.0185, 1, 5, 5); spineG.translate(0, 0.5, 0);
  { const p = spineG.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), bands = [[0, 0x4a3526], [0.34, 0x3a2719], [0.5, 0xa5835a], [0.68, 0xf0dfba], [0.84, 0xd9bd8c], [1, 0x33231a]], mix = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const h = p.getY(i); let k = 0; while (k < bands.length - 2 && h > bands[k + 1][0]) k++; c.set(bands[k][1]).lerp(mix.set(bands[k + 1][1]), (h - bands[k][0]) / (bands[k + 1][0] - bands[k][0])); col.set([c.r, c.g, c.b], i * 3); }
    spineG.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const spineM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), V = (x, y, z) => new THREE.Vector3(x, y, z), up = V(0, 1, 0), swept = V(0, -0.55, -0.85).normalize();
  // n points spread evenly over a ball squashed to r; keep says how far in from the edge of the coat a point is (0 at the edge, less is bare)
  function coat(n, at, r, len, keep) {
    const list = [], d = V(), nrm = V(), dir = V();
    for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996; d.set(Math.cos(a) * q, y, Math.sin(a) * q); const e = keep(d); if (e <= 0) continue;
      nrm.set(d.x / r.x, d.y / r.y, d.z / r.z).normalize(); dir.copy(swept).addScaledVector(nrm, -swept.dot(nrm)); dir.multiplyScalar(0.85).add(nrm).normalize();
      const j = Math.sin(i * 12.99) * 43758.5, f = j - Math.floor(j), k = Math.min(1, e / 0.3); list.push([V(at.x + d.x * r.x, at.y + d.y * r.y, at.z + d.z * r.z), new THREE.Quaternion().setFromUnitVectors(up, dir), len * (0.45 + 0.55 * k) * (0.94 + f * 0.12), 0.8 + 0.2 * k, f]); }
    const m = new THREE.InstancedMesh(spineG, spineM, list.length), M = new THREE.Matrix4(), c = new THREE.Color(); list.forEach(([o, qn, l, w, f], i) => { m.setMatrixAt(i, M.compose(o, qn, V(w, l, w))); m.setColorAt(i, c.setScalar(0.88 + f * 0.24)); }); m.frustumCulled = false; return m;
  }
  const headBall = V(0, 0.86, 0.12), bodyAt = V(0, 0.52, -0.07), bodyR = V(0.4, 0.425, 0.385), tmp = V();
  // over the back and round the sides to a clean line; none under him, and none where his head sits
  const bodyCoat = coat(1150, bodyAt, bodyR, 0.2, (d) => { tmp.set(bodyAt.x + d.x * bodyR.x, bodyAt.y + d.y * bodyR.y, bodyAt.z + d.z * bodyR.z); return tmp.distanceTo(headBall) < 0.235 ? 0 : Math.min(0.42 - d.z + Math.max(0, d.y) * 0.45, (d.y + 0.8) * 1.1); });
  g.add(bodyCoat);
  // tummy, head, snout
  g.add(part(sph(0.3, 24), belly, 0, 0.45, 0.15, [1.02, 1.08, 0.66], 1.025));
  const head = new THREE.Group(); head.position.set(0, 0.86, 0.12); g.add(head);
  const mask = std(0xb48c62), fur = std(0xf3e3c4);
  head.add(part(sph(0.27, 26), skin, 0, 0, 0, [1.02, 0.95, 1], 1.03));
  // his hood of spines comes down to a point between the ears
  head.add(coat(620, V(0, 0, 0), V(0.268, 0.252, 0.266), 0.145, (d) => Math.min(0.5, 0.86 * d.y - 0.62 * d.z - 0.02 + Math.max(0, 0.16 - Math.abs(d.x)) * 0.5 - (Math.abs(Math.abs(d.x) - 0.66) < 0.17 && d.y > 0.3 && d.z > 0 ? 1 : 0))));
  // a long nose that turns up a little, pale round the mouth and darker along the top
  { const pts = [[0, 0.29], [0.036, 0.284], [0.06, 0.24], [0.09, 0.17], [0.132, 0.085], [0.178, 0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), sn = new THREE.Mesh(new THREE.LatheGeometry(pts, 22), fur); sn.rotation.x = 1.46; sn.position.set(0, -0.055, 0.115); sn.scale.set(1, 1, 0.86); const hull = new THREE.Mesh(sn.geometry, outlineMat); hull.scale.set(1.05, 1.012, 1.05); sn.add(hull); head.add(sn); }
  for (const sx of [-1, 1]) head.add(part(sph(0.115, 18), mask, sx * 0.112, 0.055, 0.166, [0.95, 1.02, 0.62])); // the darker fur round the eyes
  const nose = part(sph(0.048, 14), dark, 0, -0.012, 0.402, [1.1, 0.9, 0.95]); nose.add(part(sph(0.012, 8), white, 0.014, 0.022, 0.036)); head.add(nose);
  // a small dry smile
  { const c = new THREE.CatmullRomCurve3([V(-0.066, -0.088, 0.278), V(-0.032, -0.112, 0.316), V(0, -0.104, 0.341), V(0.032, -0.112, 0.316), V(0.066, -0.088, 0.278)]); head.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.0065, 6), dark)); }
  // eyes: big and round, with a shine, so he looks like someone
  const eyes = [];
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(sx * 0.115, 0.07, 0.2);
    eye.add(part(sph(0.085, 14), white, 0, 0, 0, [1, 1, 0.8], 1.06));
    const pupil = part(sph(0.052, 12), dark, 0, -0.005, 0.045); eye.add(pupil);
    eye.add(part(sph(0.017, 8), white, 0.018, 0.02, 0.085));
    // shut: a soft curved line where the eye was
    const shut = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.0095, 6, 14, Math.PI * 0.8), dark); shut.position.set(sx * 0.118, 0.1, 0.243); shut.rotation.set(-0.25, sx * 0.42, Math.PI * 1.1); shut.visible = false; head.add(shut);
    head.add(eye); eyes.push({ eye, pupil, shut });
    head.add(part(sph(0.045, 10), pink, sx * 0.178, -0.07, 0.178, [1, 0.72, 0.55]));       // cheeks
    head.add(part(sph(0.075, 16), mask, sx * 0.182, 0.195, 0.045, [1, 1.08, 0.5], 1.06)); // ears
    head.add(part(sph(0.045, 12), pink, sx * 0.182, 0.193, 0.068, [1, 1.08, 0.45]));
  }
  // three small claws, on hands and feet
  const clawG = new THREE.ConeGeometry(0.012, 0.05, 6), claws = (to, y, z, w, tilt) => { for (const k of [-1, 0, 1]) { const c = new THREE.Mesh(clawG, dark); c.position.set(k * w, y, z); c.rotation.x = tilt; to.add(c); } };
  // arms and feet
  const arms = [], feet = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(sx * 0.3, 0.6, 0.16); g.add(arm);
    arm.add(part(sph(0.07, 10), skin, 0, -0.1, 0.02, [0.8, 1.6, 0.8], 1.08));
    arm.add(part(sph(0.06, 10), skin, 0, -0.22, 0.04, [1, 1, 1], 1.08));
    claws(arm, -0.275, 0.07, 0.026, 2.6);
    arms.push(arm);
    const foot = part(sph(0.1, 12), skin, sx * 0.15, 0.07, 0.1, [0.9, 0.55, 1.4], 1.06); claws(foot, -0.02, 0.1, 0.036, 1.6); root.add(foot); feet.push(foot);
  }

  root.scale.setScalar(0.95);
  root.visible = false;
  scene.add(root);

  let pos = null, heading = 0, phase = 0, walkK = 0, curl = 0, wide = 0, path = [], goalKey = '', denKey = '';
  // his nest: a heap of dry leaves that gets bigger as he brings more, and the things he keeps beside it
  const den = new THREE.Group(); scene.add(den); const leaf = (() => { const g = new THREE.BufferGeometry(), y = 0.125, w = 0.058; g.setAttribute('position', new THREE.Float32BufferAttribute([0, -y, 0, w, -0.03, 0.022, 0, 0, 0, -w, -0.03, 0.022, w * 0.8, 0.045, 0.02, -w * 0.8, 0.045, 0.02, 0, y, 0.012], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 5, 3, 4, 6, 2, 6, 5, 2]); g.computeVertexNormals(); return g; })(), leafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide, flatShading: true }), browns = [0x8a5a34, 0x9c6b3a, 0x6f4a2e, 0xa9803f, 0x7a4f2c].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, side: THREE.DoubleSide }));
  function drawDen(Q) {
    if (!Q || !Q.denAt) return; const k = `${Q.den}|${Q.denAt.x}|${Q.denAt.z}`; if (k === denKey) return; denKey = k; den.clear();
    const more = Math.min(4, Q.den || 1), C = 0.56 + 0.01 * more, tube = 0.17 + 0.018 * more, y0 = heightAt(Q.denAt.x, Q.denAt.z); let s = 31; const rr = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const ring = new THREE.Mesh(new THREE.TorusGeometry(C, tube * 0.93, 8, 28), browns[2]); ring.rotation.x = -Math.PI / 2; ring.position.y = tube * 0.35; den.add(ring);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(C, 24), browns[0]); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.04; den.add(floor);
    // leaves laid flat over the ring, each lapping the next, with a few blown loose around it
    const n = 300 + Math.round(more * 40), loose = 14, heap = new THREE.InstancedMesh(leaf, leafMat, n + loose), o = new THREE.Object3D(), up = new THREE.Vector3(), along = new THREE.Vector3(), side = new THREE.Vector3(), mx = new THREE.Matrix4(), c = new THREE.Color(); heap.frustumCulled = false;
    for (let i = 0; i < n + loose; i++) {
      const a = i * 2.39996 + (rr() - 0.5) * 0.3, e = -0.35 + rr() * 2.9, off = i >= n, d = off ? C + tube + 0.08 + rr() * 0.4 : C + Math.cos(e) * tube;
      up.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)); if (off) up.set(0, 1, 0); up.x += (rr() - 0.5) * 0.4; up.z += (rr() - 0.5) * 0.4; up.normalize();
      along.set(-Math.sin(a) + (rr() - 0.5) * 1.3, (rr() - 0.5) * 0.7, Math.cos(a) + (rr() - 0.5) * 1.3); side.crossVectors(up, along).normalize(); along.crossVectors(up, side).normalize();
      o.quaternion.setFromRotationMatrix(mx.makeBasis(side, along, up)); o.position.set(Math.cos(a) * d, off ? 0.02 : tube * 0.35 + Math.sin(e) * tube + 0.012, Math.sin(a) * d); o.scale.setScalar(0.8 + rr() * 0.5); o.updateMatrix(); heap.setMatrixAt(i, o.matrix);
      heap.setColorAt(i, c.set([0xb97a43, 0xa8683a, 0xc8954e, 0x8f5c36, 0xb5894a, 0xa3552f][i % 6]).multiplyScalar(0.88 + rr() * 0.24));
    }
    den.add(heap);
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
    g.position.y = Math.abs(Math.sin(phase)) * 0.05 * walkK - curl * 0.14;
    g.rotation.z = Math.sin(phase) * 0.07 * walkK;
    g.rotation.x = curl * 0.35 + (q.mode === 'forage' && !moving ? 0.28 + Math.sin(t * 1.5) * 0.06 : 0) + (q.mode === 'sniff' && !moving ? Math.sin(t * 3) * 0.05 : 0);
    g.scale.set(1 + curl * 0.04, 1 + breathe * (1 + curl) - curl * 0.1, 1 - curl * 0.1); for (const x of [...arms, ...feet]) x.visible = curl < 0.6; // curled up, there is only spines to see
    // head: nods while he talks, glances about when he is on his own
    const talking = !!o.talking;
    head.rotation.x = (talking ? Math.sin(t * 9) * 0.09 : 0) + (q.mode === 'sit' && !moving ? Math.sin(t * 0.7) * 0.05 : 0) + curl * 0.35;
    head.rotation.y = withFrog ? Math.sin(t * 0.6) * 0.1 : Math.sin(t * 0.5) * 0.2 * (1 - curl);
    nose.position.y = -0.01 + Math.sin(t * (q.mode === 'sniff' ? 14 : 5)) * 0.008;
    // eyes close when asleep, and blink now and then
    const blink = (Math.sin(t * 0.9) > 0.985 ? 0.1 : 1);
    for (const e of eyes) { const closed = curl > 0.72 || blink < 1; e.eye.visible = !closed; e.shut.visible = closed; e.eye.scale.y = Math.max(0.1, 1 - curl); e.pupil.position.x = withFrog ? 0 : Math.sin(t * 0.5) * 0.012; }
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
