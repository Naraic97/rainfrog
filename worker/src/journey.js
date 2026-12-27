// His whole way so far, joined up for the people who watch: what he is into, what he is good at, what he has made, what comes after it and what is missing.
// He is never shown any of it. That is why it is worked out here and not in docs/, whose files he can read: what is still open to him is not to reach him that way.
import { wayOf } from './spinning.js';
import { deed } from './deed.js';
import { craftsPublic, madeByHim } from './crafts.js';
import { stems } from './remember.js';
import * as life from '../../docs/life.js';
import { TREES } from '../../docs/trees.js';
const H = 3600_000, w = (s) => new RegExp(`\\b(?:${s})\\b`, 'i'), clip = (t, n) => { t = String(t || '').trim(); return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '').replace(/[,;:.]+$/, '')}…` : t; };
const plain = (n) => String(n || '').replace(/^(?:a|an|the|some)\s+/i, '');
// Each path: its crafts, in the order they come one after another, the words that tell his interests and skills belong to it (the first path that fits has them), and what of his making shows on it
const PATHS = [
  { id: 'fibres', title: 'Fibres and skins', of: 'skin knot cord thread weave basket backframe net needle pouch hemp cloth tan felt', like: 'vines?|fib(?:re|er)s?|knots?|lashing|cords?|ropes?|weaving|baskets?|rawhide|hides?|skins?|leather|thread|cloth|felt|retting', not: 'flint', made: 'cord|rope|knot|lashed|woven|basket|mat|net|skin|rawhide|cloth|thread|leather|felt', act: /\b(?:twist|braid|plait|knot|lash|weav|tie|bind|soak .*vine)\w*/i },
  { id: 'clay', title: 'Clay and earth', of: 'claypot fired temper brick daub kiln oven', like: 'clay|mud|pots?|pottery|kilns?|bricks?|ovens?', made: 'clay|pot|brick|oven|kiln|daub|tile', act: /\b(?:clay|mud|daub|brick)\w*/i },
  { id: 'sound', title: 'Sound and music', of: 'music skindrum shaker rasp potdrum blown strings scale tune heart listener', like: 'drums?|drips?|drops?|ripples?|sounds?|tuning|bells?|music|soul|songs?|singing|chimes?|flutes?|whistles?|instruments?|radio', not: 'rain ?frogs?|calls?|squeak', made: 'drum|chime|whistle|flute|rattle|pipe|shaker|bell|horn', act: /\b(?:drum|ring|tap|tune|blow|whistl)\w*/i },
  { id: 'stone', title: 'Stone', of: 'flake haft wall spear grind axe', like: 'flints?|stone walls?|knapping|stones? tools?|spears?|axes?', made: 'flint|flake|blade|stone|cairn|spear|axe|knife', act: /\b(?:flint|knap|flake|grind|sharpen)\w*/i },
  { id: 'marks', title: 'Marks and colour', of: 'picture paint papyrus tally program', like: 'paint\\w*|colou?rs?|ochre|dyes?|ink|drawing|pictures?|writing|paper|papyrus|counting|numbers|programs?', made: 'paint|ochre|dye|ink|papyrus|paper', act: /\b(?:draw|paint|colou?r|dark mark|leaves? a mark|smear)\w*/i },
  { id: 'fire', title: 'Fire and metal', of: 'shave ember drill keep carryfire cook charcoal lamp lime glass ore forge mtool', like: 'fire|charcoal|embers?|smoke|cooking|glass|lamps?|metal|ore|smelting|iron|copper', made: 'shavings|split sticks|charcoal|torch|lamp|lantern|cooked|roasted|smoked|glass|metal|hearth', act: /\b(?:fire|spark|ember|flame|smok|cook|roast|burn)\w*/i },
  { id: 'wood', title: 'Wood and bark', of: 'carve joint bow arrow tipped fell bark resin glue tar tarred oil raft', like: 'wood|bark|trees?|carving|bows?|arrows?|rafts?|boats?|resin|tar|pitch', made: 'pegs?|wooden|carved|sticks lashed|bark|bow|arrow|raft|glue|pitch|tar|frame', act: /\b(?:carv|whittl|shave|peg|bark|resin|bow|arrow|raft)\w*/i },
  { id: 'food', title: 'Food, growing and brewing', of: 'plant harvest garden blackmud store fish trap mushrooms salt cure tea ferment wine malt beer hops vinegar', like: 'seeds?|sprouts?|plants?|garden\\w*|compost\\w*|mushrooms?|berr(?:y|ies)|food|fish\\w*|salt|brewing|wine|beer|hemp|cannabis', made: 'cutting|plants?|seedling|dried berries|trap|creel|wine|beer|salted', act: /\b(?:plant|sow|seed|dig|salt|brew|trap)\w*/i },
  { id: 'home', title: 'Home', of: 'seat bed house thatch door', like: 'shelters?|houses?|homes?|beds?|doors?|roofs?|nests?|thatch\\w*', made: 'bed|shelter|roof|door|bench|stool|table|shelf|screen', act: /\b(?:shelter|roof|bed|door|warm|chill)\b/i },
  { id: 'water', title: 'Water and machines', of: 'carry channel dam lever wheel turning balance', like: 'water|streams?|channels?|dams?|wheels?|levers?|machines?|scales', made: 'dam|wheel|channel|lever|scales', act: /\b(?:channel|dam|lever|wheel|roller)\w*/i },
];
// What each craft waits on. after: crafts that must come first; eased: ones that make it far easier; from: things he must have; idea: what is left when he has all of that
const N = (idea, o = {}) => ({ idea, after: [], eased: [], from: [], ...o }), HOT = { after: ['keep'] };
const NEED = {
  skin: N('stretching or scraping a hide', { from: [['rawhide|hide|skin', 'a skin']] }), knot: N('tying two ends so that they hold', { from: [['vines?|cord|string|strips?', 'something long and bendy']] }),
  cord: N('twisting strips of plant together', { from: [['vines?|fibres?|nettles?|hemp stalks?|bast', 'long tough strips of plant']] }), weave: N('crossing strips over and under', { from: [['reeds?|vines?|grass|withies', 'reeds or vines']] }),
  basket: N('fresh or soaked shoots, plenty of them, going in and out and up at the sides', { after: ['weave'], from: [['reeds?|vines?|grass|withies|willow|rods', 'reeds, vines or willow shoots']] }), backframe: N('straight sticks tied where they cross, with loops for his arms', { after: ['cord', 'knot'], from: [['sticks?|rods?|branch\\w*', 'some straight sticks']] }),
  net: N('knotting cord into loops', { after: ['cord', 'knot'] }), needle: N('a point with a hole in it, and something to pull through', { after: ['cord'], from: [['bones?|thorns?', 'a bone or a thorn']] }), hemp: N('stripping the stalks and spinning them', { from: [['hemp (?:stalks?|stems?|plant)|nettles?', 'hemp or nettles, grown or found']] }),
  cloth: N('weaving with thread', { after: ['hemp', 'weave'] }), tan: N('leaving a skin for some days in water gone brown with oak bark', { after: ['skin'], from: [['bark', 'bark from an oak']] }), felt: N('rubbing wet wool or fur until it mats, or beating out the brown inside of a hoof fungus while it is wet', { from: [['wool|fleece|fur|grey hoof|felt', 'wool, fur or a hoof fungus']] }),
  claypot: N('pinching wet clay into a shape'), fired: N('leaving dry clay in the fire', HOT), temper: N('mixing cut grass into mud'), brick: N('letting blocks of mud and grass dry'), daub: N('pressing mud over a frame of sticks', { eased: ['temper', 'weave'] }), kiln: N('shutting the fire in with the pots', { after: ['fired'], eased: ['brick', 'daub'] }), oven: N('a mud dome with a fire inside it', { after: ['keep', 'temper'] }),
  music: N('something that sounds when it is struck or blown'), skindrum: N('a wet skin drawn over something hollow, tied tight and left to dry', { from: [['rawhide|hide|skin', 'a skin']] }), shaker: N('something loose shut up in something hollow, or two hard things knocked together'), rasp: N('a row of notches cut in a stick', { after: ['flake'] }), potdrum: N('a hollow pot with a second hole in its side', { eased: ['fired'] }), blown: N('a hollow stem or shell, blown across the end', { eased: ['flake'] }), strings: N('a string drawn tight on a bent stick', { after: ['cord'] }),
  scale: N('the same thing in different sizes, side by side'), tune: N('sounds in an order he chooses, and keeps', { after: ['music'] }), heart: N('playing the same tune again and again', { after: ['tune'] }), listener: N('playing when Quill is close by', { after: ['music'] }),
  flake: N('striking flint at its edge', { from: [['flint', 'flint']] }), wall: N('piling flat stones so that they hold'), haft: N('binding a flake to a stick', { eased: ['glue', 'tar'], after: ['flake'], from: [['vines?|cord|strips?|resin|pitch', 'something to bind it with']] }), spear: N('a flint tip on a long shaft', { after: ['haft'], eased: ['glue', 'tar'] }), grind: N('rubbing one stone on another with water and grit'), axe: N('a heavy stone edge bound to a handle', { after: ['haft'] }),
  picture: N('something that leaves a mark'), paint: N('grinding coloured earth or berries', { from: [['ochre|red earth|berr(?:y|ies)|charcoal', 'coloured earth, berries or charcoal']] }), papyrus: N('laying strips of reed crosswise and pressing them'), tally: N('a mark for each thing counted'), program: N('telling the slate to go on by itself', { after: ['tally'] }),
  shave: N('scraping dry wood with an edge', { after: ['flake'] }), ember: N('spinning one dry stick hard on another until the dust glows', { eased: ['cord'], from: [['shavings|split sticks|small dry sticks|tinder|felty lump|dry grass|nest', 'something dry and fine to catch']] }), drill: N('a bow to spin the stick', { after: ['cord'] }), keep: N('feeding it, and a ring of stones', { after: ['ember'] }),
  carryfire: N('a glowing end, held in something', HOT), cook: N('food put by the fire', HOT), charcoal: N('burning wood with little air', HOT), lamp: N('something that burns slowly, on the end of a stick', HOT), lime: N('leaving pale stone in a very hot fire', { after: ['charcoal'] }), glass: N('sand and ash in a very hot fire', { after: ['kiln', 'charcoal'] }), ore: N('green or rusty stone in a kiln of charcoal', { after: ['kiln', 'charcoal'] }), forge: N('beating it while it glows', { after: ['ore'] }), mtool: N('an edge beaten thin', { after: ['forge'] }),
  carve: N('cutting dry wood with an edge', { after: ['flake'] }), joint: N('binding or slotting two pieces together'), bow: N('a springy stick and a string', { after: ['cord'] }), arrow: N('a straight stick with a feather on it', { eased: ['bow'], from: [['feathers?', 'a feather']] }), fell: N('cutting round the trunk', { after: ['axe'] }), bark: N('folding a wide sheet of bark', { from: [['bark', 'bark']] }), resin: N('a pine whose bark is cracked', { }), tar: N('resinous wood shut in a fired pot, with fire round it', { after: ['keep', 'fired'] }), tarred: N('warm tar smeared on', { after: ['tar'] }), oil: N('resin heated in a pot with something laid over it', { after: ['keep', 'fired'], from: [['resin|sap', 'resin']] }), tipped: N('a flint chip bound or stuck to the end', { after: ['arrow', 'flake'], eased: ['glue', 'cord'] }), glue: N('warming resin until it runs', { after: ['keep'], from: [['resin|sap', 'resin']] }), raft: N('lashing big wood side by side', { after: ['cord'], eased: ['tarred', 'fell'] }),
  plant: N('putting something in wet ground'), harvest: N('time, and something he can use when it is grown', { after: ['plant'] }), garden: N('more than one kind, in one place', { after: ['plant'] }), blackmud: N('mud from the bottom of still water, worked into the ground'), store: N('drying food and keeping mice from it'), fish: N('something better than his hands to catch it with'), trap: N('a basket that lets things in and not out', { after: ['weave'] }), mushrooms: N('tasting a little, carefully'), salt: N('drying out sea water', { from: [['sea water', 'sea water']] }), cure: N('packing food in salt', { after: ['salt'] }),
  tea: N('soft leaves, needles or flowers in a pot of water, close by the fire', { after: ['keep'], from: [['nettles?|nettle tops|needles|hanging flowers', 'nettle tops, pine needles, or lime flowers in summer']] }), pouch: N('two edges of something soft, a point and a thread', { after: ['thread'], from: [['leather|rawhide|hide|bark|cloth', 'something soft and wide']] }), thread: N('fine strands twisted round each other', { from: [['vines?|fibres?|nettles?|hemp stalks?|bast|bark|fur|cord', 'something with long strands in it']] }),
  ferment: N('sweet fruit left wet in a pot'), wine: N('a lot of fruit, and patience', { after: ['ferment'] }), malt: N('wet grain left to sprout', { from: [['grain|barley|wheat|oats', 'grain']] }), beer: N('sprouted grain in warm water', { after: ['malt', 'keep'] }), hops: N('bitter herbs in the brew', { after: ['beer'] }), vinegar: N('leaving a brew open too long', { after: ['ferment'] }),
  seat: N('something flat at the right height'), bed: N('something soft and dry, piled where he sleeps'), house: N('a frame and something to cover it', { eased: ['daub', 'weave'] }), door: N('something to hang across the way in', { eased: ['weave'] }),
  thatch: N('reeds tied in bundles, each row lying over the one below', { after: ['house', 'cord'], from: [['reeds?|straw', 'reeds']] }),
  carry: N('a pot that does not go soft when it is wet', { after: ['fired'], eased: ['tarred'] }), channel: N('digging a way for the stream'), dam: N('stones and mud across the stream'), lever: N('a long stick under a heavy stone, or sticks to roll it on'), wheel: N('something round on a stick', { after: ['axe'] }), turning: N('paddles where the stream runs', { after: ['wheel'] }), balance: N('a stick hung by its middle', { after: ['cord'] }),
};
// What each path is made out of: what it is, how it can be told that he has some, where it lies, and what it is good for there. Trees are looked up where they stand
const USE = {
  fibres: [['vines', 'vines?', 'wood'], ['reeds', 'reeds?', 'pond marsh lake'], ['nettles, for thread', 'nettles?', 'log'], ['willow shoots, for weaving', 'willow', '*willow'], ['a skin', 'rawhide|hide|skin', ''], ['strips of bark', 'bark', '*willow *birch']],
  clay: [['clay', 'clay', 'pond stream marsh lake'], ['mud', 'mud', 'marsh shallows pond stream puddle springs'], ['termite earth, which dries hard without cracking', 'tower mud', 'mounds'], ['grass, to stop it cracking', 'grass|straw', 'hill marsh'], ['hazel rods, for a wall to daub', 'hazel', '*hazel']],
  sound: [['a skin, for a drum', 'rawhide|hide|skin', ''], ['shells', 'shells?', 'shore sands blackshore'], ['ringing slate', 'slate', 'ridge'], ['hollow reeds', 'reeds?', 'pond marsh'], ['hollow canes and dry gourds', 'cane|bamboo|gourd', 'grove'], ['small stones or seeds, to rattle', 'pebbles?|seeds?', 'hill stream']],
  stone: [['flint', 'flint', 'shore ridge stream'], ['hard round stones, to strike with', 'cobble|pebble|round stone', 'stream workshop'], ['slate', 'slate', 'ridge'], ['pine resin or tar, to hold an edge on', 'resin|tar|pitch', '*pine'], ['ash wood, for a handle', '\\bash\\b(?! ?heap)', '*ash'], ['black glass, sharper than flint', 'black glass|obsidian', 'blackshore vents']],
  marks: [['charcoal', 'charcoal', ''], ['red earth and chalk', 'ochre|red earth|chalk', 'ridge'], ['berries', 'berr(?:y|ies)', 'berrybush'], ['reeds, for paper', 'reeds?', 'pond marsh'], ['yellow, red and white mud', 'coloured mud|yellow mud|red mud', 'springs']],
  fire: [['dry fine stuff to catch', 'shavings|tinder|dry grass|split sticks', 'hill workshop'], ['birch bark, which lights damp', 'birch', '*birch'], ['pine resin, which flares', 'resin|sap', '*pine'], ['heavy yellow cubes that spark', 'yellow cubes?|pyrite', 'ridge'], ['heavy black sand, for iron', 'black sand', 'stream'], ['green-crusted stones, for copper', 'green (?:crust|stone)', 'vents'], ['sulphur, which burns blue', 'yellow crystals?|yellow crust|sulphur', 'vents'], ['saltpetre, which makes a fire flare', 'cave crust|saltpet(?:re|er)', 'hollow']],
  wood: [['hazel, bendy and straight', 'hazel', '*hazel'], ['yew, for a bow', 'yew', '*yew'], ['ash, tough and springy', '\\bash wood', '*ash'], ['pine, for resin and tar', 'pine', '*pine'], ['birch, for bark', 'birch', '*birch'], ['oak, hard and heavy', 'oak', '*oak']],
  food: [['berries', 'berr(?:y|ies)', 'berrybush'], ['fish', 'fish|shrimps?|crab', 'pond shore'], ['black mud, to feed the ground', 'black mud', 'marsh pond'], ['sea water, for salt', 'sea water', 'shore sands'], ['mushrooms', 'mushrooms?|fungus', 'wood'], ['termites', '(?!)', 'mounds'], ['termite earth, to feed the ground', 'tower mud', 'mounds']],
  home: [['dead leaves and moss, for a bed', 'leaves|moss', 'wood marsh'], ['reeds, for a roof', 'reeds?', 'pond marsh'], ['hazel rods, for a frame', 'hazel', '*hazel'], ['mud, for walls', 'mud', 'marsh pond stream'], ['flat stones', 'flat stones?|slate', 'hill ridge']],
  water: [['running water', '(?!)', 'stream'], ['logs and thick sticks', 'logs?|thick stick', 'wood'], ['stones and mud, for a dam', 'mud', 'stream marsh'], ['tar, to keep water out', 'tar', '*pine']],
};
// What lies in each place, in a few words, and which paths it would serve
const HAS = {
  heath: ['heather, dry and springy', 'small dark berries', 'peat', 'a dry hollow under a leaning stone'], lake: ['sweet water', 'round stones', 'clay', 'reeds', 'small silver fish', 'grubs that live in tubes of sand', 'a dry place among old roots'],
  sands: ['fine pale sand', 'cockles', 'shells', 'sea water', 'seaweed', 'stiff grass', 'a rock pool, when the sea is out', 'whatever the sea brings in'], shore: ['flint', 'sea water', 'shells', 'driftwood', 'seaweed', 'stone full of old shells'], wood: ['resin', 'loose bark', 'dead leaves', 'pine cones', 'fallen branches', 'mushrooms', 'beetles in the leaves'], marsh: ['mud', 'soft grey clay', 'tall reeds', 'peat', 'moss'], stream: ['round hard stones', 'clay', 'easy earth to dig', 'cress', 'heavy black sand', 'a brown flint now and then'], ridge: ['flint', 'chalk', 'red earth', 'slate', 'quartz', 'heavy yellow cubes that spark'],
  blackshore: ['black glass', 'pumice that floats', 'black sand', 'driftwood', 'small dark crabs'], grove: ['tall hollow canes', 'dry gourds', 'orange fruit', 'a cold spring', 'shy lizards'], springs: ['pools hot enough to cook in', 'yellow, red and white mud'], vents: ['sulphur, in yellow crystals', 'green-crusted copper stones', 'hot steam', 'black glass'], hollow: ['saltpetre, a white fur on the driest wall', 'an old ring of stones', 'cold charcoal', 'rows of marks scratched by nobody he knows'],
  pond: ['clay', 'mud', 'small silver fish', 'reeds', 'snails'], hill: ['flat stones', 'grass', 'a long view'], puddle: ['a muddy rim', 'soaking'], berrybush: ['berries'], log: ['woodlice', 'grubs', 'snails', 'stinging nettles', 'broad dock leaves'], mounds: ['termites', 'an empty mound of hard red earth', 'dry grass'], antheap: ['ants', 'dry needles and twigs', 'ants with wings after rain on a mild day'], bugpatch: ['flies', 'beetles', 'crickets when it is warm'],
};
// What lies over the sea, on the heath and by the lake is a secret from the people who watch as well: what his paths are made from is not said to lie there until he has stood there himself
const secret = (sim, id) => { const p = life.PLACES[id] || {}; return !!(p.isle || p.west) && !life.knows(sim || {}, id); };
// the two places nearest to which that kind of tree stands
const MARKED = ['burrow', 'pond', 'hill', 'cafe', 'workshop', 'puddle', 'berrybush', 'bugpatch', 'log', 'wood', 'ridge', 'marsh', 'stream', 'shore', 'sands', 'heath', 'lake'], byTree = (kind) => MARKED.map((id) => [Math.min(999, ...TREES.filter((t) => t.kind === kind).map((t) => Math.hypot(t.x - life.PLACES[id].x, t.z - life.PLACES[id].z))), id]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((x) => x[1]);
const where = (words) => [...new Set(words.split(' ').filter(Boolean).flatMap((x) => (x[0] === '*' ? byTree(x.slice(1)) : [x])))];
export const ORDER = PATHS.flatMap((p) => p.of.split(' ')), needsOf = (id) => NEED[id];
const lying = 'sticks|reeds|grass|clay|mud|stones|leaves'; // always about
const things = (m) => [...(m.pack || []), ...(m.out || []).filter((i) => !i.gone), ...((m.workshop && m.workshop.items) || [])];
const madeThings = (m) => [...(m.creations || []).map((c) => ({ name: c.name || c.kind, at: c.madeAt || c.at || 0 })), ...things(m).filter(madeByHim).map((i) => ({ name: i.name, at: (i.src && i.src.at) || i.at || 0 }))];
const listed = (l) => (l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
const triedAt = (t) => (t && (t.at || t.t)) || 0;
// what stands between him and a craft just now
export function missing(id, done, held) {
  const n = NEED[id]; if (!n) return { ready: false, wait: [], text: '' };
  const wait = n.after.filter((a) => !done.has(a)), lack = n.from.filter(([re]) => !w(re).test(`${held} ${lying}`)).map(([, words]) => words), ease = n.eased.filter((a) => !done.has(a));
  return { ready: !wait.length && !lack.length, wait, lack, ease, idea: n.idea };
}
// ---- how a try came out. The words are the island's own, so only what plainly says that it did not work counts
const WRONG = /\b(?:would not|will not|did not (?:even )?(?:grow|hold|work|catch|ring|stay|take)|does not (?:hold|ring|stand|catch|stay)|no ring|only (?:gives )?a dull|gives only a dull|(?:skin|stems?|wood|sticks?|vines?|it|they) splits?|snapp?(?:s|ed)|broke|breaks|crumbl\w+|slipp?(?:s|ed)|falls? apart|fell apart|came apart|comes away|collaps\w+|nothing (?:happens|caught)|went out|(?:went|turned|was) grey|no smoke came)\b/i;
// every try that did not get him what he was after. Whoever settled it says so (got). For the ones kept from before that was said, it is read from the words: something went wrong, or he was after heat or fire and got none
const HEATWARD = /\b(?:rub\w*|drill\w*|spin\w*|twirl\w*|rotat\w*|spark\w*)\b[^.]*\b(?:stick|twig|peg|spindle|wood|hoof|hollow|notch|flint|cube)\w*|\b(?:fire|alight|ember|smoke)\b/i, CAUGHT = /\b(?:flame stood|caught|alight|took hold|smoked by itself|red point|burst)\b/i;
// sitting with a thing in his lap to get warm is no go at anything
const RESTS = /^(?:to |i will |try )*(?:warm\w* (?:my|his|up)|rest\w*|sit\w*)\b/i;
export const failed = (t) => { if (!t || (t.made || []).length || RESTS.test(t.intent || '')) return false; if (typeof t.got === 'boolean') return !t.got; return WRONG.test(t.what || '') || (HEATWARD.test(t.intent || '') && /\bwarm\w*|\bhot\b|\bnothing\b/i.test(t.what || '') && !CAUGHT.test(t.what || '')); };
const alike = (a, b) => { const x = stems(a), y = stems(b); let n = 0; for (const s of x) if (y.has(s)) n += 1; return n >= Math.max(3, Math.ceil(Math.min(x.size, y.size) * 0.55)); };
const tail = (s) => s.replace(/(?:[,;]?\s+(?:to|then|and|so|for|with|in|on|the|a|his))+(?=…?$)/i, '').replace(/[,;.\s]+(?=…?$)/, '');
const wanted = (t) => tail(clip(deed(t.intent).replace(/^(?:to|then|i will|i hope to)\s+/i, '').split(/,?\s*\b(?:to (?:see|hear|find)|and see|and listen|so i know|then pull)\b/i)[0].replace(/\bmy\b/g, 'his').replace(/[.;,]\s*I (?:mean|want|hope)$/, '').replace(/[,;.\s…]+$/, ''), 600));
const outcome = (t) => { const s = (String(t.what || '').match(/[^.!?]+[.!?]+/g) || [String(t.what || '')]).map((x) => x.trim()); return clip(s.find((x) => WRONG.test(x)) || s[0], 600); };
const NOUNISH = /^(?!(?:bring|string|swing|fling)\b)(?:the|a|an|his|two|some|\w{2,}ing)\b/i;
// ---- where he is stuck
export function stuck(m, now, watch = []) {
  const out = [], T = (m.tries || []).filter((t) => now - triedAt(t) < 12 * H), used = new Set();
  for (let i = T.length - 1; i >= 0; i -= 1) { if (used.has(i) || !failed(T[i])) continue; const like = T.map((t, k) => k).filter((k) => !used.has(k) && failed(T[k]) && (k === i || (alike(T[k].intent, T[i].intent) && wayOf(T[k].intent) === wayOf(T[i].intent)))); if (like.length < 2) continue; for (const k of like) used.add(k);
    out.push({ title: `Tried ${like.length} times, and it has not worked`, text: `${NOUNISH.test(wanted(T[i])) ? 'He tried' : 'He wants to'} ${wanted(T[i])}. ${outcome(T[i])}`, at: triedAt(T[i]) }); }
  const words = [[/^stuck:/, 'Keeps saying it, has not done it'], [/^refused:/, 'Keeps being turned away'], [/^idle$/, 'Has not used his hands'], [/^place:/, 'Keeps going back to one place'], [/^pack$/, 'His pack is full'], [/^hungry$/, 'He is starving']];
  for (const x of watch) { const t = words.find(([re]) => re.test(x.key || '')); if (t) out.push({ title: t[1], text: x.text }); }
  return out.slice(0, 4);
}
// ---- the paths
export function paths(m, now, sim = null) {
  const items = craftsPublic(m).flatMap((g) => g.items), by = new Map(items.map((i) => [i.id, i])), done = new Set(items.filter((i) => i.done).map((i) => i.id)), held = things(m).map((i) => i.name || '').join(' | '), made = madeThings(m).sort((a, b) => b.at - a.at), T = (m.tries || []).slice().reverse();
  const label = (id) => (by.get(id) || {}).label || id;
  return PATHS.map((p) => {
    const ids = p.of.split(' ').filter((id) => by.has(id)), open = ids.filter((id) => !done.has(id)), at = open.map((id) => [id, missing(id, done, held)]);
    const next = (at.find(([, x]) => x.ready) || at.sort((a, b) => a[1].wait.length + a[1].lack.length - b[1].wait.length - b[1].lack.length)[0] || [])[0] || null, x = next && missing(next, done, held);
    const last = T.find((t) => p.act.test(`${t.intent} ${(t.names || []).join(' ')}`)), busy = last && now - triedAt(last) < 12 * H, names = [...new Set(made.filter((i) => w(p.made).test(i.name)).map((i) => plain(i.name)))].slice(0, 5);
    const lack = !x ? '' : x.wait.length ? `First ${listed(x.wait.map(label))}.` : x.lack.length ? `He would have to find ${listed(x.lack)}.` : `Only the idea: ${x.idea}. He has all he needs for it.`;
    // what these steps do for other paths, and what other paths do for these
    const helps = []; for (const id of ids) for (const q of PATHS) if (q !== p) for (const o of q.of.split(' ')) if (by.has(o) && !done.has(o) && [...NEED[o].after, ...NEED[o].eased].includes(id)) helps.push({ is: done.has(id), what: label(id), to: label(o), path: q.title });
    const use = USE[p.id].filter(([, re, at2]) => { const l = where(at2); return !l.length || l.some((id) => !secret(sim, id)) || w(re).test(held); }).map(([what, re, at2]) => { const spots = where(at2).filter((id) => !secret(sim, id)), known = spots.filter((id) => life.PLACES[id] && life.knows(sim || {}, id)); return { what, has: w(re).test(held), where: (known.length ? known : spots.slice(0, 1)).slice(0, 2).map((id) => life.PLACES[id].name), known: !spots.length || known.length > 0 }; });
    const did = T.filter((t) => p.act.test(`${t.intent} ${(t.names || []).join(' ')}`));
    return { id: p.id, title: p.title, tried: { n: did.length, made: did.filter((t) => (t.made || []).length).length }, use, helps: helps.sort((a, b) => b.is - a.is).filter((h, i, l) => l.findIndex((x) => x.what === h.what && x.path === h.path) === i).slice(0, 5), like: p.like, not: p.not || null,
      steps: ids.map((id) => ({ label: label(id), is: done.has(id) ? 'done' : id === next ? 'next' : 'later', ...((by.get(id) || {}).by ? { by: by.get(id).by } : {}) })),
      made: p.id === 'marks' && (m.art || []).length ? [`${m.art.length} picture${m.art.length > 1 ? 's' : ''} on his wall`, ...names] : names,
      next: next ? label(next) : null, after: open.filter((id) => id !== next).slice(0, 3).map(label), missing: lack + (x && x.ready && x.ease.length ? ` It would be far easier with ${x.ease.map(label).join(', or ')}.` : ''),
      status: !open.length ? 'All found out' : busy ? 'Busy with it today' : !names.length && open.length === ids.length ? 'Not started' : x && x.ready ? 'Has all he needs' : x && x.wait.length ? `Waiting on ${label(x.wait[0])}` : 'Something to find first',
      tone: busy && open.length ? 'busy' : !open.length || (x && x.ready) ? 'ready' : 'wait' };
  });
}
// the one thing not yet found out that would open the next step on the most paths
export function keystone(m) {
  const items = craftsPublic(m).flatMap((g) => g.items), done = new Set(items.filter((i) => i.done).map((i) => i.id)), held = things(m).map((i) => i.name || '').join(' | '), pathOf = (id) => PATHS.find((p) => p.of.split(' ').includes(id));
  let best = null; for (const id of ORDER) { if (done.has(id)) continue; const x = missing(id, done, held); if (!x.ready || x.ease.length) continue;
    const helps = [...new Set([id, ...ORDER.filter((o) => !done.has(o) && [...NEED[o].after, ...NEED[o].eased].includes(id))].map((o) => pathOf(o).title))]; if (helps.length > 1 && (!best || helps.length > best.helps.length)) best = { label: (items.find((i) => i.id === id) || {}).label, helps }; }
  return best;
}
// ---- where he has been, what is there, and what he has not come to yet
const WAY = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
// A place he has not found yet is a name and nothing more, wherever it is: not what lies there, nor which way it is, nor that there is a sea to cross. The names come in order of the alphabet, so that they give nothing away
export function places(sim, m, now) {
  const been = new Set((sim && sim.found) || []), names = (sim && sim.names) || {}, came = Object.fromEntries((m.events || []).filter((e) => e.kind === 'found' && e.place).map((e) => [e.place, e.t]));
  const all = Object.entries(HAS).filter(([id]) => !life.PLACES[id].thing).map(([id, has]) => { const p = life.PLACES[id], serves = PATHS.filter((q) => USE[q.id].some(([, , at]) => at.split(' ').includes(id))).map((q) => q.title);
    if (p.wild && !been.has(id)) return { id, name: p.name, his: null, wild: true, been: false, has: [], serves: [] };
    return { id, name: p.name, his: names[id] || null, x: p.x, z: p.z, wild: !!p.wild, isle: !!p.isle, been: true, at: came[id] || null, way: p.isle ? 'over the sea' : `${WAY[Math.round(((Math.atan2(p.z, p.x) * 180) / Math.PI + 360) / 45) % 8]} of the middle`, has, serves }; });
  const wild = all.filter((p) => p.wild), list = [...all.filter((p) => p.been), ...all.filter((p) => !p.been).sort((a, b) => (a.name < b.name ? -1 : 1))];
  return { list, count: [wild.filter((p) => p.been).length, wild.length] };
}
// ---- the story: his firsts, what failed and what he found out. What happened before this was kept is written down from the copies of him
const D = (d, hm) => Date.parse(`2026-12-${d}T${hm}:00Z`);
export const PAST = [
  [18, '12:18', 'first', 'Woke on the island and set down three smooth stones.'], [18, '20:14', 'first', 'Made his first thing, the calls chime.'], [19, '12:04', 'first', 'Piled up the look-out cairn by the hill.'], [19, '14:29', 'first', 'Planted something by the shrine.'], [19, '23:13', 'first', 'Shaped the clay face, which set hard.'],
  [22, '15:07', 'first', 'Struck a sharp flake off his flint.'], [22, '17:10', 'failed', 'Struck it again and it broke into crumbs.'], [22, '17:23', 'first', 'Planted a willow cutting by the puddle.'],
  [23, '03:37', 'first', 'Drew on his burrow wall with charcoal.'], [23, '17:24', 'found', 'A vine knot tied round a heap of pebbles held when he pulled it.'], [23, '17:40', 'first', 'Shaved sticks into pegs with a flint flake.'], [23, '19:02', 'first', 'Lashed two sticks into a cross.'],
  [24, '03:55', 'first', 'Finished the wind screen across his burrow.'], [24, '10:06', 'failed', 'Rain had softened eleven clay things. He pushed them all back into one heap.'], [24, '12:28', 'found', 'Took a speaker apart and found a thin skin stretched inside, like a drum.'], [24, '13:10', 'first', 'Tied that skin over his clay pot and made a drum.'], [24, '13:54', 'failed', 'Tapped the pot with a stone to hear it ring. It only dented.'], [24, '14:17', 'found', 'Charcoal leaves dark marks on wet clay.'],
].map(([d, hm, kind, text]) => ({ at: D(d, hm), kind, text }));
export const PAST_TO = D(24, '14:22'), KEEP_STORY = 160;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function storyStep(sim, m, now) {
  // one who began after these days has a story of his own from the start
  const mine = (m.started || now) < D(19, '00:00'), from = m.storyAt || (mine ? PAST_TO : m.started || now), old = m.story || (mine ? PAST : []), fresh = [], add = (at, kind, text) => { if (at > from && at <= now) fresh.push({ at, kind, text: clip(text, 900) }); };
  const cr = m.crafted || {}; for (const i of craftsPublic(m).flatMap((g) => g.items)) if (i.done && cr[i.id] > from && (m.storyAt || cr[i.id] < now)) add(cr[i.id], 'first', `Found out ${i.label}${i.by ? `: ${plain(i.by)}` : ''}.`);
  // what failed, the same failure told once. Once, the tries still kept from before are gone through again, for those that were passed over
  const since = m.storyAll ? from : mine ? PAST_TO : m.started || 0;
  for (const t of m.tries || []) { const at = triedAt(t), text = clip(`${NOUNISH.test(wanted(t)) ? 'Tried' : 'Tried to'} ${wanted(t)}. ${outcome(t)}`, 900); if (at > since && at <= now && failed(t) && ![...old, ...fresh].some((s) => s.kind === 'failed' && Math.abs(at - s.at) < 12 * H && alike(s.text, `${wanted(t)} ${outcome(t)}`))) fresh.push({ at, kind: 'failed', text }); }
  for (const e of m.events || []) if (e.t > from) { if (e.kind === 'learned') add(e.t, /^took from /.test(e.label || '') ? 'read' : 'found', `${cap(e.label)}${e.text ? `: ${e.text}` : ''}`); else if (e.kind === 'found' && /^came to a place/.test(e.label || '')) add(e.t, 'first', `Came to a place he had never been before: ${e.text || ''}`); else if (e.kind === 'fire' && /^made fire/.test(e.label || '')) add(e.t, 'first', cap(e.label)); }
  for (const c of m.creations || []) if ((c.madeAt || 0) > from && c.kind !== 'plant') add(c.madeAt, 'made', `Made ${/^(?:a|an|the|his)\b/i.test(c.name || '') ? '' : 'the '}${c.name || c.kind}.`);
  for (const a of m.art || []) if ((a.at || 0) > from) add(a.at, 'made', `Drew “${a.title}”.`);
  if (!fresh.length && m.storyAll && m.storyAt && now - m.storyAt < 10 * 60_000) return m;
  return { ...m, storyAll: 1, story: fresh.length || !m.story ? [...old, ...fresh].sort((a, b) => a.at - b.at).slice(-KEEP_STORY) : m.story, storyAt: now };
}
export function journeyPublic(sim, m, now, watch = []) {
  const last = (m.tries || []).at(-1), P = paths(m, now, sim), n = P.flatMap((p) => p.steps);
  return { paths: P, places: places(sim, m, now), key: keystone(m), stuck: stuck(m, now, watch), story: m.story || [], count: [n.filter((s) => s.is === 'done').length, n.length], last: last ? { at: triedAt(last), tried: wanted(last), came: clip(String(last.what || ''), 600), failed: failed(last) } : null };
}
