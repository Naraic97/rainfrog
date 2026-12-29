// The book he is reading, as he sees it: the page he is on, the line he has got to, and how far in he is. It turns when he turns it. It goes where the cafe screen
// is shown, and only while he sits with a book. The words are the ones on the pages in his hands. The frog cannot change this file.
import { openOf, pagesOf } from './readfx.js?v=20261221zzzzzzzzzzzzt';
const CSS = `
#cafe.book { background: #5a3a2b; } #cafe.book .body { padding: 10px 12px 12px; container-type: inline-size; }
#cafe .bk-top { color: #f3e7d3; padding: 9px 13px 0; font: 13px/1.35 Georgia, serif; } #cafe .bk-top b { display: block; font-size: 15px; } #cafe .bk-bar { height: 5px; border-radius: 3px; background: #3b2318; margin-top: 7px; overflow: hidden; } #cafe .bk-bar i { display: block; height: 100%; background: #d6a74f; }
#cafe .bk-open { display: grid; grid-template-columns: 1fr; perspective: 900px; } #cafe .bk-page { background: #f3ead3; color: #3d3224; padding: 14px 16px 12px; font: clamp(14px, 4.7cqw, 18px)/1.55 Georgia, serif; min-height: 250px; box-sizing: border-box; display: flex; flex-direction: column; } #cafe .bk-page.off { display: none; } #cafe .bk-page p { margin: 0; white-space: normal; flex: 1; }
#cafe .bk-page .hd { text-align: center; font-style: italic; font-size: 12.5px; color: #6d5c44; margin-bottom: 8px; } #cafe .bk-page .ft { text-align: center; font-size: 12px; color: #6d5c44; margin-top: 8px; } #cafe .bk-page .on { background: #eccb80; border-radius: 2px; } #cafe .bk-page .hd:empty { display: none; }
#cafe .bk-left { border-radius: 4px 0 0 4px; box-shadow: inset -14px 0 18px -14px rgba(60,40,20,.55); } #cafe .bk-right { border-radius: 0 4px 4px 0; box-shadow: inset 14px 0 18px -14px rgba(60,40,20,.55); } #cafe .bk-turn { animation: bkturn .6s ease-out; transform-origin: 0 50%; }
@keyframes bkturn { from { transform: rotateY(-75deg); opacity: .4; } to { transform: none; opacity: 1; } } @media (prefers-reduced-motion: reduce) { #cafe .bk-turn { animation: none; } }
@container (min-width: 560px) { #cafe .bk-page { font-size: 15.5px; } #cafe .bk-open { grid-template-columns: 1fr 1fr; } #cafe .bk-page.off { display: flex; } }
#cafe .bk-pic:not(:empty) { padding: 10px 12px 0; }
.bpic { display: flex; gap: 10px; align-items: flex-start; width: 100%; box-sizing: border-box; margin: 6px 0; padding: 8px; border: 1px solid #cdbf9d; border-radius: 6px; background: #f3ead3; color: #3d3224; font: 13.5px/1.45 Georgia, serif; text-align: left; cursor: pointer; }
.bpic img { width: 92px; max-height: 92px; object-fit: contain; flex: none; background: #fff; border-radius: 3px; } .bpic span { flex: 1; min-width: 0; } .bpic span span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; } .bpic b { display: block; font-size: 12.5px; color: #6d5c44; font-weight: normal; font-style: italic; }
.bpic.big { flex-direction: column; } .bpic.big img { width: 100%; max-height: 46vh; } .bpic.big span span { display: block; } #cafe .bpic { margin: 0; } #cafe .bpic.big { max-height: 36vh; overflow-y: auto; } #cafe .bpic img { float: none; margin: 0; width: 92px; max-width: none; } #cafe .bpic.big img { width: 100%; max-height: 20vh; }
`;
let styled = false, key = '', page = -1, line = '';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
function leaf(p, side, n, here) {
  const d = el('div', `bk-page bk-${side}${here ? '' : ' off'}`), t = el('p'); d.append(el('div', 'hd', p.head));
  p.lines.forEach((l, i) => { const s = el('span', '', l); s.dataset.at = `${n}|${i}`; t.append(s, ' '); }); d.append(t, el('div', 'ft', p.lines.length ? `${n + 1}` : '')); return d;
}
const style = () => { if (styled) return; styled = true; const s = el('style'); s.textContent = CSS; document.head.append(s); };
// a picture he has looked at in one of his books, and what he saw in it. Small at first, and large when it is pressed. It is only ever fetched from the library the books come from
const FROM = /^https:\/\/www\.gutenberg\.org\/cache\/epub\/\d+\/images\/[^/?#]+$/, wide = new Set();
export function pictureBit(pic, label) {
  if (!pic || !pic.seen || !FROM.test(String(pic.url || ''))) return null; style();
  const d = el('button', 'bpic'), im = el('img'), w = el('span'), set = () => { d.classList.toggle('big', wide.has(pic.url)); d.setAttribute('aria-expanded', String(wide.has(pic.url))); }; d.type = 'button';
  im.alt = 'The picture in the book'; im.referrerPolicy = 'no-referrer'; im.onerror = () => im.remove(); im.src = pic.url; w.append(el('b', '', label), el('span', '', pic.seen)); d.append(im, w); set();
  d.addEventListener('click', () => { if (wide.has(pic.url)) wide.delete(pic.url); else wide.add(pic.url); set(); }); return d;
}
// puts the book in `host`. Called again and again: only what has changed is drawn
export function showBook(host, live, now = Date.now()) {
  style();
  const b = openOf(live), P = pagesOf(b, now), k = `${b.at}|${b.title}`, by = /, by (.+)$/.exec(String(b.title || '')), name = String(b.title || '').replace(/, by .*$/, ''), blank = !P.left.lines.length && !P.right.lines.length;
  host.classList.add('book');
  if (k !== key || !host.querySelector('.bk-open')) {
    key = k; page = -1; line = ''; const top = el('div', 'bk-top'), bar = el('div', 'bk-bar'), fill = el('i'), body = el('div', 'body'); fill.style.width = `${P.far}%`; bar.append(fill);
    top.append(el('b', '', name), el('span', '', [by ? `by ${by[1]}` : '', P.far ? `${P.far}% read` : 'just begun'].filter(Boolean).join(', ')), bar); body.append(el('div', 'bk-open'));
    const pic = el('div', 'bk-pic'), one = pictureBit(b.thumb && { url: b.thumb, seen: b.seen }, 'He is looking at this picture. What he sees:'); if (one) pic.append(one); host.replaceChildren(top, pic, body);
  }
  if (P.page !== page) {
    const turned = page >= 0 && P.page > page; page = P.page; const open = host.querySelector('.bk-open');
    if (blank) open.replaceChildren(leaf({ head: name, lines: ['He is finding his place…'] }, 'right', 0, true)); else open.replaceChildren(leaf(P.left, 'left', P.spread * 2, page % 2 === 0), leaf(P.right, 'right', P.spread * 2 + 1, page % 2 === 1));
    if (turned) for (const q of open.children) if (!q.classList.contains('off')) q.classList.add('bk-turn');
    line = ''; const body = host.querySelector('.body'); if (body) body.scrollTop = 0;
  }
  const at = `${P.page}|${P.line}`; if (at !== line && !blank) { line = at; for (const s of host.querySelectorAll('.bk-page span')) s.classList.toggle('on', s.dataset.at === at); const on = host.querySelector('.bk-page span.on'), body = host.querySelector('.body'); if (on && body && body.scrollHeight > body.clientHeight + 4) body.scrollTo({ top: Math.max(0, on.offsetTop - body.offsetTop - body.clientHeight * 0.45), behavior: 'smooth' }); }
}
export const shutBook = (host) => { if (!host.classList.contains('book')) return false; host.classList.remove('book'); key = ''; host.replaceChildren(); return true; };
