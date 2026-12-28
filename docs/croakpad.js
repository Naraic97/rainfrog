// Croakpad, on the computer at the cafe: his files down the side, and what he is typing in the window, a letter at a time. What is in them is all his. The frog cannot change this file.
let timer = 0, shown = '', opened = null;
const text = (on) => String(on.text || '');
// how much of it he has typed by now: as many letters as his fingers have had time for, whenever the page was opened
export const typedBy = (on, now) => { const all = text(on).length, from = Math.min(all, on.from || 0); return on.for > 0 ? Math.round(from + (all - from) * Math.max(0, Math.min(1, (now - on.at) / on.for))) : all; };
// he is writing, or has just written, and has not gone on to look anything up since
export const writing = (live) => { const on = live && live.pad && live.pad.on; return on && on.at > ((live.browsing && live.browsing.at) || 0) && Date.now() - on.at < 15 * 60000 ? on : null; };
export const doing = (on) => (on.gone ? `rubbing out “${on.name}”` : on.read ? `reading “${on.name}” again` : on.for && Date.now() < on.at + on.for ? `typing in “${on.name}”` : `looking over “${on.name}”`);
const names = (pad) => [...(pad.own ? [pad.own.name] : []), ...(pad.noted ? [pad.days] : []), ...[...pad.files].reverse().map((f) => f.name)];

export function shutPad(box) { if (!shown) return false; clearInterval(timer); shown = ''; box.classList.remove('pad'); return true; }
export function showPad(box, el, pad, on) {
  const key = `${on.at}|${on.name}|${pad.files.length}`; if (key === shown) return; shown = key; box.classList.add('pad');
  const bar = el('div', 'bar'); bar.append(el('i'), el('i'), el('i'), el('span', 'url', `Croakpad: ${on.name}`));
  const side = el('div', 'files'), list = names(pad); if (!on.gone && !list.includes(on.name)) list.unshift(on.name); for (const n of list) side.append(el('span', n === on.name ? 'on' : '', n));
  const page = el('div', 'page'), row = el('div', 'padrow'); row.append(side, page); box.replaceChildren(bar, row);
  const step = () => { const n = typedBy(on, Date.now()), all = text(on), more = n < all.length; page.textContent = on.gone ? '' : all.slice(0, n); page.classList.toggle('typing', !on.gone && !on.read); page.scrollTop = page.scrollHeight; if (!more) clearInterval(timer); };
  clearInterval(timer); timer = setInterval(step, 70); step();
}

// every file there is to read: his notes, his days typed up, and whatever else he has made
function filesOf(live) {
  const pad = live.pad; if (!pad) return [];
  const days = pad.noted ? (live.diary || []).filter((d) => d.at <= pad.noted) : [];
  return [...(pad.own ? [pad.own] : []), ...(days.length ? [{ name: pad.days, at: days.at(-1).at, text: [...days].reverse().map((d) => `${new Date(d.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}\n${d.text}`).join('\n\n') }] : []), ...[...pad.files].reverse()];
}

// the same files on the Made tab, to be read at leisure
export function renderPad(view, live, el, ago, again) {
  view.replaceChildren(); const pad = live.pad, box = el('div', 'entry'); box.append(el('h2', '', 'Croakpad')); view.append(box);
  const all = filesOf(live);
  if (!all.length) { box.append(el('p', '', 'Nothing yet. When he writes on the cafe computer, his files are kept here.')); return; }
  box.append(el('p', 'quiet', 'What he has written on the cafe computer. “My notes” is what he keeps for himself to remember, and it only changes when he types it here. “My days” is his diary, typed up. The rest is whatever he wanted to write, under names he chose.'));
  if (opened === null) opened = all[0].name;
  for (const f of all) {
    const b = el('button', 'more', f.name === opened ? `▾ ${f.name}` : `▸ ${f.name}`); b.type = 'button'; b.dataset.key = `pad|${f.name}`; b.addEventListener('click', () => { opened = f.name === opened ? '' : f.name; again(); });
    const one = el('div', 'padfile'); one.append(b); if (f.at) one.append(el('small', 'quiet', ` ${ago(f.at)}`)); if (f.name === opened) { const p = el('p', '', f.text); p.style.whiteSpace = 'pre-line'; one.append(p); } box.append(one);
  }
}

// what is on the computer itself, when it is tapped: a desktop with his files on it, and one of them open in a window
const DESK_CSS = `.desk{border-radius:8px;border:6px solid #2b2f36;background:linear-gradient(160deg,#3f7f86,#24485e);overflow:hidden;font:13px system-ui,sans-serif;color:#fff}
.desk button{font:inherit;cursor:pointer;border:0;background:none;color:inherit;padding:0}
.desk .icons{display:flex;flex-wrap:wrap;gap:4px;padding:8px;max-height:150px;overflow-y:auto}
.desk .icon{width:74px;padding:4px 2px;border-radius:4px;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:11px;line-height:1.2;text-align:center;text-shadow:0 1px 2px #000a;overflow-wrap:anywhere}
.desk .icon.on{background:#ffffff33}
.desk .sheetico{width:26px;height:32px;border-radius:2px;background:repeating-linear-gradient(#f7f5ee 0 5px,#9aa7b4 5px 6px);border:1px solid #fff;box-shadow:0 1px 3px #0006}
.desk .win{margin:0 8px 8px;border-radius:6px;overflow:hidden;background:#fdfdfb;color:#1d2126;box-shadow:0 6px 18px #0007}
.desk .title{display:flex;align-items:center;gap:6px;padding:5px 6px 5px 10px;background:#dfe3e8;font-size:12px}
.desk .title span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.desk .title button{width:22px;height:18px;border-radius:3px;background:#c8ced6;line-height:1}
.desk .text{height:min(22vh,230px);overflow-y:auto;padding:8px 10px;white-space:pre-wrap;font:12.5px/1.5 ui-monospace,Menlo,monospace}
.desk .task{display:flex;justify-content:space-between;padding:5px 10px;background:#1b2430;font-size:11px}`;
let front = null, at = 0;
export function renderDesk(view, live, el, ago, again) {
  if (!document.getElementById('deskcss')) { const st = el('style', '', DESK_CSS); st.id = 'deskcss'; document.head.append(st); }
  const all = filesOf(live), desk = el('div', 'desk'), icons = el('div', 'icons'); view.replaceChildren(desk); desk.append(icons);
  if (front === null && all.length) front = all[0].name;
  const open = all.find((f) => f.name === front), show = (name) => { front = name; at = 0; again(); };
  for (const f of all) { const b = el('button', f === open ? 'icon on' : 'icon'); b.type = 'button'; b.append(el('i', 'sheetico'), el('span', '', f.name)); b.addEventListener('click', () => show(f.name)); icons.append(b); }
  if (!all.length) icons.append(el('span', '', 'No files yet. When he writes here, they are kept on this desktop.'));
  if (open) {
    const win = el('div', 'win'), title = el('div', 'title'), x = el('button', '', '×'), body = el('div', 'text', open.text);
    x.type = 'button'; x.title = 'close the window'; x.addEventListener('click', () => show(''));
    title.append(el('span', '', `${open.name} - Croakpad${open.at ? ` · ${ago(open.at)}` : ''}`), x); win.append(title, body); desk.append(win);
    body.addEventListener('scroll', () => { at = body.scrollTop; }); requestAnimationFrame(() => { body.scrollTop = at; });
  } else desk.append(Object.assign(el('div'), { style: 'height:min(16vh,160px)' }));
  const task = el('div', 'task'); task.append(el('span', '', 'NET CAFE'), el('span', '', new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }))); desk.append(task);
}
