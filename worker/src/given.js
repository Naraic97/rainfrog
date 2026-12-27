// Strong drink that somebody has left for him, ready made, in something with a stopper in it. It is what its name says it is, and it is worked out like anything he might
// put to stand in a pot of his own (brew.js): so many goes in it, so strong, sweet or not, with bubbles or not, and once it is open the air gets at it.
// He is told what the giver wrote and how it smells and tastes. What it does he finds out.
const bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, '');
// alc: what one go of it does (docs in brew.js). sugar: how sweet. fizz: bubbles. Each is a go for a frog, so a go of the strongest is a very small one
const KINDS = [
  { id: 'fizz', re: /\b(champagne|prosecco|cava|sparkling wine)\b/i, alc: 5, fizz: 1, sugar: 1, n: 5, smell: 'It smells of green apples, and it spits.', taste: 'It went off in his mouth like rain on a hot stone, and up his nose.' },
  { id: 'mead', re: /\b(mead|metheglin|melomel|honey wine)\b/i, alc: 8, sugar: 4, n: 5, base: 'honey', smell: 'It smells of honey and flowers, and of something sharper under them that goes up his nose.', taste: 'Honey first, thick and sweet, and then a slow heat that went all the way down and lay in his belly.' },
  { id: 'cider', re: /\b(cider|scrumpy|perry)\b/i, alc: 3.2, fizz: 0.7, sugar: 1.5, n: 6, base: 'fruit', smell: 'It smells of old apples and wet straw.', taste: 'Sharp and full of small bubbles, with apples a long way behind it.' },
  { id: 'beer', re: /\b(beer|ale|lager|stout|porter|bitter|pilsner|kvass)\b/i, alc: 2.8, fizz: 0.8, sugar: 0.6, n: 6, base: 'grain', hops: true, smell: 'It smells of bread and bitter leaves.', taste: 'Bitter, and it prickled, and there was froth on his nose.' },
  { id: 'wine', re: /\b(wine|port|sherry|sake|vermouth|sangria|mulled wine)\b/i, alc: 6, sugar: 0.8, n: 5, base: 'fruit', smell: 'It smells of dark fruit gone past ripe.', taste: 'It pulled his tongue dry, and then it was warm.' },
  { id: 'spirit', re: /\b(whisk(?:e)?y|rum|gin|vodka|brandy|cognac|schnapps|tequila|moonshine|liqueurs?|absinthe|poit[ií]n)\b/i, alc: 10, sugar: 0, n: 6, smell: 'The smell alone made his eyes run.', taste: 'It burned. It burned his tongue and his throat and all the way down, and he coughed until his eyes ran, and then the burn turned into a glow.' },
];
const HOLDS = '(?:flask|bottle|jug|jar|pot|cask|barrel|keg|skin|gourd|cup|mug|glass|tankard|horn|can|tin|pint|crock|flagon|pitcher|bowl|thimble|drop|sip|drink)s?';
const NOT = /\b(?:empty|non-?alcoholic|alcohol[- ]free|root beer|ginger (?:beer|ale)|butterbeer|vinegar|cake|sauce|jelly|gums?|chocolates?|recipe|book|label|mat|opener|stopper|cork|yeast|coloured|colored|stained|bitter (?:leaf|leaves|root|herb|bark|nut)\w*)\b/i;
export function kindOfDrink(name, note = '') {
  const n = String(name || ''); if (!n || NOT.test(n) || /\b(?:non-?alcoholic|alcohol[- ]free|empty)\b/i.test(note)) return null;
  const head = new RegExp(`\\b${HOLDS}\\b[^.]*?\\bof\\s+(.+)$`, 'i').exec(n), what = head ? head[1] : /\b(?:for|with|in|from)\b/i.test(n) ? '' : n; // a flask of mead is mead, and a glass for wine is a glass
  return KINDS.find((k) => { const x = k.re.exec(what); return x && (head ? /^[^a-z]*$|^\s*(?:[,(]|(?:with|in|from|made)\b)/i.test(what.slice(x.index + x[0].length)) : x.index + x[0].length === what.trim().length); }) || null;
}
const potName = (name) => { const x = /^(.*?)\s+of\s+/i.exec(String(name)); return x ? `an empty ${bare(x[1]).replace(/^(?:full|half-full)\s+/i, '')}`.slice(0, 60) : 'an empty bottle'; };
const KILN = /\b(earthenware|stoneware|pottery|ceramic|clay|terracotta|china|porcelain)\b/i;
export const kindBy = (b) => KINDS.find((k) => k.id === b.kind) || KINDS[1];
// what the thing is, from the moment it is left for him
export function asDrink(i, now) {
  if (!i || i.brew || i.sea || i.made || i.drunkUp || !(i.from === 'visitor' || (i.src && i.src.by === 'you'))) return i; const k = kindOfDrink(i.name, i.note); if (!k) return i;
  return { ...i, ...(KILN.test(`${i.name} ${i.note || ''}`) ? { fired: true } : {}), marks: (i.marks || []).filter((x) => x !== 'rotten'), wet: 20,
    brew: { given: true, kind: k.id, pot: potName(i.name), base: k.base || 'fruit', sugar: k.sugar, start: k.sugar, alc: k.alc, sour: 0, age: 0, left: k.n, of: k.n, at: now, fizz: k.fizz || 0, ...(k.hops ? { hops: true } : {}), lid: 'stopper', sealed: true, wax: /\b(wax|sealed)\b/i.test(i.note || '') } };
}
export function givenStep(m, now) {
  const fix = (l) => { let hit = false; const o = (l || []).map((i) => { const x = asDrink(i, now); if (x !== i) hit = true; return x; }); return hit ? o : l; }, pack = fix(m.pack), out = fix(m.out), items = m.workshop && fix(m.workshop.items);
  return pack === m.pack && out === m.out && (!m.workshop || items === m.workshop.items) ? m : { ...m, pack, out, ...(m.workshop ? { workshop: { ...m.workshop, items } } : {}) };
}
// how it is just now, to anyone who has it in his hands
export function givenLook(b) {
  if (b.sealed) return `Shut tight${b.wax ? ' with yellow wax' : ''}. Something slops about inside when it is tipped.`;
  const u = b.left / b.of, much = u > 0.85 ? 'It is full nearly to the top' : u > 0.55 ? 'It is more than half full' : u > 0.3 ? 'It is less than half full' : 'There is only a little left in the bottom';
  return `${much}${b.lid ? ', with the stopper pushed back in' : ', and it stands open'}. ${b.sour > 2.2 ? 'It smells so sharp now that it makes his eyes run.' : b.sour > 1 ? 'There is a sour edge on the smell of it that was not there before.' : kindBy(b).smell}`;
}
export const OPENS = /\b(open\w*|uncork\w*|unstopper\w*|unseal\w*|break\w* the (?:wax|seal)|crack\w* the (?:wax|seal)|(?:pull|twist|work|pry|prise|take|get|bite|tug|wiggle|ease|lift)\w*\b[^.]{0,30}\b(?:stopper|cork|plug|lid|wax|seal|top)|what is (?:in|inside)|smell\w*|sniff\w*)\b/i;
