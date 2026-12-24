// How every tab but the Journey is laid out: a band at the top that says it in one line, parts to choose between, and cards that keep to what matters until more is asked for.
// It only dresses what the tabs have already written. The frog cannot change this file.
const CSS = `
.jwide #journal { width: min(1080px, 100vw); background: #ecf1e9; }
.jwide #tabs { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; box-shadow: 0 -18px 0 #ecf1e9, 0 -36px 0 #ecf1e9, 0 -54px 0 #ecf1e9; }
#gift { display: none; } .ongifts #gift { display: flex; flex-wrap: wrap; gap: 8px; margin: 4px 0 14px; } .ongifts #gift > button { order: -1; } .ongifts #gift .giftform { flex: 1 1 100%; max-width: 560px; }
.jwide #gift button { min-height: 44px; padding: 9px 16px; border: 1px solid #2f6146; border-radius: 8px; background: none; color: #1f4530; font: 14.5px Georgia, serif; text-decoration: none; cursor: pointer; } .jwide #gift > button.link { background: #d9752e; border-color: #d9752e; color: #1c1108; font-weight: bold; }
@media (min-width: 761px) { .jwide #journal { padding-top: 12px; } .jwide #tabs { padding-right: 120px !important; top: -12px; }  .jwide #tabs { margin: 0 -18px 8px; padding: 4px 18px 8px; } .jwide #tabs button { font-size: 15px; padding: 7px 14px; border-radius: 8px; color: #3f4c42; } .jwide #tabs button.on { background: #24392e; border-color: #24392e; color: #fff; } }
@media (min-width: 761px) and (max-width: 1440px) { .jwide.panelopen #hud, .jwide.panelopen #radiobox { visibility: hidden; } }
@media (min-width: 901px) { .jwide.panelopen #side { right: 26px; z-index: 6; width: auto; } .jwide.panelopen #side #qcard, .jwide.panelopen #side #sound { display: none !important; } }
.pg { margin: 0 -18px -20px; color: #26302a; font-size: 15px; line-height: 1.5; } .pg .band { background: #24392e; color: #f2f5ec; padding: 22px 24px 24px; } .pg .band h2 { margin: 0; font-weight: normal; font-size: 27px; line-height: 1.15; } .pg .band p { margin: 7px 0 0; color: #c6d3c5; max-width: 68ch; }
.pg .pick { display: flex; flex-wrap: wrap; gap: 6px; padding: 16px 24px 0; } .pg .pick button { border: 1px solid #2f6146; border-radius: 8px; padding: 8px 13px; min-height: 44px; font: 14.5px Georgia, serif; background: none; color: #1f4530; cursor: pointer; } .pg .pick button[aria-pressed=true] { background: #2f6146; color: #fff; }
.pg .cards { columns: 320px 3; column-gap: 16px; padding: 16px 24px 40px; } .pg .cards.one { columns: auto; max-width: 780px; } .pg .cards > .entry { break-inside: avoid; border: 0; background: #fbfcf8; border-radius: 10px; padding: 15px 18px 17px; margin: 0 0 16px; } .pg .cards > p { margin: 0 0 14px; break-inside: avoid; }
.pg .entry h2, .pg .entry h3 { font-size: 19px; line-height: 1.25; font-weight: normal; letter-spacing: 0; color: #26302a; margin: 0 0 8px; } .pg .entry * + h2 { margin-top: 18px; } .pg .entry p { margin: 0 0 7px; line-height: 1.5; overflow-wrap: anywhere; } .pg .k, .pg .quiet { color: #4a564d; } .pg .quiet { font-style: normal; } .pg .q { font-style: italic; }
.pg .entry .entry { border-top: 1px solid #d5ddd1; padding: 11px 0; } .pg .entry button:not(.more):not(.whorow) { min-height: 36px; padding: 6px 12px; margin: 3px 6px 3px 0; border: 1px solid #2f6146; border-radius: 8px; background: none; color: #1f4530; font: 14px Georgia, serif; cursor: pointer; } .pg input { font: inherit; padding: 9px 10px; margin: 0 0 6px; width: 100%; box-sizing: border-box; border: 1px solid #a9b8a6; border-radius: 8px; background: #fff; } .pg a { color: #1f5a3b; }
.pg .more { display: block; border: 0; background: none; padding: 7px 0 2px; min-height: 36px; font: 14.5px Georgia, serif; color: #1f5a3b; text-decoration: underline; cursor: pointer; } .pg .cards > .more { margin: 0 0 16px; min-height: 44px; } .pg .fold { display: none !important; } .pg .short { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 4; overflow: hidden; }
.pg .mrow { font-size: 14.5px; grid-template-columns: 116px 1fr 32px; margin: 6px 0; } .pg .meter { background: #c3cebf; } .pg .badge { font-size: 12.5px; background: #e3ecdf; } .pg canvas, .pg img { max-width: 100%; } .pg details summary { cursor: pointer; color: #1f5a3b; padding: 7px 0; } .pg .codeblock { font-size: 12.5px; }
.pg .logrow { display: grid; grid-template-columns: 44px 82px minmax(0, 1fr); gap: 0 10px; font-size: 15px; line-height: 1.45; padding: 7px 0; border-top: 1px solid #e3e9df; } .pg .logrow .when { font-size: 13.5px; color: #4f5c52; min-width: 0; } .pg .logrow .badge { background: none; padding: 0; margin: 0; font-size: 14px; font-weight: bold; color: #2f6146; } .pg .logrow .what { grid-column: 3; overflow-wrap: anywhere; } .pg .logrow .what small { font-size: 13px; }
.pg button:focus-visible, #tabs button:focus-visible, #gift button:focus-visible { outline: 3px solid #d9752e; outline-offset: 2px; }
@media (max-width: 760px) { .pg { margin: 0 -14px -24px; } .pg .band { padding: 18px 16px 20px; } .pg .band h2 { font-size: 23px; } .pg .pick { padding: 14px 16px 0; } .pg .cards { columns: auto; padding: 14px 12px 30px; } .pg .cards > .entry { padding: 14px 15px 15px; } .pg .logrow { grid-template-columns: 40px minmax(0, 1fr); } .pg .logrow .what { grid-column: 2; } .pg .entry button:not(.more):not(.whorow), .pg .more { min-height: 44px; } }
`;
const style = document.createElement('style'); style.textContent = CSS; document.head.append(style); document.documentElement.classList.add('jwide');
const opened = new Set(), part = {}, count = {}; // what has been opened stays open when the page is written again
const calm = (t) => (t.length > 3 && t === t.toUpperCase() && /[A-Z]{3}/.test(t) ? (t.charAt(0) + t.slice(1).toLowerCase()).replace(/\bquill\b/gi, 'Quill') : t);
const LONG = 330, MANY = 8, KEEP = 6, CARDS = 12, DAY = 14;
function more(el, key, closed, open, set) { const b = el('button', 'more'); b.type = 'button'; b.dataset.key = key; const say = () => { const on = opened.has(key); b.textContent = on ? open : closed; b.setAttribute('aria-expanded', String(on)); set(on); }; b.addEventListener('click', () => { if (opened.has(key)) opened.delete(key); else opened.add(key); say(); }); say(); return b; }
// one card: its heading said plainly, long words cut to a few lines, and a long list to its first few
function dress(card, el, at) {
  for (const h of card.querySelectorAll('h2')) if (!h.children.length) h.textContent = calm(h.textContent);
  const head = card.querySelector('h2, h3, summary'), key = `${at}|${head ? head.textContent : ''}`;
  for (const p of card.querySelectorAll('p, .what')) if (p.textContent.length > LONG && !p.querySelector('button, input, p')) p.after(more(el, `${key}|${p.textContent.slice(0, 50)}`, 'Read more', 'Read less', (on) => p.classList.toggle('short', !on)));
  if (card.tagName === 'DETAILS' || card.querySelector('input, textarea')) return;
  const rows = [...card.children].filter((c) => !/^H[1-6]$/.test(c.tagName) && !c.classList.contains('more')); if (rows.length <= MANY) return;
  let cut = KEEP; while (cut > 3 && rows[cut - 1].classList.contains('k')) cut -= 1; // a line that names what comes under it goes with it
  const rest = [...card.children].slice([...card.children].indexOf(rows[cut])); card.append(more(el, `${key}|all`, `Show ${rows.length - cut} more`, 'Show less', (on) => { for (const r of rest) r.classList.toggle('fold', !on); }));
}
// name: the tab. band: [heading, line under it]. parts: [name, write, which of the cards it writes to keep (by heading), in one column?]
export function page(view, el, name, band, parts) {
  if (!parts.some((p) => p[0] === part[name])) part[name] = parts[0][0];
  const now = parts.find((p) => p[0] === part[name]), at = `${name}|${now[0]}`, focus = document.activeElement && view.contains(document.activeElement) ? document.activeElement.dataset.key : null, again = () => page(view, el, name, band, parts);
  view.replaceChildren(); now[1](); let kids = [...view.childNodes].filter((k) => k.nodeType === 1);
  if (now[2]) kids = kids.filter((k) => { const h = k.querySelector('h2'); return h && now[2].test(h.textContent); });
  kids = kids.filter((k) => !k.classList.contains('entry') || [...k.children].some((c) => !/^H[1-6]$/.test(c.tagName))); // a heading with nothing under it says nothing
  const root = el('div', 'pg'), top = el('div', 'band'), cards = el('div', `cards${now[3] ? ' one' : ''}`), [title, under] = band(); top.append(el('h2', '', title)); if (under) top.append(el('p', '', under)); root.append(top);
  if (parts.length > 1) { const row = el('div', 'pick'); for (const [n] of parts) { const b = el('button', '', n); b.type = 'button'; b.dataset.key = `part|${n}`; b.setAttribute('aria-pressed', String(n === now[0])); b.addEventListener('click', () => { part[name] = n; again(); }); row.append(b); } root.append(row); }
  for (const k of kids) if (k.classList.contains('entry')) dress(k, el, at);
  const n = count[at] || CARDS; cards.append(...kids.slice(0, n)); if (!kids.length) cards.append(el('p', 'quiet', 'Nothing here yet.'));
  if (kids.length > n) { const b = el('button', 'more', `Show ${Math.min(CARDS, kids.length - n)} more of ${kids.length - n}`); b.type = 'button'; b.dataset.key = `${at}|cards`; b.addEventListener('click', () => { count[at] = n + CARDS; again(); }); cards.append(b); }
  root.append(cards); view.replaceChildren(root);
  if (focus) { const f = [...view.querySelectorAll('[data-key]')].find((x) => x.dataset.key === focus); if (f) f.focus({ preventScroll: true }); }
}
// while somebody is pressing or writing on the page, it is not written again under their hands
let down = false; addEventListener('pointerdown', () => { down = true; }, true); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { setTimeout(() => { down = false; }, 60); }, true);
export const inUse = (view) => down || (!!document.activeElement && view.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName));
// the days, newest first: the latest one open, the others a line each until they are asked for
export function dayCard(el, label, diary, rows, first, minor) {
  const box = el('div', 'entry'), key = `day|${label}`, was = first ? !opened.has(`shut|${key}`) : opened.has(key); box.append(el('h2', '', label)); if (diary) box.append(el('p', '', diary));
  const list = el('div'); const fill = () => { const all = rows(), rest = all.slice(DAY); list.replaceChildren(...all); if (rest.length > 3) list.append(more(el, `${key}|rest`, `Show ${rest.length} more from this day`, 'Show less', (o) => { for (const x of rest) x.classList.toggle('fold', !o); })); }; let on = was; if (on) fill();
  const b = el('button', 'more'); b.type = 'button'; b.dataset.key = key; const say = () => { b.textContent = on ? 'Close this day' : `Open this day (${minor})`; b.setAttribute('aria-expanded', String(on)); }; b.addEventListener('click', () => { on = !on; const k = first ? `shut|${key}` : key; if (on !== first) opened.add(k); else opened.delete(k); if (on) fill(); else list.replaceChildren(); say(); }); say();
  box.append(list, b); return box;
}
export const longText = (el, p, key) => (p.textContent.length > LONG ? more(el, key, 'Read more', 'Read less', (on) => p.classList.toggle('short', !on)) : null);
