// Things of the very same kind lie in one pile on the workshop shelf and take one place between them: charcoal, chips of flint, sticks off the same tree.
// Each lot in a pile is still itself, with its own id, how wet it is and where it came from, so he can take any of them without the rest.
// What he has made, worked on or joined, and what matters to him, has a place of its own.
import { isCoal } from './coals.js';
import { isLot, tied, plainWood } from './sticks.js';

export const IN_PILE = 6; // so many lots, and the next one starts a new pile
const COUNT = /^(?:the |some |a few |a |an |one |two |three |four |five |six |seven |eight |nine |ten |eleven |twelve |\d+ )+(?:loose |single )?/i;
const singular = (n) => n.replace(/ies\b/g, 'y').replace(/([^s])s\b/g, '$1');
// what kind of thing it is for piling, or null when it has a place of its own
export function pileKind(i) {
  if (!i || i.where !== 'shelf' || i.button || i.art || i.dear || i.sewn || i.asm || i.parts || i.holds || i.mended || i.ember || i.flame) return null;
  if (isCoal(i)) return 'charcoal'; // one that he has drawn with is charcoal all the same
  if ((i.done || []).length) return null;
  if (i.chips && /\bflint chips?$/i.test(i.name || '')) return 'flint chips';
  const wood = isLot(i) && tied(i) ? null : plainWood(i); if (wood) return `sticks of ${wood}`;
  if (isLot(i) || i.made || !(i.src && i.src.by === 'found')) return null;
  return singular(String(i.name || '').toLowerCase().replace(COUNT, '').trim()) || null;
}
// At home the same holds for what lies there, and sticks go together there whatever tree they came off. A pile is made only when he sets one thing down by another.
const STICK = /^(?:[\w-]+ ){0,4}?(?:sticks?|pieces? of stick)(?:, .*)?$/i, NOT_PLAIN = /\b(?:bow|drill|crossed|lash\w*|tied|bound|tangle|tipped|notched|carved|drum|torch|candle)\b/i;
export function homeKind(i) {
  if (!i || i.gone || i.dear || i.sewn || i.asm || i.parts || i.holds || i.ember || i.flame || i.art) return null;
  return STICK.test(i.name || '') && !NOT_PLAIN.test(i.name) && !(isLot(i) && tied(i)) ? 'sticks' : pileKind({ ...i, where: 'shelf' });
}
const together = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 0.02 && Math.abs((a.y || 0) - (b.y || 0)) < 0.02;
// which of the things in his home lie in a pile, by id: those of one kind on the very same spot
export function homePiles(out) {
  const by = new Map(), res = new Map(); for (const o of out || []) { const k = o && o.place === 'burrow' && Number.isFinite(o.x) && homeKind(o); if (!k) continue; const l = by.get(k) || []; by.set(k, l); const g = l.find((q) => together(q[0], o)); if (g) g.push(o); else l.push([o]); }
  for (const [k, l] of by) l.forEach((g, n) => { if (g.length > 1) for (const o of g) res.set(o.id, `${k} ${n + 1}`); }); return res;
}
// the spots where there is some of the same already, with room for one more
export function besideItsLike(it, out) {
  const k = homeKind(it); if (!k) return []; const like = (out || []).filter((o) => o && o.id !== it.id && o.place === 'burrow' && Number.isFinite(o.x) && homeKind(o) === k);
  return like.filter((o, n) => like.findIndex((q) => together(q, o)) === n && like.filter((q) => together(q, o)).length < IN_PILE).map((o) => ({ x: o.x, z: o.z, y: o.y }));
}
// which pile each thing on the shelf is in: id to the name of the pile. Things on their own are left out
export function pilesOf(items) {
  const by = new Map(), out = new Map();
  for (const i of items || []) { const k = pileKind(i); if (k) by.set(k, [...(by.get(k) || []), i.id]); }
  for (const [k, ids] of by) for (let n = 0; n * IN_PILE < ids.length; n++) { const some = ids.slice(n * IN_PILE, (n + 1) * IN_PILE); if (some.length > 1) for (const id of some) out.set(id, `${k} ${n + 1}`); }
  return out;
}
// how many places on the shelf are taken
export function placesTaken(items) { const on = (items || []).filter((i) => i.where === 'shelf'), P = pilesOf(on); return new Set(on.map((i) => P.get(i.id) || `:${i.id}`)).size; }
// is there room on the shelf: for this thing, which may go on a pile, or for anything at all
export const fits = (items, max, it = null) => placesTaken(it ? [...(items || []), { ...it, id: ' new', where: 'shelf' }] : items) <= (it ? max : max - 1);
// was it laid with others like it
export const piledUp = (items, id) => pilesOf(items).has(id);
// things in the order they are kept, with those of one pile together
export function byPile(items) { const P = pilesOf(items), seen = new Map(), l = []; for (const i of items) { const k = P.get(i.id); if (k && seen.has(k)) seen.get(k).push(i); else { const g = [i]; if (k) seen.set(k, g); l.push(g); } } return l; }
