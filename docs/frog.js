import * as THREE from 'three';
import { ripple } from './belly.js?v=20261221zzzzzzzzzzzzt';
import { jolt } from './unsteady.js?v=20261221zzzzzzzzzzzzt';
import { makeFace } from './face.js?v=20261221zzzzzzzzzzzzt';
import { openOf } from './readfx.js?v=20261221zzzzzzzzzzzzt';
import { makeOpenBook } from './openbook.js?v=20261221zzzzzzzzzzzzt';
import { makeHurts } from './hurts.js?v=20261221zzzzzzzzzzzzt';
import { makeOnBack, makeOnHead } from './wovenbit.js?v=20261221zzzzzzzzzzzzt';
import { makeWorn } from './worn.js?v=20261221zzzzzzzzzzzzt';

const std = (opts) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...opts });

function ball(material, r, pos, scale = [1, 1, 1], seg = [32, 20]) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg[0], seg[1]), material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  return m;
}

// A soft dark outline, drawn as a slightly larger copy of the shape seen from the inside. It gives the frog a drawn, storybook edge.
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x3b2318, side: THREE.BackSide });
function outlined(mesh, grow = 1.035) {
  const hull = new THREE.Mesh(mesh.geometry, outlineMat);
  hull.scale.setScalar(grow);
  mesh.add(hull);
  return mesh;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// The body is a squashed sphere centred at y = 1.
const A = 1.08, B = 0.95, C = 1.0, CY = 1;
const surfZ = (x, y) => C * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - ((y - CY) / B) ** 2));
function surfaceNormal(x, y) {
  const z = surfZ(x, y);
  return new THREE.Vector3(x / (A * A), (y - CY) / (B * B), z / (C * C)).normalize();
}
// put a mesh on the front of the body, flat against it
function stick(mesh, x, y, sink = 0) {
  const n = surfaceNormal(x, y);
  mesh.position.set(x, y, surfZ(x, y)).addScaledVector(n, -sink);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
  return mesh;
}

// Paint the skin on the vertices: darker back, lighter sides, cream belly, soft mottling.
function paintedBody() {
  const geo = new THREE.SphereGeometry(1, 72, 48);
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const back = new THREE.Color(0xa86a40);
  const mid = new THREE.Color(0xc98f5e);
  const side = new THREE.Color(0xdcae7c);
  const belly = new THREE.Color(0xf3e1c4);
  const blotch = new THREE.Color(0x7d4a2b);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    c.copy(mid);
    c.lerp(back, ss(0.15, 0.95, y) * 0.9);
    c.lerp(side, ss(0.35, -0.65, y) * 0.8);
    const n1 = Math.sin(5.1 * x + 1.3) * Math.sin(4.3 * y + 0.7) * Math.sin(5.7 * z + 2.1);
    const n2 = Math.sin(9.7 * x + 0.4) * Math.sin(8.9 * y + 2.2) * Math.sin(10.3 * z + 1.1);
    const n = 0.5 + 0.5 * (0.7 * n1 + 0.3 * n2);
    const topness = ss(-0.25, 0.45, y);
    c.lerp(blotch, ss(0.56, 0.68, n) * topness * 0.6);
    const b = ss(0.1, -0.25, y) * ss(0.05, 0.5, z);
    c.lerp(belly, b);
    // a few fine freckles over the back
    const sp = Math.sin(31 * x + 3.1) * Math.sin(29 * y + 1.7) * Math.sin(33 * z + 0.4);
    if (sp < -0.72) c.lerp(blotch, 0.3 * topness * (1 - b));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  // an empty belly growls: two soft bulges low on the front of him, one to each side, that docs/belly.js moves
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = [-1, 1].map((sd) => { const d = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), w = z > 0 ? 0.17 * Math.exp(-((x - sd * 0.32) ** 2 + (y + 0.6) ** 2) / 0.07) * ss(-0.2, -0.45, y) : 0; d[i * 3] = x * w; d[i * 3 + 1] = y * w; d[i * 3 + 2] = z * w; } return new THREE.BufferAttribute(d, 3); });
  { const flat = geo.clone(); flat.morphAttributes = {}; flat.computeVertexNormals(); const n0 = flat.attributes.normal.array.slice(); // and the light falls on the bulge as it does on the rest of him
    geo.morphAttributes.normal = geo.morphAttributes.position.map((m) => { const p = flat.attributes.position; for (let i = 0; i < p.array.length; i++) p.array[i] = pos.array[i] + m.array[i]; flat.computeVertexNormals(); return new THREE.BufferAttribute(flat.attributes.normal.array.map((v, i) => v - n0[i]), 3); }); flat.dispose(); }
  // a little gloss, like damp skin
  const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, clearcoat: 0.35, clearcoatRoughness: 0.4 }));
  mesh.scale.set(A, B, C);
  mesh.position.y = CY;
  return outlined(mesh, 1.02);
}

// would this arm, held like this, be inside his body? Checked at the hand and halfway up the forearm.
const probe = new THREE.Vector3(), probeE = new THREE.Euler();
function armInside(pivot, side, rx, rz) {
  probeE.set(rx, 0, -side * rz);
  for (const [px, py, pz, pad] of [[side * 0.06, -0.66, 0.12, 0.13], [side * 0.07, -0.42, 0.0, 0.07]]) {
    probe.set(px, py, pz).applyEuler(probeE).add(pivot.position);
    if ((probe.x / (A + pad)) ** 2 + ((probe.y - CY) / (B + pad)) ** 2 + (probe.z / (C + pad)) ** 2 < 1) return true;
  }
  return false;
}

const hipAt = new THREE.Vector3(), heelAt = new THREE.Vector3(), downUp = new THREE.Vector3(0, 1, 0);
export function makeFrog() {
  const group = new THREE.Group();
  const skin = std({ color: 0xc98f5e });
  const darkSkin = std({ color: 0xa86a40 });
  const toeSkin = std({ color: 0xdcae7c });
  const white = std({ color: 0xffffff, roughness: 0.3 });
  const ink = std({ color: 0x1d1a1a, roughness: 0.2 });
  const eyeWhite = std({ color: 0xffffff, roughness: 0.3 });
  const veinRed = std({ color: 0xc0262b, roughness: 0.6 });
  // how his head is right now (from the live mind): which phase, and how strongly each shows
  const hi = { phase: null, red: 0, w: { giggles: 0, munchies: 0, uneasy: 0, dozy: 0 }, trip: null, wide: 0, peak: 0, scared: 0 };
  if (typeof window !== 'undefined') window.addEventListener('frog-mind', (e) => { const h = e.detail && e.detail.high; hi.phase = h && h.phase ? h.phase : null; hi.trip = (e.detail && e.detail.trip) || null; });
  const pink = std({ color: 0xee9d8c, roughness: 0.9 });
  const mouthMat = std({ color: 0x4a2c20, roughness: 0.5 });

  const body = new THREE.Group();
  group.add(body);
  const painted = paintedBody(); body.add(painted);

  // eyes: big and glossy, with a pupil group that can turn to look at things
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    stick(eye, side * 0.37, 1.4, 0.05);
    eye.add(ball(eyeWhite, 0.21, [0, 0, 0]));
    // thin red veins round the sides of the eye, only shown when his eyes go bloodshot
    const veins = new THREE.Group();
    for (let k = 0; k < 7; k++) {
      const az = (0.85 + (k % 4) * 0.22) * (k % 2 ? 1 : -1), el = ((k * 37) % 9 - 4) * 0.12;
      const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      const v = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4), veinRed);
      v.scale.set(1, 1, 9); v.position.copy(dir).multiplyScalar(0.208);
      v.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0.3, 1, 0)).normalize());
      veins.add(v);
    }
    veins.visible = false;
    eye.add(veins);
    const pupil = new THREE.Group();
    pupil.add(ball(ink, 0.155, [0, 0, 0.085]));
    pupil.add(ball(white, 0.038, [0.055, 0.062, 0.216], [1, 1, 0.6]));
    pupil.add(ball(white, 0.018, [-0.05, -0.05, 0.225], [1, 1, 0.6]));
    eye.add(pupil);
    // the lid is a skin-coloured cap that slides down when blinking
    const lid = ball(skin, 0.225, [0, 0, 0], [1, 1, 1]);
    lid.visible = false;
    eye.add(lid);
    body.add(eye);
    eyes.push({ eye, pupil, lid, veins });
  }

  // small smile and nostrils, on the skin above the belly
  const smile = [-0.34, -0.17, 0, 0.17, 0.34].map((x) => {
    const y = 0.93 + 0.1 * (x / 0.34) ** 2;
    const n = surfaceNormal(x, y);
    return new THREE.Vector3(x, y, surfZ(x, y)).addScaledVector(n, 0.006);
  });
  const smileMesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smile), 28, 0.02, 8), mouthMat); body.add(smileMesh);
  const face = makeFace(THREE, body, { surfZ, normal: surfaceNormal, mats: [painted.material, skin, darkSkin, toeSkin], cheeks: pink, mouth: smileMesh, mouthMat, eyes, skin });
  for (const side of [-1, 1]) {
    body.add(stick(ball(mouthMat, 0.02, [0, 0, 0], [1, 1, 0.5], [12, 8]), side * 0.075, 1.12, 0));
    body.add(stick(ball(pink, 0.16, [0, 0, 0], [1, 0.8, 0.28]), side * 0.66, 1.03, 0.02));
  }

  // arms with tiny fingers, hanging from a shoulder pivot so they can swing and reach
  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 1.0, 0.98, 0.3);
    const arm = ball(skin, 0.27, [0, -0.3, -0.02], [0.52, 1.45, 0.68]);
    arm.rotation.z = -side * 0.22;
    outlined(arm);
    pivot.add(arm);
    const hand = new THREE.Group();
    hand.position.set(side * 0.06, -0.66, 0.1);
    hand.add(ball(toeSkin, 0.14, [0, 0, 0], [1, 0.7, 1.1]));
    for (const dx of [-0.075, 0, 0.075]) {
      hand.add(ball(toeSkin, 0.06, [dx * 1.2, -0.01, 0.12 + (dx === 0 ? 0.03 : 0)], [0.85, 0.75, 1.5], [14, 10]));
    }
    pivot.add(hand);
    const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 2), std({ color: side < 0 ? 0x8d8c88 : 0x77787a, roughness: 0.95 })); stone.scale.set(1.25, 0.6, 1); stone.position.set(0, -0.06, 0.25); stone.castShadow = true; stone.visible = false; hand.add(stone); // the stone he has just tipped up
    body.add(pivot);
    // when the hands reach for something in front of him the arm has an elbow, out to the side, so that it goes round him and not through him
    const bent = [0, 1].map(() => { const g = new THREE.Group(), part = ball(skin, 1, [0, 0, 0], [0.13, 1, 0.15]); outlined(part); g.add(part); g.visible = false; body.add(g); return g; });
    arms.push({ pivot, side, stone, arm, bent });
  }

  const hurts = makeHurts(THREE, body, arms), onBack = makeOnBack(THREE, body), onHead = makeOnHead(THREE, body), worn = makeWorn(THREE, body, arms);
  const mInv = new THREE.Matrix4(), reachTo = new THREE.Vector3(), restDir = new THREE.Vector3(), qReach = new THREE.Quaternion();
  // a hand mirror it can hold up (only seen while it is looking in the mirror)
  const handMirror = new THREE.Group();
  handMirror.add(ball(std({ color: 0x9a7634, roughness: 0.5, metalness: 0.4 }), 0.2, [0, 0.2, -0.012], [1, 1, 0.1], [24, 14]));
  handMirror.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 28), std({ color: 0xc9a24a, roughness: 0.4, metalness: 0.5 })));
  handMirror.children[1].position.set(0, 0.2, 0.02);
  handMirror.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.3, 8), std({ color: 0xc9a24a, roughness: 0.4, metalness: 0.5 })));
  handMirror.children[2].position.set(0, -0.08, 0);
  handMirror.visible = false;
  const mirrorFace = new THREE.Mesh(new THREE.CircleGeometry(0.19, 36), new THREE.MeshBasicMaterial({ color: 0xc9d6da })); mirrorFace.position.set(0, 0.2, 0.026); handMirror.add(mirrorFace);
  body.add(handMirror); // it sits in his hand and always faces his face: placed each frame, below
  const mHand = new THREE.Vector3(), mUp = new THREE.Vector3(), mTo = new THREE.Vector3(), mX = new THREE.Vector3(), mM = new THREE.Matrix4();
  handMirror.scale.setScalar(1.7);

  // the book he reads, held up open in front of him
  const openBook = makeOpenBook(), book = openBook.group;
  book.visible = false; body.add(book);
  book.position.set(0, 0.86, 1.5); book.scale.setScalar(1.1);
  if (typeof window !== 'undefined') window.addEventListener('frog-mind', (e) => { if (e.detail) openBook.open(openOf(e.detail)); });

  // chunky thighs at the sides, so it looks like it has back legs when it sits
  for (const side of [-1, 1]) {
    const thigh = ball(skin, 0.34, [side * 0.78, 0.33, 0.12], [0.62, 0.72, 1.0]);
    thigh.rotation.y = side * 0.2;
    outlined(thigh);
    body.add(thigh);
  }

  // a mouth that can open, a tongue that can flick out, and a throat that puffs when it croaks
  const mouthOpen = stick(ball(std({ color: 0x6b2f2d, roughness: 0.5 }), 0.15, [0, 0, 0], [1.2, 0.8, 0.45], [20, 12]), 0, 0.95, 0.01);
  const inner = ball(std({ color: 0xe0707a, roughness: 0.6 }), 0.1, [0, -0.045, 0.02], [1.0, 0.5, 0.5], [14, 8]);
  mouthOpen.add(inner);
  mouthOpen.visible = false;
  body.add(mouthOpen);
  const tongue = new THREE.Group();
  stick(tongue, 0, 0.95, 0.02);
  const tongueTip = ball(std({ color: 0xe0707a, roughness: 0.6 }), 0.045, [0, 0, 0], [1, 0.8, 1], [12, 8]);
  tongue.add(tongueTip);
  tongue.visible = false;
  body.add(tongue);
  const sac = stick(ball(std({ color: 0xf3b9a6, roughness: 0.7 }), 0.2, [0, 0, 0], [1.2, 1, 0.55], [20, 12]), 0, 0.66, 0.03);
  sac.scale.setScalar(0.001);
  body.add(sac);

  // feet with toes
  const LEVEL = { up: 0, back: 0, pitch: 0, roll: 0 };
  const feet = [];
  for (const side of [-1, 1]) {
    const foot = new THREE.Group();
    foot.position.set(side * 0.55, 0.13, 0.62);
    foot.add(outlined(ball(darkSkin, 0.3, [0, 0, 0], [1.1, 0.42, 1.45]), 1.05));
    for (const dx of [-0.2, 0, 0.2]) {
      foot.add(ball(toeSkin, 0.085, [dx, -0.02, 0.4 + (dx === 0 ? 0.04 : 0)], [1, 0.62, 1.25], [16, 10]));
    }
    group.add(foot);
    // the shin joins the hip to the heel, however far out the foot is. Tucked in, it is hidden under him
    const shin = outlined(ball(skin, 1, [0, 0, 0], [0.17, 0.3, 0.17], [18, 12]), 1.06);
    group.add(shin);
    feet.push({ shin, g: foot, side, z: foot.position.z, y: foot.position.y });
  }

  let nextBlink = 2.5;
  let blinkUntil = 0, shutK = 0, gazeK = 0; const gaze = { x: 0, y: 0 }, mood = { proud: 0, down: 0, curious: 0, ouch: 0, busy: 0, fond: 0, yuck: 0 }; let turnK = 0, startK = 0;
  let phase = 0;
  let hopCur = 0;
  let sitTime = 0, danceCur = 0, danceBeat = 0;
  const look = { x: 0, y: 0 };
  const tmp = new THREE.Vector3();

  // smoothed pose values, so changing activity blends instead of snapping
  let swimming = 0;
  let holdCur = 0, stoopCur = 0, highCur = 0;
  let growlK = 0;
  const cur = { mirror: 0, slump: 0, crouch: 0, nod: 0, tilt: 0, lean: 0, up: 0, scan: 0, sleep: 0, walk: 0, eat: 0, type: 0, think: 0, talk: 0, soak: 0, reach: 0, swim: 0, smell: 0, dig: 0, turn: 0, tinker: 0, read: 0, book: 0, bench: 0, hunt: 0, craft: 0 };
  const TARGETS = {
    walk: { walk: 1, lean: 0.06 },
    sit: {},
    eat: { crouch: 0.03, nod: 1, eat: 1 },
    think: { tilt: 1, up: 1, crouch: 0.02, think: 1 },
    look: { scan: 1, up: 0.3, lean: -0.04 },
    sleep: { sleep: 1, crouch: 0.14 },
    nap: { sleep: 0.85, slump: 0.25, crouch: 0.2 }, // eyes shut, sunk down on himself, where he sits
    type: { type: 1, crouch: 0.02, lean: 0.05 },
    talk: { talk: 1, up: 0.2 },
    hear: { nod: 0.75, up: 0.08, lean: 0.05 }, // somebody is talking to him
    wonder: { tilt: 1.7, up: 0.2, lean: 0.05 },
    asks: { talk: 1, tilt: 1.2, up: 0.25 },
    soak: { soak: 1, crouch: 0.12 },
    swim: { swim: 1 },
    reach: { reach: 1, up: 0.5 },
    mirror: { mirror: 1, up: 0.15, crouch: 0.02 },
    catch: { hunt: 1, crouch: 0.1, lean: 0.06 },
    smell: { smell: 1, crouch: 0.08 },
    place: { up: 0.15 },
    dig: { dig: 1, crouch: 0.12 },
    turn: { turn: 1, crouch: 0.06 },
    tinker: { tinker: 1, crouch: 0.03, up: 0.2 },
    readsign: { read: 1, up: 0.35 },
    readbook: { book: 1, crouch: 0.05, lean: 0.03 },
    bench: { bench: 1, crouch: 0.03 },
    craft: { craft: 1, crouch: 0.1, lean: 0.07 },
    pick: { crouch: 0.02 }, gather: { crouch: 0.05 }, // his hands go where docs/gathering.js has them
    idle: {},
  };
  const env = (u) => Math.sin(Math.PI * clamp(u, 0, 1));

  // motion = { mode, speed, fidget: { kind, u } | null, energy } from the island's rules
  // shoulder to elbow to hand. The elbow stays midway unless that is inside him, and then it goes out past his side
  const elbow = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function lay(g, from, to) { reachTo.copy(to).sub(from); const long = reachTo.length() || 1; g.position.copy(from).add(to).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(UP, reachTo.divideScalar(long)); g.scale.set(1, long / 2 + 0.07, 1); g.visible = true; }
  function reachArm(a, at, k) {
    const q = a.pivot, shoulder = q.position.clone(), hand = new THREE.Vector3(...at).applyMatrix4(mInv), rest = new THREE.Vector3(a.side * 0.06, -0.66, 0.1).applyQuaternion(q.quaternion).add(shoulder);
    hand.lerpVectors(rest, hand, k);
    elbow.copy(shoulder).add(hand).multiplyScalar(0.5); elbow.set(elbow.x / A, (elbow.y - CY) / B, elbow.z / C);
    const out = 1.34; if (elbow.length() < out) { elbow.x += a.side * 0.45; elbow.y -= 0.34; elbow.setLength(out); /* it hangs, and does not stand up in front of his eye */ } elbow.set(elbow.x * A, elbow.y * B + CY, elbow.z * C);
    lay(a.bent[0], shoulder, elbow); lay(a.bent[1], elbow, hand); a.arm.visible = false;
    restDir.copy(hand).sub(elbow).normalize(); qReach.setFromUnitVectors(reachTo.set(a.side * 0.06, -0.66, 0.1).normalize(), restDir); q.quaternion.copy(qReach); q.scale.y = 1;
    q.position.copy(hand).sub(reachTo.set(a.side * 0.06, -0.66, 0.1).applyQuaternion(qReach)); // the hand, and what is on it, goes to the very spot
  }
  function update(t, dt = 0.016, camera, motion = { mode: 'idle', speed: 0 }) {
    const speed = motion.speed || 0;
    const energy = motion.energy === undefined ? 1 : motion.energy;
    const tired = clamp((0.3 - energy) / 0.3, 0, 1);
    const target = { mirror: 0, slump: 0, crouch: 0, nod: 0, tilt: 0, lean: 0, up: 0, scan: 0, sleep: 0, walk: 0, eat: 0, type: 0, think: 0, talk: 0, soak: 0, reach: 0, swim: 0, smell: 0, dig: 0, turn: 0, tinker: 0, read: 0, book: 0, bench: 0, hunt: 0, craft: 0, ...(TARGETS[motion.mode] || {}) };
    if (motion.mode === 'walk') target.walk = clamp(0.4 + speed / 0.9, 0.4, 1);
    target.crouch += tired * 0.07;
    // sat still for a few seconds: it flops down with its legs stuck out in front, like a toddler
    sitTime = motion.mode === 'sit' && !motion.fidget ? sitTime + dt : (motion.mode === 'sit' ? sitTime : 0);
    target.slump = sitTime > 3.5 && danceCur < 0.18 ? 1 : 0;
    const k = 1 - Math.exp(-dt * 6);
    for (const key of Object.keys(cur)) cur[key] += (target[key] - cur[key]) * k;

    // a walking pace that follows how fast it really is going, slower when tired
    phase += dt * (3 + 3.75 * speed) * (1 - 0.25 * tired) * (cur.walk > 0.05 ? 1 : 0);
    const breathe = 1 + (0.016 + 0.01 * cur.sleep) * Math.sin(t * (1.6 - 0.8 * cur.sleep - 0.3 * tired));
    // moving about is a string of little hops: crouch, spring, a short glide, land with a squish
    // An ordinary walk is a waddle: weight rolling from one foot to the other. He saves the spring for when he needs it: up a bank, over water,
    // or when something startles or delights him.
    hopCur += ((motion.hop ? 1 : 0) - hopCur) * (1 - Math.exp(-dt * 7));
    const hopW = cur.walk * hopCur, wad = cur.walk * (1 - hopCur) * (1 - cur.swim);
    const hopS = Math.sin(phase), hopC = Math.cos(phase);
    const air = Math.max(0, hopS) * hopW * (1 - cur.swim);
    const hopH = (0.2 + 0.18 * clamp(speed / 1.2, 0, 1)) * (1 - 0.45 * tired);
    const bob = Math.pow(air, 0.75) * hopH;
    const landSquash = Math.max(0, -hopS) * (hopC < 0 ? 1 : 0.5) * 0.12 * hopW * (1 - cur.swim) + (0.5 - 0.5 * Math.cos(phase * 2)) * 0.025 * wad;

    // what it is doing right now, as a little something extra on top
    const f = motion.fidget && cur.walk < 0.2 ? motion.fidget : null;
    const e = f ? env(f.u) : 0;
    const kind = f ? f.kind : '';
    let lift = 0, squash = landSquash,  yawBody = 0, pitchBody = 0, rollBody = 0, mouth = 0, tongueExt = 0, puff = 0, stretch = 0, droopEyes = 0;
    const arm = [{ rx: 0, rz: 0 }, { rx: 0, rz: 0 }]; // arm 0 is the left (side -1), arm 1 the right

    if (wad > 0.02) { // arms swing a little out of step with the feet, held out for balance
      yawBody += hopC * 0.1 * wad; lift += Math.abs(hopS) * 0.045 * wad;
      arm[0].rx += hopS * 0.42 * wad; arm[1].rx -= hopS * 0.42 * wad; arm[0].rz -= 0.2 * wad; arm[1].rz -= 0.2 * wad;
    }
    // a hurt leg: he drops onto the good one and gets off the bad one quickly
    hurts.set(motion.hurts); onBack.set(motion.pack, cur.sleep > 0.4 || cur.swim > 0.3 || cur.soak > 0.4); onHead.set(motion.pack, cur.sleep > 0.4 || cur.swim > 0.3 || cur.soak > 0.4); worn.set(motion.pack, cur.swim > 0.3 || cur.soak > 0.4, cur.sleep > 0.4); const limp = (motion.hurts && motion.hurts.limp) || 0, bad = limp ? ((motion.hurts.now.find((h) => h.part === 'leg') || {}).side === 'left' ? 1 : -1) : 0;
    if (limp && wad > 0.02) { const on = Math.max(0, hopC * bad); rollBody -= bad * (0.05 + 0.16 * on) * Math.min(1, 0.5 + limp) * wad; lift -= 0.05 * on * wad; pitchBody += 0.07 * limp * wad; }
    if (kind === 'hop') {
      const u = f.u;
      if (u < 0.2) squash = Math.sin((u / 0.2) * Math.PI * 0.5) * 0.1;
      else if (u < 0.7) { const v = (u - 0.2) / 0.5; lift = Math.sin(v * Math.PI) * 0.32; squash = -0.05 * Math.sin(v * Math.PI); arm[0].rz = arm[1].rz = -0.4 * Math.sin(v * Math.PI); }
      else { const v = (u - 0.7) / 0.3; squash = Math.sin((1 - v) * Math.PI * 0.5) * 0.09; }
    } else if (kind === 'look') {
      yawBody = Math.sin(f.u * Math.PI * 2) * 0.7 * e;
    } else if (kind === 'sniff') {
      pitchBody = 0.1 * e + Math.sin(f.u * Math.PI * 7) * 0.05 * e;
      yawBody = Math.sin(f.u * Math.PI * 2) * 0.25 * e;
    } else if (kind === 'croak') {
      puff = Math.pow(Math.sin(f.u * Math.PI * 3), 2) * e;
      mouth = 0.35 * puff;
      stretch = 0.03 * puff;
    } else if (kind === 'stretch') {
      pitchBody = -0.22 * e;
      stretch = 0.09 * e;
      arm[0].rx = arm[1].rx = -2.5 * e;
      arm[0].rz = -0.35 * e; arm[1].rz = -0.35 * e;
      mouth = 0.25 * e;
    } else if (kind === 'yawn') {
      mouth = 0.95 * e;
      pitchBody = -0.12 * e;
      stretch = 0.05 * e;
      droopEyes = 0.8 * e;
      arm[1].rx = -1.3 * e;
    } else if (kind === 'shake') {
      yawBody = Math.sin(f.u * Math.PI * 16) * 0.32 * e;
      rollBody = Math.sin(f.u * Math.PI * 12 + 1) * 0.08 * e;
    } else if (kind === 'scratch') {
      arm[1].rx = -2.1 * e + Math.sin(f.u * Math.PI * 22) * 0.18 * e;
      arm[1].rz = -0.5 * e;
      rollBody = -0.05 * e;
    } else if (kind === 'snap') {
      const u = f.u;
      tongueExt = u < 0.18 ? u / 0.18 : u < 0.4 ? 1 - (u - 0.18) / 0.22 : 0;
      mouth = 0.6 * tongueExt;
      pitchBody = 0.18 * tongueExt;
    } else if (kind === 'splash') {
      arm[0].rx = -1.0 + Math.sin(f.u * Math.PI * 9) * 0.6 * e;
      arm[1].rx = -1.0 + Math.sin(f.u * Math.PI * 9 + Math.PI) * 0.6 * e;
      arm[0].rz = -0.5 * e; arm[1].rz = -0.5 * e;
    }

    // arms for each activity
    const hopArm = (Math.pow(air, 0.8) * 0.9 - Math.max(0, -hopS) * 0.25) * cur.walk;
    arm[0].rx += hopArm; arm[1].rx += hopArm;
    arm[0].rz -= 0.25 * air; arm[1].rz -= 0.25 * air;
    // swimming: a frog's breaststroke, arms sweeping out and round, kicking behind
    // a rain frog starts out a poor swimmer: it puffs up, floats high and paddles slowly and clumsily. With practice the stroke grows stronger and quicker.
    const swimLvl = Math.max(0, Math.min(5, (motion && motion.swimLevel) || 0)), strength = 0.4 + swimLvl * 0.12, pace = 1.7 + swimLvl * 0.3;
    const stroke = t * pace;
    arm[0].rx += (-1.1 + Math.sin(stroke) * 0.55 * strength / 0.7) * cur.swim; arm[1].rx += (-1.1 + Math.sin(stroke + (swimLvl < 2 ? 0.7 : 0)) * 0.55 * strength / 0.7) * cur.swim;
    arm[0].rz -= (0.7 + Math.max(0, Math.sin(stroke + 1.2)) * 0.6 * strength / 0.7) * cur.swim; arm[1].rz -= (0.7 + Math.max(0, Math.sin(stroke + 1.2)) * 0.6 * strength / 0.7) * cur.swim;
    arm[0].rx += -0.7 * cur.eat + Math.sin(t * 5) * 0.12 * cur.eat;
    arm[1].rx += -0.7 * cur.eat + Math.sin(t * 5 + 1) * 0.12 * cur.eat;
    arm[0].rx += -1.05 * cur.type + Math.max(0, Math.sin(t * 9)) * 0.22 * cur.type;
    arm[1].rx += -1.05 * cur.type + Math.max(0, Math.sin(t * 9 + 2.4)) * 0.22 * cur.type;
    arm[1].rx += -1.5 * cur.think; arm[1].rz += 0.15 * cur.think;
    arm[1].rx += (-0.6 + Math.sin(t * 3.1) * 0.45) * cur.talk; arm[1].rz -= 0.35 * cur.talk;
    arm[0].rx += Math.sin(t * 2.3 + 1) * 0.12 * cur.talk;
    arm[1].rx += (-2.6 + Math.sin(t * 7) * 0.25) * cur.reach; arm[1].rz -= 0.3 * cur.reach;
    arm[0].rz += -0.55 * cur.soak + Math.sin(t * 1.4) * 0.15 * cur.soak;
    arm[1].rz += -0.55 * cur.soak + Math.sin(t * 1.4 + 1) * 0.15 * cur.soak;
    arm[0].rx += -0.4 * cur.soak; arm[1].rx += -0.4 * cur.soak;
    // looking in the hand mirror: one arm holds it up, and it pulls faces
    arm[1].rx += (-1.62 + Math.sin(t * 1.1) * 0.07) * cur.mirror;
    arm[0].rx += -0.2 * cur.mirror;
    handMirror.visible = cur.mirror > 0.25;
    const faceC = (t % 6) / 6;
    const gape = cur.mirror * (faceC > 0.15 && faceC < 0.4 ? Math.sin(((faceC - 0.15) / 0.25) * Math.PI) : 0);
    const bleh = cur.mirror * (faceC > 0.6 && faceC < 0.85 ? Math.sin(((faceC - 0.6) / 0.25) * Math.PI) : 0);
    mouth = Math.max(mouth, 0.7 * gape + 0.35 * bleh);
    tongueExt = Math.max(tongueExt, 0.8 * bleh);
    rollBody += Math.sin(t * 0.9) * 0.1 * cur.mirror;
    yawBody += Math.sin(t * 0.6) * 0.18 * cur.mirror;
    // dancing to the radio: a sway for a tune he is lukewarm about, a head-bob and tapping foot for one he likes, a proper bounce for one he loves
    const D = motion.dance || null;
    danceCur += ((D && motion.mode !== 'swim' ? D.amount : 0) - danceCur) * (1 - Math.exp(-dt * 2.5));
    if (D) danceBeat += dt * (D.bpm || 96) / 60;
    if (danceCur > 0.03) {
      const a = danceCur, b = danceBeat * Math.PI * 2, hi = clamp((a - 0.5) / 0.4, 0, 1);
      const bounce = Math.pow(Math.abs(Math.sin(b * 0.5)), 0.85);
      lift += bounce * (0.015 + 0.17 * a * a);
      squash += (1 - bounce) * 0.05 * a;
      rollBody += Math.sin(b * 0.5) * (0.06 + 0.1 * a) * a;
      yawBody += Math.sin(b * 0.25) * 0.28 * a;
      pitchBody += Math.sin(b) * 0.05 * a;
      for (let i = 0; i < 2; i++) {
        const side = i ? 1 : -1;
        arm[i].rx += Math.sin(b * 0.5 + i * Math.PI) * 0.3 * a - 1.5 * hi + Math.sin(b + i) * 0.35 * hi;
        arm[i].rz += -(0.12 * a + 0.5 * hi) + side * Math.sin(b * 0.5 + i * Math.PI) * 0.2 * hi;
      }
      mouth = Math.max(mouth, 0.32 * hi * (0.5 + 0.5 * Math.sin(b * 2.0)));
    }
    // sat down: arms flop out to the sides and a hand sometimes pats the belly
    // smelling a flower: nose down to it, little sniffs
    pitchBody += cur.smell * (0.3 + Math.max(0, Math.sin(t * 8)) * 0.07);
    arm[0].rx += 0.3 * cur.smell; arm[1].rx += 0.3 * cur.smell;
    // digging: a scoop with each hand in turn, the body rocking with it
    arm[0].rx += (-1.0 + Math.sin(t * 6.5) * 0.85) * cur.dig; arm[1].rx += (-1.0 + Math.sin(t * 6.5 + Math.PI) * 0.85) * cur.dig;
    arm[0].rz += -0.25 * cur.dig; arm[1].rz += -0.25 * cur.dig;
    pitchBody += cur.dig * (0.26 + Math.sin(t * 6.5) * 0.05);
    rollBody += Math.sin(t * 3.25) * 0.05 * cur.dig;
    // carrying something in front of him, stooping to put it down or take it up, or reaching to set it somewhere high
    holdCur += ((motion.carry || 0) - holdCur) * (1 - Math.exp(-dt * 8)); stoopCur += ((motion.stoop || 0) - stoopCur) * (1 - Math.exp(-dt * 9)); highCur += ((motion.reachUp || 0) - highCur) * (1 - Math.exp(-dt * 9));
    if (holdCur + stoopCur + highCur > 0.01) { for (const i of [0, 1]) { arm[i].rx += -1.35 * holdCur + 0.35 * stoopCur - 1.1 * highCur; arm[i].rz += 0.5 * holdCur; arm[i].rx += 0.3 * holdCur; } pitchBody += 0.42 * stoopCur - 0.12 * highCur; squash += 0.1 * stoopCur - 0.06 * highCur; }
    if (motion.stumble > 0.02) { pitchBody += 0.34 * motion.stumble; squash += 0.1 * motion.stumble; arm[0].rz -= 0.7 * motion.stumble; arm[1].rz -= 0.7 * motion.stumble; } // his feet are not where he left them
    if (motion.burst) { const j = jolt(motion.burst); lift += 0.13 * j.jump; squash -= 0.1 * j.jump; pitchBody -= 0.09 * j.jump + 0.12 * j.wide * (motion.burst.kind === 'burp' ? 1 : 0); mouth = Math.max(mouth, j.wide); puff = Math.max(puff, j.swell); }
    if (motion.tipsy) { rollBody += Math.sin(t * 1.15) * 0.13 * motion.tipsy; pitchBody += Math.sin(t * 0.8 + 1) * 0.06 * motion.tipsy; yawBody += Math.sin(t * 0.47) * 0.18 * motion.tipsy; }
    // cold: he shakes in bouts, arms held in and drawn up small. Worried: low, with his head going round. Something heavy on him: he sinks a little
    const F = face.update(t, dt, motion.face), shivers = F.shiver > 0.12 ? F.shiver * (0.45 + 0.55 * Math.max(0, Math.sin(t * 0.9 + Math.sin(t * 0.37) * 2))) : 0;
    if (shivers > 0.02) { rollBody += Math.sin(t * 47) * 0.03 * shivers; yawBody += Math.sin(t * 53) * 0.022 * shivers; arm[0].rz += (0.42 + Math.sin(t * 43) * 0.08) * shivers; arm[1].rz += (0.42 + Math.sin(t * 41) * 0.08) * shivers; squash += 0.07 * shivers; }
    if (F.worry + F.sad + F.fright > 0.03) { squash += 0.05 * F.worry + 0.05 * F.sad + 0.09 * F.fright; pitchBody += 0.07 * F.sad - 0.05 * F.fright; arm[0].rz += 0.22 * F.worry; arm[1].rz += 0.22 * F.worry; if (F.fright > 0.3) { rollBody += Math.sin(t * 38) * 0.008 * F.fright; mouth = Math.max(mouth, 0.2 * F.fright); } }
    // the way he holds himself with a feeling. While he walks or swims it is mostly his face that says it
    const Lk = F.look, posed = motion.mode === 'walk' || cur.sleep > 0.3 || cur.swim > 0.3 ? 0.25 : 1;
    rollBody += (Lk.roll + 0.05 * Lk.sway * Math.sin(t * 1.6) + 0.02 * Lk.shake * Math.sin(t * 40)) * posed; pitchBody += Lk.lean * posed; squash += Lk.low * posed + 0.05 * Lk.bounce * Math.sin(t * 7) * posed; lift += Math.max(0, Math.sin(t * 7)) * 0.07 * Lk.bounce * posed;
    // turning over stones: he bends down, gets a hand under one, tips it up, looks at what is beneath, and lets it down again. Then the other hand, a little to that side
    for (const a of arms) a.stone.visible = false;
    if (cur.turn > 0.02) {
      const c = cur.turn, T = 5.2, n = Math.floor(t / T), u = t / T - n, side = n % 2, s = side ? 1 : -1, go = (a, b) => { const v = clamp((u - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
      const down = go(0.04, 0.2) - go(0.86, 0.98), tip = go(0.3, 0.46) - go(0.74, 0.86), look = go(0.42, 0.52) - go(0.68, 0.76);
      arm[side].rx += (-0.75 * down - 0.85 * tip) * c; arm[side].rz += (0.12 * down - 0.1 * tip) * c;
      arm[1 - side].rx += -0.3 * down * c; arm[1 - side].rz += -0.12 * down * c;
      if (tip > 0.04 && c > 0.5) { arms[side].stone.visible = true; arms[side].stone.rotation.x = -0.9 * tip; }
      pitchBody += (0.07 + 0.15 * down - 0.04 * tip) * c; rollBody += s * 0.07 * look * c; yawBody += s * 0.2 * down * c;
    }
    // tinkering: one hand holds the thing, the other hammers at it
    const strike = Math.max(0, Math.sin(t * 5.2));
    arm[0].rx += -1.15 * cur.tinker; arm[0].rz += -0.15 * cur.tinker;
    arm[1].rx += (-2.4 + strike * 1.3) * cur.tinker; arm[1].rz += -0.25 * cur.tinker;
    pitchBody += (0.1 + strike * 0.06) * cur.tinker;
    // making something: kneading clay, setting stones, or lashing sticks and reeds
    if (cur.craft > 0.02) {
      const c = cur.craft, K = motion.craftKind || 'knead';
      if (K === 'stack') {
        const up = Math.max(0, Math.sin(t * 1.5));
        arm[0].rx += (-1.0 - up * 1.1) * c; arm[1].rx += (-1.0 - up * 1.1) * c;
        arm[0].rz += 0.25 * c; arm[1].rz += 0.25 * c;
        pitchBody += (0.12 - up * 0.1) * c;
      } else if (K === 'dip') {
        const d = 0.5 + 0.5 * Math.sin(t * 1.8); // down into the water with both hands, and up again to look at it
        for (const i of [0, 1]) { arm[i].rx += (-1.45 + d * 0.75) * c; arm[i].rz += 0.3 * c; }
        pitchBody += (0.08 + d * 0.26) * c; squash += d * 0.06 * c;
      } else if (K === 'tap') {
        const h = Math.max(0, Math.sin(t * 7.5)); // a light knock, with his head on one side to hear it
        arm[0].rx += -1.35 * c; arm[0].rz += 0.3 * c; arm[1].rx += (-1.9 + h * 0.5) * c; arm[1].rz += 0.1 * c;
        rollBody += 0.09 * c; pitchBody += 0.08 * c;
      } else if (K === 'bind') {
        arm[0].rx += (-1.6 + Math.sin(t * 11) * 0.14) * c; arm[1].rx += (-1.6 + Math.sin(t * 11 + 1.6) * 0.14) * c;
        arm[0].rz += 0.3 * c; arm[1].rz += 0.3 * c;
        pitchBody += (0.1 + Math.sin(t * 5.5) * 0.03) * c; yawBody += Math.sin(t * 1.3) * 0.15 * c;
      } else {
        const a0 = Math.max(0, Math.sin(t * 4.5)), a1 = Math.max(0, Math.sin(t * 4.5 + Math.PI));
        arm[0].rx += (-1.25 + a0 * 0.55) * c; arm[1].rx += (-1.25 + a1 * 0.55) * c;
        arm[0].rz += (0.25 - a0 * 0.1) * c; arm[1].rz += (0.25 - a1 * 0.1) * c;
        pitchBody += (0.2 + (a0 + a1) * 0.05) * c; rollBody += Math.sin(t * 2.25) * 0.05 * c;
        squash += (a0 + a1) * 0.025 * c;
      }
    }
    // reading a sign: standing tall, arms folded in, the head slides along the lines
    arm[0].rx += -0.9 * cur.read; arm[1].rx += -0.9 * cur.read; arm[0].rz += 0.25 * cur.read; arm[1].rz += 0.25 * cur.read;
    yawBody += Math.sin(t * 0.9) * 0.3 * cur.read; pitchBody += -0.05 * cur.read;
    // reading a book: he holds it up open in front of him with a hand at each side, looks down into it, and turns the leaf when he comes to the end of the page
    book.visible = cur.book > 0.25;
    const over = book.visible ? openBook.update(Date.now()) : null, reach = over === null ? 0 : Math.sin(Math.PI * Math.min(1, over * 1.15));
    arm[0].rx += -1.15 * cur.book; arm[1].rx += -1.15 * cur.book; arm[0].rz += 0.55 * cur.book; arm[1].rz += 0.55 * cur.book;
    arm[0].rx -= 0.3 * reach * cur.book; arm[0].rz += 0.35 * reach * cur.book; // his right hand takes the leaf over
    pitchBody += 0.1 * cur.book; yawBody += Math.sin(t * 0.7) * 0.05 * cur.book;
    book.rotation.x = -Math.PI / 2 + 0.38;
    // sitting on a bench: hands on its edge, the feet swinging
    arm[0].rz -= 0.35 * cur.bench; arm[1].rz -= 0.35 * cur.bench; arm[0].rx += -0.25 * cur.bench; arm[1].rx += -0.25 * cur.bench;
    // hunting a fly: low and still while it stalks, then a lunge with the tongue, then a gulp or a sulk
    const H = motion.hunt && cur.hunt > 0.3 ? motion.hunt : null;
    if (H) {
      const hu = H.u;
      if (H.stage === 'stalk') {
        pitchBody += 0.05 + Math.sin(t * 2.2) * 0.012; rollBody += Math.sin(t * 1.3) * 0.03;
        arm[0].rx += -0.35 * (0.5 + 0.5 * hu); arm[1].rx += -0.35 * (0.5 + 0.5 * hu);
      } else if (H.stage === 'snap') {
        const v = (hu - 0.55) / 0.13;
        tongueExt = v < 0.45 ? v / 0.45 : Math.max(0, 1 - (v - 0.45) / 0.55);
        mouth = 0.7 * tongueExt; pitchBody += 0.2 * tongueExt; squash -= 0.05 * tongueExt;
        arm[0].rx += -0.8 * tongueExt; arm[1].rx += -0.8 * tongueExt;
      } else if (H.stage === 'gulp' && H.hit) {
        const v = (hu - 0.68) / 0.22;
        puff = Math.pow(Math.sin(v * Math.PI * 3), 2) * 0.85; pitchBody -= 0.05 * Math.sin(v * Math.PI);
      } else if (H.stage === 'miss') {
        const v = (hu - 0.68) / 0.22;
        yawBody += Math.sin(v * Math.PI * 4) * 0.35 * (1 - v); pitchBody -= 0.04;
      }
    }
    // a strange head (burnt cannabis): the eyes go red and wide, and each phase shows in how he moves
    for (const k of Object.keys(hi.w)) hi.w[k] += ((hi.phase === k ? 1 : 0) - hi.w[k]) * (1 - Math.exp(-dt * 0.8));
    hi.red += ((hi.phase ? 1 : 0) - hi.red) * (1 - Math.exp(-dt * 0.5));
    const hg = hi.w.giggles, hm = hi.w.munchies, hu = hi.w.uneasy, hd = hi.w.dozy;
    if (hg > 0.01) { // giggle fits: shaking shoulders, a bounce and a wide open mouth
      const fit = Math.pow(Math.max(0, Math.sin(t * 0.9)), 2) * hg, ha = Math.abs(Math.sin(t * 9));
      rollBody += Math.sin(t * 18) * 0.07 * fit; lift += ha * 0.05 * fit; mouth = Math.max(mouth, 0.85 * fit * (0.5 + 0.5 * ha)); puff = Math.max(puff, 0.5 * fit * ha);
    }
    if (hm > 0.01) { // munchies: chewing at nothing, tongue flicking, a gurgling belly
      const chew = 0.5 + 0.5 * Math.sin(t * 6), lick = Math.pow(Math.max(0, Math.sin(t * 0.8)), 6);
      mouth = Math.max(mouth, 0.4 * chew * hm); tongueExt = Math.max(tongueExt, lick * hm * 0.9); pitchBody += 0.1 * hm; puff = Math.max(puff, 0.25 * hm * (0.5 + 0.5 * Math.sin(t * 2.3)));
    }
    if (hu > 0.01) { // unease: crouched low, flinching, glancing round behind
      const flinch = Math.pow(Math.max(0, Math.sin(t * 0.55 + 1)), 18);
      squash += 0.07 * hu; pitchBody -= 0.14 * flinch * hu; yawBody += (Math.sin(t * 1.1) * 0.3 + Math.sin(t * 2.7) * 0.12) * hu; rollBody += Math.sin(t * 13) * 0.02 * flinch * hu;
    }
    if (hd > 0.01) { // dozy: heavy lids, a slow sway, the head nodding
      droopEyes = Math.max(droopEyes, 0.7 * hd + (Math.sin(t * 0.45) > 0.75 ? 0.3 * hd : 0));
      rollBody += Math.sin(t * 0.7) * 0.08 * hd; pitchBody += (0.08 + 0.12 * Math.max(0, Math.sin(t * 0.4))) * hd;
    }
    { // the blue-stained mushrooms: pupils like saucers, a slow sway, and hands that are suddenly very interesting
      const T = hi.trip, to = !T || T.phase === 'before' ? 0 : T.phase === 'peak' ? 1 : 0.6, k = 1 - Math.exp(-dt * 0.4);
      hi.wide += (to - hi.wide) * k; hi.peak += ((T && T.phase === 'peak' ? 1 : 0) - hi.peak) * k; hi.scared += ((T && !T.good && to ? 1 : 0) - hi.scared) * k;
      const calm = hi.wide * (1 - hi.scared), up = Math.pow(Math.max(0, Math.sin(t * 0.23)), 3) * hi.peak * (1 - hi.scared);
      rollBody += Math.sin(t * 0.6) * 0.11 * calm; yawBody += Math.sin(t * 0.37) * 0.22 * calm; pitchBody -= 0.16 * calm * (0.5 + 0.5 * Math.sin(t * 0.29));
      arm[0].rx -= 1.7 * up; arm[1].rx -= 1.7 * up; mouth = Math.max(mouth, 0.3 * hi.peak * (0.5 + 0.5 * Math.sin(t * 0.8)));
      squash += 0.11 * hi.scared; rollBody += Math.sin(t * 15) * 0.018 * hi.scared; yawBody += Math.sin(t * 1.9) * 0.2 * hi.scared;
    }
    const redden = clamp(hi.red, 0, 1);
    eyeWhite.color.setRGB(1, 1 - 0.38 * redden, 1 - 0.42 * redden);
    for (const ey of eyes) { ey.veins.visible = redden > 0.12; ey.veins.scale.setScalar(0.6 + 0.4 * redden); ey.pupil.scale.setScalar(1 + 0.22 * redden + 0.12 * hm + 0.62 * hi.wide + 0.05 * hi.peak * Math.sin(t * 1.1 + ey.pupil.id)); }
    { // his belly growls: it ripples from side to side and all of him quivers with it, and at a loud one he looks down at himself
      const g = motion.growl || null, r = ripple(g); for (const m of [painted, ...painted.children]) if (m.morphTargetInfluences) { m.morphTargetInfluences[0] = r[0]; m.morphTargetInfluences[1] = r[1]; }
      growlK += ((g && g.k > 0.45 ? 1 : 0) - growlK) * (1 - Math.exp(-dt * (g ? 7 : 2.5)));
      pitchBody += 0.12 * growlK * (1 - cur.walk) * (1 - cur.sleep); if (g) { squash += 0.022 * (r[0] - r[1]) * g.k; rollBody += 0.02 * (r[0] - r[1]) * g.k; }
    }
    // dreaming: twitches of the feet and hands, a small mouth, a soft croak now and then
    const dreamy = motion.sleepPhase === 'dreaming' ? cur.sleep : 0;
    const twitch = Math.pow(Math.max(0, Math.sin(t * 1.7) * Math.sin(t * 0.53 + 1)), 2) * dreamy;
    arm[1].rx += Math.sin(t * 14) * 0.35 * twitch; arm[0].rz += Math.sin(t * 11) * 0.2 * twitch;
    mouth += 0.12 * twitch; puff += 0.5 * twitch;
    arm[0].rz -= 0.4 * cur.slump; arm[1].rz -= 0.4 * cur.slump;
    arm[0].rx += -0.25 * cur.slump;
    arm[1].rx += -0.25 * cur.slump;
    // playing something: his arms go where the music has them, with his foot, his breath and a sway of his whole body in it
    const M = motion.play; if (M) { const k = M.k; for (const i of [0, 1]) if (!M.hands || M.hands[i]) { arm[i].rx *= 1 - k; arm[i].rz *= 1 - k; } rollBody += M.sway * k; pitchBody += (M.bend + M.nod) * k; puff = Math.max(puff, M.puff * k); squash += 0.03 * M.foot * k; mouth = mouth * (1 - k) + (M.mouth || 0) * k; }
    // how he takes it: proud he stands tall and gives a small bounce, let down he sinks, curious he puts his head on one side, and over fiddly work the tip of his tongue shows
    for (const n in mood) mood[n] += ((motion.feel === n ? 1 : 0) - mood[n]) * (1 - Math.exp(-dt * 4)); gazeK += ((motion.gaze ? 1 : 0) - gazeK) * (1 - Math.exp(-dt * 6)); if (motion.gaze) { gaze.x = motion.gaze.x; gaze.y = motion.gaze.y; }
    turnK += (((motion.gaze && motion.gaze.turn) || 0) - turnK) * (1 - Math.exp(-dt * 1.8)); yawBody += turnK * 0.55; rollBody -= turnK * 0.05; // his eyes are there already, and the rest of him comes round after them
    startK += ((motion.start ? 1 : 0) - startK) * (1 - Math.exp(-dt * (motion.start ? 26 : 5))); if (startK > 0.01) { lift += 0.13 * startK; squash -= 0.06 * startK; pitchBody -= 0.12 * startK; for (const i of [0, 1]) { arm[i].rz -= 0.75 * startK; arm[i].rx -= 0.5 * startK; } } // a clap of thunder
    if (mood.yuck > 0.01) { tongueExt = Math.max(tongueExt, 0.34 * mood.yuck); mouth = Math.max(mouth, 0.4 * mood.yuck); pitchBody += 0.05 * mood.yuck; yawBody += Math.sin(t * 9) * 0.09 * mood.yuck; droopEyes = Math.max(droopEyes, 0.8 * mood.yuck); }
    if (mood.proud > 0.01) { squash -= (0.055 + 0.025 * Math.sin(t * 5)) * mood.proud; pitchBody -= 0.07 * mood.proud; rollBody += Math.sin(t * 2.5) * 0.035 * mood.proud; mouth = Math.max(mouth, 0.22 * mood.proud); }
    if (motion.shake > 0) { const k = Math.sin(Math.min(1, motion.shake) * Math.PI); rollBody += Math.sin(t * 34) * 0.1 * k; yawBody += Math.sin(t * 34 + 1) * 0.09 * k; squash += 0.04 * k; arm[0].rz -= 0.35 * k; arm[1].rz -= 0.35 * k; droopEyes = Math.max(droopEyes, 0.9 * k); } // out of the water: he shakes himself, eyes shut
    rollBody += 0.05 * mood.fond * Math.sin(t * 0.8); squash += 0.075 * mood.down; pitchBody += 0.07 * mood.down; rollBody += 0.1 * mood.curious * Math.sin(t * 0.9 + 1); tongueExt = Math.max(tongueExt, 0.13 * mood.busy);
    for (let i = 0; i < 2; i++) {
      const side = arms[i].side;
      // rz below zero swings the arm away from him. Whatever the movement, the hand and forearm are kept outside his round body: the arm
      // is opened outwards, a little at a time, until they are clear
      let rz = arm[i].rz;
      const held = Math.max(i === 1 ? cur.mirror : 0, Math.min(1, holdCur * 1.2)); // the arm with the mirror comes round in front of him, and both do when he is holding something
      arms[i].pivot.rotation.y = (-0.62 * held - 0.95 * Math.min(1, holdCur * 1.2)) * (side / arms[1].side); arms[i].pivot.scale.y = 1 + 0.42 * held; arms[i].pivot.position.set(side * 1.0, 0.98, 0.3); arms[i].arm.visible = true; for (const b of arms[i].bent) b.visible = false;
      if (held < 0.4) for (let k = 0; k < 40 && armInside(arms[i].pivot, side, arm[i].rx, rz); k++) rz -= 0.05;
      arms[i].pivot.rotation.x = arm[i].rx;
      arms[i].pivot.rotation.z = -side * rz;
    }

    if (handMirror.visible) {
      const pv = arms[1].pivot; pv.updateMatrix(); mHand.set(0.06, -0.66, 0.16).applyMatrix4(pv.matrix);
      mUp.set(-0.16, 0.98, 0.12).normalize(); mTo.set(0, 1.42, 0.8).sub(mHand).addScaledVector(mUp, -0.54); mTo.addScaledVector(mUp, -mTo.dot(mUp)).normalize(); mX.crossVectors(mUp, mTo);
      handMirror.quaternion.setFromRotationMatrix(mM.makeBasis(mX, mUp, mTo)); handMirror.position.copy(mHand).addScaledVector(mUp, 0.2);
    }
    // body
    // the plop: a squash as it lands, then a jelly wobble that settles
    const plop = 0;
    const jelly = 1;
    const crouch = cur.crouch + squash + plop + 0.1 * cur.slump;
    const sy = breathe * jelly * (1 - crouch) * (1 + stretch + 0.1 * air);
    const swimPuff = 1 + 0.12 * (1 - Math.min(5, (motion && motion.swimLevel) || 0) / 5) * cur.swim; // puffed with air while he is still learning
    body.scale.set((1 + crouch * 0.6) * swimPuff, sy * swimPuff, (1 + crouch * 0.6) * swimPuff);
    body.position.y = -crouch * 0.9 - (0.28 + 0.028 * Math.min(5, (motion && motion.swimLevel) || 0)) * cur.swim + Math.sin(t * 2.1) * 0.03 * cur.swim;
    body.rotation.y = (0.1 * Math.sin(t * 0.4)) * (1 - cur.walk) * (1 - cur.sleep) + yawBody + 0.5 * Math.sin(t * 0.9) * cur.scan;
    // now and then it slowly tips over to one side, catches itself with a little hop of surprise
    const cyc = (t % 19) / 19, tip = cyc < 0.62 ? 0 : cyc < 0.86 ? Math.pow((cyc - 0.62) / 0.24, 2) * 0.26 : Math.max(0, 1 - (cyc - 0.86) / 0.04) * 0.26;
    const tipSide = 0;
    body.rotation.z = (Math.sin(phase) * 0.025 * hopW - hopS * 0.15 * wad) + cur.tilt * 0.07 + rollBody + Math.sin(t * 0.8) * 0.015 * cur.slump;
    body.rotation.x = cur.lean - 0.2 * air + 0.1 * Math.max(0, -hopS) * hopW + 0.12 * cur.swim + cur.nod * Math.max(0, Math.sin(t * 5)) * 0.1 - cur.tilt * 0.05 + pitchBody - 0.1 * cur.slump;
    group.position.y = (motion.ground || 0) + lift + bob;
    swimming = cur.swim;

    // face
    mouthOpen.visible = mouth > 0.04;
    mouthOpen.scale.set((1.7 + mouth * 0.7) * (1 - 0.52 * face.now.fright), 0.35 + mouth * 0.95 + 0.4 * face.now.fright, 0.45 + mouth * 0.5);
    const blepC = (t % 47) / 11, blep = cur.slump * (1 - Math.min(1, cur.sleep * 2)) * (blepC > 0.7 && blepC < 0.84 ? Math.sin(((blepC - 0.7) / 0.14) * Math.PI) : 0);
    tongueExt = Math.max(tongueExt, blep * 0.4);
    tongue.visible = tongueExt > 0.02;
    tongueTip.position.z = tongueExt * 0.55;
    tongueTip.scale.set(1, 0.8, 0.3 + tongueExt * 9);
    const puffAmt = 0.001 + puff * 1 + cur.talk * (0.35 + 0.35 * Math.sin(t * 9)) * 0.5;
    sac.scale.set(Math.max(0.001, puffAmt) * 1.2, Math.max(0.001, puffAmt), Math.max(0.001, puffAmt) * 0.55);

    // hands that are playing go to the very spot, wherever his body has swayed to: the arm turns from the shoulder and reaches as far as it has to
    if (M && M.hands && M.k > 0.01) { body.updateMatrix(); mInv.copy(body.matrix).invert(); for (const i of [0, 1]) if (M.hands[i]) reachArm(arms[i], M.hands[i], M.k); }
    // feet step while walking
    for (const ft of feet) {
      const kick = Math.sin(stroke + 0.4) * cur.swim;
      ft.g.position.z = ft.z + (-air * 0.2 + Math.max(0, -hopS) * 0.08) * hopW + hopC * ft.side * 0.17 * wad - (0.3 + kick * 0.25) * cur.swim;
      const under = (motion.feet && motion.feet[ft.side < 0 ? 0 : 1]) || LEVEL, on = ft.on || (ft.on = { ...LEVEL }); for (const k in LEVEL) on[k] += (under[k] * (1 - cur.swim) - on[k]) * (1 - Math.exp(-dt * 14)); // the ground under this foot, when it is not level
      ft.g.position.y = ft.y + on.up * (1 - air) + air * 0.16 * hopW + Math.max(0, hopS * ft.side * -1) * 0.13 * wad - 0.1 * cur.swim + Math.max(0, kick) * 0.08;
      // sat down: legs splay out in front and the toes wiggle
      ft.g.position.z += 0.2 * cur.slump - on.back;
      ft.g.position.x = ft.side * (0.55 + 0.1 * cur.slump);
      ft.g.rotation.y = ft.side * 0.2 * cur.slump;
      ft.g.rotation.z = on.roll * (1 - air);
      ft.g.rotation.x = on.pitch * (1 - air) - 0.15 * cur.slump + Math.sin(t * 2.6 + (ft.side > 0 ? 1.7 : 0)) * 0.12 * cur.slump + Math.sin(t * 16 + ft.side) * 0.25 * twitch + Math.sin(t * 2.2 + (ft.side > 0 ? 1.5 : 0)) * 0.22 * cur.bench;
      ft.g.position.z += 0.2 * cur.bench; if (motion.play && ft.side > 0) { ft.g.rotation.x -= 0.42 * motion.play.foot; ft.g.position.y += 0.05 * motion.play.foot; }
      hipAt.set(ft.side * 0.6, 0.34, 0.3).multiply(body.scale).applyEuler(body.rotation).add(body.position);
      heelAt.set(0, 0.03, -0.2).applyEuler(ft.g.rotation).add(ft.g.position);
      ft.shin.position.copy(hipAt).lerp(heelAt, 0.5);
      heelAt.sub(hipAt); const reach = heelAt.length();
      ft.shin.quaternion.setFromUnitVectors(downUp, heelAt.divideScalar(reach || 1));
      ft.shin.scale.set(0.19, reach * 0.5 + 0.13, 0.17);
    }
    // eyes follow the camera a little, look up when thinking, scan when looking out
    let tx = 0, ty = 0;
    if (camera) {
      tmp.copy(camera.position);
      group.worldToLocal(tmp);
      const dx = tmp.x, dy = tmp.y - 1.4, dz = Math.max(0.5, tmp.z);
      tx = clamp(Math.atan2(dx, dz), -0.5, 0.5) * 0.5;
      ty = clamp(Math.atan2(dy, dz), -0.4, 0.4) * 0.5;
    }
    tx = tx * (1 - cur.scan) + Math.sin(t * 0.8) * 0.4 * cur.scan;
    ty = ty * (1 - cur.up) + 0.35 * cur.up;
    { const r = (t / 3.6) % 1; tx = tx * (1 - cur.book) + (0.2 - 0.4 * r) * cur.book; ty = ty * (1 - cur.book) - 0.5 * cur.book; } // along a line of the page, and back to the start of the next
    if (kind === 'look') { tx += Math.sin(f.u * Math.PI * 2 + 0.6) * 0.5 * e; }
    if (kind === 'sniff') ty -= 0.25 * e;
    if (hu > 0.01) { tx += (Math.sin(t * 3.1) * 0.35 + Math.sin(t * 7.7) * 0.15) * hu; ty += Math.sin(t * 2.3) * 0.15 * hu; }
    if (hg > 0.01) { tx += Math.sin(t * 0.7) * 0.2 * hg; ty += 0.1 * hg; }
    { const F = face.now, dart = Math.sin(Math.floor(t * 0.8) * 12.9898) ; tx += dart * 0.42 * F.worry * (1 - F.sad * 0.7); ty += -0.22 * F.sad + 0.1 * F.fright; const K = F.look, free = (1 - cur.book) * (1 - cur.scan); tx += (K.gx + dart * 0.45 * K.dart) * free; ty += K.gy * free; }
    tx = tx * (1 - gazeK) + gaze.x * gazeK; ty = ty * (1 - gazeK) + gaze.y * gazeK;
    const kk = 1 - Math.exp(-dt * 6);
    look.x += (tx - look.x) * kk;
    look.y += (ty - look.y) * kk;
    for (const ey of eyes) { ey.pupil.rotation.y = look.x; ey.pupil.rotation.x = -look.y; }

    // blink, droop when sleepy, and eyes shut when asleep
    if (t > nextBlink) { blinkUntil = t + 0.11; nextBlink = t + 2.5 + ((t * 7.31) % 3.5) * (1 + tired); }
    shutK += ((t < blinkUntil || cur.sleep > 0.6 || droopEyes > 0.85 ? 1 : 0) - shutK) * (1 - Math.exp(-dt * (cur.sleep > 0.3 ? 5 : 26))); // the lids come down and go up again, slowly when he is falling asleep
    const closed = shutK > 0.8, droop = Math.max(droopEyes, tired * 0.55);
    for (const ey of eyes) { ey.lid.visible = closed; ey.pupil.visible = !closed; const open = (1 - droop * 0.45) * (1 - 0.16 * face.now.cross - 0.1 * face.now.sad + 0.08 * face.now.fright) * (1 - 0.2 * mood.proud - 0.12 * mood.busy - 0.1 * mood.down + 0.04 * mood.curious - 0.2 * mood.fond); ey.eye.scale.y = closed ? 0.25 : open + (0.25 - open) * shutK; { const K = face.now.look, big = 1 + K.big * (1 - 0.5 * (ey === eyes[0] ? K.wink : 0)); ey.eye.scale.x = big; ey.eye.scale.y *= big; ey.eye.scale.z = 1 + K.big * 0.5; const gl = 1 + 0.75 * K.glint; ey.pupil.children[1].scale.set(gl, gl, 0.6); ey.pupil.children[2].scale.set(gl, gl, 0.6); } if (!closed) { const k = ey.pupil.scale.x * (1 - 0.38 * face.now.fright) * (1 + 0.1 * mood.curious) * (1 + face.now.look.pup); if (k !== ey.pupil.scale.x) ey.pupil.scale.set(k, k, 1); } }
  }

  // where a fly hangs when the tongue is fully out, in the world (the hunt pulls the fly it is after to this spot)
  const strikeSpot = new THREE.Object3D();
  strikeSpot.position.set(0, 0.95, 0.98);
  body.add(strikeSpot);
  const strikePoint = (out) => strikeSpot.getWorldPosition(out);

  return { group, update, strikePoint, mirrorFace, handMirror, get swimming() { return swimming; } };
}
