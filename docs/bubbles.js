// The words and little marks that float over them: what he says and dreams, what he is thinking of, what Quill says back, z's and book marks.
// Drawing only, and nothing here decides anything. The frog cannot change this file.
import * as THREE from 'three';
import * as life from './life.js?v=20261221zzzzzzzzzzzzt';
import { keepOnScreen, inSight } from './screen.js?v=20261221zzzzzzzzzzzzt';
import { written } from './belly.js?v=20261221zzzzzzzzzzzzt';
import { spelt } from './unsteady.js?v=20261221zzzzzzzzzzzzt';
import { makeReader } from './chat.js?v=20261221zzzzzzzzzzzzt';
import { topicsFor, makeThoughtCloud } from './thoughtcloud.js?v=20261221zzzzzzzzzzzzt';
const id = (x) => document.getElementById(x);
export function makeBubbles(camera, clip, { tall = () => [], built = () => [], high = null } = {}) {
  const bubble = id('bubble'), qbubble = id('qbubble'), zzz = id('zzz'), grr = id('grr'), fxread = id('fxread'), fxline = id('fxline'), burrowC = life.HOME, headPos = new THREE.Vector3(), tcloud = makeThoughtCloud(), read = makeReader();
  let lastSaid = null, lastQSays = null, lastFTalk = null, lastQReply = null, qTalking = false, qThoughtAt = 0, qThoughtUntil = 0, qReplyAt = 0, qReplyUntil = 0;
  // his words fade out when the view has gone off to somebody else far away, or when a tree, a building or a hill is in front of him. One that only slips past does not count
  let shut = false, sinceT = 0; const atHim = new THREE.Vector3();
  function sight(t, look, x, y, z) {
    const why = look ? inSight(camera.position, look, atHim.set(x, y, z), tall(), built(), high) : '', back = atHim.set(x, y, z).project(camera).z > 1, off = !!why || back;
    if (off === shut) sinceT = t; else if (why === 'far' || back || t - sinceT > 0.4) { shut = off; sinceT = t; }
    for (const el of [bubble, zzz, grr, fxread, fxline]) if (el) el.style.opacity = shut ? '0' : '';
    return !shut;
  }
  return function update({ burst, growl, look, p, t, now, fx, fz, gy, sleepIn, beat, fbeat, fname, fpos, tk, qs, quillState, liveDream, act, liveBubble, curThought, curInterests }) {
    // when the hedgehog visits they really talk: one line at a time, each over the one who says it
    let qSays = null, frogSays = null;
    if (beat) { if (beat.who === 'quill') qSays = beat.text; else frogSays = beat.text; }
    const other = !beat && fbeat && fbeat.who !== 'frog' ? fbeat.text : null; if (!beat && fbeat && fbeat.who === 'frog') frogSays = fbeat.text; // one of the others
    let saidNow = null; const seenHim = sight(t, look, fx, 1.8 + (gy || 0), fz);
    if (bubble) {
      // asleep, what it dreams floats over it in a cloud
      const dreamText = (p.sleeping || p.mode === 'nap') && liveDream && act && liveDream.actStart === act.start ? liveDream.text : null;
      const said = beat || fbeat ? frogSays : read(dreamText || p.text || (liveBubble && now < liveBubble.until ? liveBubble.text : null), now, !!dreamText);
      saidNow = said;
      bubble.classList.toggle('dream', !!dreamText);
      if (said !== lastSaid) { lastSaid = said; if (said) window.dispatchEvent(new CustomEvent('frog-say', { detail: said })); }
      if (said) {
        headPos.set(fx, dreamText ? 2.5 : 2.1, fz).project(camera);
        bubble.style.display = 'block';
        bubble.textContent = said;
        bubble.style.left = ((headPos.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        bubble.style.top = ((-headPos.y * 0.5 + 0.5) * window.innerHeight) + 'px'; keepOnScreen(bubble);
      } else bubble.style.display = 'none';
    }
    // sitting and thinking: a cloud of little pictures shows what is on his mind
    {
      const sitting = !p.sleeping && !saidNow && (p.mode === 'think' || p.mode === 'sit' || p.mode === 'bench');
      const sheet = id('sheet'), hud = id('hud'), reading = (sheet && sheet.style.display === 'block') || (hud && hud.classList.contains('full')); // an open card, or the panel opened out, has the whole view
      if (sitting && curThought && !reading) {
        headPos.set(fx, 2.45, fz).project(camera); const seen = seenHim && headPos.z < 1 && Math.abs(headPos.x) < 0.95 && headPos.y > -0.72 && headPos.y < 1; // only while he is in the picture
        const topics = topicsFor(curThought.text, [p.label || '', ...curInterests]);
        if (!seen) tcloud.hide(); else tcloud.show((headPos.x * 0.5 + 0.5) * window.innerWidth, (-headPos.y * 0.5 + 0.5) * window.innerHeight, topics.length ? topics : [{ icon: '💭', label: 'just thinking' }]);
      } else tcloud.hide();
    }
    // his own thoughts and replies float over him too, so he is plainly someone with a mind of his own
    qTalking = !!qSays;
    if (qSays !== lastQSays) { lastQSays = qSays; if (qSays) window.dispatchEvent(new CustomEvent('rf-say', { detail: { who: 'quill', text: qSays } })); }
    if (frogSays !== lastFTalk) { lastFTalk = frogSays; if (frogSays && tk && qs.visiting) window.dispatchEvent(new CustomEvent('rf-say', { detail: { who: 'frog', text: frogSays } })); }
    if (quillState && quillState.thought && quillState.thought.at > qThoughtAt) { qThoughtAt = quillState.thought.at; if (now - qThoughtAt < 5 * 60000) qThoughtUntil = now + 12000; }
    if (quillState && quillState.reply && quillState.reply.at > qReplyAt) { qReplyAt = quillState.reply.at; if (now - qReplyAt < 5 * 60000) qReplyUntil = now + 22000; }
    const qReply = now < qReplyUntil && quillState && quillState.reply ? quillState.reply.text : null;
    if (qReply !== lastQReply) { lastQReply = qReply; if (qReply) window.dispatchEvent(new CustomEvent('rf-say', { detail: { who: 'quill', text: qReply } })); }
    const qThought = !qSays && !qReply && !qs.asleep && now < qThoughtUntil && quillState && quillState.thought ? quillState.thought.text : null;
    if (qbubble) {
      const qText = other || qSays || qReply || qThought; if (other && fpos) headPos.set(fpos.x, fpos.y + (fname === 'owl' ? 1.05 : 0.75), fpos.z).project(camera); else headPos.set(qs.x, qs.y, qs.z).project(camera);
      // what he only thinks is a line over his head while he is in the picture, and the rest of it is on his card. What he says is a little longer
      const there = headPos.z < 1 && Math.abs(headPos.x) < 0.98 && Math.abs(headPos.y) < 0.9, sheet = id('sheet'), hidden = !qText || (!other && !qSays && !qReply && !there) || (sheet && sheet.style.display === 'block');
      if (!hidden) {
        qbubble.style.display = 'block';
        qbubble.classList.toggle('thought', !other && !qSays && !qReply);
        qbubble.replaceChildren();
        const nm = document.createElement('b'); nm.textContent = other ? `the ${fname}` : ((quillState && quillState.name) || 'Quill') + (qSays || qReply ? '' : ' thinks');
        qbubble.append(nm, document.createTextNode(clip(qText, other || qSays ? 220 : qReply ? 200 : 64)));
        qbubble.style.left = ((headPos.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        qbubble.style.top = ((-headPos.y * 0.5 + 0.5) * window.innerHeight) + 'px'; keepOnScreen(qbubble);
      } else qbubble.style.display = 'none';
    }
    if (grr) { // his belly, written small beside it, for whoever has the sound off
      if (burst) {
        headPos.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).setLength(0.75).add(atHim.set(fx, 1.45 + (gy || 0), fz)).project(camera); const w = spelt(burst); if (grr.textContent !== w) grr.textContent = w;
        grr.style.display = 'block'; grr.style.fontSize = `${Math.round(12 + 7 * burst.k)}px`; grr.style.left = `${Math.min((headPos.x * 0.5 + 0.5) * window.innerWidth, window.innerWidth - (grr.offsetWidth || 90) - 10)}px`; grr.style.top = `${(-headPos.y * 0.5 + 0.5) * window.innerHeight}px`;
        grr.style.transform = `translate(0, ${(-14 * burst.u).toFixed(1)}px) rotate(${burst.kind === 'hic' ? -8 : 4}deg)`; grr.style.filter = `opacity(${Math.min(1, burst.u * 10, (1 - burst.u) * 3).toFixed(2)})`;
      } else if (growl) {
        headPos.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).setLength(0.98).add(atHim.set(fx, 0.5 + (gy || 0), fz)).project(camera); if (grr.textContent !== written(growl)) grr.textContent = written(growl);
        grr.style.display = 'block'; grr.style.fontSize = `${Math.round(11 + 8 * growl.k)}px`; grr.style.left = `${Math.min((headPos.x * 0.5 + 0.5) * window.innerWidth, window.innerWidth - (grr.offsetWidth || 90) - 10)}px`; grr.style.top = `${(-headPos.y * 0.5 + 0.5) * window.innerHeight}px`;
        grr.style.transform = `translate(${(Math.sin(growl.u * growl.ms * 0.041) * 2 * growl.k).toFixed(1)}px, ${(-10 * growl.u).toFixed(1)}px)`; grr.style.filter = `opacity(${Math.min(1, growl.u * 8, (1 - growl.u) * 4).toFixed(2)})`;
      } else if (grr.style.display !== 'none') grr.style.display = 'none';
    }
    if (zzz) {
      if ((p.sleeping && (sleepIn > 0.3 || p.away)) || p.mode === 'nap') { // wherever he sleeps: in his bed, or out under the sky
        const home = life.inHome(p) ? 0.2 : 0; headPos.set(fx - burrowC.ox * home, home ? 1.3 : 1.25 + (gy || 0), fz - burrowC.oz * home).project(camera);
        zzz.style.display = 'block';
        zzz.style.left = ((headPos.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        zzz.style.top = ((-headPos.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      } else zzz.style.display = 'none';
    }
    if (fxread) {
      // at the cafe screen, or reading: little marks drift up above his head, the way z's do when he sleeps
      const lab = String(p.label || '');
      const atPc = !p.sleeping && life.inCafe(p) && Math.hypot(p.x - life.CAFE.pc.x, p.z - life.CAFE.pc.z) < 1.3;
      const kind = p.mode === 'walk' ? '' : p.mode === 'type' || atPc || /cafe screen|looking things up/.test(lab) ? '💻' : p.mode === 'readbook' ? '📖' : ''; // not on his way there
      if (kind && !p.sleeping) {
        if (fxread.dataset.k !== kind) { fxread.dataset.k = kind; for (const i of fxread.children) i.textContent = kind; }
        headPos.set(fx, 1.5, fz).project(camera);
        fxread.style.display = document.getElementById('fxline') && document.getElementById('fxline').style.display === 'block' ? 'none' : 'block';
        fxread.style.left = ((headPos.x * 0.5 + 0.5) * window.innerWidth) + 'px';
        fxread.style.top = ((-headPos.y * 0.5 + 0.5) * window.innerHeight) + 'px';
        if (fxline) { fxline.style.left = fxread.style.left; fxline.style.top = fxread.style.top; }
      } else fxread.style.display = 'none';
    }
    return qTalking;
  };
}
