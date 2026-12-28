// What goes into a thing he makes is gone from what he has. A scrap of leather makes one thing, and then there is no scrap of leather.
// What lies about everywhere (sticks, stones, clay, mud, reeds, leaves) is picked up where he works. A tool is not used up by being used here.
import { portionsLeft } from './shelf.js';
import { isCoal, fewer } from './coals.js';
import { BASE_MATERIALS } from '../../docs/shapes.js';
// how a thing in his keeping is known to be such stuff, and how his own words show that it went in
const STUFF = {
  leather: [/\bleather\b/i, /\bleather\b/i], rawhide: [/\braw ?hides?\b|\bhides?\b|\bpelts?\b/i, /\braw ?hides?\b|\b(?:a|the|my|dried|wet|stretched|pale|stiff) (?:hide|skin|pelt)s?\b|\bskin head\b/i],
  cord: [/\b(string|rope|cord|twine|thread)\b/i, /\b(string|rope|cord|twine|thread)\b/i], bark: [/\bbark\b/i, /\bbark\b/i], bone: [/\b(bones?|antlers?)\b/i, /\b(bones?|antlers?)\b/i], feather: [/\bfeathers?\b/i, /\bfeathers?\b/i],
  cloth: [/\b(cloth|linen|canvas|fabric)\b/i, /\b(cloth|linen|canvas|fabric)\b/i], paper: [/\b(papyrus|paper|reed sheet)\b/i, /\b(papyrus|paper|reed sheet|sheet of reed)\b/i], resin: [/\b(resin|pitch|wax|tar)\b/i, /\b(resin|pitch|wax|tar)\b/i], charcoal: [/\b(charcoal|soot)\b/i, /\b(charcoal|soot)\b/i],
  ochre: [/\b(ochre|red powder)\b/i, /\b(ochre|red powder)\b/i], lime: [/\b(quicklime|white crumbling lumps|lime plaster)\b/i, /\blime\b/i], glass: [/\bglass\b/i, /\bglass\b/i], metal: [/\b(dark metal|metal|iron|copper|bronze|brass|nails?|wire)\b/i, /\b(metal|iron|copper|bronze|brass|nails?|wire)\b/i], planks: [/\b(planks?|boards?|split (?:logs?|wood|timber))\b/i, /\b(planks?|boards?)\b/i],
};
// a finished thing is not a heap of stuff, whatever it is made of, and neither is a tool
const WHOLE = /\b(drum|tabor|whistle|flute|cup|bowl|pot|basket|bag|pouch|knife|axe|adze|saw|needle|awl|hammer|music box|watch|compass|jar|button|speaker|label|book|bow|net|picture)\b/i;
export const isStuff = (it, mat) => !!it && !it.button && !it.was && !it.sea && !WHOLE.test(it.name || '') && STUFF[mat][0].test(it.name || '');
export const stuffOf = (it) => Object.keys(STUFF).filter((k) => isStuff(it, k));
export const mentioned = (text) => Object.keys(STUFF).filter((k) => STUFF[k][1].test(String(text || '')));
const less = (it) => { if (isCoal(it)) return fewer(it); const n = portionsLeft(it); return n !== null && n > 1 ? { ...it, left: n - 1, uses: (it.uses || 0) + 1 } : null; };
// takes one lot of each from his pack, or else from his bench and shelves. Returns what is left, what went in, and what is now all gone
export function spend(m, mats) {
  let pack = m.pack || [], w = m.workshop, used = [], gone = [], took = [], woods = [];
  for (const k of [...new Set(mats)]) {
    if (!STUFF[k]) continue; const p = pack.find((i) => isStuff(i, k)), s = p ? null : ((w && w.items) || []).find((i) => (i.where === 'bench' || i.where === 'shelf') && isStuff(i, k)), it = p || s; if (!it) continue;
    const rest = less(it); used.push(k); took.push(it.name); if (it.wood || it.woods) woods.push(...(it.woods || [it.wood])); if (!rest) gone.push(it.name); const f = (l) => l.flatMap((i) => (i.id !== it.id ? [i] : rest ? [rest] : []));
    if (p) pack = f(pack); else w = { ...w, items: f(w.items) };
  }
  return { m: used.length ? { ...m, pack, ...(w ? { workshop: w } : {}) } : m, used, gone, took, woods: [...new Set(woods)] };
}
// what a thing of his may be drawn from: what lies about, what went into it, and what it is made of already
// what really went into it: what lies about anywhere, what was used up on it, and what its own name says it is (a leather flap is of leather)
export const reallyOf = (c) => new Set([...BASE_MATERIALS, ...(c.used || []), ...mentioned(c.name), ...(c.skin ? [c.skin.kind || 'rawhide', 'cord'] : []), ...(c.kind === 'lantern' || /\b(lantern|lamp)\b/i.test(c.name || '') ? ['light'] : []), ...(c.fired || /\bfired\b/i.test(c.name || '') ? ['firedclay'] : [])]);
export const OWN_REV = 6; // a new set of rules for what he can make things from: everything he has made gets drawn again once
export const madeFrom = (c, can = []) => [...new Set([...reallyOf(c), ...can.filter((k) => k === 'firedclay' || k === 'light')])];
// A drawing once took its trimmings from whatever he happened to own on the day it was drawn: rawhide bands and charcoal eyes on a cup shaped days before he had either.
// Marks become marks pressed in the clay; bands and lashings that were never there are left off. The drawing itself is kept as it was
const MARK = { charcoal: ['mud', '#4a382a'], ochre: ['clay', '#a5623f'], lime: ['clay', '#c08a63'], planks: ['sticks', '#7a5a3a'], firedclay: ['clay', '#b5714a'], glass: ['stone', '#8f8f86'], metal: ['stone', '#8f8f86'], bone: ['stone', '#a19c8e'], light: ['clay', '#b5714a'] };
export function honest(c) {
  if (!c || !['own', 'build'].includes(c.kind)) return c; const ok = reallyOf(c), parts = c.model && c.model.parts, bad = (k) => !!k && !ok.has(k); if (!(c.mats || []).some(bad) && !(parts || []).some((p) => bad(p.mat))) return c;
  const as = (p) => (!bad(p.mat) ? p : MARK[p.mat] ? { ...p, mat: MARK[p.mat][0], color: MARK[p.mat][1], metal: 0, glow: false } : null); let l = parts ? parts.map(as).filter(Boolean) : null;
  const vol = (p) => (p.shape === 'torus' ? 0 : (p.size || [0]).reduce((a, b) => a * b, 1)), main = parts && [...parts].sort((a, b) => vol(b) - vol(a))[0];
  if (parts && (!l.length || !as(main))) l = parts.map((p) => as(p) || { ...p, mat: 'reeds', color: '#c9a85a' }); // the thing itself was drawn in it: then it is of reeds, which he can always get
  return { ...c, ...(l ? { model: { ...c.model, parts: l } } : {}), mats: l ? [...new Set(l.map((p) => p.mat).filter(Boolean))] : (c.mats || []).filter((k) => !bad(k)) };
}
