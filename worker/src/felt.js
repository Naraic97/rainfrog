// The brown inside of the grey hoof. Cut out it is a soft pad that drinks up wet; soaked and beaten it spreads into a thin sheet like leather, which can be sewn; and with ash or the white
// crust of a cave rubbed into it wet, it takes a spark far more readily once it has dried. Eaten it is only bitter and tough. It all comes of what he does to it; he is told none of it.
import { wetOf } from './weathering.js';
import { edgeIn } from './thread.js';
const nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|one|two|his)\s+/i, ''), HOLD = 34;
export const isHoof = (i) => !i.felt && (i.fungus === 'hoof' || /\bhoof\b/i.test(i.name || '') && !/\b(?:felt|shavings?|dust|bits)\b/i.test(i.name)), isFeltPiece = (i) => !!i.felt;
const CUT = /\b(cut\w*|scrap\w*|slic\w*|shav\w*|peel\w*|dig\w*|carv\w*|open\w*|split\w*|scoop\w*|get at|take out|pull\w* out|tear\w*|inside)\b/i, BEAT = /\b(beat\w*|pound\w*|hammer\w*|thump\w*|hit\w*|flatten\w*|tap\w*|bash\w*|knead\w*|stretch\w*|press\w*|roll\w*)\b/i, RUB = /\b(rub\w*|work\w*|press\w*|mix\w*|soak\w*|dust\w*|sprinkl\w*|roll\w*|put|cover\w*|coat\w*|dip\w*|stir\w*)\b/i;
const isAsh = (i) => /\b(ashes|(?:cold|grey|wood|white|plant|pinch of|handful of|some) ash)\b/i.test(nm(i)) && !/\b(sticks?|rods?|branch|leaf|bow|shaft|bark)\b/i.test(nm(i)), isNitre = (i) => i.mineral === 'nitre' || /\b(cave (?:crust|fur)|nitre|saltpet(?:re|er))\b/i.test(nm(i)), isHeavy = (i) => /\b(stones?|rock|pebble|cobble|hammer\w*|mallet|club|log|stick|wood)\b/i.test(nm(i));
export const lookOf = (f) => ({ v: 1, parts: [], bit: { k: 'felt', form: f.form, ...(f.fed ? { fed: 1 } : {}), s: f.s || 1 } });
const padNote = 'Brown and dense, and soft as fur. A finger leaves a dent in it.', sheetNote = 'Brown, thin and stretchy, as soft as the ear of something small. It bends any way it is pulled, and it can be pulled wider.';
// he means to have the inside of it, and so to be without the hoof. A notch or a hollow made in it leaves it a hoof, and so does whatever he cuts from something else beside it
const PITTED = /\b(notch\w*|hollow\w*|holes?|pits?|grooves?|sockets?|dents?|dips?|spin\w*|spun|drill\w*|twirl\w*|bow)\b/i, OF_IT = /\b(hoof|inside|brown|rind|felt|fungus|it|open)\b/i;
export const opens = (said) => String(said || '').split(/[,;.:]|\bthen\b/i).some((c) => CUT.test(c.replace(/\b(?:inside|shavings)\b/gi, '')) && OF_IT.test(c) && !PITTED.test(c) && !/\b(?:shavings?|curls|dust)\b[^,]*\b(?:from|off)\b/i.test(c)) || /\b(?:get at|take out)\b[^,;.]*\b(?:inside|brown|soft)\b/i.test(String(said || ''));
// spinning in it, pressing on it or cutting a notch does not finish it: it is tough all through, like cork inside a nut. Only opening it, burning it or eating it does
export const spends = (said) => opens(said) || /\b(?:burn\w*|feed\w*|throw\w*|eat\w*|chew\w*|bite|nibbl\w*|break\w*|smash\w*|crush\w*|pound\w*|grind\w*|split\w*|soak\w*|boil\w*)\b[^,;.]*\bhoof\b/i.test(String(said || ''));
export const lasts = (items, req) => (spends(req.intent) ? [] : items.filter(isHoof));
export const facts = (items, req) => lasts(items, req).map((i) => `${i.id} is tough all through. Spinning a stick in it, pressing on it or cutting a notch in it does not break it, split it or use it up.`);
export function work(m, sim, req, items, rnd = Math.random) {
  const said = `${(req.on || []).join(' ')} ${req.intent || ''}`.replace(/\b(?:wood )?shavings\b/gi, 'curls'), R = (o) => ({ used: [], edit: {}, made: [], ...o }), hoof = items.find(isHoof), piece = items.find(isFeltPiece), edge = edgeIn(items);
  if (/\b(eat|taste|bite|chew|nibble|lick)\b/i.test(said) || /\b(fire|spark\w*|flint|light it|burn\w*|glow\w*|ember\w*|sew\w*|stitch\w*|wound|cut on|graze|bleed\w*)\b/i.test(said) && !CUT.test(String(req.intent || '').replace(/\bshavings\b/gi, '').replace(/\bcut on\b/i, ''))) return null;
  if (hoof && !piece && opens(said)) {
    if (!edge) return R({ fact: 'He picked at the brown part with his fingers. A few soft crumbs came away. The grey rind round it was as hard as a nut, and he could not get under it.' });
    const s = Math.floor(rnd() * 900) + 1, felt = { form: 'pad', s }; return R({ used: [hoof.id], made: [{ name: 'a pad of soft brown felt', note: padNote, traits: ['soft', 'light', 'fibrous'], model: lookOf(felt), wet: Math.min(30, wetOf(hoof)), kept: { felt, fungus: 'hoof' } }], fact: `He worked the ${bare(nm(edge))} in under the grey rind and went round. The rind came off in hard flakes, and what was left in his hand was brown and gave when he squeezed it.` });
  }
  if (!piece) return null; const f = piece.felt, wet = wetOf(piece), salt = items.find((i) => i !== piece && (isNitre(i) || isAsh(i)));
  if (salt && RUB.test(said)) {
    if (f.fed) return R({ fact: `He rubbed more of the ${bare(nm(salt))} into it. It was grey already, and most of it fell off again.` });
    if (wet < HOLD) return R({ fact: `He rubbed the ${bare(nm(salt))} on to it. The felt was dry, and the ${isAsh(salt) ? 'ash' : 'white stuff'} sat on top, and came off again when he shook it.` });
    const next = { ...f, fed: isAsh(salt) ? 'ash' : 'crust' }; return R({ used: [salt.id], edit: { [piece.id]: { felt: next, name: nm(piece).replace(/\bbrown\b/, 'greyish brown'), note: `${f.form === 'sheet' ? sheetNote : padNote} There is ${isAsh(salt) ? 'ash' : 'white crust'} rubbed all through it.`, model: lookOf(next) } }, fact: `The felt was wet, and the ${bare(nm(salt))} went into it and did not come out again. It turned a greyer brown, and it was slippery for a while.` });
  }
  if (BEAT.test(said)) {
    const by = items.find((i) => i !== piece && isHeavy(i)); if (f.form === 'sheet') return R({ fact: 'He went on beating it. It grew a little wider, and so thin in the middle that light came through, and he stopped.' });
    if (wet < HOLD) return R({ edit: { [piece.id]: { note: `${padNote} It has gone fluffy where it was beaten.` } }, fact: `He beat it ${by ? `with the ${bare(nm(by))}` : 'with his fist'}. It was dry, and it went fluffy and shed brown dust, and sprang back to the size it was.` });
    if (!by) return R({ fact: 'He pressed it with his fists. It squeezed flat and wet came out of it, and when he let go it filled out again.' });
    const next = { ...f, form: 'sheet' }; return R({ edit: { [piece.id]: { felt: next, name: `a thin sheet of ${f.fed ? 'greyish ' : ''}brown felt`, note: `${sheetNote}${f.fed ? ` There is ${f.fed === 'ash' ? 'ash' : 'white crust'} rubbed all through it.` : ''}`, model: lookOf(next), wet: Math.max(HOLD, wet - 12), traits: ['soft', 'light', 'bendy'] } }, fact: `He beat it with the ${bare(nm(by))}, turned it, and beat it again. Every blow left it a little wider and a little thinner, and it did not go back. In the end it lay over his hand like a skin.` });
  }
  return null;
}
// how readily a piece of it takes a spark: loose and dry it does, and with ash or crust in it nearly always
export const takes = (i) => (!i.felt ? null : i.felt.fed ? 1 : i.felt.form === 'sheet' ? 0.7 : 0.8);
