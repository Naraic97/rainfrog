// The bookcase, when it is tapped: his shelves drawn flat with every book's back to whoever looks on. Point at one, or tap it, and it says whether he has read it, how far in he is, and what he took from it.
// The frog cannot change this file.
import { thickOf } from './covers.js?v=20261221zzzzzzzzzzzzt';
import { coverOf } from './openbook.js?v=20261221zzzzzzzzzzzzt';
import { pictureBit } from './bookview.js?v=20261221zzzzzzzzzzzzt';
const CSS = `.bcase .bcard{position:sticky;top:var(--tabs,38px);z-index:1;background:#fbfcf8;padding:8px 0;min-height:118px;max-height:min(22vh,200px);overflow-y:auto;border-bottom:1px solid #c3cebf}
.bcase .bcard h3{margin:0}.bcase .bbar{height:6px;border-radius:3px;background:#c3cebf;overflow:hidden;margin:5px 0}.bcase .bbar i{display:block;height:100%;background:#2f6146}
.bcase .bname{display:flex;justify-content:space-between;margin:10px 0 3px;font-size:12.5px;color:#4a564d}
.bcase .bshelf{display:flex;align-items:flex-end;gap:2px;overflow-x:auto;height:142px;padding:8px 8px 0;background:linear-gradient(#3b291f,#54392b);border:solid #7a5b44;border-width:0 5px 8px;border-radius:2px}
.bcase .bshelf.none{height:26px;align-items:center;color:#d9c7ae;font-size:12px;padding:0 8px}
.bcase .bspine{position:relative;flex:0 0 auto;border:0;border-radius:2px 2px 0 0;padding:0;cursor:pointer;box-shadow:inset 2px 0 3px #ffffff30,inset -2px 0 4px #0005}
.bcase .bspine span{position:absolute;inset:9px 0 14px;writing-mode:vertical-rl;display:flex;align-items:center;justify-content:flex-start;font:11.5px/1.12 Georgia,serif;overflow:hidden;text-align:left}
.bcase .bspine span b{font-weight:normal;overflow:hidden;max-height:100%}
.bcase .bspine i{position:absolute;left:3px;right:3px;bottom:5px;height:4px;border-radius:2px;background:#0005;overflow:hidden}.bcase .bspine i b{display:block;height:100%;background:#ffd36b}
.bcase .bspine.on{outline:3px solid #ffd36b;outline-offset:-1px;z-index:1}.bcase .bspine.out{opacity:.35}`;
const pale = (c) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11 > 125;
export const howFar = (b) => (b.waiting ? 'New. He has not found it yet' : b.far >= 100 ? 'He has read it to the end' : b.far ? `He is ${b.far}% of the way through` : 'He has not opened it yet');
// every book there is to show, his own and the cafe's
export const booksOf = (L) => [...(L.bookcase || []), ...(L.cafeBooks || []).map((b) => ({ ...b, cafe: true }))];
export const bookBy = (L, t) => booksOf(L).find((b) => b.title === t) || null;
const said = (t) => t.charAt(0).toUpperCase() + t.slice(1);
let chosen = null; const slid = {};
export const choose = (title) => { chosen = title; };
export function cardOf(b, el, ago) {
  const box = document.createDocumentFragment(), add = (...x) => box.append(...x); add(el('h3', '', b.title), el('p', 'quiet', [`by ${b.by}`, b.cafe ? 'one of the cafe’s own' : b.sort].filter(Boolean).join(' · ')));
  if (b.far) { const bar = el('div', 'bbar'), f = el('i'); f.style.width = `${Math.max(2, Math.min(100, b.far))}%`; bar.append(f); add(bar); }
  add(el('p', '', `${howFar(b)}${b.far && b.at ? `, and last had it open ${ago(b.at)}` : ''}.${b.home ? ' He has it at home with him just now.' : b.away ? ' It is not on the bookcase just now.' : ''}`));
  if (b.kept) { add(el('h4', '', 'What he took away from it')); for (const x of b.kept.slice().reverse()) add(el('p', '', said(x))); } else if (b.far) add(el('p', 'quiet', 'He has not kept anything from it yet.'));
  if (b.feel) add(el('h4', '', 'How he feels about it'), el('q', '', `“${b.feel}”`)); if (b.wonder) add(el('h4', '', 'What it makes him wonder'), el('q', '', `“${b.wonder}”`));
  const pic = pictureBit(b.pic, 'The last picture he looked at in it. What he saw:'); if (pic) add(pic); return box;
}
export function renderShelf(view, L, el, ago) {
  if (!document.getElementById('bcasecss')) { const st = el('style', '', CSS); st.id = 'bcasecss'; document.head.append(st); }
  const his = L.bookcase || [], cafe = booksOf(L).filter((b) => b.cafe), box = el('div', 'bcase'), card = el('div', 'bcard'), backs = new Map(), read = his.filter((b) => b.far >= 100).length, begun = his.filter((b) => b.far && b.far < 100).length;
  view.replaceChildren(box); box.append(card);
  const show = (t) => {
    const b = t && bookBy(L, t); for (const [k, x] of backs) x.classList.toggle('on', !!b && k === t); card.scrollTop = 0;
    if (b) return card.replaceChildren(cardOf(b, el, ago)); card.replaceChildren(el('h3', '', 'His bookcase'), el('p', '', `${his.length} book${his.length === 1 ? '' : 's'} of his own: ${read} read to the end, ${begun} begun, ${his.length - read - begun} not opened yet.`), el('p', 'quiet', matchMedia('(hover: hover)').matches ? 'Point at a book to see how he got on with it.' : 'Tap a book to see how he got on with it.'));
  };
  const back = (b) => {
    const c = coverOf(b.title), s = el('button', `bspine${b.home || b.away ? ' out' : ''}`), name = el('span'); s.type = 'button'; s.setAttribute('aria-label', `${b.title}. ${howFar(b)}`); name.append(el('b', '', b.title.replace(/^(?:The|A|An) (?=[A-Z])/, ''))); s.append(name);
    s.style.cssText = `width:${Math.max(32, Math.round(thickOf(b.title) * 225))}px;height:${110 + (b.title.length * 7) % 20}px;background:#${c.toString(16).padStart(6, '0')};color:${pale(c) ? '#2b1d10' : '#f3e6c4'}`; if (b.far) { const i = el('i'), f = el('b'); f.style.width = `${Math.max(8, Math.min(100, b.far))}%`; i.append(f); s.append(i); }
    s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(b.title); }); s.addEventListener('focus', () => show(b.title)); s.addEventListener('click', () => { chosen = b.title; show(chosen); }); backs.set(b.title, s); return s;
  };
  const shelf = (label, list, k, note) => {
    const h = el('div', 'bname'); h.append(el('span', '', label), el('span', '', note || (list.length ? String(list.length) : ''))); const r = el('div', list.length ? 'bshelf' : 'bshelf none'); if (list.length) r.append(...list.map(back)); else r.append(el('span', '', 'Empty, for now'));
    r.addEventListener('scroll', () => { slid[k] = r.scrollLeft; }); r.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') show(chosen); }); box.append(h, r); if (slid[k]) requestAnimationFrame(() => { r.scrollLeft = slid[k]; });
  };
  const NAMES = ['Bottom shelf', 'Second shelf', 'Third shelf', 'Top shelf'];
  for (const i of [3, 2, 1, 0]) { const l = his.filter((b) => b.shelf === i).sort((a, b) => a.n - b.n), own = (l.find((b) => b.pile) || {}).pile; if (i === 3 ? l.length : true) shelf(own ? `“${own}”` : NAMES[i], l, i); }
  const new1 = his.filter((b) => b.waiting), away = his.filter((b) => b.shelf === undefined && !b.waiting); if (new1.length) shelf('Just come, and not found yet', new1, 'new'); if (away.length) shelf('Not on the bookcase just now', away, 'away');
  if (cafe.length) shelf('The cafe’s own books, at the end of the top shelf', cafe, 'cafe');
  show(chosen); const on = backs.get(chosen); if (on) requestAnimationFrame(() => { const r = on.parentElement; if (on.offsetLeft < r.scrollLeft || on.offsetLeft + on.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollLeft = on.offsetLeft - r.clientWidth / 2; });
}
