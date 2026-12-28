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

// the same files on the Made tab, to be read at leisure
export function renderPad(view, live, el, ago, again) {
  view.replaceChildren(); const pad = live.pad, box = el('div', 'entry'); box.append(el('h2', '', 'Croakpad')); view.append(box);
  const days = pad && pad.noted ? (live.diary || []).filter((d) => d.at <= pad.noted) : [];
  const own = pad && pad.own ? [pad.own] : [];
  if (!pad || !(pad.files.length || days.length || own.length)) { box.append(el('p', '', 'Nothing yet. When he writes on the cafe computer, his files are kept here.')); return; }
  box.append(el('p', 'quiet', 'What he has written on the cafe computer. “My notes” is what he keeps for himself to remember, and it only changes when he types it here. “My days” is his diary, typed up. The rest is whatever he wanted to write, under names he chose.'));
  const all = [...own, ...(days.length ? [{ name: pad.days, at: days.at(-1).at, text: [...days].reverse().map((d) => `${new Date(d.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })}\n${d.text}`).join('\n\n') }] : []), ...[...pad.files].reverse()];
  if (opened === null) opened = all[0].name;
  for (const f of all) {
    const b = el('button', 'more', f.name === opened ? `▾ ${f.name}` : `▸ ${f.name}`); b.type = 'button'; b.dataset.key = `pad|${f.name}`; b.addEventListener('click', () => { opened = f.name === opened ? '' : f.name; again(); });
    const one = el('div', 'padfile'); one.append(b); if (f.at) one.append(el('small', 'quiet', ` ${ago(f.at)}`)); if (f.name === opened) { const p = el('p', '', f.text); p.style.whiteSpace = 'pre-line'; one.append(p); } box.append(one);
  }
}
