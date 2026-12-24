// A card for each thing he has: its picture, what it is, and where it is now. Pressing one opens the rest, with the spot on the map. The frog cannot change this file.
import { thumb } from './thumbs.js?v=20261221zzzzzzzy';
import { targetInfo } from './inspect.js?v=20261221zzzzzzzy';
import { map, svg } from './journey.js?v=20261221zzzzzzzy';
import * as life from './life.js?v=20261221zzzzzzzy';
const cap = (t) => { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }, bare = (n) => String(n || '').toLowerCase().replace(/^(a|an|the|some)\s+/, '').trim(), FIRST = 8;
let open = null; const all = new Set();
const at = (id) => { const p = life.PLACES[id]; return { x: p.x, z: p.z }; };
// everything there is, each with where it is in words and on the map
export function everything(L) {
  const sim = L.sim || {}, me = sim.needs ? life.pose(sim, Date.now()) : sim.pos || null, out = [];
  for (const o of L.pack || []) out.push({ o, who: `item:${o.id}`, set: 'pack', where: 'with him', p: me });
  for (const o of L.out || []) { const q = /^q\d+-/.test(o.id); out.push({ o, who: `item:${o.id}`, set: o.home && !q ? 'burrow' : q ? 'quill' : 'out', where: o.home && !q ? 'in his burrow' : o.place || 'out on the island', p: { x: o.x, z: o.z } }); }
  for (const o of (L.workshop && L.workshop.items) || []) out.push({ o, who: `item:${o.id}`, set: o.where === 'offered' ? 'shrine' : o.where === 'carried' ? 'pack' : 'shop', where: { bench: 'on his workbench', shelf: 'on a workshop shelf', offered: 'waiting at the shrine', carried: 'in his pocket' }[o.where] || 'in the workshop', p: o.where === 'carried' ? me : at(o.where === 'offered' ? 'shrine' : 'workshop') });
  for (const o of L.creations || []) out.push({ o, who: `thing:${o.id}`, set: life.inHome(o) ? 'burrow' : 'stands', where: life.inHome(o) ? 'in his burrow' : o.near ? `near ${o.near}` : 'out on the island', p: { x: o.x, z: o.z } });
  return out;
}
// the thing somebody means by a name, if it is still there
export const byName = (L, name) => { const k = bare(name), l = everything(L); return l.find((t) => bare(t.o.name) === k) || l.find((t) => k.length > 5 && bare(t.o.name).startsWith(k)) || null; };
// names were once cut at forty letters, in the middle of a word: such a one ends at its last whole word
export const wholeName = (n) => (String(n || '').length === 40 ? String(n).replace(/\s+\S*$/, '').replace(/(?:[\s,]+(?:maybe|or|and|a|an|the|of|with|for|to|in|on))+$/i, '') : n);
// a thing that is mentioned: small picture, name and place
export function thingTag(L, el, name) { const t = byName(L, name), r = el('span', 'ttag'); if (t) r.append(thumb(t.o)); const w = el('span'); w.append(el('b', '', cap(wholeName(t ? t.o.name || t.o.kind : name))), el('small', '', t ? cap(t.where) : 'Not about any more')); r.append(w); return r; }
function detail(L, el, t, shut) {
  const d = el('div', 'tdetail'), I = targetInfo(t.who), words = el('div'), day = (x) => new Date(x).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
  words.append(el('h3', '', cap(wholeName(I.title || t.o.name)))); for (const x of I.now || []) words.append(el('p', '', cap(x))); if ((I.rows || []).length) { const ul = el('ul', 'moments'); for (const [x, s] of I.rows.slice(0, 4)) { const li = el('li', '', cap(s)); li.append(el('small', '', ` ${day(x)}`)); ul.append(li); } words.append(ul); }
  const b = el('button', '', 'Close'); b.type = 'button'; b.addEventListener('click', shut); words.append(b); d.append(words);
  if (t.p && Number.isFinite(t.p.x) && !life.ashore(t.p)) { const m = map(L), me = m.querySelector('#jme'); if (me) me.remove(); m.setAttribute('aria-label', `A map with the spot marked: ${t.where}`); m.append(svg('circle', { cx: t.p.x, cy: t.p.z, r: 2.2, fill: 'none', stroke: '#fff6dc', 'stroke-width': 0.5 }), svg('circle', { cx: t.p.x, cy: t.p.z, r: 1.1, fill: '#d9752e', stroke: '#fff6dc', 'stroke-width': 0.3 })); const side = el('div', 'tmap'); side.append(m, el('p', 'quiet', cap(t.where))); d.append(side); }
  return d;
}
const SETS = [['pack', 'With him'], ['burrow', 'In his burrow'], ['stands', 'Made and standing on the island'], ['shop', 'In the workshop'], ['shrine', 'Waiting at the shrine'], ['out', 'Lying about on the island'], ['quill', 'By Quill\'s nest']];
export function renderThings(view, L, el, again) {
  view.replaceChildren(); const E = everything(L);
  if (!E.length) { view.append(el('p', 'quiet', 'Waiting to hear from him.')); return; }
  for (const [id, title] of SETS) {
    const groups = new Map(); for (const t of E.filter((x) => x.set === id)) { const k = `${bare(t.o.name || t.o.kind)}|${t.where}`; if (groups.has(k)) groups.get(k).n += 1; else groups.set(k, { ...t, n: 1 }); } const L1 = [...groups.values()]; if (!L1.length) continue;
    const box = el('div', 'tset'), grid = el('div', 'tgrid'), cut = all.has(id) || L1.length <= FIRST + 2 ? L1.length : FIRST; box.append(el('h2', '', `${title} (${L1.reduce((n, t) => n + t.n, 0)})`));
    L1.slice(0, cut).forEach((t) => { const b = el('button', 'tcard'); b.type = 'button'; b.dataset.key = `thing|${t.who}`; b.setAttribute('aria-expanded', String(open === t.who)); b.append(thumb(t.o), el('b', '', `${cap(wholeName(t.o.name || t.o.kind))}${t.n > 1 ? ` ×${t.n}` : ''}`), el('small', '', cap(t.where))); b.addEventListener('click', () => { open = open === t.who ? null : t.who; again(); }); grid.append(b); if (open === t.who) grid.append(detail(L, el, t, () => { open = null; again(); })); });
    box.append(grid); if (L1.length > FIRST + 2) { const m = el('button', 'more', all.has(id) ? 'Show fewer' : `Show ${L1.length - cut} more`); m.type = 'button'; m.dataset.key = `things|${id}`; m.addEventListener('click', () => { if (all.has(id)) all.delete(id); else all.add(id); again(); }); box.append(m); } view.append(box);
  }
}
