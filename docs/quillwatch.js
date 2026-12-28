// Looking again at something Quill did: a small window with him in it and the very things he had, played from beginning to end, with what came of it in the words that were
// written down. It is a picture of what has been, and it changes nothing on the island. Nobody on the island can change this file.
import * as THREE from 'three';
import * as life from './life.js?v=20261221zzzzzzzzzzzzn';
import { makeQuill } from './quill.js?v=20261221zzzzzzzzzzzzn';
import { jobOf, pose } from './quillmoves.js?v=20261221zzzzzzzzzzzzn';
import { play, lengthOf } from './quillscene.js?v=20261221zzzzzzzzzzzzn';
import { makeWorkFx } from './workfx.js?v=20261221zzzzzzzzzzzzn';
import { openStage, turnable, fit, showIn } from './stage.js?v=20261221zzzzzzzzzzzzn';
let V = null;
function begin() {
  const { R, stage, canvas, shade } = openStage(THREE, 0.62), S = { R, stage, canvas, shade, cam: new THREE.PerspectiveCamera(30, 1.3, 0.1, 60), turn: 0.85, hit: '' }; S.quill = makeQuill(THREE, stage, life); S.fx = makeWorkFx(THREE, stage, (n) => window.dispatchEvent(new CustomEvent('rf-work', { detail: n })));
  turnable(canvas, S); return S;
}
const JOB_S = 12, bare = (d) => ({ kind: d.kind, text: '', start: 0, end: 1, mode: '' });
export function moment(d, s, dt, t) {
  if (!V) V = begin(); const sc = d.sc, id = `w${d.at}`, job = sc ? null : jobOf(bare(d), 0), S = sc ? play(sc, s) : { P: pose(job, s), x: 0, z: 0, yaw: 0, walk: 0 }; V.quill.show(S, t, dt, sc, id, window.rfThing);
  const h = S.P.hit ? `${S.P.hit.k}${S.P.hit.n}` : ''; if (h && h !== V.hit) V.fx.once(S.P.hit.k, { x: S.x, y: 0.1, z: S.z + 0.7 }, S.yaw, 0, null); V.hit = h; V.fx.update(t, dt, null, { x: 0, y: 0, z: 0, yaw: 0 });
  V.shade.position.set(S.x, 0.01, S.z); fit(V.R, V.canvas, V.cam);
  const N = sc && sc.act === 'build', a = V.turn + (N ? 0.45 : 0), z = N ? 0.85 : 0.5, far = 4.4 * Math.max(1, 1.3 / V.cam.aspect); V.cam.position.set(Math.sin(a) * far, (N ? 0.38 : 0.45) * far, z + Math.cos(a) * far); V.cam.lookAt(0, 0.4, z); V.R.render(V.stage, V.cam); return S;
}
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
export function watchQuill(d, when = '') {
  try { if (!V) V = begin(); } catch { return false; } const total = d.sc ? lengthOf(d.sc) : JOB_S; V.hit = '';
  return showIn(V.canvas, { label: 'Something Quill did, played again', when, total, again: () => { V.hit = ''; }, draw: (s, dt, t) => { const S = moment(d, s, dt, t); return (d.sc ? ['see', 'after'].includes(S.part) : s > JOB_S * 0.6) ? d.came : `${cap(d.what)}.`; } });
}
window.rfQuillWatch = { moment, get canvas() { return V && V.canvas; } };
