// Do the long wave stations and the station directory answer an ordinary server? Run in CI, since the sandbox cannot reach them.
const LW = [
  ['153 Antena Satelor', 'https://stream4.srr.ro:8443/antena-satelor'], ['162 France Inter', 'https://icecast.radiofrance.fr/franceinter-midfi.mp3'],
  ['171 Medi 1', 'https://cdn.live.easybroadcast.io/live/83_medi1radio-maghreb_8s9i4bn/playlist.m3u8'], ['183 Europe 1', 'https://stream.europe1.fr/europe1.mp3'],
  ['216 RMC', 'https://audio.bfmtv.com/rmcradio_128.mp3'], ['225 Jedynka', 'https://stream11.polskieradio.pl/pr1/pr1.sdp/playlist.m3u8'],
  ['243 DR P1', 'https://live-icy.gss.dr.dk/A/A03H.mp3'], ['252 Chaine 3', 'https://webradio1.tda.dz:8001/Chaine3_64K.mp3'], ['270 Radiozurnal', 'https://rozhlas.stream/radiozurnal_aac_128.aac'],
];
const UA = { 'User-Agent': 'rainfrog/1.0 (small hobby project)' }, HOSTS = ['de1', 'de2', 'fi1', 'nl1', 'at1', 'all'];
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
for (const q of ['name=antena%20satelor', 'name=medi%201', 'name=europe%201&countrycode=FR', 'name=polskie%20radio%20program%201', 'name=jedynka', 'name=P1&countrycode=DK', 'name=chaine%203&countrycode=DZ', 'countrycode=DZ', 'name=radio%C5%BEurn%C3%A1l', 'name=france%20inter']) {
  for (const h of HOSTS) { try { const r = await fetch(`https://${h}.api.radio-browser.info/json/stations/search?${q}&limit=12&order=votes&reverse=true`, { headers: UA, signal: AbortSignal.timeout(9000) }); if (!r.ok) continue; for (const s of await r.json()) console.log('ALT', q, '|', s.name, '|', s.url_resolved, '|', s.codec, s.bitrate, s.hls, 'ok', s.lastcheckok); break; } catch (e) { /* next */ } }
}
const PL = [11, 12, 13, 14, 15, 16, 80, 85, 90].flatMap((n) => [`https://stream${n}.polskieradio.pl/pr1/pr1.sdp/playlist.m3u8`]).concat(['https://stream3.polskieradio.pl:8951/;.mp3', 'https://mp3.polskieradio.pl:8951/;', 'https://stream3.polskieradio.pl:8901/', 'https://mp3.polskieradio.pl/;', 'https://stream11.polskieradio.pl/live/pr1.sdp/playlist.m3u8']);
for (const u of PL) await look('PL', u);
