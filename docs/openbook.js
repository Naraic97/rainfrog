// The book he has open on his lap: two pages of what he is really reading, a leaf that he turns when he comes to the foot of the right-hand one, and the pages he has
// read lying on his left, so the pile there grows as he gets further in. Drawing only. The frog cannot change this file.
import * as THREE from 'three';
import { pagesOf } from './readfx.js?v=20261221zzzzzzzzr';
const W = 0.6, H = 0.84, PILE = 0.13, TURN = 1300; // one page across and down, how thick all of it is, and how long a leaf takes to go over (ms)
const COVER = [[/camp-lore/i, 0x3f5a35], [/shelters, shacks/i, 0x6b4a2e], [/just so/i, 0x7a2f36]], OTHERS = [0x7a2f36, 0x2f4a6b, 0x4f3a63, 0x2f5f56, 0x7a5a2a];
export const coverOf = (title) => { const s = String(title || ''), own = COVER.find(([re]) => re.test(s)); return own ? own[1] : OTHERS[[...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % OTHERS.length]; };
// how high the two piles are when he is `far` per cent through: at the very start and the very end there is still a leaf or two on the thin side
export const piles = (far) => { const f = Math.max(0.04, Math.min(0.96, (Number(far) || 0) / 100)); return { left: PILE * f, right: PILE * (1 - f) }; };

function sheet() {
  const c = document.createElement('canvas'); c.width = 320; c.height = 448; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return { tex, write(p) {
    const g = c.getContext('2d'); g.fillStyle = '#f3ead3'; g.fillRect(0, 0, 320, 448); g.fillStyle = '#4a3d2c'; g.textBaseline = 'alphabetic';
    if (p) {
      g.textAlign = 'center'; g.font = 'italic 14px Georgia, serif'; g.fillText(p.head || '', 160, 34, 280); g.textAlign = 'left'; g.font = '15.5px Georgia, serif';
      p.lines.forEach((l, i) => g.fillText(l, 24, 66 + i * 25.5, 274));
    }
    tex.needsUpdate = true;
  } };
}

export function makeOpenBook() {
  const group = new THREE.Group(), lap = new THREE.Group(); group.add(lap);
  // the page lies the way he reads it: its top away from him, its right side at his right hand
  lap.matrixAutoUpdate = false; lap.matrix.makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
  const cover = new THREE.MeshStandardMaterial({ roughness: 0.85, color: 0x7a2f36 }), edge = new THREE.MeshStandardMaterial({ roughness: 1, color: 0xe2d5b4 });
  const paper = (s, side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ roughness: 1, map: s.tex, side });
  const L = sheet(), R = sheet(), up = sheet(), over = sheet();
  const half = (s, sh) => {
    const wing = new THREE.Group(); wing.rotation.y = -s * 0.13; lap.add(wing); // each side lifts a little from the spine
    const board = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, H + 0.06, 0.025), cover); board.position.set(s * (W + 0.04) / 2, 0, -0.0125); wing.add(board);
    const pile = new THREE.Mesh(new THREE.BoxGeometry(W, H, 1), edge); wing.add(pile);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(W, H), paper(sh)); wing.add(face);
    return { tall(h) { pile.scale.z = h; pile.position.set(s * W / 2, 0, h / 2); face.position.set(s * W / 2, 0, h + 0.003); } };
  };
  const left = half(-1, L), right = half(1, R);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.07, H + 0.06, 0.03), cover); spine.position.z = -0.01; lap.add(spine);
  const leaf = new THREE.Group(); lap.add(leaf); leaf.visible = false;
  const bend = (back) => { const g = new THREE.PlaneGeometry(W, H, 10, 1); g.translate(W / 2, 0, 0); if (back) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); } return g; };
  const front = new THREE.Mesh(bend(false), paper(up)), rear = new THREE.Mesh(bend(true), paper(over, THREE.BackSide)); leaf.add(front, rear);
  let book = null, shown = null, turnAt = 0, high = piles(0);
  const pile = (h) => { high = h; left.tall(h.left); right.tall(h.right); };
  pile(high);
  const lay = (s) => { L.write(s.left); R.write(s.right); };
  return {
    group,
    // which book is open, from what the server says he is reading
    open(b) { book = b || null; cover.color.setHex(coverOf(b && b.title)); },
    // now: the clock on the wall (ms). Gives how far over a leaf is, 0 to 1, or null when none is being turned
    update(now) {
      if (!book) return null;
      const s = pagesOf(book, now), key = `${book.title}|${book.at}|${s.spread}`;
      if (!shown || shown.title !== book.title) { shown = { key, title: book.title, s }; lay(s); pile(piles(s.far)); leaf.visible = false; turnAt = 0; }
      else if (shown.key !== key && !turnAt) { // the new right-hand page is under the leaf as it lifts, and the new left-hand one is on the back of it
        up.write(shown.s.right); over.write(s.left); R.write(s.right); turnAt = now; shown = { key, title: book.title, s }; leaf.visible = true;
      }
      if (!turnAt) return null;
      const u = (now - turnAt) / TURN;
      if (u >= 1 || u < 0) { turnAt = 0; leaf.visible = false; lay(shown.s); pile(piles(shown.s.far)); return null; }
      const e = u * u * (3 - 2 * u), a = 0.13 + e * (Math.PI - 0.26), curl = Math.sin(Math.PI * u) * 0.9; // the free edge goes first, and the rest of the leaf follows it
      leaf.position.z = high.right + (high.left - high.right) * e + 0.006;
      const xs = [0], zs = [0]; for (let j = 0; j < 10; j++) { const v = a + curl * (j / 9 - 0.5); xs.push(xs[j] + Math.cos(v) * W / 10); zs.push(zs[j] + Math.sin(v) * W / 10); }
      for (const m of [front, rear]) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, xs[i % 11]); p.setZ(i, zs[i % 11]); } p.needsUpdate = true; m.geometry.computeVertexNormals(); }
      return u;
    },
  };
}
