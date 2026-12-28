// The radio on the page: the player bar, the dial (LW, MW and FM) and the sound. A visitor who switches the sound on hears what the frog
// has on, or turns the dial and hears whatever really sits on that spot. Nothing here decides anything for the frog.
<<<<<<< HEAD
import { makeRadioAudio, BANDS, houseStation, period } from './radio.js?v=20261221zzzzzzzzzzzzr';
import { WAVES, dialText, stationAtDial, signalAt, longwaveNote } from './dial.js?v=20261221zzzzzzzzzzzzr';
import { weatherSentence } from './life.js?v=20261221zzzzzzzzzzzzr';
=======
import { makeRadioAudio, BANDS, houseStation, period } from './radio.js?v=20261221zzzzzzzzzzzzs';
import { WAVES, STATIONS, dialText, stationAtDial, signalAt } from './dial.js?v=20261221zzzzzzzzzzzzs';
import { weatherSentence } from './life.js?v=20261221zzzzzzzzzzzzs';
>>>>>>> origin/main

function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

export function makeRadioUI({ getLive, getStatus }) {
  const radioEl = document.getElementById('radiobox');
  const radioBtn = document.getElementById('radiosound');
  const radioAudio = makeRadioAudio();
  let radioKey = '';
  let radioPlay = null;
  // a saved bit from the catalogue can be played again
  window.addEventListener('radio-play', async (e) => {
    if (!radioAudio.enabled) { await radioAudio.enable(true); if (radioBtn) { radioBtn.textContent = 'radio sound on'; radioBtn.classList.add('on'); } }
    radioPlay = { st: e.detail, until: Date.now() + 4 * 60000 };
    radioKey = ''; showRadio();
  });
  // a station picked from the list in the Radio tab
  window.addEventListener('radio-tune', (e) => { const d = e.detail || {}; if (WAVES[d.wave] && Number.isFinite(d.freq)) { radioPlay = null; userTune = { wave: d.wave, freq: d.freq }; applyDial(true); } });
  // the player sits in the Radio tab while that is open, and goes back to its own place afterwards
  const spot = document.createComment('radio');
  function dock(host) { if (!radioEl) return; if (host) { if (!spot.parentNode) radioEl.before(spot); host.append(radioEl); } else if (spot.parentNode) { spot.after(radioEl); spot.remove(); window.dispatchEvent(new Event('radio-home')); } }
  function showRadio() {
    const live = getLive(), lastStatus = getStatus();
    const R = live && live.radio;
    if (radioPlay && Date.now() > radioPlay.until) radioPlay = null;
    const frogOn = R && R.now && Date.now() < R.now.until && lastStatus && /radio/.test(lastStatus.label || '') ? R.now : null;
    const listening = radioPlay ? radioPlay.st : frogOn;
    // the radio keeps playing by itself when the frog is elsewhere, so a visitor with the sound on can always hear something
    const w = live && live.weather;
    const house = R && R.house && R.house.stream ? R.house : null;
    const st0 = listening || house || (live && live.radio ? houseStation(Date.now(), { weather: w ? weatherSentence(w) : '', period: period(Date.now()), hour: new Date().getUTCHours() }) : null);
    // a visitor who has turned the dial hears what is on that spot, instead of what the frog has on
    const st = userTune ? userStation() : st0;
    if (radioEl) radioEl.classList.toggle('on', !!st);
    if (!st) { radioKey = ''; radioAudio.stop(); return; }
    radioAudio.tune(st);
    // the bar is redrawn when the track changes too, not only when the station does
    const key = `${st.id}|${st.nowPlaying || st.title || ''}`;
    if (radioKey === key) return;
    radioKey = key;
    const band = BANDS[st.band] || { name: st.band === 'static' ? 'Static' : 'Radio', blurb: '' };
    // a slim player bar, like a station playing online: play button, what is on, and a little live equalizer
    const playBtn = el('button', 'play', radioAudio.enabled ? '■' : '▶');
    playBtn.title = radioAudio.enabled ? 'Stop the radio sound' : 'Listen in';
    playBtn.addEventListener('click', () => radioBtn && radioBtn.click());
    const meta = el('div', 'meta');
    const top = el('div', 'top'); top.append(el('span', 'air'), el('span', '', st.station ? st.station.name : band.name), el('span', '', st.station ? (st.station.country || '') : dialText(st.wave || 'FM', st.freq)), el('span', '', userTune ? '· tuned by you' : radioPlay ? '· replay' : frogOn ? '· the frog is listening' : '· playing by itself'));
    const lineEl = el('div', 'line', '');
    statusEl = el('div', 'rstate', '');
    rstate = { state: radioAudio.enabled && st.stream ? 'connecting' : '', name: null };
    meta.append(top, el('h3', '', st.nowPlaying || st.title || band.name), lineEl, statusEl);
    const eq = el('div', 'eq'); for (let i = 0; i < 5; i++) eq.append(el('i'));
    paintState();
    // the dial stays put while the rest is rebuilt, so dragging it is never interrupted
    for (const c of Array.from(radioEl.children)) if (c !== dialEl) c.remove();
    if (dialEl.parentNode !== radioEl) radioEl.append(dialEl);
    for (const c of [playBtn, meta, eq]) radioEl.insertBefore(c, dialEl);
    syncDial(st);
    // what the presenter is saying right now, roughly: it moves along every little while
    const lw = st.station && longwaveNote(st.station.name);
    const t0 = Date.now(), lines = st.station ? [`${st.nowPlaying ? `on ${st.station.name}` : 'live radio'}${lw ? `, ${lw.active ? lw.text : `${lw.text}, now over the internet`}` : ''}`] : (st.lines && st.lines.length ? st.lines : [st.extract || 'Static, and a little hum.']);
    swapped = null;
    const say = () => { if (swapped && radioAudio.enabled) { lineEl.textContent = 'live radio'; return; } const i = Math.min(lines.length - 1, Math.floor((Date.now() - t0) / 26000)); lineEl.textContent = radioAudio.enabled ? lines[i] : (lines[0] || '') ; };
    say(); clearInterval(radioTick); radioTick = setInterval(say, 3000);
  }
  let radioTick = null, swapped = null; // the name of another station, when his would not play here
  // an honest line about what you are really hearing: a stream that does not play on this device is said so, and the bars only move when there is sound
  let statusEl = null, rstate = { state: '', name: null, why: '' };
  function paintState() {
    if (!radioEl) return;
    const { state, name, why } = rstate;
    const msg = !radioAudio.enabled ? 'radio sound is off: press the play button to hear it' : state === 'connecting' ? 'connecting to the station...' : state === 'backup' ? `this station would not play on your device, so you are hearing ${name || 'another station'} instead` : state === 'fallback' ? 'this station would not play on your device, so the radio is making up its own sound instead' : '';
    if (statusEl) statusEl.textContent = msg;
    radioEl.classList.toggle('live', radioAudio.enabled && state !== 'connecting');
    const sb = document.getElementById('sound'); if (sb && /^sound on/.test(sb.textContent)) sb.textContent = !radioAudio.enabled ? 'sound on' : state === 'connecting' ? 'sound on \u00b7 finding the station' : state === 'backup' ? `sound on \u00b7 ${name || 'another station'}` : 'sound on';
  }
  window.addEventListener('radio-state', (e) => { rstate = e.detail || { state: '', name: null }; paintState(); });
  // ----- the dial: LW, MW and FM, a slider, and a readout. Moving it plays whatever really sits on that spot, or static between stations. -----
  let userTune = null;
  const dialEl = el('div', 'dial');
  const waveBtns = {};
  const waveRow = el('div', 'waves');
  for (const w of ['LW', 'MW', 'FM', 'SW']) { const b = el('button', '', w); b.addEventListener('click', () => { userTune = { wave: w, freq: userTune && userTune.wave === w ? userTune.freq : (WAVES[w].min + WAVES[w].max) / 2 }; applyDial(true); }); waveBtns[w] = b; waveRow.append(b); }
  const slider = document.createElement('input'); slider.type = 'range'; slider.className = 'tuner';
  const readout = el('span', 'readout', ''), who = el('span', 'tunedby', ''), backBtn = el('button', 'back', 'back to what he has on');
  backBtn.addEventListener('click', () => { userTune = null; radioKey = ''; showRadio(); });
  slider.addEventListener('input', () => { userTune = { wave: (userTune && userTune.wave) || curWave, freq: Number(slider.value) }; applyDial(false); });
  dialEl.append(waveRow, slider, el('div', 'dialtext', ''));
  dialEl.lastChild.append(readout, who, backBtn);
  let curWave = 'FM', tuneTimer = 0;
  const extraStations = () => { const live = getLive(); const R = live && live.radio; const out = (R && Array.isArray(R.discoveries) ? R.discoveries : []).filter((s) => s && s.freq && WAVES[s.wave] && /^https:\/\//.test(s.url || '')); for (const s of [R && R.house, R && R.now]) if (s && s.stream && s.station && s.freq && !out.some((x) => x.name === s.station.name)) out.push({ name: s.station.name, country: s.station.country, genre: s.station.genre, url: s.stream, wave: s.wave || 'FM', freq: s.freq }); return out; };
  function userStation() {
    const s = stationAtDial(userTune.wave, userTune.freq, extraStations());
    const base = { wave: userTune.wave, freq: userTune.freq };
    if (!s) return { ...base, id: `static:${userTune.wave}`, band: 'static', title: 'Static', station: null, stream: null, extract: 'Nothing here, only static.', lines: [] };
    return { ...base, freq: s.freq, id: `dial:${s.name}`, band: 'music', title: s.name, station: { name: s.name, country: s.country || '', genre: s.genre || '' }, stream: s.url, nowPlaying: null, lines: [] };
  }
  function applyDial(rebuild) {
    if (!radioAudio.enabled && radioBtn) radioBtn.click(); // turning the dial means you want to hear it
    clearTimeout(tuneTimer);
    tuneTimer = setTimeout(() => { radioKey = ''; showRadio(); }, rebuild ? 0 : 260);
    syncDial(userStation());
  }
  function syncDial(st) {
    const w = userTune ? userTune.wave : (st && st.wave) || 'FM';
    curWave = w;
    const W = WAVES[w];
    slider.min = W.min; slider.max = W.max; slider.step = W.step;
    const f = userTune ? userTune.freq : (st && st.freq) || W.min;
    if (document.activeElement !== slider) slider.value = f;
    for (const k of Object.keys(waveBtns)) waveBtns[k].classList.toggle('on', k === w);
    readout.textContent = dialText(w, Number(slider.value));
    who.textContent = userTune ? ' · tuned by you' : ' · tuned by the frog';
    backBtn.style.display = userTune ? '' : 'none';
    const sig = userTune ? signalAt(w, Number(slider.value), extraStations()) : 1;
    dialEl.style.setProperty('--sig', String(sig));
  }
  // the chosen station would not play in this browser, so another real one is on: say which
  window.addEventListener('radio-backup', (e) => { const sp = radioEl && radioEl.querySelectorAll('.top span'); if (sp && sp[1] && e.detail) { sp[1].textContent = e.detail.name; if (sp[2]) sp[2].textContent = e.detail.country || ''; const h = radioEl.querySelector('h3'), l = radioEl.querySelector('.line'); if (h) h.textContent = e.detail.name; swapped = e.detail.name; if (l) l.textContent = 'live radio'; } });
  if (radioBtn) radioBtn.addEventListener('click', async () => {
    const on = await radioAudio.enable(!radioAudio.enabled);
    radioBtn.textContent = on ? 'radio sound on' : 'radio sound off';
    radioBtn.classList.toggle('on', on);
    radioKey = '';
    showRadio();
  });
  return { show: showRadio, dock, listen(want = true) { if (radioAudio.enabled !== want && radioBtn) radioBtn.click(); } };
}
