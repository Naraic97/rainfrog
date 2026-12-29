// What is on the computer at the cafe, or in the book he has open in the nook. The frog cannot change this file.
import { showBook, shutBook, pictureBit } from './bookview.js?v=20261221zzzzzzzzzzzzt';
import { screenOf } from './readfx.js?v=20261221zzzzzzzzzzzzt';
import { writing, showPad, shutPad } from './croakpad.js?v=20261221zzzzzzzzzzzzt';
let cafeKey = '', cafeTyper = 0;
// the cafe screen: when it sits at the computer, show what it searched for and what it is reading
export function showCafe(cafeEl, el, live, atScreen, reading = false) {
  if (reading) { shutPad(cafeEl); cafeEl.classList.add('on'); showBook(cafeEl, live); return; } // with a book he sits in the nook, and it is the pages that are shown
  if (shutBook(cafeEl)) cafeKey = '';
  const b0 = screenOf(live && live.browsing);
  // sitting at the computer always shows the screen: the last page he looked at, or a waiting page if he has not looked anything up yet
  cafeEl.classList.toggle('on', !!atScreen);
  if (!atScreen) { if (shutPad(cafeEl)) cafeKey = ''; return; }
  { const on = writing(live); if (on) { showPad(cafeEl, el, live.pad, on); return; } if (shutPad(cafeEl)) cafeKey = ''; } // he writes first, and looks things up after
  const b = b0 && b0.at ? b0 : { at: 0, topic: 'waiting', query: 'looking something up…', source: 'search', results: [], extract: '' };
  const key = `${b.at}|${b.topic}`;
  if (key === cafeKey) return;
  cafeKey = key;
  const bar = el('div', 'bar');
  bar.append(el('i'), el('i'), el('i'), el('span', 'url', b.url ? b.url.replace(/^https:\/\//, '') : (b.source || 'search') + ': ' + (b.query || b.topic)));
  const body = el('div', 'body');
  body.append(el('div', 'q', b.query || b.topic));
  if (b.results && b.results.length) {
    const ul = el('ul');
    b.results.forEach((r, i) => ul.append(el('li', i === 0 ? 'open' : '', r)));
    body.append(ul);
  }
  if (b.error) body.append(el('p', 'err', b.error));
  if (b.title) {
    body.append(el('h3', '', b.title));
    if (b.thumb && /^https:\/\/(upload\.wikimedia\.org|i\.ytimg\.com)\//.test(b.thumb)) { const im = document.createElement('img'); im.src = b.thumb; im.alt = ''; body.append(im); }
    if (b.article) body.append(el('small', '', `${b.article.of > 1 ? `Part ${b.article.part} of ${b.article.of} · ` : ''}${b.source === 'craft' ? 'an old book, Project Gutenberg' : 'from Wikipedia, CC BY-SA'}`));
    body.append(el('p', b.book || b.source === 'poetry' ? 'passage' : '', b.extract || ''));
    const bit = b.seen && pictureBit({ url: b.thumb, seen: b.seen }, 'A picture in the book. What he saw in it:'); if (bit) body.append(bit);
    else if (b.seen) body.append(el('p', 'quiet', 'What he saw in the picture: ' + b.seen));
    // a real recording: the frog is given the description, and you can hear the clip it is listening to
    if (b.audio && /^https:\/\/(upload\.wikimedia\.org|static\.inaturalist\.org|inaturalist-open-data\.s3\.amazonaws\.com)\//.test(b.audio)) {
      const btn = el('button', 'hear', '▶ hear what it is listening to');
      let au = null;
      btn.addEventListener('click', () => {
        if (au && !au.paused) { au.pause(); btn.textContent = '▶ hear what it is listening to'; return; }
        au = au || new Audio(b.audio); au.volume = 0.8; au.onended = () => { btn.textContent = '▶ hear what it is listening to'; };
        au.play().then(() => { btn.textContent = '■ stop'; }).catch(() => { btn.textContent = 'could not play that one'; });
      });
      body.append(btn);
    }
  }
  cafeEl.replaceChildren(bar, body);
  // the search is typed out letter by letter, and the page appears once it is done
  clearInterval(cafeTyper);
  const q = body.querySelector('.q');
  if (q && b.at) {
    const full = q.textContent; let i = 0;
    q.textContent = ''; q.classList.add('typing');
    for (const k of Array.from(body.children)) if (k !== q) k.style.visibility = 'hidden';
    cafeTyper = setInterval(() => {
      i += 1; q.textContent = full.slice(0, i);
      if (i >= full.length) { clearInterval(cafeTyper); q.classList.remove('typing'); for (const k of Array.from(body.children)) k.style.visibility = ''; }
    }, Math.max(35, Math.min(110, 2600 / Math.max(1, full.length))));
  }
}
