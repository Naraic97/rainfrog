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
    const o = out(PLACES.cafe, 2.9);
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
    const put = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };

    // striped awning over the windows
    for (let i = 0; i < 8; i++) {
      const a = put(new THREE.BoxGeometry(0.4, 0.05, 0.55), std(i % 2 ? 0xf3ead8 : 0xc4573f), -1.4 + i * 0.4 + 0.2, 1.58, 1.3);
      a.rotation.x = 0.35;
    }
    // chimney with a bit of steam, an aerial and a little dish
    put(new THREE.BoxGeometry(0.3, 0.6, 0.3), std(0x8a6a58), 0.9, 2.5, -0.2);
    put(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), std(0x555555), -0.8, 2.75, 0);
    const dish = put(new THREE.SphereGeometry(0.28, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0xdadada, 0.4), -1.0, 2.35, 0.1);
    dish.rotation.x = -1.2;
    // string lights along the front edge
    const bulbs = [];
    for (let i = 0; i < 9; i++) {
      const col = [0xffd36b, 0xff9a8a, 0x9fe0b0, 0x9fc4ff][i % 4];
      const b = put(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.4 }), -1.45 + i * 0.36, 1.78 - Math.sin((i / 8) * Math.PI) * 0.12, 1.62);
      bulbs.push(b);
    }
    // planters by the door
    for (const x of [-1.45, 1.4]) {
      put(new THREE.CylinderGeometry(0.2, 0.15, 0.28, 12), std(0xb5704f), x, 0.14, 1.25);
      put(new THREE.SphereGeometry(0.22, 10, 8), std(0x5c8a47), x, 0.42, 1.25);
      put(new THREE.SphereGeometry(0.07, 8, 6), std(0xf6a8c0), x + 0.08, 0.6, 1.3);
    }
    // little tables with parasols off to the sides
    for (const side of [-1, 1]) {
      const tx = side * 2.5, tz = 1.3;
      put(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 20), std(0xe9dcc2), tx, 0.62, tz);
      put(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 8), std(0x6b5a48), tx, 0.3, tz);
      put(new THREE.CylinderGeometry(0.015, 0.015, 1.1, 6), std(0x6b5a48), tx, 0.62, tz);
      put(new THREE.ConeGeometry(0.75, 0.3, 12), std(side < 0 ? 0x4a86a8 : 0xd69a3a), tx, 1.2, tz);
      for (const k of [-1, 1]) put(new THREE.CylinderGeometry(0.17, 0.17, 0.32, 12), std(0x7a5b44), tx + k * 0.6, 0.16, tz + 0.05);
      put(new THREE.CylinderGeometry(0.08, 0.06, 0.1, 10), std(0xf1ece2), tx - 0.1, 0.7, tz + 0.1);
    }
    // a chalkboard by the door
    {
      const c2 = document.createElement('canvas'); c2.width = 128; c2.height = 160;
      const x2 = c2.getContext('2d');
      x2.fillStyle = '#2d3a33'; x2.fillRect(0, 0, 128, 160);
      x2.fillStyle = '#f1efe6'; x2.font = 'bold 22px sans-serif'; x2.textAlign = 'center';
      x2.fillText('OPEN', 64, 36); x2.font = '15px sans-serif';
      x2.fillText('free wifi', 64, 70); x2.fillText('tea & facts', 64, 96); x2.fillText('no croaking', 64, 122);
      const board = put(new THREE.PlaneGeometry(0.45, 0.56), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2) }), 1.1, 0.4, 1.4);
      board.rotation.x = -0.12;
      put(new THREE.BoxGeometry(0.5, 0.62, 0.04), std(0x7a5b44), 1.1, 0.4, 1.38);
    }
    // the terminal the frog sits at: a desk with a monitor that shows what it is reading
    const screen = document.createElement('canvas'); screen.width = 256; screen.height = 160;
    const sx = screen.getContext('2d');
    const tex = new THREE.CanvasTexture(screen);
    const wrap = (txt, w, max) => { const out = []; let line = ''; for (const word of String(txt || '').split(' ')) { if (sx.measureText(line + word).width > w && line) { out.push(line.trim()); line = ''; } line += word + ' '; if (out.length >= max) break; } if (out.length < max && line.trim()) out.push(line.trim()); return out; };
    const draw = (b) => {
      sx.fillStyle = '#0f1b2a'; sx.fillRect(0, 0, 256, 160);
      sx.fillStyle = '#1f3550'; sx.fillRect(0, 0, 256, 18);
      sx.fillStyle = '#9fd4ff'; sx.font = '11px monospace'; sx.textAlign = 'left';
      sx.fillText(b && b.url ? b.url.replace(/^https:\/\//, '').slice(0, 38) : b ? `${b.source || 'search'}: ${b.query || ''}` : 'welcome to NET CAFE', 6, 13);
      sx.fillStyle = '#f1efe6'; sx.font = 'bold 15px sans-serif';
      if (!b) { sx.fillStyle = '#7aa7d0'; sx.font = '14px sans-serif'; sx.fillText('what shall we look up?', 14, 80); tex.needsUpdate = true; return; }
      let y = 40;
      for (const l of wrap(b.title || b.query, 236, 2)) { sx.fillText(l, 10, y); y += 19; }
      sx.fillStyle = '#c9d6e4'; sx.font = '12px sans-serif'; y += 4;
      for (const l of wrap(b.extract || b.error || '', 236, 6)) { sx.fillText(l, 10, y); y += 15; }
      tex.needsUpdate = true;
    };
    draw(null);
    window.addEventListener('frog-mind', (e) => { const b = e.detail && e.detail.browsing; draw(b && b.at && Date.now() - b.at < 6 * 3600000 ? b : null); });
    put(new THREE.BoxGeometry(1.5, 0.06, 0.55), std(0x7a5b44), 0, 0.5, 1.45);
    for (const x of [-0.65, 0.65]) put(new THREE.BoxGeometry(0.06, 0.5, 0.45), std(0x5a3d2e), x, 0.25, 1.45);
    put(new THREE.BoxGeometry(0.9, 0.62, 0.07), std(0x2b2f36), 0, 0.88, 1.4);
    put(new THREE.PlaneGeometry(0.82, 0.52), new THREE.MeshBasicMaterial({ map: tex }), 0, 0.88, 1.44);
    put(new THREE.BoxGeometry(0.14, 0.2, 0.1), std(0x2b2f36), 0, 0.6, 1.4);
    put(new THREE.BoxGeometry(0.5, 0.025, 0.16), std(0xcfd3d8), 0, 0.54, 1.62);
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
