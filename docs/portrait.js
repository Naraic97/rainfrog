// A small picture of somebody that turns slowly, for the card. It has a little stage of its own. The frog cannot change this file.
import * as THREE from 'three';
import { makeQuill } from './quill.js?v=20261221zzzzzzzzzze';
import { BODY } from './folk.js?v=20261221zzzzzzzzzze';
import { heronBody } from './heron.js?v=20261221zzzzzzzzzze';
// Quill gets a body of his own for his picture, so that it is never caught in the middle of a blink or a sleep
const sitting = { quillAt: () => ({ id: 'p', x: 0, z: 0, mode: 'sit', label: '', visiting: false, asleep: false }), route: (a, b) => [b] };
export function quillBody() { const q = makeQuill(THREE, new THREE.Group(), sitting), g = new THREE.Group(), at = q.group; at.removeFromParent(); g.add(at); let was = 0; const set = (t) => { q.update(0, t, Math.min(0.1, Math.max(0.001, t - was)), {}); was = t; at.position.set(0, 0, 0); at.rotation.set(0, 0, 0); }; set(1); return { g, tick: set }; }
let R = null, stage = null, cam = null, who = null, body = null, live = false, last = 0, turn = 0;
const canvas = document.createElement('canvas'); canvas.style.cssText = 'display:block;width:100%;height:170px;border-radius:10px;touch-action:pan-y;margin:0 0 8px';
function begin() {
  R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); stage = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1.7, 0.05, 30);
  stage.add(new THREE.HemisphereLight(0xfffbee, 0x8a7a5a, 2.1)); const s = new THREE.DirectionalLight(0xfff1d6, 2.3); s.position.set(2, 4, 4); stage.add(s); const b = new THREE.DirectionalLight(0xbfd4ff, 0.8); b.position.set(-3, 2, -3); stage.add(b);
  const f = new THREE.Mesh(new THREE.CircleGeometry(1, 40), new THREE.MeshStandardMaterial({ color: 0x7f9f6d, roughness: 1 })); f.rotation.x = -1.5708; f.name = 'floor'; stage.add(f);
  let from = null; canvas.addEventListener('pointerdown', (e) => { from = e.clientX; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (from !== null) { turn += (e.clientX - from) * 0.012; from = e.clientX; } }); canvas.addEventListener('pointerup', () => { from = null; });
}
// id: 'frog', 'quill' or a kind of visitor. get: gives the body as it stands on the island, to be copied (for the first two)
export function portrait(id, get) {
  try {
    if (!R) begin(); if (who !== id || !body) {
      if (body) stage.remove(body.g); body = null; if (id === 'quill') body = quillBody(); else if (id === 'visitor:heron') body = heronBody(); else if (BODY[id]) body = BODY[id](); else { const g = get && get(id); if (!g) return null; const c = g.clone(); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.visible = true; body = { g: c, tick(t) { c.position.y = Math.abs(Math.sin(t * 1.6)) * 0.012; } }; }
      who = id; turn = 0.45; stage.add(body.g); const box = new THREE.Box3(); body.g.updateMatrixWorld(true); body.g.traverse((o) => { if (o.isMesh && o.visible && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (!o.isInstancedMesh) box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
      const h = Math.max(0.2, box.max.y), w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z, h * 1.1), d = w * 2.75; cam.position.set(0, h * 0.62 + w * 0.42, d); cam.lookAt(0, h * 0.43, 0); stage.getObjectByName('floor').scale.setScalar(w * 0.62);
    }
    if (!live) { live = true; requestAnimationFrame(draw); } return canvas;
  } catch { return null; }
}
function draw(ms) {
  if (!canvas.isConnected) { live = false; return; } requestAnimationFrame(draw); if (ms - last < 32) return; const dt = Math.min(0.1, (ms - last) / 1000); last = ms; turn += dt * 0.32;
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const p = R.getPixelRatio(); if (canvas.width !== Math.floor(w * p) || canvas.height !== Math.floor(h * p)) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  body.g.rotation.y = turn; body.tick(ms / 1000, { go: 0, shy: 0, rest: false, sing: false }); R.render(stage, cam);
}
