// Thread, from whatever has long threads in it: the skin of stalks and the inside of bark, vines, a tuft of fur, a thin strip off a hide. Each is a different thing to look at and to
// work, and it stays so: whatever is made of it says what it came from. He is told none of this.
import { isCutter } from './props.js';
import { wetOf } from './weathering.js';
const nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|his)\s+/i, '');
// how it reads, how often a twist of it holds, how much pulling it takes (0 to 1), its colour, and what the finished thread is like
export const STUFF = {
  nettle: { word: 'nettle', re: /\bnettles?\b/i, holds: 0.88, strong: 0.95, color: '#d9d3b4', like: 'Pale and smooth, with a shine on it.' },
  flax: { word: 'flax', re: /\bflax\b/i, holds: 0.9, strong: 1, color: '#ddcf9f', like: 'The colour of straw, and very smooth.' },
  hemp: { word: 'hemp', re: /\bhemp\b/i, holds: 0.85, strong: 0.95, color: '#c2b283', like: 'Dull and a little rough, and hard to break.' },
  bark: { word: 'bark', re: /\b(bark|bast)\b/i, holds: 0.75, strong: 0.8, color: '#66462f', like: 'Brown, a little stiff, and it creaks when it is bent.' },
  vine: { word: 'vine', re: /\b(vines?|creepers?|tendrils?)\b/i, holds: 0.65, strong: 0.65, color: '#8d8a4c', like: 'Greenish and uneven, with small hard places in it.' },
  fur: { word: 'fur', re: /\b(fur|wool|hair)\b/i, holds: 0.7, strong: 0.35, color: '#ab9076', like: 'Pale brown, soft and fuzzy. It stretches when it is pulled.' },
  hide: { word: 'hide', re: /\b(rawhide|hide|pelt|skin)\b/i, holds: 0.95, strong: 1, color: '#d3bf96', like: 'Yellowish and see-through at the edges.' },
  leather: { word: 'leather', re: /\bleather\b/i, holds: 0.95, strong: 0.9, color: '#7a5334', like: 'Dark and soft, and cut a little crooked.' },
  reed: { word: 'reed', re: /\b(reeds?|rush\w*)\b/i, holds: 0.4, strong: 0.3, color: '#c9b26a', like: 'Yellow and dry, with ends sticking out all along it.' },
  grass: { word: 'grass', re: /\b(grass\w*|straw)\b/i, holds: 0.45, strong: 0.3, color: '#b3a25c', like: 'Yellow-green, with ends sticking out all along it.' },
};
const ORDER = ['leather', 'hide', 'nettle', 'flax', 'hemp', 'bark', 'vine', 'fur', 'reed', 'grass'];
// what a thing came from: what is known of it, or else its own name, or else what is written of it when it is only cord
export function srcOf(i) { if (!i) return null; if (STUFF[i.of]) return i.of; const n = nm(i), hit = ORDER.find((k) => STUFF[k].re.test(n)); return hit || (/\b(cord|string|twine|thread|fib(?:re|er)s?|strands?)\b/i.test(n) ? ORDER.find((k) => STUFF[k].re.test(String(i.note || '').split('.')[0])) || null : null); }
export const wordOf = (i) => (STUFF[srcOf(i)] || {}).word || '';
export const fibresOf = (of, fine, left = 3) => { const s = STUFF[of]; return fine ? { name: `some fine ${s.word} fibres`, note: `Drawn out thin, and as long as he is. ${s.like}`, traits: ['fibrous', 'long', 'soft', 'light'], wet: 40, kept: { of, fibre: 'fine', left } } : { name: `some rough ${s.word} fibres`, note: `Long strips with shreds and crumbs still hanging from them. ${s.like}`, traits: ['fibrous', 'long'], wet: 50, kept: { of, fibre: 'rough', left: 2 } }; };
export const threadOf = (of) => ({ name: `a length of fine ${STUFF[of].word} thread`, note: `Hardly thicker than a whisker. ${STUFF[of].like}`, traits: ['fibrous', 'long', 'light'] });
export const cordOf = (of) => ({ name: of && STUFF[of] ? `a length of twisted ${STUFF[of].word} cord` : 'a length of twisted cord', note: `Twisted from plant fibre. It holds a knot.${of && STUFF[of] ? ` ${STUFF[of].like}` : ''}` });
export const edgeIn = (items) => items.find((i) => isCutter(i) || /\b(flakes?|blade|knife|slate|axe|adze)\b/i.test(nm(i)));
export const SPIN = /\b(twist\w*|spin\w*|spun|roll\w*|ply\w*|plied|wind\w*|thread|twine|string|yarn)\b/i;
const FINE = /\b(scrap\w*|clean\w*|draw\w*|comb\w*|shav\w*|thin\w*|finer?|split\w*|fib(?:re|er)s?|strands?|thread|untwist\w*|unpick\w*|tease\w*|pull\w* apart)\b/i, STRIP = /\b(strips?|laces?|thongs?|thin(?:ner)?|thread|string|slic\w*|cut\w*)\b/i;
const PLANTY = ['nettle', 'flax', 'hemp', 'bark', 'vine', 'reed', 'grass'], NOT = /\b(basket|mat|drums?|cup|bowl|box|pouch|roof|book|cloth|mitten|sticks?|cross|spear|arrow|bow|seeds?|flowers?|nest|loop|hoop|sheet of birch)\b/i;
const STANDS = /\b(?:spin\w*|twirl\w*|turn\w*|drill\w*)\b[^.;]{0,40}\b(?:pegs?|sticks?|spindle|twigs?|drill)\b|\bnotch\w*\b/i, CORDS = /\b(?:into|make|making)\b[^.;,]{0,24}\b(?:cord|thread|string|twine|yarn|rope)\b/i;
// one go at making thread out of fine fibres, or cord out of rough ones
export function spin(m, f, roll) {
  const of = srcOf(f), S = STUFF[of], fine = f.fibre === 'fine' || of === 'fur', left = Number.isFinite(f.left) ? f.left : 1, used = left > 1 ? [] : [f.id], edit = left > 1 ? { [f.id]: { left: left - 1 } } : {};
  if (roll >= S.holds) return { used, edit, made: [], ok: false, fact: fine ? `He twisted two thin strands of the ${S.word}, and they ran back the other way as soon as he let go, and lay there in a tangle.` : `He twisted the ${S.word}, and it cracked and frayed and came apart.` };
  const T = fine ? threadOf(of) : cordOf(of), have = (m.pack || []).find((i) => i.name === T.name);
  return { used, edit: have ? { ...edit, [have.id]: { left: Math.min(8, (have.left || 1) + 1) } } : edit, made: have ? [] : [{ ...T, wet: 20, kept: { of, left: 1 } }], ok: true, fact: fine ? `He twisted two thin strands of the ${S.word} one way, and then round each other the other way. When he let go, it stayed.${S.strong < 0.5 ? ' It was soft and stretchy, and he did not trust it with much.' : ' It held when he pulled.'}` : `He twisted the ${S.word} together, shreds and all. It made a thick hairy cord, and it held.` };
}
export function work(m, req, items, room = 1, rnd = Math.random) {
  const said = String(req.intent || ''), R = (o) => ({ used: [], edit: {}, made: [], ...o }), edge = edgeIn(items), rest = items.filter((i) => i !== edge);
  if (/\b(sew\w*|stitch\w*|tie|bind\w*|lash\w*|weav\w*|drum)\b/i.test(said)) return null;
  if (STANDS.test(said) && !CORDS.test(said)) return null; // it is a stick that he means to set spinning, or a notch he is filling, and not thread that he is after
  const f = rest.find((i) => i.fibre);
  if (f && !(f.fibre === 'rough' && /\b(scrap\w*|clean\w*|comb\w*|shav\w*|finer?|thin\w*)\b/i.test(said) && !/\btwist\w*|\bspin\w*/i.test(said)) && SPIN.test(said)) return R(spin(m, f, rnd()));
  if (f && f.fibre === 'rough' && FINE.test(said)) { const by = edge || items.find((i) => /\b(shells?|flint chips)\b/i.test(nm(i))), of = srcOf(f); return by ? R({ used: [f.id], made: [fibresOf(of, true, f.left || 2)], fact: `He drew the ${STUFF[of].word} along the edge of the ${bare(nm(by))}, over and over. Scrapings piled up at his feet, and what was left was very thin.` }) : R({ fact: 'He rubbed at them with his fingers. A few crumbs came off, and most of it stayed.' }); }
  if (f) return null;
  // a tuft of fur needs nothing but fingers
  const tuft = rest.find((i) => srcOf(i) === 'fur' && /\b(tuft|scrap|bit|handful|pinch)\b/i.test(nm(i))); if (tuft && SPIN.test(said) && /\b(thread|yarn|string|cord|strands?|twist\w*|spin\w*|spun)\b/i.test(said)) return R(spin(m, tuft, rnd()));
  // a strip off the edge of a skin
  const skin = rest.find((i) => ['hide', 'leather'].includes(srcOf(i)) && !i.sewn && !/\b(lace|thong|drums?|pouch|mitten)\b/i.test(nm(i)));
  if (skin && edge && STRIP.test(said) && /\b(strips?|laces?|thongs?|thread|string)\b/i.test(said)) { const of = srcOf(skin), n = (skin.cutDown || 0) + 1, S = STUFF[of];
    if (of === 'hide' && wetOf(skin) < 30) return R({ fact: `The ${bare(nm(skin))} was as hard as a board. The edge skated over it and took off a little dust.` });
    return R({ ...(n >= 3 ? { used: [skin.id] } : { edit: { [skin.id]: { cutDown: n } } }), made: room > 0 ? [{ name: `a thin ${S.word} lace`, note: `Cut off the edge of the ${bare(nm(skin))}, going round. ${S.like}`, traits: ['tough', 'long', 'bendy'], wet: wetOf(skin), kept: { of, lace: true, left: 2 } }] : [], fact: `He cut slowly along the edge of it with the ${bare(nm(edge))}, and a long thin strip curled away. ${n >= 3 ? `That was the end of the ${bare(nm(skin))}.` : `There is less of the ${bare(nm(skin))} now.`}` }); }
  // stalks, bark, vines, or a cord of them taken apart again
  const p = rest.find((i) => PLANTY.includes(srcOf(i)) && !i.nettle && !i.tops && !NOT.test(nm(i)) && !/\bthread\b/i.test(nm(i))); if (!p || !FINE.test(said) || !/\b(fib(?:re|er)s?|strands?|thread|fine|finer|thin|thinner|untwist\w*|unpick\w*|scrap\w*|tease\w*)\b/i.test(said)) return null;
  const of = srcOf(p), S = STUFF[of], corded = /\b(cord|string|twine|rope)\b/i.test(nm(p));
  if (of === 'bark' && wetOf(p) < 25 && !/\bwet|soak\w*|damp\b/i.test(said) && rnd() < 0.5) return R({ fact: `The ${bare(nm(p))} was dry and stiff. When he pulled the strands apart they cracked across, and he stopped before he lost it all.` });
  if (of === 'reed' || of === 'grass') return R({ used: [p.id], made: [fibresOf(of, false)], fact: `It split down its length well enough, but every strip of the ${S.word} was short and broke at the joints.` });
  const n = Number.isFinite(p.left) && p.left > 1 && corded ? p.left - 1 : 0;
  return R({ ...(n ? { edit: { [p.id]: { left: n } } } : { used: [p.id] }), made: [fibresOf(of, !!edge)], fact: `${corded ? `He let the twist out of the ${bare(nm(p))} and pulled the strands apart.` : `He split the ${bare(nm(p))} down its length, and split the halves again.`} ${edge ? `Then he drew each one along the edge of the ${bare(nm(edge))} until it was thin.` : 'They were thick and uneven, but they were long.'}` });
}
