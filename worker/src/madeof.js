// What a made thing is made of, for the people who watch. When he makes something, what went into it is written down with it: what each piece was called, and what that was, since
// a name like "a bark-shred pad" tells nobody much. It stays with the thing after the pieces themselves are gone. He is told none of this; he was there.
import { isCutter } from './props.js';
const nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|his)\s+/i, ''), cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const list = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
const STUFF = [['clay', /\bclay\b/i], ['mud', /\bmud\b/i], ['flint', /\bflint\b/i], ['stone', /\b(stones?|pebbles?|slate|chalk|quartz)\b/i], ['rawhide', /\b(rawhide|hide|pelt)\b/i], ['leather', /\bleather\b/i], ['bark', /\b(bark|bast)\b/i], ['willow', /\b(willow|with(?:y|ies))\b/i], ['vine', /\b(vines?|creepers?|tendrils?)\b/i], ['bramble', /\bbrambles?\b/i], ['nettle', /\bnettles?\b/i], ['hemp', /\bhemp\b/i], ['flax', /\bflax\b/i],
  ['cord', /\b(cord|twine|string|rope|thread)\b/i], ['reeds', /\b(reeds?|rushes)\b/i], ['grass', /\b(grass|straw)\b/i], ['bracken', /\b(bracken|fronds?)\b/i], ['leaves', /\blea(?:f|ves)\b/i], ['moss', /\bmoss\b/i], ['felt', /\bfelt\b/i], ['fur', /\b(fur|wool)\b/i], ['feather', /\bfeathers?\b/i], ['bone', /\bbones?\b/i], ['shell', /\bshells?\b/i], ['resin', /\bresin\b/i], ['tar', /\btar\b/i], ['wood', /(?<!-)\b(wood\w*|sticks?|twigs?|rods?|branch(?:es)?|poles?|pegs?|wedges?)\b(?!-)/i]];
const first = (t) => String(t || '').split(/(?<=[.!?])\s/)[0], KNOWN = ['bark', 'vine', 'nettle', 'hemp', 'flax', 'grass', 'rawhide', 'leather', 'reeds', 'fur', 'bramble'];
export const stuffIn = (t) => inText(t);
const inText = (t) => { const l = STUFF.map(([w, re]) => [w, String(t).search(re)]).filter(([, k]) => k >= 0).sort((a, b) => a[1] - b[1]).map(([w]) => w); return l; };
// cord made of bark is bark: the plainer word goes when the truer one is there as well
const tidy = (l) => { const s = [...new Set(l)]; return s.filter((w) => !(w === 'stone' && s.includes('flint'))); };
export function stuffOf(i) {
  if (i.mix && i.mix.length) return tidy(i.mix.flatMap((p) => p.stuff || [])); const n = inText(nm(i)), cordOnly = (l) => (l.includes('cord') && KNOWN.some((k) => l.includes(k)) ? l.filter((w) => w !== 'cord') : l);
  const says = first(i.base || i.note), tied = /\b(bound|lashed|tied|stuck|sewn|stitched|held|pressed together)\b.*\b(with|by)\b/i.test(says) ? inText(says) : []; const l = n.length ? tidy([...cordOnly(n), ...tied]) : tidy(cordOnly(tied.length ? tied : inText(says).slice(0, 1))); return l.length === 1 && l[0] === 'cord' && i.of && KNOWN.includes(i.of) ? [i.of] : l;
}
// what a piece was, in a few plain words, if its name alone does not say it
function wasOf(i) {
  if (i.mix && i.mix.length) return `he had made it from ${list(i.mix.map((p) => p.n))}`; const by = (i.src && i.src.by === 'quill') || /\bmade by quill\b/i.test(i.note || ''), note = String(i.base || i.note || '').replace(/\s*\bMade by Quill\.?/i, ''); if (!by && !(i.src && i.src.by === 'made') && !i.made) return '';
  const all = note.split(/(?<=[.!?])\s/).filter((s) => !/\b(I|me|my)\b/.test(s)), s = (all.find((x) => /^(?:an?|some|the|\w+ \w+,)\s/i.test(x) && x.length > 20) || '').replace(/[.!?\s]+$/, ''); const cut = s.length <= 150 ? s : s.slice(0, 150).replace(/[,;][^,;]*$/, ''); return !cut || cut.length > 150 ? (by ? 'Quill made it' : '') : `it was ${cut[0].toLowerCase()}${cut.slice(1)}${by ? ', made by Quill' : ''}`;
}
export const partOf = (i) => { const was = wasOf(i), stuff = stuffOf(i); return { n: nm(i).toLowerCase() === nm(i) ? nm(i) : nm(i).replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()), ...(was ? { was } : {}), ...(stuff.length ? { stuff } : {}) }; };
const TOOL = (i) => isCutter(i) || /\b(flakes?|blade|knife|slate|axe|adze|(?:round|smooth|flat|hammer) (?:stone|pebble)s?|fire)\b/i.test(nm(i));
// after a try: `used` are the ids of what was used up or built in. If nothing was, it came off the one thing he was working on that is not a tool
export function noteMix(pack, made, used, items) {
  if (!made.length) return pack; let went = items.filter((i) => used.includes(i.id)); if (!went.length) { const l = items.filter((i) => !TOOL(i)); if (l.length === 1) went = l; } if (!went.length) return pack;
  const mix = went.slice(0, 5).map(partOf); return pack.map((i) => (made.some((x) => x.id === i.id) && !i.mix ? { ...i, mix } : i));
}
const an = (n) => (/^(an?|the|some|his|my|one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s/i.test(n) || (/s$/i.test(n) && !/ss$/i.test(n)) ? n : `${/^[aeiou]/i.test(n) ? 'an' : 'a'} ${n}`);
// "it was a flat cushion" is said of the piece by its name, and of more than one of them as more than one
const told = (p) => { const name = `the ${bare(p.n)}`, many = /\b(sticks|fibres|strips|vines|stems|leaves|reeds|pegs|strands)$/i.test(p.n); return `${cap(p.was.replace(/^it (was|had)\b/, (x, v) => `${name} ${many && v === 'was' ? 'were' : v}`).replace(/\b(made|soaked) (?:it|them)\b/, `$1 ${name}`))}.`; };
// what he put together at his bench is still those pieces, and the card says which they are and what each came out of
function joinedHow(parts) {
  const from = new Map(); for (const p of parts) if (p.src && p.src.by === 'apart' && p.src.how) { const w = /\bbutton$/i.test(p.src.how) ? 'the rain frog sound button' : `the ${bare(p.src.how)}`; from.set(w, [...(from.get(w) || []), p]); }
  return [`He made it by putting together ${list(parts.map((p) => an(p.name)))}.`, ...[...from].map(([w, l]) => `${l.length === parts.length && l.length === 2 ? 'Both' : cap(list(l.map((p) => `the ${bare(p.name)}`)))} came out of ${w} he took apart.`)].join(' ');
}
// for the card: what it is all made of, and how it was put together
export function madeOf(i) {
  const by = i.src && i.src.by; if (!(by === 'made' || i.made || i.mix || /^q\d+-/.test(i.id || '') || /\bmade by quill\b/i.test(i.note || ''))) return null; const stuff = stuffOf(i), out = {}; if (stuff.length) out.what = cap(list(stuff));
  if (i.mixHow) out.how = i.mixHow; else if (i.mix && i.mix.length) out.how = [`He made it from ${list(i.mix.map((p) => an(p.n)))}.`, ...(i.asm ? [] : i.mix.filter((p) => p.was).map(told))].join(' ');
  else if (i.src && /^by putting /.test(i.src.how || '') && Array.isArray(i.parts) && i.parts.length) out.how = joinedHow(i.parts);
  return out.what || out.how ? out : null;
}
// A thing nobody made is made of something too. Its name says so, or it is one of these; nothing is said that its own words do not already say
const FOUND = [[/\bbird'?s nest$/i, 'Twigs, dry grass, moss and hair'], [/\btiny clean white bones$/i, 'Bone'], [/\btiny clean white bones and\b/i, 'Bone, and the hard backs of a beetle'], [/\bfox dung$/i, 'Droppings, with fur and tiny bones in them'], [/\bfelty lump$/i, 'Fur, with tiny bones packed in it'], [/\bhedgehog spine$/i, 'The same hard stuff as claws'], [/\bhand drum$/i, 'Wood, skin and leather'], [/\bbook called\b/i, 'Paper, with a stiff cover'], [/\bribbon$/i, 'Cloth'], [/\bmusic box\b/i, 'Brass'], [/\b(pocket compass|pocket watch)$/i, 'Metal and glass'], [/\bjar of\b.*\bbuttons$/i, 'Glass, with shell and wood buttons in it'], [/\bcharcoal$/i, 'Burnt wood'], [/^(?:an? )?(?:round |small )?(?:button|speaker)$/i, 'Plastic'], [/^(?:an? )?label$/i, 'Paper'], [/\btiny island in it$/i, 'Glass, on a wooden foot'], [/\bbroken bow\b/i, 'Wood and cord'], [/\bdriftwood$/i, 'Wood'], [/\bpiece of flint$|\bpieces of flint$/i, 'Flint'], [/\bshell like a hill\b/i, 'Shell'], [/\bburnt bone$/i, 'Burnt bone'],
  // from away
  [/\brubber\b|\bballoon$/i, 'Rubber'], [/\b(football)$/i, 'Leather, with air in it'], [/\b(teddy|teddy bear|cuddly toy)\b/i, 'Cloth, with soft stuffing in it'], [/\b(socks?|jumper|sweater|towel|flannel|shirt|gloves?|mittens?|scarf|bobble)\b/i, 'Cloth or wool'], [/\b(phone|computer|laptop|television|tablet)$/i, 'Glass, metal and plastic'], [/\b(postcard|birthday card|christmas card|photo|photograph|poster|envelope|letter|newspaper|ticket|magazine)$/i, 'Paper'], [/\b(keys?|spanner|scissors|coins?|trophy|medal)$/i, 'Metal'], [/\b(guitar|violin|ukulele|banjo)$/i, 'Wood, with strings'], [/\b(boots?|shoes?)$/i, 'Leather'], [/\b(umbrella|kite)$/i, 'Cloth, on a frame'], [/\bcorks?$/i, 'Cork'], [/\bcandles?$/i, 'Wax, with a string through it'], [/\b(mirror|spectacles|magnifying glass|(?:wine|drinking) glass|glass (?:bottle|jar|marble))$/i, 'Glass'], [/\blego\b/i, 'Plastic'], [/\brope$/i, 'Rope'], [/\bstalk-?mat\b/i, 'Dry stalks']], NOT_SURE = /\b(lets the light|lump|shaped|like|shines|in the dark|covered in|growing in|roasted|seeds?)\b/i;
export function stuffNow(i) { const m = madeOf(i), left = /\b(?:fox dung|felty lump)$/i.test(nm(i)); if (m && m.what && !left) return m; const f = FOUND.find(([re]) => re.test(nm(i))), l = f || (NOT_SURE.test(nm(i)) && !/\bflint\b|\bclay\b/i.test(nm(i))) ? [] : inText(nm(i)); const what = f ? f[1] : l.length ? cap(list(tidy(l))) : ''; return what ? { ...(m || {}), what } : m; }
// ---------- what was made before any of this was written down ----------
// Only what is known for certain from what he said and did at the time. For the rest, the card goes on saying what he set out to do.
const BEFORE = [
  // he had rolled fibres off the pad into one thin cord, which pulled apart, and then twisted that together with more of the same
  { name: 'double bark cord', at: 1798185158040, mix: [{ n: 'a thin bark cord', stuff: ['bark'] }, { n: 'loose bark fibres', stuff: ['bark'] }], mixHow: 'He made it from two strands of bark. One was a thin cord he had rolled earlier, which had pulled apart in two places. The other was loose fibres from the same bark pad. Quill had made him that pad out of split bark.' },
  { name: 'lashed stick tangle', at: 1798183846722, mix: [{ n: 'three loose sticks', stuff: ['wood'] }, { n: 'some tough vines', was: 'he had soaked them first', stuff: ['vine'] }, { n: 'a length of twisted cord', was: 'it had held the sticks together before he untied them', stuff: ['cord'] }] },
];
export function mixStep(m) {
  const of = (i) => i && !i.mix && i.src && BEFORE.find((b) => b.name === i.name && b.at === i.src.at), any = (l) => (l || []).some(of); if (![m.pack, m.out, m.workshop && m.workshop.items].some(any)) return m;
  const on = (l) => (l || []).map((i) => { const b = of(i); return b ? { ...i, mix: b.mix, ...(b.mixHow ? { mixHow: b.mixHow } : {}) } : i; });
  return { ...m, pack: on(m.pack), ...(m.out ? { out: on(m.out) } : {}), ...(m.workshop ? { workshop: { ...m.workshop, items: on(m.workshop.items) } } : {}) };
}
