// Goes through every book he can read and notes where its pictures sit in the plain text, so that nothing has to be worked out while he reads.
// Run it again when a book is added:  node scripts/book-pictures.mjs [folder to keep the downloads in]
// Writes engine/bookpics.data.mjs: { id: [length of the text, 'place:file|place:file'] }, places counted from the start of the text, in base 36, each from the one before.
import fs from 'node:fs';
import { SHELF, GIFT_BOOKS, NIGHT_BOOKS } from '../engine/books.mjs';
import { CRAFT_BOOKS } from '../engine/craft.mjs';
import { rawBody } from '../engine/bookpics.mjs';
const keep = process.argv[2] || '/tmp/book-pictures'; fs.mkdirSync(keep, { recursive: true });
// left out: The Water-Babies (its drawings are mostly of small children with nothing on)
const LEAVE = new Set(['1018']);
const DECOR = /decorat|ornament|\binitial\b|capital|tail-?piece|head-?piece|colophon|enlarge|logo|publisher|printer|divider|^cover|\bcover\b|title ?page|signature|^[A-Z]$|^[*—-]+$|^\{?frontispiece\}?$/i;
const get = async (id, ext, url) => { const f = `${keep}/${id}.${ext}`; if (fs.existsSync(f) && fs.statSync(f).size > 5000) return fs.readFileSync(f, 'utf8'); const r = await fetch(url, { headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project)' }, signal: AbortSignal.timeout(60_000) }); if (!r.ok) throw new Error(`${url} ${r.status}`); const t = await r.text(); fs.writeFileSync(f, t); return t; };
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”' };
const plain = (h) => h.replace(/<(style|script|head)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (x, n) => NAMED[n] || x);
// only the letters, small, and where each of them stood
function letters(t) { let s = ''; const at = []; for (let i = 0; i < t.length; i++) { const c = t[i].toLowerCase(); if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) { s += c; at.push(i); } } return { s, at }; }
const out = {}, books = [...new Map([...SHELF, ...GIFT_BOOKS, ...NIGHT_BOOKS, ...CRAFT_BOOKS].map((b) => [String(b.id), b])).values()];
for (const b of books) {
  const id = String(b.id); if (LEAVE.has(id)) continue; let txt, html;
  try { txt = await get(id, 'txt', `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`); html = await get(id, 'html', `https://www.gutenberg.org/cache/epub/${id}/pg${id}-images.html`); } catch (e) { console.log('MISSED', id, b.title, String(e)); process.exitCode = 1; continue; }
  { const a = html.search(/\*\*\* ?START OF/), z = html.search(/\*\*\* ?END OF/); html = html.slice(a > 0 ? html.indexOf('</', a) : 0, z > 0 ? z : html.length); } // only the book itself, without what the library wrote before and after it
  const body = rawBody(txt), T = letters(body), text = plain(html.replace(/<img\b[^>]*>/gi, () => '\u0001')), H = letters(text), marks = [];
  // the pictures, in their order, each with how many letters of the page come before it
  { let n = 0; for (const c of text) { if (c === '\u0001') marks.push(n); else { const k = c.toLowerCase(); if ((k >= 'a' && k <= 'z') || (k >= '0' && k <= '9')) n++; } } }
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]), at = (tag, k) => { const m = new RegExp(`\\b${k}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag); return m ? plain(m[2] ?? m[3] ?? '').trim() : ''; }, uses = {}; for (const t of imgs) uses[at(t, 'src')] = (uses[at(t, 'src')] || 0) + 1;
  const got = []; let lost = 0, decor = 0;
  imgs.forEach((t, i) => {
    const src = at(t, 'src'), alt = at(t, 'alt'), w = +at(t, 'width').replace(/px$/, '') || 0;
    if (!/^images\/[^|:]+\.(jpe?g|png|gif)$/i.test(src) || uses[src] > 1 || DECOR.test(alt) || /cover|deco|orn\d|enlarge|logo|title-?page|colophon|bracket|brace|formula|fraction/i.test(src) || /presentation/.test(at(t, 'data-role')) || (w && w < 90)) { decor++; return; }
    // the words that follow it on the page are looked for in the plain text, near where they should be; then the words before it
    const n = marks[i], find = (a, z, end) => { const s = H.s.slice(Math.max(0, a), z); if (s.length < 24) return -1; const guess = (n / H.s.length) * T.s.length, far = T.s.length * 0.12 + 4000; let best = -1; for (let k = T.s.indexOf(s); k >= 0; k = T.s.indexOf(s, k + 1)) if (Math.abs(k - guess) < far && (best < 0 || Math.abs(k - guess) < Math.abs(best - guess))) best = k; return best < 0 ? -1 : end ? best + s.length : best; };
    let p = -1; for (const L of [60, 36]) { for (const skip of [0, 40, 120, 300]) { if (p >= 0) break; p = find(n + skip, n + skip + L, false); } if (p >= 0) break; for (const skip of [0, 40, 120]) { if (p >= 0) break; p = find(n - skip - L, n - skip, true); } }
    if (p < 0) { lost++; return; }
    got.push([T.at[Math.min(p, T.at.length - 1)], src.slice(7)]);
  });
  got.sort((x, y) => x[0] - y[0]);
  if (got.length) { let was = 0; out[id] = [body.length, got.map(([o, f]) => { const d = o - was; was = o; return `${d.toString(36)}:${f}`; }).join('|')]; }
  if (imgs.length > 1) console.log(id, b.title.slice(0, 40), '| pictures', imgs.length, 'kept', got.length, 'left out', decor, 'not placed', lost);
}
fs.writeFileSync(new URL('../engine/bookpics.data.mjs', import.meta.url), `// Where the pictures sit in his books. Written by scripts/book-pictures.mjs, not by hand.\nexport const PLACES = ${JSON.stringify(out).replace(/\],/g, '],\n')};\n`);
console.log('books with pictures', Object.keys(out).length, 'pictures', Object.values(out).reduce((n, [, l]) => n + l.split('|').length, 0));
