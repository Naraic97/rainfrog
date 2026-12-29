// What time and weather do to things. Nothing here is a recipe and none of it is told to him: a thing left somewhere simply gets wetter,
// drier, colder or older, at a rate that comes from the real weather, from where it was left, and from what it is made of.
// Every item carries `wet` (0 bone dry to 100 sodden) and a few hours counted up; how it looks and feels follows from those.
// Pure: no clock, no network, no model.
import { drySnap } from './sticks.js';
import { sizeSaid } from './flint.js';
import { isBow } from './bowdry.js';
import { inWater } from '../../docs/terrain.js';
import { traitsOf, cleanTraits } from './props.js';
import { seen as knotSeen } from './knots.js';
import { holdsText } from './larder.js';
import { tarText } from './tar.js';
import { paintText } from './liquids.js';
import { under } from './thatch.js';
import { givenLook } from './given.js';
import { isWorn } from './hat.js';
import { dampOf, HARDNESS } from './woods.js';

export const ISLAND_HOURS = 4; // a day on the island is six real hours, so four island hours pass in each real one
export const MAX_OUT = 12;
// what he himself has left lying about. What only lies there where he came across it is not his, and takes up none of his room
export const leftOut = (out) => (out || []).filter((x) => !['burrow', 'nook'].includes(x.place) && !x.wild);
const HOUR = 3600_000;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---------- where a thing is ----------
// rain: how much of the rain reaches it. wind, sun: how much of each. water: it lies under water. temp, rh: a place with air of its own.
export const SPOTS = {
  open: { rain: 1, wind: 1, sun: 1 },
  hill: { rain: 1, wind: 1.7, sun: 1.2 },
  puddle: { water: true }, pond: { water: true }, shallows: { water: true },
  burrow: { rain: 0, wind: 0.1, sun: 0, temp: 11, rh: 0.8 },
  log: { rain: 0.5, wind: 0.4, sun: 0.1, damp: true },
  workshop: { rain: 0, wind: 0.5, sun: 0, dryShelf: 0.9 }, // raised, rainproof bench and shelves, with air moving round them
  cafe: { rain: 0, wind: 0.2, sun: 0, temp: 18, rh: 0.5 }, nook: { rain: 0, wind: 0.2, sun: 0, temp: 18, rh: 0.5 },
  mailbox: { rain: 0, wind: 0.1, sun: 0 },
  stream: { water: true }, shore: { rain: 1, wind: 1.6, sun: 1.1 }, sands: { rain: 1, wind: 1.6, sun: 1.3 }, wood: { rain: 0.35, wind: 0.3, sun: 0.15, damp: true }, marsh: { rain: 1, wind: 0.8, sun: 0.8, damp: true }, ridge: { rain: 1, wind: 2.2, sun: 1.2 }, heath: { rain: 1, wind: 1.7, sun: 1.2 }, peak: { rain: 1, wind: 2.6, sun: 1.2 }, lake: { rain: 1, wind: 0.9, sun: 0.9, damp: true },
  blackshore: { rain: 1, wind: 1.5, sun: 1.2 }, grove: { rain: 0.5, wind: 0.4, sun: 0.4, damp: true }, springs: { rain: 1, wind: 0.6, sun: 0.9, temp: 26, rh: 0.97 }, vents: { rain: 0.7, wind: 1.6, sun: 1, temp: 38, rh: 0.35 }, hollow: { rain: 0, wind: 0.15, sun: 0, temp: 17, rh: 0.6 }, mounds: { rain: 1, wind: 1, sun: 1.2 },
  fire: { rain: 0.4, wind: 1.5, sun: 0, temp: 45, rh: 0.15 },
  lidded: { rain: 0, wind: 0, sun: 0, rh: 0.6 }, sweat: { rain: 0, wind: 0, sun: 0, rh: 0.985 }, // in a covered pot: dry things stay dry, and damp ones stew in their own damp
  pack: { rain: 0.04, wind: 0.4, sun: 0, body: 0.4 }, // on his back, closed: hard rain gets in a little, drizzle does not
  indoors: { rain: 0, wind: 0.35, sun: 0, body: 0.5 }, warmroom: { rain: 0, wind: 0.2, sun: 0, temp: 18, rh: 0.5 }, // the same pack when he is under a roof
};
// what lies by the water, or under a tree near it, is out in the open and not in the water
const BY = /^(?:under a tree|by|beside|near)\b/i;
export const liesAt = (it) => (SPOTS[it.place] && SPOTS[it.place].water && (it.under || BY.test(it.at2 || '') || (!it.at2 && !inWater(it.x, it.z))) ? 'open' : it.place);
export const spotOf = (place) => SPOTS[place] || SPOTS.open;

const RH_OF = { clear: 0.7, partly: 0.76, overcast: 0.84, fog: 0.98, drizzle: 0.94, rain: 0.96, snow: 0.92, storm: 0.95 };
const RAIN_OF = { drizzle: 0.4, rain: 2, storm: 5, snow: 0.4 };
const satKpa = (t) => 0.6108 * Math.exp((17.27 * t) / (t + 237.3));

// the air and water at a spot, from the real weather
export function airAt(w, place) {
  const s = spotOf(place);
  const kind = (w && w.kind) || 'overcast';
  const temp = s.temp !== undefined ? s.temp : w && Number.isFinite(w.tempC) ? w.tempC : 10;
  const rh = clamp(s.rh !== undefined ? s.rh : (w && Number.isFinite(w.humidity) ? w.humidity / 100 : RH_OF[kind] || 0.84) + (s.damp ? 0.1 : 0), 0.1, 0.99);
  const powder = place === 'pack' && temp <= 0.5 && ['snow', 'storm'].includes(kind); // snow lies on the flap of a pack and is shaken off it. It does not soak in
  const falling = powder ? 0 : Math.max(RAIN_OF[kind] || 0, w && w.rainMm ? w.rainMm * 4 : 0);
  const rain = Math.max(0, falling - (place === 'pack' ? 0.3 : 0)) * (s.rain || 0); // the flap of a pack turns drizzle
  const sun = w && w.day && !RAIN_OF[kind] ? (s.sun || 0) * (1 - (Number.isFinite(w.cloud) ? w.cloud : 80) / 100) : 0;
  const wind = (w && Number.isFinite(w.windKmh) ? w.windKmh : 10) * (s.wind || 0);
  // drying power: 1 is a mild, fairly dry, breezy day in the shade
  const dryness = (satKpa(temp) * (1 - rh)) / 0.68;
  const power = dryness * (0.6 + 0.04 * wind) * (1 + 1.2 * sun);
  // Raised, sheltered workshop surfaces have a reliable passive drying rate, rather than the wet of the ground or standing outdoor air.
  // This is an effective drying advantage, not heat: weather can improve it and a real frost gradually takes it away.
  const shelter = s.dryShelf ? clamp((temp + 2) / 1.5, 0, 1) : 0;
  const drying = s.water ? 0 : place === 'fire' ? power : Math.min(Math.max(power, s.body || 0, (s.dryShelf || 0) * shelter), 2);
  const rest = s.damp ? 48 : Math.min(clamp((rh - 0.4) * 32, 2, 18), 18 - 6 * shelter);
  return { water: !!s.water, ice: !!s.water && temp <= -1, temp, rh, rain, sun, drying, rest, damp: !!s.damp };
}

// ---------- what things are ----------
// start: how wet a fresh one is. rain, soak, dry: island hours for most of the change (rain is for 1 mm an hour).
// rot: damp warm hours before it goes bad. The first match on the name wins.
const K = (id, re, o) => ({ id, re, start: 15, rain: 12, soak: 6, dry: 12, ...o });
export const KINDS = [
  K('paper', /\bbook called\b/i, { start: 8, rain: 2, soak: 0.3, dry: 5, rot: 400 }), K('paper', /\bsheets? of (?:\w+ )?(?:reeds?|rush|pith)\b|\bpapyrus\b/i, { start: 45, rain: 2, soak: 0.3, dry: 5, rot: 300 }),
  K('wood', /\b(spears?|harpoons?|arrows?(?!\s*heads?\b)|\w+-tipped|tipped with|feathered stick)\b/i, { start: 20, rain: 14, soak: 12, dry: 22, rot: 900 }), // the stick is what gets wet, whatever is on the end of it
  K('salt', /\bcave (?:crust|fur)\b|\bsaltpet(?:re|er)\b/i, { start: 4, rain: 1.2, soak: 0.05, dry: 4 }), K('stone', /\byellow (?:crusts?|crystals?)\b|\bsulphur\b/i, { start: 4, rain: 1, soak: 0.3, dry: 1.5 }),
  K('salt', /\b(sea crystals?|sea ?salt|salt)\b(?!.*\bwater\b)/i, { start: 5, rain: 1.2, soak: 0.05, dry: 4 }), // it goes to nothing in the wet
  K('stone', /\b(yellow|golden|red|black) (sand|grains?|specks?|flakes?|cubes?)\b|(?<!\b(?:rubik'?s|ice|sugar|wooden|toy|puzzle) )\bcubes?\b|\b(gold|nuggets?|garnets?)\b/i, { start: 5, rain: 1, soak: 0.3, dry: 1.5 }),
  K('grass', /\b(bird'?s nest|papery ball)\b/i, { start: 14, rain: 8, soak: 2, dry: 8, rot: 300 }),
  K('bark', /\b(birch|white|papery)\b.*\bbark\b|\bbark\b.*\bbirch\b/i, { start: 25, rain: 60, soak: 60, dry: 18, rot: 900 }), // full of oil: it hardly takes up water
  K('shavings', /\b(shavings?|strings of wood|curls of wood|wood curls|saw ?dust|wood dust)\b/i, { start: 14, rain: 2, soak: 0.4, dry: 5, rot: 300 }), // thin: wet in a moment, and dry again nearly as fast
  K('wood', /\b(hoof|felt|touchwood|pine ?cones?|cones?|green rods?|straight rods?|(?:willow|rod) basket)\b/i, { start: 20, rain: 14, soak: 12, dry: 22, rot: 900 }),
  K('coal', /\bwood ash(?:es)?\b/i, { start: 6, rain: 3, soak: 0.5, dry: 10 }),
  K('withy', /\bwillow\b(?!.*\b(basket|bow|tree|bark)\b)|\b(withy|withies|osiers?|wicker|cuttings?|saplings?)\b/i, { start: 72, rain: 9, soak: 6, dry: 18, rot: 400 }),
  K('gourd', /\b(gourds?|calabash\w*)\b/i, { start: 14, rain: 20, soak: 60, dry: 20, rot: 700 }), K('wood', /\b(canes?|bamboo)\b/i, { start: 26, rain: 20, soak: 24, dry: 24, rot: 700 }), // both have a skin that keeps water out for a long while
  K('stone', /\b(flint|obsidian|slate|quartz|chalk|limestone)\b|\b(stones?|pebbles?|rocks?|cobbles?|boulders?)$/i, { start: 5, rain: 1, soak: 0.3, dry: 1.5 }),
  K('clay', /\bhalf-baked\b/i, { start: 8, rain: 16, soak: 12, dry: 26 }), // it still goes back to clay, only slower
  K('pot', /\b(fired|baked|pottery|ceramic|earthenware|stoneware)\b/i, { start: 5, rain: 6, soak: 3, dry: 6 }),
  K('clay', /\bclay\b/i, { start: 60, rain: 10, soak: 6, dry: 26 }),
  K('mud', /\bmud\b/i, { start: 75, rain: 5, soak: 2, dry: 12 }), // bricks too, till they have been through a fire
  K('drum', /(?<!\bclick )\bdrums?\b/i, { start: 14, rain: 10, soak: 5, dry: 12, rot: 160 }),
  K('leather', /\bleather\b/i, { start: 14, rain: 16, soak: 8, dry: 16, rot: 260 }),
  K('hide', /\b(rawhide|hides?|pelts?|skins?)\b/i, { start: 14, rain: 14, soak: 5, dry: 12, rot: 80 }),
  K('cord', /\b(cord|cordage|ribbon|rope|string|twine|thong|thread|yarn|sinew|gut)\b/i, { start: 14, rain: 6, soak: 1.5, dry: 6, rot: 220 }),
  K('flower', /\b(flowers?|buds?|blossoms?|petals?)\b/i, { start: 75, rain: 5, soak: 2, dry: 14, rot: 50 }),
  K('seed', /\b(seeds?|acorns?|nuts?|grains?|bulbs?)\b/i, { start: 8, rain: 14, soak: 8, dry: 8, rot: 150 }),
  K('food', /\b(white ball)\b|\b(\w*berr(?:y|ies)|fruits?|(?:apples?|pears?|plums?|cherr(?:y|ies)|bananas?|oranges?|lemons?|tomato(?:es)?|carrots?|peach(?:es)?|melons?|cucumbers?|grapes?|lettuces?|potato(?:es)?|onions?)(?! (?:tree|branch|wood|twig|box|toy|cake|pie|juice|stone|leaf|leaves|bark|poppy|poppies|slippery|mushrooms?))|mushrooms?|fungus|meat|fish|shrimps?|prawns?|crayfish|crabs?|worms?|grubs?|slugs?|tadpoles?|eggs?|beetles?|flies)\b/i, { start: 85, rain: 10, soak: 6, dry: 20, rot: 40 }),
  K('fibre', /\b(vines?|creepers?|lianas?|tendrils?|nettles?|hemp|flax|bast|bark|roots?|fibres?|fibers?|stalks?)\b/i, { start: 70, rain: 9, soak: 5, dry: 20, rot: 130 }),
  K('moss', /\b(moss|lichen)\b/i, { start: 60, rain: 2, soak: 0.5, dry: 8 }),
  K('grass', /\b(grass\w*|straw|hay|reeds?|rush(?:es)?|leaf|leaves|ferns?|fronds?|clover|dandelions?)\b/i, { start: 70, rain: 4, soak: 2, dry: 7, rot: 70 }),
  K('wood', /\b(sticks?|twigs?|branch\w*|logs?|wood\w*|planks?|boards?|poles?|shafts?|kindling|driftwood|pegs?|stub|pencils?(?! case)|(?<!\b(?:rain|cross|el))bow|arrows?|spear)\b/i, { start: 20, rain: 14, soak: 12, dry: 22, rot: 900 }),
  K('feather', /\b(feathers?|down|wool|fur|hair|cloth|fabric)\b/i, { start: 10, rain: 4, soak: 1, dry: 5, rot: 260 }),
  K('coal', /\b(charcoal|ash(?:es)?|soot|tinder)\b/i, { start: 6, rain: 3, soak: 0.5, dry: 10 }),
  K('resin', /\b(resin|sap|pitch|gum|wax|tar|clear oil)\b/i, { start: 5, rain: 50, soak: 50, dry: 2 }),
  K('paper', /\b(paper|books?|pages?|letters?|maps?)\b/i, { start: 8, rain: 2, soak: 0.3, dry: 5, rot: 90 }),
  K('iron', /\b(iron|steel|nails?|(?<!bone |pine |thorn |wooden |a pine )needles?|knife|saw|hammer|compass|pocket watch|springs?|screws?|click drum)\b/i, { start: 3, rain: 1, soak: 0.3, dry: 2 }),
  K('stone', /\b(stones?|pebbles?|rocks?|shells?|bones?|antlers?|teeth|tooth|sand|gravel|glass)\b/i, { start: 5, rain: 1, soak: 0.3, dry: 1.5 }),
  K('other', /./, { start: 10, rain: 6, soak: 3, dry: 6 }),
];
const kindIn = (n) => KINDS.find((k) => k.re.test(n)) || KINDS.at(-1);
// "a stone with grass tied round it" is a stone: what comes first is what it is, if that says anything
const ON_IT = /\s+(?:with|tied round|stuck (?:in|on|to|into|through)|poked (?:in|into|through)|pushed (?:in|into|through)|full of)\s/i;
export const kindOf = (name) => { const n = String(name || ''), at = n.search(ON_IT); if (at > 0) { const k = kindIn(n.slice(0, at)); if (k.id !== 'other') return k; } return kindIn(n); };
const THIN = /\b(tile|cup|bowl|dish|plate|bead|pot|figure|face|cap|ring|disc|strip|coil)\b/i; // shaped clay is thinner than a lump, and has a shape to lose
const DRY_WORD = /\b(dried|dry|crisp|cured|seasoned|dead)\b/i, WET_WORD = /\b(wet|soaked|sodden|damp|dripping)\b/i, FRESH_WORD = /\b(fresh|(?<!brown-|brown and |greyish-)green)\b/i;

export function startWet(item) {
  const k = kindOf(item.name), own = cleanTraits(item.traits);
  // a pad or a mat somebody made of dry stuff is dry, whatever the stuff was like when it grew. Only what is written of it can say so
  if (['fibre', 'grass', 'moss', 'bark', 'shavings', 'wood'].includes(k.id) && !own.length && !WET_WORD.test(item.name || '') && !FRESH_WORD.test(item.name || '') && DRY_WORD.test(item.note || '') && !WET_WORD.test(item.note || '') && !FRESH_WORD.test(item.note || '')) return Math.min(k.start, 14);
  if (WET_WORD.test(item.name || '') || own.includes('wet')) return Math.max(80, k.start);
  if (DRY_WORD.test(item.name || '') || own.includes('dry')) return Math.min(12, k.start);
  if (FRESH_WORD.test(`${item.name || ''} ${item.note || ''}`) && ['wood', 'grass', 'fibre', 'flower'].includes(k.id)) return 70;
  return k.start;
}
export const wetOf = (item) => (Number.isFinite(item.wet) ? item.wet : startWet(item));

// ---------- the passing of time ----------
// one stretch of weather for one thing. `hours` are real hours.
export function weather1(item, air, hours) {
  if (item.tarred && (air.water || air.rain)) air = { ...air, water: false, ice: false, rain: 0, drying: air.drying || 0 }; // it runs off
  if (item.brew || item.sea) return item; // what is in a pot keeps its own time (brew.js, salt.js)
  const k = item.tower ? { ...kindOf(item.name), rain: 16, soak: 9 } : kindOf(item.name), h = clamp(hours, 0, 12) * ISLAND_HOURS;
  let wet = wetOf(item); const grown = k.id === 'wood' ? dampOf(item) : null;
  const was = wet, n = { ...item }, set = new Set(item.marks || []);
  const thin = k.id === 'clay' && THIN.test(item.name || '');
  const dryH = k.dry * (thin || item.peeled ? 0.6 : 1); // bark holds the wet in
  if (air.water) wet = 100 - (100 - wet) * Math.exp(-h / (k.soak / (grown ? grown.drinks : 1) * (air.ice ? 12 : 1)));
  else {
    // rain wets and air dries, both at once, and a thing settles where the two meet. A little rain is not a soaking, and a fire can win against it
    const wets = (air.rain / k.rain) * (grown ? grown.drinks : 1), dries = Math.max(air.drying / dryH, wet < air.rest ? 1 / 60 : 0), all = wets + dries, ends = all > 0 ? (100 * wets + air.rest * dries) / all : wet;
    wet = ends + (wet - ends) * Math.exp(-h * all);
  }
  wet = clamp(wet, 0, 100);
  const mid = (was + wet) / 2;
  // life goes on in damp things, faster in the warm and hardly at all in the cold; standing water never gets quite as cold as the air
  const warm = air.ice ? 0 : clamp(((air.water ? Math.max(air.temp, 8) : air.temp) - 2) / 13, 0, 2);
  if (mid > 45) n.dampH = (item.dampH || 0) + h * warm;
  if (air.water && !air.ice) n.soakH = (item.soakH || 0) + h * warm;
  if (Math.max(was, wet) >= 60) n.peak = Math.max(item.peak || 0, Math.round(Math.max(was, wet)));
  switch (k.id) {
    case 'clay': case 'mud':
      if (wet >= 88 && (thin || set.has('cracked') || /\b(marks?|rings?|ridged|shaped|pressed|bricks?)\b/i.test(item.name || ''))) { set.add('slumped'); set.delete('cracked'); }
      if ((air.water ? air.ice : air.temp <= -1) && mid > 45) set.add('cracked'); // frost
      if (item.bricks && !item.temper && was > 30 && wet <= 30) set.add('cracked'); // it shrinks as it dries, with nothing in it to hold it
      if (!item.temper && air.drying > 1.8 && was > 30 && was < 75 && wet < was - 1) set.add('cracked'); // dried too fast: the outside shrinks before the inside
      break;
    case 'hide': case 'drum': if ((n.peak || 0) >= 60 && wet < 24) set.add('shrunk'); if (wet >= 60) set.delete('shrunk'); break;
    case 'leather': if ((n.peak || 0) >= 60 && wet < 24) set.add('stiffened'); break;
    case 'fibre': if ((n.soakH || 0) >= 48) set.add('loosened'); break;
    // a living twig of some trees puts out roots if it stands in water before it has dried out
    case 'withy': if (wet < 18) set.add('dead'); if ((n.soakH || 0) >= 40 && !set.has('dead') && /\b(willow|cuttings?)\b/i.test(item.name || '')) set.add('rooted'); break;
    case 'seed': if ((n.dampH || 0) >= 34 && wet >= 45 && !/ston|cup/i.test(item.name || '')) set.add('sprouted'); break;
    case 'iron': if ((n.dampH || 0) >= 90) set.add('rusted'); break;
    default:
  }
  // nothing small can live where the salt has drawn the wet out, until water has washed it off again
  if (item.salted && (air.water || (air.rain > 0.5 && wet > 88))) n.salted = Math.max(0, Math.round((item.salted - h * 0.04) * 1000) / 1000); const keeps = 1 + 13 * (n.salted || 0) + 6 * (n.smoked || 0);
  if (grown) { // each wood bears the damp, and drying out again, in its own way
    if (mid > 45) n.rotH = (item.rotH || 0) + h * warm; if (!item.cured && was >= 22 && wet < 22 && (n.peak || 0) >= 60 && grown.moves > 0.8) set.add('warped');
    if (!item.cured && was > 28 && wet < was - 1 && air.drying * grown.moves > 1 && (n.peak || 0) >= 60) set.add('split'); if (n.rotH >= grown.rot * keeps) set.add('rotten');
  } else if (k.rot && (n.dampH || 0) >= k.rot * keeps && !(k.id === 'seed' && set.has('sprouted') && !air.water)) set.add('rotten');
  n.wet = Math.round(wet * 100) / 100; // small steps add up
  n.cold = (air.water ? air.ice : air.temp <= -1) && wet > 45; // open water is never colder than ice
  n.marks = [...set];
  if (!n.marks.length) delete n.marks;
  if (!n.cold) delete n.cold;
  return n;
}

// ---------- how it looks and feels now ----------
// key: which state it is in. text: what he would see and feel. add, drop: traits it gains and loses in that state.
// how a thing is, and how the knot in it looks, if he has tied one
// the two things anybody wants to know of a thing before they pick it up: how dry it is, and whether it is hard or soft. For the cards on the page
const ALWAYS_HARD = /\b(brass|metal|glass|jar|box|compass|watch|speaker|button|shell|spine|bone|tooth|stone|stones|ball|hoof|wedge)\b/i, ALWAYS_SOFT = /\b(fur|wool|hair|fluff|down|cloth|felty|pellet)\b/i;
// leaves and grass that were dry when he got them do not come fresh again by getting wet
export const onceDry = (i) => /\b(dry|dried|crisp|dead|fallen|withered|hay|straw|nest|mats?|pads?|roof|papery|hats?)\b/i.test((i && i.name) || '');
const SOAKS = /\b(dung|felty|fur|wool|fluff|dust|ash)\b/i; // what drinks, among the things that are of no particular stuff
// things whose feel does not go by what they are called: all of it is in their own words
// things from away, that somebody has left for him. How they feel is said only where their name makes it plain
const FROM_AWAY = [
  [/\b(jar|bottle|cup|mug|glass|bowl|tin|can|bucket|flask|tub|carton) of\b/i, 'hard'], [/\b(rubber|football|tennis ball|beach ball|balloon|tyre|bouncy ball)\b/i, 'soft, and it springs back'], [/\b(teddy|cuddly|plush|socks?|jumper|sweater|scarf|towel|blanket|pillow|cushion|gloves?|mittens?|shirt|slippers?|woolly|bobble|quilt|flannel|duvet|cardigan|dressing gown|sponge)\b/i, 'soft'],
  [/\b(biscuits?|cookies?|crackers?|crisps|toast|cereal)\b/i, 'hard, but it crumbles'], [/\b(cakes?|bread|bun|muffin|sponge cake|scone|loaf|pie|doughnut|donut)\b/i, 'soft, and it crumbles'], [/\b(pizza|sandwich|burger|cheese|butter|jelly|noodles|marshmallows?|chewing gum)\b/i, 'soft'], [/\b(sweets?|chocolates?|lollipops?|candy cane)\b/i, 'hard'],
  [/\b(phone|computer|laptop|tablet|television|tv|camera|calculator|radio|keyboard|robot|lego|toy car|toy train|car|train|bus|bicycle|bike|skateboard|keys?|spanner|screwdriver|scissors|spoon|fork|comb|mirror|spectacles|glasses|torch|lamp|clock|dice|cube|trophy|medal|guitar|violin|piano|ukulele|banjo|recorder|trumpet|chess|marbles?|mug|plate|teapot|kettle|vase|bottle|bucket|helmet|sign|rod|shovel|spade|ornament|snow globe|bell|coins?)\b/i, 'hard'],
  [/\b(postcard|birthday card|christmas card|card|photo|photograph|ticket|poster|envelope|poem|drawing|newspaper|magazine)\b/i, 'thin, and it bends'], [/\b(boots?|shoes?|trainers?|wellies|belt|wallet)\b/i, 'thick, and it bends'], [/\b(kite|umbrella|parasol|flag)\b/i, 'thin stretched cloth, on something stiff'], [/\bcorks?\b/i, 'firm, and it gives a little'], [/\b(cactus|cacti)\b/i, 'firm, with sharp spines'], [/\b(candles?|soap|crayons?)\b/i, 'hard and smooth'],
];
// what is left of wood when all the black has burned out of it. It is not charcoal: it is grey, and wet it goes to a paste. ("a length of ash" is a tree's wood)
const GREY_ASH = /\b(?:gr[ae]y|white|soft|fine|cold|wood) ash$|\b(?:pinch|handful|heap|pile) of ash$|\bashes$/i;
export const isAsh = (item) => GREY_ASH.test(String((item && item.name) || ''));
const FEELS = [[/\b(?:reed|straw|grass|rush)\b.*\bhat$/i, 'light and springy'], [/\btiny clean white bones\b/i, 'hard, but they snap'], [/\b(ash|powder)$/i, 'soft and fine, like dust'], [/\bsoft brown felt$/i, 'soft'], [/\b(black grit|cinder|crumbling lumps|cracked lumps)$/i, 'hard, but it crumbles'], [/\bspongy lump\b/i, 'very hard'], [/\bsheet of (?:clear )?ice$/i, 'hard and brittle'], [/\bdry (?:hollow )?stem\b/i, 'stiff, and it snaps'], [/\bred parcel$/i, 'stiff paper on the outside'], [/\bcurled horn\b/i, 'tough, and it gives a little'], [/\bchalky on one side$/i, 'hard on one side and soft on the other'], [/\bfive arms$/i, 'stiff and rough'], [/\b(brown heart|yellow lump|pips|hazelnut)\b/i, 'hard'], [/\bkelp$/i, 'thick and rubbery'], [/\bjelly$/i, 'soft'], [/\bblue sails$/i, 'thin and stiff'], [/\beight thin legs$/i, 'thin and brittle'], [/\bsticky splinters$/i, 'hard and sticky'], [/\b(dark pitch|lump of resin)$/i, 'hard, but it breaks like glass'], [/\bbroken bow\b/i, 'hard and stiff']];
export function feelOf(item) {
  if (item && item.brew && item.brew.given) return { dry: 'dry on the outside', hard: 'hard' }; if (!item || item.sea || item.brew) return null; const k = kindOf(item.name).id, w = wetOf(item), n = String(item.name || ''), has = (x) => (item.marks || []).includes(x), clay = k === 'clay' || k === 'mud', damp = w >= 45, dry = w < 22, of = {};
  of.dry = ['stone', 'iron', 'salt', 'pot'].includes(k) || ALWAYS_HARD.test(n) && !SOAKS.test(n) && k === 'other' ? (damp ? 'wet on the outside' : 'dry') : k === 'other' && !damp && /\b(cup|mug|glass|bottle|bucket|jar|bowl|flask) of\b/i.test(n) ? 'dry on the outside' : clay ? (w >= 88 ? 'sodden' : w >= 65 ? 'wet' : damp ? 'still damp' : w >= 34 ? 'starting to dry' : w >= 18 ? 'nearly dry, but not all the way through' : 'dry all the way through') : damp && ['food', 'flower', 'withy', 'fibre', 'grass'].includes(k) && !has('dead') && !onceDry(item) ? 'fresh, with water in it' : w >= 75 ? 'soaked' : damp ? 'damp' : dry ? 'dry' : 'nearly dry';
  if (isBow(item) && !damp && !dry) of.dry = 'dry enough to use';
  const own = FEELS.find(([re]) => re.test(n)), hard = item.cold && k !== 'stone' ? 'frozen hard' : has('rotten') ? 'soft, and falling apart' : isAsh(item) && damp ? 'soft and slippery, like paste' : own ? own[1] : ALWAYS_SOFT.test(n) ? 'soft' : /\bsticks?\b/i.test(n) ? (damp ? 'hard, but it bends a little' : 'hard and stiff') : clay ? (w >= 88 ? 'too soft to hold a shape' : damp ? 'soft' : w >= 18 ? 'firm, but not hard yet' : 'hard, but it would break if it fell')
    : k === 'pot' || k === 'stone' || k === 'iron' || k === 'gourd' ? 'hard' : k === 'hide' ? (w >= 60 ? 'soft, limp and stretchy' : w >= 24 ? 'half soft: it bends and gives a little' : 'hard and stiff') : k === 'leather' ? (has('stiffened') && dry ? 'stiff' : 'soft and bendy')
      : k === 'drum' ? (w >= 50 ? 'a hard body, with a slack skin' : w >= 24 ? 'a hard body, with the skin a little loose' : 'a hard body, with a tight skin') : k === 'wood' ? (damp ? 'hard, but it bends a little' : 'hard and stiff') : k === 'withy' ? (dry ? 'stiff' : 'bendy') : k === 'bark' ? (dry ? 'stiff' : 'bendy')
        : k === 'fibre' ? (has('loosened') ? 'soft' : damp ? 'bendy' : dry ? 'stiff' : 'soft and limp') : k === 'cord' ? (/\bbark\b/i.test(n) && !damp ? 'a little stiff, but it bends and ties' : 'soft enough to bend and tie') : k === 'grass' ? (dry ? 'stiff, and it snaps' : damp ? 'bendy' : 'soft and limp') : k === 'moss' ? (dry ? 'crisp' : 'soft') : k === 'feather' ? 'soft, with a stiff shaft' : k === 'flower' ? (dry ? 'crumbly' : 'soft')
          : k === 'seed' ? (has('sprouted') || damp ? 'soft' : 'hard') : k === 'food' ? (dry ? 'tough' : /\b(?:apples?|pears?|carrots?|potato(?:es)?|onions?|cucumbers?)\b/i.test(n) ? 'firm' : 'soft') : k === 'coal' ? 'hard, but it crumbles' : k === 'shavings' ? 'thin, and it bends' : k === 'salt' ? 'hard, but it crumbles' : k === 'paper' ? (damp ? 'soft' : /\bbook\b/i.test(n) ? 'a stiff cover, and soft pages' : 'thin, and it bends') : /\blabel\b/i.test(n) ? 'thin, and it bends' : /\bbrambles?\b/i.test(n) ? (damp ? 'springy, with sharp thorns' : 'stiff, with sharp thorns') : /\bdung\b/i.test(n) ? (damp ? 'soft' : 'firm, and it crumbles') : /\bfolded (?:leaf )?cup\b/i.test(n) ? (dry ? 'thin and stiff' : 'thin, and it bends') : ALWAYS_HARD.test(n) ? 'hard' : k === 'other' && (FROM_AWAY.find(([re]) => re.test(n)) || [])[1] || null;
  const grown = k === 'wood' && !item.cold && !has('rotten') && !/\bbark\b/i.test(n) && new Set(item.woods || []).size < 2 && HARDNESS[item.wood], ways = [has('warped') && 'crooked', has('split') && 'cracked'].filter(Boolean).join(' and '); // which wood it is tells more than that it is wood
  return { ...of, ...(hard ? { hard: `${grown ? `${grown}${damp ? ', and damp enough to bend a little' : ''}` : hard}${ways ? `, and it has ${ways === 'cracked' ? 'cracked' : `gone ${ways}`} in drying` : ''}` } : {}) };
}
// what has not dried right through is never called dry, so that a thing does not say two things of itself
const ALL_DRY = ['stone', 'iron', 'salt', 'pot'];
const honest = (item) => { const c = stateOf(item), w = wetOf(item); return !item.sea && !item.brew && w >= 22 && /^dry\b/.test(c.text) && !ALL_DRY.includes(kindOf(item.name).id) ? { ...c, text: c.text.replace(/^dry\b/, 'nearly dry') } : c; };
export function conditionOf(item) { const c = honest(item), k = `${(item.smoked || 0) > 0.5 && c.key !== 'rotten' ? ', dark on the outside and smelling of smoke' : ''}${tarText(item)}${paintText(item)}${knotSeen(item) || ''}${sizeSaid(item)}${item.holds ? holdsText(item) : ''}`; return k ? { ...c, text: c.text + k } : c; }
function stateOf(item) {
  if (item.sea) return { key: item.sea.water > 4 ? 'brine' : 'crusted', text: String(item.note || 'full of water').replace(/^[A-Z]/, (x) => x.toLowerCase()).replace(/\.$/, ''), add: item.sea.water > 4 ? ['wet'] : [], drop: item.sea.water > 4 ? ['dry', 'burns'] : [] };
  if (item.brew) return { key: 'brew', text: String((item.brew.given ? givenLook(item.brew) : item.note) || 'wet and still').replace(/^[A-Z]/, (x) => x.toLowerCase()).replace(/\.$/, ''), add: item.brew.given ? ['heavy', 'hard'] : ['wet'], drop: item.brew.given ? ['soft', 'springy', 'burns', 'wet'] : ['dry', 'burns'] };
  const k = kindOf(item.name).id, w = wetOf(item), has = (x) => (item.marks || []).includes(x);
  if (item.wv && item.wv.as === 'hat' && !has('rotten') && !item.cold) return w >= 70 ? { key: 'soaked', text: 'soaked, dark and heavy', add: ['wet', 'heavy'], drop: ['dry', 'light', 'burns'] } : w >= 40 ? { key: 'damp', text: 'damp, and heavier than it was', add: [], drop: ['dry'] } : { key: 'dry', text: 'dry and light', add: ['dry', 'light'], drop: ['wet'] };
  const c = (key, text, add = [], drop = []) => ({ key, text, add, drop });
  if (item.cold && k !== 'stone') return c('frozen', 'frozen stiff, with ice in it', ['hard', 'stiff', 'brittle'], ['soft', 'springy', 'sticky']);
  const sodden = w >= 75, damp = w >= 45, dry = w < 22;
  if (has('rotten')) return k === 'fibre' ? c('rotten', 'rotted: slimy and dark, and the threads fall apart when pulled', ['soft', 'wet'], ['tough', 'long', 'springy', 'stiff']) : c('rotten', 'gone bad: soft, dark and sour-smelling', ['soft'], ['tough', 'hard', 'springy', 'stiff']);
  switch (k) {
    case 'clay': case 'mud': {
      const crack = has('cracked') ? `, with cracks running through it${item.bricks && !item.temper && w < 45 ? ', all but one of them, where a few blades of grass had got into the mud' : ''}` : item.temper && w < 18 ? ', and all in one piece' : '';
      if (w >= 88) return c('slumped', `sodden and slick${has('slumped') ? '. It has slumped and lost its shape' : ', too soft to hold a shape'}`, ['soft', 'wet', 'sticky', 'heavy'], ['hard', 'brittle', 'dry', 'flat', 'round', 'hollow']);
      if (damp) return c('soft', `soft and cool${has('slumped') ? ', a shapeless lump' : ''}, and it takes any mark${crack}`, ['soft', 'sticky', 'heavy'], ['hard', 'brittle', 'dry']);
      if (w >= 18) return c('firm', `firm and cool. It does not bend any more, but a claw still scratches it${crack}`, ['stiff', 'heavy'], ['soft', 'sticky', 'wet']);
      return c('dry', `dry right through: pale, light and hard to the touch, and it leaves dust on the hands${crack}`, ['dry', 'hard', 'brittle', 'soaks'], ['soft', 'sticky', 'wet']);
    }
    case 'pot': return damp ? c('wet', 'wet, but as hard as ever', ['wet', 'hard'], ['dry', 'soft', 'sticky']) : c('dry', 'dry and hard', ['dry', 'hard'], ['wet', 'soft', 'sticky']);
    case 'hide': return w >= 60 ? c('soaked', 'soaked: limp, slippery and stretchy', ['soft', 'wet', 'springy', 'tough'], ['stiff', 'dry', 'hard']) : w >= 24 ? c('damp', 'damp, and it bends and gives a little', ['soft', 'tough'], ['stiff', 'dry', 'hard']) : c('dry', has('shrunk') ? 'dry and hard. It has shrunk, and set in the shape it was lying in' : 'dry, stiff and hard', ['stiff', 'dry', 'hard', 'tough'], ['soft', 'wet', 'springy']);
    case 'drum': return w >= 50 ? c('soaked', 'wet, with the skin hanging slack. It gives only a dead slap', ['wet'], ['dry']) : w >= 24 ? c('damp', 'damp, with the skin a little loose and dull', [], ['dry']) : c('dry', has('shrunk') ? 'dry. The skin has shrunk as it dried and pulled itself tight' : 'dry, with the skin just as tight as it was tied', ['dry'], ['wet']);
    case 'leather': return w >= 55 ? c('soaked', 'soaked: dark, heavy and stretchy', ['soft', 'wet', 'heavy', 'springy'], ['stiff', 'dry']) : dry && has('stiffened') ? c('dry', 'dry again, but stiffer than it was', ['stiff', 'dry', 'tough'], ['soft', 'wet', 'springy']) : dry ? c('dry', 'dry all through, and every bit as soft and bendy dry as it is wet', ['soft', 'tough', 'dry'], ['wet', 'stiff']) : c('damp', 'a little damp still, soft and bendy', ['soft', 'tough'], ['wet', 'stiff', 'dry']);
    case 'cord': return damp ? c('wet', 'wet and swollen, and its knots grip hard', ['wet', 'heavy'], ['dry', 'light']) : c('dry', 'dry and light', ['dry', 'light'], ['wet']);
    case 'fibre':
      if (has('loosened')) return damp ? c('loosened', 'soft from lying in water. The outer skin slips off under the hands, and long pale threads hang loose inside', ['soft', 'fibrous', 'long', 'wet'], ['stiff', 'dry', 'springy']) : c('threads', 'dried, with its skin flaking away and long pale threads coming free, light and strong', ['fibrous', 'long', 'light', 'dry', 'tough'], ['wet', 'soft', 'stiff', 'springy']);
      if (damp) return c('green', sodden ? 'full of water, green and bendy' : 'green and bendy, with the skin holding fast', ['springy', 'tough', 'fibrous', 'long'], ['dry', 'brittle', 'stiff']);
      return dry ? c('dry', /\bsticks?\b/i.test(item.name) ? 'dry, and the vine round it has gone brown and stiff' : 'dried out: brown and stiff, and the skin cracks when it is bent', ['dry', 'stiff', 'fibrous', 'long', 'burns'], ['springy', 'wet', 'soft']) : c('wilted', 'half dry: not as green as it was, limp and tougher, and it bends without springing back', ['tough', 'fibrous', 'long', 'soft'], ['springy', 'wet', 'dry']);
    case 'bark': return damp ? c('wet', 'wet on the outside, and the water stands on it in beads', ['tough', 'flat', 'springy', 'burns'], ['brittle']) : c('dry', dry ? 'dry, and it wants to curl up' : 'smooth and bendy', ['tough', 'flat', 'light', 'burns', ...(dry ? ['dry'] : [])], ['wet']);
    case 'withy': return has('rooted') && !has('dead') ? c('rooted', 'green and bendy, with small white roots coming out along the wet end', ['springy', 'long', 'wet'], ['dry', 'brittle', 'stiff', 'burns']) : damp ? c('green', has('dead') ? 'soaked, and it bends right round without breaking' : 'green under the bark, and it bends right round without breaking', ['springy', 'long', 'tough', ...(sodden && has('dead') ? ['wet'] : [])], ['dry', 'brittle', 'stiff', 'burns']) : dry ? c('dry', 'dried out: light and stiff, and it keeps the bend it had', ['dry', 'stiff', 'light', 'burns'], ['springy', 'wet']) : c('plain', 'still a little green, and stiffer than it was', ['long', 'tough'], ['wet', 'dry']);
    case 'flower': return dry ? c('dry', 'dried: light and crumbly, and the smell is stronger', ['dry', 'light', 'burns', 'brittle'], ['soft', 'sticky', 'wet']) : damp ? c('fresh', 'fresh and soft', ['soft', 'light'], ['dry', 'burns']) : c('wilted', 'wilted and limp', ['soft', 'light'], ['dry', 'burns']);
    case 'seed': return has('sprouted') ? c('sprouted', 'split open, with a small pale root pushing out', ['soft', 'small', 'wet'], ['hard', 'dry']) : damp ? c('swollen', 'swollen with water, and soft', ['soft', 'small', 'wet'], ['hard', 'dry']) : c('dry', 'dry and hard', ['hard', 'small', 'dry'], ['soft', 'wet']);
    case 'food': return dry ? c('dry', 'dried up: small, wrinkled and tough', ['dry', 'tough', 'small'], ['soft', 'wet']) : damp ? c('fresh', 'fresh', ['soft', 'wet'], ['dry', 'hard']) : c('wilted', 'wrinkling as it dries', ['soft'], ['dry', 'wet', 'hard']);
    case 'moss': return dry ? c('dry', 'dry, pale and crisp', ['dry', 'light', 'burns', 'soaks'], ['wet']) : damp ? c('wet', 'plump and full of water', ['wet', 'soft', 'soaks'], ['dry', 'burns']) : c('plain', 'springy and barely damp', ['soft', 'soaks'], ['wet', 'dry']);
    case 'grass': return dry ? c('dry', 'dry and crisp, and it rustles', ['dry', 'light', 'brittle', 'burns'], ['wet', 'soft', 'springy']) : damp ? c('fresh', sodden ? 'wet and limp' : onceDry(item) ? 'damp and limp' : 'fresh and bendy', ['soft', 'light', ...(sodden ? ['wet'] : [])], ['dry', 'burns', 'brittle']) : c('wilted', 'wilted and limp', ['soft', 'light'], ['dry', 'burns', 'wet']);
    case 'wood': { const bad = has('split') ? `, with ${has('warped') ? 'a twist in it and ' : ''}a crack running down it that was not there before` : has('warped') ? ', and gone crooked' : ''; if (bad) { const s = damp ? c('wet', `heavy and damp all through${bad}`, ['springy', 'heavy'], ['dry', 'burns', 'brittle', 'stiff', 'light']) : c('moved', `${dry ? 'dry' : 'not quite dry'}${bad}`, dry ? ['dry', 'stiff', 'burns'] : ['stiff'], dry ? ['wet', 'springy'] : ['wet', 'dry']); return s; }
      return damp ? c('wet', 'heavy and damp all through, and it bends before it breaks', ['springy', 'heavy'], ['dry', 'burns', 'brittle', 'stiff', 'light']) : dry ? c('dry', /\b(hoof|felt|touchwood|cones?)\b/i.test(item.name) ? 'dry and light' : `dry and light, ${drySnap(item)}`, ['dry', 'stiff', 'burns'], ['wet', 'springy']) : isBow(item) ? c('plain', 'fit to use: it springs back when it is pulled, and its cord is tight', [], ['wet']) : c('plain', 'not quite dry', ['stiff'], ['wet', 'dry']); }
    case 'shavings': return damp ? c('wet', 'wet, flat and stuck together', ['wet', 'soft'], ['dry', 'burns', 'light']) : dry ? c('dry', 'dry and crisp, and it stirs at a breath', ['dry', 'light', 'burns'], ['wet', 'soft']) : c('plain', 'a little damp, and limp', ['light'], ['dry', 'burns', 'wet']);
    case 'feather': return damp ? c('wet', 'wet and clumped together', ['wet'], ['dry', 'light']) : c('dry', 'dry and soft', ['dry', 'soft', 'light'], ['wet']);
    case 'coal': if (isAsh(item)) return damp ? c('wet', 'wet, and gone to a dark grey paste that is slippery between the fingers', ['wet', 'heavy'], ['dry', 'light', 'burns']) : c('dry', 'dry, pale grey and as light as dust', ['dry', 'light'], ['wet']);
      return damp ? c('wet', 'wet and black, coming off on everything', ['wet'], ['dry', 'burns']) : c('dry', 'dry and light', ['dry', 'light'], ['wet']);
    case 'paper': return damp && item.reedpaper && (item.peak || 0) <= 55 ? c('damp', 'damp and limp, and all one piece', ['wet', 'soft'], ['dry', 'stiff']) : damp ? c('wet', 'wet, and coming apart', ['wet', 'soft'], ['dry', 'stiff']) : c('dry', (item.peak || 0) >= 60 ? 'dry again, but wrinkled' : 'dry', ['dry'], ['wet']);
    case 'iron': return c(has('rusted') ? 'rusted' : damp ? 'wet' : 'dry', has('rusted') ? 'spotted with rough red-brown crumbs' : damp ? 'wet' : 'dry', has('rusted') ? ['rough'] : damp ? ['wet'] : [], damp ? ['dry'] : ['wet']);
    default: return damp ? c('wet', w >= 75 && SOAKS.test(item.name || '') ? 'soaked through' : 'wet on the outside', ['wet'], ['dry']) : c('dry', 'dry', [], ['wet']);
  }
}
// a few minutes in the water, worked with the hands: what is soft and thin takes it up at once, a dried hide hardly at all
const DRINKS = { fibre: 28, leather: 55, cloth: 70, moss: 80, paper: 60, feather: 60, grass: 35, flower: 40, cord: 50, hide: 16, clay: 14 };
export const DIPS = /\b(dip\w*|dunk\w*|soak\w*|wet(?:s|ting|ted)?|wash\w*|rins\w*|steep\w*|under the water|in (?:the )?(?:water|puddle|pond|stream|sea))\b/i;
export function dipped(item) { const k = DRINKS[kindOf(item.name).id]; if (!k || item.sea || item.brew || item.tarred) return item; const wet = Math.min(96, wetOf(item) + k); return { ...item, wet, ...(wet >= 60 ? { peak: Math.max(item.peak || 0, Math.round(wet)) } : {}) }; }
// its traits as they are at this moment: what it is, changed by the state it is in
export function traitsNow(item) {
  const c = conditionOf(item);
  return cleanTraits([...c.add, ...traitsOf(item).filter((t) => !c.drop.includes(t))]);
}
// "green" said of something that grew means it is fresh, and stops being so as it dries. Said of a book, a stone or a ball it is only its colour, and stays
const GREW = new Set(['wood', 'grass', 'bark', 'shavings', 'withy', 'gourd', 'flower', 'seed', 'food', 'fibre', 'moss', 'cord']);
export const justColour = (name) => !GREW.has(kindOf(name).id);
// a name that says "wet" or "dried" is only right while it is so
export function nameNow(name, key) {
  const n = String(name || ''); if (/\bbook called\b/i.test(n)) return n; // a title is not a word about the weather
  const wrong = ['dry', 'threads', 'firm'].includes(key) ? /\b(soft,? wet|wet|soaked|sodden|damp|fresh|green|soft)\s+(?=\w)|\s*\(fresh\)/gi : ['soaked', 'wet', 'slumped', 'soft', 'swollen'].includes(key) ? /\b(dried|dry|cured|stiff)\s+(?=\w)/gi : null;
  if (!wrong || !wrong.test(n)) return n;
  return n.replace(wrong, (x) => (/^green/i.test(x) && justColour(n) ? x : '')).replace(/\s+/g, ' ').trim() || n;
}
// changes worth noticing (plain damp and drying surfaces are not)
const WORTH = new Set(['rooted', 'slumped', 'dry', 'soaked', 'loosened', 'threads', 'rotten', 'sprouted', 'rusted', 'frozen', 'swollen', 'firm', 'soft', 'wet']);
const DULL = new Set(['stone', 'other', 'iron', 'pot', 'resin']);
export function noticed(before, item) {
  const c = conditionOf(item);
  if (before === c.key || !WORTH.has(c.key)) return null;
  if (DULL.has(kindOf(item.name).id) && c.key !== 'rusted') return null;
  return c;
}

// only what has been wet, and shows it. dryAt: when he first saw that it had dried
export function onShelfSeen(it, now) {
  if (it.sea || it.brew || DULL.has(kindOf(it.name).id) || !(Math.max(it.peak || 0, wetOf(it)) >= 45)) return null;
  const c = conditionOf(it), old = it.seen, dry = wetOf(it) < 22, news = !!old && WORTH.has(c.key) && (old.key !== c.key || (dry && !old.dryAt));
  return { news, seen: { key: c.key, text: c.text, at: now, ...(dry ? { dryAt: (old && old.dryAt) || now } : {}) } };
}
// A thing that was wet through and is with him, or that he looks at again: how wet it was when he began to notice, and whether anything has come of the waiting. In frost next to nothing does.
// He can only tell by what he sees and feels, so it is kept as it was the last time he had it before him
const WAITS = 3 * HOUR, HARDLY = 8, FRESH = new Set(['food', 'flower', 'withy', 'seed', 'clay', 'mud']);
export function stillWet(it, now, w) {
  const wet = wetOf(it), r = it.wetAs, off = () => { if (!r) return it; const { wetAs, ...rest } = it; return rest; }; if (wet < 45 || !((it.peak || 0) >= 60) || it.sea || it.brew || it.fungus || DULL.has(kindOf(it.name).id) || FRESH.has(kindOf(it.name).id)) return off();
  if (!r || wet > r.wet + 4 || r.wet - wet >= HARDLY) return { ...it, wetAs: { at: now, wet } };
  const still = now - r.at >= WAITS && Number.isFinite(w && w.tempC) && w.tempC <= 3; return still === !!r.still ? it : { ...it, wetAs: { at: r.at, wet: r.wet, ...(still ? { still: true } : {}) } };
}
export function stillWetLines(m, now) {
  const l = [...(m.pack || []).map((i) => [i, 'on you']), ...(m.out || []).filter((o) => !o.gone && !o.wild).map((i) => [i, `${i.at2 || 'where you left it'}`]), ...((m.workshop || {}).items || []).map((i) => [i, 'in the workshop'])].filter(([i]) => (i.wetAs || {}).still).slice(0, 4); if (!l.length) return [];
  return [`Wet things of yours that you have been waiting on, and can tell no difference in:\n${l.map(([i, at]) => `- ${i.name} (${at}): as wet as ${agoIsland(now - i.wetAs.at)} ago.`).join('\n')}\nIn this cold the wet stays where it is. Looking at them again or moving them about has changed nothing.`];
}
const DRY_NEWS = 12 * HOUR;
export function shelfSeenLines(items, now) {
  const l = (items || []).filter((i) => i.where === 'shelf' && !i.button && i.seen && i.seen.text && (!i.seen.dryAt || now - i.seen.dryAt < DRY_NEWS)); if (!l.length) return [];
  return [`Things that were put on your workshop shelves wet, and how each was when you last saw it there:\n${l.slice(-8).map((i) => `- [${i.id}] ${i.name}: ${i.seen.text}`).join('\n')}`];
}

// ---------- everything he owns, brought up to now ----------
// In his pack he feels a thing change as it happens. What he has left somewhere he only knows about when he goes back to it: until then `seen`
// keeps how it was when he last looked. `near` is the place he is at. Returns the mind, with an event for each change he notices.
export const WEATHER_STEP_MS = 5 * 60_000;
export function weatherAll(m, w, now, near, keep = 400, roof = false) {
  const last = m.weatheredAt || now;
  const due = now - last >= WEATHER_STEP_MS || !m.weatheredAt;
  const hours = due ? (now - last) / HOUR : 0;
  const events = [];
  const say = (text) => events.push({ t: now, kind: 'weathered', label: text, text: null });
  // what lies in the puddle or the pond is shut in when that is ice, and not before (ice.js)
  const airIn = (sky, place) => { const a = airAt(sky, place); return a.water && m.ice ? { ...a, ice: place === 'puddle' && !!m.ice.puddle && m.ice.puddle.h >= 1 && !m.ice.puddle.hole } : a; };
  const step = (it, place, sky = w) => { const n = weather1(it, airIn(sky, place), hours); return { ...n, name: nameNow(n.name, conditionOf(n).key) }; };
  let pack = m.pack || [], workshop = m.workshop, out = m.out || [];
  if (due) {
    pack = pack.map((it) => {
      const before = it.key || conditionOf(it).key, n = step(it, typeof roof === 'string' ? roof : roof ? 'indoors' : (isWorn(it) || it.wearing === true) ? 'open' : 'pack'), c = noticed(before, n);
      if (c) say(`noticed that ${it.name} in my pack is now ${c.text}`);
      return stillWet({ ...n, key: conditionOf(n).key }, now, w);
    });
    if (workshop) workshop = { ...workshop, items: workshop.items.map((it) => (it.button ? it : step(it, 'workshop'))) };
    // close to a burning fire food dries and takes the smoke; by a fire that has gone out it is only lying outside
    out = out.map((it) => {
      const f = Number.isFinite(it.x) && (it.place === 'fire' || kindOf(it.name).id === 'food' || it.fungus || it.cooked) ? (m.fires || []).find((x) => (x.state === 'flames' || x.state === 'embers') && Math.hypot(x.x - it.x, x.z - it.z) < 2.2) : null;
      if (!f) return step(it, it.place === 'fire' ? 'open' : liesAt(it), under(m, it, w));
      const n = step(it, it.place === 'burrow' ? 'burrow' : 'fire'); return kindOf(it.name).id === 'food' || it.fungus || it.cooked ? { ...n, smoked: Math.min(1, Math.round(((it.smoked || 0) + hours * ISLAND_HOURS * 0.07) * 1000) / 1000) } : n;
    });
  }
  // what he laid on a shelf wet he sees again whenever he is there, and he sees when it has dried
  if (workshop && near === 'workshop') {
    const now2 = []; const items = workshop.items.map((x) => { const it = x.button ? x : stillWet(x, now, w); const r = it.button || it.where !== 'shelf' ? null : onShelfSeen(it, now); if (!r) return it; if (r.news) now2.push(`${it.name}: ${r.seen.text}`); return { ...it, seen: r.seen }; });
    if (items.some((it, i) => it !== workshop.items[i])) workshop = { ...workshop, items }; if (now2.length) say(`looked along the workshop shelf. ${now2.join('; ')}`);
  }
  // what nobody has come across yet gets rained on like everything else, and so do the things Quill keeps out by his nest. Only the wet of it: nothing is spoilt before it is found
  let lying = m.lying, quill = m.quill;
  const wetted = (it, place) => { const n = weather1(it, airIn(w, place), hours), { cold, ...rest } = it; return { ...rest, wet: n.wet, ...(n.cold ? { cold: true } : {}) }; };
  if (due && (lying || []).length) lying = lying.map((it) => (it.fungus || it.magic || it.melts ? it : wetted(it, it.place === 'fire' ? 'open' : liesAt(it))));
  if (due && quill && (quill.things || []).length) quill = { ...quill, things: quill.things.map((it) => wetted(it, 'open')) };
  out = out.map((it) => {
    if (near !== it.place && !(it.by && it.by === near)) return it;
    const c = conditionOf(it), old = it.seen && it.seen.key;
    if (old && old !== c.key) say(`went back to ${it.name}, ${it.wild ? 'lying' : 'left'} ${it.at2 || 'there'}: it is ${c.text}`);
    return stillWet({ ...it, seen: { key: c.key, text: c.text, at: now } }, now, w);
  });
  return { ...m, pack, out, ...(lying ? { lying } : {}), ...(quill ? { quill } : {}), ...(workshop ? { workshop } : {}), weatheredAt: due ? now : last, ...(events.length ? { events: [...(m.events || []), ...events].slice(-keep) } : {}) };
}
// can this be put in the ground and grow? Seeds, bulbs and cuttings, and a green willow twig, because that is how willow is.
export const plantable = (it) => !it.brew && !it.cooked && !it.fibre && /seed|bulb|sapling|acorn|spore|cutting|\bgrains?\b(?! of)|\bpips?\b|papery green cone/i.test(`${it.name} ${it.note || ''}`) || (/\bwillow\b/i.test(it.name || '') && kindOf(it.name).id === 'withy');
// and would it live? A twig that has dried out and a seed that has rotted go into the ground like any other, but nothing comes of them.
export const alive = (it) => !(it.marks || []).some((x) => x === 'rotten' || x === 'dead') && !(kindOf(it.name).id === 'withy' && wetOf(it) < 18);
export const isWillow = (it) => /\bwillow\b/i.test(`${it.name || ''}`);
// how long ago, in island time, the way he would count it
export const agoIsland = (ms) => { const h = (ms / HOUR) * ISLAND_HOURS; return h < 1.5 ? 'a little while' : h < 20 ? `about ${Math.round(h)} hours` : h < 36 ? 'about a day' : `about ${Math.round(h / 24)} days`; };
