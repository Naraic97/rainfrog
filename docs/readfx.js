// What shows above his head while he is at the cafe screen or reading: the search being typed out letter by letter, then the page he opened;
// in the nook, the title of the book he has open. The frog cannot change this file.
const el = typeof document !== 'undefined' ? document.getElementById('fxline') : null;
let target = '', shown = '', timer = null, doneAt = 0, key = '', page = false;
let typedAt = 0, typedFor = '';
function tick() {
  if (!el) return;
  // typed by the clock, not by the frame, so a slow phone still shows it filling in
  if (typedFor !== target) { typedFor = target; typedAt = Date.now(); }
  const chars = Array.from(target), n = Math.min(chars.length, Math.floor((Date.now() - typedAt) / 70));
  shown = chars.slice(0, n).join('');
  if (shown === target && !doneAt) doneAt = Date.now();
  if (shown !== target) doneAt = 0;
  el.textContent = shown;
  el.classList.toggle('typing', shown !== target || !page);
}
export function updateReadFx(live, s) {
  if (!el) return;
  const b = live && live.browsing;
  const atPc = !!(s && (s.atScreen || s.mode === 'type'));
  const reading = !!(s && (s.mode === 'readbook' || /nook|reading a book/.test(String(s.label || ''))));
  const fresh = !!(b && b.at && Date.now() - b.at < 45 * 60_000);
  if (!s || s.sleeping || !(atPc || reading) || !fresh) {
    if (timer) { clearInterval(timer); timer = null; }
    target = ''; shown = ''; key = ''; page = false; el.style.display = 'none';
    return;
  }
  const book = reading || !!b.reading;
  const query = `🔎 ${String(b.query || b.topic || '').slice(0, 40)}`;
  const k = `${b.at}|${book}`;
  if (k !== key) { key = k; page = false; shown = ''; doneAt = 0; }
  // once the search has been typed and left a moment, the page he opened takes its place
  if (!book && !page && shown === query && Date.now() - doneAt > 1800 && b.title) page = true;
  target = book ? `📖 ${String(b.title || b.topic || '').slice(0, 48)}` : page ? `📄 ${String(b.title || '').slice(0, 44)}` : query;
  el.style.display = 'block';
  if (!timer) timer = setInterval(tick, 70);
}
