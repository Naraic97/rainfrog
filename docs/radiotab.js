// The Radio tab: what is on, every station his radio can pick up, what he has made of what he heard, and the bits he saved. The frog cannot change this file.
<<<<<<< HEAD
import { BANDS, LEVEL_AT, LEVEL_WORDS } from './radio.js?v=20261221zzzzzzzzzzzzr';
import { STATIONS, WAVES, dialText, bandOfStation, longwaveNote } from './dial.js?v=20261221zzzzzzzzzzzzr';
=======
import { BANDS, LEVEL_AT, LEVEL_WORDS } from './radio.js?v=20261221zzzzzzzzzzzzs';
import { STATIONS, WAVES, dialText, bandOfStation } from './dial.js?v=20261221zzzzzzzzzzzzs';
>>>>>>> origin/main
const cap = (t) => { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }, list = (l) => (l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`), land = (c) => cap(String(c || '').replace(/^the /, ''));
const his = (t) => t.replace(/\bitself\b/g, 'himself').replace(/\bits\b/g, 'his').replace(/\bit\b/g, 'he').replace(/^has built/, 'has put up'), more = new Set(), FIRST = 12;
let set = null;
const heardOf = (R) => R.tuned || Object.fromEntries((R.recent || []).filter((e) => e.station).map((e) => [e.station, [1, e.at]]));
// what is in reach: everything near by from the start, and what is far off once there is a better aerial
const reaches = (R, s) => { if (s.own) return true; const b = BANDS[bandOfStation(s.name)]; return !b || !b.far || s.wave === 'MW' || R.level >= 4 || (R.found || []).includes(bandOfStation(s.name)); };
// the stations that are always there, and after them the ones he has come across himself
const everyOne = (R) => { const names = new Set(STATIONS.map((s) => s.name)); return [...STATIONS, ...(R.discoveries || []).filter((s) => s && s.name && s.freq && WAVES[s.wave] && !names.has(s.name)).map((s) => ({ ...s, own: true }))]; };
const tune = (s) => window.dispatchEvent(new CustomEvent('radio-tune', { detail: { wave: s.wave, freq: s.freq } }));
const card = (el, title) => { const d = el('div', 'entry'); d.append(el('h2', '', title)); return d; };
export function radioBand(L) {
  const R = L && L.radio; if (!R) return ['The radio', 'Waiting to hear from him.']; const n = Object.keys(heardOf(R)).length, now = R.now, on = now || R.house, name = on && on.station ? on.station.name : null, all = everyOne(R), own = all.filter((s) => s.own).length;
  return [now ? `He is listening to ${name || 'the radio'}` : name ? `The radio is on ${name}` : 'The radio is quiet', `${all.filter((s) => reaches(R, s)).length} stations are in reach of it, from ${new Set(all.map((s) => land(s.country)).filter(Boolean)).size} countries.${own ? ` ${own} of them he came across himself.` : ''} He has had ${n} on so far.`];
}
// what is on, and how far his radio has come
export function renderOnNow(view, L, el, ago, dock) {
  view.replaceChildren(); const R = L.radio; if (!R) { view.append(el('p', 'quiet', 'Waiting to hear from him.')); return; }
  const home = el('div', 'rhome'); dock(home); view.append(home);
  if (R.follow && R.follow.live) { const f = card(el, `Following along on ${R.follow.station}`); for (const n of R.follow.notes.slice(-4)) f.append(el('p', '', n.text)); view.append(f); }
  const likes = card(el, 'What he goes back to'), top = Object.entries(heardOf(R)).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]).filter((x) => x[1][0] > 1).slice(0, 5);
  for (const [n, [k, at]] of top) likes.append(el('p', '', `${n}, ${k} times, last ${ago(at)}`)); if ((R.favourites || []).length) likes.append(el('p', 'quiet', `The kinds he picks most: ${list(R.favourites.map((b) => BANDS[b].name))}.`));
  if ((R.shows || []).length) likes.append(el('p', '', `His shows: ${R.shows.map((s) => `${s.title} around ${String(s.hour).padStart(2, '0')}:00`).join(', ')}.`)); if (Object.keys(R.schedule || {}).length) likes.append(el('p', 'quiet', `His own listening times: ${Object.entries(R.schedule).map(([p, b]) => `${p}, ${BANDS[b].name}`).join('; ')}.`)); view.append(likes);
  if (R.programme) { const p = card(el, 'His own programme today'); p.append(el('p', 'q', R.programme.title)); if (R.programme.text) p.append(el('p', 'quiet', R.programme.text)); view.append(p); }
  const lv = card(el, 'How good his radio is'); lv.append(el('p', '', `Level ${R.level} of ${LEVEL_AT.length}, after ${R.listens} sittings.${R.next ? ` ${R.next} more to the next.` : ''}`)); const ol = el('ol', 'steps'); LEVEL_WORDS.forEach((w, i) => ol.append(el('li', i < R.level ? 'on' : '', `${cap(his(w))}${i < R.level ? '' : ` (at ${LEVEL_AT[i]} sittings)`}`))); lv.append(ol); view.append(lv);
}
const SAYS = { heard: 'Every station he has had on himself, the last one first.', own: 'Stations that turned up while he was turning the dial, the newest first. Each keeps its place from then on.', FM: 'Music, old favourites, and slow sounds of nature and the sky.', MW: 'The BBC and other stations from the United Kingdom. Many of them play only for somebody who is in the UK.', LW: 'Each sits on the frequency it really has or had. Where long wave has been switched off, you hear the same station over the internet.', SW: 'Stations from all over the world. They came within reach with his aerial.' }, NAMES = { FM: 'FM', MW: 'Medium wave', LW: 'Long wave', SW: 'Short wave' };
export function renderStations(view, L, el, ago, again) {
  view.replaceChildren(); const R = L.radio; if (!R) { view.append(el('p', 'quiet', 'Waiting to hear from him.')); return; }
  const H = heardOf(R), names = Object.keys(H); if (!set) set = names.length ? 'heard' : 'FM';
  const every = everyOne(R), known = new Map(every.map((s) => [s.name, s])), saved = new Map((R.catalogue || []).filter((c) => c.station).map((c) => [c.station.name, { name: c.station.name, country: c.station.country, genre: c.station.genre, freq: c.freq, wave: c.wave || 'FM', url: c.stream }]));
  const sets = { heard: names.sort((a, b) => H[b][1] - H[a][1]).map((n) => known.get(n) || saved.get(n) || { name: n }) }; for (const w of ['FM', 'MW', 'LW', 'SW']) sets[w] = every.filter((s) => s.wave === w).sort((a, b) => a.freq - b.freq);
  { const own = every.filter((s) => s.own).sort((a, b) => (b.at || 0) - (a.at || 0)); if (own.length) sets.own = own; else if (set === 'own') set = 'FM'; }
  const box = card(el, 'Stations'), row = el('div', 'chips'); for (const [k, l] of Object.entries(sets)) { const b = el('button', '', `${k === 'heard' ? 'He has heard' : k === 'own' ? 'He came across' : NAMES[k]} (${l.length})`); b.type = 'button'; b.dataset.key = `wave|${k}`; b.setAttribute('aria-pressed', String(k === set)); b.addEventListener('click', () => { set = k; again(); }); row.append(b); }
  const w = WAVES[set]; box.append(row, el('p', 'quiet', `${SAYS[set]}${w ? ` ${w.min} to ${w.max} ${w.unit}.` : ''}`)); const all = sets[set], tab = el('div', 'stations');
  for (const s of more.has(set) || all.length <= FIRST + 3 ? all : all.slice(0, FIRST)) {
    const r = el('div', 'station'), t = el('span'), h = H[s.name], near = !s.freq || reaches(R, s), lw = longwaveNote(s.name); t.append(el('b', '', s.name), el('small', '', [land(s.country), s.genre, lw ? lw.text : '', s.own && set !== 'own' ? 'he came across it' : '', s.ukOnly ? 'plays in the UK only' : '', near ? '' : 'out of reach until he has a better aerial'].filter(Boolean).join(', ')));
    if (h) t.append(el('small', 'heard', `He has had it on ${h[0] === 1 ? 'once' : `${h[0]} times`}, ${h[0] === 1 ? '' : 'last '}${ago(h[1])}`)); r.append(el('span', 'freq', s.freq ? dialText(s.wave, s.freq) : ''), t);
    if (known.has(s.name)) { const b = el('button', '', 'Listen'); b.type = 'button'; b.dataset.key = `listen|${s.name}`; b.setAttribute('aria-label', `Listen to ${s.name}`); b.addEventListener('click', () => { tune(s); for (const x of tab.querySelectorAll('button')) x.textContent = 'Listen'; b.textContent = 'Playing'; }); r.append(b); } tab.append(r);
  }
  box.append(tab); if (all.length > FIRST + 3) { const b = el('button', 'more', more.has(set) ? 'Show fewer' : `Show all ${all.length}`); b.type = 'button'; b.dataset.key = `all|${set}`; b.addEventListener('click', () => { if (more.has(set)) more.delete(set); else more.add(set); again(); }); box.append(b); } view.append(box);
}
export function renderHeard(view, L, el, ago) {
  view.replaceChildren(); const R = L.radio || {}, sat = (R.programmes || []).slice().reverse(), lately = (R.recent || []).slice().reverse();
  for (const p of sat) { const b = card(el, `${p.station}, ${p.minutes} minutes`); b.append(el('p', 'k', ago(p.at)), el('p', '', p.text)); if (p.mine) b.append(el('p', 'q', `“${p.mine}”`)); for (const k of p.kept || []) b.append(el('p', '', `He kept: ${k}`)); if (p.wonder) b.append(el('p', '', `He wants to know: ${p.wonder}`)); view.append(b); }
  if (lately.length) { const b = card(el, 'Turning the dial lately'); for (const e of lately) b.append(el('p', '', `${e.station || BANDS[e.band].name}, ${ago(e.at)}${e.thought ? `. “${e.thought}”` : ''}${e.solved ? ' He worked out the signal.' : ''}`)); view.append(b); }
  if (!sat.length && !lately.length) view.append(el('p', 'quiet', 'Nothing yet.'));
}
export function renderSaved(view, L, el, ago) {
  view.replaceChildren(); const C = ((L.radio || {}).catalogue || []).slice().reverse(); if (!C.length) view.append(el('p', 'quiet', 'Nothing saved yet.'));
  for (const c of C) { const d = card(el, c.title || 'Something he kept'), b = el('button', '', 'Play this station'); b.type = 'button'; d.append(el('p', 'k', `${c.station ? c.station.name : BANDS[c.band].name}, ${ago(c.at)}`)); if (c.note) d.append(el('p', 'q', `“${c.note}”`));
    b.addEventListener('click', () => window.dispatchEvent(new CustomEvent('radio-play', { detail: { id: 'saved' + c.at, band: c.band, freq: c.freq || 90, topic: c.topic, title: c.title, extract: (c.lines || []).join(' '), lines: c.lines || [], stream: c.stream, station: c.station, nowPlaying: c.nowPlaying, digits: c.digits, morse: c.morse } }))); d.append(b); view.append(d); }
}
