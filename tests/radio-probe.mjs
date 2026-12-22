// Can the BBC's worldwide Radio 4 be heard from an ordinary server? Run in CI, since the sandbox cannot reach it.
import { hlsClip } from '../worker/src/hls.js';
import { STATIONS } from '../docs/dial.js';
const tries = [...new Set([STATIONS.find((s) => s.name === 'BBC Radio 4').url, 'https://as-hls-ww-live.akamaized.net/pool_55057080/live/ww/bbc_radio_fourfm/bbc_radio_fourfm.isml/bbc_radio_fourfm-audio%3d96000.norewind.m3u8', 'https://lsn.lv/bbcradio.m3u8?station=bbc_radio_fourfm&bitrate=96000'])];
for (const u of tries) {
  try { const c = await hlsClip(u, fetch, AbortSignal.timeout(20000)); console.log(u.slice(0, 70), '->', c ? `${c.mime} ${c.bytes.length} bytes, starts ${[...c.bytes.slice(0, 4)].map((x) => x.toString(16)).join(' ')}` : 'nothing'); } catch (e) { console.log(u.slice(0, 70), '->', String(e)); }
}
for (const s of STATIONS.filter((x) => /World Service|SomaFM Drone/.test(x.name)).slice(0, 3)) { try { const r = await fetch(s.url, { signal: AbortSignal.timeout(9000) }); console.log(s.name, r.status, r.headers.get('content-type')); r.body.cancel(); } catch (e) { console.log(s.name, String(e)); } }
// soul that a server can really hear
{
  const { searchStations, probe } = await import('../worker/src/realradio.js');
  const list = [STATIONS.find((s) => s.name === 'FIP Groove')];
  for (const tag of ['soul', 'classic soul', 'northern soul', 'motown', '60s soul']) { try { list.push(...(await searchStations(tag, '')).slice(0, 7)); } catch (e) { console.log(tag, String(e)); } }
  const seen = new Set();
  for (const s of list) { if (!s || seen.has(s.url)) continue; seen.add(s.url); const r = await probe(s); console.log('SOUL', s.genre, '|', s.name, '|', s.country, '|', s.url, '->', r ? `ok, playing: ${r.nowPlaying}` : 'no'); }
}
