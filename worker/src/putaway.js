// "Stay in: setting the flask and the feather down dry" used to be a way of sitting and no more: he sat with his pack, and everything was still in it when he got up.
// Now what he says he puts away is put away, just as if he had written it under PUT DOWN. Only what he names, only where he says, and never what he means to keep on him.
const lower = (s) => String(s || '').toLowerCase().replace(/[’`]/g, "'"), SMALL = new Set(['some', 'with', 'from', 'small', 'short', 'little', 'piece', 'pieces', 'bits', 'handful', 'heap', 'made', 'that', 'this', 'other']);
const VERB = '(?:set|setting|put|putting|lay|laying|leave|leaving|stow|stowing|store|storing|sort|sorting|tuck|tucking|place|placing|arrange|arranging|unpack|unpacking|empty|emptying|clear|clearing|move|moving|take|taking|bring|bringing)';
const SHED = /\b(?:workshop|shed)\b/, SHELF = /\bshel(?:f|ves)\b/, HOME = /\b(?:ledge|burrow|home|(?:back|rear) wall|dry (?:corner|place|spot|floor)|(?:in|into|to|on) (?:the |a |my )?corner|floor|bed|bedding|at the back|under cover|out of the (?:wet|rain|drizzle|weather))\b/;
const AWAY = /\b(?:away(?! from)|down(?= *(?:$|dry|safe\w*|tid\w*|carefully|somewhere|where|out of|one by one|at home|here)))\b/;
const NOT = /\b(?:not|never|without|before|until|after|once|if|when|instead of|could|might|maybe)\b/;
const WORK = /\b(?:spin\w*|drill\w*|notch\w*|rub\w*|strik\w*|scrap\w*|blow\w*|try\w*|test\w*|see (?:whether|if|how|what))\b/; // a go at something, with the things set out for it
const wordsOf = (s) => (lower(s).match(/[a-z]{3,}/g) || []).map((w) => w.replace(/s$/, '')), headOf = (n) => wordsOf(lower(n).replace(/^.*\b(?:pieces?|heap|handful|bits|lump) of /, '').replace(/\b(?:of|with|in|on|from|tied)\b.*$/, '')).at(-1) || '';
// the things among these that he names: by what they are, and by the rest of the name too where two of them are the same sort of thing
export function named(text, items) {
  const W = new Set(wordsOf(text)), hits = items.filter((i) => W.has(headOf(i.name))), more = (i) => wordsOf(i.name).filter((w) => !SMALL.has(w) && W.has(w)).length;
  return hits.filter((i) => !hits.some((o) => o !== i && headOf(o.name) === headOf(i.name) && more(o) > more(i)));
}
const KEEP = /\b(?:keep|hold on to|carry|have)\b[^.;]*\b(?:i (?:hold|carry|have)|with me|on me|in (?:my|the) pack|in my lap)\b/;
export function putAway(r, m) {
  const pack = m.pack || [], home = (m.out || []).filter((o) => o.place === 'burrow' && !o.gone && !o.wild); if (!(pack.length || home.length) || (r.puts || []).length) return r; // what he wrote under PUT DOWN is always the word that counts
  const busy = new Set([...((r.try || {}).ids || []), ...(r.use ? [r.use.item] : []), ...((r.tries || []).flatMap((t) => t.ids || []))]), wants = r.gather ? headOf(r.gather.name) : '';
  const kept = lower(r.thought).split(/(?<=[.;!?])\s+|,/).filter((s) => KEEP.test(s)).flatMap((s) => { const n = named(s, pack); return n.length ? n : pack; }).map((i) => i.id), shed = (r.intents || []).some((i) => i.place === 'workshop'), puts = [], done = new Set(), intents = [...(r.intents || [])];
  intents.forEach((step, k) => {
    if (step.a !== 'stay' || !step.said || WORK.test(lower(step.said))) return;
    for (const m0 of lower(step.said).matchAll(new RegExp(`\\b${VERB}\\b(?:(?!\\b(?:and|then|before|so|while) (?:\\w+ing|i|check|look|sit)\\b)[^.;:])*`, 'g'))) {
      const part = m0[0]; if (NOT.test(lower(step.said).slice(Math.max(0, m0.index - 18), m0.index)) || !(SHED.test(part) || SHELF.test(part) || HOME.test(part) || AWAY.test(part))) continue;
      const cut = part.split(/\b(?:down|away|dry on|onto|on|into|in|to|under|out of)\b/)[0], all = /\b(?:everything|all (?:of it|my things|that i (?:carry|have))|my things|(?:my|the) (?:whole )?pack)\b/.test(cut);
      const hits = (all ? pack.filter((i) => !(i.dear && i.dear.on)) : [named(cut, pack), SHED.test(part) ? named(cut, home) : []].find((l) => l.length) || []).filter((i) => !busy.has(i.id) && !kept.includes(i.id) && !done.has(i.id) && !(wants && headOf(i.name) === wants)); if (!hits.length) continue;
      const where = SHED.test(part) || (SHELF.test(part) && shed) ? 'the workshop' : /\bfloor\b/.test(part) ? 'the floor of the burrow' : /\b(?:(?:back|rear) wall|at the back|bed|bedding)\b/.test(part) && !/\b(?:ledge|shel(?:f|ves))\b/.test(part) ? 'by the back wall of the burrow' : 'the ledge in the burrow';
      hits.forEach((i) => done.add(i.id)); puts.push({ ids: hits.map((i) => i.id), where, why: '' }); intents[k] = { ...step, what: 'pack', put: true };
    }
  });
  return puts.length ? { ...r, puts, intents } : r;
}
