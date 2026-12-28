// Do the long wave stations and the station directory answer an ordinary server? Run in CI, since the sandbox cannot reach them.
const LW = [
  ['153 Antena Satelor', 'https://stream4.srr.ro:8443/antena-satelor'], ['162 France Inter', 'https://icecast.radiofrance.fr/franceinter-midfi.mp3'],
  ['171 Medi 1', 'https://cdn.live.easybroadcast.io/live/83_medi1radio-maghreb_8s9i4bn/playlist.m3u8'], ['183 Europe 1', 'https://stream.europe1.fr/europe1.mp3'],
  ['216 RMC', 'https://audio.bfmtv.com/rmcradio_128.mp3'], ['225 Jedynka', 'https://stream11.polskieradio.pl/pr1/pr1.sdp/playlist.m3u8'],
  ['243 DR P1', 'https://live-icy.gss.dr.dk/A/A03H.mp3'], ['252 Chaine 3', 'https://webradio1.tda.dz:8001/Chaine3_64K.mp3'], ['270 Radiozurnal', 'https://rozhlas.stream/radiozurnal_aac_128.aac'],
];
const UA = { 'User-Agent': 'rainfrog/1.0 (small hobby project)' }, HOSTS = ['de1', 'de2', 'fi1', 'all'];
const why = (e) => `${e.name} ${e.message} ${(e.cause && (e.cause.code || e.cause.message)) || ''}`;
const look = async (n, u, depth = 0) => {
  try {
    const r = await fetch(u, { headers: UA, signal: AbortSignal.timeout(12000) }), type = r.headers.get('content-type');
    console.log('LW', n, r.status, type, 'cors', r.headers.get('access-control-allow-origin'), r.url);
    if (/mpegurl/i.test(type || '') || /\.m3u8/.test(u)) { const t = await r.text(); console.log(t.slice(0, 500)); const v = t.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).at(-1); if (v && depth < 3 && /m3u8/.test(v)) await look(n + ' >', new URL(v, r.url).href, depth + 1); return; }
    const rd = r.body.getReader(); let got = 0; while (got < 40000) { const { value, done } = await rd.read(); if (done) break; got += value.length; } await rd.cancel(); console.log('   bytes', got);
  } catch (e) { console.log('LW', n, 'FAILED', why(e)); }
};
await Promise.all(LW.map(([n, u]) => look(n, u)));
await Promise.all(HOSTS.map(async (h) => { try { const r = await fetch(`https://${h}.api.radio-browser.info/json/servers`, { headers: UA, signal: AbortSignal.timeout(9000) }); console.log('DIR', h, r.status, (await r.text()).slice(0, 700)); } catch (e) { console.log('DIR', h, 'FAILED', why(e)); } }));
// the same calls his radio makes: every long wave station tried as he tries it, then two hours' worth of stations he has never met
const { probeAny, discover, findsLeft } = await import('../worker/src/realradio.js'), { STATIONS, dialText } = await import('../docs/dial.js'), { emptyRadio } = await import('../docs/radio.js');
for (const s of STATIONS.filter((x) => x.wave === 'LW')) { const t = Date.now(), r = await probeAny(s); console.log('TUNE', dialText(s.wave, s.freq), s.name, r ? `ok ${r.url === s.url ? '' : 'from ' + r.url} ${r.nowPlaying || ''}` : 'no', Date.now() - t, 'ms'); }
let radio = emptyRadio(); const T = Date.now();
for (const m of [0, 5, 10, 61, 66]) { const t = Date.now(), d = await discover(radio, T + m * 60_000, Math.random, fetch, { bands: ['music', 'history', 'nature', 'faraway'], far: true }); radio = d.radio; console.log('FOUND at', m, 'min:', d.fresh.map((s) => `${s.name} (${s.country}, ${s.genre}) ${dialText(s.wave, s.freq)}`).join(' | ') || 'nothing', '; left', findsLeft(radio, T + m * 60_000), Date.now() - t, 'ms'); }
