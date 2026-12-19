// Tiny 3D models for the objects on the workbench. The always-on part asks the model to design each object out of a few simple
// shapes (data only, never code); this file makes sure the description is safe and turns it into something the page can draw.
// The frog cannot change this file.
export const SHAPES = ['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule', 'frustum', 'dome'];
export const MAX_PARTS = 20;
export const MODEL_VERSION = 2;
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const vec = (v, lo, hi, d) => [0, 1, 2].map((i) => num(Array.isArray(v) ? v[i] : undefined, lo, hi, d[i]));

// whatever came back from the model, made safe. Returns null when there is nothing usable.
export function cleanModel(json) {
  const parts = json && Array.isArray(json.parts) ? json.parts : [];
  const out = [];
  for (const p of parts.slice(0, MAX_PARTS)) {
    if (!p || !SHAPES.includes(p.shape)) continue;
    out.push({
      shape: p.shape,
      size: vec(p.size, 0.02, 2, [0.3, 0.3, 0.3]),
      pos: vec(p.pos, -1.5, 1.5, [0, 0, 0]),
      rot: vec(p.rot, -Math.PI, Math.PI, [0, 0, 0]),
      color: typeof p.color === 'string' && /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : '#8f8f86',
      metal: num(p.metal, 0, 1, 0.1),
      glow: p.glow === true,
      seg: Math.round(num(p.seg, 3, 24, 0)) || 0,
    });
  }
  return out.length ? { v: MODEL_VERSION, parts: out } : null;
}

// the first JSON object in a reply
export function modelFromText(text) {
  const t = String(text || '');
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return cleanModel(JSON.parse(t.slice(a, b + 1))); } catch { return null; }
}

// a group of meshes, shrunk or grown so the whole thing is about `fit` tall, sitting on y = 0
export function buildModel(THREE, model, fit = 0.26) {
  const g = new THREE.Group();
  for (const p of model.parts) {
    const [x, y, z] = p.size;
    const seg = p.seg || 22;
    const geo = p.shape === 'box' ? new THREE.BoxGeometry(x, y, z)
      : p.shape === 'sphere' ? new THREE.SphereGeometry(x / 2, 20, 14)
      : p.shape === 'cylinder' ? new THREE.CylinderGeometry(x / 2, x / 2, y, seg)
      : p.shape === 'cone' ? new THREE.ConeGeometry(x / 2, y, seg)
      : p.shape === 'frustum' ? new THREE.CylinderGeometry(z / 2, x / 2, y, seg)
      : p.shape === 'dome' ? new THREE.SphereGeometry(x / 2, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2)
      : p.shape === 'torus' ? new THREE.TorusGeometry(x / 2, Math.max(0.01, y / 5), 10, 28)
      : new THREE.CapsuleGeometry(x / 2, Math.max(0.01, y - x), 6, 14);
    const mat = p.glow ? new THREE.MeshBasicMaterial({ color: p.color }) : new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.75 - p.metal * 0.4, metalness: p.metal });
    const m = new THREE.Mesh(geo, mat);
    if (p.shape === 'dome') m.scale.y = y / Math.max(0.001, x / 2);
    m.position.set(...p.pos);
    m.rotation.set(...p.rot);
    g.add(m);
  }
  const box = new THREE.Box3().setFromObject(g);
  const size = box.getSize(new THREE.Vector3());
  const k = fit / Math.max(size.x, size.y, size.z, 0.001);
  g.scale.setScalar(k);
  g.position.y -= box.min.y * k;
  const wrap = new THREE.Group();
  wrap.add(g);
  return wrap;
}

// how the model is asked to design an object (shared, so every object is drawn from the same careful instructions)
export const DESIGN_SYSTEM = [
  'You are a careful 3D modeller. You build a small, charming, instantly recognisable model of ONE object out of simple shapes. Reply with ONE JSON object and nothing else.',
  '{"parts":[{"shape":"box|sphere|cylinder|cone|torus|capsule|frustum|dome","size":[x,y,z],"pos":[x,y,z],"rot":[x,y,z],"color":"#rrggbb","metal":0-1,"glow":false,"seg":0}]}',
  'Think about the real object first: its silhouette, its proportions, what sticks out, what is round, what is flat. Then build it in layers: the main body, then the details that make it what it is (handle, lid, cap, tip, band, buttons, hands, bristles, strap), then small accents. Use 8 to 18 parts. Never make just one blob.',
  'Space: the whole object fits in about 1 unit across, y is up, and it rests on the ground at y = 0, so a part of height h that sits on the ground has pos y = h / 2. pos is the CENTRE of each part. rot is in radians.',
  'Shapes: box = [width, height, depth]. sphere = [diameter, diameter, diameter]. cylinder = [diameter, height, diameter], upright along y. cone = [diameter of the base, height, diameter], point up. frustum = [bottom diameter, height, top diameter] (a cup, a lamp shade, a bucket, a tapered tip). dome = [diameter, height, diameter], a half sphere with its flat side down (a lid, a cap, a hill). torus = [outer diameter, tube thickness x5, outer diameter] lying flat on x and y (a ring, a handle). capsule = [diameter, length, diameter], upright, round at both ends. To lay a cylinder, cone or capsule on its side, rotate it by 1.5708 around z (or around x). seg (3 to 24) is how many sides a cylinder, cone or frustum has: seg 6 is a hexagon, seg 4 a square post, 3 a triangle, 0 is smooth.',
  'Colour like the real thing: natural wood #a9743f, dark wood #6b4426, brass #b5893b, steel #9aa3ab, red paint #b4382f, cream #efe6cf, leaf green #4f8a4a, glass #9fd3e6, black #2a2a2a. Use metal near 0.9 for shiny metal and 0 for cloth, wood, clay and paper. glow true only for something that gives off light.',
  'Example, a pencil lying down: {"parts":[{"shape":"cylinder","size":[0.08,0.9,0.08],"pos":[0,0.04,0],"rot":[0,0,1.5708],"color":"#f2c230","seg":6},{"shape":"cone","size":[0.08,0.14,0.08],"pos":[0.52,0.04,0],"rot":[0,0,-1.5708],"color":"#e8c9a0"},{"shape":"cone","size":[0.03,0.05,0.03],"pos":[0.62,0.04,0],"rot":[0,0,-1.5708],"color":"#2a2a2a"},{"shape":"cylinder","size":[0.085,0.09,0.085],"pos":[-0.45,0.04,0],"rot":[0,0,1.5708],"color":"#b9bec4","metal":0.9},{"shape":"cylinder","size":[0.08,0.07,0.08],"pos":[-0.53,0.04,0],"rot":[0,0,1.5708],"color":"#e07a8a"}]}',
  'Example, a pocket watch lying flat: {"parts":[{"shape":"cylinder","size":[0.5,0.1,0.5],"pos":[0,0.05,0],"color":"#c9a24a","metal":0.9},{"shape":"cylinder","size":[0.43,0.02,0.43],"pos":[0,0.105,0],"color":"#f4efe0"},{"shape":"box","size":[0.02,0.01,0.14],"pos":[0,0.12,-0.06],"color":"#2a2a2a"},{"shape":"box","size":[0.015,0.01,0.19],"pos":[0.07,0.12,0.03],"rot":[0,0.7,0],"color":"#2a2a2a"},{"shape":"cylinder","size":[0.07,0.08,0.07],"pos":[0,0.05,-0.29],"rot":[1.5708,0,0],"color":"#c9a24a","metal":0.9},{"shape":"torus","size":[0.2,0.1,0.2],"pos":[0,0.05,-0.4],"rot":[1.5708,0,0],"color":"#c9a24a","metal":0.9}]}',
].join('\n');
