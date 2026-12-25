// What shows above his head while he is at the cafe screen or reading: the search being typed out letter by letter, then the page he opened;
// in the nook, the title of the book he has open. The frog cannot change this file.
const el = typeof document !== 'undefined' ? document.getElementById('fxline') : null;
let target = '', shown = '', timer = null, doneAt = 0, key = '', page = false;
let typedAt = 0, typedFor = '';
function tick() {
  if (!el) return;
  // typed by the clock, not by the frame, so a slow phone still shows it filling in
  if (typedFor !== target) { typedFor = target; typedAt = Date.now(); }
  const chars = Array.from(target), n = Math.min(chars.length, Math.floor((Date.now() - typedAt) / (page ? 70 : 42)));
  shown = chars.slice(0, n).join('');
  if (shown === target && !doneAt) doneAt = Date.now();
  if (shown !== target) doneAt = 0;
  el.textContent = shown;
  el.classList.toggle('typing', shown !== target || !page);
}
// over a book: its name and how far in he is, and then what is on the page in front of him, a few words at a time (the books are old ones, long out of copyright)
const LINE = 3600, PAGE = 14; // how long he is over a line (ms), and how many lines go on a page
let bookKey = '', bookBits = [];
function bookLine(b, now = Date.now()) {
  if (bookKey !== b.at) {
    bookKey = b.at; const name = String(b.title || b.topic || '').replace(/, by .*$/, '').slice(0, 34), far = b.book && b.book.far ? `, ${b.book.far}% in` : '';
    const words = b.book ? String(b.extract || '').replace(/^(Picking up where it left off|From the start):\s*/i, '').replace(/\s+/g, ' ').split(' ') : [], bits = []; let line = '';
    for (const w of words) { if ((line + ' ' + w).length > 38) { bits.push(line); line = w; } else line = line ? `${line} ${w}` : w; if (bits.length > 130) break; } if (line) bits.push(line);
    bookBits = [name + far, ...bits];
  }
  const i = Math.floor((now - b.at) / LINE); return i < 1 || bookBits.length < 2 ? bookBits[0] : i % 14 === 0 ? bookBits[0] : bookBits[1 + ((i - 1) % (bookBits.length - 1))];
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
  const atPc = !!(s && (s.atScreen || s.mode === 'type'));
  const reading = !!(s && (s.mode === 'readbook' || /nook|reading a book/.test(String(s.label || ''))));
  const b = reading ? (seen && seen.reading ? seen : null) : screenOf(seen), fresh = !!(b && b.at && Date.now() - b.at < 45 * 60_000);
  if (!s || s.sleeping || !(atPc || reading) || !fresh) {
    if (timer) { clearInterval(timer); timer = null; }
    target = ''; shown = ''; key = ''; page = false; el.style.display = 'none';
    return;
  }
  const book = reading;
  const query = String(b.query || b.topic || '').slice(0, 40);
  const k = `${b.at}|${book}`;
  if (k !== key) { key = k; page = false; shown = ''; doneAt = 0; }
  // once the search has been typed and left a moment, the page he opened takes its place
  if (!book && !page && shown === query && Date.now() - doneAt > 1800 && b.title) page = true;
  target = book ? bookLine(b) : page ? String(b.title || '').slice(0, 44) : query;
  el.style.display = 'block';
  if (!timer) timer = setInterval(tick, 70);
}
