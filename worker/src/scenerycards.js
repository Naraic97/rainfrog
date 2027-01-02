// What lies about and stands about on the island, for the people who watch: seaweed, driftwood, shells, rocks, pools. What each is, what it is good for and what to mind, and how much of
// it is left where that is counted (stock.js). He is never told any of it. That is why it is kept here and not in docs/, whose files he can read. What grows has its cards in plantcards.js.
import * as life from '../../docs/life.js';
import { leftOf } from './stock.js';
// words: how it is named in what he has done. of: which store it is counted in, and where
const S = (name, about, good, bad, words, of = null, at = []) => ({ name, about, good, bad, words, of, at });
export const SCENERY = {
  seaweed: S('Seaweed', 'Brown weed that the sea leaves in a line at the top of the tide, dry on top and wet underneath.', ['In a very hot closed fire it helps sand melt into glass', 'In the same heat it leaves a shine on a fired clay pot'], ['Crumbles when it is dry, so it is no use for tying'], 'seaweed|sea weed|kelp|bladderwrack', 'weed', ['sands', 'shore']),
  driftwood: S('Driftwood', 'Branches the sea has worn smooth and pale.', ['Burns, and for longer than a plain stick', 'Light enough to float'], ['Has to dry out before it burns well'], 'drift ?wood', 'driftwood', ['sands', 'shore']),
  shells: S('Shells', 'Empty cockles, and long ones turned to a point.', ['An edge can scrape plant stalks down to fine fibre', 'A big one holds a little water', 'Burnt very hot they turn to quicklime'], ['Thin, and they break when they are hit'], '(?:sea|cockle)? ?shells?|cockles?', 'shells', ['sands']),
  beachgrass: S('Beach grass', 'Tough, stiff grass that holds the humps of sand together.', ['Dry, it catches a spark or a small flame', 'Tied in bundles it can go on a roof', 'Soft enough to lie on'], ['Cord made of it is weak', 'Burns away in moments'], '(?:stiff|beach|dune|marram) grass|marram', 'grass', ['sands']),
  wormcast: S('Worm cast', 'A little coil of sand, pushed up by a lugworm living in its burrow underneath.', ['Marks where to dig for a worm, and bait draws more into a fish trap'], [], 'worm casts?|coils? of sand|lugworms?', 'worms', ['sands']),
  tiderock: S('Weedy rock', 'Hard dark rock with slippery weed, limpets and barnacles on it.', ['Holds a pool of sea water when the tide goes out'], ['Under the sea when the tide is in'], 'dark rock|limpets?|barnacles?'),
  rockpool: S('Rock pool', 'Sea water left behind in a hollow of the rock. Each time the sea goes out, somebody different is in it.', ['There are 13 kinds of creature to find'], ['Only open while the tide is out'], 'pool in the rock|rock ?pools?'),
  shellrock: S('Shell rock', 'A ledge of pale limestone, full of the shapes of shells that turned to stone long ago.', ['Pieces of it, burnt very hot, turn to quicklime'], ['Does not break to a sharp edge as flint does'], 'limestone|old shells|pale rock|grey rock'),
  shingle: S('Beach stones', 'Stones the sea has rolled round, big by the water and small higher up. A few of them are flint.', ['A hard round one is a hammer for striking flint', 'Set round a fire, they stay hot'], ['Too smooth to cut with, all but the flints'], 'beach stones?|pebbles?|shingle', 'stones', ['shore']),
  seapool: S('Still pool', 'Sea water caught between the rocks of the shore.', ['When sea water dries away, it leaves salt'], ['Too salt to drink'], 'sea ?water|still pools?'),
  sticks: S('Fallen sticks', 'Small branches and twigs that have fallen from nearby trees.', ['Dry ones make useful fuel', 'Can be shaped or bound together for tools and structures'], ['Fresh or wet pieces need time to dry'], 'sticks?|twigs?|fallen branches?', 'sticks', ['open', 'wood', 'ridge', 'heath', 'lake']),
  boulder: S('Rock', 'A lump of plain grey rock.', [], ['Too big to carry'], 'boulders?|big rocks?'),
  chalk: S('Chalk', 'Soft white rock, with lumps of flint in it.', ['Leaves a white mark', 'Burnt very hot it turns to quicklime', 'The flint in it breaks to a sharp edge'], ['Crumbles too easily to build with'], 'chalk', 'chalk', ['ridge']),
  redrock: S('Red rock', 'Rock stained by the band of rusty red earth it lies in.', ['The red earth makes a colour that lasts', 'With charcoal in a very hot closed fire, the red earth gives iron'], ['The earth stains whatever it touches'], 'ochre|red (?:earth|rock|powder)', 'ochre', ['ridge']),
  slate: S('Slate', 'Dark grey rock that splits into thin flat sheets.', ['A sheet makes a flat plate, a lid or something to draw on', 'A thin edge will cut fibre', 'Some pieces ring when they are struck'], ['Snaps if it is dropped or bent'], 'slates?', 'slate', ['ridge']),
  windpine: S('Wind-bent pine', 'A small pine that the wind on the ridge has pushed over as it grew.', ['The wind brings a few cones and sticks down here'], [], 'bent (?:pines?|trees?)'),
  cobbles: S('Stream stones', 'Stones worn round by the running water, with some clay in the bank beside them.', ['A tough round one is a good hammer for striking flint', 'Now and then one is flint, or white quartz'], ['Most of them will not take a sharp edge'], 'cobbles?|stream stones?', 'stones', ['stream']),
  leaningstone: S('Leaning stone', 'A great slab that ice left behind long ago, propped on two others.', ['The ground under it is dry, and the wind does not reach it'], ['Far too heavy to move'], 'leaning stone|great stone'),
  lakewater: S('Lake', 'Clear sweet water, over his head in the middle. A brook runs into it from the high ground and another runs out to the sea.', ['Good to drink', 'Small silver fish and shrimps live in it', 'There is soft grey clay in the bank'], ['Too deep for him to go across'], 'lake|wide water'),
  lakestones: S('Lake stones', 'Stones worn round and smooth. Grubs live under them, in tubes they build out of sand.', ['A tough round one is a good hammer for striking flint'], [], 'round stones?|smooth stones?', 'stones', ['lake']),
  oldalder: S('Old alder', 'The bank has washed away from under it, and it stands on its roots.', ['The space inside the roots is dry, and out of the wind', 'It drops small woody cones'], [], 'alder|old tree|old roots'),
  bogpool: S('Marsh pool', 'Still brown water over black peat, with soft grey clay at the bottom.', ['The clay can be shaped, dried and fired', 'Mud from here sticks walls and bricks together'], ['Soft ground, and easy to sink into'], 'peat|marsh pools?|brown pools?', 'clay', ['marsh']),
  fallentrunk: S('Fallen trunk', 'An old tree that came down long ago, with shelves of fungus growing out of its side.', ['Beetles live in and under it'], ['Damp and soft all through'], 'fallen (?:trunk|tree)|bracket fungus|shelf fungus'),
  antheap: S('Ant heap', 'A heap of needles, twigs and earth, built by wood ants. It is warm inside.', [], ['They bite, and squirt a sharp sour spray at whatever digs into it'], 'ant ?heap|ants?'),
  blackglass: S('Black glass', 'Glass that a volcano made. The proper name is obsidian.', ['Breaks to an edge even keener than flint'], ['Chips easily', 'Gives no sparks'], 'obsidian|black glass|glassy (?:black )?stones?', 'glass', ['blackshore']),
  pumice: S('Pumice', 'Grey stone so full of tiny holes that it floats.', ['Rubs wood smooth'], ['Crumbles when it is hit'], 'pumice|stones? full of (?:tiny )?holes|floating stones?', 'pumice', ['blackshore']),
  columns: S('Rock columns', 'Six-sided pillars. Thick lava cracks into this shape when it cools slowly.', [], ['Far too heavy to move'], 'columns?|pillars?'),
  greenstone: S('Green-skinned stone', 'Very heavy stone with a green and blue crust. There is copper in it.', ['A very hot closed charcoal fire, blown hard, could bring copper out of it'], ['Steam or an open fire is never hot enough'], 'green[- ](?:skinned |crusted )?stones?', 'greenstone', ['vents']),
  sulphur: S('Yellow crystals', 'Sulphur, which grows round the hot cracks where the gas comes out.', ['Melts easily, and burns with a low blue flame'], ['The smoke chokes and stings the eyes'], 'sulphur|yellow (?:crusts?|crystals?|powder)', 'sulphur', ['vents']),
  hotpool: S('Hot pool', 'Water heated from below, with yellow, red and white mud round it.', ['The smallest one can cook an egg or a crab in minutes', 'The mud gives strong colours'], ['Some are hot enough to scald'], 'hot pools?|steaming pools?', 'mud', ['springs']),
  coldspring: S('Cold spring', 'A small clear pool of cold fresh water among the canes.', ['Clean to drink'], [], 'cold (?:clear )?(?:pool|spring)'),
  tower: S('Termite mound', 'A tower of red earth, built one mouthful at a time by termites. One old one is empty and broken open.', ['Its earth, mixed with water, dries very hard without cracking', 'Good ground for plants'], ['The soldiers nip'], 'termites?|red towers?|mounds?', 'ground', ['mounds']),
  cave: S('Black hollow', 'A smooth cave left in the lava, with an old ring of stones and rows of marks that somebody made.', ['Dry inside in any weather', 'The white fur low on its wall is saltpetre, which makes embers flare'], [], 'black hollow|caves?', 'saltpetre', ['hollow']),
};
const STUFF = { worms: 'worms', chalk: 'chalk', ochre: 'red earth', clay: 'clay', ground: 'loose earth', saltpetre: 'white fur', mud: 'mud' };
const BACK = { sea: 'Rough seas bring more.', flood: 'A full stream brings more down.', slow: 'It comes back, but very slowly.', grow: 'It grows back.', rain: 'Rain brings it back.', wind: 'Wind brings more down.' };
// how much of it is left in a place
export function leftText(m, at, of) {
  const s = leftOf(m, at, of); if (!s) return null;
  const much = s.left < 1 ? 'none left here' : s.share < 0.25 ? 'hardly any left here' : s.share < 0.6 ? 'about half left here' : s.share < 0.98 ? 'most of it still here' : 'all still here', it = `${STUFF[of] ? `${STUFF[of]}: ` : ''}${much}`;
  return `${it[0].toUpperCase()}${it.slice(1)}. ${s.back ? BACK[s.back] : 'What he takes does not come back.'}`;
}
const IN = { crab: 'a small green crab', shrimps: 'some clear shrimps', anemone: 'red sea anemones', winkles: 'black winkles', limpets: 'limpets', blenny: 'a blenny, a small blotchy fish', hermit: 'a hermit crab', star: 'an orange starfish', urchin: 'a purple sea urchin', brittle: 'a brittle star', slug: 'a sea slug', pipefish: 'a pipefish', octopus: 'a small octopus' };
export function poolText(sim, now) { const p = sim && life.poolsAt(sim, now); return p ? `The tide is out. In it now: ${p.in.map((k) => IN[k] || k).join(' and ')}.` : 'The tide is in just now, and the sea covers it.'; }
export const sceneryPublic = (sim, m, now) => Object.fromEntries(Object.entries(SCENERY).map(([id, { of, at, ...c }]) => {
  const left = of ? Object.fromEntries(at.map((p) => [p, leftText(m, p, of)])) : null, n = Object.keys((m.shore || {}).seen || {}).length;
  return [id, { ...c, ...(left ? { left } : {}), ...(id === 'rockpool' ? { nowIs: poolText(sim, now), his: n ? `He has seen ${n} of the 13 so far.` : 'He has not looked into it yet.' } : {}) }];
}));
