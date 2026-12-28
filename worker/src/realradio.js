// Real radio. The frog's radio picks up real internet stations (a short list of friendly ones, plus a search of the open
// Radio Browser directory for a few kinds of music). Before one is chosen the Worker really connects to it, checks that it
// is playing audio, and reads what track is on right now from the stream. The page plays the same stream for a visitor.
// The frog only ever gets plain text: the station's name, where it is from, and the track that is playing.

const hashPick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];

import { CURATED, STATIONS, MAX_DISCOVERIES, spotFor } from '../../docs/dial.js';
import { alternates } from '../../docs/radio.js';
import { readPlaylist } from './hls.js';
export { CURATED };

// what kind of music a radio topic is
const FOLK = /folk|banjo|accordion|bagpipe|ukulele|harp|jig|barn/, CLASSICAL = /violin|cello|piano|flute|organ|waltz|lullaby|hymn|classical/, JAZZ = /jazz|blues|ragtime|dance band|swing/;
export const genreOf = (topic) => { const t = String(topic || ''); return JAZZ.test(t) ? 'jazz' : CLASSICAL.test(t) ? 'classical' : FOLK.test(t) ? 'folk' : null; };
// the directory search is for a few kinds only, so nothing unexpected comes up
const SEARCH_TAGS = {
  music: ['jazz', 'folk', 'classical', 'acoustic', 'bossa nova', 'blues', 'reggae', 'soul', 'funk', 'lounge', 'chillout', 'indie', 'latin', 'celtic', 'bluegrass', 'country', 'piano', 'lofi', 'flamenco', 'fado', 'afrobeat', 'samba', 'tango'],
  history: ['old time radio', 'radio drama', 'oldies', 'swing', 'big band', '50s', '60s', '70s', '80s', 'vintage', 'doo wop', 'motown'],
  nature: ['nature sounds', 'ambient', 'rain', 'birds', 'meditation', 'relaxation'],
  faraway: ['world music', 'folk', 'african', 'latin', 'celtic', 'indian', 'arabic', 'balkan', 'gamelan', 'reggae', 'flamenco', 'klezmer'],
  sky: ['space music', 'ambient'], deep: ['ambient', 'drone'],
};
const COUNTRIES = ['IE', 'JP', 'GR', 'BR', 'KE', 'IN', 'NZ', 'PT', 'AR', 'NO', 'IT', 'MX', 'ES', 'FR', 'DE', 'AU', 'CA', 'ZA', 'SE', 'IS', 'CU', 'JM', 'TR', 'PL', 'CZ', 'NL', 'CL', 'CO', 'GH', 'MA'];
const BAD = /xmas|christmas|rap\b|hardcore|metal|porn|adult|sex|erotic|trap|drill|gangsta|talk|news|politic|sport|church|relig|prayer|quran|gospel/i;
// some entries in the directory are not stations at all, but adverts for a machine or a web address
const NOT_RADIO = /:\/\/|www\.|\bP\d{4,5}\b|ollama|searx|\bproxy\b|\bprompt\b|\binstructions?\b/i;
const land = (c) => String(c || '').replace(/^The /, 'the ').replace(/^(the )?United States.*/i, 'the United States').replace(/^(the )?United Kingdom.*/i, 'the United Kingdom').slice(0, 40);

const goodUrl = (u) => typeof u === 'string' && u.length < 300 && /^https:\/\/[^\s"'<>]+$/.test(u);

async function getJson(url, fetchFn, ms = 7000) {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project)', Accept: 'application/json' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

// ask the open directory for stations of a kind. Returns a few plausible, family-friendly ones that claim to be working.
// The directory is kept on several servers with the same list. When one does not answer, the next is asked, and the one that answered is asked first after that.
export const MIRRORS = ['de1', 'fi1', 'all'].map((h) => `https://${h}.api.radio-browser.info`);
let goodMirror = 0;
export async function askDirectory(path, fetchFn = fetch, ms = 5000) {
  let err = null; const from = goodMirror;
  for (let i = 0; i < MIRRORS.length; i++) {
    const k = (from + i) % MIRRORS.length;
    try { const list = await getJson(`${MIRRORS[k]}${path}`, fetchFn, ms); if (!Array.isArray(list)) throw new Error('not a list'); goodMirror = k; return list; } catch (e) { err = e; }
  }
  throw err;
}
export async function searchStations(tag, countrycode, fetchFn = fetch) {
  const qs = `tag=${encodeURIComponent(tag)}${countrycode ? `&countrycode=${countrycode}` : ''}&hidebroken=true&lastcheckok=1&is_https=true&order=votes&reverse=true&limit=25`;
  const list = await askDirectory(`/json/stations/search?${qs}`, fetchFn);
  return list
    .filter((s) => goodUrl(s.url_resolved) && /^(MP3|AAC|AAC\+)$/i.test(s.codec || '') && (s.bitrate || 0) >= 48 && s.name && !NOT_RADIO.test(s.name) && !BAD.test(`${s.name} ${s.tags || ''}`))
    .slice(0, 12)
    .map((s) => ({ name: String(s.name).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+/u, '').trim().slice(0, 60), url: s.url_resolved, country: land(s.country), genre: tag })).filter((s) => s.name);
}

// some stations send a file number or a code where the song's name should be: that is no name at all
export const isSongName = (t) => { const s = String(t || '').trim(); const words = s.match(/\p{L}{2,}/gu) || []; return s.length > 1 && words.some((w) => /[aeiouy\u00c0-\uffff]/i.test(w)) && !/^[\d\s._-]+(-\s*)?[0-9a-f]{4,}$/i.test(s) && !/\.(mp3|wav|aac|flac)$/i.test(s) && !/^(unknown|untitled|advert|ad break|airtime)\b/i.test(s); };

// Some stations send a playlist (HLS) and not one long stream. It counts only if it is a live one whose newest piece of sound can really be fetched
const UA = { 'User-Agent': 'rainfrog/1.0 (small hobby project)' };
const looksHls = (type, url) => /mpegurl/i.test(type) || /\.m3u8(\?|$)/i.test(url);
const dropBody = async (res) => { try { await res.body.cancel(); } catch (e) { /* closed */ } };
async function hlsAlive(res, url, fetchFn, signal) {
  let at = res.url || url, text = await res.text();
  for (let i = 0; i < 3; i++) {
    if (!/^\ufeff?#EXTM3U/.test(text.trimStart()) || !/#EXT-X-|#EXTINF/.test(text) || /#EXT-X-ENDLIST/.test(text)) return false;
    const pl = readPlaylist(text, at);
    if (!pl.variant) { if (!pl.parts.length) return false; const bit = await fetchFn(pl.parts.at(-1), { signal, headers: UA }), type = bit.headers.get('content-type') || ''; await dropBody(bit); return bit.ok && !/html|json/i.test(type); }
    const r = await fetchFn(pl.variant, { signal, headers: UA }); if (!r.ok) { await dropBody(r); return false; }
    at = r.url || pl.variant; text = await r.text();
  }
  return false;
}
// connect to the stream for a moment: is it audio, and what is playing? (Icecast and Shoutcast send the track in the stream.)
export async function probe(station, fetchFn = fetch) {
  if (!goodUrl(station.url)) return null;
  if (station.ukOnly) return { ...station, nowPlaying: null };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 7000);
  try {
    const open = () => fetchFn(station.url, { signal: ctl.signal, headers: { ...UA, 'Icy-MetaData': '1' } });
    let res; try { res = await open(); } catch (e) { if (ctl.signal.aborted) throw e; res = await open(); } // some servers now and then drop the first knock
    const type = res.headers.get('content-type') || 'audio';
    if (!res.ok) return null;
    // the page and his ear both know a playlist by its address, so one that hides what it is could not be played
    if (looksHls(type, station.url)) return /\.m3u8(\?|$)/i.test(station.url) && await hlsAlive(res, station.url, fetchFn, ctl.signal) ? { ...station, nowPlaying: null } : null;
    if (!/audio|ogg|mpeg|aac|octet-stream/i.test(type)) return null;
    const metaint = Number(res.headers.get('icy-metaint')) || 0;
    const icyName = (res.headers.get('icy-name') || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 60);
    let nowPlaying = null;
    if (metaint > 0 && metaint <= 64000 && res.body) {
      const reader = res.body.getReader();
      let buf = new Uint8Array(0), need = metaint + 1;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const next = new Uint8Array(buf.length + value.length); next.set(buf); next.set(value, buf.length); buf = next;
        if (buf.length >= need && need === metaint + 1) need = metaint + 1 + buf[metaint] * 16;
        if (buf.length >= need || buf.length > 80000) break;
      }
      const len = buf[metaint] * 16;
      if (len && buf.length >= metaint + 1 + len) {
        const txt = new TextDecoder('utf-8', { fatal: false }).decode(buf.slice(metaint + 1, metaint + 1 + len));
        const m = txt.match(/StreamTitle='([^']*)'/);
        if (m && isSongName(m[1])) nowPlaying = m[1].replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
      }
      try { await reader.cancel(); } catch (e) { /* closed */ }
    } else { try { await res.body.cancel(); } catch (e) { /* closed */ } }
    return { ...station, name: station.name || icyName, nowPlaying };
  } catch (e) { return null; } finally { clearTimeout(timer); ctl.abort(); }
}

// the station itself, or the same one from another address when that does not answer
export async function probeAny(station, fetchFn = fetch) {
  const real = await probe(station, fetchFn); if (real) return real;
  for (const other of [...(station.instead ? [station.instead] : []), ...alternates(station.url).slice(0, 2).map((url) => ({ url }))]) { const r = await probe({ ...station, ...other }, fetchFn); if (r) return r; }
  return null;
}

// ---------- stations he comes across ----------
// While he turns the dial, a few stations from the open directory that he has never met are on it too. Each is tried first, gets a spot of its own
// (docs/dial.js) and is kept in his radio's memory, so from then on it is a station like any other and he can go back to it.
export const FIND_PER_HOUR = 4;
const HOUR = 3600_000, key = (n) => String(n || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), bare = (u) => String(u || '').replace(/^https?:\/\//, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
export const discoveriesOf = (radio) => (radio && radio.discoveries) || [];
const foundLately = (radio, now) => ((radio && radio.foundAt) || []).filter((t) => now - t < HOUR && t <= now);
export const findsLeft = (radio, now) => Math.max(0, FIND_PER_HOUR - foundLately(radio, now).length);
// one that would not play is left alone for longer each time
export const resting = (s, now) => (s.restUntil || 0) > now;
export function noteAnswer(radio, station, ok, now) {
  if (!discoveriesOf(radio).some((d) => d.name === station.name)) return radio;
  return { ...radio, discoveries: radio.discoveries.map((d) => { if (d.name !== station.name) return d; const { fails, restUntil, ...rest } = d; if (ok) return rest; const n = (fails || 0) + 1; return { ...rest, fails: n, restUntil: now + Math.min(7 * 24, 6 * 2 ** (n - 1)) * HOUR }; }) };
}
// Put a station that has just been heard to play among the ones he knows. With the list full, the oldest that he has never stopped at makes room; what he has heard is never lost
export function keepDiscovery(radio, s, now) {
  const have = discoveriesOf(radio), all = [...STATIONS, ...have], old = all.find((x) => key(x.name) === key(s.name) || bare(x.url) === bare(s.url));
  if (old) return { radio, station: old, isNew: false };
  if (!key(s.name) || !findsLeft(radio, now)) return { radio, station: null, isNew: false };
  let keep = have;
  if (keep.length >= MAX_DISCOVERIES) {
    const heard = new Set([...Object.keys(radio.tuned || {}), ...(radio.log || []).map((e) => e.station), ...(radio.catalogue || []).map((c) => c.station && c.station.name)]);
    const go = keep.filter((d) => !heard.has(d.name)).sort((a, b) => (b.fails || 0) - (a.fails || 0) || a.at - b.at)[0];
    if (!go) return { radio, station: null, isNew: false };
    keep = keep.filter((d) => d !== go);
  }
  const spot = spotFor(s, keep); if (!spot) return { radio, station: null, isNew: false };
  const station = { name: s.name, url: s.url, country: s.country || '', genre: s.genre || '', band: s.band || 'music', ...spot, at: now };
  return { radio: { ...radio, discoveries: [...keep, station], foundAt: [...foundLately(radio, now), now] }, station, isNew: true };
}
// Look for new ones. `bands` are the kinds within his reach, with how much he likes each; without the better aerial (`far`) only what is sent from near by comes in
export async function discover(radio, now, rnd, fetchFn = fetch, { bands = ['music'], far = false } = {}) {
  const left = findsLeft(radio, now), none = { radio, fresh: [], real: new Map() }; if (!left) return none;
  const kinds = bands.map((b) => (typeof b === 'string' ? { band: b, w: 1 } : b)).filter((b) => SEARCH_TAGS[b.band]); if (!kinds.length) return none;
  const kind = () => { let x = rnd() * kinds.reduce((n, k) => n + k.w, 0); for (const k of kinds) { x -= k.w; if (x < 0) return k.band; } return kinds[0].band; };
  // two different looks at the directory, side by side, so what turns up is not all of one sort
  const looks = await Promise.all([0, 1].map(() => ({ band: kind(), a: rnd(), b: rnd(), c: rnd() })).map(async ({ band, a, b, c }) => {
    const tag = hashPick(SEARCH_TAGS[band], a), cc = far ? (c < 0.6 ? hashPick(COUNTRIES, b) : '') : 'GB';
    try { let l = await searchStations(tag, cc, fetchFn); if (!l.length && far && cc) l = await searchStations(tag, '', fetchFn); return l.map((s) => ({ ...s, band })); } catch (e) { return []; }
  }));
  const names = new Set(), urls = new Set(); for (const s of [...STATIONS, ...discoveriesOf(radio)]) { names.add(key(s.name)); urls.add(bare(s.url)); }
  const lists = looks.map((l) => l.map((s) => [rnd(), s]).sort((x, y) => x[0] - y[0]).map((x) => x[1])), tries = [];
  for (let i = 0; i < 12 && tries.length < left; i++) for (const l of lists) { const s = l[i]; if (!s || tries.length >= left || !key(s.name) || names.has(key(s.name)) || urls.has(bare(s.url))) continue; names.add(key(s.name)); urls.add(bare(s.url)); tries.push(s); }
  const got = await Promise.all(tries.map((s) => probe(s, fetchFn))), fresh = [], real = new Map(); let r = radio;
  for (const s of got) { if (!s) continue; const k = keepDiscovery(r, s, now); r = k.radio; if (k.isNew) { fresh.push(k.station); real.set(k.station.name, { ...k.station, nowPlaying: s.nowPlaying || null }); } }
  return { radio: r, fresh, real };
}

// choose a station for a band: from the short list or the open directory, and only one that is really playing
// `known` are the ones he has come across before. `search` is false when nobody is at the radio, or when he has met enough new ones for this hour
export async function findStation(band, topic, rnd, fetchFn = fetch, avoid = [], { known = [], search = true } = {}) {
  const curated = CURATED[band];
  if (!curated) return null;
  const want = genreOf(topic);
  const gone = new Set((avoid || []).map((n) => String(n || '').toLowerCase()));
  const all = [...curated, ...known.filter((s) => s.band === band)];
  let pool = all.filter((s) => !want || s.genre === want);
  if (!pool.length) pool = all;
  const fresh = pool.filter((s) => !gone.has(s.name.toLowerCase()));
  if (fresh.length) pool = fresh;
  // a shuffled order, so the same few stations do not keep coming up
  const ordered = [...pool].map((s) => [rnd(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const tries = ordered.slice(0, 2);
  // often a search of the open directory, for a wider range: any of many kinds of music, from many countries
  if (search && SEARCH_TAGS[band] && (rnd() < 0.65 || band === 'faraway')) {
    try {
      const tag = want || hashPick(SEARCH_TAGS[band], rnd());
      const cc = band === 'faraway' || rnd() < 0.5 ? hashPick(COUNTRIES, rnd()) : '';
      let found = await searchStations(tag, cc, fetchFn);
      if (!found.length && cc) found = await searchStations(tag, '', fetchFn);
      found = found.filter((s) => !gone.has(s.name.toLowerCase()));
      if (found.length) tries.unshift({ ...hashPick(found, rnd()), band });
    } catch (e) { /* the directory is down: the short list will do */ }
  }
  for (const s of tries) { const ok = await probeAny(s, fetchFn); if (ok) return ok; }
  return null;
}
