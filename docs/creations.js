// Little things the frog has made. They arrive as plain data from the always-on part
// ({ id, kind, name, x, z, at }), and this file draws them. Nothing the frog says can add code here.
import { canLay, laidOut } from './bedding.js?v=20261221zzzzzzzzzzzzt';
import * as THREE from 'three';
import { HOME, PLACES } from './life.js?v=20261221zzzzzzzzzzzzt';
import { settleIn } from './home.js?v=20261221zzzzzzzzzzzzt';
import { heightAt } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { standAt } from './stance.js?v=20261221zzzzzzzzzzzzt';
import { shelved } from './covers.js?v=20261221zzzzzzzzzzzzt';
import { settle, found, follow, isLow, isStiff, drape, liftOf } from './resting.js?v=20261221zzzzzzzzzzzzt';
import { pictureSlab, pictureFlat, artSig } from './art.js?v=20261221zzzzzzzzzzzzt';
import { plantParts, plantMaterial, kindFor } from './plants.js?v=20261221zzzzzzzzzzzzt';
import { growth } from './growth.js?v=20261221zzzzzzzzzzzzt';
import * as shapesMod from './shapes.js?v=pocket2';
import { stoneEdge, boulder, isNamed } from './handmade.js?v=20261221zzzzzzzzzzzzt';
import { isBow } from './turns.js?v=20261221zzzzzzzzzzzzt';
import { cleanModel, buildModel } from './shapes.js?v=pocket2';
import { layOver } from './overlay.js?v=20261221zzzzzzzzzzzzt';
import { buildWillow, willowGrowth, willowStep, swayWillow } from './willow.js?v=20261221zzzzzzzzzzzzt';
import { air } from './breeze.js?v=20261221zzzzzzzzzzzzt';
// looked up by name so an older cached shapes.js cannot break the page
const structure = (model, name) => { const f = shapesMod.buildStructure, c = shapesMod.cleanBuilding; return f && c ? f(THREE, c(model), name || '') : null; };

const std = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const PALETTE = [0xe86f7c, 0xf2c14e, 0xf2f0e6, 0xa98be0, 0x6fb7e8, 0xf29a5a];
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); return m; };

const EDGE = /\b(rim|kerb|edging|edge|border|ring of (?:flat )?stones|stone ring)\b/i;
const BUILD = {
  // something the frog invented: a little model made of simple shapes, designed when it was made (a plain stone until the design arrives)
  own(c) {
    const g = new THREE.Group();
    // stones he set round the edge of the puddle go round the edge of the puddle
    if (EDGE.test(c.name || '') && Math.hypot(c.x - PLACES.puddle.x, c.z - PLACES.puddle.z) < 2.6 && !(c.up || c.y)) { const P = PLACES.puddle, e = stoneEdge(THREE, P, 1.72, 1.42, Math.atan2(c.z - P.z, c.x - P.x), 3.7, heightAt); e.position.set(-c.x, -heightAt(c.x, c.z), -c.z); g.add(e); g.userData.fixed = true; g.userData.designed = !!c.model; return g; }
    const model = cleanModel(c.model);
    if (model || c.name) { g.add(buildModel(THREE, model, c.oven ? 1.55 : 0.9, `${c.name || ''}`)); g.userData.designed = !!model || isNamed(c.name); return g; }
    g.add(mesh(boulder(THREE, 0.24), std(0x9a9a8c), 0, 0.18, 0));
    return g;
  },
  // a structure he is building: ground markers until the first parts arrive, then the parts themselves at real size
  build(c) {
    const g = new THREE.Group();
    const parts = c.model && c.model.parts && c.model.parts.length ? structure(c.model, c.name) : null;
    if (parts) { g.add(parts); g.userData.stage = c.stage || 0; return g; }
    for (const [x, z] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) g.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 6), std(0xa9743f), x, 0.25, z));
    const ring = mesh(new THREE.TorusGeometry(1.05, 0.015, 4, 4), std(0xd9c5a0), 0, 0.03, 0);
    ring.rotation.set(Math.PI / 2, 0, Math.PI / 4);
    g.add(ring);
    g.userData.stage = 0;
    return g;
  },
  flower(c) {
    const g = new THREE.Group(), h = hash(c.id), parts = plantParts(kindFor(c.name, c.species, h), h > 0.5 ? 1 : 0), mat = plantMaterial();
    g.add(new THREE.Mesh(parts.green, mat), new THREE.Mesh(parts.bloom, mat)); g.children.forEach((x) => x.scale.setScalar(1.35));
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
    if (c.species === 'willow') { const w = new THREE.Group(); w.add(buildWillow(c.id, willowGrowth(c))); w.userData.willow = willowStep(c); return w; }
    const g = new THREE.Group();
    g.name = 'plant';
    const h = hash(c.id), kind = kindFor(c.name, c.species, h), parts = plantParts(kind, h > 0.5 ? 1 : 0), mat = plantMaterial();
    const green = new THREE.Mesh(parts.green, mat), bloom = new THREE.Mesh(parts.bloom, mat);
    green.name = 'green'; bloom.name = 'bloom'; g.userData.full = { hemp: 1.7, elder: 1.75, apple: 2.1, hop: 1.5, barley: 1.45, flax: 1.5, greypoppy: 1.5 }[kind] || 1.9;
    // the first days: a pat of turned earth, and then two small seed leaves
    const bed = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 6, 0, 6.3, 0, 1.57), new THREE.MeshStandardMaterial({ color: 0x5a4330, roughness: 1 })); bed.scale.y = 0.32; bed.name = 'bed'; const seed = new THREE.Group(); seed.name = 'seedling'; const sm = new THREE.MeshStandardMaterial({ color: 0x93c95a, roughness: 0.6 }); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.13, 6), sm); st.position.y = 0.065; seed.add(st); for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 6), sm); l.scale.set(1.25, 0.22, 0.8); l.position.set(s * 0.045, 0.135, 0); l.rotation.z = s * 0.35; seed.add(l); } g.add(bed, seed);
    g.add(green, bloom);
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
  // ---- the bigger buildings it earns ----
  hut() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.8, 18), std(0xd9c5a0), 0, 0.4, 0));
    const roof = mesh(new THREE.ConeGeometry(1.15, 0.85, 18), std(0x9b5b4a), 0, 1.2, 0);
    g.add(roof);
    const door = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14, 1, false, 0, Math.PI), std(0x4a3426), 0, 0.3, 0.93);
    door.rotation.set(Math.PI / 2, 0, 0); door.scale.set(1, 1, 1.5);
    g.add(door);
    g.add(mesh(new THREE.BoxGeometry(0.42, 0.3, 0.06), std(0x4a3426), 0, 0.2, 0.92));
    const win = mesh(new THREE.BoxGeometry(0.22, 0.22, 0.05), new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc866, emissiveIntensity: 0.3 }), 0.55, 0.55, 0.72);
    win.name = 'glow'; win.rotation.y = 0.6;
    g.add(win);
    g.add(mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.5, 8), std(0x8a6a58), 0.45, 1.4, -0.2));
    return g;
  },
  garden() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(2.1, 0.04, 1.8), std(0x6a5340, 1), 0, 0.02, 0));
    const leafCols = [0x5c8a47, 0x7cb25a, 0x4e7a3c];
    for (let r = 0; r < 3; r++) {
      g.add(mesh(new THREE.BoxGeometry(1.8, 0.14, 0.38), std(0x7b6350, 1), 0, 0.09, -0.6 + r * 0.6));
      for (let k = 0; k < 6; k++) {
        const lf = mesh(new THREE.SphereGeometry(0.13 + (k % 2) * 0.03, 8, 6), std(leafCols[(r + k) % 3]), -0.75 + k * 0.3, 0.26, -0.6 + r * 0.6);
        lf.scale.y = 0.8;
        g.add(lf);
        if ((k + r) % 4 === 0) g.add(mesh(new THREE.SphereGeometry(0.05, 6, 5), std([0xf2a0c0, 0xf6d45c, 0xf08a5d][r]), -0.75 + k * 0.3, 0.4, -0.6 + r * 0.6));
      }
    }
    for (const [x, z] of [[-1.1, -0.95], [1.1, -0.95], [-1.1, 0.95], [1.1, 0.95]]) g.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 6), std(0x8a6f4a), x, 0.25, z));
    for (const z of [-0.95, 0.95]) g.add(mesh(new THREE.BoxGeometry(2.2, 0.04, 0.04), std(0x8a6f4a), 0, 0.4, z));
    return g;
  },
  library() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.7, 1.1, 1.3), std(0xcdbb9c), 0, 0.55, 0));
    const roof = mesh(new THREE.ConeGeometry(1.35, 0.7, 4), std(0x4a6a8a), 0, 1.45, 0);
    roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, 0.8);
    g.add(roof);
    g.add(mesh(new THREE.BoxGeometry(0.4, 0.75, 0.06), std(0x5a3d2e), -0.45, 0.38, 0.67));
    const win = new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc866, emissiveIntensity: 0.3 });
    const w = mesh(new THREE.BoxGeometry(0.5, 0.4, 0.05), win, 0.3, 0.62, 0.67); w.name = 'glow'; g.add(w);
    const cols = [0xb5483a, 0x3a6ea5, 0x4f8f5a, 0xd6a74f, 0x7a4f9a];
    cols.forEach((c, i) => g.add(mesh(new THREE.BoxGeometry(0.08, 0.2 + (i % 2) * 0.05, 0.13), std(c), 0.12 + i * 0.09, 0.5, 0.68)));
    // a stack of books by the door
    cols.slice(0, 3).forEach((c, i) => g.add(mesh(new THREE.BoxGeometry(0.34 - i * 0.04, 0.07, 0.24), std(c), 0.95, 0.04 + i * 0.075, 0.55)));
    const cv = document.createElement('canvas'); cv.width = 192; cv.height = 48;
    const x = cv.getContext('2d'); x.fillStyle = '#35475a'; x.fillRect(0, 0, 192, 48); x.fillStyle = '#f0e8d4'; x.font = 'bold 28px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LIBRARY', 96, 26);
    g.add(mesh(new THREE.PlaneGeometry(0.9, 0.225), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }), 0, 1.0, 0.67));
    return g;
  },
  workshop() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.7, 1.0, 1.3), std(0x8f8068), 0, 0.5, 0));
    const roof = mesh(new THREE.BoxGeometry(1.95, 0.08, 1.6), std(0x5b6670), 0, 1.12, 0);
    roof.rotation.z = 0.12;
    g.add(roof);
    g.add(mesh(new THREE.BoxGeometry(0.6, 0.7, 0.06), std(0x3d4a54), -0.35, 0.35, 0.67));
    const win = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, emissive: 0x6fb8ff, emissiveIntensity: 0.3 });
    const w = mesh(new THREE.BoxGeometry(0.4, 0.34, 0.05), win, 0.5, 0.62, 0.67); w.name = 'glow'; g.add(w);
    // a gear that turns on the side
    const gear = new THREE.Group(); gear.name = 'spin'; gear.position.set(0.95, 0.7, 0);
    gear.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 14), std(0xb08a4a, 0.5, { metalness: 0.5 })));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const t = mesh(new THREE.BoxGeometry(0.07, 0.06, 0.07), std(0xb08a4a, 0.5, { metalness: 0.5 }), Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24); gear.add(t); }
    gear.rotation.z = Math.PI / 2;
    g.add(gear);
    g.add(mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.5, 8), std(0x555555), -0.6, 1.3, -0.3));
    // a workbench outside
    g.add(mesh(new THREE.BoxGeometry(0.8, 0.05, 0.34), std(0x7a5b44), -0.1, 0.4, 1.0));
    for (const x of [-0.45, 0.25]) g.add(mesh(new THREE.BoxGeometry(0.05, 0.4, 0.3), std(0x5a3d2e), x, 0.2, 1.0));
    const cv = document.createElement('canvas'); cv.width = 192; cv.height = 48;
    const x = cv.getContext('2d'); x.fillStyle = '#3a3f44'; x.fillRect(0, 0, 192, 48); x.fillStyle = '#f0e8d4'; x.font = 'bold 22px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('WORKSHOP', 96, 26);
    g.add(mesh(new THREE.PlaneGeometry(0.9, 0.225), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }), 0, 0.95, 0.67));
    return g;
  },
  observatory() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.8, 0.9, 0.9, 20), std(0xe6e3dc), 0, 0.45, 0));
    const dome = new THREE.Group(); dome.name = 'dome';
    dome.add(mesh(new THREE.SphereGeometry(0.82, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0xc8ced6, 0.35, { metalness: 0.4 }), 0, 0.9, 0));
    const slit = mesh(new THREE.BoxGeometry(0.2, 0.7, 0.9), std(0x1d2430), 0, 1.25, 0.45); slit.rotation.x = -0.9;
    dome.add(slit);
    const tube = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 10), std(0xb08a4a, 0.4, { metalness: 0.5 }), 0, 1.35, 0.3); tube.rotation.x = -0.85;
    dome.add(tube);
    g.add(dome);
    g.add(mesh(new THREE.BoxGeometry(0.34, 0.6, 0.06), std(0x4a3426), 0, 0.3, 0.9));
    const win = mesh(new THREE.BoxGeometry(0.14, 0.14, 0.05), new THREE.MeshStandardMaterial({ color: 0xffe9a8, emissive: 0xffc866, emissiveIntensity: 0.3 }), 0.4, 0.55, 0.82); win.name = 'glow'; win.rotation.y = 0.5; g.add(win);
    return g;
  },
};

function buildMirrorStand() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.06, 20), std(0x8a6f4a), 0, 0.03, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 8), std(0xc9a24a, 0.4, { metalness: 0.5 }), 0, 0.3, 0));
  // The glass only reflects on its front; seen from the back it needs a physical backing.
  const head = new THREE.Group();
  const back = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.036, 36), std(0x9b793e, 0.65, { metalness: 0.25 }), 0, 0, -0.024);
  back.rotation.x = Math.PI / 2;
  const face = mesh(new THREE.CircleGeometry(0.3, 36), new THREE.MeshBasicMaterial({ color: 0xc3d2d5 }), 0, 0, 0.009);
  const ring = mesh(new THREE.TorusGeometry(0.3, 0.035, 10, 36), std(0xc9a24a, 0.4, { metalness: 0.5 }), 0, 0, 0);
  head.add(back, face, ring);
  head.position.y = 0.74; head.rotation.x = -0.18;
  g.add(head);
  const w = new THREE.Group(); w.userData = { face, glass: [head] };
  w.add(g);
  return w;
}

const WILT = new THREE.Color(0x8a7440);
// colour he has put on a thing: over whatever it is made of, and thinner as the rain and the light take it. What lies inside a pot is not painted with it
const paintKey = (o) => (o && o.painted ? `${o.painted.c}${Math.round(o.painted.a * 6)}` : '');
function coloured(g, P) {
  if (!P || !/^#[0-9a-f]{6}$/i.test(P.c || '')) return g; const c = new THREE.Color(P.c), k = Math.min(0.92, Math.max(0, Number(P.a) || 0) * 0.92);
  // many things carry their colour point by point (a wall stone by stone): there the paint goes over each point, and only its light and dark still shows through
  const over = (at, base) => { const n = at.clone(), q = new THREE.Color(), light = (i) => (at.getX(i) + at.getY(i) + at.getZ(i)) / 3; let mean = 0; for (let i = 0; i < at.count; i++) mean += light(i) / at.count; for (let i = 0; i < at.count; i++) { const f = Math.min(1.15, 0.7 + 0.3 * light(i) / (mean || 1)); q.setRGB(at.getX(i), at.getY(i), at.getZ(i)).multiply(base).lerp(new THREE.Color(c.r * f, c.g * f, c.b * f), k); n.setXYZ(i, q.r, q.g, q.b); } return n; };
  g.traverse((x) => {
    if (!x.isMesh || !x.material) return; const first = Array.isArray(x.material) ? x.material[0] : x.material, points = !Array.isArray(x.material) && !!first.color && !(first.transparent && first.opacity < 1), each = points && x.isInstancedMesh && !!x.instanceColor, by = points && !each && first.vertexColors && !!x.geometry.attributes.color;
    if (each) x.instanceColor = over(x.instanceColor, first.color); else if (by) { x.geometry = x.geometry.clone(); x.geometry.setAttribute('color', over(x.geometry.attributes.color, first.color)); }
    const one = (m) => { if (!m.color || m.transparent && m.opacity < 1) return m; const n = m.clone(); if (each || by) n.color.set(0xffffff); else n.color.lerp(c, k); if ('roughness' in n) n.roughness = P.lime ? 0.95 : Math.max(0.7, n.roughness); if (n.emissive && k > 0.4 && !P.lime) n.metalness = 0; return n; };
    x.material = Array.isArray(x.material) ? x.material.map(one) : one(x.material);
  });
  return g;
}

const CROP_RIPE = { barley: 100, flax: 88, elder: 190, apple: 330, hop: 150, hemp: 36, greypoppy: 70 }; // good hours until each is ripe (worker/src/crops.js)
const LOOK = { clay: 0xa8694a, mud: 0x5d4a38, hide: 0xcdb48c, leather: 0x7a5236, fibre: 0x6f8f4c, withy: 0x8a8f50, wood: 0x8a6a45, seed: 0xb79a62, stone: 0x92928a, grass: 0x8fae5c, moss: 0x5c8a47, food: 0x7b3b5a, feather: 0xe9e4d6, flower: 0x8bb06a, cord: 0xcdbb8c };
// a small thing nobody has drawn yet lies there as a plain lump of its own colour
export function lumpOf(o) { const g = new THREE.Group(), b = mesh(new THREE.DodecahedronGeometry(0.15, 1), std(LOOK[o.kind] || 0x9a8f78), 0, 0.07, 0); b.scale.set(1.2, 0.5, 0.9); g.add(b); return g; }
export function makeCreations(scene) {
  const items = new Map();
  let mirror = null;
  // while he holds it up it is not on its stand
  function mirrorTaken(held) { if (!mirror) return null; for (const q of mirror.userData.glass) q.visible = !held; return held || !mirror.visible ? null : mirror; }
  function setMirror(on, x, z) {
    if (on && !mirror) { mirror = buildMirrorStand(); const r = Math.hypot(x, z) || 1; x += (x / r) * 1.05; z += (z / r) * 1.05; /* he stands in front of it, not in it */ mirror.position.set(x, heightAt(x, z), z); mirror.rotation.y = Math.atan2(-x, -z); scene.add(mirror); }
    if (mirror) mirror.visible = !!on;
  }

  function sync(list) {
    const ids = new Set();
    holds = new Map((Array.isArray(list) ? list : []).filter((c) => c && c.pile).map((c) => [c.id, c.pile]));
    for (const c of Array.isArray(list) ? list : []) {
      if (!c || !BUILD[c.kind] || !Number.isFinite(c.x) || !Number.isFinite(c.z)) continue;
      ids.add(c.id);
      // a design that was recoloured or redrawn since last time (grey clay turned to clay, say) is built again
      const msig = c.kind === 'own' && c.model && c.model.parts ? c.model.parts.map((q) => `${q.color || ''}${q.mat || ''}${(q.size || [])[0]}${(q.pos || [])[1]}`).join('') + `|${c.x},${c.z},${c.up || 0}|${c.clay ? `${Math.round((c.clay.slump || 0) * 4)},${c.clay.wet > 42},${!!c.clay.cracked},${!!c.cover}` : ''}|${c.thatch ? c.coated : ''}` : '';
      if (items.has(c.id) && c.kind === 'own' && c.model && items.get(c.id).msig !== msig) { scene.remove(items.get(c.id).g); items.delete(c.id); }
      if (items.has(c.id) && c.kind === 'own' && c.model && !items.get(c.id).designed) { scene.remove(items.get(c.id).g); items.delete(c.id); }
      if (items.has(c.id) && items.get(c.id).paint !== paintKey(c)) { scene.remove(items.get(c.id).g); items.delete(c.id); }
      // a structure that has grown since last time is drawn again from its parts
      if (items.has(c.id) && c.kind === 'build' && ((c.stage || 0) !== items.get(c.id).stage || (c.coated || '') !== items.get(c.id).coated || (Number.isFinite(c.yaw) && Math.hypot(items.get(c.id).g.position.x - c.x, items.get(c.id).g.position.z - c.z) > 0.3))) { scene.remove(items.get(c.id).g); items.delete(c.id); }
      // a willow is drawn again each time it has grown a little
      if (items.has(c.id) && c.species === 'willow' && items.get(c.id).willow !== willowStep(c)) { const it = items.get(c.id); it.g.clear(); it.g.add(buildWillow(c.id, willowGrowth(c))); it.willow = willowStep(c); }
      if (items.has(c.id)) { items.get(c.id).cond = c.cond; items.get(c.id).grown = c.grown; if (Number(c.at) > items.get(c.id).at + 15000) { items.get(c.id).at = Number(c.at); items.get(c.id).madeAt = Number(c.madeAt) || Number(c.at); } items.get(c.id).dis = Number(c.dismantleAt) || 0; items.get(c.id).watered = Number(c.watered) || items.get(c.id).watered; continue; }
      const g = BUILD[c.kind](c);
      if (c.thatch) layOver(THREE, g, c.thatch, hash(c.id));
      if (c.clay) weathered(g, c);
      if (c.painted) coloured(g, c.painted);
      if (Number.isFinite(c.yaw) && c.kind === 'build') g.scale.multiplyScalar(1.65); // what stands by his door is the size of his door
      const room = Math.hypot(c.x - HOME.x, c.z - HOME.z) < HOME.r;
      g.position.set(c.x, room ? heightAt(HOME.x, HOME.z) + HOME.lift + (Number(c.y) || 0.04) : standAt(c.x, c.z) + liftOf(c), c.z);
      g.rotation.y = Number.isFinite(c.yaw) ? c.yaw : liftOf(c) ? Math.atan2(-c.x, -c.z) : room ? Math.atan2(HOME.x - c.x, HOME.z - c.z) : hash(c.id + 'r') * Math.PI * 2; if (g.userData.fixed) g.rotation.y = 0;
      if (!room && !liftOf(c) && !g.userData.fixed && !['plant', 'flower', 'mushroom'].includes(c.kind)) (c.kind === 'own' || c.kind === 'cairn' || c.kind === 'mound' ? settle : c.kind === 'build' && isLow(THREE, g) ? follow : found)(THREE, g, c.x, c.z, g.rotation.y, c.kind === 'own' && isStiff(c.name));
      g.visible = false;
      scene.add(g);
      items.set(c.id, { paint: paintKey(c), cond: c.cond, species: c.species, grown: c.grown, willow: g.userData.willow, dis: Number(c.dismantleAt) || 0, firstColor: c.model && c.model.parts && c.model.parts.length ? (c.model.parts.find((q) => q.mat === 'clay' || q.mat === 'mud') || c.model.parts[0]).color : null, msig, designed: !!g.userData.designed, stage: g.userData.stage || 0, coated: c.coated || '', g, at: Number(c.at) || 0, madeAt: Number(c.madeAt) || Number(c.at) || 0, watered: Number(c.watered) || 0, kind: c.kind });
    }
    for (const [id, it] of items) if (!ids.has(id)) { scene.remove(it.g); items.delete(id); }
    tidyHome();
  }
  // what stands in his home keeps off the walls and off what stands next to it
  let holds = new Map();
  const tidyHome = () => { for (const [id, i] of items) i.g.userData.pile = holds.get(id); settleIn(THREE, [...[...items.values()].map((i) => i.g), ...[...small.values()].filter((s) => !s.laid).map((s) => s.g)]); };

  const BUILD_MS = 14000;
  const ease = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
  function buildUp(it, p, t) {
    const g = it.g;
    g.visible = true; g.scale.setScalar(1); it.building = true; it.built = true;
    const model = g.userData.designed ? g.children.find((c) => c.children && c.children.length) : null;
    if (!model) { g.scale.setScalar(0.3 + 0.7 * ease(p)); g.scale.y *= 1 + Math.sin(t * 9) * 0.04 * (1 - p); return; }
    const parts = model.children[0] && model.children[0].children ? model.children[0].children : model.children;
    if (!it.ps) it.ps = parts.map((c) => c.scale.clone());
    if (!it.lump) {
      const first = (it.firstColor || '#b5714a');
      it.lump = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 8), new THREE.MeshStandardMaterial({ color: first, roughness: 0.9 }));
      it.lump.position.y = 0.16; g.add(it.lump);
    }
    const pressed = 0.5 + 0.5 * Math.sin(t * 9);
    it.lump.visible = p < 0.5;
    const shrink = Math.max(0, Math.min(1, (0.5 - p) / 0.2));
    it.lump.scale.set((1 + 0.22 * pressed) * (0.6 + 0.4 * ease(p / 0.2)) * shrink, (1 - 0.28 * pressed) * (0.6 + 0.4 * ease(p / 0.2)) * shrink, (1 + 0.22 * pressed) * (0.6 + 0.4 * ease(p / 0.2)) * shrink);
    const n = parts.length;
    parts.forEach((c, i) => {
      const a = ease((p - (0.22 + 0.7 * i / n)) / (1.4 / n * 0.7 + 0.05));
      c.visible = a > 0.001;
      c.scale.copy(it.ps[i]).multiplyScalar(Math.max(0.001, a));
    });
  }
  function endBuild(it) {
    it.building = false;
    if (it.lump) it.lump.visible = false;
    const model = it.g.userData.designed ? it.g.children.find((c) => c.children && c.children.length) : null;
    if (model && it.ps) { const parts = model.children[0] && model.children[0].children ? model.children[0].children : model.children; parts.forEach((c, i) => { c.visible = true; c.scale.copy(it.ps[i]); }); }
    it.g.scale.setScalar(it.g.userData.fit || 1);
  }

  // it pops in with a little overshoot when the frog gets there; lanterns glow once it is dark
  function update(now, t, daylight) {
    for (const it of items.values()) {
      if (it.wait) { it.g.visible = false; continue; }
      // being taken apart: the build-up played backwards, ending as the lump of what it was made of
      if (it.dis) {
        if (now >= it.dis) { it.g.visible = false; continue; }
        if (now >= it.dis - BUILD_MS) { buildUp(it, 1 - (now - (it.dis - BUILD_MS)) / BUILD_MS, t); continue; }
      }
      // while he works at it, it grows in front of you: a lump first, then the parts one by one
      if (it.kind !== 'plant' && it.at - it.madeAt <= 150000 && now >= it.at - BUILD_MS && now < it.at) { buildUp(it, (now - (it.at - BUILD_MS)) / BUILD_MS, t); continue; }
      if (it.building) endBuild(it);
      const u = (now - it.at) / 1600;
      it.g.visible = u > 0;
      if (u <= 0) continue;
      const k = Math.min(1, u);
      if (it.built) it.g.scale.setScalar(it.g.userData.fit || 1);
      else it.g.scale.setScalar((it.g.userData.fit || 1) * (k < 1 ? 1 + Math.sin(k * Math.PI) * 0.25 * (1 - k) + (k - 1) : 1));
      const glow = it.g.getObjectByName('glow');
      if (glow) glow.material.emissiveIntensity = 0.3 + (1 - daylight) * 1.6;
      if (it.willow !== undefined) {
        swayWillow(it.g, t, 0.15 + 3.4 * air.s);
        const bad = it.cond === 'dead' ? 1 : it.cond === 'wilting' ? 0.5 : 0;
        if (it.bad !== bad) { it.bad = bad; it.g.traverse((o) => { if (o.material && o.material.color) { if (o.material.userData.base === undefined) o.material.userData.base = o.material.color.getHex(); o.material.color.setHex(o.material.userData.base).lerp(WILT, bad * 0.8); } }); }
      } else if (it.kind === 'plant') {
        // a finger-high seedling to full size over two days, flowers from the second day
        const age = (now - it.madeAt) / 3600000, ripe = CROP_RIPE[it.species], h = it.g.userData.full * (0.16 + 0.84 * (ripe ? Math.min(1, ((it.grown || 0) / ripe) * 1.25) : Math.min(1, age / 48)));
        const green = it.g.getObjectByName('green'), bloom = it.g.getObjectByName('bloom');
        const wide = h * (0.7 + 0.3 * Math.min(1, age / 30)); // slender while young
        green.scale.set(wide, h, wide); bloom.scale.set(wide, h, wide);
        { const G = growth({ species: it.species, grown: it.grown, madeAt: it.madeAt }, now), seed = it.g.getObjectByName('seedling'), bed = it.g.getObjectByName('bed'); green.visible = !G.sprout; if (seed) { seed.visible = G.sprout && G.up; seed.scale.setScalar(0.7 + 0.6 * Math.min(1, G.share * 6)); } if (bed) bed.visible = G.n <= 3; }
        bloom.visible = ripe ? (it.grown || 0) / ripe > (it.species === 'elder' || it.species === 'apple' ? 0.92 : 0.5) : age > 40;
        // thirsty plants droop and brown; a dead one lies over, dry and brown
        const dry = (now - (it.watered || it.madeAt)) / 3600000;
        const wilt = Math.min(1, Math.max(0, (dry - 30) / 20));
        const dead = dry > 50;
        it.g.rotation.z = wilt * (dead ? 0.9 : 0.45) + (wilt > 0 ? Math.sin(t * 0.9) * 0.02 : 0);
        const tint = (m) => { if (m && m.color) { if (m.userData.base === undefined) m.userData.base = m.color.getHex(); m.color.setHex(m.userData.base).lerp(WILT, wilt); } };
        tint(green.material);
        if (dead) bloom.visible = false;
      }
      const sway = it.g.getObjectByName('sway');
      if (sway) sway.rotation.z = Math.sin(t * 1.3) * (0.015 + 0.3 * air.s) + 0.12 * air.s;
      const spin = it.g.getObjectByName('spin');
      if (spin) spin.rotation.x = t * 0.9;
      const dome = it.g.getObjectByName('dome');
      if (dome) dome.rotation.y = Math.sin(t * 0.12) * 1.2;
    }
  }
  // ---- small things: what he has left lying about, and what he has just been working with ----
  // wet things look darker and shinier, dry clay pales, a slumped thing sags, a rotten one browns
  const small = new Map(), artById = new Map(), onGround = new Map();
  // his pictures: those on things are drawn on the thing, those on the ground lie on the ground until the rain has them
  function syncArt(list) {
    artById.clear(); for (const a of list || []) artById.set(a.id, a);
    const live = (list || []).filter((a) => a.on === 'ground' && !a.gone && Number.isFinite(a.x));
    for (const [id, x] of onGround) if (!live.some((a) => a.id === id && artSig(a) === x.s)) { scene.remove(x.g); onGround.delete(id); }
    for (const a of live) if (!onGround.has(a.id)) { const g = pictureFlat(THREE, a, 1.9); g.rotation.set(-Math.PI / 2, 0, hash(a.id) * 0.8 - 0.4); g.position.set(a.x, 0, a.z); drape(THREE, g, 0.035); scene.add(g); onGround.set(a.id, { g, s: artSig(a) }); }
  }
  // raw clay that has been out in the rain: darker and shining, then sagging, then only a heap
  function weathered(g, c) {
    const s = c.clay.slump || 0, damp = c.clay.wet > 42;
    if (damp) g.traverse((x) => { if (!x.isMesh || !x.material || !x.material.color) return; x.material = x.material.clone(); x.material.color.multiplyScalar(0.72); x.material.roughness = 0.32; });
    if (s > 0.12) { const inner = new THREE.Group(), h = s >= 3 ? 0.24 : 1 - 0.2 * s; while (g.children.length) inner.add(g.children[0]); inner.scale.set(1 + 0.12 * s, h, 1 + 0.12 * s); inner.rotation.set(0.05 * s, 0, s >= 3 ? 0 : 0.07 * s); g.add(inner); }
    if (c.cover) { const b = new THREE.Box3().setFromObject(g), top = b.max.y - (g.position.y || 0), w = Math.max(0.5, (b.max.x - b.min.x) * 1.15), m = mesh(new THREE.CylinderGeometry(w * 0.5, w * 0.58, 0.05, 7), std(/slate|slab|stone/i.test(c.cover.name) ? 0x5d6168 : /leaf|leaves|reed|grass/i.test(c.cover.name) ? 0x8f8a4f : 0x7a5b40), 0, top + 0.03, 0); m.rotation.z = 0.06; g.add(m); }
  }
  function smallThing(o) {
    const model = cleanModel(o.model), art = o.art && artById.get(o.art);
    let g;
    if (art) return pictureSlab(THREE, art);
    if (model || o.name) g = buildModel(THREE, model, isBow(o) ? 1.2 : model && model.wide ? model.wide : model && model.bit && model.bit.as === 'trap' ? 0.95 : /\b(?:pinch|crumbs) of\b.*\b(?:ash|charcoal)$/i.test(o.name || '') ? 0.22 : /\bsmall piece of charcoal$/i.test(o.name || '') ? 0.3 : /\bhandful of\b.*\bash$/i.test(o.name || '') ? 0.4 : /\b(seeds?|pips?)\b/i.test(o.name || '') || o.kind === 'seed' ? 0.2 : /\blow heap of\b.*\bclay$/i.test(o.name || '') ? 1 : /\b(shelter|roof)\b/i.test(o.name || '') ? (/\broof\b/i.test(o.name) ? 1.4 : 1.7) : /\bhalf-burnt sticks?$/i.test(o.name || '') ? 0.8 : /\bsticks?\b/i.test(o.name || '') && !/\b(small|short|split|drum)\b/i.test(o.name || '') ? 1.15 : 0.62, o.name || ''); // seeds are the size of seeds
    else g = lumpOf(o);
    const wet = ['slumped', 'soaked', 'wet', 'loosened', 'green', 'swollen'].includes(o.state), rot = o.state === 'rotten', pale = o.state === 'dry' && (o.kind === 'clay' || o.kind === 'mud');
    g.traverse((x) => { if (!x.material || !x.material.color) return; if (wet) { x.material.color.multiplyScalar(0.74); x.material.roughness = 0.35; } else if (pale) x.material.color.lerp(new THREE.Color(0xe2cdb6), 0.35); else if (rot) x.material.color.lerp(new THREE.Color(0x3d3524), 0.6); else if (o.state === 'dry' && ['fibre', 'grass', 'flower'].includes(o.kind)) x.material.color.lerp(new THREE.Color(0xa68c55), 0.6); });
    if (o.painted) coloured(g, o.painted);
    if (o.state === 'slumped') g.scale.y *= 0.45;
    if (growing(o)) g.traverse((x) => { const at = x.userData.grow; if (at) { x.position.set(...at.p); x.rotation.set(...at.r); } }); // still on the wood it came up out of: one ear above another, not loose
    return g;
  }
  const growing = (o) => !!(o.grows && o.x === o.grows.x && o.z === o.grows.z);
  const sig = (o) => `${paintKey(o)}|${o.model && (o.model.parts || []).filter((p) => p.liq).map((p) => p.color) || ''}|${growing(o) ? 1 : 0}|${o.up || 0}|${o.laid ? 1 : 0}|${o.art && artById.get(o.art) ? artSig(artById.get(o.art)) : ''}|${o.y || 0}|${o.home ? 1 : 0}|${o.state || ''}|${o.kind || ''}|${o.model && o.model.parts ? o.model.parts.length : 0}|${o.model && (o.model.rope || o.model.pot || o.model.lump || o.model.bit) ? JSON.stringify(o.model.rope || o.model.pot || o.model.lump || o.model.bit) : ''}|${o.model && o.model.big || ''}${o.model && (o.model.parts || []).filter((p) => p.shape === 'chip').map((p) => p.size[0]) || ''}|${o.x},${o.z}|${o.sunk || 0}|${/cockle shells?$/.test(o.name || '') ? o.name : ''}`;
  function syncSmall(list) {
    const ids = new Set(), spots = [];
    for (const o0 of Array.isArray(list) ? list : []) {
      // two things left on the very same spot lie next to each other, not inside each other
      const inRing = !!(o0 && o0.laid && !canLay(o0) && list.some((q) => q && q !== o0 && q.home && /\b(loop|ring|nest)\b/i.test(q.name || '') && Math.hypot(q.x - o0.x, q.z - o0.z) < 0.05)); // unless he tucked it into the other
      const k = o0 && !liftOf(o0) && !inRing && !o0.pile ? spots.filter((q) => Math.hypot(q.x - o0.x, q.z - o0.z) < 0.12).length : 0, o = k ? { ...o0, x: o0.x + Math.cos(k * 2.4) * 0.42, z: o0.z + Math.sin(k * 2.4) * 0.42 } : o0, onHeap = o0 && Number(o0.y) > 0 && Number(o0.y) < 0.3 && !(o0.laid && canLay(o0)) && list.some((q) => q && q.laid && canLay(q) && Math.hypot(q.x - o0.x, q.z - o0.z) < 0.85) ? 0.06 : 0; // what lies on the leaves is on top of them, not sunk in
      if (o0) spots.push(o0);
      if (!o || !Number.isFinite(o.x) || !Number.isFinite(o.z) || shelved(o)) continue;
      ids.add(o.id);
      const had = small.get(o.id);
      if (had && had.sig === `${sig(o)}|${onHeap}|${inRing}|${o.pile || ''}${o.holder || ''}`) continue;
      if (had) scene.remove(had.g);
      let g; try { g = smallThing(o); } catch { g = smallThing({ ...o, model: null, art: null }); } // one bad drawing gets a plain shape, and never stops the rest
      const homeItem = o.home && Math.hypot(o.x - HOME.x, o.z - HOME.z) < HOME.r, homeY = homeItem ? Math.max(0.05, Number(o.y) || 0) : Number(o.y);
      g.position.set(o.x, o.sunk ? heightAt(o.x, o.z) : o.water ? Math.max(heightAt(o.x, o.z), -0.08) : homeY ? heightAt(HOME.x, HOME.z) + HOME.lift + homeY : standAt(o.x, o.z) + liftOf(o), o.z); g.rotation.y = liftOf(o) ? Math.atan2(-o.x, -o.z) : o.art && artById.get(o.art) && !homeY ? Math.atan2(-o.x, -o.z) : homeY ? Math.atan2(HOME.x - o.x, HOME.z - o.z) : growing(o) ? o.grows.a : hash(o.id) * 6.28; if (!liftOf(o) && !homeY && !o.water && !o.sunk && !growing(o)) settle(THREE, g, o.x, o.z, g.rotation.y, isStiff(o.name)); // it lies the way the ground does, under the whole of it
      let laid = 0;
      if (o.laid && canLay(o)) { g = laidOut(THREE, o); g.position.set(o.x, heightAt(HOME.x, HOME.z) + HOME.lift + 0.035 + Math.max(0, Number(o.y) - 0.05), o.z); g.rotation.y = Math.atan2(HOME.x - o.x, HOME.z - o.z); laid = g.userData.top; }
      else if (o.laid) { const turn = g.rotation.clone(); g.rotation.set(0, 0, 0); const size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3()), wide = Math.min(3, Math.max(1, (/\b(mat|blanket|hide|pelt|bed|bedding)\b/i.test(o.name || '') ? 1.75 : inRing ? 0.62 : /\bheap of\b.*\bfur$/i.test(o.name || '') ? 1.15 : /\bfur$/i.test(o.name || '') ? 1.05 : 1.1) / (Math.max(size.x, size.z) || 1))); g.scale.x *= wide; g.scale.z *= wide; g.scale.y *= Math.min(1, 0.12 / (size.y || 1)); g.rotation.copy(turn); g.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g), floor = heightAt(HOME.x, HOME.z) + HOME.lift + Number(o.y); g.position.y += floor - box.min.y - 0.01; laid = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) < 1.3 ? 0.02 : Math.max(0.02, box.max.y - box.min.y + Number(o.y) - 0.04); /* a tuft of something is less wide than he is: it gives under him, and his feet are on the floor beside it */ } // laid to lie on: spread out and pressed flat
      if (onHeap) { g.position.y += onHeap; if (laid) laid += onHeap; }
      scene.add(g); if (o.pile) g.userData.pile = o.pile; if (o.holder) g.userData.holder = 1; small.set(o.id, { g, sig: `${sig(o)}|${onHeap}|${inRing}|${o.pile || ''}${o.holder || ''}`, laid });
    }
    for (const [id, x] of small) if (!ids.has(id)) { scene.remove(x.g); small.delete(id); }
    tidyHome();
  }
  let held = null;
  function setHeld(o) {
    const s = o ? `${o.id}${sig(o)}` : '';
    if ((held ? held.s : '') === s) return;
    if (held) scene.remove(held.g);
    held = o ? { s, id: o.id, name: o.name, g: smallThing(o) } : null; heldAt = null;
    if (held) { held.g.visible = false; scene.add(held.g); }
  }
  // it lies on the ground just beside him while he is sitting or working, and is put away when he walks off
  let heldAt = null;
  const heldOut = () => !!held && held.g.visible;
  function placeHeld(p, still, room, inHands) {
    if (!held) return;
    held.g.visible = still; held.g.userData.inHands = !!(still && inHands);
    if (!still) { heldAt = null; return; }
    if (inHands) { heldAt = null; held.g.position.set(inHands.x, inHands.y, inHands.z); held.g.rotation.order = 'YXZ'; held.g.rotation.set(isNamed(held.name) ? 0.62 : 0.2, inHands.yaw, 0); held.g.scale.setScalar(isNamed(held.name) ? 1.3 : 1); return; } // fresh from working at it: he still has it in front of him
    if (!heldAt || Math.hypot(heldAt.px - p.x, heldAt.pz - p.z) > 0.35) heldAt = { px: p.x, pz: p.z, ...(room ? room() : { x: p.x + 1.1, z: p.z + 0.8 }) }; // where there is room for it, and it stays put
    held.g.scale.setScalar(1); const { x, z } = heldAt, inside = Math.hypot(x - HOME.x, z - HOME.z) < HOME.r; held.g.position.set(x, inside ? heightAt(HOME.x, HOME.z) + HOME.lift + 0.04 : heightAt(x, z), z);
    if (inside) held.g.rotation.set(0, 0, 0); else if (heldAt.on !== held.g) { settle(THREE, held.g, x, z, 0, isStiff(held.name)); heldAt.on = held.g; heldAt.y = held.g.position.y; heldAt.q = held.g.quaternion.clone(); } else { held.g.position.y = heldAt.y; held.g.quaternion.copy(heldAt.q); } // it sits on a slope the way the slope goes, and not with one side of it in the air
  }
  // the grown willows, so that the view can go round them as it does round any other tree
  const willows = () => [...items].filter(([, it]) => it.willow >= 14).map(([id, it]) => ({ id, x: it.g.position.x, z: it.g.position.z, r: 0.2 + 0.7 * Math.min(1, it.willow / 60) }));
  // a thing still in his hands is not to be seen where it is going yet; the moment it leaves them, it is there
  let hiddenId = null;
  function hideWhile(id, now) {
    if (hiddenId && hiddenId !== id) { const it = items.get(hiddenId); if (it) { it.wait = false; if (it.at > now) it.at = now; } const s = small.get(hiddenId); if (s) s.g.visible = true; }
    hiddenId = id; if (!id) return; const it = items.get(id), s = small.get(id); if (it) { it.wait = true; it.g.visible = false; } if (s) s.g.visible = false;
  }
  // everything small that can be seen just now, and where, so that it can be pointed at
  const lying = () => [...[...small].filter(([, s]) => s.g.visible).map(([id, s]) => ({ id: `item:${id}`, x: s.g.position.x, y: s.g.position.y + 0.12, z: s.g.position.z })), ...(held && held.g.visible ? [{ id: `item:${held.id}`, x: held.g.position.x, y: held.g.position.y + 0.12, z: held.g.position.z }] : []), ...[...onGround].map(([id, a]) => ({ id: `art:${id}`, x: a.g.position.x, y: a.g.position.y, z: a.g.position.z, r: 0.8 }))];
  // how high what lies on the floor within reach of a spot comes, so that he can lie on it: 0 if the floor is bare there
  const bedTop = (at) => { let top = 0; for (const [, s] of small) { if (!s.laid || !s.g.visible || Math.hypot(s.g.position.x - at.x, s.g.position.z - at.z) > 0.72) continue; top = Math.max(top, s.laid); } return top; };
  // everything of his that stands or lies out of doors, for the snow to lie on
  const standing = () => [...[...items.values()].map((i) => i.g), ...[...small.values()].map((s) => s.g)].filter((g) => g && g.visible && Math.hypot(g.position.x - HOME.x, g.position.z - HOME.z) > HOME.r);
  // The put-down animation ends where the fitted ledge model actually lands, even while it is hidden.
  const ledgeLanding = (id) => { const g = (small.get(id) || items.get(id) || {}).g; return g && g.userData.put && g.userData.put.up ? g : null; };
  return { standing, bedTop, lying, hideWhile, smallThing, sync, update, setMirror, mirrorTaken, syncArt, syncSmall, setHeld, placeHeld, heldOut, willows, ledgeLanding };
}

// ---------- visitors ----------
// Little visitors drawn from life.visitorAt(); they bob about where they are.
// one made thing by itself, for its picture on the page
export function bodyOf(c) { const f = BUILD[c.kind]; return f ? f(c) : null; }
