// A small picture of somebody that turns slowly, for the card. It has a little stage of its own. The frog cannot change this file.
import * as THREE from 'three';
import { makeQuill } from './quill.js?v=20261221zzzzzzzzzzzzt';
import { BODY } from './folk.js?v=20261221zzzzzzzzzzzzt';
import { heronBody } from './heron.js?v=20261221zzzzzzzzzzzzt';
// Quill gets a body of his own for his picture, so that it is never caught in the middle of a blink or a sleep
const sitting = { quillAt: () => ({ id: 'p', x: 0, z: 0, mode: 'sit', label: '', visiting: false, asleep: false }), route: (a, b) => [b] };
export function quillBody() { const q = makeQuill(THREE, new THREE.Group(), sitting), g = new THREE.Group(), at = q.group; at.removeFromParent(); g.add(at); let was = 0; const set = (t) => { q.update(0, t, Math.min(0.1, Math.max(0.001, t - was)), {}); was = t; at.position.set(0, 0, 0); at.rotation.set(0, 0, 0); }; set(1); return { g, tick: set }; }
// a copy that goes on being like the one it was made from: what it holds, how it sits and moves. True while it can be kept so; false when the other is built differently by now
const parts = (g) => { const l = []; g.traverse((o) => l.push(o)); return l; };
export function mirrorOf(src, holds = () => []) {
  const g = src.clone(), copies = new Map(), inv = new THREE.Matrix4(); let to = parts(g);
  const same = (from, list, root) => { let i = 0, ok = true; from.traverse((a) => { const b = list[i++]; if (!b || a.type !== b.type || a.children.length + (a === src ? copies.size : 0) !== b.children.length) { ok = false; return; } if (a !== root) { b.position.copy(a.position); b.quaternion.copy(a.quaternion); b.scale.copy(a.scale); b.visible = a.visible; if (!a.matrixAutoUpdate) { b.matrixAutoUpdate = false; b.matrix.copy(a.matrix); } } if (a.material) b.material = a.material; if (a.geometry) b.geometry = a.geometry; }); return ok && i === list.length; };
  return { g, follow() {
    const now = holds().filter((h) => h && h.visible); // what is in his hands is not a part of him on the island, so it is copied beside him, just as it is held
    for (const [h, c] of copies) if (!now.includes(h)) { g.remove(c.g); copies.delete(h); }
    if (!same(src, to, src)) return false; inv.copy(src.matrixWorld).invert();
    for (const h of now) { let c = copies.get(h); if (c && !same(h, c.list, h)) { g.remove(c.g); copies.delete(h); c = null; } if (!c) { const k = h.clone(); c = { g: k, list: parts(k) }; k.matrixAutoUpdate = false; copies.set(h, c); g.add(k); } c.g.visible = true; h.updateWorldMatrix(true, false); c.g.matrix.multiplyMatrices(inv, h.matrixWorld); }
    return true;
  } };
}
let R = null, stage = null, cam = null, who = null, body = null, live = false, last = 0, turn = 0, again = null;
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
      if (body) stage.remove(body.g); body = null; if (id === 'quill') body = quillBody(); else if (id === 'visitor:heron') body = heronBody(); else if (BODY[id]) body = BODY[id](); else { const g = get && get(id); if (!g) return null; const M = id === 'frog' ? mirrorOf(g, () => (window.rfHolds ? window.rfHolds() : [])) : null, c = M ? M.g : g.clone(); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.visible = true; if (M) M.follow();
        body = { g: c, tick(t) { if (M && !M.follow()) { again = get; return; } c.position.y = Math.abs(Math.sin(t * 1.6)) * 0.012; } }; }
      if (who !== id) turn = 0.45; who = id; stage.add(body.g); const box = new THREE.Box3(); body.g.updateMatrixWorld(true); body.g.traverse((o) => { if (o.isMesh && o.visible && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (!o.isInstancedMesh) box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
      const all = body.g.userData.whole || 0, h = Math.max(0.2, all * 0.5, box.max.y), w = Math.max(all, box.max.x - box.min.x, box.max.z - box.min.z, h * 1.1), d = w * 2.75; cam.position.set(0, h * 0.62 + w * 0.42, d); cam.lookAt(0, h * 0.43, 0); stage.getObjectByName('floor').scale.setScalar(w * 0.62);
    }
    if (!live) { live = true; requestAnimationFrame(draw); } return canvas;
  } catch { return null; }
}
function draw(ms) {
  if (!canvas.isConnected) { live = false; return; } requestAnimationFrame(draw); if (ms - last < 32) return; const dt = Math.min(0.1, (ms - last) / 1000); last = ms; turn += dt * 0.32;
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; const p = R.getPixelRatio(); if (canvas.width !== Math.floor(w * p) || canvas.height !== Math.floor(h * p)) { R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  body.g.rotation.y = turn; body.tick(ms / 1000, { go: 0, shy: 0, rest: false, sing: false }); if (again) { const g = again; again = null; stage.remove(body.g); body = null; portrait(who, g); if (!body) return; body.g.rotation.y = turn; } R.render(stage, cam);
}


// Still portraits for the quiet island HUD. Render the neutral, actual models
// into one small target using the island's existing renderer, not another
// WebGL context or an ongoing animation. The pictures are transparent PNGs.
export function hudPortraits(renderer, sources) {
  const size = 144, target = new THREE.WebGLRenderTarget(size,size,{depthBuffer:true});
  target.texture.colorSpace = renderer.outputColorSpace;
  const previous = renderer.getRenderTarget(), color = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  const stage = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1,1,1,-1,0.01,30);
  stage.add(new THREE.HemisphereLight(0xfffbee,0x927d69,2.1));
  const key = new THREE.DirectionalLight(0xfff1d6,2.3); key.position.set(3,5,4); stage.add(key);
  const fill = new THREE.DirectionalLight(0xe6edff,0.8); fill.position.set(-3,2,1); stage.add(fill);
  const pixels = new Uint8Array(size*size*4), picture = document.createElement('canvas');
  picture.width = picture.height = size;
  try {
    const ctx = picture.getContext('2d');
    if (!ctx) return;
    renderer.setClearColor(0x000000,0);
    renderer.setRenderTarget(target);
    for (const [id, model] of sources) {
      const img = document.getElementById(id); if (!img || !model) continue;
      model.position.set(0,0,0); model.rotation.set(0,0,0); model.visible = true; stage.add(model);
      try {
        model.updateMatrixWorld(true);
        const box = new THREE.Box3();
        model.traverseVisible(o=>{
          if(!o.isMesh || !o.geometry) return;
          if(o.isInstancedMesh) { if(!o.boundingBox)o.computeBoundingBox();if(o.boundingBox)box.union(o.boundingBox.clone().applyMatrix4(o.matrixWorld)); }
          else { if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox)box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); }
        });
        if(box.isEmpty()) continue;
        const mid=box.getCenter(new THREE.Vector3()), ext=box.getSize(new THREE.Vector3());
        const half=Math.max(ext.x,ext.y,ext.z)*0.59;
        if(!Number.isFinite(half)||half<=0)continue;
        camera.left=camera.bottom=-half;camera.right=camera.top=half;
        camera.position.copy(mid).add(new THREE.Vector3(0.22,0.18,1).normalize().multiplyScalar(half*5+2));
        camera.lookAt(mid);camera.updateProjectionMatrix();
        renderer.clear(true,true,true);renderer.render(stage,camera);
        renderer.readRenderTargetPixels(target,0,0,size,size,pixels);
        const image=ctx.createImageData(size,size);
        for(let y=0;y<size;y++)image.data.set(pixels.subarray((size-1-y)*size*4,(size-y)*size*4),y*size*4);
        ctx.putImageData(image,0,0);
        img.src=picture.toDataURL('image/png');img.hidden=false;
      } finally {stage.remove(model)}
    }
  } finally {
    renderer.setRenderTarget(previous);renderer.setClearColor(color,alpha);target.dispose();
  }
}
