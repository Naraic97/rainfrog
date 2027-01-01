// TRY: working things from his pack, alone or together, to see what comes of it.
// There is no recipe list. The island decides from what the things are like (props.js) and where he is, so a bow, a snare
// or a better cord are not steps anyone wrote; they are only things that can happen if the materials and the idea are right.
// This file is pure: it builds the question for the judge, reads the answer, checks it and applies it to his pack.
import * as coals from './coals.js';
import { sceneOf, thin } from './scenes.js';
import { besides } from './fire.js';
import { roomOf } from './sewing.js';
import { readBuild, whyIn } from './pieces.js';
import * as minerals from './minerals.js';
import { already } from './remember.js';
import { TRAITS, cleanTraits, traitsOf } from './props.js';
import * as weathering from './weathering.js';
import * as flint from './flint.js';
import { layingIn, isSoft, whereIn } from './bedding.js';
import { trialConditions, OUTCOMES } from './knowhow.js';

export const TRY_EVERY_MS = 90_000; // only as long as it takes to see how the last go came out. What he means to do sooner than that waits its turn (tryNext) and is never refused for it
export const MAX_TRY_ITEMS = 5; // a cord on a bent stick, two bits of wood and something soft is four
export const MAX_PACK = 8;
export const KEEP_TRIES = 40;
export const MAX_EFFECT = { belly: 25, comfort: 20, curiosity: 15 };

// what lives where, so a trap or a line can really catch something. Only the judge sees this.
export const ISLAND_LIFE = {
  shore: 'grey beach stones of every size, some of them flint, a low ledge of hard pale-grey rock packed with the shapes of old shells, sea water, wet and dried seaweed, driftwood, empty shells, sand between the stones, shore hoppers',
  sands: 'deep fine pale sand, nearly all of it tiny clear and milky grains of quartz, that runs through the fingers when it is dry and holds a shape when it is damp, sea water, a line of dry seaweed, cockle shells and small pointed shells, live cockles a hand deep in the wet sand, coiled worm casts and lugworms, sand hoppers, tough marram grass on the humps behind with long strong leaves, a little driftwood, and at one end a low back of hard dark rock covered in slippery weed, limpets and barnacles, under the sea when the tide is in. No loose stones worth the name and no flint',
  wood: 'tall old trees, deep dead leaves, fallen branches, loose bark, dry pine cones, resin on the pine trunks, ivy, ferns, bracket fungus, beetles, dark soft earth',
  marsh: 'black peat, still brown pools, tall reeds and bulrushes, sedge tussocks, soft grey clay under the water, bog moss, midges, dead stumps',
  stream: 'cold clear running water, gravel and cobbles worn round and smooth by the water, mostly tough grey-brown grainy stone, some milky white quartz, now and then a brown flint cobble with a thin rind, some grey clay in the bank, soft earth that is easy to dig, water beetles, cress, and under the gravel, down on the clay, a little fine black sand that is far heavier than it looks',
  blackshore: 'fine black sand, lumps of black volcanic glass that breaks with a keener edge than flint but chips easily and gives no sparks, light grey pumice full of tiny holes that floats on water and rubs wood smooth, warm sea water, shells, driftwood, small dark crabs',
  grove: 'tall green bamboo, tough, light, hollow between the joints and closed at each one, that splits straight down its length; vines with fat gourds, green ones soft and old dry ones hard, hollow and watertight, that float high in the water; a low tree of sweet knobbly orange fruit with flat pips; a small cold clear spring; small dark lizards that are gone the moment they are looked at',
  springs: 'pools of warm mineral water, the smallest nearly boiling and hot enough to cook an egg or a crab through in minutes, very fine smooth mud in yellow, red and white that colours whatever it is rubbed on, white crust, a smell of bad eggs, nothing alive in the hot ones',
  vents: 'steam and hot gas hissing out between black rocks, hot enough to cook with and to dry things fast but there is no flame and it will not light dry tinder, yellow sulphur crystals that melt easily and burn with a small choking blue flame if a real flame touches them, black volcanic glass, very heavy stones with a bright green and blue crust (rich copper ore: only a very hot closed charcoal fire, blown hard, would ever bring red metal out of one, and never steam or an open fire), cinders',
  hollow: 'a smooth dry cave in black rock, an old ring of stones, old cold charcoal, rows of tally marks scratched on the wall by nobody he knows, dry moss, nothing alive but small dark lizards, and low on the driest part of the wall a thin fur of fine white needles (saltpetre: it scrapes off as a white crust, tastes cold and bitter, goes to nothing in water, and makes embers flare)',
  antheap: 'a low heap of pine needles, twigs and earth, about knee high to a small animal, full of wood ants: warm inside, thousands of ants on it, which bite and squirt a sharp sour spray at anything that digs into it, and thin ant roads running out through the grass',
  mounds: 'tall hard towers of red earth built by termites, most of them alive: soft pale termites that hide from the light, soldiers with big dark heads that nip, covered earth runways over the ground, tiny holes and warm damp air coming out of them. One old tower is empty and broken open, with smooth rooms and passages inside. Its earth is a fine mix of sand, silt and clay stuck together with spit: it crumbles off dry with something hard, works up with water into a stiff smooth mud that dries very hard without cracking and stands up to rain better than plain mud, and it is rich ground for plants. Dry yellow grass',
  peak: 'the small bare top of a mountain of hard grey rock, loose stones and grit, hard wind and cold air, snow and ice when the weather is cold enough for it, nothing growing, nothing alive, no wood and no earth',
  cove: 'rounded shingle, smooth pebbles, pale shells, bits of driftwood, weed washed up by the sea and small pools held in the rocks. The sea rises over the pools at high tide',
  heath: 'low springy heather with tough wiry stems, crowberry bushes with small dark juicy berries, dry sand and thin black peat under it, grey lichen and moss, a few small pines and birches, a great leaning slab of grey stone with dry ground under it, wind',
  lake: 'clear cold fresh water over round stones, soft grey clay in the bank, reeds, small silver fish, caddis grubs in tubes of sand grains, water snails, an old alder with small woody cones on arching roots, willows and birches, dry earth under the roots',
  ridge: 'bare layered rock, dark grey slate that splits into flat thin sheets, a band of soft white chalk, a band of rusty red earth, flint lumps in the chalk, a thin vein of glassy white quartz with a few bright specks in it, small heavy bright-yellow cubes in the slate that crush to black dust, smell of bad eggs, and throw hot sparks off flint, lichen, heather, two bent pines, strong wind',
  pond: 'small silver fish and tadpoles in the water, water beetles, pond snails, reeds at the edge, soft clay and mud at the margin',
  puddle: 'a shallow rain puddle with tiny water insects and a muddy rim',
  bugpatch: 'flies and small beetles among the stems, and crickets in warm weather',
  hill: 'small birds that come and go, grass, flat stones, loose pebbles, the wind',
  burrow: 'his own home: an earth floor and earth walls that can be dug, pressed and marked, an earth ledge, a few worms in the soil',
  workshop: 'a bench, a pile of stones, clay, sticks, nothing alive to catch',
  cafe: 'nothing alive to catch', mirror: 'a flat hand mirror with a handle, on a little stand; nothing alive to catch', shrine: 'nothing alive to catch',
  mound: 'worms, ants and grubs in loose soil', garden: 'slugs, snails, small beetles, seedlings',
};

// "p1, p3 | to see if ..." or "p1, the pond | to see if ..." -> { ids, intent, on }. `on` is whatever is not a pack id: something he made,
// a place, or a thing that is simply there (a tree, the reeds, the ground).
// up to three goes, one after another, each on a line of its own
export const parseTries = (section) => String(section || '').split('\n').map((l) => l.replace(/^\s*(?:[-*•]|\d[.)])\s+/, '')).filter((l) => l.trim()).reduce((a, l) => (a.length && GUESS.test(l) ? [...a.slice(0, -1), `${a.at(-1)} | ${l}`] : [...a, l]), []).slice(0, 3).map(parseTry).filter(Boolean);
export const onShelf = (m, id) => ((m.workshop && m.workshop.items) || []).find((i) => i.id === id && (i.where === 'bench' || i.where === 'shelf') && !i.button) || null;
// what lies out on the island, his or not, is there to be picked up and used where it is
export const lying = (m, id) => (m.out || []).find((i) => i.id === id && Number.isFinite(i.x)) || null;
export const fromGround = (m, req) => (req.ids || []).filter((id) => !(m.pack || []).some((p) => p.id === id) && !onShelf(m, id) && lying(m, id));
export const fromShelf = (m, req) => (req.ids || []).filter((id) => !(m.pack || []).some((p) => p.id === id) && onShelf(m, id));
// a thing of his called by its name and not its number (what came of the go before has no number he could know yet)
export function byName(m, req) {
  const have = [...(m.pack || []).slice().reverse(), ...((m.workshop && m.workshop.items) || []).filter((i) => onShelf(m, i.id)), ...(m.out || []).filter((i) => Number.isFinite(i.x))], ids = [...req.ids], on = [];
  for (const w of req.on || []) { const p = plain(w), hit = p.length >= 4 && !/^t\d+$/.test(p) && have.find((i) => !ids.includes(i.id) && (plain(i.name) === p || plain(i.name).endsWith(` ${p}`) || plain(i.name).includes(p) && p.includes(' '))); if (hit && ids.length < MAX_TRY_ITEMS) ids.push(hit.id); else on.push(w); }
  const { on: _o, ...rest } = req; return { ...rest, ids, ...(on.length ? { on } : {}) };
}
// he says he is staying in to try something with things he has, and asked for no try: what he said is the try, or he would only sit there
const HANDS_ON = /\b(?:bend(?:s|ing)?|fold(?:s|ing)?|pull(?:s|ing)?|knead(?:s|ing)?|test(?:s|ing)?|shav(?:e|es|ing)|whittl(?:e|es|ing)|sharpen(?:s|ing)?|weav(?:e|es|ing)|plait(?:s|ing)?|braid(?:s|ing)?|twist(?:s|ing)?|stitch(?:es|ing)?|sew(?:s|ing)?|mend(?:s|ing)?|patch(?:es|ing)?|repair(?:s|ing)?|split(?:s|ting)?|peel(?:s|ing)?|tear(?:s|ing)?|grind(?:s|ing)?|bor(?:e|es|ing)|bind(?:s|ing)?|knot(?:s|ting)?|cutting|cut (?:the|a|an|it|them|some|off|through|into)|try(?:ing)?|rub(?:s|bing)?|scrap(?:e|es|ing)|drill(?:s|ing)?|spin(?:s|ning)?|twirl\w*|rotat\w+|strik(?:e|es|ing)|knock(?:s|ing)?|tie|tying|lash\w*|scoop\w*|carv(?:e|es|ing))\b/i;
// A conditional or explicitly deferred stay is not a command to do the later
// work now. Let the next thought decide whether the stated condition is met.
export function deferredHandwork(said) {
  const s = String(said || '');
  const prerequisite = /\b(?:warm(?:ing|ed)?(?: up)?|get(?:ting)? warm|rest(?:ing)?|wait(?:ing)?|dry(?:ing)?|settle|settling|recover|recovering)\b/i;
  const later = /\b(?:then|before|after|once|until|when|if|as soon as)\b/i;
  const at = [s.search(HANDS_ON), s.search(FEEDING)].filter((x) => x >= 0), cut = at.length ? Math.min(...at) : -1, lead = cut < 0 ? s : s.slice(0, cut);
  return (prerequisite.test(lead) && later.test(lead)) ||
    (/^\s*(?:once|when|after|if|as soon as)\b/i.test(s) && prerequisite.test(s)) ||
    (/\b(?:once|when|after|as soon as)\b[^.!?]*\b(?:hands?|feet|paws|body|i|it|wood|bow)\b[^.!?]*\b(?:warm\w*|steady|dry|rested|stop\w* shivering)\b/i.test(s));
}
const normWord = w => w.toLowerCase().replace(/s$/, '');
const nameWords = n => (String(n || '').toLowerCase().match(/[a-z]+/g) || []).map(normWord);
// Match the object itself, not an adjective or a body part in its name. A
// group such as "sticks and twigs" has two legitimate heads.
const objectHeads = n => String(n || '').toLowerCase().split(/,|\b(?:with|off|from|tied|bound|that|very|on|in)\b/)[0]
  .replace(/^.*\b(?:pieces?|bits?|lumps?|flakes?|heaps?|handfuls?|bundles?|pinches?|tufts?) of /, '')
  .split(/\band\b/).map(part => nameWords(part).at(-1)).filter(w => w && w.length >= 3);
// things he has spoken of by most of their name: "the hard knobbly stick" for a hard, heavy, knobbly stick
export const namedFully = (text, items) => { const t = String(text || '').toLowerCase(); return (items || []).filter((i) => { const w = (String(i.name || '').toLowerCase().match(/[a-z]{3,}/g) || []).filter((x) => !/^(?:the|and|that|with|off|from|some|very)$/.test(x)), h = (String(i.name || '').toLowerCase().replace(/\b(?:of|with|in|on|from|off)\b.*$/, '').match(/[a-z]+/g) || []).at(-1) || '', rest = w.filter((x) => x !== h); return h.length > 2 && rest.length && new RegExp(`\\b(?:${rest.join('|')})\\b[^.;,]{0,24}\\b${h}\\b`).test(t) && (rest.filter((x) => new RegExp(`\\b${x}\\b`).test(t)).length / rest.length >= 0.6 || (items || []).filter((o) => rest.some((x) => new RegExp(`\\b${x}\\b[^.;,]{0,24}\\b${h}\\b`).test(t) && new RegExp(`\\b${x}\\b`, 'i').test(o.name || '') && new RegExp(`\\b${h}\\b`, 'i').test(o.name || ''))).length === 1); }); };
const FEEDING = /\b(?:feed(?:s|ing)?|lay(?:s|ing)?|add(?:s|ing)?|put(?:s|ting)?|blow(?:s|ing)?)\b[^.;]{0,60}\b(?:fire|embers?|flames?|coals|red|glow\w*)\b/i;
const handsOn = (i) => i && i.a === 'stay' && i.said && (HANDS_ON.test(i.said) || FEEDING.test(i.said));
// work with his hands that he has put off himself, until he is warm or rested
export const putOff = (intents) => (intents || []).filter((i) => handsOn(i) && deferredHandwork(i.said)).map((i) => i.said);
// each thing he says he will do with his hands, in his order. What hangs on how the one before comes out is left for when he has seen it
export function meantTries(m, intents, now, thought = '') {
  const L = (intents || []).filter((i) => handsOn(i) && !deferredHandwork(i.said)), out = [];
  for (const i of L) { if (out.length && /\b(?:if|when|once|until|unless|after)\b/i.test(i.said)) continue; const t = meantTry(m, [i], now, thought); if (t && !out.some((x) => x.intent === t.intent)) out.push(t); }
  return out.slice(0, 3);
}
export function meantTry(m, intents, now, thought = '') {
  if (m.pendingTry || (m.tryNext || []).length) return null;
  const said = (intents || []).find(i => handsOn(i) && !deferredHandwork(i.said))?.said;
  if (!said) return null;
  const feeds = FEEDING.test(said), words = new Set(nameWords(feeds ? besides(said) : said)), have = [...(m.pack || []).slice().reverse(), ...(m.out || []).filter((i) => i.place === 'burrow' && !i.gone && Number.isFinite(i.x)), ...((m.workshop && m.workshop.items) || []).filter((i) => onShelf(m, i.id))];
  const hit = [], taken = new Set();
  // Prefer the more specifically named item and, on ties, an item already held.
  const ranked = have.map((i, k) => ({i, k, heads: objectHeads(i.name).filter(w => words.has(w)), score: nameWords(i.name).filter(w => w.length > 3 && words.has(w)).length}))
    .filter(x => x.heads.length).sort((a,b) => b.score-a.score || a.k-b.k);
  for (const {i, heads} of ranked) {
    if (hit.length >= MAX_TRY_ITEMS || heads.every(w => taken.has(w))) continue;
    hit.push(i.id); heads.forEach(w => taken.add(w));
  }
  // "feeding the red a piece at a time": the pieces are the sticks he has just spoken of
  if (!hit.length && FEEDING.test(said)) hit.push(...namedFully(thought, have.filter((i) => /\b(?:sticks?|twigs?|branch\w*|logs?|wood|bark|curls|shavings|charcoal|cones?)\b/i.test(i.name || ''))).slice(0, 3).map((i) => i.id));
  // For a drill, use the other parts he actually named in his thought, not
  // an arbitrary unrelated item or a tool he has not discovered.
  if (hit.length && /\b(?:drill\w*|spin\w*|twirl\w*|bow)\b/i.test(said)) {
    const T = new Set(nameWords(thought)), named = re => (m.pack || []).find(i => re.test(i.name || '') && !hit.includes(i.id) && objectHeads(i.name).some(w => T.has(w))), any = re => have.some(i => hit.includes(i.id) && re.test(i.name || ''));
    for (const re of [/\b(sticks?|twigs?|spindle)\b/i, /\bpegs?\b/i, ...(/\bbow\b/i.test(said) ? [/\b(cord|string|ribbon|thong|twine|rope)\b/i, /\bbow\b/i] : [])]) {
      const i = any(re) ? null : named(re); if (i && hit.length < MAX_TRY_ITEMS) hit.push(i.id);
    }
  }
  return hit.length ? { ids: hit, intent: said.replace(/^trying\s+(?=\S)/i, ''), home: true } : null;
}
// A very narrow bridge for a concrete, immediate decision in THOUGHT that
// was lost from an otherwise passive PLAN. Never turn a mere wish, deferred
// project, or an alternative purposeful plan into a TRY. Only things already
// in his pack are eligible: the usual judge still decides what actually happens.
const PASSIVE_STAY = new Set(['sit', 'door', 'watchin', 'think']);
export const passiveForHandwork = (q) => q && (q.a === 'think' && !q.text || q.a === 'stay' && PASSIVE_STAY.has(q.what) && !q.warmup && !/\b(?:wait|rest|dry|warm)\w*\s+(?:for|until|till|before|then|first)\b/i.test(q.said || '') && !deferredHandwork(q.said));
export function thoughtTry(m, intents, now, thought) {
  if (m.pendingTry || (m.tryNext || []).length || !(m.pack || []).length || !(intents || []).every(passiveForHandwork)) return null;
  const sentences = String(thought || '').split(/(?<=[.!?])\s+/);
  for (const sentence of sentences) {
    const match = /^\s*(?:I (?:will|shall|am going to|mean to)|I['’](?:ll|m going to)|I want to)\s+(.+?)\s*[.!]?$/i.exec(sentence);
    if (!match || !HANDS_ON.test(match[1]) || deferredHandwork(match[1]) || /\b(?:tomorrow|later|another day|when|once|until|unless|after)\b/i.test(match[1].replace(/\bonce more\b/gi, ''))) continue;
    if (/\bif\b/i.test(match[1]) && !/\band\s+\w+\s+(?:only\s+)?if\b/i.test(match[1])) continue;
    if (/^\s*I want to\b/i.test(sentence) && !/\b(?:now|again|once more|next|this time|right here|straight away)\b/i.test(match[1])) continue;
    // "try" alone is not a physical action; the thought must also name a real object.
    const req = meantTry({ ...m, out: [], workshop: null }, [{ a: 'stay', said: match[1] }], now, thought);
    if (req && req.ids.length) {
      if (/\b(?:drill\w*|spin\w*|twirl\w*|rotat\w*)\b/i.test(match[1])) {
        const words = new Set(nameWords(thought));
        // The tool may have been named in the immediately preceding sentence.
        const bow = m.pack.find(i => /\bbow\b/i.test(i.name || '') && objectHeads(i.name).some(w => words.has(w)));
        if (bow && !req.ids.includes(bow.id) && req.ids.length < MAX_TRY_ITEMS) req.ids.push(bow.id);
      }
      return req;
    }
  }
  return null;
}
const GUESS = /^\s*(?:my )?guess\s*:\s*/i, NO_GUESS = /^(?:what (?:i|you) think\b.*|none|nothing|n\/a)?[.!]?$/i;
export function parseTry(section) {
  const line = String(section || '').split('\n')[0];
  if (!line.trim() || /^(none|no|nothing)\b/i.test(line.trim())) return null;
  const fields = line.split('|'), g = fields.findIndex((x, k) => k > 0 && GUESS.test(x)), guess = g < 0 ? '' : clip(fields.splice(g, 1)[0].replace(GUESS, ''), 120), [left, ...rest] = fields; // what he thinks will happen is his own, and is never shown to whoever decides what does
  const ids = [...new Set((left.match(/\b[ponsw]\d+\b/gi) || []).map((x) => x.toLowerCase()))].slice(0, MAX_TRY_ITEMS);
  const hasIntent = rest.join(' ').trim().length > 0;
  const intent = (rest.length > 1 && whyIn(rest.slice(1).join(' ')) && rest[0].trim() ? rest[0] : rest.join(' ')).replace(/\s+/g, ' ').trim().replace(/^(?:(?:and|then|next|first)\b[, ]*)+/i, '').slice(0, 600) || (left.trim().split(/\s+/).length > 5 ? left : left.replace(/\b[ponsw]\d+\b/gi, '').replace(/[,\s]+/g, ' ')).trim().slice(0, 300); // in a whole sentence the numbers stand for things, and are read as their names (saidPlain)
  const on = hasIntent ? [...new Set(left.split(/,|;|\+|\band\b|\bwith\b/i).map((x) => x.replace(/\b[ponsw]\d+\b(\s*\([^)]*\))?/gi, '').replace(/[[\]"“”<>]/g, '').replace(/^\s*(?:the|a|an|my|some|on|in|at)\s+/i, '').trim()).filter((x) => x.length >= 3 || /^t\d$/i.test(x)))].slice(0, MAX_TRY_ITEMS - ids.length) : [];
  const why = whyIn(rest.length > 1 ? rest.slice(1).join(' ') : '') || whyIn(rest[0]);
  return { ids, intent, ...(why ? { why } : {}), ...(NO_GUESS.test(guess) ? {} : { guess }), ...(on.length ? { on } : {}) };
}

// what the words in `on` mean: a thing he made (by id or name), a named place, or just something lying or growing there
const plain = (x) => String(x || '').toLowerCase().replace(/^(the|a|an|my)\s+/, '').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
export function targetsOf(req, creations, places) {
  return (req.on || []).map((w) => {
    const p = plain(w);
    const c = (creations || []).find((x) => x.id === w.toLowerCase()) || (creations || []).find((x) => x.x !== undefined && x.name && plain(x.name) === p) || (creations || []).find((x) => x.x !== undefined && x.name && p.length >= 5 && (plain(x.name).includes(p) || p.includes(plain(x.name))));
    if (c) return { type: 'made', id: c.id, name: c.name || c.kind, c, x: c.x, z: c.z };
    const e = Object.entries(places).find(([id, q]) => id === p.replace(/ /g, '') || plain(q.name) === p);
    if (e) return { type: 'place', id: e[0], name: e[1].name, x: e[1].x, z: e[1].z };
    return { type: 'scene', name: clip(w, 50) };
  });
}

// a number in his own words is the thing that it stands for
export const saidPlain = (s, items) => String(s || '').replace(/(?:\bthe\s+)?\b([ponsw]\d+)\b/gi, (all, id) => { const i = items.find((x) => x.id === id.toLowerCase()); return i ? `the ${plain(i.name)}` : all; });

// Waiting for something, keeping warm, and sitting quietly are plans, not completed
// experiments. A subsequent deliberately performed physical test still qualifies.
export function passiveTry(intent) {
  const t = String(intent || '').trim().replace(/^(?:(?:to|i will|i want to|try to|trying to|just|simply)\s+)+/i, '');
  return /^(?:wait\w*|sit(?:ting)?|stay\w*|rest\w*|lie|lying|keep(?:ing)? warm|warm\w* (?:my|his) (?:hands|feet|paws))\b/i.test(t)
    && !/(?:\b(?:and|then|before)\s+|,\s*)(?:try\w*|test\w*|rub\w*|scrap\w*|spin\w*|drill\w*|bend\w*|tie|tying|tap\w*|knock\w*|press\w*|pull\w*|hold\w*|lift\w*|inspect\w*|check\w*)\b/i.test(t);
}

export function canTry(m, req, now) {
  if (!req) return { error: 'TRY: say what you are working with, then what you hope to find out' };
  if (!req.ids.length && !(req.on || []).length) return { error: 'TRY: say what you are working with: things in your pack by id, like p1, or something out on the island by its name' };
  const items = req.ids.map((id) => (m.pack || []).find((p) => p.id === id) || onShelf(m, id) || lying(m, id));
  if (items.some((x) => !x)) return { error: `TRY: there is nothing in your pack or your workshop, or lying about, with the id ${req.ids[items.findIndex((x) => !x)]}` };
  if (deferredHandwork(req.intent)) return { error: 'TRY: the work is for after a condition you have not yet checked. Do the first part and decide again when ready.' };
  if (passiveTry(req.intent) && !(layingIn(req) === 'bed' && items.some(i => isSoft(i) && whereIn(i) !== 'bed'))) return { error: 'TRY: sitting, waiting or getting warm is a plan to do, not an experiment that has happened. Use PLAN for it.' };
  if (!req.intent || req.intent.length < 6) return { error: 'TRY: say what you hope to make or find out' };
  { const a = items.some((i) => i.wv && i.wv.as === 'hat') ? null : already(m, req, now, (i) => weathering.conditionOf(i).text); if (a) return { error: `TRY: ${a}` }; }
  return { items };
}

// the question for the judge
export function judgePrompt(m, items, intent, ctx) {
  const used = new Set(items.map((i) => i.id));
  const space = roomOf(m) - (m.pack || []).length + items.length;
  const past = (m.tries || []).filter((t) => items.some((i) => (t.names || []).some((n) => n && String(i.name).toLowerCase().includes(String(n).toLowerCase().replace(/^an? /, '')))) || (t.intent && intent && t.intent.toLowerCase().split(/\W+/).some((w) => w.length > 4 && intent.toLowerCase().includes(w)))).slice(-5);
  const system = [
    'You are the island: its physics and its chance. A small rain frog with two hands and nothing else, living in the stone age, tries to work some things from his pack. You decide, honestly and plainly, what happens.',
    'Rules:',
    '- Only the things he is holding, his hands, what he is working on, and what is really at this place. If he names something that would not be here, it is not here. Nothing appears from nowhere. No magic, no metal unless a thing is metal, no tool he does not have.',
    '- Only what the listed things really are. If his idea leans on a part, fitting or tool that the list does not show (pegs, a rim ring, a handle, a second hand), it is not there: let him find that out by trying, and nothing changes. Never add parts to a thing to make his idea work.',
    ...(ctx.rest >= 25 ? ['- He is rested and well able to work. A go does not end because he is tired, out of breath or his arms ache, and never say that it did: it ends as the things themselves end it.'] : []),
    '- A try is a few minutes long. You show only what his hands do in that time. Drying, soaking through, hardening, shrinking, rotting, sprouting and rusting are NOT yours to decide: the island does those by itself afterwards, from the weather and from where he leaves a thing. So never say that something dried, set, hardened or softened with time. Each thing is given to you in the state it is in right now (\"Right now\"), and that is how it behaves: soaked hide stretches, dry hide does not; damp clay takes a shape, dry clay cracks or crumbles, sodden clay slumps. Clay stays hard in water only once a real fire has baked it.',
    '- Use real physics, from what the things are like (their traits) and what such materials are really like. A green stick bends, and a dry one of most woods snaps, but ash, hazel and yew stay springy when they are dry, and oak and beech are too stiff for his hands; cord slips unless it is tied or notched; wet clay slumps; flint chips along its grain.',
    '- Tiny flint chips are sharp but too small to hold as a blade. They can split fine plant fibres, but cannot shave, carve or split wood. Wood shavings require a real held cutting edge. If he has only chips, he scratches the wood and gets no shavings.',
    '- What he hopes for, expects or believes changes nothing. When his idea is wrong, the things simply do what such things do, and what he hoped for does not come, not even faintly, as a hint, or now and then. Say plainly what he sees instead. If an earlier try of his tells of something that such things cannot do, do not repeat it.',
    '- Sparks are burning crumbs of iron. They come only when something as hard as flint or quartz strikes steel, iron or the heavy brassy-yellow cubes. Flint or quartz on another hard stone gives at most a dim cold glint. Fungus, wood, bone, shell, horn, clay, chalk, slate, hide and black glass give no spark, whatever strikes them. Rubbing by hand makes things warm at most, unless dry wood turns or rubs fast on dry wood or on the dry hoof: so no smoke, scorching or glow from rubbing on stone, or from pressing, scraping or knocking.',
    '- Most first tries at something new come out crude, weak, or only half work, or fail in a way that shows why (a stick that snaps, a knot that slips, an arrow that wobbles). A crude result is still something: make it an item and say it is crude. Better results need better materials, a sensible change of idea, or another go. Use his earlier tries so that you are consistent, and let him improve when he changes something sensible.',
    '- He learns only from what he notices, so let him notice something true. When it does not come off, or only half, the last sentence says the one thing he could see, feel, hear or smell at the moment it stopped going right: which part moved, slipped, bent or gave first and where, or what stayed cold, wet or whole. (The cord slid down to the thin end. The wood smoked, and stopped when his hands stopped.) When it does come off, say what it was that held. Only what is there to be noticed, never a cause he could not see, and never what to do about it.',
    '- Never say what would have worked, never suggest what to try next, never name a recipe. Only show what happened, as he would see and feel it.',
    '- Things can be used up, broken or worn. Say which (by id). Use the ids given and no others.',
    `- A new thing gets a short plain name, a short note on how it looks and feels (and how well it came out), and 2 to 5 traits chosen only from: ${TRAITS.join(', ')}. Something he simply picks, digs, breaks off or scoops up here counts as a new thing too, if it really lies or grows here. At most 2 new things, and he has room for ${Math.max(0, space)} in his pack after the used-up ones go.`,
    '- If what he does would really feed, comfort or interest a frog here, with something that lives here, you may give a small effect (belly, comfort, curiosity). Only when it truly fits the place, the thing he made and a fair chance; many tries catch nothing. Crafting alone gives no effect. Put what he gets in "catch", plainly.',
    ...(ctx.wash ? [`- Moving water sorts things by weight. If he really swirls or washes gravel or sand from the stream bed in something hollow, the light stuff goes over the lip first and the heaviest stays till last: a pinch of black sand, ${ctx.wash === 'gold' ? 'and in it this time one or two tiny soft yellow grains, very heavy, that do not float, rust or crumble (make them an item, named only by how they look)' : ctx.wash === 'garnet' ? 'and in it this time a few small dark red grains, hard and glassy' : 'and nothing else in it this time'}. If he only picks about with his fingers he finds none of this.`] : []),
    ...(items.some((i) => i.magic || /blue-stained mushroom/i.test(i.name)) ? ['- The blue-stained mushrooms: if he eats any, they are bitter and dusty and that is all that happens in these few minutes. Do not hint that anything will come later, give no effect, and do not make a new item of them.'] : []),
    ...(items.some((i) => i.fungus || /\bhoof\b/i.test(i.name || '')) ? ['- The mushrooms he is holding: if he eats one, say only that he ate it and how it felt in the mouth, and nothing about what kind it is, whether it is safe, or what may come later. Give no effect and make no new item of it.', ...(items.some((i) => i.fungus === 'hoof' || /\bhoof\b/i.test(i.name || '')) ? ['- The hard grey hoof is a fungus that grew on a dead tree. It is not wood, so never call it wood. The brown felt inside can be cut or scraped out and beaten soft. Dry, it catches the smallest spark and then glows slowly, without flame, for a very long time. A plain lump of it does nothing.'] : []), ...(items.some((i) => /melting into black ink/.test(i.name)) ? ['- The black wet from the melting mushroom is a good strong stain: it marks stone, clay, bark and skin and dries dark brown-black.'] : [])] : []),
    ...minerals.facts(items),
    '- Reeds are what they are. Fresh ones bend and creak, dry ones snap. Dry they are hollow, closed at each joint, very light, and they float for days, longer in a tight bundle than singly. A bulrush stem is not hollow: under the green skin it is white, wet and spongy, and it peels into long thin strips; strips laid close and crosswise, and beaten or pressed hard while wet, stick together with their own sap and dry into a stiff pale sheet that takes a mark. A dry reed cut slantwise has a sharp firm tip that holds a drop of wet. The leaves are tough, and lie flat and weave when damp. Any of this happens only if he really does it, and a poor or hasty try comes out poor.',
    '- The stones of the stream bed have been rolled by water till only the tough ones are left. The grainy brown ones are very hard: they crush and strike well, seldom crack, and ring when sound. Struck hard and slantwise near an edge, flint breaks clean and curved with a sharp rim; quartz and the grainy stone break too, coarser, with a rougher edge that still cuts; soft pale stone only crumbles. A round stone has no edge to start from, so a square blow mostly bounces. Frost also splits stones, and those look much the same but dull at the edge.',
    '- Rock is what it is. The ridge has soft white chalk (it marks, crumbles and fizzes a little in anything very sour) and dark slate (it splits along flat sheets, takes a scratch and holds an edge, and rings when it is sound). The shore ledge is hard grey limestone full of old shells. Any of the pale ones, or sea shells, kept white-hot in a big fire for a long while, turns light and crumbly, and then hisses and grows hot in water and sets like stone as it dries. A small fire will not do it.',
    '- Things sound by what they are, and only when they are struck, shaken, blown, plucked, rubbed or whirled. A skin drawn tight over something hollow booms in the middle and cracks at its edge, and a slack or wet one only thuds. A hollow pot with a narrow neck and a hole in its side gives a deep soft whoomp when a hand claps over the hole and comes away, and small dry taps on its wall. Something loose shut up in something hollow rattles. A smooth hollow tube blown across its end gives one note, and a higher one for each hole along it that is left open; a longer one is deeper, and one that leaks gives only breath. A big sea shell with its tip gone can be blown. A flat slip whirled on a long cord roars. A tight string on a bent stick hums. Notches scraped with a stick rasp. Some hard flat stones ring when they lie on something soft, and most only clack. Clay that was never fired sounds dull and does not stand hard knocks; fired clay rings. When what he makes is one of these, say in its note plainly how it is built (how many holes and where, what is inside it, what is drawn over it, how many strings or tubes). Never tell him what else it could be made to do.',
    '- Green stems tied while full of water get thinner as they dry, so anything lashed with them works loose in a few days; half-dried stems that are still limp stay tight; stiff dry ones crack. Wet rawhide or sinew draws up as it dries and grips like wood.',
    '- The sea is salt water, and what is in it stays behind when the water goes: that takes days in sun and wind, or a pot kept boiling, and never minutes. Salt draws the wet out of flesh, skins, slugs and leaves, goes to nothing in water, melts ice, stings a cut and eats slowly at iron. Plant ash stirred in water and let settle gives a slippery water that stings, and that with fat, kept hot a long while, thickens into something that lathers. No fire, however hot, takes salt itself apart into anything else.',
    '- Fire only exists if the user message says he has a fire here. Dried cannabis (hemp) flowers burn; if he burns some at a fire and breathes the smoke, it really does make a small animal feel strange in the head. Describe the smell and the first tingling only. Then set "high": true. Only for that, only with a fire, and never for green or fresh flowers. Hemp stalks are just tough fibre. Fresh things dry in the sun over a day or so, not at once.',
    '- Two or more things fastened into one (lashed, tied together, bound, pegged, stuck) are ONE new thing from then on: put it in new_items, named by what it is made of, and put every piece that went into it in used_up. From a handful or a bundle only what he took goes in, so leave the handful out of used_up. If it did not hold, make no new thing.',
    '- When a new thing is two or more pieces fastened into one, say in its "build" where each piece went: one entry for every piece in used_up except what it was tied or stuck with, and first the one that the others are fastened to. id: the piece. lies: flat, upright, across, along, leaning or round (wrapped about it). on: the id of the piece it is fastened to. where: middle, end, far end, top or bottom of that piece. held: tied, stuck, pegged, wedged or resting. with: the id of what holds it, if anything does. firm: false if it is already loose. If he said where a piece should go, that is where he put it.',
    '- If something he is holding is still itself afterwards but is not as it was (split, bent, scratched, marked, rubbed), say so in "changes" too, with its own id (p1, p2...) and one short plain phrase for how it is now, for example that two of the strands are tied together. It stays that way until he changes it again. Do this instead of telling a change in "what_happens" and leaving it out here.',
    '- If he works on something that stays where it is (a thing he made, the ground, a tree, the water) and it is changed by it, say so in "changes": its id, or "here" for the place itself, and one short plain phrase for how it is different now. Leave it empty if nothing about it really changed. He cannot carry these away or wreck them with bare hands in a few minutes.',
    '- If he lays, sets or hangs something down and leaves it there when he is done, put its id in "left", and say in "what_happens" where it lies. If he picks it up again, or only holds or works it, leave "left" empty. What is in "left" stays behind, and is not in his pack afterwards.',
    '- "got" is true only if this go really gave him what he hoped to make or find out, and false if it did not, however near it came.',
    '- "what_happens" is one to three plain sentences, past tense, from his point of view. No game words, no numbers.',
    'Reply with strict JSON only, no other text:',
    '{"what_happens": "...", "used_up": ["p1"], "worn": ["p2"], "new_items": [{"name": "...", "note": "...", "traits": ["..."], "build": [{"id": "p1", "lies": "flat", "on": "", "where": "middle", "held": "tied", "with": "p2", "firm": true}]}], "effect": {"belly": 0, "comfort": 0, "curiosity": 0}, "changes": [{"id": "here", "now": "..."}], "left": [], "catch": "", "high": false, "got": true}',
  ].join('\n');
  const user = [
    `He is at ${ctx.placeName || 'a spot on the island'}. ${ctx.weather ? `The weather: ${ctx.weather}.` : ''}`,
    `What lives or lies here: ${ctx.life || 'nothing in particular'}.`,
    ...(ctx.wood || []), ...(ctx.unsteady ? [ctx.unsteady] : []),
    ctx.settled ? `WHAT CAME OF THIS WORK IS ALREADY DECIDED, tell exactly this and no more, in your own few words, and leave new_items, used_up, worn and changes empty: ${ctx.settled}` : '',
    ctx.fire ? 'He has a fire of his own here to use.' : 'He has no fire here.',
    'What he is working:',
    ...items.map((i) => `- ${i.id}: ${i.name}${i.note ? ` (${i.note})` : ''}. Traits: ${weathering.traitsNow(i).join(', ') || 'unknown'}. Right now: ${weathering.conditionOf(i).text}.${i.strikes ? ` Struck ${i.strikes} times.` : ''}`),
    ...(ctx.targets || []).map((t) => (t.type === 'made' ? `- ${t.id}: ${t.name}, ${t.c.kind === 'plant' ? 'which he planted and which grows here' : 'which he made and which stands here'}${ctx.look && ctx.look(t.c) ? `: ${ctx.look(t.c)}` : ''}${ctx.madeOf && ctx.madeOf(t.c) ? `, made of ${ctx.madeOf(t.c)}` : ''}${t.c.for ? ` (for: ${t.c.for})` : ''}.${(t.c.changed || []).length ? ` Changed since: ${t.c.changed.map((x) => x.now).join('; ')}.` : ''}` : t.type === 'place' ? `- here: ${t.name} itself` : `- ${t.name}, if there is such a thing here`)),
    (ctx.marks || []).length ? `What he has already changed about this place: ${ctx.marks.map((x) => x.now).join('; ')}.` : '',
    `What he hopes to make or find out: ${intent}`,
    past.length ? `His earlier tries with these things or this idea (for consistency, unless one tells of what such things cannot do):\n${past.map((t) => `- tried ${t.intent} with ${(t.names || []).join(', ')}: ${t.what}`).join('\n')}` : 'He has not tried anything like this before.',
    used.size ? '' : '',
  ].filter(Boolean).join('\n');
  return { system, user };
}

const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

// the judge's reply, checked
export function readJudge(text, ids) {
  const raw = String(text || '');
  const a = raw.indexOf('{'), b = raw.lastIndexOf('}');
  if (a < 0 || b <= a) return { error: 'no answer' };
  let j;
  try { j = JSON.parse(raw.slice(a, b + 1)); } catch { return { error: 'unreadable answer' }; }
  const what = clip(j.what_happens, 420);
  if (!what) return { error: 'nothing happened' };
  const ok = new Set(ids);
  const pick = (l) => [...new Set((Array.isArray(l) ? l : []).map((x) => String(x || '').toLowerCase().trim()).filter((x) => ok.has(x)))];
  const usedUp = pick(j.used_up), worn = pick(j.worn).filter((x) => !usedUp.includes(x));
  const items = (Array.isArray(j.new_items) ? j.new_items : []).slice(0, 2).map((x) => ({
    name: clip(x && x.name, 60).replace(/[^\p{L}\p{N} '\-]/gu, '').trim(),
    note: clip(x && x.note, 300),
    traits: cleanTraits(x && x.traits),
  })).filter((x) => x.name.length >= 3);
  const build = readBuild(items.length && Array.isArray(j.new_items) ? (j.new_items[0] || {}).build : null, ids);
  const e = j.effect && typeof j.effect === 'object' ? j.effect : {};
  const effect = {};
  for (const k of Object.keys(MAX_EFFECT)) {
    const v = Math.round(Number(e[k]));
    if (v > 0) effect[k] = Math.min(MAX_EFFECT[k], v);
  }
  const catchText = clip(j.catch, 160);
  const changes = (Array.isArray(j.changes) ? j.changes : []).slice(0, 3).map((x) => ({ id: clip(x && x.id, 20).toLowerCase(), now: clip(x && x.now, 120) })).filter((x) => x.id && x.now.length >= 4 && !/^(nothing|none|unchanged|no change)/i.test(x.now));
  const left = pick(j.left).filter((x) => !usedUp.includes(x));
  return { what, changes, ...(build.length > 1 ? { build } : {}), ...(left.length ? { left } : {}), usedUp, worn, items, effect: Object.keys(effect).length ? effect : null, catchText, high: j.high === true, ...(typeof j.got === 'boolean' ? { got: j.got } : {}) };
}

// Clay left in rain or water does not harden, whatever the judge writes: it stays soft and slumps. A backstop for the physics rule in the prompt.
export function softenClay(it, usedItems, text) {
  if (it.kept && it.kept.mud) return it; // that is settled already, and dries by itself
  const usedClay = (usedItems || []).some((i) => /\b(clay|mud)\b/i.test(`${i.name}`));
  const wet = /\b(rain\w*|puddle|wet\w*|soak\w*|damp|water\w*)\b/i.test(text), fired = /\b(fire|fired|kiln|hearth|baked|embers?)\b/i.test(text);
  const hard = /\b(tile|brick|hard\w*|set|baked|fired|tablet|slab|dried)\b/i.test(`${it.name} ${it.note}`);
  if (!usedClay || !wet || fired || !hard || !/\b(clay|mud|tile|brick|tablet|slab)\b/i.test(`${it.name} ${it.note}`)) return it;
  return { name: 'soft wet clay with marks pressed in it', note: 'It was left in the wet and has not hardened. It is soft and slumps, and the marks are fading.', traits: cleanTraits(['soft', 'wet', 'heavy']) };
}

// apply the verdict to his pack. Used-up things go first so the new ones have room.
// a cap pressed on a peg that spins, or shavings scraped before it does, is no blow to the wood
const SPUN = /\b(?:spin(?:s|ning)?|spun|twirl\w*|drill(?:s|ing)?|saw(?:s|ing)? (?:the|my|a) (?:\w+ ){0,3}bow)\b/i, unstruck = (it, said) => SPUN.test(said) && !flint.isFlint(it) && !flint.isPiece(it);
const HIT = /\b(strik\w*|struck|hit\w*|knock\w*|press\w*|chip\w*|flak\w+|knap\w*|(?:a|one|hard|heavy|sharp) blow|cut\w*|scrap\w*|saw\w*|carv\w*)\b/i, KEPT = /\b(bow|cup|bowl|pot|drum|tabor|whistle|flute|basket|knife|axe|adze|hammer|needle|hook|net|bead|mat|rope ladder|music|button|seeds?|cutting|metal|fired|glass)\b/i;
// how much of it there is to use, and what is left at the end
const LIVES = [
  { re: /\b(flint|stone|obsidian|quartz)\b.*\b(flakes?|blades?|slivers?)\b|\bflakes?\b/i, n: 10, hit: true, tired: 'It is a good deal smaller than it was, and the edge is crushed in places.', end: 'That was the last of it. It went to bits in his hand, too small to hold.', left: { name: 'a pinch of flint chips', note: '3 thin chips knocked off flint. Too small to hold as a blade, but each has an edge', chips: 3, traits: ['sharp', 'small', 'hard'] } },
  { re: /\b(vines?|creepers?|nettles?|hemp stalks|long thin stalks|bast)\b/i, n: 7, hit: true, tired: 'It has been pulled about a good deal, and some of the strands have parted.', end: 'It would not take any more. The last long strands parted, and he had a handful of short fluff.', left: { name: 'a tangle of short soft fibres', note: 'All that is left of the vines. Too short to tie, soft, and it clings to itself.', traits: ['soft', 'light', 'fibrous'] } },
  { re: /\b(cord|string|twine|thread|sinew|thong)\b/i, n: 10, hit: true, tired: 'It is furry along its length and thin in one place.', end: 'It parted at the thin place, and then at the next one.', left: { name: 'some frayed ends of cord', note: 'Finger-long, and coming undone.', traits: ['fibrous', 'soft', 'small'] } },
  { re: /\b(grass|straw|reeds?|rushes|stems)\b/i, n: 5, hit: true, tired: 'It is bent in several places and has begun to split.', end: 'It broke at every bend and came to bits.', left: { name: 'some short broken bits of dry stem', note: 'Good for nothing that needs length.', traits: ['light', 'brittle', 'small'] } },
  { re: /\b(sticks?|twigs?|rods?|branch)\b/i, n: 7, hit: true, tired: 'It is bruised and cracked at one end.', end: 'It cracked right through.', left: { name: 'two short pieces of stick', note: 'Broken across, with white splintery ends.', traits: ['stiff', 'burns', 'small'] } },
  { re: /\bfeathers?\b/i, n: 5, hit: false, tired: 'Its edges have come apart and will not close again.', end: 'There was nothing left but the shaft.', left: { name: 'a bare feather shaft', note: 'Stiff, light and hollow at one end.', traits: ['light', 'hollow', 'stiff', 'small'] } },
  { re: /\b(leather|hide|rawhide|skin)\b/i, n: 12, hit: false, tired: 'It is worn thin in the middle.', end: 'It tore across where it was thin.', left: { name: 'a few small bits of skin', note: 'Too small to cover anything.', traits: ['tough', 'small'] } },
];
// a tool made all of flint has more in it than a flake, and a flake has as much as its size
const stoneLife = (it) => { const L = LIVES[0], n = flint.usesOf(it); return n === L.n ? L : { ...L, n }; };
export const lifeOf = (it) => (it.tip || it.fletch || it.art || !flint.isPiece(it) ? plainLife(it) : stoneLife(it));
const plainLife = (it) => (it.tip || it.fletch || it.brew || it.fungus || it.art || KEPT.test(it.name || '') ? null : LIVES.find((l) => l.re.test(it.name || '')) || null);
// wood is soft to a flint: shaving and scraping with it takes less off its edge than a blow or a cut into something hard
const EASY = /\b(?:scrap\w*|shav\w*|whittl\w*|par(?:e|ing))\b/i, BLOW = /\b(?:strik\w*|struck|hit\w*|knock\w*|knap\w*|chip(?:ped|ping)|sparks?|bone|antler|stone|pebble|rock)\b/i, rubs = (p, said) => (flint.isPiece(p) && EASY.test(said) && !BLOW.test(said) ? 0.5 : 1);
export function applyTry(m, req, items, verdict, now) {
  let pack = (m.pack || []).map((p) => ({ ...p }));
  let packNext = m.packNext || 1;
  // charcoal goes a piece at a time, or as many as he said, unless all of it went on the fire (lots)
  const coalSays = []; pack = pack.flatMap((p) => { if (!coals.isCoal(p) || (verdict.lots || []).includes(p.id)) return [p]; const up = verdict.usedUp.includes(p.id), r = up ? { it: coals.fewer(p, coals.saidPieces(req.intent, coals.bitsOf(p)) || 1), gone: true } : verdict.worn.includes(p.id) ? coals.rubbed(p) : null; if (!r) return [p]; if (r.gone) coalSays.push(`${up ? '' : 'One piece wore down to nothing. '}${coals.leftSay(r.it)}`); return r.it ? [{ ...r.it, lastUsedAt: now }] : []; });
  pack = pack.filter((p) => !verdict.usedUp.includes(p.id) || (coals.isCoal(p) && !(verdict.lots || []).includes(p.id)));
  pack = pack.map((p) => (verdict.worn.includes(p.id) || (items.some((i) => i.id === p.id) && !verdict.usedUp.includes(p.id)) ? { ...p, lastUsedAt: now, ...(verdict.worn.includes(p.id) && !coals.isCoal(p) ? { worn: (p.worn || 0) + rubs(p, req.intent) } : {}) } : p));
  // nothing lasts for ever: what is struck, pulled about or cut gives out in the end, and leaves what such a thing leaves
  const gone = []; pack = pack.map((p) => { const L = !(items || []).some((i) => i.id === p.id) ? null : lifeOf(p); if (!L) return p; const struck = !verdict.spare && !verdict.worn.includes(p.id) && L.hit && HIT.test(req.intent) && !unstruck(p, req.intent) ? rubs(p, req.intent) : 0, worn = (p.worn || 0) + struck; if (worn >= L.n) { gone.push(L.end); return { id: p.id, at: now, uses: 0, wet: p.wet, made: true, lastUsedAt: now, ...(p.wood ? { wood: p.wood } : {}), ...L.left }; } const tired = worn >= Math.ceil(L.n * 0.6) && !(p.note || '').startsWith(L.tired); return struck || tired ? { ...p, worn, ...(tired ? { note: `${L.tired} ${p.note || ''}`.trim().slice(0, 240) } : {}) } : p; });
  // a lump he knocked pieces off is smaller by them, and once there is too little to strike it is only chips
  const lump = pack.find((p) => (items || []).some((i) => i.id === p.id) && flint.isFlint(p)) || (items || []).find((i) => flint.isFlint(i)), off = (verdict.items || []).filter((x) => !lump ? false : flint.isFlint(x) && HIT.test(req.intent) || flint.isPiece(x) || flint.isChips(x));
  if (off.length) pack = pack.flatMap((p) => { if (p.id !== lump.id) return [p]; const q = { ...p, strikes: (p.strikes || 0) + 1 }; if (flint.spentOf(q) < flint.STRIKES) return [q]; gone.push('There was not enough left of the flint to strike again.'); return []; });
  pack = pack.map((p) => { if (!flint.isFlint(p) || flint.spentOf(p) < flint.STRIKES || !(items || []).some((i) => i.id === p.id)) return p; gone.push(LIVES[0].end); return { id: p.id, at: now, uses: 0, wet: p.wet, made: true, lastUsedAt: now, ...LIVES[0].left }; });
  const cutFor = (it) => (it.cut ? { cut: it.cut, ...(it.worn ? { worn: it.worn } : {}) } : !lump || !off.length ? {} : flint.isFlint(it) ? { strikes: Math.min(flint.STRIKES - 1, flint.spentOf(lump) + 2) } : flint.isPiece(it) ? { cut: flint.flakeFrom(lump) } : flint.isChips(it) ? { chips: 3 } : {});
  if (gone.length) verdict = { ...verdict, what: `${verdict.what} ${gone.join(' ')}` };
  if (coalSays.length) verdict = { ...verdict, what: `${verdict.what} ${coalSays.join(' ')}` };
  const made = [];
  for (const it0 of verdict.items) {
    const it = softenClay({ ...it0, traits: it0.traits || [] }, items, `${req.intent} ${verdict.what}`); // some of what is settled by the island itself says nothing of how it feels
    if (pack.length >= roomOf({ pack })) break;
    const item = { id: `p${packNext}`, name: it.name, note: it.note, at: now, uses: 0, ...(it.traits.length ? { traits: it.traits } : {}), made: true, ...cutFor({ ...it, cut: it0.cut, worn: it0.worn }) };
    { const w = [...new Set((items || []).map((i) => i.wood).filter(Boolean))]; if (it0.wood) item.wood = it0.wood; else if (w.length === 1 && !/\b(ash(?:es)?|charcoal|powder)\b/i.test(item.name)) item.wood = w[0]; }
    { const lots = (items || []).filter((i) => Array.isArray(i.woods) && verdict.usedUp.includes(i.id)); if (lots.length === 1 && /\bsticks\b/i.test(item.name) && !/\b(small|short|split|handful)\b/i.test(item.name)) item.woods = lots[0].woods; } // two sticks tied together are still the two they were
    // it is as wet or dry as what went into it
    if (items.length && !it.traits.includes('wet') && !it.traits.includes('dry')) item.wet = Math.round(items.reduce((a, i) => a + weathering.wetOf(i), 0) / items.length);
    packNext += 1; pack.push(item); made.push(item);
  }
  const tries = [...(m.tries || []), { t: now, intent: req.intent, names: items.map((i) => i.name), ids: items.map((i) => i.id), conditions: trialConditions(items), ...(req.around ? { around: req.around } : {}), ...(req.guess ? { guess: clip(req.guess, 140) } : {}), what: verdict.what, made: made.map((x) => x.name), ...(typeof verdict.got === 'boolean' ? { got: verdict.got } : {}), ...(OUTCOMES.includes(verdict.outcome) ? { outcome: verdict.outcome } : {}), sc: sceneOf(m, req, items, verdict, made) }].slice(-KEEP_TRIES);
  return { pack, packNext, made, tries: thin(tries), tryAt: now, what: verdict.what };
}

// the nearest named place to a spot, for the judge
export function placeNear(places, x, z, within = 6) {
  let best = null, d = Infinity;
  for (const [id, p] of Object.entries(places)) {
    if (typeof p.x !== 'number') continue;
    const dd = Math.hypot(p.x - x, p.z - z);
    if (dd < d) { d = dd; best = id; }
  }
  return best && d <= within ? best : null;
}
