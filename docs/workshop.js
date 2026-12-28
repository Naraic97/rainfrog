// The workshop (a little open-fronted shed with a bench and shelves, and a table for things people leave) and the radio on its crate.
// Drawn here, from what the always-on part says is on the bench and what the radio is doing. The frog cannot change this file.
import { PLACES } from './life.js?v=20261221zzzzzzzzzzzzn';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzn';
import { isBow } from './turns.js?v=20261221zzzzzzzzzzzzn';
import { buildModel } from './shapes.js?v=20261221zzzzzzzzzzzzn';
import { makeShedRoof } from './caferoof.js?v=20261221zzzzzzzzzzzzn';

const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const PALETTE = [0xb5533c, 0xd0a84a, 0x5a8c7b, 0x6f78b3, 0xa86fa0, 0x8f8f86, 0xc9784a, 0x4d6e4f];

// little music notes that drift up and sway, to show that a sound is playing
export function makeNotes(THREE, parent, n = 6, spread = 1) {
  const tex = ['♪', '♫'].map((ch) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.font = 'bold 50px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 5; g.strokeStyle = 'rgba(70,45,20,0.9)'; g.strokeText(ch, 32, 34); g.fillStyle = '#ffe9a8'; g.fillText(ch, 32, 34); const t = new THREE.CanvasTexture(c); return t; });
  const group = new THREE.Group(); parent.add(group);
  const notes = Array.from({ length: n }, (_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[i % 2], transparent: true, opacity: 0, depthWrite: false })); s.scale.set(0.3, 0.3, 1); group.add(s); return s; });
  return { group, update(t, level) {
    notes.forEach((s, i) => { const k = (t * 0.38 + i / notes.length) % 1; s.position.set(Math.sin(k * 7 + i * 2.1) * 0.28 * spread, k * 1.4, Math.cos(k * 5 + i) * 0.12 * spread); s.material.opacity = level * Math.sin(k * Math.PI) * 0.95; s.scale.setScalar(0.22 + level * 0.12); });
    group.visible = level > 0.01;
  } };
}

export function makeWorkshop(THREE, scene) {
  const std = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const wood = std(0x8a6a48), dark = std(0x5b432e), tin = std(0x9aa3a6, 0.5, { metalness: 0.4 });
  const out = (p, d) => { const r = Math.hypot(p.x, p.z) || 1; return { x: p.x + (p.x / r) * d, z: p.z + (p.z / r) * d, ox: p.x / r, oz: p.z / r }; };
  const box = (parent, w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent.add(m); return m; };

  // ---- the shed ----
  const o = out(PLACES.workshop, 2.1);
  const hut = new THREE.Group();
  hut.position.set(o.x, heightAt(o.x, o.z), o.z);
  hut.rotation.y = Math.atan2(-o.ox, -o.oz); // the open front faces the middle of the island
  scene.add(hut);
  box(hut, 2.8, 0.08, 2.2, dark, 0, 0.04, 0); // floor
  box(hut, 2.8, 1.7, 0.1, wood, 0, 0.9, -1.05); // back
  box(hut, 0.1, 1.7, 2.2, wood, -1.35, 0.9, 0); // sides
  box(hut, 0.1, 1.7, 2.2, wood, 1.35, 0.9, 0);
  for (const sx of [-1.35, 1.35]) box(hut, 0.12, 1.9, 0.12, dark, sx, 0.95, 1.05); // front posts
  makeShedRoof(THREE, hut, wood, dark); // shingles, like the cafe's. It clears away when it hides him or somebody looks in at the shelves
  // bench along the back, two shelves above it
  box(hut, 2.3, 0.1, 0.7, dark, 0, 0.82, -0.62);
  for (const sx of [-1, 1]) box(hut, 0.1, 0.78, 0.6, dark, sx * 1.05, 0.4, -0.62);
  const plank = std(0xa07c54); for (const y of [1.2, 1.55]) box(hut, 2.5, 0.05, 0.34, plank, 0, y, -0.86);
  // and one down each side, for when those are full
  for (const sx of [-1, 1]) for (const y of [0.86, 1.3]) box(hut, 0.3, 0.05, 1.3, plank, sx * 1.16, y, 0.1);
  // and lower down: a third one down each side, and two boards under the bench, the bottom one standing further out so that what is on it can be seen
  for (const sx of [-1, 1]) box(hut, 0.3, 0.05, 1.3, plank, sx * 1.16, 0.46, 0.1);
  for (const [y, d] of [[0.44, 0.5], [0.12, 0.84]]) box(hut, 1.98, 0.05, d, plank, 0, y, -0.67 + d / 2);
  // a few tools hung on the back wall, so it looks lived in
  box(hut, 0.06, 0.4, 0.04, tin, -0.9, 1.0, -0.98);
  box(hut, 0.24, 0.06, 0.04, tin, -0.9, 1.22, -0.98);
  const glow = new THREE.PointLight(0xffe2ae, 0, 5, 1.2); glow.position.set(0, 1.7, 0.9); hut.add(glow); // lit while somebody is looking in
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe7a8 }));
  lamp.position.set(0.9, 1.75, -0.5); hut.add(lamp);

  // the offering shrine: a low stone altar under a little roof, where what people leave for him appears
  const stoneM = std(0x8d8d84, 0.95), moss = std(0x5f7d4a, 1);
  const sp = out(PLACES.shrine, 0.9);
  const tableG = new THREE.Group();
  tableG.position.set(sp.x, heightAt(sp.x, sp.z), sp.z);
  tableG.rotation.y = Math.atan2(-sp.ox, -sp.oz);
  scene.add(tableG);
  box(tableG, 1.5, 0.18, 1.0, stoneM, 0, 0.09, 0);
  box(tableG, 1.2, 0.5, 0.7, stoneM, 0, 0.43, 0);
  box(tableG, 1.35, 0.1, 0.85, std(0xa3a399, 0.9), 0, 0.73, 0);
  for (const sx of [-0.62, 0.62]) box(tableG, 0.1, 1.15, 0.1, stoneM, sx, 1.3, -0.3);
  const shrineRoof = box(tableG, 1.6, 0.1, 0.9, std(0x6b5a48), 0, 1.92, -0.25); shrineRoof.rotation.x = 0.12;
  box(tableG, 1.5, 0.05, 0.3, moss, 0, 1.99, -0.45);
  const shrineGlow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe7a8 }));
  shrineGlow.position.set(0, 1.7, -0.3); tableG.add(shrineGlow);

  const spots = {
    bench: Array.from({ length: 12 }, (_, i) => ({ g: hut, x: -0.9 + (i % 6) * 0.36, y: 0.87, z: i < 6 ? -0.4 : -0.8 })),
    shelf: [...Array.from({ length: 16 }, (_, i) => ({ g: hut, x: -1.05 + (i % 8) * 0.3, y: i < 8 ? 1.225 : 1.575, z: -0.84 })), ...Array.from({ length: 20 }, (_, i) => ({ g: hut, x: (i % 2 ? 1 : -1) * 1.15, y: i < 10 ? 0.885 : 1.325, z: -0.4 + (Math.floor(i / 2) % 5) * 0.27 })),
      ...Array.from({ length: 10 }, (_, i) => ({ g: hut, x: (i % 2 ? 1 : -1) * 1.15, y: 0.485, z: -0.4 + Math.floor(i / 2) * 0.27 })), ...Array.from({ length: 11 }, (_, i) => ({ g: hut, x: -0.78 + (i % 6) * 0.31, y: i < 6 ? 0.465 : 0.145, z: i < 6 ? -0.32 : 0.02 }))], // one place for each thing there is room for (MAX_SHELF in worker/src/shelf.js)
    offered: Array.from({ length: 4 }, (_, i) => ({ g: tableG, x: -0.48 + i * 0.32, y: 0.78, z: 0.02 })),
  };
  const shown = new THREE.Group(); scene.add(shown);
  // things are the size they are: a stick is long wherever it lies, a seed is small, and a shelf only takes what will go on it
  const sizeOf = (it) => { const n = it.name || '', long = /\b(sticks?|branch(?:es)?|rods?|poles?|canes?|reeds?|withies|vines?|stems?|spear|bow)\b/i.test(n) && (isBow(it) || !/\b(small|short|split|drum)\b/i.test(n)), tiny = /\b(seeds?|pips?|beads?|berr(?:y|ies)|nuts?|feather|leaf|tooth|shell)\b/i.test(n); return it.where === 'shelf' ? (long ? 0.4 : tiny ? 0.2 : 0.29) : it.where === 'offered' ? (long ? 0.86 : tiny ? 0.24 : 0.5) : long ? 0.6 : tiny ? 0.2 : 0.36; };
  let sig = '';
  function setItems(items) {
    const s = items.map((i) => i.id + i.where + (i.pile || '') + (i.model ? (i.model.rope || i.model.pot || i.model.lump || i.model.bit ? JSON.stringify(i.model.rope || i.model.pot || i.model.lump || i.model.bit) : `m${(i.model.parts || []).length},${i.model.big || ''}${i.model.n || ''}${(i.model.parts || []).filter((p) => p.shape === 'chip').map((p) => p.size[0])}`) : '')).join('|');
    if (s === sig) return; sig = s;
    shown.clear();
    for (const g of [hut, tableG]) for (const c of [...g.children]) if (c.userData.item) g.remove(c);
    const used = { bench: 0, shelf: 0, offered: 0 }, piles = new Map(), size = new THREE.Box3();
    for (const it of items) {
      // things of the same kind lie one on another in one place (worker/src/piles.js says which)
      const pile = it.pile && it.where === 'shelf' ? piles.get(it.pile) : null, slot = pile ? pile.slot : spots[it.where] && spots[it.where][used[it.where]++];
      if (!slot) continue;
      if ((it.model && it.model.parts) || it.name) try {
        const mm = buildModel(THREE, it.model, sizeOf(it), it.name || '');
        mm.position.set(slot.x, slot.y, slot.z);
        if (it.pile && it.where === 'shelf') {
          const p = pile || { slot, n: 0, y: 0 }, high = size.setFromObject(mm).max.y - slot.y, side = p.n % 2 ? 1 : -1; piles.set(it.pile, p);
          mm.position.set(slot.x + side * 0.03, slot.y + p.y, slot.z + ((p.n % 3) - 1) * 0.025); p.n++; p.y = Math.min(0.2, p.y + high * 0.6);
        }
        mm.rotation.y = (hash(it.id) % 360) * 0.0174;
        mm.userData.item = it.id;
        slot.g.add(mm);
        continue;
      } catch { /* one bad drawing does not empty the shelves: it gets a plain shape instead */ }
      const h = hash(it.id + it.name);
      const col = PALETTE[h % PALETTE.length];
      const mat = std(col, 0.6, { metalness: h % 3 === 0 ? 0.4 : 0.05 });
      const kind = (h >>> 4) % 5, z = 0.1 + ((h >>> 8) % 10) / 100;
      const geo = kind === 0 ? new THREE.BoxGeometry(z * 1.6, z * 1.1, z * 1.2) : kind === 1 ? new THREE.CylinderGeometry(z * 0.6, z * 0.7, z * 1.5, 12) : kind === 2 ? new THREE.SphereGeometry(z * 0.75, 12, 10) : kind === 3 ? new THREE.TorusGeometry(z * 0.6, z * 0.2, 8, 16) : new THREE.ConeGeometry(z * 0.7, z * 1.5, 10);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(slot.x, slot.y + z * 0.7, slot.z);
      m.rotation.y = (h % 360) * 0.0174;
      if (kind === 3) m.rotation.x = Math.PI / 2;
      m.userData.item = it.id;
      slot.g.add(m);
    }
  }

  // ---- the radio on its crate ----
  const rp = out(PLACES.radio, 0.9);
  const rg = new THREE.Group();
  rg.position.set(rp.x, heightAt(rp.x, rp.z), rp.z);
  rg.rotation.y = Math.atan2(-rp.ox, -rp.oz);
  scene.add(rg);
  box(rg, 0.9, 0.55, 0.7, wood, 0, 0.28, 0);
  box(rg, 0.82, 0.04, 0.62, dark, 0, 0.57, 0);
  const body = box(rg, 0.62, 0.36, 0.26, std(0xc2693f, 0.55), 0, 0.77, 0);
  const grille = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), std(0x2d2118, 1)); grille.position.set(-0.14, 0.77, 0.135); rg.add(grille);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), new THREE.MeshBasicMaterial({ color: 0x6a5d3a })); dial.position.set(0.17, 0.82, 0.135); rg.add(dial);
  const needle = box(rg, 0.012, 0.07, 0.006, std(0xd33), 0.17, 0.82, 0.14);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.55, 5), tin); ant.position.set(0.22, 1.1, -0.05); ant.rotation.z = -0.35; rg.add(ant);
  // the antenna it builds at level 4: a taller mast with a crossbar
  const mast = new THREE.Group(); mast.visible = false; mast.position.set(0.42, 0.57, -0.2); rg.add(mast);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.9, 6), dark); pole.position.y = 0.95; mast.add(pole);
  for (const [y, w] of [[1.7, 0.7], [1.45, 0.5], [1.22, 0.34]]) box(mast, w, 0.02, 0.02, tin, 0, y, 0);
  const radioNotes = makeNotes(THREE, rg, 7, 1); radioNotes.group.position.set(0, 1.0, 0.25);
  const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 28), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0 })); r.position.set(0, 0.95, 0.15); rg.add(r); return r; });

  // what stands on the bench, the shelves and the shrine, where it is just now
  const W = new THREE.Vector3(), lying = () => [hut, tableG].flatMap((g) => g.children.filter((c) => c.userData.item).map((c) => { c.getWorldPosition(W); return { id: `item:${c.userData.item}`, x: W.x, y: W.y + 0.1, z: W.z, r: 0.17 }; }));
  // where to stand to see into it
  const front = { x: hut.position.x, y: hut.position.y + 1.85, z: hut.position.z, yaw: hut.rotation.y };
  return {
    lying, front, light(on, dt) { glow.intensity += ((on ? 5 : 0) - glow.intensity) * Math.min(1, dt * 3); },
    // state: { items, radioOn, radioLevel }
    update(t, state) {
      setItems(state.items || []);
      for (const g of [hut, tableG]) for (const c of g.children) if (c.userData.item) c.visible = !(state.busy || []).includes(c.userData.item); // not on its shelf while it is in his hands
      const lvl = state.radioLevel || 1;
      mast.visible = lvl >= 4;
      // the effects (notes, rings, glow) show only while Mizzle or Quill is actually using the radio
      const lvlOn = state.radioOn ? 1 : 0;
      radioNotes.update(t, lvlOn);
      dial.material.color.set(state.radioOn ? 0xffe08a : 0x6a5d3a);
      needle.position.x = 0.14 + 0.06 * Math.sin(t * 0.3 + (state.radioOn ? 1 : 0));
      body.position.y = 0.77 + (state.radioOn ? Math.sin(t * 22) * 0.0025 : 0);
      rings.forEach((r, i) => {
        const k = state.radioOn ? ((t * 0.7 + i / 3) % 1) : 1;
        r.material.opacity = state.radioOn ? (1 - k) * 0.75 : 0;
        r.scale.setScalar(0.6 + k * 3.4);
      });
      lamp.visible = true;
    },
  };
}
