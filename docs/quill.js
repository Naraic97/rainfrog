// Quill the hedgehog as a character: a small, round, upright creature with big eyes, drawn the same storybook way as the frog.
// He has a life of his own (life.quillAt says where he is and what he is doing from the clock). Here he walks there,
// looks at the frog when they are together, nods while he talks, and curls up in his den at night.
// Cannot be changed by the frog.
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { standAt } from './stance.js?v=20261221zzzzzzzzzzzzt';
import { roomBy, goRound, pushOut, walled, closeIn, stepAside, offWall } from './solid.js?v=20261221zzzzzzzzzzzzt';
import { makeDen } from './den.js?v=20261221zzzzzzzzzzzzt';
import { jobOf, roam, pose, feelOf, waking, mouthfuls } from './quillmoves.js?v=20261221zzzzzzzzzzzzt';
import { during, play, endFrom, makeQuillProps } from './quillscene.js?v=20261221zzzzzzzzzzzzt';

const SPEED = 1.5, BODY = 0.34; // his pace, and how near a wall his middle can come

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
      const j = Math.sin(i * 12.99) * 43758.5, f = j - Math.floor(j), k = Math.min(1, e / 0.3); list.push([V(at.x + d.x * r.x, at.y + d.y * r.y, at.z + d.z * r.z), new THREE.Quaternion().setFromUnitVectors(up, dir), len * (0.45 + 0.55 * k) * (0.94 + f * 0.12), 0.8 + 0.2 * k, f, new THREE.Quaternion().setFromUnitVectors(up, nrm), new THREE.Quaternion().setFromUnitVectors(up, dir.clone().lerp(swept, 0.45).normalize())]); }
    const m = new THREE.InstancedMesh(spineG, spineM, list.length), M = new THREE.Matrix4(), c = new THREE.Color(); list.forEach(([o, qn, l, w, f], i) => { m.setMatrixAt(i, M.compose(o, qn, V(w, l, w))); m.setColorAt(i, c.setScalar(0.88 + f * 0.24)); }); m.frustumCulled = false;
    // they stand up when he is startled (k to 1) and lie down when he is easy (k to -1)
    const turn = new THREE.Quaternion(); m.userData.raise = (k) => { list.forEach(([o, qn, l, w, , hi, lo], i) => { const h = Math.abs(k); turn.copy(qn).slerp(k > 0 ? hi : lo, h * (k > 0 ? 1 : 0.85)); m.setMatrixAt(i, M.compose(o, turn, V(w, l * (1 + (k > 0 ? 0.38 : -0.04) * h), w))); }); m.instanceMatrix.needsUpdate = true; }; return m;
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
  const hood = coat(620, V(0, 0, 0), V(0.268, 0.252, 0.266), 0.145, (d) => Math.min(0.5, 0.86 * d.y - 0.62 * d.z - 0.02 + Math.max(0, 0.16 - Math.abs(d.x)) * 0.5 - (Math.abs(Math.abs(d.x) - 0.66) < 0.17 && d.y > 0.3 && d.z > 0 ? 1 : 0))); head.add(hood);
  // a long nose that turns up a little, pale round the mouth and darker along the top
  { const pts = [[0, 0.29], [0.036, 0.284], [0.06, 0.24], [0.09, 0.17], [0.132, 0.085], [0.178, 0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), sn = new THREE.Mesh(new THREE.LatheGeometry(pts, 22), fur); sn.rotation.x = 1.46; sn.position.set(0, -0.055, 0.115); sn.scale.set(1, 1, 0.86); const hull = new THREE.Mesh(sn.geometry, outlineMat); hull.scale.set(1.05, 1.012, 1.05); sn.add(hull); head.add(sn); }
  for (const sx of [-1, 1]) head.add(part(sph(0.115, 18), mask, sx * 0.112, 0.055, 0.166, [0.95, 1.02, 0.62])); // the darker fur round the eyes
  const nose = part(sph(0.048, 14), dark, 0, -0.012, 0.402, [1.1, 0.9, 0.95]); nose.add(part(sph(0.012, 8), white, 0.014, 0.022, 0.036)); head.add(nose);
  // a small dry smile
  { const c = new THREE.CatmullRomCurve3([V(-0.066, -0.088, 0.278), V(-0.032, -0.112, 0.316), V(0, -0.104, 0.341), V(0.032, -0.112, 0.316), V(0.066, -0.088, 0.278)]); head.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.0065, 6), dark)); }
  // what he carries is held in front of his mouth; the mouth itself opens to eat and to yawn
  const held = mouthfuls(THREE), bite = new THREE.Group(), gape = part(sph(0.042, 12), std(0x6b2f2a), 0, -0.105, 0.305, [1, 0.1, 0.6]); gape.visible = false; bite.position.set(0, -0.1, 0.4); for (const x of Object.values(held)) bite.add(x); head.add(bite, gape); let thingKey = '', thing = null, props = null, tail = null, lastD = null, scene0 = null; const propsOf = (build) => props || (props = makeQuillProps(THREE, root, bite, build));
  const brows = [-1, 1].map((sx) => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.0125, 0.06, 3, 8), dark); b.rotation.z = Math.PI / 2; const h = new THREE.Group(); h.position.set(sx * 0.118, 0.178, 0.232); h.add(b); h.visible = false; head.add(h); return { h, sx }; });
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
  root.visible = false; root.name = 'quill';
  scene.add(root);

  const asleepNow = (q) => !!q.asleep, GAP = 2.1; let beside = null, besideKey = '', round = 0;
  let spine = 0, spineAt = 9, calm = 0, alarm = 0, shiverK = 0, wasAsleep = null, wokeAt = -99, lastHit = '', open = 0, lidK = 0; const cur = { pitch: 0, roll: 0, up: 0, hx: 0, hy: 0, a0: 0, a1: 0 }; let partT = -99, glance = 0, glanceTo = 0, yawnT = -99, yawned = false; const smooth = (u) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };
  let pos = null, heading = 0, phase = 0, walkK = 0, curl = 0, tipple = 0, wide = 0, path = [], goalKey = '', known = false, stuck = 0, best = 1e9, shove = 0, slip = 0, turned = false, firstAt = null, seenAt = 0, plannedAt = -9;
  const home = makeDen(THREE, scene, heightAt), camp = makeDen(THREE, scene, heightAt), drawDen = (Q) => { home.draw(Q); if (Q && Q.camp) camp.draw({ ...Q.camp, denAt: { x: Q.camp.x, z: Q.camp.z } }); }; // his home, from what he has brought to it (den.js)
  // in the burrow he stands on its floor, and goes up on to it at the mouth
  const floorAt = (x, z) => { const H = life.HOME, k = Math.max(0, Math.min(1, (H.r + 0.25 - Math.hypot(x - H.x, z - H.z)) / 0.4)); return standAt(x, z) * (1 - k) + (k ? (heightAt(H.x, H.z) + H.lift + 0.03) * k : 0); };
  const lerpAngle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

  // returns where he is now and what he is doing, so the page can put his words above him
  function update(now, t, dt, o = {}) {
    let q = life.quillAt(now, o.seed || 1337, { frogListens: !!o.frogListens, home: o.home, doing: o.doing, meeting: !!o.meet, frog: o.frog });
    // beside the frog there is a place that is free, and he goes to that one
    if (o.frog && !q.asleep && !['guest', 'call'].includes(q.doing) && (o.meet || Math.hypot(q.x - o.frog.x, q.z - o.frog.z) < GAP)) { const k = `${q.id}:${Math.round(o.frog.x * 3)},${Math.round(o.frog.z * 3)}`; if (k !== besideKey) { besideKey = k; beside = roomBy(o.frog, pos && Math.hypot(pos.x - o.frog.x, pos.z - o.frog.z) < 4 ? pos : q, GAP, 0.72); } q = { ...q, x: beside.x, z: beside.z }; } else besideKey = '';
    // what he was at is over. He looks at what has come of it before he goes on to the next thing, and until word comes of how it went he stays by it
    const D0 = o.doing, did = o.den && (o.den.did || []).at(-1); if (D0 && D0.use && now < D0.end && q.doing && pos && Math.hypot(pos.x - q.x, pos.z - q.z) < 0.8) lastD = { D: D0, x: pos.x, z: pos.z };
    if (lastD && !tail && did && did.sc && did.kind === lastD.D.kind && did.at >= lastD.D.end - 6e4) { tail = did.at - lastD.D.end < 12e4 && now - lastD.D.end < 18e4 ? { sc: did.sc, id: did.at, t, x: lastD.x, z: lastD.z } : null; lastD = null; }
    if (tail && (t - tail.t > 6 || o.meet || q.asleep)) tail = null; if (lastD && (now - lastD.D.end > 4e4 || o.meet || q.asleep)) lastD = null;
    const stay = tail || (lastD && now >= lastD.D.end ? lastD : null); if (stay) q = { ...q, x: stay.x, z: stay.z, mode: 'idle', visiting: false };
    const D = stay && !tail ? lastD.D : D0, job = tail ? null : stay ? jobOf({ ...D, end: Infinity }, now) : q.doing && !q.asleep && !o.meet ? jobOf(D, now) : null, way = job && roam(job, D, now); if (way) { const c = life.slimSpot(life.clearSpot({ x: q.x + way.x, z: q.z + way.z })); q = { ...q, x: c.x, z: c.z }; }
    const away = Math.abs(now - seenAt) > 20000; seenAt = now;
    if (!known && o.den) { known = true; pos = null; } // until word comes of what he is at he is only put where he would be by the clock. When it comes he is simply there, and does not set out across the island
    if (!pos) { pos = pushOut(q.x, q.z, BODY); goalKey = ''; }
    { const c = pushOut(q.x, q.z, BODY), n = Math.hypot(c.x - q.x, c.z - q.z); if (n > 1e-3 && n < 2) q = { ...q, x: c.x, z: c.z }; } // where he is going is somewhere he can stand: beside a thing that has been built there, not in the middle of it
    if (q.doing === 'guest' && o.frog && o.frog.walks && Math.hypot(o.frog.x - life.HOME.x, o.frog.z - life.HOME.z) < 3.3 && life.inHome(pos)) q = { ...q, ...stepAside(q) }; // the frog is on his way past
    const F0 = o.frog && !closeIn(pos, o.frog) && !walled(pos, o.frog) ? o.frog : null; // somebody on the other side of a wall is not in his way
    // he goes round buildings, like anybody
    const goal = `${q.x.toFixed(1)},${q.z.toFixed(1)}|${Math.round((o.marshState?.ground||0)*5)},${Math.round((o.marshState?.flood||0)*5)}`; if (goal !== goalKey || (t - plannedAt > 0.5 && path.length && walled(pos, path[0]))) { plannedAt = t;
      if (goal !== goalKey) { stuck = 0; best = 1e9; } goalKey = goal; const r = F0 && !shove ? Math.min(1.85, Math.hypot(pos.x - F0.x, pos.z - F0.z) - 0.05, Math.hypot(q.x - F0.x, q.z - F0.z) - 0.05) : 0;
      path = life.route(pos, { x: q.x, z: q.z }, r > 0.6 ? [{ x: F0.x, z: F0.z, r }] : [], true, o.marshState); // by his own width, which is much less than the frog's
    }
    while (path.length > 1 && Math.hypot(path[0].x - pos.x, path[0].z - pos.z) < 0.15) path.shift();
    const to = path[0] || q, far = Math.hypot(q.x - pos.x, q.z - pos.z);
    const dx = to.x - pos.x, dz = to.z - pos.z, dist = Math.hypot(dx, dz);
    drawDen(o.den);
    let moving = false; const from = { x: pos.x, z: pos.z };
    if (away && far > 3) { pos = pushOut(q.x, q.z, BODY); goalKey = ''; path = []; } // nobody has looked for a while: he has got there meanwhile. The way he was on is forgotten too, or he would walk back to the start of it, and so round and round
    else if (dist > 0.06) { const step = Math.min(dist, SPEED * dt * (o.fast ? 2 : 1) / life.marshWalkFactor(o.marshState,pos,pos)); const w = F0 && !shove && !asleepNow(q) ? goRound(pos, to, F0, round) : { x: dx / dist, z: dz / dist, side: 0 }; round = w.side; pos.x += w.x * step; pos.z += w.z * step; moving = step > 0.0005; heading = lerpAngle(heading, Math.atan2(w.x, w.z), Math.min(1, dt * 6)); }
    // room for a round frog: he does not stand inside him
    if (F0 && !shove) { const fx = pos.x - F0.x, fz = pos.z - F0.z, fd = Math.hypot(fx, fz); if (fd < 1.7) { const k = Math.min(1, dt * 12) * (1.7 - fd), a = fd > 0.02 ? 1 / fd : 1; pos.x += (fd > 0.02 ? fx * a : 1) * k; pos.z += (fd > 0.02 ? fz * a : 0) * k; } }
    // whatever moved him, nothing puts him through a wall or into a tree: he keeps to the near side of it
    if (!(away && far > 3)) { if (walled(from, pos)) pos = { ...from }; const s = pushOut(pos.x, pos.z, BODY), nx = s.x - pos.x, nz = s.z - pos.z, n = Math.hypot(nx, nz);
      if (n < 1e-4) slip = 0; else if (n < 0.5 && !walled(pos, s) && !shove) { // and slides along it, one way round, rather than walk on the spot against it
        pos = { x: s.x, z: s.z }; if (moving) { const tx = -nz / n, tz = nx / n; slip = slip || (tx * dx + tz * dz >= 0 ? 1 : -1); const e = pushOut(pos.x + tx * slip * SPEED * dt * 0.8, pos.z + tz * slip * SPEED * dt * 0.8, BODY); if (Math.hypot(e.x - pos.x, e.z - pos.z) < SPEED * dt * 1.2 && !walled(pos, e)) pos = { x: e.x, z: e.z }; }
      } }
    { const w = offWall(pos, q); if (w !== pos) { const k = Math.min(1, dt * 8); pos = { x: pos.x + (w.x - pos.x) * k, z: pos.z + (w.z - pos.z) * k }; } }
    // and if the two of them only get in each other's way, he brushes past
    { let left = 0, a = pos; for (const p of path) { left += Math.hypot(p.x - a.x, p.z - a.z); a = p; } if (left < best - 0.2) { best = left; stuck = 0; } else if (moving) stuck += dt; if (stuck > 2.5) { stuck = 0; if (slip && !turned) { slip = -slip; turned = true; } else { shove = 3; best = 1e9; goalKey = ''; turned = false; } } if (!slip) turned = false; if (shove) shove = Math.max(0, shove - dt); }
    wide += ((o.trip ? 1 : 0) - wide) * Math.min(1, dt * 0.5); for (const e of eyes) e.pupil.scale.setScalar(1 + 0.48 * wide);
    const asleep = q.asleep && !moving;
    const withFrog = (q.visiting || o.meet || q.doing === 'guest') && !asleep && !moving && o.frog && (o.meet || (['visit', 'sit'].includes(q.mode) && Math.hypot(o.frog.x - pos.x, o.frog.z - pos.z) < 4.5));
    if (withFrog) heading = lerpAngle(heading, Math.atan2(o.frog.x - pos.x, o.frog.z - pos.z), Math.min(1, dt * 3));
    walkK += ((moving ? 1 : 0) - walkK) * Math.min(1, dt * 8);
    if (wasAsleep && !asleep && !moving) wokeAt = t; wasAsleep = asleep; const wake = (t - wokeAt) / 4.2;
    const F = feelOf({ thunderAt: o.thunderAt, heronD: o.heron ? Math.hypot(o.heron.x - pos.x, o.heron.z - pos.z) : null, tempC: o.tempC, withFrog, bond: o.den && o.den.bond, byFire: D && D.kind === 'warm', shiver: o.den ? o.den.shiver : null }, now), ez = (r) => 1 - Math.exp(-dt * r);
    spine += ((asleep ? 0.1 : F.spines) - spine) * ez(F.spines > spine ? 9 : 1.6); if (Math.abs(spine - spineAt) > 0.025) { spineAt = spine; bodyCoat.userData.raise(spine); hood.userData.raise(spine); }
    calm += (F.soft - calm) * ez(2); alarm += (F.alarm - alarm) * ez(7); shiverK += ((asleep ? 0 : F.shiver) - shiverK) * ez(2);
    curl += ((asleep ? 1 : 0) - curl) * Math.min(1, dt * 2);
    if (moving) phase += dt * 9;

    const gy = floorAt(pos.x, pos.z);
    if (firstAt === null) firstAt = t; root.visible = known || !o.unsure || t - firstAt > 6; // not seen till it is known where he is, or no word comes at all
    root.position.set(pos.x, gy, pos.z);
    root.rotation.set(0, heading, 0);
    const breathe = Math.sin(t * 2.1) * 0.015;
    g.position.y = Math.abs(Math.sin(phase)) * 0.05 * walkK - curl * 0.14;
    g.rotation.z = Math.sin(phase) * 0.07 * walkK;
    g.rotation.x = curl * 0.35 + (q.mode === 'forage' && !moving ? 0.28 + Math.sin(t * 1.5) * 0.06 : 0) + (q.mode === 'sniff' && !moving ? Math.sin(t * 3) * 0.05 : 0);
    // with a real thing in front of him or in his mouth
    const use = !moving && !withFrog && !asleep && o.build ? (tail ? tail.sc : job && D && D.use && D.kind !== 'nest' ? D.use : null) : null; scene0 = use ? (tail ? play(use, endFrom(use) + t - tail.t) : during(use, (now - D.start) / 1000)) : null;
    // what he is busy with, and getting up
    const busy = scene0 ? scene0.P : job && (!moving || job === 'haul' || job === 'bring' || job === 'carry') && !withFrog ? (D.kind === 'fetch' && !moving && job !== 'root' ? { ...pose('sort', t), prop: job === 'bring' ? 'thing' : 'leaves' } : pose(job, t)) : null, up2 = wake >= 0 && wake < 1 && !moving ? waking(wake) : null, B0 = busy || up2 || {}, A = B0.arms || [0, 0], k7 = ez(9);
    cur.pitch += ((B0.pitch || 0) - cur.pitch) * k7; cur.roll += ((B0.roll || 0) - cur.roll) * k7; cur.up += ((B0.up || 0) - cur.up) * k7; cur.hx += ((B0.hx || 0) - cur.hx) * k7; cur.hy += ((B0.hy || 0) - cur.hy) * k7; cur.a0 += (A[0] - cur.a0) * ez(16); cur.a1 += (A[1] - cur.a1) * ez(16); if (withFrog && o.frogYawns && !yawned && t - yawnT > 40) yawnT = t; yawned = !!o.frogYawns; const caught = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - yawnT - 2.6) / 2.4))); // a yawn goes from the one to the other
    open += (Math.max(B0.open || 0, caught) - open) * ez(16);
    tipple += ((asleep ? 0 : o.merry || 0) - tipple) * Math.min(1, dt); if (tipple > 0.02) { g.rotation.z += Math.sin(t * 1.3) * 0.16 * tipple; root.rotation.y += Math.sin(t * 0.9) * 0.4 * tipple * walkK; }
    if (busy) g.rotation.x = cur.pitch; else g.rotation.x += cur.pitch; g.rotation.z += cur.roll + (shiverK > 0.05 ? Math.sin(t * 51) * 0.018 * shiverK * (0.5 + 0.5 * Math.max(0, Math.sin(t * 0.8))) : 0); g.position.y += cur.up - alarm * 0.05;
    const has = !busy ? null : job === 'haul' ? (way && way.full ? 'leaves' : null) : busy.prop; for (const n in held) held[n].visible = held[n] === thing ? has === 'thing' : n === has;
    { const th = has === 'thing' && o.den && ((D && D.thing) || (o.den.things || [])[0]), key = th ? th.name : ''; if (key && key !== thingKey && o.build) { if (thing) bite.remove(thing); thing = null; try { thing = o.build(th); const b = new THREE.Box3().setFromObject(thing).getSize(new THREE.Vector3()), m = Math.max(b.x, b.y, b.z); if (m > 0.42) thing.scale.multiplyScalar(0.42 / m); bite.add(thing); } catch { thing = null; } thingKey = key; } if (thing) thing.visible = !!key; }
    if (busy && busy.hit && !moving) { const h = `${busy.hit.k}${busy.hit.n}`; if (h !== lastHit) { lastHit = h; if (o.hit) o.hit(busy.hit.k, { x: pos.x + Math.sin(heading) * 0.5, y: gy + (job === 'bark' ? 0.55 : 0.12), z: pos.z + Math.cos(heading) * 0.5 }, heading, gy); } }
    gape.visible = open > 0.06; gape.scale.y = 0.1 + open * 1.05;
    for (const { h, sx } of brows) { h.visible = alarm > 0.08 || calm > 0.2; h.position.y = 0.178 + 0.025 * alarm - 0.004 * calm; h.rotation.z = -sx * (0.42 * alarm - 0.1 * calm); }
    g.scale.set(1 + curl * 0.04, 1 + breathe * (1 + curl) - curl * 0.1, 1 - curl * 0.1); for (const x of [...arms, ...feet]) x.visible = curl < 0.6; // curled up, there is only spines to see
    // head: nods while he talks, glances about when he is on his own
    const talking = !!o.talking, B = withFrog && o.beat ? o.beat : null, mine = B && B.who === 'quill', since = B ? B.ms / 1000 : 9, soft = Math.min(1, since * 4);
    if (B && B.tone === 'glad' && since < 0.75) g.position.y += Math.abs(Math.sin(since * 8.4)) * (mine ? 0.13 : 0.08); // a small hop when something is good
    if (B) { g.rotation.x += (mine ? 0.07 : 0.03) * soft; g.rotation.z += mine ? Math.sin(t * 3.6) * 0.03 : 0; }
    head.rotation.z += ((B && B.tone === 'ask' ? (mine ? 0.2 : -0.24) : 0) - head.rotation.z) * Math.min(1, dt * 7);
    head.rotation.x = (talking ? Math.sin(t * 9) * 0.09 : 0) + (q.mode === 'sit' && !moving ? Math.sin(t * 0.7) * 0.05 : 0) + curl * 0.35 + (B && !mine ? Math.max(0, Math.sin(since * 5.2)) * 0.15 * (B.tone === 'ask' ? 0.3 : 1) : 0);
    head.rotation.y = B && B.tone === 'no' && mine ? Math.sin(since * 9) * 0.3 * Math.max(0, 1 - since * 0.8) : withFrog ? Math.sin(t * 0.6) * (B ? 0.05 : 0.22) : Math.sin(t * 0.5) * 0.2 * (1 - curl);
    head.rotation.x += cur.hx; head.rotation.y += cur.hy; if (alarm > 0.3) head.rotation.y *= 1 - alarm * 0.7;
    if (withFrog) partT = t; const parting = moving && !asleep && o.frog ? smooth((t - partT - 1.2) / 0.5) * (1 - smooth((t - partT - 3.4) / 0.7)) : 0, seen = parting > 0 ? o.frog : !B && !asleep && !moving && !busy && o.guest && Math.hypot(o.guest.x - pos.x, o.guest.z - pos.z) < 5 && (o.guest.moving || Math.floor(t / 5) % 3 === 0) ? o.guest : null; // a look back over his shoulder as he goes, and a look at whoever else is about
    if (seen) { const a = Math.atan2(seen.x - pos.x, seen.z - pos.z) - heading; glanceTo = Math.max(-1.25, Math.min(1.25, Math.atan2(Math.sin(a), Math.cos(a)))); } glance += ((seen ? 1 : 0) - glance) * ez(5); head.rotation.y = head.rotation.y * (1 - glance) + glanceTo * glance;
    const sniffs = Math.max(q.mode === 'sniff' ? 0.6 : 0, (busy && busy.sniff) || 0); nose.position.y = -0.01 + Math.sin(t * (sniffs > 0.2 ? 14 : 5)) * (0.008 + 0.005 * sniffs); nose.position.x = sniffs > 0.2 ? Math.sin(t * 9) * 0.005 * sniffs : 0;
    // eyes close when asleep, and blink now and then
    lidK += ((Math.sin(t * 0.9) > 0.988 || curl > 0.72 ? 1 : 0) - lidK) * ez(24); const heavy = up2 ? up2.soft * 0.6 : 0;
    for (const e of eyes) { const closed = lidK > 0.7; e.eye.visible = !closed; e.shut.visible = closed; e.eye.scale.y = Math.max(0.1, (1 - curl) * (1 - lidK * 0.8) * (1 - Math.max(calm * 0.45, heavy)) * (1 + 0.1 * alarm)); e.pupil.position.x = withFrog ? 0 : Math.sin(t * 0.5) * 0.012; }
    arms[0].rotation.x = Math.sin(phase) * 0.7 * walkK + (talking ? Math.sin(t * 7) * 0.5 - 0.5 : 0);
    arms[1].rotation.x = -Math.sin(phase) * 0.7 * walkK + (talking ? Math.sin(t * 6 + 1) * 0.35 - 0.3 : 0);
    const glad = B && B.tone === 'glad' && !mine ? 1 : 0; arms[0].rotation.z = -0.15 - glad * 0.3; arms[1].rotation.z = 0.15 + glad * 0.3; if (glad) { arms[0].rotation.x -= 0.9 + Math.sin(t * 11) * 0.25; arms[1].rotation.x -= 0.9 + Math.sin(t * 11) * 0.25; }
    arms[0].rotation.x += cur.a0; arms[1].rotation.x += cur.a1;
    if (scene0) propsOf(o.build).update(tail ? `e${tail.id}` : `d${D.start}`, use, scene0); else if (props && props.on) props.hide();
    feet[0].position.y = 0.07 + Math.max(0, Math.sin(phase)) * 0.08 * walkK;
    feet[1].position.y = 0.07 + Math.max(0, -Math.sin(phase)) * 0.08 * walkK;
    if (!root.visible && props) props.hide();
    const label = moving && way ? q.label : moving ? (q.doing === 'guest' ? 'going into the frog\'s burrow' : q.visiting ? 'coming over to see the frog' : 'ambling about') : q.label;
    return { x: pos.x, z: pos.z, y: gy + 1.25 - curl * 0.35, label, asleep, visiting: q.visiting, moving, with: !!withFrog };
  }
  // on sloping ground: he tips with it most of the way, and each foot goes up or down to where the ground is under it
  const tip = { x: 0, z: 0 }, sole = new THREE.Vector3();
  function stand(stance, dt, rise = null) { // rise: how much higher the snow has made the ground somewhere
    if (!root.visible || !pos || life.inHome(pos)) return; stance.stand(root, pos.x, pos.z, heading, tip, dt, 0.7, 0.18); const up = rise ? Math.max(0, rise(pos.x, pos.z) - 0.05) : 0; root.position.y += up; root.updateMatrixWorld(true);
    for (const f of feet) { sole.set(f.position.x, 0, f.position.z).applyMatrix4(root.matrixWorld); f.position.y += Math.max(-0.12, Math.min(0.12, (standAt(sole.x, sole.z) + up - sole.y) / root.scale.y)); }
  }
  // on a stage of its own (quillwatch.js): just him, held as he is told, with nothing of the island about him
  function show(S, t, dt, sc, id, build) {
    root.visible = true; root.position.set(S.x, 0, S.z); root.rotation.set(0, S.yaw, 0); const P = S.P, k = 1 - Math.exp(-dt * 11), w = S.walk; walkK += (w - walkK) * k; if (w) phase += dt * 9;
    cur.pitch += (P.pitch - cur.pitch) * k; cur.roll += (P.roll - cur.roll) * k; cur.up += (P.up - cur.up) * k; cur.hx += (P.hx - cur.hx) * k; cur.hy += (P.hy - cur.hy) * k; cur.a0 += (P.arms[0] - cur.a0) * k; cur.a1 += (P.arms[1] - cur.a1) * k; open += (P.open - open) * k; calm += (P.soft - calm) * k;
    g.rotation.set(cur.pitch, 0, cur.roll + Math.sin(phase) * 0.07 * walkK); g.position.y = cur.up + Math.abs(Math.sin(phase)) * 0.05 * walkK; g.scale.set(1, 1 + Math.sin(t * 2.1) * 0.015, 1); head.rotation.set(cur.hx, cur.hy, 0);
    arms[0].rotation.set(cur.a0 + Math.sin(phase) * 0.7 * walkK, 0, -0.15); arms[1].rotation.set(cur.a1 - Math.sin(phase) * 0.7 * walkK, 0, 0.15); feet[0].position.y = 0.07 + Math.max(0, Math.sin(phase)) * 0.08 * walkK; feet[1].position.y = 0.07 + Math.max(0, -Math.sin(phase)) * 0.08 * walkK;
    gape.visible = open > 0.06; gape.scale.y = 0.1 + open * 1.05; nose.position.y = -0.01 + Math.sin(t * (P.sniff > 0.2 ? 14 : 5)) * (0.008 + 0.005 * P.sniff); const shut = Math.sin(t * 0.9) > 0.988; for (const e of eyes) { e.eye.visible = !shut; e.shut.visible = shut; e.eye.scale.y = 1 - calm * 0.45; } for (const n in held) held[n].visible = n === P.prop;
    root.updateMatrixWorld(true); if (sc) propsOf(build).update(id, sc, S, true); else if (props) props.hide();
  }
  return { update, stand, show, dens: [home.group, camp.group], group: root, yaw: () => heading };
}
