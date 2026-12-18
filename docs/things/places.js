// The six places the island's rules know about. Their positions come from life.js, so the frog walks to what it sees.
import { PLACES } from '../life.js';

export default function (ctx) {
  const { THREE, scene } = ctx;
  const std = (color, rough = 0.9, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const out = (p, d) => { const r = Math.hypot(p.x, p.z) || 1; return { x: p.x + (p.x / r) * d, z: p.z + (p.z / r) * d, ox: p.x / r, oz: p.z / r }; };
  const add = (m, x, y, z) => { m.position.set(x, y, z); scene.add(m); return m; };

  // the burrow: a mound with a dark mouth facing the middle of the island
  {
    const o = out(PLACES.burrow, 2.7);
    const mound = add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std(0x7b6a54)), o.x, 0, o.z);
    mound.scale.set(1.7, 1.0, 1.7);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.55, 24), std(0x1c1713, 1));
    mouth.scale.set(1, 1.15, 1);
    mouth.position.set(o.x - o.ox * 1.65, 0.5, o.z - o.oz * 1.65);
    mouth.rotation.y = Math.atan2(-o.ox, -o.oz);
    scene.add(mouth);
  }

  // the bug patch: clover and small tufts
  {
    const p = PLACES.bugpatch;
    add(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.04, 36), std(0x6f9a58)), p.x, 0.02, p.z);
    const tuft = new THREE.ConeGeometry(0.06, 0.28, 5);
    const m = std(0x5c8a47);
    for (let i = 0; i < 26; i++) {
      const a = i * 2.399, r = 0.2 + (i % 7) * 0.2;
      const t = new THREE.Mesh(tuft, m);
      t.position.set(p.x + Math.cos(a) * r, 0.16, p.z + Math.sin(a) * r);
      t.rotation.z = Math.sin(i) * 0.3;
      scene.add(t);
    }
  }

  // the puddle
  {
    const p = PLACES.puddle;
    const d = add(new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.03, 40), std(0x86adc0, 0.08, { metalness: 0.15 })), p.x, 0.025, p.z);
    d.scale.set(1.25, 1, 1);
  }

  // the hill
  {
    const o = out(PLACES.hill, 3.7);
    const h = add(new THREE.Mesh(new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), std(0x8fae7b)), o.x, 0, o.z);
    h.scale.set(2.6, 1.3, 2.6);
  }

  // the internet cafe: a small building with glowing screens
  {
    const o = out(PLACES.cafe, 1.9);
    const g = new THREE.Group();
    g.position.set(o.x, 0, o.z);
    g.rotation.y = Math.atan2(-o.ox, -o.oz); // front faces the middle of the island
    const body = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.7, 2.1), std(0xe3d3b4));
    body.position.y = 0.85;
    g.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.0, 4), std(0x9b5b4a));
    roof.position.y = 2.2; roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.72);
    g.add(roof);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.2, 0.06), std(0x5a3d2e));
    door.position.set(-0.85, 0.6, 1.06);
    g.add(door);
    const glow = new THREE.MeshStandardMaterial({ color: 0x9fd4ff, emissive: 0x6fb8ff, emissiveIntensity: 1.1, roughness: 0.3 });
    for (const x of [0.2, 0.95]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.05), glow);
      w.position.set(x, 1.0, 1.06);
      g.add(w);
    }
    // sign
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#2b3a4a'; x.fillRect(0, 0, 256, 64);
    x.fillStyle = '#d7f0ff'; x.font = 'bold 34px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('NET CAFE', 128, 34);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.375), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
    sign.position.set(0.3, 1.5, 1.07);
    g.add(sign);
    const lamp = new THREE.PointLight(0x9fd4ff, 0.8, 5);
    lamp.position.set(0.5, 1.1, 1.5);
    g.add(lamp);
    scene.add(g);
  }

  // the mailbox
  {
    const o = out(PLACES.mailbox, 0.9);
    const post = add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.0, 10), std(0x6b5a48)), o.x, 0.5, o.z);
    const box = add(new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.4), std(0xb04a3a, 0.6)), o.x, 1.08, o.z);
    box.rotation.y = Math.atan2(-o.ox, -o.oz);
    const flag = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.12), std(0xf2c14e)), o.x + 0.3, 1.22, o.z);
    flag.rotation.y = box.rotation.y;
  }
}
