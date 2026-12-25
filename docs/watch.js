// Looking at something he tried again: a small window with him, the very things he had, and what he did with them, played from beginning to end. It is a picture of what
// has been, on a stage of its own, and it changes nothing on the island. The frog cannot change this file.
import * as THREE from 'three';
import { makeFrog } from './frog.js?v=20261221zzzzzzzzzzl';
import { NONE } from './face.js?v=20261221zzzzzzzzzzl';
import { bodyOf } from './creations.js?v=20261221zzzzzzzzzzl';
import { makeWorkFx, KINDS } from './workfx.js?v=20261221zzzzzzzzzzl';
import { ACT, clock, stand, landed, soundOf, makeProps, motionOf, lengthOf, faceFor } from './scene.js?v=20261221zzzzzzzzzzl';
let R = null, S = null; const canvas = document.createElement('canvas');
export const drawn = (o) => { const f = window.rfThing; if (!o.model && o.kind) { const b = bodyOf({ ...o, madeAt: 1 }); if (b) return b; } return f(o); };
function begin() {
  R = new THREE.WebGLRenderer({ canvas, antialias: true }); R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); const stage = new THREE.Scene(); stage.background = new THREE.Color(0xdfe9df);
  stage.add(new THREE.HemisphereLight(0xfffbee, 0x8a7a5a, 2.0)); const s = new THREE.DirectionalLight(0xfff1d6, 2.4); s.position.set(3, 5, 4); stage.add(s); const b = new THREE.DirectionalLight(0xbfd4ff, 0.7); b.position.set(-3, 2, -3); stage.add(b);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.MeshStandardMaterial({ color: 0x86a673, roughness: 1 })); floor.rotation.x = -Math.PI / 2; stage.add(floor); const shade = new THREE.Mesh(new THREE.CircleGeometry(1.25, 32), new THREE.MeshBasicMaterial({ color: 0x2f3d2c, transparent: true, opacity: 0.2 })); shade.rotation.x = -Math.PI / 2; shade.position.y = 0.01; stage.add(shade);
  const frog = makeFrog(); stage.add(frog.group); const cam = new THREE.PerspectiveCamera(30, 1.3, 0.1, 60);
  S = { stage, frog, cam, props: makeProps(THREE, stage, drawn), fx: makeWorkFx(THREE, stage, (n) => window.dispatchEvent(new CustomEvent('rf-work', { detail: n }))), was: null, turn: 0.42 };
  let from = null; canvas.addEventListener('pointerdown', (e) => { from = e.clientX; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', (e) => { if (from !== null) { S.turn -= (e.clientX - from) * 0.01; from = e.clientX; } }); canvas.addEventListener('pointerup', () => { from = null; });
}
const smoothly = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
// one moment of it, s seconds in: also used for still pictures
export function moment(sc, s, dt, t) {
  const C = clock(sc, s), P = stand(sc, C, t), far = sc.act === 'throw' || sc.act === 'shoot'; if (landed(sc, S.was, C)) { const A = ACT[sc.act] || ACT.look; S.fx.once(A.fx, { x: P.W.x, y: P.W.y + 0.12, z: P.W.z }, 0, 0, soundOf(sc)); } S.was = C;
  S.frog.update(t, dt, null, { mode: 'idle', speed: 0, energy: 1, face: faceFor(P.feel, NONE), ...motionOf(P) }); S.props.update(sc.at || 'x', sc, P, C, { x: 0, y: 0, z: 0, yaw: 0, size: 1 }, true); S.fx.update(t, dt, sc.act === 'drill' && C.part === 'do' ? 'rub' : null, { x: 0, y: -0.2, z: 0.66, yaw: 0 });
  const out = !far ? 0 : C.part === 'do' ? smoothly((P.T.fly || P.W.fly || 0) * 1.6) : C.part === 'see' ? 1 : C.part === 'after' ? 1 - smoothly(C.u * 3 - 0.6) : 0, reach = sc.act === 'shoot' ? 0.95 : 0.75; // the picture draws back to show where it came down
  const d = far ? 8.6 + out * 6 * reach : 6.6, turn = S.turn + (far ? 0.75 : 0); S.cam.position.set(Math.sin(turn) * d, 2.3, Math.cos(turn) * d + (far ? 1.4 + out * 3.4 * reach : 0.4)); S.cam.lookAt(0, 0.92, far ? 1.5 + out * 3.4 * reach : 0.55);
  const w = canvas.clientWidth, h = canvas.clientHeight, p = R.getPixelRatio(); if (w && h && (canvas.width !== Math.floor(w * p) || canvas.height !== Math.floor(h * p))) { R.setSize(w, h, false); S.cam.aspect = w / h; S.cam.updateProjectionMatrix(); } R.render(S.stage, S.cam); return C;
}
export function watch(sc, when = '') {
  try { if (!R) begin(); } catch { return false; }
  const old = document.getElementById('watch'); if (old) old.remove(); const el = (tag, cls, text) => { const x = document.createElement(tag); if (cls) x.className = cls; if (text) x.textContent = text; return x; }, back = document.activeElement;
  const box = el('dialog', 'watchbox'), said = el('p', 'watchsaid'), row = el('div', 'watchrow'), again = el('button', 'more', 'Play it again'), shut = el('button', 'more', 'Close'); box.id = 'watch'; box.setAttribute('aria-label', 'Something he tried, played again'); again.type = shut.type = 'button'; said.setAttribute('aria-live', 'polite');
  const css = el('style'); css.textContent = '.watchbox{position:fixed;inset:0;margin:auto;width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);box-sizing:border-box;padding:12px;border:0;border-radius:14px;background:#fbfcf7;color:#22301f;font:16px/1.45 Georgia,serif;overflow:auto}.watchbox::backdrop{background:rgba(20,28,20,.55)}.watchbox canvas{display:block;width:100%;height:min(52dvh,380px);border-radius:10px;touch-action:pan-y}.watchsaid{min-height:4.4em;margin:10px 2px;text-wrap:pretty}.watchrow{display:flex;gap:8px;align-items:center;justify-content:space-between}.watchrow button{min-height:44px;padding:0 16px;font:15px Georgia,serif;color:#22301f;background:#eef2e6;border:1px solid #b9c6ae;border-radius:10px;cursor:pointer}.watchrow button:focus-visible{outline:2px solid #2f6b4a;outline-offset:2px}.watchwhen{font-size:13px;color:#5d695e}';
  row.append(again, el('span', 'watchwhen', when), shut); box.append(css, canvas, said, row); document.body.append(box); let t0 = performance.now(), last = t0; S.was = null;
  const total = lengthOf(sc), close = () => { box.close(); }; box.addEventListener('close', () => { box.remove(); if (back && back.isConnected) back.focus({ preventScroll: true }); }); shut.addEventListener('click', close); box.addEventListener('click', (e) => { if (e.target === box) close(); }); again.addEventListener('click', () => { t0 = performance.now(); S.was = null; }); box.showModal();
  let words = null; const draw = (ms) => { if (!canvas.isConnected || !box.open) return; requestAnimationFrame(draw); if (ms - last < 24) return; const dt = Math.min(0.1, (ms - last) / 1000), s = Math.min(total, Math.max(0, (ms - t0) / 1000)); last = ms; const C = moment(sc, s, dt, ms / 1000), w = saidAt(sc, C); if (w !== words) { words = w; said.textContent = w ? `“${w}”` : ''; } };
  requestAnimationFrame(draw); return true;
}
// his words go with his hands: first what he means to do, and once he has seen it, what he noticed
export const saidAt = (sc, C) => (C.part === 'see' || C.part === 'after' ? sc.after || null : sc.say || null);
window.rfWatch = { moment: (sc, s, dt, t) => { if (!R) begin(); return moment(sc, s, dt, t); }, canvas };
