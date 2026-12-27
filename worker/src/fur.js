// Fur, a little at a time. An owl's lump comes apart into matted fur and small bones, matted fur can be cleaned and teased out, and what he has of it goes together
// into one heap that is exactly as much as went into it. Fur never grows in his hands. It all comes of what he does; he is told none of it.
import { wetOf } from './weathering.js';
import { bulkOf, isFur, layingIn } from './bedding.js';
import { bonesOf } from './pellets.js';
const nm = (i) => String((i && i.name) || ''), H = 0.5, MOST = 3;
export const isLump = (i) => /\b(felty lump|owl'?s? pellet|pellet|owl's leavings)\b/i.test(nm(i));
const APART = /\b(pull\w*|teas\w*|pick\w*|break\w*|open\w*|tear\w*|apart|crumbl\w*|split\w*|unpick\w*|inside|take out|get at|comb\w*|separat\w*)\b/i, CLEAN = /\b(clean\w*|shak\w*|pick\w*|comb\w*|brush\w*|fluff\w*|teas\w*|blow\w*|dust\w*|pull\w*|loosen\w*)\b/i, WASH = /\b(wash\w*|rins\w*|dip\w*|soak\w*|swish\w*)\b/i;
const JOIN = /\b(together|roll\w*|press\w*|gather\w*|pil(?:e|ing)|heap\w*|bundl\w*|pad|mat|felt\w*|mix\w*|add\w*|join\w*|combin\w*|into one|one)\b/i, FIRM = /\b(roll\w*|press\w*|felt\w*|mix\w*|join\w*|combin\w*|into (?:a|one))\b/i;
const NOT = /\b(eat|taste|bite|chew|fire|spark\w*|burn\w*|ember\w*|tinder|sew\w*|stitch\w*|thread|yarn|string|cord|twist\w*|spin\w*|spun|tie|bind|weav\w*)\b/i;
export const furOf = (n, matted, grey) => ({ name: matted ? `${n < 1 ? 'a handful' : 'a heap'} of matted ${grey ? 'grey ' : ''}fur` : `${n < 1 ? 'a handful' : n < 2 ? 'a heap' : 'a thick heap'} of soft ${grey ? 'grey ' : ''}fur`, note: matted ? 'Stuck in flat clots, with dust and crumbs of bone in it. It is thin and prickly to lie a hand on.' : `Very fine, and full of air. A hand pressed into it is soon warm.${n < 1 ? ' There is not much of it.' : ''}`, traits: ['soft', 'light', 'fibrous'], kept: { bulk: Math.round(n * 100) / 100, ...(matted ? { matted: true } : { matted: false }), ...(grey ? { grey: true } : {}) } });
export function work(req, items, room = 1, water = false) {
  const said = String(req.intent || ''), R = (o) => ({ used: [], edit: {}, made: [], ...o }); if (NOT.test(said)) return null;
  const lump = items.find(isLump), furs = items.filter((i) => !isLump(i) && isFur(i)), grey = (l) => l.every((i) => i.grey || /\bgrey\b/i.test(nm(i)));
  if (lump && APART.test(said)) { const wet = wetOf(lump), bones = { ...bonesOf(lump.id), wet: 5 }, cases = /wing cases/.test(bones.name);
    return R({ used: [lump.id], made: [{ ...furOf(0.3, true, true), wet }, ...(room > 0 ? [bones] : [])], fact: `${wet >= 45 ? 'It was soaked, and came away in his fingers in soft clots.' : 'It was dry, and it came apart in layers, with a puff of dust.'} It was fur nearly all through, matted flat, and little white bones lay in it.${cases ? ' Two shiny black wing cases of a beetle were packed in there as well.' : ''}${room > 0 ? '' : ' He had no hand free for the bones, and they fell in the grass.'}` }); }
  if (furs.length > 1 && JOIN.test(said) && !(layingIn(req) && !FIRM.test(said))) { const n = Math.min(MOST, furs.reduce((s, i) => s + bulkOf(i), 0)), wet = furs.reduce((s, i) => s + wetOf(i) * bulkOf(i), 0) / furs.reduce((s, i) => s + bulkOf(i), 0), matted = furs.some((i) => i.matted);
    return R({ used: furs.map((i) => i.id), made: [{ ...furOf(n, matted, grey(furs)), wet: Math.round(wet) }], fact: `He pressed the fur together and rolled it under his hands. It clung to itself and stayed in one piece. ${n < H ? 'It was still only a small soft thing that he could shut his hand on.' : n < 1 ? 'It filled his two hands.' : 'It was more than he could hold in two hands.'}` }); }
  const f = furs.length === 1 ? furs[0] : null; if (!f || !f.matted) return null; const n = bulkOf(f) / 0.6;
  if (WASH.test(said) && water) return R({ used: [f.id], made: [{ ...furOf(n, false, grey([f])), wet: 100 }], fact: 'He moved it about in the water. Dust and crumbs of bone went out of it in a cloud, and what came up was clean, and thin and dripping as weed.' });
  if (CLEAN.test(said) && wetOf(f) < 45) return R({ used: [f.id], made: [{ ...furOf(n, false, grey([f])), wet: wetOf(f) }], fact: 'He teased the clots open and shook them. Dust and crumbs of bone fell out, and the fur rose up in his hands until it took up nearly twice the room.' });
  if (CLEAN.test(said)) return R({ fact: 'He picked at the clots. They were wet, and closed up again as soon as he let go.' });
  return null;
}
