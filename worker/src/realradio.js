// Real radio. The frog's radio picks up real internet stations (a short list of friendly ones, plus a search of the open
// Radio Browser directory for a few kinds of music). Before one is chosen the Worker really connects to it, checks that it
// is playing audio, and reads what track is on right now from the stream. The page plays the same stream for a visitor.
// The frog only ever gets plain text: the station's name, where it is from, and the track that is playing.

const hashPick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];

const S = (name, url, country, genre) => ({ name, url, country, genre });
const SOMA = (id, name, genre) => S(`SomaFM ${name}`, `https://ice1.somafm.com/${id}-128-mp3`, 'the United States', genre);
export const CURATED = {
  music: [
    S('Radio Swiss Jazz', 'https://stream.srg-ssr.ch/m/rsj/mp3_128', 'Switzerland', 'jazz'),
    S('Radio Swiss Classic', 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128', 'Switzerland', 'classical'),
    S('Radio Swiss Pop', 'https://stream.srg-ssr.ch/m/rsp/mp3_128', 'Switzerland', 'pop'),
    S('Radio Paradise Mellow', 'https://stream.radioparadise.com/mellow-128', 'the United States', 'mellow'),
    S('Radio Paradise', 'https://stream.radioparadise.com/mp3-128', 'the United States', 'eclectic'),
    SOMA('secretagent', 'Secret Agent', 'jazz'), SOMA('sonicuniverse', 'Sonic Universe', 'jazz'),
    SOMA('folkfwd', 'Folk Forward', 'folk'), SOMA('thistle', 'Thistle Radio', 'folk'), SOMA('bootliquor', 'Boot Liquor', 'folk'),
  ],
  history: [
    S('Classic Vinyl HD', 'https://icecast.walmradio.com:8443/classic', 'the United States', 'oldies'),
    SOMA('7soul', 'Seven Inch Soul', 'oldies'), SOMA('seventies', 'Left Coast 70s', 'oldies'),
  ],
  nature: [SOMA('dronezone', 'Drone Zone', 'ambient'), SOMA('lush', 'Lush', 'ambient')],
  sky: [SOMA('deepspaceone', 'Deep Space One', 'ambient'), SOMA('spacestation', 'Space Station Soma', 'ambient'), SOMA('missioncontrol', 'Mission Control', 'ambient')],
  deep: [SOMA('dronezone', 'Drone Zone', 'ambient'), SOMA('fluid', 'Fluid', 'ambient')],
  faraway: [S('Radio Paradise Global', 'https://stream.radioparadise.com/global-128', 'the United States', 'world'), SOMA('suburbsofgoa', 'Suburbs of Goa', 'world')],
};
// what kind of music a radio topic is
const FOLK = /folk|banjo|accordion|bagpipe|ukulele|harp|jig|barn/, CLASSICAL = /violin|cello|piano|flute|organ|waltz|lullaby|hymn|classical/, JAZZ = /jazz|blues|ragtime|dance band|swing/;
export const genreOf = (topic) => { const t = String(topic || ''); return JAZZ.test(t) ? 'jazz' : CLASSICAL.test(t) ? 'classical' : FOLK.test(t) ? 'folk' : null; };
// the directory search is for a few kinds only, so nothing unexpected comes up
const SEARCH_TAGS = { music: ['jazz', 'folk', 'classical', 'acoustic', 'bossa nova'], history: ['oldies', 'swing', 'big band'], nature: ['nature sounds', 'ambient'], faraway: ['world music', 'folk'], sky: ['space music'], deep: ['ambient'] };
const COUNTRIES = ['IE', 'JP', 'GR', 'BR', 'KE', 'IN', 'NZ', 'PT', 'AR', 'NO', 'IT', 'MX'];
const BAD = /xmas|christmas|rap\b|hardcore|metal|porn|adult|sex|erotic|trap|drill|gangsta|talk|news|politic|sport|church|relig|prayer|quran|gospel/i;

const goodUrl = (u) => typeof u === 'string' && u.length < 300 && /^https:\/\/[^\s"'<>]+$/.test(u);

async function getJson(url, fetchFn, ms = 7000) {
  const r = await fetchFn(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project)', Accept: 'application/json' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

// ask the open directory for stations of a kind. Returns a few plausible, family-friendly ones that claim to be working.
export async function searchStations(tag, countrycode, fetchFn = fetch) {
  const base = 'https://de1.api.radio-browser.info';
  const qs = `tag=${encodeURIComponent(tag)}${countrycode ? `&countrycode=${countrycode}` : ''}&hidebroken=true&lastcheckok=1&is_https=true&order=votes&reverse=true&limit=25`;
  const list = await getJson(`${base}/json/stations/search?${qs}`, fetchFn);
  return (Array.isArray(list) ? list : [])
    .filter((s) => goodUrl(s.url_resolved) && /^(MP3|AAC|AAC\+)$/i.test(s.codec || '') && (s.bitrate || 0) >= 48 && s.name && !BAD.test(`${s.name} ${s.tags || ''}`))
    .slice(0, 12)
    .map((s) => ({ name: String(s.name).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 60), url: s.url_resolved, country: String(s.country || '').replace(/^The /, 'the ').slice(0, 40), genre: tag }));
}

// connect to the stream for a moment: is it audio, and what is playing? (Icecast and Shoutcast send the track in the stream.)
export async function probe(station, fetchFn = fetch) {
  if (!goodUrl(station.url)) return null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 7000);
  try {
    const res = await fetchFn(station.url, { signal: ctl.signal, headers: { 'Icy-MetaData': '1', 'User-Agent': 'rainfrog/1.0 (small hobby project)' } });
    if (!res.ok || !/audio|ogg|mpeg|aac|octet-stream/i.test(res.headers.get('content-type') || 'audio')) return null;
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
        if (m && m[1].trim()) nowPlaying = m[1].replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
      }
      try { await reader.cancel(); } catch (e) { /* closed */ }
    } else { try { await res.body.cancel(); } catch (e) { /* closed */ } }
    return { ...station, name: station.name || icyName, nowPlaying };
  } catch (e) { return null; } finally { clearTimeout(timer); ctl.abort(); }
}

// choose a station for a band: from the short list or the open directory, and only one that is really playing
export async function findStation(band, topic, rnd, fetchFn = fetch) {
  const curated = CURATED[band];
  if (!curated) return null;
  const want = genreOf(topic);
  let pool = curated.filter((s) => !want || s.genre === want);
  if (!pool.length) pool = curated;
  const tries = [];
  const ordered = [...pool].sort((a, b) => ((a.name.length * 7 + Math.floor(rnd() * 1000)) % 13) - ((b.name.length * 3 + Math.floor(rnd() * 1000)) % 13));
  tries.push(...ordered.slice(0, 2));
  // now and then, or when the short list is thin, a search of the open directory
  if (SEARCH_TAGS[band] && (rnd() < 0.4 || band === 'faraway')) {
    try {
      const tag = want || hashPick(SEARCH_TAGS[band], rnd());
      const found = await searchStations(tag, band === 'faraway' ? hashPick(COUNTRIES, rnd()) : '', fetchFn);
      if (found.length) tries.unshift(hashPick(found, rnd()));
    } catch (e) { /* the directory is down: the short list will do */ }
  }
  for (const s of tries) { const ok = await probe(s, fetchFn); if (ok) return ok; }
  return null;
}
