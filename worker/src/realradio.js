// Real radio. The frog's radio picks up real internet stations (a short list of friendly ones, plus a search of the open
// Radio Browser directory for a few kinds of music). Before one is chosen the Worker really connects to it, checks that it
// is playing audio, and reads what track is on right now from the stream. The page plays the same stream for a visitor.
// The frog only ever gets plain text: the station's name, where it is from, and the track that is playing.

const hashPick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];

// ukOnly: the BBC's home stations only play inside the UK. The Worker is outside the UK so it cannot test them;
// they are taken on trust, each visitor's own browser tries them, and anyone abroad drops to the backup stations
const S = (name, url, country, genre, ukOnly) => (ukOnly ? { name, url, country, genre, ukOnly: true } : { name, url, country, genre });
const SOMA = (id, name, genre) => S(`SomaFM ${name}`, `https://ice1.somafm.com/${id}-128-mp3`, 'the United States', genre);
export const CURATED = {
  music: [
    S('Radio Swiss Jazz', 'https://stream.srg-ssr.ch/m/rsj/mp3_128', 'Switzerland', 'jazz'),
    S('Radio Swiss Classic', 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128', 'Switzerland', 'classical'),
    S('Radio Swiss Pop', 'https://stream.srg-ssr.ch/m/rsp/mp3_128', 'Switzerland', 'pop'),
    S('Radio Paradise Mellow', 'https://stream.radioparadise.com/mellow-128', 'the United States', 'mellow'),
    S('Radio Paradise', 'https://stream.radioparadise.com/mp3-128', 'the United States', 'eclectic'),
    S('Radio Paradise Rock', 'https://stream.radioparadise.com/rock-128', 'the United States', 'rock'),
    S('FIP', 'https://icecast.radiofrance.fr/fip-midfi.mp3', 'France', 'eclectic'),
    S('FIP Jazz', 'https://icecast.radiofrance.fr/fipjazz-midfi.mp3', 'France', 'jazz'),
    S('FIP Groove', 'https://icecast.radiofrance.fr/fipgroove-midfi.mp3', 'France', 'soul'),
    S('FIP Reggae', 'https://icecast.radiofrance.fr/fipreggae-midfi.mp3', 'France', 'reggae'),
    S('France Musique', 'https://icecast.radiofrance.fr/francemusique-midfi.mp3', 'France', 'classical'),
    S('KEXP', 'https://kexp.streamguys1.com/kexp160.aac', 'the United States', 'indie'),
    S('NTS 1', 'https://stream-relay-geo.ntslive.net/stream', 'the United Kingdom', 'eclectic'),
    S('NTS 2', 'https://stream-relay-geo.ntslive.net/stream2', 'the United Kingdom', 'eclectic'),
    SOMA('secretagent', 'Secret Agent', 'jazz'), SOMA('sonicuniverse', 'Sonic Universe', 'jazz'),
    SOMA('folkfwd', 'Folk Forward', 'folk'), SOMA('thistle', 'Thistle Radio', 'folk'), SOMA('bootliquor', 'Boot Liquor', 'folk'),
    SOMA('illstreet', 'Illinois Street Lounge', 'lounge'), SOMA('indiepop', 'Indie Pop Rocks', 'indie'), SOMA('poptron', 'PopTron', 'pop'),
    SOMA('covers', 'Covers', 'pop'), SOMA('reggae', 'Heavyweight Reggae', 'reggae'), SOMA('groovesalad', 'Groove Salad', 'chill'),
    SOMA('beatblender', 'Beat Blender', 'chill'), SOMA('cliqhop', 'cliqhop idm', 'electronic'), SOMA('vaporwaves', 'Vaporwaves', 'electronic'),
  ],
  history: [
    S('Classic Vinyl HD', 'https://icecast.walmradio.com:8443/classic', 'the United States', 'oldies'),
    S('Radio Swiss Classic', 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128', 'Switzerland', 'classical'),
    S('BBC World Service', 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service', 'the United Kingdom', 'talk'),
    S('BBC Radio 4', 'https://stream.live.vc.bbcmedia.co.uk/bbc_radio_fourfm', 'the United Kingdom', 'talk', true),
    SOMA('7soul', 'Seven Inch Soul', 'oldies'), SOMA('seventies', 'Left Coast 70s', 'oldies'), SOMA('u80s', 'Underground 80s', 'oldies'),
    SOMA('bagel', 'BAGeL Radio', 'oldies'), SOMA('sf1033', 'SF 10-33', 'oldies'),
  ],
  nature: [SOMA('dronezone', 'Drone Zone', 'ambient'), SOMA('lush', 'Lush', 'ambient'), SOMA('groovesalad', 'Groove Salad', 'ambient'), SOMA('gsclassic', 'Groove Salad Classic', 'ambient'), SOMA('synphaera', 'Synphaera Radio', 'ambient')],
  sky: [SOMA('deepspaceone', 'Deep Space One', 'ambient'), SOMA('spacestation', 'Space Station Soma', 'ambient'), SOMA('missioncontrol', 'Mission Control', 'ambient'), SOMA('thetrip', 'The Trip', 'ambient')],
  deep: [SOMA('dronezone', 'Drone Zone', 'ambient'), SOMA('fluid', 'Fluid', 'ambient'), SOMA('n5md', 'n5MD Radio', 'ambient'), SOMA('digitalis', 'Digitalis', 'ambient')],
  faraway: [
    S('Radio Paradise Global', 'https://stream.radioparadise.com/global-128', 'the United States', 'world'),
    S('FIP World', 'https://icecast.radiofrance.fr/fipworld-midfi.mp3', 'France', 'world'),
    S('BBC World Service', 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service', 'the United Kingdom', 'talk'),
    S('BBC Radio 4', 'https://stream.live.vc.bbcmedia.co.uk/bbc_radio_fourfm', 'the United Kingdom', 'talk', true),
    SOMA('suburbsofgoa', 'Suburbs of Goa', 'world'), SOMA('thistle', 'Thistle Radio', 'world'), SOMA('reggae', 'Heavyweight Reggae', 'world'),
  ],
};
// what kind of music a radio topic is
const FOLK = /folk|banjo|accordion|bagpipe|ukulele|harp|jig|barn/, CLASSICAL = /violin|cello|piano|flute|organ|waltz|lullaby|hymn|classical/, JAZZ = /jazz|blues|ragtime|dance band|swing/;
export const genreOf = (topic) => { const t = String(topic || ''); return JAZZ.test(t) ? 'jazz' : CLASSICAL.test(t) ? 'classical' : FOLK.test(t) ? 'folk' : null; };
// the directory search is for a few kinds only, so nothing unexpected comes up
const SEARCH_TAGS = {
  music: ['jazz', 'folk', 'classical', 'acoustic', 'bossa nova', 'blues', 'reggae', 'soul', 'funk', 'lounge', 'chillout', 'indie', 'latin', 'celtic', 'bluegrass', 'country', 'piano', 'lofi', 'flamenco', 'fado', 'afrobeat', 'samba', 'tango'],
  history: ['oldies', 'swing', 'big band', '50s', '60s', '70s', '80s', 'vintage', 'doo wop', 'motown'],
  nature: ['nature sounds', 'ambient', 'rain', 'birds', 'meditation', 'relaxation'],
  faraway: ['world music', 'folk', 'african', 'latin', 'celtic', 'indian', 'arabic', 'balkan', 'gamelan', 'reggae', 'flamenco', 'klezmer'],
  sky: ['space music', 'ambient'], deep: ['ambient', 'drone'],
};
const COUNTRIES = ['IE', 'JP', 'GR', 'BR', 'KE', 'IN', 'NZ', 'PT', 'AR', 'NO', 'IT', 'MX', 'ES', 'FR', 'DE', 'AU', 'CA', 'ZA', 'SE', 'IS', 'CU', 'JM', 'TR', 'PL', 'CZ', 'NL', 'CL', 'CO', 'GH', 'MA'];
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
  if (station.ukOnly) return { ...station, nowPlaying: null };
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
export async function findStation(band, topic, rnd, fetchFn = fetch, avoid = []) {
  const curated = CURATED[band];
  if (!curated) return null;
  const want = genreOf(topic);
  const gone = new Set((avoid || []).map((n) => String(n || '').toLowerCase()));
  let pool = curated.filter((s) => !want || s.genre === want);
  if (!pool.length) pool = curated;
  const fresh = pool.filter((s) => !gone.has(s.name.toLowerCase()));
  if (fresh.length) pool = fresh;
  // a shuffled order, so the same few stations do not keep coming up
  const ordered = [...pool].map((s) => [rnd(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const tries = ordered.slice(0, 2);
  // often a search of the open directory, for a wider range: any of many kinds of music, from many countries
  if (SEARCH_TAGS[band] && (rnd() < 0.65 || band === 'faraway')) {
    try {
      const tag = want || hashPick(SEARCH_TAGS[band], rnd());
      const cc = band === 'faraway' || rnd() < 0.5 ? hashPick(COUNTRIES, rnd()) : '';
      let found = await searchStations(tag, cc, fetchFn);
      if (!found.length && cc) found = await searchStations(tag, '', fetchFn);
      found = found.filter((s) => !gone.has(s.name.toLowerCase()));
      if (found.length) tries.unshift(hashPick(found, rnd()));
    } catch (e) { /* the directory is down: the short list will do */ }
  }
  for (const s of tries) { const ok = await probe(s, fetchFn); if (ok) return ok; }
  return null;
}
