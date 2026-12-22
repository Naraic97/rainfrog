// The BBC sends its stations as a playlist of short pieces of sound. This takes the last few pieces and hands back plain audio.
// Pure apart from the fetch it is given.
const cat = (list) => { let n = 0; for (const x of list) n += x.length; const o = new Uint8Array(n); let i = 0; for (const x of list) { o.set(x, i); i += x.length; } return o; };

// take the sound (AAC) out of MPEG transport packets
export function audioFromTs(b) {
  const out = []; let pid = -1;
  let at = 0; while (at < 188 && b[at] !== 0x47) at += 1;
  for (; at + 188 <= b.length; at += 188) {
    if (b[at] !== 0x47) continue;
    const start = !!(b[at + 1] & 0x40), id = ((b[at + 1] & 0x1f) << 8) | b[at + 2], ad = (b[at + 3] >> 4) & 3;
    let p = at + 4; if (ad === 0 || ad === 2) continue; if (ad === 3) p += 1 + b[p];
    if (p >= at + 188) continue;
    if (start && b[p] === 0 && b[p + 1] === 0 && b[p + 2] === 1 && b[p + 3] >= 0xc0 && b[p + 3] <= 0xdf && (pid < 0 || pid === id)) { pid = id; p += 9 + b[p + 8]; } else if (start || id !== pid) continue;
    if (p < at + 188) out.push(b.subarray(p, at + 188));
  }
  return cat(out);
}
export function readPlaylist(text, url) {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const abs = (u) => new URL(u, url).href;
  const vi = lines.findIndex((l) => l.startsWith('#EXT-X-STREAM-INF'));
  if (vi >= 0) { const v = lines.slice(vi + 1).find((l) => !l.startsWith('#')); return { variant: v ? abs(v) : null, parts: [], init: null }; }
  const map = lines.find((l) => l.startsWith('#EXT-X-MAP')), mm = map && map.match(/URI="([^"]+)"/);
  return { variant: null, parts: lines.filter((l) => !l.startsWith('#')).map(abs), init: mm ? abs(mm[1]) : null };
}
// `after` is the last piece heard before: only what has come since is fetched, so nothing of a programme is missed or heard twice
export async function hlsClip(url, fetchFn = fetch, signal, count = 4, after = null) {
  let at = url, pl = null;
  for (let i = 0; i < 3; i++) {
    const r = await fetchFn(at, { signal, headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project)' } });
    if (!r.ok) return null;
    pl = readPlaylist(await r.text(), r.url || at);
    if (!pl.variant) break;
    at = pl.variant;
  }
  if (!pl || !pl.parts.length) return null;
  const get = async (u) => { const r = await fetchFn(u, { signal }); return r.ok ? new Uint8Array(await r.arrayBuffer()) : null; };
  const name = (u) => u.split('?')[0].split('/').pop(), seen = after ? pl.parts.findIndex((u) => name(u) === after) : -1;
  const fresh = (seen >= 0 ? pl.parts.slice(seen + 1) : pl.parts).slice(-count), last = name(pl.parts.at(-1));
  if (!fresh.length) return { mime: 'audio/aac', bytes: new Uint8Array(0), last };
  const bits = (await Promise.all(fresh.map(get))).filter(Boolean);
  if (!bits.length) return null;
  if (pl.init) { const head = await get(pl.init); return head ? { mime: 'audio/mp4', bytes: cat([head, ...bits]), last } : null; }
  return bits[0].indexOf(0x47) >= 0 && bits[0][0] === 0x47 ? { mime: 'audio/aac', bytes: cat(bits.map(audioFromTs)), last } : { mime: 'audio/aac', bytes: cat(bits), last };
}
