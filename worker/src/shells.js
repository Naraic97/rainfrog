// What is left of the cockles he digs up and eats: the empty shells. He keeps them, all together in one pile that is counted, on him or wherever he has put it down, and digs that go well add to it.
// They are ordinary shells: he can take one or a few off the pile for something he does, and what is done with those is done to those and not to the rest.
import * as life from '../../docs/life.js';
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const PER_DIG = 5; // so many cockles in a whole dig, and as many whole shells afterwards
const NAME = /^(?:(?:the|some|a few|a|an|\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) )?(?:(?:empty|small|white|pale|ribbed) )*cockle shells?$/i;
export const isShells = (i) => !!i && (Number.isFinite(i.shells) ? NAME.test(i.name || '') : false);
export const shellsCalled = (n) => (n < 2 ? 'a cockle shell' : `${WORDS[n] || n} cockle shells`);
export const shellPile = (n) => ({ shells: n, name: shellsCalled(n), note: n > 1 ? 'Small, pale and ribbed, each a little bowl. They were round the cockles he ate, and click against each other.' : 'Small, pale and ribbed, like a little bowl. It was round a cockle he ate.', traits: ['hard', 'light', 'small'] });
// nothing has been done to them, and they are no keepsake: only such as these go in one pile
const plain = (i) => isShells(i) && !i.dear && !i.art && !i.sewn && !i.asm && !i.holds && !i.made && !i.was && !i.gone && !i.hung && !i.sea && !i.salt && !i.pig;
export function joinPiles(list, near = () => true) {
  if ((list || []).filter(plain).length < 2) return list; const out = [];
  for (const i of list) { const k = plain(i) ? out.findIndex((o) => plain(o) && near(o, i)) : -1; if (k < 0) out.push(i); else { const { model, seen, ...o } = out[k], n = o.shells + i.shells, wet = Number.isFinite(o.wet) || Number.isFinite(i.wet) ? Math.round((((o.wet ?? 10) * o.shells + (i.wet ?? 10) * i.shells) / n) * 100) / 100 : undefined; out[k] = { ...o, ...shellPile(n), ...(wet === undefined ? {} : { wet }) }; } }
  return out;
}
const beside = (a, b) => (a.place || null) === (b.place || null) && Math.hypot(a.x - b.x, a.z - b.z) < 1.5;
const digging = (sim, now) => { const a = sim.act; return a && a.kind === 'use' && a.place === 'sands' ? (a.segs || []).find((g) => g.k === 'do' && g.use === 'dig' && now >= g.start) || null : null; };
export function shellStep(sim, m, now) {
  let o = m; const g = digging(sim, now), D = m.dug;
  if (g && !(D && D.at === g.start)) o = { ...o, dug: { at: g.start, all: Math.max(1, g.planned || g.end - g.start), till: Math.min(now, g.end) } };
  else if (g) { const till = Math.min(now, g.end); if (till !== D.till) o = { ...o, dug: { ...D, till } }; }
  else if (D) { // he has done with digging: as much of it as he did is what he found
    const { dug, ...rest } = o, last = now - D.till < 90_000 && now - D.at >= D.all ? D.at + D.all : D.till, n = Math.round(PER_DIG * Math.min(1, Math.max(0, last - D.at) / D.all)); o = rest;
    if (n > 0) {
      const had = (o.pack || []).findIndex(plain), next = o.packNext || 1, it = { id: `p${next}`, at: now, uses: 0, wet: 40, src: { by: 'found', at: now, where: 'at the pale sand' }, ...shellPile(n) };
      o = { ...o, ...(had < 0 ? { packNext: next + 1 } : {}), pack: joinPiles([...(o.pack || []), it]), events: [...(o.events || []), { t: now, kind: 'make', label: `kept ${n > 1 ? `the ${WORDS[n]} empty shells` : 'the one empty shell'} of the cockles he ate`, text: had < 0 ? null : `There are ${WORDS[o.pack[had].shells + n] || o.pack[had].shells + n} of them now.` }].slice(-1000) };
    }
  }
  const pack = joinPiles(o.pack), out = joinPiles(o.out, beside), items = o.workshop && joinPiles(o.workshop.items, (a, b) => a.where === b.where);
  return pack === o.pack && out === o.out && (!o.workshop || items === o.workshop.items) ? o : { ...o, ...(pack ? { pack } : {}), ...(out ? { out } : {}), ...(o.workshop ? { workshop: { ...o.workshop, items } } : {}) };
}
// for a go with his hands he takes as many off the pile as he says, one if he does not say, and the pile stays as it is
export function takeSome(i, say, id, now) {
  if (!plain(i) || i.shells < 2) return null; const s = String(say || '');
  if (/\ball (?:of )?(?:the|my|these|those|them)\b|\bthe (?:whole|pile|heap|lot)\b/i.test(s)) return null;
  const x = /\b(an?|one|two|both|a couple of|three|a few|some|four|five|six|seven|eight|nine|ten|eleven|twelve|\d+)\s+(?:of (?:the|my|these|those)\s+)?(?:\w+\s+){0,2}?shells?\b/i.exec(s), w = x ? x[1].toLowerCase() : 'one', k = /couple|both/.test(w) ? 2 : /few|some/.test(w) ? 3 : /^\d+$/.test(w) ? Number(w) : Math.max(1, WORDS.indexOf(w));
  if (k >= i.shells) return null; const { model, ...rest } = i;
  return { rest: { ...rest, ...shellPile(i.shells - k) }, one: { ...rest, ...shellPile(k), id, lastUsedAt: now } };
}
