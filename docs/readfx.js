// What shows above his head while he is at the cafe screen or reading: the search being typed out letter by letter, then the page he opened;
// with a book open, nothing is typed: a few words of what he is reading lift off the page, stay long enough to be read, and fade. On his way there, and once he has put it down, nothing shows. The frog cannot change this file.
const el = typeof document !== 'undefined' ? document.getElementById('fxline') : null;
let target = '', shown = '', timer = null, doneAt = 0, key = '', page = false, paper = false;
let typedAt = 0, typedFor = '';
function tick() {
  if (!el || paper) return;
  // typed by the clock, not by the frame, so a slow phone still shows it filling in
  if (typedFor !== target) { typedFor = target; typedAt = Date.now(); }
  const chars = Array.from(target), n = Math.min(chars.length, Math.floor((Date.now() - typedAt) / (page ? 70 : 42)));
  shown = chars.slice(0, n).join('');
  if (shown === target && !doneAt) doneAt = Date.now();
  if (shown !== target) doneAt = 0;
  el.textContent = shown;
  el.classList.toggle('typing', shown !== target || !page);
}
// no longer than n letters, and never cut in the middle of a word
export const whole = (t, n) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '')}…`; };
// reading is having the book open in front of him, not walking to where the books are or sitting there afterwards
export const readingNow = (s) => !!(s && s.mode === 'readbook' && !s.sleeping);
const LINE = 3600, PAGE = 14; // how long he is over a line (ms), and how many lines go on a page
// what is on the page in front of him, a line at a time (the books are old ones, long out of copyright)
let bookKey = '', bookBits = [];
function bookLine(b, now = Date.now()) {
  if (bookKey !== b.at) {
    bookKey = b.at; const name = whole(String(b.title || b.topic || '').replace(/, by .*$/, ''), 60), far = b.book && b.book.far ? `, ${b.book.far}% in` : '';
    const words = b.book ? String(b.extract || '').replace(/^(Picking up where it left off|From the start):\s*/i, '').replace(/\s+/g, ' ').split(' ') : [], bits = []; let line = '';
    for (const w of words) { if ((line + ' ' + w).length > 38) { bits.push(line); line = w; } else line = line ? `${line} ${w}` : w; if (bits.length > 130) break; } if (line) bits.push(line);
    bookBits = [name + far, ...bits];
  }
  const i = Math.floor((now - b.at) / LINE); return i < 1 || bookBits.length < 2 ? bookBits[0] : i % 14 === 0 ? bookBits[0] : bookBits[1 + ((i - 1) % (bookBits.length - 1))];
}
// the same text in pieces that make sense by themselves: a sentence, or a part of one, broken where there is a stop or a comma, or else before a small joining word
const JOINS = /\s(?=(?:and|or|but|so|that|which|who|when|while|where|until|because|if|as|with|for|from|into|in|on|at|by|to|of|under|over)\s)/g;
export function phrasesOf(text, most = 72) {
  const out = [], s = String(text || '').replace(/^(Picking up where it left off|From the start):\s*/i, '').replace(/\s+/g, ' ').trim(); let at = 0;
  while (at < s.length) {
    let end = s.length; const rest = s.slice(at, at + most + 1);
    const cut = (re, least) => { let n = 0; for (const x of rest.matchAll(re)) { const e = x.index + x[0].trimEnd().length; if (e >= least && e <= most) n = e; } return n; };
    if (s.length - at > most) end = at + (cut(/[.!?]["”’')]*(?=\s)/g, 18) || cut(/[,;:](?=\s)/g, 26) || cut(JOINS, 26) || cut(/\s(?=\S)/g, 1) || most);
    const t = s.slice(at, end).trim(); if (t) out.push({ at, text: t }); at = end; while (s[at] === ' ') at++;
  }
  return out;
}
let said = { at: null, list: [] };
// which of them he has got to. It keeps step with the line that is marked in the open book
export function phraseNow(b, now = Date.now()) {
  if (said.at !== b.at || said.of !== b.extract) said = { at: b.at, of: b.extract, list: b.book ? phrasesOf(b.extract) : [] };
  bookLine(b, now); const lines = bookBits.slice(1), i = Math.floor((now - b.at) / LINE), name = String(b.title || b.topic || '').replace(/, by .*$/, ''); if (i < 1 || !lines.length || !said.list.length) return i < 2 ? { text: name, title: true } : null;
  const n = (i - 1) % lines.length, from = lines.slice(0, n).reduce((a, l) => a + l.length + 1, 0) + lines[n].length / 2; return { text: (said.list.filter((x) => x.at <= from).at(-1) || said.list[0]).text };
}
function lift(p) {
  const t = p ? p.text : ''; if (el.dataset.said === t) return; el.dataset.said = t; for (const x of el.children) if (!x.classList.contains('gone')) { x.classList.add('gone'); setTimeout(() => x.remove(), 1400); }
  if (t) { const x = document.createElement('span'); x.className = `said${p.title ? ' title' : ''}`; x.textContent = t; el.append(x); }
}
// the same words as they stand on the pages of the book itself: which two pages lie open now, and how far through the book he is
export function pagesOf(b, now = Date.now()) {
  bookLine(b, now); const lines = bookBits.slice(1), pages = Math.max(1, Math.ceil(lines.length / PAGE)), i = Math.floor((now - b.at) / LINE), at = lines.length ? Math.floor((Math.max(0, i - 1) % lines.length) / PAGE) : 0, spread = Math.floor(at / 2);
  const name = String(b.title || b.topic || '').replace(/, by .*$/, ''), page = (n) => ({ head: n % 2 ? '' : name, lines: n < pages ? lines.slice(n * PAGE, (n + 1) * PAGE) : [] });
  return { spread, page: at, line: lines.length ? (Math.max(0, i - 1) % lines.length) % PAGE : 0, left: page(spread * 2), right: page(spread * 2 + 1), far: (b.book && b.book.far) || 0 };
}
// What he looked at last is either a page on the cafe screen or a piece of a book, and each is only shown where it was: a book he has put down is not on the screen, nor a page in his hands
export const screenOf = (b) => (b && b.at && !b.reading ? b : null);
export const openOf = (L) => { const b = L && L.browsing, last = L && (L.reading || [])[0]; return b && b.reading && b.title ? b : last && last.title ? { title: last.title, at: 0, extract: '', book: { title: last.title, far: last.far || 0 } } : { title: 'a book', at: 0, extract: '' }; };
export function updateReadFx(live, s) {
  if (!el) return;
  const seen = live && live.browsing;
  const atPc = !!(s && s.mode !== 'walk' && (s.atScreen || s.mode === 'type'));
  const reading = readingNow(s);
  const b = reading ? (seen && seen.reading ? seen : null) : screenOf(seen), fresh = !!(b && b.at && Date.now() - b.at < 45 * 60_000);
  if (!s || s.sleeping || !(atPc || reading) || !fresh) {
    if (timer) { clearInterval(timer); timer = null; }
    target = ''; shown = ''; key = ''; page = false; el.style.display = 'none'; if (paper) { paper = false; el.textContent = ''; delete el.dataset.said; el.classList.remove('paper'); }
    return;
  }
  const book = reading;
  if (book !== paper) { paper = book; el.textContent = ''; delete el.dataset.said; el.classList.remove('typing'); el.classList.toggle('paper', book); }
  if (book) { if (timer) { clearInterval(timer); timer = null; } target = ''; shown = ''; key = ''; page = false; el.style.display = 'block'; lift(phraseNow(b)); return; }
  const query = whole(b.query || b.topic, 60);
  const k = String(b.at);
  if (k !== key) { key = k; page = false; shown = ''; doneAt = 0; }
  // once the search has been typed and left a moment, the page he opened takes its place
  if (!page && shown === query && Date.now() - doneAt > 1800 && b.title) page = true;
  target = page ? whole(b.title, 70) : query;
  el.style.display = 'block';
  if (!timer) timer = setInterval(tick, 70);
}
