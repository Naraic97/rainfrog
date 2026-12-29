// The pictures in his old books: which of them stand on the pages he has open. They come from the same place as the words (Project Gutenberg). The frog cannot change this file.
import { PLACES } from './bookpics.data.mjs';
export const PICTURE_URL = /^https:\/\/www\.gutenberg\.org\/cache\/epub\/\d+\/images\/[^/?#]+\.(?:jpe?g|png|gif)$/i;
// the words of the book itself, counted the same way as his place in it is (nextPassage in mind.mjs)
export function rawBody(full) {
  let body = String(full || ''); const a = body.search(/\*\*\* ?START OF[^\n]*\n/); if (a >= 0) body = body.slice(body.indexOf('\n', a) + 1);
  const z = body.search(/\*\*\* ?END OF/); if (z > 0) body = body.slice(0, z); return body.replace(/\r/g, '');
}
// the pictures between two places in a book. If the text has been put right since they were noted, the places move with it; if it is another text altogether, there are none
export function picturesIn(id, from, to, total, places = PLACES) {
  const P = places[id]; if (!P || !total || Math.abs(total / P[0] - 1) > 0.02) return [];
  const k = total / P[0], out = []; let at = 0;
  for (const s of P[1].split('|')) { const i = s.indexOf(':'); at += parseInt(s.slice(0, i), 36); const o = Math.round(at * k); if (o >= to) break; if (o >= from) out.push({ at: o, url: `https://www.gutenberg.org/cache/epub/${id}/images/${encodeURIComponent(s.slice(i + 1))}` }); }
  return out;
}
// where a piece that was cut out for him (with its lines run together and its picture notes gone) stands in the book
export function placeOf(body, piece, most = 9000) {
  const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), words = String(piece || '').trim().split(/\s+/), find = (l) => (l.length < 4 ? -1 : body.search(new RegExp(l.map(esc).join('[\\s_]+'))));
  for (const n of [0, 10, 25]) { const i = find(words.slice(n, n + 9)); if (i >= 0) return [i, i + Math.min(most, String(piece).length + 400)]; } return null;
}
// one picture for the pages he has open: the one whose words say most about what he is after, or else the one in the middle of them, and not one that he has looked at before
export function pictureFor(id, body, from, to, { seen = [], stems = [] } = {}) {
  const all = picturesIn(id, from, to, body.length), fresh = all.filter((p) => !seen.includes(picKey(p.url))); if (!fresh.length) return null;
  const says = (p) => { const t = body.slice(Math.max(0, p.at - 250), p.at + 350).toLowerCase(); return stems.filter((w) => t.includes(w)).length; }, mid = (from + to) / 2;
  const best = fresh.sort((a, b) => says(b) - says(a) || Math.abs(a.at - mid) - Math.abs(b.at - mid))[0], about = body.slice(Math.max(0, best.at - 160), best.at + 260).replace(/_/g, '').replace(/\s+/g, ' ').trim();
  return { url: best.url, about, of: all.length };
}
export const picKey = (url) => { const x = /epub\/(\d+)\/images\/(.+)$/.exec(String(url || '')); return x ? `${x[1]}/${decodeURIComponent(x[2])}` : ''; };
// a note in the text that a picture stands there, put as he would see it: the words under a picture stay, and an empty note goes
export const tidyNotes = (t) => String(t || '').replace(/\[Illustration:?\s*([^\]]*)\]/gi, (_, c) => (c.trim() ? `(Under a picture: ${c.trim()})` : '')).replace(/\[Illustration[^\]]*$/i, '').replace(/[ \t]{2,}/g, ' ');
