// Can the BBC's worldwide Radio 4 be heard from an ordinary server? Run in CI, since the sandbox cannot reach it.
import { hlsClip } from '../worker/src/hls.js';
import { STATIONS } from '../docs/dial.js';
const tries = [...new Set([STATIONS.find((s) => s.name === 'BBC Radio 4').url, 'https://as-hls-ww-live.akamaized.net/pool_55057080/live/ww/bbc_radio_fourfm/bbc_radio_fourfm.isml/bbc_radio_fourfm-audio%3d96000.norewind.m3u8', 'https://lsn.lv/bbcradio.m3u8?station=bbc_radio_fourfm&bitrate=96000'])];
for (const u of tries) {
  try { const c = await hlsClip(u, fetch, AbortSignal.timeout(20000)); console.log(u.slice(0, 70), '->', c ? `${c.mime} ${c.bytes.length} bytes, starts ${[...c.bytes.slice(0, 4)].map((x) => x.toString(16)).join(' ')}` : 'nothing'); } catch (e) { console.log(u.slice(0, 70), '->', String(e)); }
}
for (const s of STATIONS.filter((x) => /World Service|SomaFM Drone/.test(x.name)).slice(0, 3)) { try { const r = await fetch(s.url, { signal: AbortSignal.timeout(9000) }); console.log(s.name, r.status, r.headers.get('content-type')); r.body.cancel(); } catch (e) { console.log(s.name, String(e)); } }
