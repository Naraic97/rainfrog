// Whereabouts in his home a thing is: up on the earth ledge, on the floor, or on the floor at the back where he sleeps. What is soft and dry keeps the
// cold of the earth off him only if it is under him. Nobody lays it there for him and nothing here is told to him: he is told where things are, and what he feels.
import * as life from '../../docs/life.js';
import { wetOf } from './weathering.js';
import { besideItsLike } from './piles.js';
import { roomInStores, storeSpot, underThings, namedStore } from './stores.js';
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (x) => Math.round(x * 100) / 100, BED = life.homeSpot('bed');
const SOFT = /\b(leaf|leaves|moss|grass|hay|straw|fluff|down|feathers?|fur|wool|nest|bracken|ferns?|bed|bedding|blanket|mat|hide|pelt|heather)\b/i, FILLED = /\b(fur|wool|fluff|down|moss)\b/i, NOT_SOFT = /\b(loop|ring|cord|rope|necklace|picture)\b/i;
export const isSoft = (o) => SOFT.test((o && o.name) || '') && (!NOT_SOFT.test(o.name) || (FILLED.test(o.name) && !NO_BED.test(o.name)));
// what can be laid under him, whether or not there is enough of it to keep him warm: a ring of grass lies there as well, but his belly still meets the floor in the middle of it
const NO_BED = /\b(cord|rope|necklace|picture)\b/i, layable = (o) => SOFT.test((o && o.name) || '') && !NO_BED.test(o.name);
// how much there is of it, by what it is called: a tuft, a handful, a mat, a heap. A mat as big as he is counts as one. What has been measured already keeps its measure
const FUR = /\b(fur|wool|hair|fluff|down|feathers?)\b/i, SIZES = [[/\b(tuft|wisp|pinch|scrap|bit|shred|strand)s?\b/i, 0.15], [/\b(loop|ring|necklace|one|single)\b|\b(feather|leaf)$/i, 0.15], [/\b(thick|deep|armful|pile|heap|stack|big|great)\b/i, 1.7], [/\b(handful|clump|lump|bunch|few|some|small|little|thin)\b/i, 0.5], [/\b(bed|bedding|blanket)\b/i, 1.4]];
export const isFur = (o) => FUR.test((o && o.name) || '') && isSoft(o);
export const bulkOf = (o) => (Number.isFinite(o.bulk) ? o.bulk : (SIZES.find(([re]) => re.test(o.name || '')) || [0, 1])[1]);
// what that keeps off him: fur holds more warmth than as much of leaves
export const bedWarmth = (m) => Math.min(4.5, underHim(m).reduce((s, o) => s + bulkOf(o) * (isFur(o) ? 1.5 : 1) * 1.7, 0));
// whatever new thing of fur came out of his hands, there is no more fur in it than went in
export function measured(before, m) {
  const had = new Set(before.map((i) => i.id)), now = new Set([...(m.pack || []), ...(m.out || [])].map((i) => i.id)), gone = before.filter((i) => isFur(i) && !now.has(i.id)); if (!gone.length) return m;
  const sum = gone.reduce((s, i) => s + bulkOf(i), 0), fit = (i) => (had.has(i.id) || !isFur(i) || Number.isFinite(i.bulk) ? i : { ...i, bulk: Math.round(Math.min(sum, bulkOf(i)) * 100) / 100 });
  return { ...m, pack: (m.pack || []).map(fit), ...(m.out ? { out: m.out.map(fit) } : {}) };
}
export const whereIn = (o) => (!o || !Number.isFinite(o.x) || near(o, life.HOME) >= life.HOME.r ? null : (o.y || 0) > 0.3 ? 'ledge' : near(o, BED) < 0.72 ? 'bed' : 'floor');
const beneath = (m) => [...(m.out || []), ...(m.creations || [])].filter((o) => !o.gone && !o.dismantleAt && isSoft(o) && whereIn(o) === 'bed');
export const underHim = (m) => beneath(m).filter((o) => wetOf(o) < 45);
export const wetUnder = (m) => beneath(m).some((o) => wetOf(o) >= 45);
// the two places on the floor that are up against the back wall. The rest of the floor is not, and he is told which it is
export const byBack = (o) => whereIn(o) === 'floor' && [11, 12].some((i) => near(o, life.homeSpot(i)) < 0.4);
const AT = { back: 'on the floor by the back wall of the burrow', ledge: 'on the ledge in the burrow', floor: 'on the floor of the burrow', bed: 'on the floor at the back of the burrow' };
// where a thing lies, in words. What was put in his home before this was written down is put right here
export const atOf = (o) => (o.place === 'burrow' && o.inn && `in the ${o.inn} in the burrow`) || (o.place === 'burrow' && AT[byBack(o) ? 'back' : whereIn(o)]) || o.at2;
// whereabouts he means, by his own words: the place he names first, and only then what he says it is for
const LEDGE = /\b(ledge|shelf)\b/i, FLOOR = /\b(floor|ground|bare earth)\b/i;
const SLEEP = /\bwhere (?:i|he) (?:\w+ )?(?:sleep|lie|rest|nap|curl)\w*|\b(?:sleeping|resting) (?:place|spot|hollow|corner)\b|\b(?:my|a|the) bed\b|\bas (?:a )?bed(?:ding)?\b|\b(?:under|beneath|below) (?:me|myself|my (?:body|belly|feet))\b|\b(?:sleep|lie|rest|nap|curl up|sit) (?:down )?(?:on|in|upon)\b/i;
const NOT = /\b(?:do not|don't|not|never|off|instead of|away from)\b[^,.;]*$/i;
const says = (re, t) => { const x = re.exec(t); return !!x && !NOT.test(t.slice(0, x.index)); };
const meant = (t) => (says(SLEEP, t) ? 'bed' : says(LEDGE, t) ? 'ledge' : says(FLOOR, t) ? 'floor' : null);
// "By the back wall" names a sheltered part of the room, not the floor. Prefer the ledge there,
// but allow another spot nearby if no ledge space remains. An explicitly named surface always wins.
const BACK = /\b(?:back|rear) wall\b|\b(?:against|along|by|beside|near) (?:the |my )?(?:back|rear) of (?:the |my )?(?:burrow|home)\b/i;
export const whereabouts = (where, why = '') => meant(String(where || '')) || (says(BACK, String(where || '')) ? 'back' : null) || meant(String(why || ''));
export const saysBack = (where) => says(BACK, String(where || ''));
// is it lying already where he says he would have it. A thing he has put there is put there, and he need not do it again
export const isThere = (want, where, o) => { const w = whereIn(o); return want === 'ledge' ? w === 'ledge' : want === 'back' ? w === 'ledge' || byBack(o) : want === 'floor' ? w === 'floor' && (!saysBack(where) || byBack(o)) : want === 'bed' ? w === 'bed' : false; };
// the first free bit of it: on the floor at the back things lie close together, one half over the next; soft things that go on the floor go there
const LAID = [[0, 0], [0.34, -0.1], [-0.34, -0.1], [0.24, 0.2], [-0.24, 0.2], [0, 0.16], [0.17, -0.32], [-0.17, -0.32], [0, 0.35]];
const occupying = (out, creations, it) => [...(out || []), ...(creations || [])].filter((o) => o && !o.gone && !o.dismantleAt && o !== it && !(it && it.id != null && o.id === it.id) && whereIn(o));
// All callers count the same usable floor and ledge spots; a vanished or dismantled thing takes no room.
export function freeSpots(want, out, creations, it = null) {
  const all = occupying(out, creations, it), order = want === 'ledge' ? [0, 1, 2, 3, 4, 5, 6] : want === 'back' ? [11, 12, 7, 8, 9, 10] : [7, 8, 9, 10, 11, 12];
  return order.map(life.homeSpot).filter((p) => !all.some((o) => near(o, p) < 0.4));
}
export function roomIn(out, creations) {
  return { ledge: freeSpots('ledge', out, creations).length, floor: freeSpots('floor', out, creations).length, stores: roomInStores(out, creations) };
}
// where: his own words for the place, so that "the floor by the back wall" is that end of the floor
export function spotIn(want, it, out, creations, where = '') {
  if (want === 'store' || (want !== 'bed' && namedStore(where, out, creations))) return storeSpot(it, out, creations, where);
  return surfaceIn(want, it, out, creations, where) || (want === 'bed' ? null : storeSpot(it, out, creations) || underThings(it, out, creations));
}
function surfaceIn(want, it, out, creations, where) {
  const pile = want !== 'bed' && !(want === 'floor' && layable(it)) ? besideItsLike(it, out).find((p) => isThere(want, where, p)) : null; if (pile) return pile;
  if (want === 'floor' && saysBack(where) && !layable(it)) return freeSpots('back', out, creations, it)[0] || null;
  if (want === 'back') return freeSpots('ledge', out, creations, it)[0] || freeSpots('back', out, creations, it)[0] || null;
  const all = occupying(out, creations, it), H = life.HOME;
  if (want !== 'ledge' && layable(it)) for (const [i, [a, b]] of LAID.entries()) { const p = { x: r2(BED.x - H.oz * a + H.ox * b), z: r2(BED.z + H.ox * a + H.oz * b), y: 0.05 + i * 0.012 }; if (!all.some((o) => near(o, p) < 0.13)) return p; }
  return freeSpots(want, out, creations, it)[0] || null;
}
// laying something down in his home as part of something he tries: it is where he laid it afterwards, and not back on the ledge or in his pack
const LAY = /\b(?:lay|laying|put|putting|spread|spreading|place|placing|set|setting|move|moving|drag|dragging|pull|pulling|slide|sliding|bring|bringing|carry|carrying|pile|piling|heap|heaping|line|lining|tuck|tucking|stuff|stuffing|pad|padding|weave|weaving|cover|covering|make|making)\b/i;
// to lie down on a thing he has to have it under him, whether or not he says that he lays it there first
const LIE = /\b(?:lie|lying|sleep|sleeping|nap|napping|curl up|curling up|rest|resting|settle|settling|sit|sitting) (?:down )?(?:on|in|upon)\b/i;
export const layingIn = (req) => { const t = String((req && req.intent) || ''); if (!LAY.test(t)) return says(LIE, t) && !says(LEDGE, t) ? 'bed' : null; const w = meant(t) || (says(LIE, t) ? 'bed' : null); return w === 'ledge' && says(FLOOR, t) && !/\b(?:on|onto|to|up on) (?:the |my )?(?:earth )?ledge\b/i.test(t) ? 'floor' : w; };
// is it his own floor he is talking of, though he is somewhere else just now
export const homeWork = (req) => { const w = layingIn(req), t = `${(req && req.intent) || ''} ${((req && req.on) || []).join(' ')}`; return !!w && (/\b(burrow|home)\b/i.test(t) || w === 'bed'); };
// what he made of them in the doing (fur tucked into a loop of grass) is laid there in their place
// Whatever word he had for it, if he was told that he left them there, that is where they are
const LEFT = /\b(?:leaves?|left|lays?|laid|settles?|settled|sets?|spreads?|rests?|places?|placed)\b[^.]{0,60}\b(?:there|in place|down|floor|under him|beneath him|where he (?:lies|sleeps))\b/i;
const INTO = /\b(?:tuck|stuff|pad|line|lin|fill|push|press|pack|weav|put|lay)\w*\b.*\b(?:in|into|inside|with)\b/i, RING = /\b(loop|ring|nest)\b/i;
export function layTried(m, req, here, now, had = null, what = '') {
  const t = String((req && req.intent) || ''), told = says(LEFT, String(what || '')) ? meant(t) || meant(what) : null, want = life.inHome(here) ? layingIn(req) || told : null; if (!want) return m;
  let o = m; const why = ((/(?:,\s*|\s)((?:to see|so that|so it|so they|because|to keep)\b.+)$/i.exec(t) || [])[1] || '').replace(/[.\s]+$/, '').slice(0, 160); // what he said it was for
  const made = had ? (m.pack || []).filter((i) => !had.includes(i.id) && isSoft(i)).map((i) => i.id) : [];
  for (const id of [...(req.ids || []), ...made]) {
    const it = (o.pack || []).find((i) => i.id === id) || (o.out || []).find((i) => i.id === id && i.place === 'burrow'); if (!it || !(layable(it) || (req.ids.length === 1 && want !== 'bed')) || whereIn(it) === (want === 'ledge' ? 'ledge' : layable(it) ? 'bed' : 'floor')) continue; // a tool he used for it is not laid down with it
    const p = spotIn(want, it, o.out, o.creations); if (!p) continue;
    const { up, ...rest } = it, laid = { ...rest, ...p, ...(why ? { why } : {}), place: 'burrow', leftAt: now, seen: it.seen || { key: 'made', text: 'as you left it', at: now } }; laid.at2 = atOf(laid);
    o = { ...o, pack: (o.pack || []).filter((i) => i.id !== id), out: [...(o.out || []).filter((i) => i.id !== id), laid] };
  }
  // what he tucks into a ring of something lies in the middle of it, and not beside it
  const at = (id) => (o.out || []).find((i) => i.id === id && whereIn(i) === 'bed'), ring = INTO.test(t) ? (req.ids || []).map(at).find((i) => i && RING.test(i.name)) : null;
  if (ring) o = { ...o, out: o.out.map((i) => (i !== ring && req.ids.includes(i.id) && isSoft(i) && at(i.id) ? { ...i, x: ring.x, z: ring.z, y: r2(ring.y + 0.02) } : i)) };
  return o;
}
// one time: on 25 December he tucked the brown fur into the loop of grass, was told that he had left both there, and had them back in his pack
const TUCK_AT = 1798222036300;
export function rememberFur(m, now) {
  if (m.furKept) return m; const ids = ['w2', 'p20'], o = { ...m, furKept: true };
  return ids.every((id) => (m.pack || []).some((i) => i.id === id && i.lastUsedAt === TUCK_AT)) ? layTried(o, { ids, intent: 'tuck the brown fur into the grass loop at the back of the burrow floor, to see whether the fur keeps my belly warmer than the bare loop does' }, life.HOME, now) : o;
}
// one time: on 25 December he lay down on the oak mat and the loop of grass at the back of the burrow, and the game put the mat back on the ledge and the loop in his
// pack. Before that they had been lying in the burrow as if they were out in the rain, and were soaked. They go where he laid them, as dry as they were
const LAY_AT = 1798216887434;
export function rememberMat(m, now) {
  if (m.matKept) return m; let o = { ...m, matKept: true };
  for (const id of ['p24', 'p20']) {
    const dry = (i) => (i.id === id && /\b(oak leaves|grass stems)\b/i.test(i.name || '') && i.wet > 20 ? { ...i, wet: 14, key: 'dry' } : i); o = { ...o, pack: (o.pack || []).map(dry), out: (o.out || []).map(dry) };
    const it = (o.out || []).find((i) => i.id === id && i.place === 'burrow' && i.leftAt === LAY_AT) || (o.pack || []).find((i) => i.id === id && i.lastUsedAt === LAY_AT); if (!it || !layable(it) || whereIn(it) === 'bed') continue;
    const p = spotIn('bed', it, o.out, o.creations); if (!p) continue; const { up, ...rest } = it, laid = { ...rest, ...p, place: 'burrow', leftAt: it.leftAt || LAY_AT, seen: { key: 'dry', text: 'as you left it', at: now } }; laid.at2 = atOf(laid);
    o = { ...o, pack: o.pack.filter((i) => i.id !== id), out: [...o.out.filter((i) => i.id !== id), laid] };
  }
  return o;
}
