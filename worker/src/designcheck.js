// A new drawing is looked over before it is used. Each part says which part of the object it is, and what is not part of the object is taken off: the soil it stood on, a plant beside it,
// a creature sitting under it, drops, arrows, little pictures. If that was most of the drawing, it is thrown away and drawn again.
// Some words are never part of a thing; others are, on the right thing: a wine glass has a stem and a foot, a cake has a cherry on it, a teddy bear has paws.
const NEVER = /\b(ground|soil|earth|dirt|mound|puddle|ripple|splash|cloud|raindrops?|drips?|arrow|shadow|scene|scenery|backdrop|table|crumbs?|debris|shavings?|scraps?|spare|loose|beside|nearby|background|smoke|steam|sparkle)\b/i;
const SOME = [
  [/\b(stem|foot|surface|letters?|picture|symbol|icon|text|glow|shadow)\b/i, /^(?!.*\b(?:stones?|pebbles?|seeds?|shells?|lumps?|flakes?|flint|clay|bones?|feathers?|sticks?)\b)/i],
  [/\b(display|stand|pedestal|plinth|platform|floor)\b/i, /\b(lamp|lantern|globe|clock|trophy|statue|figure\w*|house|castle|tent|boat|ship|stage|microphone|mirror|candle\w*|chair|cake|telescope|camera|phone|computer|screen|tv|television|cup|award|cage|swing|slide|train|car|bus|lorry|cart|basket|box|building|tower|bridge|umbrella|drum|easel|music)\b/i],
  [/\b(grass|moss|plant|sprout|seedling|stem|leaf|leaves|flower|tree|root)\b/i, /\b(apples?|oranges?|lemons?|limes?|pears?|plums?|cherr(?:y|ies)|peach(?:es)?|strawberr(?:y|ies)|tomato(?:es)?|carrots?|radish(?:es)?|turnips?|beetroots?|onions?|leeks?|pumpkins?|pineapples?|fruits?|veg\w*|salad|flowers?|roses?|tulips?|daffodils?|bouquet|posy|plants?|potted|pot plant|cact(?:us|i)|trees?|christmas|bonsai|sapling|vase|garden|terrarium|wreath|garland|cake|globe|mushrooms?|toadstools?|hedge|bush|nest|herbs?|holly|ivy|mistletoe|thatch\w*|camouflage|fern|island|painting|card)\b/i],
  [/\b(frog|toad|hedgehog|snail|slug|bird|insect|bug|creature|animal|figure|person|paw|foot)\b/i, /\b(toy|teddy|bear|dolls?|puppets?|statue|figur\w*|globe|aquarium|cage|models?|lego|duck|cat|dog|rabbit|mouse|fox|fish|dinosaur|dragon|unicorn|horse|cow|pig|sheep|lion|tiger|elephant|monkey|penguin|owl|robin|robot|snowman|gnome|fairy|soldier|clock|weathervane|tank|chess\w*|totem|painting|card|merry|carousel|birds?|animals?)\b/i],
  [/\b(rain|drops?|droplets?|water|sun|sign)\b/i, /\b(glass|bottle|cup|bowl|globe|aquarium|tank|fountain|bucket|mug|jug|jar|pond|pool|tea|sea|juice|water\w*|can|flask|boat|pot|kettle|sun\w*|solar|clock|weather|sign\w*|post|painting|card|puddle|vase|tray|vial|potion)\b/i],
];
const words = (s) => new Set(String(s || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2).map((w) => w.replace(/s$/, '')));
export const isStray = (is, name) => {
  const t = String(is || ''), own = words(name), leafy = own.has('leaf') || own.has('leave'), its = (w) => own.has(w.toLowerCase().replace(/s$/, '')) || (/^lea(f|ves)$/i.test(w) && leafy);
  const m = NEVER.exec(t); if (m) return !its(m[1]); for (const [re, on] of SOME) { const k = re.exec(t); if (k && !its(k[1])) return !SOME.some(([r, o]) => r.test(k[1]) && o.test(String(name || '').replace(/^(an?|the|some)\s+/i, ''))); } return false;
};
export function tidyDesign(text, name) {
  const raw = String(text || ''), a = raw.indexOf('{'), b = raw.lastIndexOf('}'); let j; try { j = JSON.parse(raw.slice(a, b + 1)); } catch { return raw; }
  if (!j || !Array.isArray(j.parts)) return raw; const keep = j.parts.filter((p) => p && !isStray(p.is, name));
  if (!keep.length || keep.length < j.parts.length * 0.6) return ''; // it drew a scene
  return JSON.stringify({ ...j, parts: keep });
}
