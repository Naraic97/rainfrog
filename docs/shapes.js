// Tiny 3D models for the objects on the workbench. The always-on part asks the model to design each object out of a few simple
// shapes (data only, never code); this file makes sure the description is safe and turns it into something the page can draw.
// The frog cannot change this file.
export const SHAPES = ['box', 'sphere', 'cylinder', 'cone', 'torus', 'capsule'];
export const MAX_PARTS = 10;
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
    });
  }
  return out.length ? { parts: out } : null;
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
    const geo = p.shape === 'box' ? new THREE.BoxGeometry(x, y, z)
      : p.shape === 'sphere' ? new THREE.SphereGeometry(x / 2, 14, 10)
      : p.shape === 'cylinder' ? new THREE.CylinderGeometry(x / 2, x / 2, y, 14)
      : p.shape === 'cone' ? new THREE.ConeGeometry(x / 2, y, 14)
      : p.shape === 'torus' ? new THREE.TorusGeometry(x / 2, Math.max(0.01, y / 5), 8, 20)
      : new THREE.CapsuleGeometry(x / 2, Math.max(0.01, y - x), 4, 10);
    const mat = p.glow ? new THREE.MeshBasicMaterial({ color: p.color }) : new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.75 - p.metal * 0.4, metalness: p.metal });
    const m = new THREE.Mesh(geo, mat);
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
