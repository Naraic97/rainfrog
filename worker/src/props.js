// What things are like, not what they are for. Every material and made thing has a few plain physical traits.
// Nothing here says what a thing can be turned into: that is for him to try out, and for the island to decide.
// He is never shown this table; he finds out how things behave by working them.

import { isChips } from './flint.js';

export const TRAITS = [
  'hard', 'soft', 'sharp', 'blunt', 'heavy', 'light', 'springy', 'stiff', 'brittle', 'tough', 'fibrous', 'hollow', 'sticky',
  'wet', 'dry', 'straight', 'long', 'small', 'flat', 'round', 'rough', 'smooth', 'floats', 'burns', 'soaks',
];

// first match wins; each row is [what the name looks like, its traits]
const BASE = [
  [/\b(hemp|cannabis|marijuana|weed)\b.*\bseeds?\b|\bseeds?\b.*\b(hemp|cannabis|marijuana)\b/i, ['small', 'hard', 'round']],
  [/\b(hemp|cannabis|marijuana|weed)\b.*\b(dried|dry|cured)\b.*\b(flowers?|buds?|leaf|leaves)\b|\b(dried|dry|cured)\b.*\b(hemp|cannabis|marijuana|weed)\b/i, ['light', 'dry', 'burns']],
  [/\b(hemp|cannabis|marijuana|weed)\b.*\b(flowers?|buds?|leaf|leaves)\b|\bfresh flowers\b/i, ['soft', 'light', 'sticky']],
  [/\bhemp\b/i, ['fibrous', 'tough', 'long']],
  [/\bflint\b.*\b(flake|blade|edge)\b|\b(flake|blade)\b.*\bflint\b|\bsharp flint flake\b/i, ['sharp', 'hard', 'brittle']],
  [/\bflint chips?\b|\bchips? of flint\b/i, ['sharp', 'hard', 'brittle', 'small']],
  [/\b(small )?piece of flint\b/i, ['hard', 'sharp', 'brittle', 'small']],
  [/\bflint\b/i, ['hard', 'brittle', 'heavy']],
  [/\bpumice\b|\bstones? (?:full of|with)(?: \w+)? holes\b/i, ['light', 'rough', 'brittle', 'floats']],
  [/\b(canes?|bamboo)\b/i, ['hollow', 'light', 'long', 'straight', 'tough', 'floats', 'burns']],
  [/\b(gourds?|calabash\w*)\b/i, ['hollow', 'light', 'round', 'floats']],
  [/\bgreen[- ](?:skinned|crusted)\b|\bbright green (?:skin|crust)\b/i, ['hard', 'heavy', 'rough']],
  [/\b(glassy)\b/i, ['hard', 'sharp', 'brittle', 'smooth']],
  [/\b(obsidian|glass)\b/i, ['hard', 'sharp', 'brittle']],
  [/\bsnail\b.*\bshell\b/i, ['hollow', 'light', 'round', 'smooth', 'brittle']],
  [/\b(shell|seashell|mussel shell|clam shell)\b/i, ['hard', 'brittle', 'sharp']],
  [/\b(flat stones?|slate|slab)\b/i, ['hard', 'heavy', 'flat']],
  [/\b(pebbles?)\b/i, ['hard', 'small', 'round', 'smooth']],
  [/\b(?<!half-)(fired|baked)\b.*\b(clay|pot|bowl|cup|tile|bead|face|disc)\b/i, ['hard', 'brittle', 'heavy', 'rough']],
  [/\bhalf-baked\b/i, ['stiff', 'heavy', 'rough']],
  [/\byellow (?:crusts?|crystals?)\b|\bsulphur\b/i, ['brittle', 'light', 'small', 'burns']], [/\bcave (?:crust|fur)\b|\bsaltpet(?:re|er)\b/i, ['brittle', 'light', 'small', 'dry']],
  [/\bcubes?\b/i, ['hard', 'heavy', 'smooth', 'small']],
  [/\bquartz(?:ite)?\b/i, ['hard', 'heavy', 'brittle']],
  [/\b(round|rounded|smooth|river|stream)\b.*\b(stones?|pebbles?|cobbles?)\b/i, ['hard', 'heavy', 'round', 'smooth']],
  [/\b(stones?|rocks?|cobbles?|boulders?)\b/i, ['hard', 'heavy', 'rough']],
  [/\bbone\b|\bantler\b|\btusk\b/i, ['hard', 'tough', 'light']],
  [/\b(thorns?|spines?|quills?)\b/i, ['sharp', 'hard', 'small', 'light']],
  [/\bfeathers?\b/i, ['light', 'soft', 'flat']],
  [/\b(sinew|tendon|gut)\b/i, ['fibrous', 'tough', 'springy']],
  [/\b(twisted cord|cord|rope|string|twine|thong)\b/i, ['fibrous', 'tough', 'long', 'springy']],
  [/\b(vines?|creepers?|lianas?|tendrils?)\b/i, ['fibrous', 'tough', 'long', 'springy']],
  [/\b(fibres?|fibers?|nettles?|bast|flax|inner bark|bark strips?)\b/i, ['fibrous', 'tough', 'long']],
  [/\b(roots?)\b/i, ['fibrous', 'tough', 'long']],
  [/\b(reeds?|rushes?|bulrush|cattails?)\b/i, ['hollow', 'light', 'long', 'straight', 'floats']],
  [/\b(grass|grasses|straw)\b/i, ['light', 'fibrous', 'dry', 'burns']],
  [/\b(straight sticks?|poles?|shafts?|staffs?|rods?)\b/i, ['long', 'straight', 'stiff', 'burns']],
  [/\b(green sticks?|green twigs?|saplings?|green branch\w*|switch(?:es)?|whips?)\b/i, ['long', 'springy', 'tough', 'burns']],
  [/\b(sticks?|twigs?|branch\w*|kindling)\b/i, ['long', 'stiff', 'brittle', 'burns', 'dry']],
  [/\b(logs?|wood|planks?|boards?|timber)\b/i, ['heavy', 'stiff', 'tough', 'burns']],
  [/\b(clay)\b/i, ['soft', 'sticky', 'heavy', 'soaks']],
  [/\b(mud)\b/i, ['wet', 'sticky', 'soft', 'heavy']],
  [/\b(sand|gravel|grit)\b/i, ['rough', 'small', 'dry']],
  [/\b(rawhide|raw hide|hide|pelt|skin)\b/i, ['tough', 'fibrous', 'stiff']],
  [/\b(leather)\b/i, ['tough', 'soft', 'fibrous']],
  [/\b(leaf|leaves|frond|petals?)\b/i, ['light', 'soft', 'flat', 'burns']],
  [/\b(seeds?|acorns?|nuts?|berries|berry)\b/i, ['small', 'round', 'hard']],
  [/\b(moss|lichen)\b/i, ['soft', 'soaks', 'light', 'burns']],
  [/\b(?:gr[ae]y|white|soft|fine|cold|wood) ash$|\b(?:pinch|handful|heap|pile) of ash$|\bashes$/i, ['soft', 'light', 'soaks']],
  [/\b(charcoal|ash|soot)\b/i, ['brittle', 'light', 'rough']],
  [/\b(resin|sap|pitch|gum|wax|tar)\b/i, ['sticky', 'soft']],
  [/\b(water)\b/i, ['wet']],
];

const SET = new Set(TRAITS);
export const cleanTraits = (list) => [...new Set((Array.isArray(list) ? list : []).map((x) => String(x || '').toLowerCase().trim()).filter((x) => SET.has(x)))].slice(0, 7);

// what a thing in the pack is like: what the island or the judge said when it was made, else what its name says
export function traitsOf(item) {
  if (!item) return [];
  const own = cleanTraits(item.traits);
  if (own.length) return own;
  const text = `${item.name || ''}`;
  for (const [re, tr] of BASE) if (re.test(text)) return tr.slice();
  const note = `${item.note || ''}`;
  for (const [re, tr] of BASE) if (re.test(note)) return tr.slice();
  return [];
}

export const hasTraits = (item, ...want) => { const t = traitsOf(item); return want.every((w) => t.includes(w)); };

// a cutting edge big enough to work wood: sharp and hard, and not a chip
export const isCutter = (item) => !isChips(item) && hasTraits(item, 'sharp', 'hard') && !traitsOf(item).includes('small');
export const cutterIn = (m) => (m.pack || []).some(isCutter);
