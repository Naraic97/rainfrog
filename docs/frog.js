import * as THREE from 'three';

const std = (opts) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...opts });

function ball(material, r, pos, scale = [1, 1, 1], seg = [32, 20]) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg[0], seg[1]), material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  return m;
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
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, std({ vertexColors: true, roughness: 0.78 }));
  mesh.scale.set(A, B, C);
  mesh.position.y = CY;
  return mesh;
}

export function makeFrog() {
  const group = new THREE.Group();
  const skin = std({ color: 0xc98f5e });
  const darkSkin = std({ color: 0xa86a40 });
  const toeSkin = std({ color: 0xdcae7c });
  const white = std({ color: 0xffffff, roughness: 0.3 });
  const ink = std({ color: 0x1d1a1a, roughness: 0.2 });
  const pink = std({ color: 0xee9d8c, roughness: 0.9 });
  const mouthMat = std({ color: 0x4a2c20, roughness: 0.5 });

  const body = new THREE.Group();
  group.add(body);
  body.add(paintedBody());

  // eyes: big and glossy, with a pupil group that can turn to look at things
  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    stick(eye, side * 0.37, 1.4, 0.05);
    eye.add(ball(white, 0.21, [0, 0, 0]));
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
    eyes.push({ eye, pupil, lid });
  }

  // small smile and nostrils, on the skin above the belly
  const smile = [-0.34, -0.17, 0, 0.17, 0.34].map((x) => {
    const y = 0.93 + 0.1 * (x / 0.34) ** 2;
    const n = surfaceNormal(x, y);
    return new THREE.Vector3(x, y, surfZ(x, y)).addScaledVector(n, 0.006);
  });
  body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(smile), 28, 0.02, 8), mouthMat));
  for (const side of [-1, 1]) {
    body.add(stick(ball(mouthMat, 0.02, [0, 0, 0], [1, 1, 0.5], [12, 8]), side * 0.075, 1.12, 0));
    body.add(stick(ball(pink, 0.16, [0, 0, 0], [1, 0.8, 0.28]), side * 0.66, 1.03, 0.02));
  }

  // arms with tiny fingers
  const hands = [];
  for (const side of [-1, 1]) {
    const arm = ball(skin, 0.27, [side * 1.0, 0.78, 0.28], [0.5, 1.15, 0.65]);
    arm.rotation.z = -side * 0.22;
    body.add(arm);
    const hand = new THREE.Group();
    hand.position.set(side * 1.06, 0.34, 0.4);
    hand.add(ball(toeSkin, 0.11, [0, 0, 0], [1, 0.65, 1.1]));
    for (const dx of [-0.075, 0, 0.075]) {
      hand.add(ball(toeSkin, 0.05, [dx, -0.01, 0.1 + (dx === 0 ? 0.025 : 0)], [0.85, 0.75, 1.5], [14, 10]));
    }
    body.add(hand);
    hands.push(hand);
  }

  // feet with toes
  for (const side of [-1, 1]) {
    const foot = new THREE.Group();
    foot.position.set(side * 0.55, 0.13, 0.62);
    foot.add(ball(darkSkin, 0.3, [0, 0, 0], [1.1, 0.42, 1.45]));
    for (const dx of [-0.2, 0, 0.2]) {
      foot.add(ball(toeSkin, 0.085, [dx, -0.02, 0.4 + (dx === 0 ? 0.04 : 0)], [1, 0.62, 1.25], [16, 10]));
    }
    group.add(foot);
  }

  let nextBlink = 2.5;
  let blinkUntil = 0;
  let hopStart = -1;
  let nextHop = 5;
  let hops = 0;
  const look = { x: 0, y: 0 };
  const tmp = new THREE.Vector3();

  function update(t, dt = 0.016, camera) {
    // breathing and a slow sway
    const breathe = 1 + 0.016 * Math.sin(t * 1.6);
    group.rotation.y = 0.1 * Math.sin(t * 0.4);

    // now and then a small hop
    if (hopStart < 0 && t > nextHop) { hopStart = t; hops++; }
    let lift = 0, squash = 0;
    if (hopStart >= 0) {
      const u = (t - hopStart) / 0.9;
      if (u >= 1) { hopStart = -1; nextHop = t + 6 + ((hops * 3.7) % 6); }
      else if (u < 0.2) squash = Math.sin((u / 0.2) * Math.PI * 0.5) * 0.1;
      else if (u < 0.7) { const v = (u - 0.2) / 0.5; lift = Math.sin(v * Math.PI) * 0.3; squash = -0.05 * Math.sin(v * Math.PI); }
      else { const v = (u - 0.7) / 0.3; squash = Math.sin((1 - v) * Math.PI * 0.5) * 0.09; }
    }
    group.position.y = lift;
    body.scale.set(1 + squash * 0.6, breathe * (1 - squash), 1 + squash * 0.6);
    body.position.y = squash > 0 ? -squash * 0.9 : 0;

    // eyes follow the camera a little
    if (camera) {
      tmp.copy(camera.position);
      group.worldToLocal(tmp);
      const dx = tmp.x - 0, dy = tmp.y - 1.4, dz = Math.max(0.5, tmp.z);
      const tx = clamp(Math.atan2(dx, dz), -0.5, 0.5) * 0.5;
      const ty = clamp(Math.atan2(dy, dz), -0.4, 0.4) * 0.5;
      const k = 1 - Math.exp(-dt * 6);
      look.x += (tx - look.x) * k;
      look.y += (ty - look.y) * k;
    }
    for (const e of eyes) { e.pupil.rotation.y = look.x; e.pupil.rotation.x = -look.y; }

    // blink
    if (t > nextBlink) { blinkUntil = t + 0.14; nextBlink = t + 2.5 + ((t * 7.31) % 3.5); }
    const closed = t < blinkUntil;
    for (const e of eyes) { e.lid.visible = closed; e.eye.scale.y = closed ? 0.25 : 1; }
  }

  return { group, update };
}
