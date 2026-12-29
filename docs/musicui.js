// The Music tab, and the wire between his hands and the speakers. What he plays on the island is heard as he plays it. The tunes he has made are kept here, each drawn
// out sound by sound, and anybody can listen to one again whenever they like, whether he is awake or not. The frog cannot change this file.
import { KINDS, SELF, soundOf, soundsIn, perform, lengthOf, fiddle, PACE } from './music.js?v=20261221zzzzzzzzzzzzt';
import { makeBand } from './synth.js?v=20261221zzzzzzzzzzzzt';
const TINT = ['#b5623c', '#3f7f8c', '#c79a34', '#6d8b4a', '#8a5a86', '#4f6fa3', '#a8485c'], NAMES = { drum: 'drum', shell: 'hollow shell', pot: 'clay pot drum', slit: 'log drum', rattle: 'rattle', rasp: 'rasp', clappers: 'clappers', stones: 'ringing stones', bars: 'wooden bars', chimes: 'chimes', flute: 'flute', whistle: 'whistle', panpipe: 'pan pipes', horn: 'horn', bow: 'string bow', strings: 'strings', roarer: 'bullroarer', friction: 'friction drum', self: 'his own hands, feet and voice', struck: 'something of his own' };
let band = null, again = null; // again: a tune somebody is listening to on the page
export function wireMusic(sound) {
  band = makeBand(() => sound.audio); let tapAt = 0;
  window.addEventListener('pagehide', () => stopTune());
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopTune(); });
  window.addEventListener('rf-music', (e) => { const d = e.detail || {}; if (!sound.enabled || again) return; if (d.stop) return band.hush(); if (d.warm) return band.warm(d.sound, d.warm); if (d.hit) band.hit(d.sound, d.hit, d.inS, { gain: d.near }); });
  // at something that sounds, but only looking it over: a few taps now and then
  window.addEventListener('frog-status', (e) => { const s = e.detail; if (s.mode !== 'tinker' || !s.thing || !sound.enabled || again || Date.now() - tapAt < 9000) return; const c = ((wireMusic.live && wireMusic.live.creations) || []).find((x) => x.id === s.thing), S = soundOf(c); if (!S) return; tapAt = Date.now(); for (const x of perform(fiddle(S, [], Math.floor(tapAt / 9000)), S, 0.3).filter((q) => q.t < 2)) band.hit(S, x, x.t + 0.05, { gain: 0.6 }); });
}
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
// a line for each sound in it, the deep ones at the bottom, with a dot for every stroke as long as it lasts
function score(canvas, tune, S, evs, at) {
  const w = canvas.clientWidth || 320, order = soundsIn(S).map(([c]) => c), used = [...new Set(evs.map((e) => (e.v === 'foot' ? 'foot' : /^h\d/.test(e.v) ? 'hum' : e.v)))], deep = (v) => (v === 'foot' ? -1 : v === 'hum' ? 99 : S.notes ? Number(v) : ['d', 'g', 's', 'p', 'm', 'w'].includes(v) ? 0 : 1 + order.indexOf(v)), lanes = used.sort((a, b) => deep(b) - deep(a)), h = Math.max(44, lanes.length * 15 + 16), k = window.devicePixelRatio || 1, L = lengthOf(tune);
  if (canvas.width !== Math.round(w * k)) { canvas.style.height = `${h}px`; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); } const g = canvas.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); const X = (t) => 8 + (t / L) * (w - 16);
  tune.order.forEach((id, i) => { const x = X((i * L) / tune.order.length); g.fillStyle = i % 2 ? 'rgba(120,110,80,.07)' : 'rgba(120,110,80,.13)'; g.fillRect(x, 0, (w - 16) / tune.order.length, h); g.fillStyle = 'rgba(90,85,65,.6)'; g.font = '10px Georgia,serif'; g.fillText(id, x + 3, 10); });
  for (const e of evs) { const lane = lanes.indexOf(e.v === 'foot' ? 'foot' : /^h\d/.test(e.v) ? 'hum' : e.v), y = 19 + lane * 15 - (/^h\d/.test(e.v) ? (Number(e.v[1]) - 3) * 1.6 : 0), on = at !== null && at >= e.t && at < e.t + Math.max(0.16, e.dur), r = 2 + 3.4 * e.vel + (on ? 2 : 0), long = S.notes || /^h\d/.test(e.v) ? Math.max(0, X(e.t + e.dur) - X(e.t) - 2) : 0; g.globalAlpha = on ? 1 : at === null || at < e.t ? 0.8 : 0.45; g.fillStyle = e.v === 'foot' ? '#7b7360' : TINT[(S.notes ? Number(e.v) - 1 : Math.max(0, order.indexOf(e.v))) % TINT.length]; g.beginPath(); if (long > r * 2) g.roundRect ? g.roundRect(X(e.t) - r, y - r * 0.8, long, r * 1.6, r * 0.8) : g.rect(X(e.t) - r, y - r, long, r * 1.6); else g.arc(X(e.t), y, r, 0, 7); g.fill(); }
  g.globalAlpha = 1; if (at !== null) { g.fillStyle = 'rgba(60,50,30,.55)'; g.fillRect(X(Math.min(at, L)), 0, 1.4, h); }
}
export function stopTune(message = '') {
  if (!again) return;
  const a = again; again = null;
  band?.hush(); cancelAnimationFrame(a.raf); clearInterval(a.timer);
  a.done(message);
}
// A tap may need to resume even an already-enabled AudioContext (notably
// Safari after a background/lock interruption). Don't leave a dead "stop"
// button on screen when the browser refuses or hangs waiting to resume.
async function readyAudio(ctx) {
  let timer;
  try {
    await Promise.race([ctx.turnOn(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Audio did not start')), 2500); })]);
    const audio = ctx.sound.audio;
    return audio?.ac.state === 'running' ? audio.ac : null;
  } catch { return null; } finally { clearTimeout(timer); }
}
const unavailable = 'Sound could not start. Tap listen to try again.';
async function playTune(tune, S, ctx, draw, started, done) {
  stopTune();
  const session = { done, raf: 0, timer: 0 }; again = session;
  const ac = await readyAudio(ctx);
  if (again !== session) return; // stopped or another tune chosen while opening audio
  if (!ac || !band) return stopTune(unavailable);
  const evs = perform(tune, S, Math.max(0.55, tune.ease || 0.6), 'page'), L = lengthOf(tune);
  try { band.warm(S, evs); } catch { return stopTune(unavailable); }
  const t0 = ac.currentTime + 0.25; let i = 0, last = ac.currentTime, moved = Date.now();
  started();
  // Laid down a little ahead of time on the sound's own clock. A stopped
  // clock, audio interruption or detached card also terminates playback.
  const feed = () => {
    if (again !== session) return;
    if (!ctx.sound.enabled || ac.state !== 'running') return stopTune('Playback was interrupted. Tap listen to start again.');
    const clock = ac.currentTime, now = clock - t0;
    if (clock > last) { last = clock; moved = Date.now(); }
    if (Date.now() - moved > 2500) return stopTune('Playback was interrupted. Tap listen to start again.');
    try {
      while (i < evs.length && evs[i].t < now + 0.6) { if (!band.hit(S, evs[i], evs[i].t - now)) return stopTune(unavailable); i += 1; }
    } catch { return stopTune(unavailable); }
    if (now > L + 1.2) stopTune();
  };
  const tick = () => { if (again !== session) return; draw(evs, ac.currentTime - t0); session.raf = requestAnimationFrame(tick); };
  feed(); if (again === session) { session.timer = setInterval(feed, 120); tick(); }
}
export function renderMusic(view, L, el, ago, ctx) {
  stopTune(); view.replaceChildren(); const M = (L && L.music) || {}, tunes = (M.tunes || []).slice().reverse(), kit = M.kit || [];
  const top = el('div', 'entry'); top.append(el('h2', '', 'HIS MUSIC')); if (!tunes.length) top.append(el('p', 'quiet', 'He has not made a tune yet. When he does, it will be kept here, and you can listen to it whenever you like.')); if (M.now) top.append(el('p', '', `He is playing just now: ${M.now}.`)); view.append(top);
  for (const t of tunes) {
    const e = el('div', 'entry'), c = document.createElement('canvas'), b = el('button', 'play', '▶ listen'), S = t.sound, evs = perform(t, S, Math.max(0.55, t.ease || 0.6), 'page'); c.style.cssText = 'width:100%;max-width:560px;display:block;margin:.35em 0;border-radius:6px'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${t.name}, drawn out sound by sound`);
    const status = el('p', 'quiet'); status.hidden = true; status.setAttribute('role', 'status');
    const rest = (message = '') => { b.textContent = '▶ listen'; status.textContent = message; status.hidden = !message; score(c, t, S, evs, null); };
    let on = false;
    b.addEventListener('click', () => {
      if (on) { stopTune(); return; }
      on = true; status.hidden = true; b.textContent = '■ starting…';
      playTune(t, S, ctx, (v, at) => score(c, t, S, v, at), () => { b.textContent = '■ stop'; }, message => { on = false; rest(message); });
    });
    e.append(el('h3', '', t.name), el('p', 'quiet', `On ${t.on}, ${t.pace}, ${clock(lengthOf(t))}. He made it ${ago(t.at)}${t.plays > 1 ? ` and has played it ${t.plays} times` : ''}${t.version > 1 ? `, and changed it ${t.version === 2 ? 'once' : `${t.version - 1} times`} since` : ''}.`), c, b, status); if (t.why) e.append(el('p', '', `“${t.why}”`)); view.append(e); requestAnimationFrame(() => { if (!on) rest(); });
  }
  if (kit.length) { const e = el('div', 'entry'); e.append(el('h2', '', 'WHAT HE CAN PLAY')); for (const k of kit) { const S = k.sound; e.append(el('h3', '', k.name), el('p', 'quiet', `${KINDS[S.kind].words[0].toUpperCase()}${KINDS[S.kind].words.slice(1).replace('your own', 'his own')}${S.slack ? ', but it is damp and sounds dull' : ''}. Sounds he has found in it so far:`)); const row = el('div', ''); for (const v of k.knows) { const w = (soundsIn(S).find(([x]) => x === v) || [])[1] || v, b = el('button', 'play', S.notes ? v : w.replace(/^(the|a|an|one) /, '').split(',')[0]); b.addEventListener('click', async () => { stopTune(); const ac = await readyAudio(ctx); if (!ac || !b.isConnected) return; band?.hit(S, { v, vel: 0.8, dur: 0.5, t: Math.random() }, 0.02); }); row.append(b, document.createTextNode(' ')); } e.append(row); } view.append(e); }
}
export const kindName = (k) => NAMES[k] || k, paces = PACE, own = SELF;
