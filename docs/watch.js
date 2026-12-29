// Looking at something he tried again: a small window with him, the very things he had, and what he did with them, played from beginning to end. It is a picture of what
// has been, on a stage of its own, and it changes nothing on the island. The frog cannot change this file.
import * as THREE from 'three';
import { makeFrog } from './frog.js?v=20261221zzzzzzzzzzzzt';
import { NONE } from './face.js?v=20261221zzzzzzzzzzzzt';
import { bodyOf } from './creations.js?v=20261221zzzzzzzzzzzzt';
import { makeWorkFx, KINDS } from './workfx.js?v=20261221zzzzzzzzzzzzt';
import { openStage, turnable, fit, showIn, applyReplayEnvironment, replayEnvironment } from './stage.js?v=20261221zzzzzzzzzzzzt';
import { clock, stand, landed, noiseOf, makeProps, motionOf, lengthOf, faceFor, heatNow, makeEase } from './scene.js?v=20261221zzzzzzzzzzzzt';
let R = null, S = null, canvas = null; const soft = makeEase();
export const drawn = (o) => { const f = window.rfThing; if (!o.model && o.kind) { const b = bodyOf({ ...o, madeAt: 1 }); if (b) return b; } return f(o); };
function begin() {
  const O = openStage(THREE), stage = O.stage; R = O.R; canvas = O.canvas;
  const frog = makeFrog(); stage.add(frog.group); const cam = new THREE.PerspectiveCamera(30, 1.3, 0.1, 60);
  S = { stage, stageParts: O, frog, cam, props: makeProps(THREE, stage, drawn), fx: makeWorkFx(THREE, stage, (n) => window.dispatchEvent(new CustomEvent('rf-work', { detail: n }))), was: null, turn: 0.42 };
  turnable(canvas, S);
}
const smoothly = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };
// one moment of it, s seconds in: also used for still pictures
export function moment(sc, s, dt, t) {
  if (S.environment !== sc.environment || !S.presented) { applyReplayEnvironment(S.stageParts,sc.environment); S.environment=sc.environment; S.presented=true; }
  const C = clock(sc, s), P = soft(sc, C, stand(sc, C, t), t), far = sc.act === 'throw' || sc.act === 'shoot'; if (landed(sc, S.was, C)) { const A = noiseOf(sc, S.was, C); S.fx.once(A.fx, { x: P.W.x, y: P.W.y + 0.12, z: P.W.z }, 0, 0, A.snd); } S.was = C;
  S.frog.update(t, dt, null, { mode: 'idle', speed: 0, energy: 1, face: faceFor(P.feel, NONE), ...motionOf(P) }); S.props.update(sc.at || 'x', sc, P, C, { x: 0, y: 0, z: 0, yaw: 0, size: 1 }, true); S.fx.update(t, dt, heatNow(sc, C), { x: P.W.x, y: -0.2, z: P.W.z - 0.74, yaw: 0 });
  const out = !far ? 0 : C.part === 'do' ? smoothly((P.T.fly || P.W.fly || 0) * 1.6) : C.part === 'see' ? 1 : C.part === 'after' ? 1 - smoothly(C.u * 3 - 0.6) : 0, reach = sc.act === 'shoot' ? 0.95 : 0.75; // the picture draws back to show where it came down
  const d = far ? 8.6 + out * 6 * reach : sc.legs ? 6.4 : 6.6, turn = S.turn + (far ? 0.75 : 0); S.cam.position.set(Math.sin(turn) * d, 2.3, Math.cos(turn) * d + (far ? 1.4 + out * 3.4 * reach : 0.4)); S.cam.lookAt(0, sc.legs ? 0.68 : 0.92, far ? 1.5 + out * 3.4 * reach : 0.55);
  fit(R, canvas, S.cam); R.render(S.stage, S.cam); return C;
}
export function watch(sc, when = '') {
  try { if (!R) begin(); } catch { return false; }
  return showIn(canvas, { label: 'Reconstruction of something he tried', when: [when,replayEnvironment(sc.environment).label].filter(Boolean).join(' · '), total: lengthOf(sc), again: () => { S.was = null; }, draw: (s, dt, t) => { const w = saidAt(sc, moment(sc, s, dt, t)); return w ? `“${w}”` : ''; } });
}
// his words go with his hands: first what he means to do, and once he has seen it, what he noticed
export const saidAt = (sc, C) => (C.part === 'see' || C.part === 'after' ? sc.after || null : sc.say || null);
window.rfWatch = { moment: (sc, s, dt, t) => { if (!R) begin(); return moment(sc, s, dt, t); }, get canvas() { return canvas; } };
