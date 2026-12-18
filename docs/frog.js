import * as THREE from 'three';

const mat = (color, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough });

function ball(material, r, pos, scale = [1, 1, 1]) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), material);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(scale[0], scale[1], scale[2]);
  return m;
}

// height of the back at a given x, z (the body is a squashed sphere centred at y = 1)
const backY = (x, z) => 1 + 0.95 * Math.sqrt(Math.max(0, 1 - (x / 1.08) ** 2 - z ** 2));
// the belly is a second squashed sphere that pokes out of the front of the body
const BELLY = { r: 0.78, y: 0.78, z: 0.5, flat: 0.85 };
const bellyZ = (x, y) => BELLY.z + BELLY.r * BELLY.flat * Math.sqrt(Math.max(0, 1 - (x / BELLY.r) ** 2 - ((y - BELLY.y) / BELLY.r) ** 2));

export function makeFrog() {
  const group = new THREE.Group();
  const skin = mat(0xb8855a);
  const dark = mat(0x9a6b45);
  const spot = mat(0xa06f48);
  const belly = mat(0xe8d2b2, 0.9);
  const white = mat(0xffffff, 0.3);
  const ink = mat(0x2b2b2b, 0.35);
  const pink = mat(0xe59a8a, 0.9);

  const body = new THREE.Group();
  group.add(body);
  body.add(ball(skin, 1, [0, 1, 0], [1.08, 0.95, 1]));
  body.add(ball(belly, BELLY.r, [0, BELLY.y, BELLY.z], [1, 1, BELLY.flat]));

  for (const [x, z, r] of [[-0.55, -0.15, 0.13], [0.6, -0.05, 0.11], [0.15, -0.45, 0.12], [-0.25, 0.2, 0.09], [0.35, 0.25, 0.08]]) {
    body.add(ball(spot, r, [x, backY(x, z) - 0.02, z], [1, 0.45, 1]));
  }

  const eyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    const x = side * 0.4;
    const z = 0.72;
    eye.position.set(x, backY(x, z) + 0.03, z);
    eye.add(ball(white, 0.2, [0, 0, 0]));
    eye.add(ball(ink, 0.11, [side * 0.01, -0.01, 0.15]));
    eye.add(ball(white, 0.035, [side * 0.01 + 0.04, 0.04, 0.245]));
    body.add(eye);
    eyes.push(eye);
  }

  for (const side of [-1, 1]) {
    body.add(ball(pink, 0.15, [side * 0.68, 1.02, 0.8], [1, 0.8, 0.45]));
  }

  const pts = [-0.3, -0.15, 0, 0.15, 0.3].map((x) => {
    const y = 1.0 + 0.12 * (1 - (x / 0.3) ** 2);
    return new THREE.Vector3(x, y, bellyZ(x, y) + 0.012);
  });
  body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.024, 8), ink));

  for (const side of [-1, 1]) {
    const foot = ball(dark, 0.3, [side * 0.55, 0.14, 0.62], [1.1, 0.45, 1.5]);
    group.add(foot);
    const arm = ball(skin, 0.3, [side * 1.0, 0.95, 0.3], [0.55, 1.1, 0.7]);
    arm.rotation.z = -side * 0.28;
    body.add(arm);
  }

  let nextBlink = 2.5;
  let blinkUntil = 0;
  function update(t) {
    body.scale.y = 1 + 0.015 * Math.sin(t * 1.6);
    group.position.y = 0.015 * Math.sin(t * 1.6);
    group.rotation.y = 0.1 * Math.sin(t * 0.4);
    if (t > nextBlink) { blinkUntil = t + 0.13; nextBlink = t + 2.5 + ((t * 7.31) % 3.5); }
    const closed = t < blinkUntil;
    for (const e of eyes) e.scale.y = closed ? 0.1 : 1;
  }

  return { group, update };
}
