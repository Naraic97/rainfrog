// Little things the frog has made. They arrive as plain data from the always-on part
// ({ id, kind, name, x, z, at }), and this file draws them. Nothing the frog says can add code here.
import * as THREE from 'three';
import { heightAt } from './terrain.js';

const std = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const PALETTE = [0xe86f7c, 0xf2c14e, 0xf2f0e6, 0xa98be0, 0x6fb7e8, 0xf29a5a];
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };

const BUILD = {
  flower(c) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.5, 6), std(0x5c8a47), 0, 0.25, 0));
    const col = PALETTE[Math.floor(hash(c.id) * PALETTE.length)];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = mesh(new THREE.SphereGeometry(0.1, 12, 8), std(col), Math.cos(a) * 0.13, 0.55, Math.sin(a) * 0.13);
      p.scale.set(1, 0.45, 1);
      g.add(p);
    }
    g.add(mesh(new THREE.SphereGeometry(0.07, 12, 8), std(0xf6d45c), 0, 0.57, 0));
    return g;
  },
  mushroom(c) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.3, 10), std(0xf1e6d2), 0, 0.15, 0));
    const cap = mesh(new THREE.SphereGeometry(0.22, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(hash(c.id) > 0.5 ? 0xc8453b : 0xd9a05b), 0, 0.28, 0);
    cap.scale.y = 0.8;
    g.add(cap);
    for (let i = 0; i < 4; i++) { const a = i * 1.7; g.add(mesh(new THREE.SphereGeometry(0.03, 8, 6), std(0xffffff), Math.cos(a) * 0.12, 0.42 + (i % 2) * 0.02, Math.sin(a) * 0.12)); }
    return g;
  },
  cairn() {
    const g = new THREE.Group();
    [[0.26, 0.12, 0x8d8f8a], [0.19, 0.3, 0x9b9d97], [0.12, 0.45, 0xaaaca5]].forEach(([r, y, col], i) => {
      const s = mesh(new THREE.SphereGeometry(r, 14, 10), std(col, 1), i * 0.015, y, 0);
      s.scale.y = 0.65;
      g.add(s);
    });
    return g;
  },
  lantern() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.9, 6), std(0x5b4a3a), 0, 0.45, 0));
    const glass = mesh(new THREE.BoxGeometry(0.2, 0.26, 0.2), std(0xfff0b8, 0.3, { emissive: 0xffc968, emissiveIntensity: 0.3 }), 0, 0.98, 0);
    glass.name = 'glow';
    g.add(glass);
    g.add(mesh(new THREE.ConeGeometry(0.17, 0.12, 4), std(0x5b4a3a), 0, 1.17, 0));
    return g;
  },
  sign() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.7, 6), std(0x6b5440), 0, 0.35, 0));
    const board = mesh(new THREE.BoxGeometry(0.5, 0.26, 0.04), std(0xd9c39a), 0, 0.68, 0.03);
    board.rotation.z = (hash('s') - 0.5) * 0.2;
    g.add(board);
    return g;
  },
  bench() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(0.8, 0.07, 0.32), std(0x9a7650), 0, 0.3, 0));
    for (const x of [-0.32, 0.32]) g.add(mesh(new THREE.BoxGeometry(0.07, 0.3, 0.28), std(0x7b5c3c), x, 0.15, 0));
    g.add(mesh(new THREE.BoxGeometry(0.8, 0.22, 0.05), std(0x9a7650), 0, 0.5, -0.15));
    return g;
  },
  chime() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.1, 6), std(0x6b5440), 0, 0.55, 0));
    const hang = new THREE.Group();
    hang.position.set(0, 1.08, 0);
    hang.name = 'sway';
    [-0.14, 0, 0.14].forEach((x, i) => hang.add(mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.3 + i * 0.06, 6), std(0xc9d3d8, 0.25, { metalness: 0.5 }), x, -0.2 - i * 0.03, 0)));
    g.add(hang);
    return g;
  },
  // a plant that grows in real time: a seedling at first, a sapling after half a day, in flower after two days
  plant(c) {
    const g = new THREE.Group();
    g.name = 'plant';
    const stem = mesh(new THREE.CylinderGeometry(0.02, 0.035, 1, 6), std(0x5c8a47), 0, 0.5, 0);
    stem.name = 'stem';
    g.add(stem);
    for (let i = 0; i < 4; i++) {
      const leaf = mesh(new THREE.SphereGeometry(0.09, 10, 6), std(0x7cb25a), 0, 0.3 + i * 0.2, 0);
      leaf.scale.set(1.6, 0.35, 0.8);
      leaf.rotation.y = i * 1.9;
      leaf.userData.h = 0.25 + i * 0.2;
      leaf.name = 'leaf';
      g.add(leaf);
    }
    const bloom = new THREE.Group();
    bloom.name = 'bloom';
    const col = PALETTE[Math.floor(hash(c.id) * PALETTE.length)];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const p = mesh(new THREE.SphereGeometry(0.09, 10, 6), std(col), Math.cos(a) * 0.12, 0, Math.sin(a) * 0.12); p.scale.set(1, 0.45, 1); bloom.add(p); }
    bloom.add(mesh(new THREE.SphereGeometry(0.06, 10, 6), std(0xf6d45c), 0, 0.01, 0));
    g.add(bloom);
    return g;
  },
  mound() {
    const g = new THREE.Group();
    const m = mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(0x7b6a54, 1), 0, 0, 0);
    m.scale.y = 0.55;
    g.add(m);
    g.add(mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.18, 5), std(0x5c8a47), 0, 0.22, 0));
    g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), std(0x7cb25a), 0.05, 0.34, 0));
    return g;
  },
};

function buildMirrorStand() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.06, 20), std(0x8a6f4a), 0, 0.03, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 8), std(0xc9a24a, 0.4, { metalness: 0.5 }), 0, 0.3, 0));
  const face = mesh(new THREE.CircleGeometry(0.3, 32), std(0xdfe8ec, 0.04, { metalness: 0.95 }), 0, 0.74, 0);
  const ring = mesh(new THREE.TorusGeometry(0.3, 0.035, 10, 36), std(0xc9a24a, 0.4, { metalness: 0.5 }), 0, 0.74, 0);
  g.add(face, ring);
  g.rotation.x = -0.18;
  const w = new THREE.Group();
  w.add(g);
  return w;
}

export function makeCreations(scene) {
  const items = new Map();
  let mirror = null;
  function setMirror(on, x, z) {
    if (on && !mirror) { mirror = buildMirrorStand(); mirror.position.set(x, heightAt(x, z), z); mirror.rotation.y = Math.atan2(-x, -z); scene.add(mirror); }
    if (mirror) mirror.visible = !!on;
  }

  function sync(list) {
    const ids = new Set();
    for (const c of Array.isArray(list) ? list : []) {
      if (!c || !BUILD[c.kind] || !Number.isFinite(c.x) || !Number.isFinite(c.z)) continue;
      ids.add(c.id);
      if (items.has(c.id)) continue;
      const g = BUILD[c.kind](c);
      g.position.set(c.x, heightAt(c.x, c.z), c.z);
      g.rotation.y = hash(c.id + 'r') * Math.PI * 2;
      g.visible = false;
      scene.add(g);
      items.set(c.id, { g, at: Number(c.at) || 0, madeAt: Number(c.madeAt) || Number(c.at) || 0, kind: c.kind });
    }
    for (const [id, it] of items) if (!ids.has(id)) { scene.remove(it.g); items.delete(id); }
  }

  // it pops in with a little overshoot when the frog gets there; lanterns glow once it is dark
  function update(now, t, daylight) {
    for (const it of items.values()) {
      const u = (now - it.at) / 1600;
      it.g.visible = u > 0;
      if (u <= 0) continue;
      const k = Math.min(1, u);
      it.g.scale.setScalar(k < 1 ? 1 + Math.sin(k * Math.PI) * 0.25 * (1 - k) + (k - 1) : 1);
      const glow = it.g.getObjectByName('glow');
      if (glow) glow.material.emissiveIntensity = 0.3 + (1 - daylight) * 1.6;
      if (it.kind === 'plant') {
        // height 0.15 -> 1.1 over two days, flowers from the second day
        const age = (now - it.madeAt) / 3600000;
        const h = 0.15 + 0.95 * Math.min(1, age / 48);
        const stem = it.g.getObjectByName('stem');
        stem.scale.y = h; stem.position.y = h / 2;
        it.g.children.filter((x) => x.name === 'leaf').forEach((l) => { l.position.y = Math.min(h, l.userData.h * h * 1.6); l.visible = age > 1 || l.userData.h < 0.5; });
        const bloom = it.g.getObjectByName('bloom');
        bloom.visible = age > 40;
        bloom.position.y = h + 0.02;
      }
      const sway = it.g.getObjectByName('sway');
      if (sway) sway.rotation.z = Math.sin(t * 1.3) * 0.12;
    }
  }
  return { sync, update, setMirror };
}

// ---------- visitors ----------
// Little visitors drawn from life.visitorAt(); they bob about where they are.
export function makeVisitors(scene, life) {
  const make = {
    snail() {
      const g = new THREE.Group();
      const sb = mesh(new THREE.SphereGeometry(0.13, 10, 8), std(0xcbb59a), 0.12, 0.08, 0);
      sb.scale.set(1.8, 0.5, 0.8);
      g.add(sb);
      const shell = mesh(new THREE.SphereGeometry(0.15, 14, 10), std(0xb07a4a), -0.02, 0.2, 0);
      g.add(shell);
      return g;
    },
    moth() {
      const g = new THREE.Group();
      const mb = mesh(new THREE.SphereGeometry(0.06, 8, 6), std(0x8a7a66), 0, 0.5, 0);
      mb.scale.set(0.8, 0.8, 1.6);
      g.add(mb);
      for (const side of [-1, 1]) { const w = mesh(new THREE.SphereGeometry(0.16, 10, 6), std(0xe6dccb), side * 0.15, 0.52, 0); w.scale.set(1, 0.08, 0.8); w.name = side < 0 ? 'wingL' : 'wingR'; g.add(w); }
      g.name = 'moth';
      return g;
    },
    hedgehog() {
      const g = new THREE.Group();
      const body = mesh(new THREE.SphereGeometry(0.28, 14, 10), std(0x6b5440), 0, 0.22, 0);
      body.scale.set(1.2, 0.85, 1);
      g.add(body);
      for (let i = 0; i < 26; i++) { const a = i * 2.4, b = 0.4 + (i % 5) * 0.2; const sp = mesh(new THREE.ConeGeometry(0.03, 0.14, 4), std(0x4a3a2c), Math.cos(a) * 0.26 * Math.cos(b), 0.22 + Math.sin(b) * 0.2, Math.sin(a) * 0.26 * Math.cos(b)); sp.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); g.add(sp); }
      g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), std(0xd9b996), 0.32, 0.14, 0));
      g.add(mesh(new THREE.SphereGeometry(0.02, 6, 6), std(0x111111), 0.4, 0.16, 0.04));
      return g;
    },
    robin() {
      const g = new THREE.Group();
      g.add(mesh(new THREE.SphereGeometry(0.16, 12, 10), std(0x8a6a4c), 0, 0.22, 0));
      g.add(mesh(new THREE.SphereGeometry(0.11, 10, 8), std(0xd9622f), 0.08, 0.2, 0));
      g.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), std(0x8a6a4c), 0.14, 0.36, 0));
      const beak = mesh(new THREE.ConeGeometry(0.025, 0.07, 5), std(0xe8b84a), 0.25, 0.36, 0);
      beak.rotation.z = -Math.PI / 2;
      g.add(beak);
      for (const z of [-0.05, 0.05]) g.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 4), std(0x6b5440), 0, 0.05, z));
      return g;
    },
    beetle() {
      const g = new THREE.Group();
      const b = mesh(new THREE.SphereGeometry(0.12, 12, 8), std(0x1f3b4a, 0.2, { metalness: 0.4 }), 0, 0.09, 0);
      b.scale.set(1.3, 0.7, 1);
      g.add(b);
      g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), std(0x15252e), 0.15, 0.08, 0));
      return g;
    },
  };
  let cur = null;
  function update(now, t, seed) {
    const v = life.visitorAt(now, seed);
    if (!v || !make[v.kind]) { if (cur) { scene.remove(cur.g); cur = null; } return null; }
    if (!cur || cur.id !== v.id) {
      if (cur) scene.remove(cur.g);
      const g = make[v.kind]();
      scene.add(g);
      cur = { id: v.id, g, kind: v.kind, v };
    }
    // arriving and leaving: it shrinks away at each end of its stay
    const k = Math.min(1, (now - v.start) / 20000, (v.end - now) / 20000);
    cur.g.scale.setScalar(Math.max(0.01, k));
    const idle = cur.kind === 'moth' ? 0.12 * Math.sin(t * 1.4) : 0.02 * Math.abs(Math.sin(t * 2));
    const vx = v.x + (cur.kind === 'moth' ? Math.sin(t * 0.5) * 0.4 : 0), vz = v.z + (cur.kind === 'moth' ? Math.cos(t * 0.4) * 0.4 : 0);
    cur.g.position.set(vx, heightAt(vx, vz) + idle, vz);
    cur.g.rotation.y = cur.kind === 'moth' ? t * 0.5 : Math.atan2(-v.x, -v.z) + Math.sin(t * 0.3) * 0.5;
    const wl = cur.g.getObjectByName('wingL'), wr = cur.g.getObjectByName('wingR');
    if (wl) { wl.rotation.z = Math.sin(t * 22) * 0.7; wr.rotation.z = -Math.sin(t * 22) * 0.7; }
    return v;
  }
  return { update };
}
