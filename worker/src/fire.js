// Fire. Nothing here is a recipe. A spark is hot or it is not, tinder is dry or it is not, wood burns for as long as it is wood. How it comes out is worked out here
// and the judge only puts it into words. He is told what he saw, smelled and felt, never what would have worked.
import { K } from '../../docs/widen.js';
import { heatFor, partsOf, outcome, hammer, near as heatNear } from './heat.js';
import * as life from '../../docs/life.js';
import { nearWater, underBuilding } from '../../docs/terrain.js';
import { treeById } from '../../docs/trees.js';
import { wetOf, kindOf, conditionOf } from './weathering.js';
import { EATS } from './trip.js';
import * as minerals from './minerals.js';
import { keptOff } from './thatch.js';
import { lieAt, LIES } from './snow.js';
import { ovenNear, mouthOf, ovenHot, isBricks, OVEN } from './mud.js';
import { headOf, BURNS, isFat } from './pines.js';
import { takes, isHoof } from './felt.js';
import { burns as hairIn } from './pellets.js';
import { matterOf, sparksOf, struckPair, honest } from '../../docs/matter.js';
import { flameLines } from './flames.js';
import { backLines } from './firemind.js';
import { paceOf, PACE, stopped, untaken, goesSoFar } from './spinning.js';
import { EDGED } from './legs.js';
import { isChips } from './flint.js';
import { leavings, lieThere, cover, coveredHeat, lookAt, sawLines, burnsAgain, tidied, ontoFires, onlyAsh } from './leavings.js';
import { LOOK } from './woods.js';
import { footing, under, stoneStep, cooled } from './footing.js';
import { isCoal, bitsOf, saidPieces, coalFuel, coalCalled } from './coals.js';
import { profileOf, mixProfiles, fireProfile, materialSay } from './combustion.js';
import { flareOf, flareSays, inPot, rakedOut, isPitchy, isOil } from './tar.js';
const H = 3600_000, MIN = 60_000, r2 = (v) => Math.round(v * 100) / 100, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), txt = (i) => `${i.name || ''} ${i.note || ''}`;
export const EMBERS_H = 1.6, NEAR = 3.6;
// Old saves only knew whether charcoal had ever been added. Bound that legacy
// bonus by fuel remaining; new fires track the actual remaining charcoal.
export const coalIn = (f) => Math.max(0, Math.min(f.fuel || 0, Number.isFinite(f.coalFuel) ? f.coalFuel : f.coal ? 0.2 : 0));
export const coalHeat = (f) => Math.round(Math.min(150, 750 * coalIn(f)));
export const alight = (f) => !!f && !f.buried && (f.state === 'flames' || f.state === 'embers'); // with earth over it there is nothing to cook at or take a light from
export const lit = (m) => (m.fires || []).some(alight);
export const nearest = (m, p, within = NEAR, live = false) => (m.fires || []).filter((f) => near(f, p) < within && (!live || alight(f))).sort((a, b) => near(a, p) - near(b, p))[0] || null;
// he means to put something on a fire that is burning, and is not beside it: he goes to it. From inside his burrow the one at the door is out of reach, and what he "laid on the embers" was gone and fed nothing
export const FEEDS = /\b(?:feed\w*|add(?:s|ing)?|lay\w*|put(?:s|ting)?|set(?:s|ting)?|plac\w+|drop\w*|throw\w*|toss\w*|blow\w*)\b[^.;]{0,60}\b(?:fire|embers?|flames?|coals|red)\b|\bburn(?:ing)? (?:the|my|a|some|up)\b/i;
// A red glow by the door or an earth-covered hearth is a world object, not
// a new fire experiment at whatever place he happens to be.
export const hearthAction = (req) => { const s = String(req.intent || ''); if (RUB.test(s) || twirls(s)) return false; return (/\b(?:red\s+(?:glow|spot|coals?|embers?)|glow\s+(?:by|at|under|beneath|near)|(?:covered|buried)\s+fire|(?:heap|mound)\s+of\s+earth)\b/i.test(s) || /\bglow\w*\b/i.test(s) && /\bearth\b/i.test(s)) && /\b(?:lay\w*|put\w*|add\w*|feed\w*|blow\w*|scrap\w*|uncover\w*|open\w*|dig\w*|clear\w*|brush\w*|rak\w*|lift\w*)\b/i.test(s); };
export const coveredTarget = (m, req, p) => { const s = String(req.intent || ''), names = (req.on || []).join(' '); if (!hearthAction(req) && !(FEEDS.test(s) && !/\b(?:spin|drill|rub|bow)\w*\b/i.test(s)) && !/\b(?:covered|buried) fire\b/i.test(names)) return null; const said=s+' '+names, f = meant(m,p,said); return f?.buried ? f : null; };
export const feedsFar = (m, req, p) => { const b = coveredTarget(m, req, p); if (b) return near(b,p) >= NEAR - 0.3 || life.inHome(p) ? b : null; const s = String(req.intent || ''); if (!FEEDS.test(s) || RUB.test(s) || nearest(m, p, NEAR - 0.3)) return null; const f = nearest(m, p, 40, true); return f && !f.tree && life.ashore(f) === life.ashore(p) ? f : null; };
// ---- what burns ----
export const WOOD = { oak: 1.9, ash: 1.5, yew: 1.6, hazel: 1, birch: 0.9, pine: 1, willow: 0.6, beech: 1.7, lime: 0.6 };
export const isWood = (i) => /\b(sticks?|twigs?|branch\w*|logs?|wood|deadwood|driftwood|rods?|poles?|kindling|planks?|shaft|stump|roots?|pegs?|spindle)\b/i.test(i.name || '') && !/\b(cup|bowl|drum|button|press|holder|stone|shavings?|curls|strings of wood|bow|dust)\b/i.test(i.name || '');
const STICK = 0.35, ONE = /\b(stick|twig|spindle|peg|rod|pieces of stick)\b/i, NOT_ONE = /\b(length|big|thick|heavy|lashed|crossed|tied|tangle|bundle)\b/i;
const isFelt = (i) => i.fungus === 'hoof' || /\b(hoof|felt|touchwood|amadou)\b/i.test(txt(i));
// what has been put on it, and when: for the people who watch (firecards.js)
const fedWith = (f, l, now, hoursOf) => [...(f && f.laid || []), ...(l.length ? [{ t: now, names: l.map((i) => String(i.name).slice(0, 60)), h: r2(l.reduce((a, i) => a + hoursOf(i), 0)) }] : [])].slice(-8);
export function fuelOf(i) { // hours it gives when it is dry
  if (Number.isFinite(i.burns) && isWood(i)) return i.burns; // what a fire left of it
  if (isOil(i)) return 0.1; if (isFat(i)) return 1.4; if (i.tar) return 0.8; if (isCoal(i)) return coalFuel(i); if (/\bcharcoal\b/i.test(i.name)) return Number.isFinite(i.char) ? i.char : /\bpieces\b/i.test(i.name) ? 0.5 : 0.2; if (isFelt(i)) return 1.5; if (/\b(peat)\b/i.test(i.name)) return 3;
  if (/\b(shavings?|curls|strings of wood|saw ?dust|wood dust)\b/i.test(i.name)) return 0.12; if (/\b(split sticks|small (?:dry )?sticks|kindling|twigs|splinters|pegs?)\b/i.test(i.name)) return 0.6 * (WOOD[i.wood] || 1);
  // a stick is a stick, on its own or in a bundle, and a bundle of different woods is so much of each
  if (i.model?.rope?.as === 'tangle' && Array.isArray(i.model.rope.kinds) && i.model.rope.kinds.length && isWood(i)) return i.model.rope.kinds.reduce((a,w)=>a+(WOOD[w]||1)*STICK,0);
  if (i.n && isWood(i)) return Math.max(STICK, i.woods && i.woods.length ? i.woods.reduce((a, w) => a + (WOOD[w] || 1) * STICK, 0) : i.n * STICK * (WOOD[i.wood] || 1));
  if (isWood(i) && ONE.test(i.name) && !NOT_ONE.test(i.name)) return STICK * (WOOD[i.wood] || 1);
  if (isWood(i)) return (/\b(length|log|logs|stump|deadwood|big|thick|heavy)\b/i.test(i.name) ? 2.4 : /\b(driftwood|branch\w*|bundle)\b/i.test(i.name) ? 1.5 : 1) * (WOOD[i.wood] || 1);
  if (/\b(cones?|bark|resin|pitch)\b/i.test(i.name)) return 0.5; if (/\b(reeds?|vines?|stalks?|heather|bracken|ferns?)\b/i.test(i.name)) return 0.25; if (/\b(grass|straw|hay|leaf|leaves|moss|fluff|down|nest|feathers?|seeds?|paper|petals?|flowers?)\b/i.test(i.name)) return 0.12;
  return 0;
}
const NEVER = /\b(drum|music box|parcel|clear ball|button|compass|leather|hide|skin|book|radio|mirror)\b/i;
// the oil is in the bark whoever took it off the tree, and whether or not it is written down which tree that was
const birchBark = (i) => /\bbark\b/i.test(i.name || '') && !/\b(?:cord|thread|string|twine|cup|bowl|box|basket)\b/i.test(i.name) && (i.wood ? i.wood === 'birch' : /\b(?:birch|white|papery)\b/i.test(i.name));
// how readily it takes a spark, 0 to 1. Damp ends it
export function tinderOf(i) {
  if (isFat(i)) return 0.7; // it is the resin in it that catches, wet or dry
  if (wetOf(i) > 26 && !birchBark(i)) return 0;
  if (i.felt) return takes(i); if (isFelt(i)) return /\b(felt|soft|beaten|scraped|fluffed|shavings?|amadou)\b/i.test(i.name) ? 1 : 0.3; if (/\bcharred|char ?cloth|tinder\b/i.test(txt(i))) return 0.9;
  if (/\bbark\b/i.test(i.name)) return birchBark(i) ? 0.75 : 0.35; if (/\b(fluff|down|thistle|nest|lichen)\b/i.test(i.name)) return 0.65; if (/\b(grass|straw|hay|moss|leaves|fibres?|threads?|shavings?|curls|dust|powder)\b/i.test(i.name)) return /\bshavings?|curls\b/i.test(i.name) && ['pine', 'birch'].includes(i.wood) ? 0.62 : 0.5; return 0;
}
// a cord or a bundle of dry stems is no use to a spark as it is. Pulled to shreds, it takes one, though not as well as things that are fine by nature
const SHRED = /\b(shred\w*|fray\w*|fluff\w*|teas\w*|pinch\w*|pads?|unpick\w*|crumbl\w*)\b/i, STEMS = /\b(reeds?|rush|rushes|bark|bast|nettles?|flax|hemp|vines?|bulrush\w*)\b/i;
const catches = (i, said) => tinderOf(i) || (SHRED.test(said) && wetOf(i) <= 26 && STEMS.test(i.name || '') && STEMS.test(said) && !/\b(bow|sticks?|basket|mat)\b/i.test(i.name || '') ? 0.4 : 0);
// what he sets spinning, and what he spins it against, as he says it himself
const SPINS = /\b(?:spin\w*|twirl\w*|turn\w*|rotat\w*|drill\w*|rub\w*)\s+(?:(?:the|my|a|one|one of the)\s+)?((?:[\w-]+\s+){0,3}?(?:pegs?|sticks?|twigs?|spindle|rod|shaft)\b(?!\s+(?:bow|drill)))([^,;.]*)/i;
const OVER_STONE = /\b(?:on|over|against|upon)\s+(?:the\s+|a\s+)?(?:[\w-]+\s+){0,3}?(?:stone|rock|slate)\b/i;
const ON_STONE = /^\s*(?:down\s+)?(?:on|against|into|in|over|upon)\s+(?:the\s+|a\s+)?(?:(?:notch|hollow|groove|dip)\s+(?:of|in)\s+(?:the\s+|a\s+)?)?(?:[\w-]+\s+){0,3}?(?:stone|rock|slate|flint)\b/i;
// shavings that he scrapes first and spins the wood in afterwards are there for the glow to go into, though they were no thing of his own when he began
const SCRAPES = /\b(?:scrap(?:e|es|ing)|shav(?:e|es|ing)|whittl(?:e|es|ing))\b[^.;]{0,40}?\b(?:shavings?|curls?|scrapings?|(?:dust|powder|fluff|fuzz))\b/i;
const DUSTY = /\b(?:dust|powder)\b/i; // whatever he scrapes off, curls or dust, takes a glow alike
export function chipShavingsBlocked(intent, items) {
  const s = SCRAPES.exec(String(intent || ''));
  return !!s && RUB.test(intent.slice(s.index + s[0].length)) && items.some(isWood) && items.some(isChips) && !items.some((i) => !isWood(i) && EDGED(i));
}
// with something glowing in his hands, the shavings that he speaks of and has none of are cut for that, and he blows or lays them on it: there is no spinning in it any more
const forGlow = (intent, items) => items.some((i) => i.ember) && !RUB.test(intent) && /\b(?:shavings?|curls?|scrapings?|scrap(?:e|ing)|shav(?:e|ing))\b/i.exec(intent) && !items.some((i) => tinderOf(i) >= 0.5 && !i.ember) ? /\b(?:shavings?|curls?|scrapings?|scrap(?:e|ing)|shav(?:e|ing))\b/i.exec(intent) : null;
const cutsFor = (intent, items) => { const t = String(intent || ''), s = SCRAPES.exec(t); return s && RUB.test(t.slice(s.index + s[0].length)) ? s : forGlow(t, items); };
// he means to cut curls or dust off the wood and spin in them, and has not said with what
export const wantsEdge = (intent, items) => { return !!cutsFor(intent, items) && items.some(isWood) && !items.some((i) => !isWood(i) && (EDGED(i) || isChips(i))); };
export const isEdge = (i) => !isWood(i) && EDGED(i);
export function freshCurls(intent, items) {
  const s = cutsFor(intent, items), from = items.find((i) => isWood(i) && !/\bpegs?\b/i.test(i.name)) || items.find(isWood), edge = items.find((i) => i !== from && EDGED(i)); if (!s || !from || !edge) return null;
  return { from, edge, curls: { id: 'fresh', off: from.id, name: DUSTY.test(s[0]) ? 'fine wood dust' : 'fresh wood shavings', wet: wetOf(from), ...(from.wood ? { wood: from.wood } : {}) }, edit: { [from.id]: { cut: r2((from.cut || 0) + 0.25) } } };
}
// a cup of stone that he sets it spinning in, and no wood under it
const IN_CUP = /\b(?:in|into|inside|on)\s+(?:the |a |my )?(?:(?:hollow|bottom|heart|bowl) of (?:the |a |my )?)?(?:[\w-]+ )?(?:stone|clay|fired) (?:cup|bowl|dish|mortar)\b/i, CUP = /\b(?:cup|bowl|dish|mortar)\b/i;
const FLINTY = /\b(flint|chert|quartz)\b/i, SPARKWARD = /\b(spark\w*|fire|flames?|ember\w*|alight|glow\w*|light it|smok\w*)\b/i;
const RUB = /\b(rub\w*|drill\w*|spin\w*|twirl\w*|twist\w*|roll\w*|saw\w*|bow)\b/i, STRIKE = /\b(strik\w*|struck|hit\w*|knock\w*|bang\w*|spark\w*|scrap\w*|clash\w*|crack\w*)\b/i, HOT = /\b(red (?:point|spot|speck|dot)|tinder|smok\w*|warm\w*|hot|heat\w*|fire|flames?|ember\w*|glow\w*|spark\w*|burn\w*|light it|alight|catch\w*)\b/i;
const FEED = /\b(put\w*|feed\w*|add\w*|lay\w*|throw\w*|drop\w*|set\w*|place\w*|pil\w+|stack\w*|give|burn\w*|keep\w*|build\w*)\b/i, TAKE = /\b(tak\w*|carry\w*|light\w*|catch\w*|hold\w*|dip\w*|poke\w*|pick\w*|bring\w*|touch\w*)\b/i, BLOW = /\b(blow\w*|fan\w*|breath\w*|wake\w*|stir\w*)\b/i, OUT = /\b(put (?:it|the fire) out|douse\w*|smother\w*|stamp\w*)\b/i, BAKE = /\b(bak\w*|fir(?:e|ing)|cook\w*|hard\w*|heat\w*|put\w*|set\w*|leav\w*|bury|buried|burn\w*|place\w*|roast\w*|dry\w*)\b/i;
// a stick turned or rotated to make heat is being spun, whatever he calls it. Turning one over, or round to look at it, is not
const TURNED = /\b(?:rotat\w+|turn(?:s|ed|ing)?)\s+(?:(?:the|my|a|that|this|one|his)\s+)?(?:[\w-]+\s+){0,2}?(?:sticks?|twigs?|spindle|rod|stem|shaft|drill|it)\b(?!\s+(?:over|into|out|back|up|down)\b)/i, A_STICK = /\b(?:sticks?|twigs?|spindle|rod|stem|shaft|drill)\b/i, FOR_HEAT = /\b(?:hollow|notch|hole|groove|hoof|between (?:my|his|the) (?:palms|hands)|fast|quick\w*|hard|hot|heat\w*|warm\w*|smok\w*|fire|ember\w*|flames?)\b/i;
export const twirls = (said) => TURNED.test(said) && A_STICK.test(said) && FOR_HEAT.test(said);
export const OLD_FIRE = /\b(?:fire ?(?:place|pit)|(?:black(?:ened)?|burnt|old|cold) (?:place|spot|ring|patch|earth|ground|hearth|fire)|where (?:my|the|his) (?:\w+ )?fire (?:was|burned|had been))\b/i;
// which of his fires he means: the one by the place he names, or else one that burns, or else the nearest
export function meant(m, p, said = '') {
  const t = String(said).toLowerCase(), by = (m.fires || []).filter((f) => !f.tree && life.ashore(f) === life.ashore(p)).sort((a, b) => near(a, p) - near(b, p)), named = by.filter((f) => t.includes(life.PLACES[placeOf(f)].name.replace(/^the /, '')) || placeOf(f)==='burrow' && /\b(?:door|burrow|home|entrance)\b/i.test(t));
  return named.find(alight) || named[0] || nearest(m, p, 30, true) || nearest(m, p, 30);
}
export const FIREISH = /\b(fire|flames?|embers?|ash(?:es)?|hearth|coals?|burning)\b/i;
export const isClay = (i) => (/\bclay\b/i.test(i.name || '') || isBricks(i)) && !/\b(fired|stone|drum)\b/i.test(i.name || '') && !i.fired;
// what he works with is not firewood because it lies by him: the hoof he spins in, the press on top, the cord on the bow. It burns only where he says that he puts that very thing in
const KEPT = (i) => isHoof(i) || /\b(press|holder|cap|cord|string|twine|rope|ribbon|thong)\b/i.test(i.name || '');
const PUTS = '(?:feed|fed|put|add|lay|throw|drop|burn|toss|give)\\w*';
const offered = (i, intent) => { if (!KEPT(i)) return true; const w = isHoof(i) ? 'hoof' : String(i.name).match(/\b(press|holder|cap|cord|string|twine|rope|ribbon|thong)\b/i)[0]; return new RegExp(`\\b${PUTS}\\b[^,;.]*\\b${w}\\b[^,;.]*\\b(?:fire|flames?|embers?|coals?|ash|burn\\w*|in|on)\\b|\\bburn\\w*\\b[^,;.]*\\b${w}\\b|\\b${PUTS} (?:it|the fire|the flames?|the embers) [^,;.]*\\b${w}\\b`, 'i').test(intent); };
// What somebody made burns as well, if it is of wood, skin, reed or cloth, and he may put it in if he means to. But then he says so of that very thing: a drum in his lap while he feeds the fire is not fed to it
const MADE = /\b(drum|tabor|rattle|flute|whistle|pipe|harp|bow|arrow|spear|mat|basket|hat|bag|pouch|cloak|mittens?|net|trap|frame|book|picture|drawing|map|toy|carving|bowl|cup)\b/i, STONY = /\b(?:clay|stone|flint|shell|metal|fired)\b/i;
const madeThing = (i) => (MADE.test(i.name || '') && !fuelOf(i) ? String(i.name).match(MADE)[0].toLowerCase() : null);
const LAID = /\b(?:feed\w*|fed|put\w*|add\w*|lay\w*|laid|throw\w*|drop\w*|burn\w*|toss\w*|give|giving|set\w*|plac\w+)\b/i, ASIDE = /,?\s*(?:\b(?:and|while)\s+)?\b(?:with|holding|keeping|having)\s+[^,.;]{2,60}?\b(?:(?:in|on|across|over) (?:my|his) (?:lap|knees|arms|back|shoulders|head)|(?:near|beside|by|next to|close to|round|around|against) (?:me|him|my \w+|his \w+))\b/gi;
export const besides = (intent) => String(intent || '').replace(ASIDE, ' '); // what he does, without what he only has by him
export const meansIn = (i, intent) => { const w = madeThing(i); return !!w && besides(intent).split(/[;.]|,|\bthen\b/i).some((c) => new RegExp(`${LAID.source}[^,;.]*\\b${w}s?\\b`, 'i').test(c) && (FIREISH.test(c) || /\bburn/i.test(c)) && !new RegExp(`\\b(?:beside|near|by|next to|from)\\s+(?:my|the|his)?\\s*(?:\\w+\\s+){0,2}${w}\\b|\\b${w}s?\\s+(?:down\\s+)?(?:by|beside|near|next to|away)\\b`, 'i').test(c)); };
const fuelToo = (i, intent) => fuelOf(i) || (!STONY.test(i.name || '') && meansIn(i, intent) ? 0.35 : 0);
export const goesOn = fuelToo;
export const atHand = (m, req, p) => { const s = String(req.intent || ''), f = nearest(m, p, NEAR - 0.3); return !!f && !f.tree && f.state !== 'out' && FEEDS.test(s) && !RUB.test(s) && !life.inHome(p); };
// going to feed a fire: only what he puts on it is in his hands. Everything else that he named stays where it is
export function onlyFed(m, req, items) {
  if (!FEEDS.test(String(req.intent || '')) || RUB.test(req.intent || '')) return req; const gone = (i) => !!madeThing(i) && !meansIn(i, req.intent) && !/\b(?:play\w*|tap\w*|beat\w*|mend\w*)\b/i.test(req.intent);
  const out = (items || []).filter(gone).map((i) => i.id); return out.length ? { ...req, intent: besides(req.intent).replace(/\s+/g, ' ').trim(), ids: (req.ids || []).filter((x) => !out.includes(x)), ...(req.ids.length === out.length && !(req.on || []).length ? { bare: true } : {}) } : req;
}
// what he said of a fire that was out is not read back to him beside one that burns
const FIRE_WAS = /\b(?:fire|flames?|embers?|hearth)\b[^.!?]{0,20}\b(?:is|are|has|have|was|went|gone)\b[^.!?]{0,14}\b(?:out|dead|died|cold|gone)\b|\b(?:no|without a) (?:fire|flame)\b|\blast of the red\b|\bnot (?:try|make|light|start) (?:the|a|another) fire (?:again|until)\b/i;
export const oldFire = (s, m) => FIRE_WAS.test(String(s || '')) && (m.fires || []).some((f) => !f.tree && (f.state === 'flames' || (f.state === 'embers' && !f.buried && !f.banked)));
// ---- where one can burn ----
// a ring of stones or a pit that he has made for it, if he stands by one
const hearthNear = (m, p) => (m.creations || []).filter((c) => !c.oven && !c.dismantleAt && (c.kind !== 'build' || c.done || c.stage >= 5) && life.roleOf(c) === 'hearth' && !/\b(wood\w*|stick|reed|bark|straw|grass)\b/i.test(c.name || '') && near(c, p) < 3).sort((a, b) => near(a, p) - near(b, p))[0];
function spotFor(p, oven, hearth) { // just in front of him, on dry open ground. In his home the smoke drives him out with it, to the front of the door
  if (life.inHome(p)) return { x: r2(life.HOME.x - life.HOME.ox * 4.1), z: r2(life.HOME.z - life.HOME.oz * 4.1), out: true };
  if (oven) return mouthOf(oven); // it goes where a fire is meant to go
  if (hearth) return { x: hearth.x, z: hearth.z };
  p = life.outside(p); for (let k = 0; k < 12; k++) { const a = Math.atan2(-p.x, -p.z) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.55, x = r2(p.x + Math.sin(a) * 1.35), z = r2(p.z + Math.cos(a) * 1.35); if (!nearWater(x, z, 0.4) && !underBuilding(x, z, 0.5) && !life.inHome({ x, z }) && !life.inCafe({ x, z }, -0.5) && Math.hypot(x, z) < 23 * K) return { x, z }; }
  return null;
}
// "so that a small flame holds" and "until it catches" are what he hopes the fire will do, when he is laying something on it. He is not holding a stick in it to carry a light away
const carries = (s) => TAKE.test(FEEDS.test(s) ? s.replace(/\b(?:holds?|catch(?:es)?)\b/gi, '') : s);
const taking0 = (s) => carries(s) && !/\b(put|add|feed|throw|bake|cook|roast|heat|burn|melt|set)\w*/i.test(s);
const emberIn = (items, now) => items.find((i) => i.ember > now);
const drop = (l, id) => l.filter((x) => x.id !== id);
// One go at something to do with fire. Returns null when it is nothing to do with it. what: the plain facts. fires: the fires after. used: ids gone. edit: changes to things in the pack
export function work(m, sim, req, items, targets, p, now, rnd = Math.random) {
  const fresh = freshCurls(req.intent, items), r = goAt(m, sim, req, fresh ? [...items, fresh.curls] : items, targets, p, now, rnd); if (!r || !fresh) return r;
  return { ...r, used: (r.used || []).filter((id) => id !== 'fresh'), edit: { ...r.edit, ...Object.fromEntries(Object.entries(fresh.edit).filter(([id]) => !(r.used || []).includes(id)).map(([id, e]) => [id, { ...(r.edit || {})[id], ...e }])) } };
}
// Snow under it all: what is laid or drops there lies in the wet. Not at home, in the shed or the cafe, under his own thatch, by an oven, where a fire burns, on open water, or where he has cleared the ground
export const CLEARS = 0.8;
// how often the dust goes on glowing by itself. Poor or damp wood gives little, as ever. A dry and complete kit (soft wood, a notch, a bow) does it more often than not,
// and hands that have brought it to a flame before know when to lean in and when to go on
export const glows = (heat, flames = 0) => { const sound = Math.max(0, Math.min(1, (heat - 0.8) / 0.8)); return Math.min(0.9, heat * 0.25 + sound * (0.25 + 0.04 * Math.min(5, flames))); };
// dried bracket and touchwood do not flame: they hold a glow for hours, so there is no hurry with the snow at the door
const HOLDS = (i) => /\b(?:bracket|touchwood|amadou|punk(?: ?wood)?)\b/i.test(i.name || '') && wetOf(i) <= 26;
// and the soft brown inside of the hoof is the best of them all, when it is in there that he spins
export const holder = (l, said, ok) => l.find((x) => ok(x) && HOLDS(x)) || (/\bhoof\b/i.test(said) ? l.find((x) => ok(x) && isHoof(x) && wetOf(x) <= 26) : null) || null, inside = (i) => (isHoof(i) ? 'soft brown inside of the hoof' : plain(i.name));
const CLEARED = /\b(?:clear|cleared|clearing|scrap\w+|dig\w*|dug|brush\w*|swe(?:ep|pt)\w*|kick\w*|push\w*|melt\w*)\b[^.;,]{0,40}\bsnow\b/i, FLOOR = /\b(?:bark|slab|slate|stones?|board|plank|mat|hoof|log|branch(?:es)?|tile|bricks?|shell)\b/i, UNDER = /\b(?:on|onto|upon|over|across)\s+((?:[\w-]+\s+){0,5}[\w-]+)/gi;
export function onSnow(m, p, open = false) { return lieAt(m, p) >= LIES && !(m.fires || []).some((f) => (alight(f) && near(f, p) < 1.6) || (!f.tree && f.state === 'out' && m.warmAt && m.warmAt - (f.outAt || 0) < 3 * H && near(f, p) < 0.9)) && (open || (!life.inHome(p) && !life.inShed(p) && !life.inCafe(p, 0) && !ovenNear(m, p, 2.8))) && !life.ashore(p) && keptOff(m, p) < 0.6; }
// what he says he does it on, that he really has with him and that is dry enough to keep the wet from coming through
export function floorOf(req, items, drills = []) { if (CLEARED.test(req.intent)) return true; const f = footing(req.intent, items); if (f && (f.stone || f.bed)) return true; const said = [...String(req.intent).matchAll(UNDER)].map((x) => x[1].toLowerCase()); return items.some((i) => !drills.includes(i) && FLOOR.test(i.name || '') && wetOf(i) < 45 && said.some((s) => { const w = FLOOR.exec(i.name)[0].toLowerCase().replace(/(?:es|s)$/, ''); return s.includes(w); })); }
function goAt(m, sim, req, items, targets, p, now, rnd, opened = false) {
  const said = `${(req.on || []).join(' ')} ${req.intent}`, fires = m.fires || [], f = nearest(m, p), hot = alight(f), R = (o) => ({ fires, used: [], edit: {}, items: [], ...o }), w = sim.weather || {}, raining = ['rain', 'storm'].includes(w.kind);
  // Resolve the actual mound before other fire techniques, never via the narrator.
  const buried = !opened && coveredTarget(m, req, p);
  if (buried) {
    if (near(buried,p) >= NEAR || life.inHome(p)) return R({ sure: true, fact: 'The covered fire is not within reach here. He has not opened it or put anything on it.' });
    const c = cover(req, items, buried, now, glowHours(buried));
    if (!c) return R({ sure: true, fact: 'The fire is still sealed under the earth. Nothing new can catch on the surface, so he keeps what he brought.' });
    const after = c.fires(fires), exposed = after.find(x=>x.id===buried.id);
    if (alight(exposed) && items.length && FEED.test(req.intent)) {
      const fed = goAt({...m,fires:after}, sim, req, items, targets, p, now, rnd, true);
      if (fed) return {...fed, sure:!fed.fireFeed, fact:c.fact+' '+fed.fact};
      return R({fires:after,sure:true,fact:c.fact+' Nothing else caught or was used.'});
    }
    return R({fires:after,sure:true,fact:c.fact});
  }
  if (!opened && hearthAction(req) && (!f || f.state==='out' || life.inHome(p))) return R({sure:true,fact:'There is no exposed fire within reach here. Nothing was put on a fire and nothing caught.'});
  const wood = items.filter(isWood), tinder = items.map((i) => [catches(i, said), i]).sort((a, b) => b[0] - a[0])[0] || [0, null], ember = emberIn(items, now);
  const BIGWOOD = /\b(length|logs?(?! split)|stump|big(?! (?:bundle|handful|armful|pile|heap))|thick|heavy)\b/i, drills = new Set();
  const start = (by, i) => { // something is truly glowing: does it become a fire?
    const s = f && !hot ? f : spotFor(p, ovenNear(m, p, 2.8), hearthNear(m, p)); if (!s) return R({ fact: `${by} There was nowhere dry and open to set it down, and it went out.` });
    if (raining && !f && !ovenNear(m, p, 2.8) && keptOff(m, p) < 0.85) return R({ fact: `${by} He bent over it to keep the rain off, and one drop found it. It hissed and was gone.`, near: true });
    // a small new flame set down on snow melts its way in and drowns
    // the smoke has driven him out, and there is snow at the door. He does not set a flame down in it: he scrapes it aside with his feet, down to the earth, and the flame has to last him that long. Ground that he cleared before, or something dry to stand it on, costs him nothing
    const bare0 = s.out && onSnow(m, s, true) && !floorOf(req, items) && !(m.tries || []).some((t) => t && now - t.t < 2 * H && CLEARED.test(t.intent || '') && /\b(?:door|mouth|burrow|front|home|entrance)\b/i.test(t.intent)); // or he cleared it a little while ago
    const holds = bare0 ? holder(items, req.intent, (x) => x !== i && !drills.has(x.id)) : null;
    if (bare0 && !holds && rnd() >= CLEARS) return R({ near: true, used: i ? [i.id] : [], fact: `${by} The smoke drove him out. There was snow in front of the door, and he scraped at it with his feet to get down to the earth, with the flame in his hands. It burned down before he was through, and was gone.` });
    if (!s.out && !(f && hot) && onSnow(m, s) && !ovenNear(m, p, 2.8) && !floorOf(req, items) && !holder(items, req.intent, (x) => x !== i)) return R({ near: true, used: i ? [i.id] : [], fact: `${by} He set it down on the snow. The snow under it sank and turned to water, it hissed, and it was gone. His hands are wet and cold.` });
    const foot = s.out || f || ovenNear(m, p, 2.8) ? null : under(footing(req.intent, items)); // carried outside, or on the ashes of the last one, it stands on nothing that he laid
    const all = items.filter((x) => x !== i && !(i && i.off === x.id) && // the stick that he cut them off is not thrown on after them
       !(foot && foot.used.includes(x.id)) && !drills.has(x.id) && !NEVER.test(x.name) && !KEPT(x) && fuelOf(x) && wetOf(x) < 45), small = all.filter((x) => !BIGWOOD.test(x.name)), fuel = small.length ? all : [], bare = all.length > 0 && !small.length, own = i ? fuelOf(i) * 0.6 : 0, hours = Math.max(0.35, own + fuel.reduce((a, x) => a + fuelOf(x), 0));
    const added = [...(i ? [i] : []), ...fuel], coalFuel = added.filter(isCoal).reduce((a,x)=>a+(x===i?own:fuelOf(x)),0), combustion = mixProfiles(added.map(x=>[profileOf(x,wetOf(x),isCoal(x)),x===i?own:fuelOf(x)]));
    const flare = Math.max(0, ...added.map(flareOf));
    const fire = { ...(f && !hot ? f : { id: `f${(m.fireN || 0) + 1}`, x: s.x, z: s.z, at: now }), state: 'flames', coal: undefined, coalFuel, combustion, charMade: 0, laid: fedWith(f && !hot && now - (f.outAt || 0) < 3 * H ? f : null, [...(i ? [i] : []), ...fuel], now, (x) => (x === i ? own : fuelOf(x))), fuel: r2(hours + (f && f.unburnt ? f.unburnt : 0)), hot: 380, litAt: now, last: now, unburnt: 0, burnt: 0, buried: undefined, banked: undefined, leave: undefined, had: undefined, bare: undefined, saw: undefined, ...(foot ? { on: foot.on } : {}), mixed: new Set([...(i ? [i] : []), ...fuel].filter((x) => x.wood && fuelOf(x) > 0.2).map((x) => x.wood)).size > 1, ...(flare ? { flare: now + flare * MIN } : {}), wood: (fuel.find((x) => x.wood) || {}).wood || (f && f.wood) || null };
    return R({ fires: [...drop(fires, fire.id), fire].slice(-3), lots: added.filter(isCoal).map(x=>x.id), used: [...(i ? [i.id] : []), ...fuel.map((x) => x.id), ...(foot ? foot.used : [])], lit: fire.id, moved: s.out, fact: `${by} ${i ? `The glow spread into the ${plain(i.name)}, he breathed on it, and a small flame stood up.` : 'A small flame stood up.'} ${s.out ? 'The room filled with smoke at once and he carried it out, coughing, to the front of the door. ' : ''}${holds ? `The ${inside(holds)} went on glowing at one edge all the while, and he had time. ` : ''}${bare0 ? 'He scraped the snow aside with his feet, down to the earth, and set it there. ' : ''}${fuel.length ? 'It took hold of what he had, crackled and grew.' : bare ? 'It licked round the thick wood and blackened it, and could not get its teeth in. It is a very small flame.' : 'There is very little for it to burn.'} It is hot, bright, moves by itself, and hurts when he puts a hand too near.${foot ? foot.fact : ''}` }); };
  // something carried from a fire, still glowing
  if (ember && !hot && !(RUB.test(req.intent) && !items.some((i) => i !== ember && !KEPT(i) && tinderOf(i) > 0.2)) && (HOT.test(req.intent) || BLOW.test(req.intent) || FEED.test(req.intent))) { const t = items.map((i) => [i === ember || KEPT(i) ? 0 : tinderOf(i) || (fuelOf(i) && wetOf(i) < 24 && !BIGWOOD.test(i.name) && !RUB.test(req.intent) ? 0.3 : 0), i]).sort((a, b) => b[0] - a[0])[0] || [0]; if (t[0] > 0.2 || isFelt(ember) && t[0] > 0) return start('He put the glowing end to it and blew.', t[1]); const hair = t[0] ? null : hairIn(items.filter((i) => i !== ember), 'ember'); if (hair) return R({ sure: true, fact: hair.fact }); return R({ fact: 'It glowed when he blew on it, and there was nothing dry against it to take the glow.' }); }
  if (!hot || HOT.test(req.intent) && !FIREISH.test((req.on || []).join(' '))) {
    // stone on stone
    const knocks = /\b(strik\w*|struck|hit\w*|knock\w*|bang\w*|clash\w*|crack\w*)\b/i.test(said), rubs = !knocks && (RUB.test(said) || twirls(said));
    if (STRIKE.test(said) && !(rubs && wood.length)) {
      const shaving = /\b(scrap\w*|shav\w*)\b/i.test(said) && !/\b(strik\w*|struck|knock\w*|spark\w*)\b/i.test(said);
      // what he strikes with that he has not picked up (a stone lying there) counts as well. Whether the yellow cubes are really there is not known here, so that is left to the judge
      const there = (req.on || []).map((name) => ({ name, there: true })).filter((x) => (matterOf(x) || {}).kind), unsure = there.some((x) => matterOf(x).iron > 0), pair = struckPair([...items, ...there.filter((x) => !items.some((i) => matterOf(i) === matterOf(x)))], req.intent);
      const r = pair && !shaving && !unsure ? sparksOf(pair[0].m, pair[1].m) : null;
      if (r && r.kind === 'hot') { const chance = tinder[0] * 0.5 * r.heat, thin = r.heat < 0.7; if (chance > 0 && rnd() < chance) return start('Fat orange sparks fell, and one of them did not go out.', tinder[1]); return R({ near: true, fact: `${thin ? 'Now and then a knock threw one or two short orange sparks, that fell a good way before they went out.' : `Each knock threw fat orange sparks that lasted all the way to the ground${pair.some((x) => x.m.id === 'pyrite') ? ', and smelled of bad eggs' : ''}.`} ${!tinder[0] && hairIn(items, 'ember') ? `They landed on the ${plain(items.find((i) => hairIn([i], 'ember')).name)}, and where each one fell a few hairs curled up black and stank. None of them went on glowing.` : tinder[0] > 0 ? `Some landed on the ${plain(tinder[1].name)} and left black specks, and one of them glowed for a breath.` : (matterOf(tinder[1]) || {}).kind === 'loose' ? `They landed on the ${plain(tinder[1].name)} and went out.` : 'They landed on the ground and went out.'}` }); }
      if (r && r.kind === 'glint' && HOT.test(req.intent)) return R({ sure: true, fact: `${life.daylight(now) < 0.4 ? 'In the dark he could see it: a' : 'A'} dull quick glint now and then, just where they met and gone as soon as it came, and a smell like hot dust. Nothing fell from it, and nothing near it was even warm.` });
      if (r && r.kind === 'none' && SPARKWARD.test(req.intent)) return R({ sure: true, spare: pair.some((x) => ['soft', 'loose'].includes(x.m.kind)), fact: dud(pair, life.daylight(now) < 0.4, rubs) });
    }
    // wood on wood
    if (!wood.length && !items.some(isFelt) && !(req.on || []).length && !targets.some((t) => t.c) && RUB.test(said) && HOT.test(req.intent) && items.some((i) => /\bbow\b/i.test(i.name || '')) && !items.some((i) => /\bdrill\b/i.test(i.name || ''))) return R({ sure: true, rubs: m.rubs || 0, fact: 'He had the bow in his hands, and no stick and no peg to go with it. The loop had nothing in it to turn, and nothing grew warm.' });
    const kit = items.find((i) => /\b(bow|fire|hand|cord|string)[- ]?drill\b|\bfire ?(?:sticks?|plough)\b/i.test(i.name)); if (kit && !wood.includes(kit)) wood.push(kit);
    if ((RUB.test(said) || twirls(said)) && wood.length && (HOT.test(req.intent) || (tinder[0] > 0 && items.some((i) => /\bbow\b/i.test(i.name)) && /\b(?:spin|twirl|drill|saw)\w*/i.test(said)) || ((wood.length > 1 || wood.some((x) => x.n > 1 || /\b(two|three|sticks)\b/i.test(x.name))) && (/\b(rub|drill|twirl|spin)\w*|\b(?:saw|draw)\w* (?:[\w-]+ ){0,4}bow\b/i.test(said) || twirls(said))))) {
      const fine = wood.filter((x) => !BIGWOOD.test(x.name) && !/\b(handful|bundle|split sticks|some|twigs|kindling)\b/i.test(x.name)), rub = fine.length > 1 || kit ? fine.concat(kit && !fine.includes(kit) ? [kit] : []) : wood; for (const x of rub) drills.add(x.id); const bow = items.some((i) => /\bbow\b/i.test(i.name)), notch = [req.intent, ...rub.map(txt)].some((x) => /\bnotch\w*\b/i.test(x)), brittle = items.find((i) => /\bvines?\b/i.test(i.name) && wetOf(i) < 20), damp = Math.max(...rub.map(wetOf)), dry = Math.max(0, 1 - Math.max(0, damp - 10) / 24), soft = Math.max(...rub.map((i) => ({ willow: 1, hazel: 0.8, pine: 0.45, birch: 0.6, ash: 0.4, yew: 0.2, oak: 0.2 })[i.wood] || 0.55)), cord = items.some((i) => i !== brittle && /\b(cord|string|rope|twine|bow|vines?|thong)\b/i.test(i.name)), tries = (m.rubs || 0) + 1, care = HOT.test(req.intent) || bow || kit ? 1 : 0.3; // a bow turns it just as fast whether or not he says what it is for
      // a stub gives his hands no room: they are at the bottom of it in one turn, and it cools while he starts again. A bow or a cord does not mind how short it is
      const short = !items.some((i) => /\b(bow|cord|string|rope|twine|thong)\b/i.test(i.name)) && !kit && rub.some((x) => /\b(short|stubs?|stubby|broken|pieces of stick)\b/i.test(x.name)) ? 0.6 : 1;
      const pace = paceOf(req.intent), heat = short * dry * soft * care * (bow ? 1.8 : cord ? 1.5 : 0.75) * (notch ? 1.15 : 1) * (0.45 + Math.min(0.55, tries * 0.06)) * (PACE[pace] || 1); // practice and a cord to spin it with make most of the difference
      const mate = rub.length > 1 || kit || rub.some((x) => x.n > 1 || /\b(sticks|two|three|twigs|pieces)\b/i.test(x.name)) || items.some(isFelt) || /\b(wood\w*|logs?|branch\w*|boards?|stump|trunk|bark|hoof|sticks|another|together)\b/i.test(said) || targets.some((t) => t.c), edge = (freshCurls(req.intent, items) || {}).edge, stone = [...items.filter((x) => !rub.includes(x) && x !== edge), ...(req.on || []).map((name) => ({ name }))].find((x) => ['glint', 'crumbly', 'glass', 'iron', 'metal'].includes((matterOf(x) || {}).kind)) || (/\b(stones?|rocks?|slate)\b/i.test(said) ? { name: 'the stone' } : null);
      const spun = SPINS.exec(req.intent), bowed = bow && /\bbow\b/i.test(said) || !!kit, felt = items.some(isFelt), pegged = rub.every((x) => /\bpegs?\b/i.test(x.name));
      if (spun && ON_STONE.test(spun[2]) && !felt) { const s = stone || { name: 'the stone' }; return R({ sure: true, rubs: m.rubs || 0, fact: `The end of the wood went round on the ${plain(s.name)}, wore blunt, and grew a little warm. A little grey dust came off, and it was as cold as the ${plain(s.name)}. No smoke came.` }); }
      // nothing but the peg and a flat stone under it, however he says that he turns it
      if (pegged && bow && !kit && !felt && stone && OVER_STONE.test(req.intent) && !/\bnotch\w*\b/i.test(req.intent)) return R({ sure: true, rubs: m.rubs || 0, fact: `The peg went round on the ${plain(stone.name)}, wore blunt, and grew a little warm. A little grey dust came off it. The ${plain(stone.name)} stayed cold, and no smoke came.` });
      { const cup = !felt && IN_CUP.test(req.intent) && !/\bnotch\w*\b/i.test(req.intent) && items.find((i) => CUP.test(i.name || '') && !isWood(i)); if (cup) return R({ sure: true, rubs: m.rubs || 0, fact: `The end of the wood went round in the ${plain(cup.name)}, wore blunt, and grew a little warm. ${tinder[0] > 0 ? `The ${plain(tinder[1].name)} under it ${/s$/.test(plain(tinder[1].name)) ? 'were' : 'was'} ground to pale dust. ` : ''}The ${plain(cup.name)} stayed cold, and no smoke came.` }); }
      // the notch is in the one piece he has, and nothing else that he holds could stand in it. The loop of a bow has to go round something
      if (bowed && !kit && !felt && pegged && !(spun && /\bpegs?\b/i.test(spun[1])) && /\bnotch\w*\b/i.test(req.intent)) return R({ sure: true, rubs: m.rubs || 0, fact: 'He drew the bow back and forth, and the loop went round nothing. The peg lay there with its notch open, and there was nothing standing in it to turn. It did not grow warm.' });
      if (!mate && stone) return R({ sure: true, rubs: m.rubs || 0, fact: `The wood left a brown streak on the ${plain(stone.name)}, and its end wore smooth and grew a little warm. The ${plain(stone.name)} stayed cold.` }); // stone draws the warmth away as fast as it comes
      // the peg he speaks of is not here: the stick stands on the ground, and that is no hearth. What he cut the curls with is no hearth either
      if (!mate && bow && /\bpegs?\b/i.test(req.intent) && !items.some((i) => /\bpegs?\b/i.test(i.name || ''))) return R({ sure: true, rubs: m.rubs || 0, fact: `The peg was not with him. The bow turned the ${plain(rub[0].name)} with its end ${onSnow(m, p) ? 'in the snow, and it bored a hole there and came up wet' : 'on the ground, and it bored a hole there and came up brown with earth'}. Nothing grew warm.` });
      const turner = items.some((i) => /\b(cord|string|rope|twine|thong|ribbon|vines?)\b/i.test(i.name) && i !== brittle), wantsBow = /\bbow\b/i.test(said) && !bow && !kit;
      if (wantsBow && damp <= 34) return R({ sure: true, rubs: m.rubs || 0, fact: turner ? 'He wound it once round the stick and pulled one end and then the other. The stick turned half round and fell over, each time, for he had no hand left to keep it standing, and nothing bent to hold the two ends apart. It did not even grow warm.' : 'He stood the stick up and held it there. He had nothing bent in his hands, and nothing long to go round the stick, so there was nothing to turn it with. It did not grow warm.' });
      if (damp > 34) return R({ rubs: tries, fact: 'The wood was damp. It squeaked and polished itself, and grew no more than faintly warm.' });
      if (onSnow(m, p) && !floorOf(req, items, rub)) return R({ sure: true, rubs: tries, fact: heat > 0.32 ? 'It smoked. The dark dust dropped out onto the snow, and there it went wet and lay cold. The snow had melted under him, and he was wet and cold to the belly.' : 'The wood grew a little warm. What dust there was fell on the snow and went wet at once. The snow had melted under him, and he was wet and cold to the belly.' });
      const by = items.find((i) => !rub.includes(i) && !/\bbow\b/i.test(i.name) && (isFelt(i) || /\b(cord|string|rope|twine|thong|mat|bundle|reeds?|leaf|leaves|cloth)\b/i.test(i.name))); // what he had there for it, that is no good to a spark as it is
      if (heat > 0.32 && rnd() < glows(heat, (m.flames || []).length)) { if (tinder[0] > 0.3) return start(`${notch ? 'Black dust packed itself into the notch,' : 'Black dust gathered in a little heap,'} smoked by itself after he had stopped, and glowed red in the middle.`, tinder[1]); 
        // nothing there that would flame, and dried bracket under or over it: that takes the glow and keeps it, and he has it to blow on and to put to something finer
        const keeps = !(tinder[0] > 0.3) && holder(items, req.intent, (x) => !drills.has(x.id) && !(x.ember > now)); if (keeps) return R({ rubs: tries, near: true, sure: true, edit: { [keeps.id]: { ember: now + 2 * H } }, fact: `Black dust gathered where the wood met. When he stopped, it went on smoking by itself, and in the middle was one red point. It lay against the ${inside(keeps)}, and a red edge crept into that and stayed there, smoking a thin thread. It does not flame. When he blows on it, it goes bright.` });
        return R({ rubs: tries, near: true, fact: `Black dust gathered where the wood met. When he stopped, it went on smoking by itself, and in the middle was one red point. ${BLOW.test(req.intent) ? `He leaned in and blew on it, and it went bright. ${untaken(by, by && plain(by.name))}, and when he stopped for breath it was grey.` : `${untaken(by, by && plain(by.name))}, and in a little while it was grey.`}` }); }
      return R({ rubs: tries, near: heat > 0.2, fact: brittle && !cord ? 'The vine went round once, cracked, and came away in two stiff pieces. After that there were only his hands, and the wood grew warm.' : heat > 0.32 ? `It smoked, really smoked, and the dust went dark brown. ${stopped({ pace, notch, by: tinder[0] > 0.3 ? plain(tinder[1].name) : null })}` : heat > 0.14 ? 'The place where they rubbed grew too hot to touch, went brown, and smelled of smoke.' + (pace === 'slow' ? ' Between one slow stroke and the next it cooled again.' : ' His arms ache.') : 'The wood grew warm where it rubbed, and smooth. That was all.' });
    }
  }
  // the tree that was struck, or a fire: taking some of it away
  const tree = !hot && (m.fires || []).find((x) => x.tree && alight(x) && near(x, p) < 5); const src = hot ? f : tree;
  const lying0 = f && f.buried ? f : src, c = !opened && cover(req, items, lying0, now, lying0 ? glowHours(lying0) : 1); if (c) return R({ sure: true, used: c.used || [], fires: c.fires(fires), fact: c.fact });
  if (src && OUT.test(req.intent)) return R({ fires: fires.map((x) => (x.id === src.id ? { ...x, state: 'out', outAt: now, leave: leavings({ ...x, fuel: (x.fuel || 0) * 0.4 }, 'wet', x.state === 'embers' ? Math.max(0, Math.min(1, (x.emberUntil - now) / H / glowHours(x))) : 0), fuel: 0, unburnt: r2((x.fuel || 0) * 0.6) } : x)), fact: 'It hissed, smoked thickly and was out. The black ends are still hot.' });
  if (!src) { if (f && f.state === 'out' && (BLOW.test(req.intent) || FEED.test(req.intent)) && FIREISH.test(said) && (!(RUB.test(req.intent) || twirls(req.intent)) || FIREISH.test((req.on || []).join(' ')))) { const add = items.filter((x) => fuelOf(x) && !NEVER.test(x.name) && offered(x, req.intent)); if (add.length) return R({ lots: add.filter(i=>isCoal(i)&&(!saidPieces(req.intent,bitsOf(i))||saidPieces(req.intent,bitsOf(i))===bitsOf(i))).map(x=>x.id), used: add.map((x) => x.id), fires: fires.map((x) => (x.id === f.id ? { ...x, unburnt: r2((x.unburnt || 0) + add.reduce((a, i) => a + fuelOf(i)*(isCoal(i)?(saidPieces(req.intent,bitsOf(i))||bitsOf(i))/bitsOf(i):1), 0)) } : x)), fact: 'He laid it on the cold ash. Nothing there is alight, and nothing happened.' }); return R({ fact: 'He blew, and grey ash went up his nose. It is quite cold.' }); } return null; }
  if (BLOW.test(req.intent) && src.state === 'flames' && !FEED.test(req.intent.replace(BLOW, ''))) return R({ fires: fires.map((x) => (x.id === src.id ? { ...x, blown: now + 25 * MIN } : x)), fact: 'It roared when the air went into it, and the middle went from orange to yellow, and he had to turn his face away.' });
  if (!items.length) { if (BLOW.test(req.intent) && src.state === 'embers') return R({ fires: fires.map((x) => (x.id === src.id ? { ...x, glow: now } : x)), fact: 'The grey fell off and it went bright orange underneath, and hot on his face. With nothing new to burn it faded again.' }); return null; }
  const about = FIREISH.test(said) || HOT.test(req.intent) || targets.some((t) => t.type === 'fire' || (t.c && t.c.oven)); if (!about) return null;
  // something resinous shut in a pot
  { const s = src.tree ? null : inPot(items, req); if (s) return R({ used: s.used, bake: { ...s.bake, fire: src.id, at: now, hot: 0 }, fact: s.fact }); }
  // metal under a stone, and what great heat does to other things
  { const h = src.tree ? null : hammer(items, req, src); if (h) return R({ used: h.used || [], made: h.made || [], fact: h.fact }); }
  { const h = heatFor(items), l = h && partsOf(h, items); if (h && !src.tree && !taking0(req.intent) && BAKE.test(req.intent) && !(h.id === 'cooked' && EATS.test(req.intent))) return R({ used: l.map((i) => i.id), bake: { item: l[0], heat: h.id, fire: src.id, at: now, hot: 0 }, fact: `He pushed ${l.length > 1 ? 'them' : 'it'} in with a stick, where the red was. It is too bright to look at in there.` }); }
  // yellow crystals or white cave crust
  { const s = src.tree || taking0(req.intent) || !(FEED.test(req.intent) || HOT.test(req.intent)) ? null : minerals.inFire(items.filter((i) => wetOf(i) < 60), src.state === 'embers'); if (s) return R({ used: s.used, fires: s.flare ? fires.map((x) => (x.id === src.id ? { ...x, state: 'flames', fuel: Math.max(x.fuel || 0, 0.1), last: x.last || now, flare: Math.max(x.flare || 0, now + s.flare * MIN) } : x)) : fires, fact: s.fact }); }
  // clay put in the fire
  const clay = items.find(isClay);
  if (clay && !src.tree && BAKE.test(req.intent)) {
    const wet = wetOf(clay); if (/\b(skin|hide|leather)\b/i.test(txt(clay))) return R({ fact: 'He held it near and smelled the skin begin to singe, and took it away again.' });
    if (wet > 30) return R({ edit: { [clay.id]: { marks: [...new Set([...(clay.marks || []), 'cracked'])], wet: 14 } }, fact: 'It steamed, ticked, and then a piece flew off it with a bang and he jumped. He raked it out. It is cracked, and a flake is gone from the side.' });
    return R({ used: [clay.id], bake: { item: clay, fire: src.id, at: now, hot: 0 }, fact: 'He pushed it in among the hottest part with a stick. It went dark, then he could not look at it for the heat. It is in there now.' });
  }
  if (items.some((i) => EATS.test(req.intent))) return null;
  // carrying some of it off
  const stick = items.find((i) => isFelt(i) || isWood(i)); const taking = carries(req.intent) && !/\b(put|add|feed|throw|keep it going|bigger)\b/i.test(req.intent);
  if (stick && taking && wetOf(stick) < 45) { const felt = isFelt(stick), head = felt ? null : headOf(stick, items.filter((i) => i !== stick)), pitched = !!head, until = now + (felt ? 7 * H : pitched ? BURNS[head] * H : 14 * MIN); return R({ edit: { [stick.id]: { ember: until, ...(pitched ? { tarred: undefined, dressed: undefined, flame: head } : {}) } }, used: head === 'tar' && !stick.tarred ? [items.find((i) => i !== stick && (i.tar || /\b(resin|pitch)\b/i.test(i.name))).id] : [], fact: head === 'bark' ? 'The white bark took before it had even touched. It curled, spat, and burned with a bright yellow flame. When he walked, the flame lay back along the stick and stood up again.' : head === 'fat' ? 'The dark splinters took at once, and their own sap ran and burned as it ran. It is a steady yellow flame with a black thread of smoke at the top. He walked about with it, and it did not go out.' : pitched && !felt ? 'The black end took with a hiss and burned with a thick yellow flame and a great deal of smoke. He walked a few steps with it, and it did not go out.' : felt ? 'He held it to the glow. It did not flame. A red edge crept into the brown and stayed there, smoking a thin thread, quite steady, and he can hold the other end.' : 'The end took, flamed, and settled to a red glow with smoke coming off it. It is eating its way toward his hand.' }); }
  // hair and dung are no food for a fire
  { const s = src.tree || !(FEED.test(req.intent) || HOT.test(req.intent)) || items.some((i) => fuelOf(i) && !NEVER.test(i.name)) ? null : hairIn(items, 'fire'); if (s) return R({ sure: true, used: s.used, fact: s.fact }); }
  // feeding it
  const good = items.filter((i) => fuelToo(i, req.intent) && (!NEVER.test(i.name) || meansIn(i, req.intent)) && offered(i, req.intent));
  if (good.length && (FEED.test(req.intent) || HOT.test(req.intent)) && !src.tree) {
    // of his charcoal, as many pieces as he says, or else all he has in his hands
    const part = (i) => (isCoal(i) ? (saidPieces(req.intent, bitsOf(i)) || bitsOf(i)) / bitsOf(i) : 1), lots = good.filter((i) => isCoal(i) && part(i) === 1).map((i) => i.id);
    const wetOnes = good.filter((i) => wetOf(i) > 45), hours = good.reduce((a, i) => a + part(i) * fuelToo(i, req.intent) * (wetOf(i) > 45 ? 0.5 : 1), 0), drowned = src.state === 'embers' && wetOnes.length === good.length;
    if (drowned) return R({ lots, used: good.map((i) => i.id), fires: fires.map((x) => (x.id === src.id ? { ...x, unburnt: r2((x.unburnt || 0) + hours) } : x)), fact: 'It was too damp. It hissed and steamed and poured yellow smoke, and the glow under it went dull.' });
    const best = good.find((i) => i.wood) || {}, flare = Math.max(0, ...good.filter((i) => wetOf(i) <= 45).map(flareOf)), coal = good.filter(isCoal), coalHours = coal.reduce((a, i) => a + part(i) * fuelOf(i) * (wetOf(i) > 45 ? 0.5 : 1), 0), coalPieces = coal.reduce((a, i) => a + Math.round(part(i) * bitsOf(i)), 0);
    const profile = mixProfiles(good.map(i=>[profileOf(i,wetOf(i),isCoal(i)),part(i)*fuelToo(i,req.intent)*(wetOf(i)>45?.5:1)]));
    const names = good.map((i) => isCoal(i) ? { ...i, name: coalCalled(Math.round(part(i) * bitsOf(i)), part(i) * fuelOf(i)) } : i);
    return R({ lots, used: good.map((i) => i.id), fireFeed: { coal: coalPieces, from: src.state, to: 'flames', ids: good.map(i=>i.id), profile }, fires: fires.map((x) => {
      if (x.id !== src.id) return x; const fuel = r2(Math.min(14, (x.fuel || 0) + hours + (x.unburnt || 0)));
      return { ...x, state: 'flames', laid: fedWith(x, names, now, (i) => part(good.find((j) => j.id === i.id) || i) * fuelToo(good.find((j) => j.id === i.id) || i, req.intent) * (wetOf(i) > 45 ? 0.5 : 1)), combustion: mixProfiles([[fireProfile(x),x.fuel||0],[profile,hours]]), coal: undefined, coalFuel: Math.min(fuel, coalIn(x) + coalHours), banked: undefined, mixed: x.mixed || !!(x.wood && good.some((i) => i.wood && i.wood !== x.wood)), fuel, unburnt: 0, wood: best.wood || x.wood, last: x.last || now, ...(flare ? { flare: Math.max(x.flare || 0, now + flare * MIN) } : {}) };
    }), fact: `${flare ? `${flareSays(good.filter((i) => flareOf(i)))} ` : ''}${coalPieces ? 'The black pieces began to glow red at the edges, then a brighter orange. They gave a steady heat, without much flame of their own. ' : wetOnes.length ? 'It smoked and spat and sulked, and then it took. ' : src.state === 'embers' ? 'For a while only smoke, and then a flame ran along it. ' : 'The fire climbed over it and grew. '}${materialSay(profile)} The warmth comes right through his skin.` });
  }
  const stone = items.find((i) => (isBricks(i) && wetOf(i) < 30) || /\b(stones?|rocks?|cobbles?|slate|slab)\b/i.test(i.name) && !FLINTY.test(i.name)); if (stone && FEED.test(req.intent) && !src.tree) return R({ used: [stone.id], fires: fires.map((x) => (x.id === src.id ? { ...x, ring: Math.min(3, (x.ring || 0) + 1) } : x)), fact: 'He set it at the edge. It grew too hot to touch, and stayed hot.' });
  return null;
}
// two things that give no spark, knocked together: what is left on them, and nothing more
const brief = (n) => plain(n).replace(/\s+(?:off|from|with|in|on|of(?= the)) .*$/i, '').replace(/^.*\bhoof\b.*$/i, 'hoof');
export function dud(pair, dark, rubbed = false) {
  const [a, b] = pair[0].m.hard >= pair[1].m.hard ? pair : [pair[1], pair[0]], h = `the ${brief(a.i.name)}`, s = `the ${brief(b.i.name)}`, none = dark ? 'It stayed quite dark there. No spark came, not once.' : 'He watched the place closely. No spark came, not once.';
  if (rubbed) return `It wore ${s} smooth where they rubbed, left some dust, and grew a little warm. ${none}`;
  const k = b.m.kind === 'loose' ? `The blows went into ${s} with a soft sound and scattered some of it.` : a.m.hard < 4 && b.m.hard < 4 && b.m.kind !== 'metal' ? 'They met with a dull knock, and both were a little bruised by it.' : b.m.kind === 'soft' ? `It met ${s} with a dull knock. There are fresh dents in ${s}, and a few dry crumbs came off.` : b.m.kind === 'metal' || b.m.kind === 'iron' ? `It rang, and ${h} left a bright scratch on ${s}.` : b.m.kind === 'glass' || a.m.kind === 'glass' ? 'It cracked sharply, and small keen splinters flew.' : `It cracked against ${s}, and some pale powder and a chip or two came off.`;
  return `${k} ${none} Nothing there grew warm.`;
}
// one time: seven goes at knocking the hoof on flint were told as if sparks had come of it, which such things cannot give. What he found out is put right; what he thought about it is his own, and stays
const TOLD = /\bdull,? quick spark\b/i, SMOKED = 1798264858371; // and once, smoke was told of a hoof rubbed on a cold stone
export function falseSparks(m) {
  if (m.falseSparks1) return m; const fix = new Map(), oneOf = (t, names) => { const p = struckPair((names || []).map((name) => ({ name })), t); return p && sparksOf(p[0].m, p[1].m).kind === 'none' ? `${dud(p, false)}${/went to bits in his hand/.test(t) ? ' The flint went to bits in his hand.' : ''}` : null; };
  const stone = dud(struckPair([{ name: 'the hoof' }, { name: 'the flat stone' }], ''), false, true); if ([...(m.tries || []), ...(m.events || [])].some((t) => t && (t.t === SMOKED) && /\bflat smooth stone\b/.test(`${t.intent || ''} ${t.label || ''}`))) fix.set(SMOKED, stone);
  const tries = (m.tries || []).map((t) => { if (t && t.t === SMOKED && fix.has(SMOKED)) return { ...t, what: stone, got: false }; const w = t && TOLD.test(t.what || '') ? oneOf(`${t.intent}. ${t.what}`, t.names) : null; if (!w) return t; fix.set(t.t, w); return { ...t, what: w, got: false }; });
  const right = (text, at) => { if (at === SMOKED && fix.has(at) && /smok/i.test(text || '') && /\bhoof\b/i.test(text)) return fix.get(at); if (!TOLD.test(text || '')) return text; const w = fix.get(at) || (/\bhoof\b/i.test(text) && /\bflint\b/i.test(text) && !/\bcubes?\b/i.test(text) ? oneOf(text, ['the hoof', 'the flint']) : null); return w || text; };
  const lessons = (m.lessons || []).map((l) => { const w = l.by === 'hands' ? right(l.text, l.at) : l.text; return w === l.text ? l : { ...l, text: `${String(l.text).split(': ')[0]}: ${w}` }; });
  const events = (m.events || []).map((e) => { const w = e.kind === 'make' && (TOLD.test(e.text || '') || e.t === SMOKED) ? right(`${e.label || ''}. ${e.text}`, e.t) : e.text; return w === e.text || TOLD.test(w) ? e : { ...e, text: w }; });
  // one go was told as if he had a bow drill, and called the hoof wood
  const bowless = tries.findIndex((t) => t && /\bbow drill\b/i.test(t.intent || '') && honest(t.intent, t.names) !== t.intent); if (bowless >= 0) { const t = tries[bowless], intent = honest(t.intent, t.names), rind = (x) => String(x || '').replace(/\bsmooth grey wood\b/g, 'smooth grey rind'); tries[bowless] = { ...t, intent, what: rind(t.what) };
    events.forEach((e, k) => { if (e.t === t.t && e.kind === 'make' && /\bbow drill\b/i.test(e.label || '')) events[k] = { ...e, label: `tried ${intent}`, text: rind(e.text) }; }); lessons.forEach((l, k) => { if (l.at === t.t && l.by === 'hands') lessons[k] = { ...l, text: `${intent}: ${rind(String(l.text).split(': ').slice(1).join(': '))}` }; }); }
  // and one of those goes was taken for a fire, so he believed that he had seen oak burn
  const woodKnow = m.woodKnow && Object.fromEntries(Object.entries(m.woodKnow).map(([k, K]) => [k, Object.fromEntries(Object.entries(K).filter(([, x]) => !TOLD.test((x && x.how) || '')))]));
  return { ...m, falseSparks1: 1, tries, lessons, events, ...(woodKnow ? { woodKnow } : {}) };
}
const plain = (n) => String(n || '').replace(/^(a|an|some|the|three|a few)\s+/i, '');
// how fast it eats, and how much rain comes to it. Under a roof, a thatch or in an oven there is less of that
// snow falls on a fire as flakes that are mostly gone before they reach it. What is measured as melted water is not rain on the flames
export function eats(sim, m, f) {
  const w = sim.weather || {}, rain = Math.max({ drizzle: 0.3, rain: 1.4, storm: 4, snow: 0.2 }[w.kind] || 0, w.kind === 'snow' ? 0.2 + 0.15 * (Number(w.rainMm) || 0) : Number(w.rainMm) || 0), wind = Number(w.windKmh) || 0, covered = f.x !== undefined && life.inShed({ x: f.x, z: f.z });
  const wet = covered ? 0 : rain * (!f.tree && ovenNear(m, f, 1.4) ? 0.2 : 1) * (f.tree ? 1 : 1 - keptOff(m, f)); return { wind, wet, rate: 1 + wind / 60 + wet * 0.35 };
}
export const glowHours = (f) => EMBERS_H * (f.wood === 'oak' ? 2.2 : f.wood === 'ash' ? 1.5 : 1);
// ---- its own life: it eats what it has, hates rain, and goes from flame to glow to ash ----
export function fireStep(sim, m, now, rnd = Math.random, keep = 400) {
  m = ontoFires(m); let fires = m.fires || [], events = m.events || [], out = m.out || [], hap = m.hap;
  const p = life.pose(sim, now), say = (label, text = null) => { events = [...events, { t: now, kind: 'fire', label, text }].slice(-keep); };
  let baking = m.baking || [], pack = m.pack || [], firings = m.firings || 0, lying = m.lying || [];
  if (!fires.length && !baking.length) return m;
  fires = fires.map((f) => { if (f.tree || f.state !== 'flames') return f; const b = burnsAgain({ out, lying }, f); out = b.m.out; lying = b.m.lying; return b.f; });
  fires = fires.flatMap((f) => {
    const dt = Math.min(1, (now - (f.last || now)) / H); { const b = stoneStep(f, dt, (sim.weather || {}).tempC ?? 10, rnd); f = b.f; if (b.bang && near(f, p) < 12) say(b.bang.label, b.bang.text); } const { wind, wet, rate } = eats(sim, m, f), seen = !p.sleeping && near(f, p) < 6;
    if (f.state === 'flames') {
      const kiln = Math.max(0, ...(m.creations || []).filter((c) => OVEN.test(c.name || '') && near(c, f) < 2.2).map(ovenHot)), ring = f.ring || ((m.creations || []).some((c) => /\b(hearth|fire ?pit|ring|circle)\b/i.test(c.name || '') && near(c, f) < 1.8) ? 3 : 0);
      const fuel = f.fuel - dt * rate, coalFuel = Math.max(0, coalIn(f) * Math.max(0, fuel) / Math.max(0.001, f.fuel)), hot = Math.round(310 + Math.min(7, Math.max(0, fuel)) * 62 + ({ oak: 80, ash: 70, yew: 60, pine: 60, birch: 50, hazel: 30, beech: 90 }[f.wood] || 0) + ring * 17 + kiln + coalHeat({ ...f, coalFuel, fuel }) + (f.blown > now ? 110 : 0) + (f.flare > now ? 140 : 0) + Math.min(60, wind * 2) - wet * 60);
      if (wet >= 1 && fuel < 1.2 && rnd() < dt * wet * 0.8) { if (seen) say('watched the rain put the fire out', 'It hissed and shrank, and then there was only steam and black ends.'); const at = Math.max(0, fuel); return [{ ...f, state: 'out', outAt: now, fuel: 0, unburnt: r2(at * 0.6), leave: leavings({ ...f, fuel: at * 0.4 }, 'wet'), last: now }]; }
      const spent = Math.max(0,Math.min(f.fuel,dt*rate)), burnt = Math.round(((f.burnt || 0) + spent) * 1000) / 1000, charMade = (f.charMade ?? f.burnt ?? 0) + spent * fireProfile(f).yield;
      if (fuel <= 0) { if (seen) say('saw the flames go down to a red glow'); return [{ ...f, state: 'embers', fuel: 0, coalFuel: 0, coal: undefined, burnt, charMade, emberUntil: now + glowHours(f) * H, hot: 300, last: now }]; }
      return [{ ...f, fuel: Math.round(fuel * 1000) / 1000, coalFuel, coal: undefined, burnt, charMade, hot, last: now }];
    }
    if (f.state === 'embers') { const rained = !f.buried && now <= f.emberUntil && wet >= 1 && rnd() < dt * (f.banked ? 0.5 : 1.5); if (now > f.emberUntil || rained) { if (seen && !f.buried) say('found the last of the fire gone grey and cold');
      if (!f.tree) return [{ ...f, state: 'out', outAt: now, last: now, fuel: 0, buried: undefined, banked: undefined, leave: f.leave || leavings(f, rained ? 'wet' : 'out', rained ? Math.max(0, Math.min(1, (f.emberUntil - now) / H / glowHours(f))) : 0) }];
      // under a tree that burned: black wood, and the clay at its root baked through
      if (hap && f.tree) { lying = [...lying, { id: `w${hap.n}`, of: 'charcoal', name: 'some pieces of charcoal', note: 'Black, very light, and shaped like the wood it was. It squeaks, and comes off on everything.', x: r2(f.x + 0.9), z: r2(f.z + 0.5), place: 'fire', at: now, uses: 0, goneAt: now + 300 * H, wet: 6 }, { id: `w${hap.n + 1}`, of: 'bakedclay', name: 'a lump of clay baked hard', note: 'Reddish, and as hard as stone, in the very shape the soft ground had. It rings a little when it is tapped. It was lying at the foot of the burnt tree.', fired: true, x: r2(f.x - 0.8), z: r2(f.z + 0.7), place: 'fire', at: now, uses: 0, goneAt: now + 2000 * H, wet: 3 }, { id: `w${hap.n + 2}`, of: 'roast', name: 'some split nuts, browned by the fire', note: 'They were lying in the warm ash under the burnt tree. The shells have burst, and what is inside is golden, and smells so good that his mouth filled with water.', cooked: true, x: r2(f.x + 0.2), z: r2(f.z + 1), place: 'fire', at: now, uses: 0, goneAt: now + 90 * H, wet: 10 }]; hap = { ...hap, n: hap.n + 3 }; }
      return [{ ...f, state: 'out', outAt: now, last: now }]; } return [{ ...f, last: now }]; }
    return now - f.outAt < (f.tree ? 20 : 9) * 24 * H ? [f] : [];
  });
  fires = fires.map((f) => { const c = cooled(f, now); if (c.left.length) out = [...out, ...c.left]; return c.f; }); // and what it stood on
  // what is left when it is cold lies there, once. And he sees how it stands, when he is by it
  fires = fires.map((f) => { if (f.state !== 'out' || !f.leave) return f; if (!hap) return { ...f, leave: undefined }; const o = lieThere({ hap, lying }, f, f.leave, now), had = o.lying !== lying; hap = o.hap; lying = o.lying; return { ...f, leave: undefined, unburnt: 0, ...(had ? { had } : {}) }; });
  let saw = m; if (!p.sleeping) fires = fires.map((f) => { if (near(f, p) >= 5) return f; const l = lookAt(saw, f, now); saw = l.m; if (l.event) events = [...events, l.event].slice(-keep); return l.f; });
  fires = tidied({ out, lying, baking }, fires, now);
  // what he has put in to bake
  baking = baking.flatMap((b) => {
    const f = fires.find((x) => x.id === b.fire), top = Math.max(b.hot, f && f.state === 'flames' ? f.hot : 0), hours = b.hours || 0, dt = Math.min(1, (now - (b.last || b.at)) / H), h2 = f && f.state === 'flames' && (b.heat ? heatNear(b, f.hot) : f.hot >= 600) ? hours + dt : hours;
    const sealed = b.heat === 'tar' || b.heat === 'oil'; if (sealed) { const h3 = f && alight(f) && (f.state !== 'flames' || f.hot >= 330) ? hours + dt : hours; if (f && alight(f) && h3 < 0.55) return [{ ...b, hot: Math.max(top, f.state === 'embers' ? 340 : 0), hours: Math.round(h3 * 1000) / 1000, last: now }];
      const at = f || { x: 0, z: 0 }, r = rakedOut(b, h3, Math.max(top, 340 * (h3 >= 0.5))), all = [r.pot, ...r.also].map((x, k) => ({ ...x, id: `b${(b.at + k).toString(36)}`, at: now, uses: 0, made: true, x: r2(at.x - 0.5 - k * 0.35), z: r2(at.z + 0.35 + k * 0.2), y: 0, place: 'fire', at2: 'in the ash of your fire', leftAt: now, seen: { key: 'ash', text: 'lying in the ash', at: now } }));
      out = [...out, ...all]; if (near(at, p) < 8 && !p.sleeping) say(`raked ${r.pot.name} out of the ash${r.also.length ? `, and there was ${r.also.map((x) => x.name).join(' and ')} in it` : ''}`, r.also.length ? r.also[0].note : r.pot.note); return []; }
    if (f && f.state === 'flames' && !(b.heat === 'cooked' && h2 >= 0.2)) return [{ ...b, hot: top, hours: Math.round(h2 * 1000) / 1000, last: now }];
    if (f && f.state === 'embers' && b.heat !== 'cooked' && now - b.at < 12 * H && now < f.emberUntil - 0.6 * H) return [{ ...b, last: now }];
    const n = plain(b.item.name).replace(/\b(soft|wet|damp|dried|dry|raw)\s+/gi, ''), good = h2 >= 1.2, half = !good && (h2 > 0.3 || top >= 480), ends = b.heat ? outcome({ ...b, hot: top, hours: h2 }) : null, base = { ...b.item, id: `b${b.at.toString(36)}`, at: now, uses: 0, wet: 3 };
    const it = b.heat ? (ends ? { id: `b${b.at.toString(36)}`, at: now, uses: 0, wet: ends.cooked ? 58 : 3, made: true, ...ends } : { ...base, note: `Smoked black by the fire and otherwise just as it was. ${b.item.note || ''}`.slice(0, 200) }) : good ? { ...base, name: `fired ${n}`, fired: true, marks: undefined, traits: ['hard', 'dry', 'rough'], note: 'It came out of the fire red-brown with black clouds on it. It rings when it is tapped, and water runs off it and does nothing.' } : half ? { ...base, name: `half-baked ${n}`, note: 'Redder outside and still grey in the middle. It sounds dull when it is tapped. A wet finger leaves a mark on it.' } : { ...base, note: `Smoked black by the fire and otherwise just as it was. ${b.item.note || ''}`.slice(0, 200) };
    if (good && !b.heat) firings += 1; const at = f || { x: 0, z: 0 };
    out = [...out, { ...it, x: r2(at.x - 0.5), z: r2(at.z + 0.35), y: 0, place: 'fire', at2: 'in the ash of your fire', leftAt: now, seen: { key: 'ash', text: 'lying in the ash', at: now } }];
    if (near(at, p) < 8 && !p.sleeping) say(`saw ${it.name} lying in the ash`, it.note); return [];
  });
  return { ...saw, fires, events, out, baking, firings, lying, pack, ...(hap ? { hap } : {}) };
}
export function fireLines(sim, m, now) {
  const p = life.pose(sim, now), out = []; if (p.sleeping) return out; const FR = (f) => (f.tree ? 'the tree the sky struck' : `your fire near ${life.PLACES[placeOf(f)].name}`);
  for (const f of m.fires || []) { const d = near(f, p), here = d < 5;
    if (f.state === 'flames' && d < 16) out.push(here ? `${f.tree ? 'The tree the sky struck is burning slowly from inside' : `Your fire ${!f.tree && life.inHome(p) && !life.inHome(f) ? 'just outside your door ' : ''}is burning ${f.fuel > 4 ? 'high and hot' : f.fuel > 1 ? 'well' : 'low, in small flames, with not much left to burn'}`}. It is light and warm close to it.` : `You can see the light and the smoke of ${FR(f)}.`);
    else if (f.buried && here) out.push(coveredHeat(f, now) > 0.3 ? 'The heap of earth over your fire is dark and a little warm on top. You can see nothing of what is under it.' : 'The heap of earth over your fire is dark and nearly cold. You can see nothing of what is under it.');
    else if (f.banked && f.state === 'embers' && here) out.push('Your fire is grey all over, and gives no light. A hand held over it is warm.');
    else if (f.state === 'embers' && here) out.push(`${f.tree ? 'The struck tree' : 'Your fire'} is down to a red glow with grey over it. It is still hot.`);
    else if (f.state === 'out' && here && now - f.outAt < 4 * 24 * H) out.push(f.bare ? 'The stones stand round the place where your fire was, and there is nothing inside them.' : onlyAsh(m, f) ? 'Where your fire was there is only grey ash now, and it is cold.' : `The place where ${f.tree ? 'the tree burned' : 'your fire was'} is black and cold.`); }
  if ((m.fires || []).some((f) => !f.tree && near(f, p) < 16 && (alight(f) || f.buried)) || (m.pack || []).some(isWood)) out.push(...sawLines(m, WOOD, LOOK, now));
  for (const b of m.baking || []) if ((m.fires || []).some((f) => f.id === b.fire && near(f, p) < 6)) out.push(`${b.item.name} is still in the fire, somewhere in the red.`);
  for (const i of m.pack || []) if (i.ember > now) out.push(`${i.name} (${i.id}) is still glowing at one end.`);
  // where he has had fires, for as long as the ground there is black
  { const old = (m.fires || []).filter((f) => !f.tree && f.state === 'out' && !f.bare && !onlyAsh(m, f) && near(f, p) >= 5 && now - f.outAt < 14 * 24 * H && life.ashore(f) === life.ashore(p)).map((f) => `near ${life.PLACES[placeOf(f)].name}`), l = [...new Set(old)]; if (l.length) out.push(`The ground is still black where ${l.length > 1 || old.length > 1 ? 'fires of yours were' : 'a fire of yours was'}: ${l.join(', ')}.`); }
  if (m.fireEver && !lit(m)) { const buriedHere = (m.fires || []).some(f => f.buried && near(f, p) < 5); out.push(buriedHere ? 'Your fire is under the earth; there is no exposed flame or glow now.' : 'You have had fire before, and there is none now.', ...flameLines(m), ...backLines(sim, m, now)); }
  if (!lit(m)) {
    out.push(...goesSoFar(m));
    // Only remind him about a tool he has actually used to turn wood. Moisture
    // in the bow is not moisture at the friction surface or in the tinder.
    const bow = (m.pack || []).find(i => /\b(?:strung|fire) bow\b/i.test(i.name || '') && !/\bbroken\b/i.test(i.name));
    if (bow && wetOf(bow) >= 25 && (m.tries || []).some(t => /\bbow\b/i.test(t.intent || '') && /\b(?:spin|twirl|drill|rub)\w*\b/i.test(t.intent || '') && /\b(?:warm|smok|glow|turn|dust)\w*\b/i.test(t.what || ''))) {
      out.push(`Your ${plain(bow.name)} (${bow.id}) is ${conditionOf(bow).text}. In your earlier goes the bow turned the wood; the rubbing wood and what catches the glow have their own wetness, separate from the bow. How dry the bow is does not in itself tell you whether those other things will work.`);
    }
  }
  return out;
}
export const placeOf = (f) => Object.keys(life.PLACES).filter((id) => !life.PLACES[id].wild && !['cafe', 'nook'].includes(id)).sort((a, b) => near(life.PLACES[a], f) - near(life.PLACES[b], f))[0];
export const firesPublic = (m) => (m.fires || []).map((f) => { const t = f.tree && treeById(f.tree); return { id: f.id, x: f.x, z: f.z, state: f.state, fuel: (f.fuel || 0) + (f.state === 'flames' && f.flare > (f.last || 0) ? 4 : 0), ring: f.ring || 0, ...(f.state === 'flames' && coalIn(f) > 0 ? { coalFuel: coalIn(f) } : {}), ...(f.state !== 'out' ? { combustion: fireProfile(f) } : {}), ...(f.state === 'out' && f.unburnt > 0 ? { wood: true } : {}), ...(f.bare || onlyAsh(m, f) ? { bare: true } : {}), ...(f.buried ? { over: 'earth' } : f.banked && f.state === 'embers' ? { over: 'ash' } : {}), ...(f.tint ? { tint: f.tint } : {}), ...(t ? { tree: f.tree } : {}), bake: (m.baking || []).some((b) => b.fire === f.id) }; });
// ---- a real storm overhead ----
export function stormStep(sim, m, now, trees, rnd = Math.random, keep = 400) {
  const w = m.weather || {}; if (w.kind !== 'storm') return { sim, m: m.stormAt ? { ...m, stormAt: null } : m };
  const dt = Math.min(0.5, (now - (m.stormAt || now)) / H), p = life.pose(sim, now); let out = { ...m, stormAt: now }, s = sim; const say = (label, text) => { out = { ...out, events: [...(out.events || []), { t: now, kind: 'weather', label, text }].slice(-keep) }; };
  if (!m.stormAt || rnd() < dt * 2.2) { const loud = rnd(); out.thunder = { at: now, loud: r2(loud) }; if (!p.sleeping) { say(loud > 0.6 ? 'the sky went white and then broke, right overhead' : 'heard thunder roll across the island', loud > 0.6 ? 'He felt it in his belly before he heard it.' : null); s = { ...s, needs: { ...s.needs, comfort: Math.max(24, s.needs.comfort - (loud > 0.6 ? 9 : 4)) } };
    if (loud > 0.6 && !life.inHome(p) && !(s.queue || []).some((q) => q.hold)) s = { ...s, queue: [{ a: 'go', place: 'burrow' }, { a: 'wait', minutes: 6 }, ...(s.queue || [])].slice(0, 8) }; } }
  // now and then it finds the tallest thing about
  if (rnd() < dt * 0.35 && now - (m.boltAt || 0) > 5 * H) { const l = trees.filter((t) => t.kind !== 'hazel' && !(m.trees || {})[t.id]).sort((a, b) => (b.y + b.tall) - (a.y + a.tall)).slice(0, 14), t = l[Math.floor(rnd() * l.length)]; if (t) {
    out = { ...out, boltAt: now, bolt: { at: now, x: t.x, z: t.z }, trees: { ...(out.trees || {}), [t.id]: { struck: now } }, fires: [...(out.fires || []), { id: `f${(m.fireN || 0) + 1}`, tree: t.id, x: t.x, z: t.z, at: now, state: 'flames', fuel: r2(2.5 + rnd() * 3), hot: 500, last: now, wood: t.kind }].slice(-3), fireN: (m.fireN || 0) + 1 };
    if (!p.sleeping && near(t, p) < 26) say('the sky came down and hit a tree', 'One white line, and a crack that made him flat on the ground. Now there is a red light inside the trunk, and smoke, and a smell he does not know.'); } }
  return { sim: s, m: out };
}
