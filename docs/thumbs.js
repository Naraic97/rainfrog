// Small still pictures of things, drawn from the same models as on the island. One little stage makes them all, one after another, so a page full of them stays light. The frog cannot change this file.
let THREE, buildModel, BODY, quillBody, heronBody, bodyOf, lumpOf;
// the drawing tools come only when the first picture is asked for
const tools = async () => {
  const [t, shapes, folk, portrait, creations, heron] = await Promise.all([import('three'), import('./shapes.js?v=20261221zzzzzzzzzzzzh'), import('./folk.js?v=20261221zzzzzzzzzzzzh'), import('./portrait.js?v=20261221zzzzzzzzzzzzh'), import('./creations.js?v=20261221zzzzzzzzzzzzh'), import('./heron.js?v=20261221zzzzzzzzzzzzh')]);
  THREE = t; ({ buildModel } = shapes); ({ BODY } = folk); ({ quillBody } = portrait); ({ heronBody } = heron); ({ bodyOf, lumpOf } = creations);
};
const W = 300, H = 216, made = new Map(), queue = []; let R = null, stage = null, cam = null, busy = false, broken = false;
function begin() {
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false); stage = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, W / H, 0.01, 60);
  stage.add(new THREE.HemisphereLight(0xfffbee, 0x8a7a5a, 2.1)); const s = new THREE.DirectionalLight(0xfff1d6, 2.3); s.position.set(2, 4, 4); stage.add(s); const b = new THREE.DirectionalLight(0xbfd4ff, 0.8); b.position.set(-3, 2, -3); stage.add(b);
}
const bodyFor = (o) => (o.creature ? (o.creature === 'quill' ? quillBody() : o.creature === 'heron' ? heronBody() : BODY[o.creature]()).g : (o.model && (o.model.parts || o.model.rope || o.model.pot || o.model.bit)) && o.kind !== 'build' || o.name && !o.madeAt ? buildModel(THREE, o.model, 1, o.name || '') : o.madeAt ? bodyOf(o) : lumpOf(o));
const keyOf = (o) => o.creature ? `c|${o.creature}` : `${o.model && o.model.big ? `${o.model.big},${o.model.n || 0}` : ''}${o.model && (o.model.parts || []).some((p) => p.shape === 'chip') ? JSON.stringify(o.model.parts.filter((p) => p.shape === 'chip')) : ''}|${o.name}|${o.kind || ''}|${o.stage || ''}|${o.model ? JSON.stringify(o.model).length : o.id}|${o.fired ? 1 : 0}`;
function shoot(o) {
  if (!R) begin(); const g = bodyFor(o); if (!g) return null; g.rotation.y = 0.5; stage.add(g); g.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(g), mid = box.getCenter(new THREE.Vector3()), r = Math.max(g.userData.whole ? g.userData.whole * 0.62 : 0.05, box.getSize(new THREE.Vector3()).length() / 2), d = (r / Math.sin((13 * Math.PI) / 180)) * 1.02;
  cam.position.set(mid.x, mid.y + d * 0.42, mid.z + d * 0.91); cam.lookAt(mid); R.render(stage, cam); const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(R.domElement, 0, 0); stage.remove(g); return c;
}
// what can be seen is drawn first, however far down the page it is
const seen = (to) => { const b = to.isConnected && to.getBoundingClientRect(); return !!b && b.width > 0 && b.bottom > 0 && b.top < innerHeight; };
function next() {
  const at = queue.findIndex((q) => seen(q.to)), j = queue.splice(Math.max(0, at), 1)[0]; if (!j) { busy = false; return; }
  if (j.to.isConnected) { let c = made.get(j.key); if (c === undefined) { try { c = broken ? null : shoot(j.o); } catch { c = null; if (!R) broken = true; } made.set(j.key, c); if (made.size > 220) made.delete(made.keys().next().value); } put(j.to, c); }
  setTimeout(next, 12);
}
function put(to, c) { const x = to.getContext('2d'); x.clearRect(0, 0, W, H); if (c) x.drawImage(c, 0, 0); to.classList.toggle('blank', !c); to.dataset.done = '1'; }
// a canvas that gets the thing's picture as soon as it is its turn
export function thumb(o) {
  const to = document.createElement('canvas'), key = keyOf(o); to.width = W; to.height = H; to.className = 'thumb'; to.setAttribute('aria-hidden', 'true'); if (made.has(key)) { put(to, made.get(key)); return to; }
  queue.push({ to, o, key }); if (!busy) { busy = true; (THREE ? Promise.resolve() : tools()).catch(() => { broken = true; }).then(() => setTimeout(next, 30)); } return to;
}
