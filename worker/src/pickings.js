// What lies about and does not grow: charcoal and ash where a fire was, a feather, a cone. When he goes to a spot to gather such a thing and it is lying there, he comes away with it.
// It once only looked for what grows, so he stood in his own old ash, asked for charcoal, and was told that nothing of that kind lay there.
import * as life from '../../docs/life.js';
import { ashName } from './leavings.js';
import { bitsOf, coalCalled } from './coals.js';
const COAL = /\b(?:pieces?|crumbs?|heap|handful|lumps?|bits) of charcoal$/i, GREY = /\b(?:pinch|handful|heap) of (?:soft )?gr[ae]y ash$/i, FIRE = /\b(?:fire|ash(?:es)?|hearth|embers?|burnt?|black (?:place|ring|spot))\b/i, SMALL = new Set(['some', 'more', 'with', 'from', 'piece', 'pieces', 'heap', 'pinch', 'handful', 'small', 'little', 'soft', 'grey', 'gray', 'black', 'other', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'rest', 'that', 'this', 'lump', 'lumps', 'bits', 'loose']);
const r2 = (v) => Math.round(v * 100) / 100, gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), stem = (w) => w.replace(/(?:ies|es|s)$/, ''), wordsOf = (s) => String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !SMALL.has(w)).map(stem);
const head = (name) => wordsOf(String(name).split(/\b(?:with|from|in|on|where|that|which|for|,)\b/i)[0]).at(-1), kindOf = (i) => (COAL.test(i.name || '') ? 'coal' : GREY.test(i.name || '') ? 'grey' : null);
const hours = (i, k) => (k === 'coal' && Number.isFinite(i.char) ? i.char : k === 'coal' ? (/\bpieces\b/i.test(i.name) ? 0.5 : /\bheap\b/i.test(i.name) ? 1.3 : 0.2) : Number.isFinite(i.burnt) ? i.burnt : /\bheap\b/i.test(i.name) ? 9 : /\bhandful\b/i.test(i.name) ? 3 : 1);
// several lots of charcoal, or of ash, are one heap once they are together, and take up the room of one thing
export function together(lots) {
  const k = kindOf(lots[0]); if (lots.length < 2 || !k) return lots[0]; const h = r2(lots.reduce((a, i) => a + hours(i, k), 0)), wet = lots.filter((i) => Number.isFinite(i.wet)), { model, art, hand, handDrawn, modelRev, worn, done, base, ...one } = lots[0], n = k === 'coal' ? lots.reduce((a, i) => a + bitsOf(i), 0) : 0;
  return { ...one, ...(base ? { note: base } : {}), ...(n ? { bits: n, name: coalCalled(n, h) } : { name: ashName(h) || one.name }), [k === 'coal' ? 'char' : 'burnt']: h, ...(wet.length ? { wet: Math.round(wet.reduce((a, i) => a + i.wet, 0) / wet.length) } : {}) };
}
// what of that kind lies at the spot he means, whether he had noticed it before or not. at: where he goes, if that could be made out
export function lyingThere(m, out, g, at, from, own = false) {
  const want = head(g.name); if (!want) return [];
  const all = [...out.filter((i) => !i.gone && !i.home && (i.wild || own)), ...(m.lying || [])].filter((i) => Number.isFinite(i.x) && !i.water && life.ashore(i) === life.ashore(from) && wordsOf(i.name).includes(want) && (head(i.name) === want || kindOf(i))), by = FIRE.test(g.said || '') ? all.filter((i) => i.place === 'fire').sort((a, b) => gap(a, at || from) - gap(b, at || from))[0] : null;
  // right there; or else the nearest of it that he has seen, if he meant somewhere about there, or named a place where none of it ever was
  const c0 = by && (!at || gap(by, at) < 9) ? by : at, about = (c, r) => all.filter((i) => gap(i, c) < r).sort((a, b) => gap(a, c) - gap(b, c)), seen = all.filter((i) => out.includes(i)).sort((a, b) => gap(a, c0 || from) - gap(b, c0 || from))[0], near = (c0 && about(c0, 3.6).length ? about(c0, 3.6) : seen && (!c0 || gap(seen, c0) < 13) ? about(seen, 3.6) : []); if (!near.length) return []; const k = kindOf(near[0]);
  return k ? near.filter((i) => kindOf(i) === k) : near.slice(0, 1);
}
// it is picked up: what it is, without where it was
export const lifted = (i) => { const { place, at2, leftAt, seen, x, z, y, up, wild, goneAt, melts, of, under, ...rest } = i; return rest; };
// one time: he was told that there was none where it lay in front of him
export function coalThere(m) {
  if (m.coalThere1) return m; const wrong = (e) => e.kind === 'make' && /^looked for .*\bcharcoal by the heap of grey ash and came away with nothing$/.test(e.label || '');
  return { ...m, coalThere1: 1, ...((m.events || []).some(wrong) ? { events: m.events.map((e) => (wrong(e) ? { ...e, label: 'went to look at the charcoal by the heap of grey ash, and left it lying', text: 'The black pieces lie there in the ash, wet from the rain, and nobody has taken them.' } : e)) } : {}) };
}
