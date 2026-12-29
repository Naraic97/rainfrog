// What he lays down and leaves while he is working on something really stays there. Without this a thing he had set on the bench to see how it
// would be later was back in his pack the moment the go was over, and he could never find out.
import * as life from '../../docs/life.js';
import * as weathering from './weathering.js';
import * as carry from './carry.js';
import { openGround } from './clearground.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (x) => Math.round(x * 100) / 100, W = life.PLACES.workshop, WET = ['puddle', 'pond', 'shallows', 'stream'];
const VERB = /\b(leave|leaving|lay|laying|set|setting|put|putting|place|placing|spread|spreading|hang|hanging)\b((?:\s+[^\s.;:]+){1,9})/gi;
const STAY = /\b(to dry|dr(?:ies|ying)|dry out|harden\w*|(?:go|goes|is|gets?|turns?) hard(?:er)?|firms?(?: up)?|sets|will set|out of the (?:wet|rain|wind)|in the (?:sun|wind|rain|open|dry|shelter|shade)|overnight|for (?:a day|the night|a night)|come back|by itself|on its own|with time|without (?:any )?(?:heat|fire))\b/i;
const NOT = /\b(do not|don't|not|never|without|before i|instead of) (?:to )?$/i;
const headOf = (n) => { const w = String(n || '').toLowerCase().replace(/\b(?:of|with|in|on|from|tied|lashed)\b.*$/, '').replace(/[^a-z ]/g, ' ').trim().split(/\s+/).at(-1) || ''; return w.replace(/s$/, ''); };
// what he meant to leave where it was, going by his own words. The island's answer is asked as well: this is for when it leaves it out
export function meantToLeave(intent, items) {
  const t = String(intent || ''), soaks = /\b(?:leave|leaving)\b[^.;]*\b(?:in|under) (?:the )?(?:\w+ )?(?:water|puddle|pond|stream)\b/i.test(t); if (!STAY.test(t) && !soaks) return []; const ids = [];
  for (const x of t.matchAll(VERB)) { if (NOT.test(t.slice(0, x.index)) || (!STAY.test(t) && !/^leav/i.test(x[1]))) continue; const obj = x[2].split(/\b(?:on|onto|in|into|beside|by|near|under|against|next|over|out|where|to|and|so)\b/i)[0].toLowerCase();
    const hit = items.filter((i) => { const h = headOf(i.name); return h.length > 2 && new RegExp(`\\b${h}s?\\b`).test(obj); }), it = hit.length ? hit : /\b(it|this|that|them|these|those|one)\b/.test(obj) && items.length === 1 ? items : []; for (const i of it) if (!ids.includes(i.id)) ids.push(i.id); }
  return ids;
}
// a free bit of the bench, along its front edge
function onBench(m) { const all = [...(m.out || []), ...(m.creations || [])]; for (const x of [0, 0.36, -0.36, 0.72, -0.72]) { const p = life.inShedAt(x, 0.34); if (!all.some((o) => o.up === 0.87 && near(o, p) < 0.2)) return { x: r2(p.x), z: r2(p.z), up: 0.87 }; } return null; }
export function setDown(m, ids, here, placeId, words, now) {
  let o = m;
  for (const id of ids.slice(0, 2)) {
    const it = (o.pack || []).find((i) => i.id === id); if (!it) continue;
    const shed = near(here, W) < 4, floor = /\b(ground|floor|grass|outside|in the (?:sun|rain|open|wind))\b/i.test(words) && !/\bbench\b/i.test(words), top = shed && !floor ? onBench(o) : null, home = life.inHome(here);
    if (weathering.leftOut(o.out).length >= weathering.MAX_OUT || home) { if (!shed || !o.workshop) continue; o = { ...o, pack: o.pack.filter((i) => i !== it), workshop: { ...o.workshop, nextId: o.workshop.nextId + 1, items: [...o.workshop.items, { ...it, id: `o${o.workshop.nextId}`, from: 'pack', where: 'bench', at: now, looked: 0, ignored: 0 }] } }; continue; }
    const by = life.outside(here), n = (o.out || []).filter((x) => near(x, by) < 1.2).length, at = top || { x: r2(by.x + 0.7 * Math.cos(1 + n)), z: r2(by.z + 0.7 * Math.sin(1 + n)) }, place = top ? 'workshop' : shed ? 'open' : placeId || 'open', c = weathering.conditionOf(it);
    const at2 = top ? 'on the workshop bench' : shed ? 'on the grass by the workshop' : !placeId ? 'on the ground' : WET.includes(placeId) ? `in the water of ${life.PLACES[placeId].name}` : `by ${life.PLACES[placeId].name}`;
    o = { ...o, pack: o.pack.filter((i) => i !== it), ...(it.was && !(it.done || []).length ? { creations: [...(o.creations || []), carry.setAgain(it, { ...at, near: placeId ? life.PLACES[placeId].name : null })] } : { ...(/^p\d/.test(it.id) ? {} : { packNext: (o.packNext || 1) + 1 }), out: [...(o.out || []), { ...it, ...(/^p\d/.test(it.id) ? {} : { id: `p${o.packNext || 1}` }), y: 0, ...at, place, ...(shed && !top ? { by: 'workshop' } : {}), at2, leftAt: now, seen: { key: c.key, text: c.text, at: now } }] }) };
  }
  return o;
}
// a thing off the bench, carried out and left on the grass by the workshop: the same thing, in another place. null when there is no room for more out there
export function layOut(m, item, now) {
  if (weathering.leftOut(m.out).length >= weathering.MAX_OUT) return null;
  const door = { x: W.x + 2.6, z: W.z, place: 'open' }, at = openGround(door, m) || openGround({ ...door, x: W.x, z: W.z + 2.8 }, m) || openGround({ ...door, x: W.x - 2.8 }, m);
  if (!at) return null; const { where, looked, ignored, ...it } = item, c = weathering.conditionOf(it);
  return { ...m, packNext: (m.packNext || 1) + 1, out: [...(m.out || []), { ...it, id: `p${m.packNext || 1}`, y: 0, ...at, place: 'open', by: 'workshop', at2: 'on the grass by the workshop', leftAt: now, seen: { key: c.key, text: c.text, at: now } }] };
}
