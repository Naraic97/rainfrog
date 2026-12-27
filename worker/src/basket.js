// Weaving something that holds things, and tying sticks into something to go on his back. What it comes to is settled by what it is woven of: whether the stems bend or crack, whether there
// are enough of them, and how full of water they were, since green ones shrink as they dry and leave the weave slack. He is told none of this, only what he sees his hands do.
import { wetOf, onceDry } from './weathering.js';
import { STUFF, srcOf } from './thread.js';
import { countOf, isLot } from './sticks.js';
const nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|one|two|his)\s+/i, ''), r2 = (v) => Math.round(v * 100) / 100, has = (i, k) => (i.marks || []).includes(k);
// what can be woven. need: how wet it has to be to go round without cracking. holds: how often a first go stays together. room: how many more things he can have with him in one of these
const WEAVES = {
  willow: { re: /\bwillow\b|\b(withy|withies|osiers?)\b/i, word: 'willow', need: 34, holds: 0.6, room: 5, color: '#8f7a45', c2: '#a58f58' },
  rod: { re: /\bgreen rods?\b/i, word: 'rod', need: 34, holds: 0.5, room: 5, color: '#7a5a3c', c2: '#8f6d49' },
  vine: { re: /\b(vines?|creepers?|lianas?)\b/i, word: 'vine', need: 24, holds: 0.55, room: 4, color: '#7f7d45', c2: '#93905a' },
  bark: { re: /\bstrips? of (?:\w+ )?bark\b|\bbark strips?\b|\bbast\b/i, word: 'bark', need: 24, holds: 0.55, room: 4, color: '#6b4c34', c2: '#81603f' },
  reed: { re: /\b(reeds?|bulrush\w*|rush(?:es)?|cattails?)\b/i, word: 'reed', need: 28, holds: 0.6, room: 3, color: '#b7a45c', c2: '#c9b972' },
  grass: { re: /\b(grass\w*|straw|sedges?)\b/i, word: 'grass', need: 28, holds: 0.45, room: 2, color: '#a39a52', c2: '#b6ad68' },
};
const MADE_UP = /\b(basket|creel|mat|mats|drums?|cord|rope|string|twine|thread|loop|ring|hoop|nest|roof|pouch|sheet|paper|pad|seeds?|cutting|tree|flute|pipe|whistle|bow|cup|bowl|box|fibres?|bits?|broken|tangle|lashed|leaf mat)\b/i;
export const weaveOf = (i) => (!i || i.wv || i.sewn || i.fibre || i.brew || i.sea || i.reedpaper || has(i, 'rotten') || MADE_UP.test(nm(i)) ? null : Object.keys(WEAVES).find((k) => WEAVES[k].re.test(nm(i))) || (['hazel', 'willow'].includes(i.wood) && /\b(shoots?|rods?|stems)\b/i.test(nm(i)) ? (i.wood === 'willow' ? 'willow' : 'rod') : null));
// how many stems there are, near enough: one on its own is one, a few are some, and a bundle is a good many
const stems = (i) => (Number.isFinite(i.n) ? i.n : /\b(bundle|armful|bunch|sheaf|heap|pile|lots)\b/i.test(nm(i)) ? 6 : /\b(handful|several)\b/i.test(nm(i)) ? 4 : /\b(some|few)\b|s$|(?:reeds|rushes|vines|shoots|rods|stems|strips|withies|osiers|grass|straw)\b/i.test(nm(i)) ? 3 : 1);
const ENOUGH = 5;
export const isBind = (i) => !!i && !i.wv && !i.sewn && /\b(cord|string|twine|rope|thongs?|laces?|sinew|ribbon|vines?|strips?|rawhide)\b/i.test(nm(i)) && !/\b(basket|drum|bow|bark strips? mat)\b/i.test(nm(i));
const isStick = (i) => !!i && !i.wv && /\b(sticks?|branch\w*|rods?|poles?|staves?|canes?)\b/i.test(nm(i)) && !/\b(short|broken|split|small|drill|drum|bow|lashed|charred|burnt|handful|pieces)\b/i.test(nm(i));
const WEAVE = /\b(weav\w*|wove|woven|plait\w*|interlac\w*|in and out|over and under|under and over|basket|creel|pannier)\b/i, HOLDS = /\b(baskets?|creel|pannier|bag|carry\w*|hold\w*|put (?:\w+ )?(?:things|it all|them) in|container|vessel|sides?|deep|bowl|hollow)\b/i;
const OTHER = /\b(trap|weel|net|mats?|doors?|screens?|walls?|roof|hurdle|fence|hats?|boat|raft|sail|beds?|bedding|curtain|cloth|daub|shelter|house|windbreak|catch\w*|fish\w*)\b/i, EMPTY = /\b(empty|look (?:at|in)|fill\w*|put\w* .* in(?:to)? (?:the|my) basket)\b/i;
const FRAME = /\b(frames?|rack|ladder|back ?pack|pack ?board)\b/i, LOAD = /\b(carry\w*|load\w*|my back|his back|shoulders?|on (?:my|the) back|haul\w*|bear)\b/i, NO_FRAME = /\b(drum|skin|hide|dry|drying|roof|shelter|wall|door|loom|raft|bed|smok\w*)\b/i;
const LOOPS = /\b(straps?|loops?|handles?|sling|shoulders?|arms? through|on (?:my|his) back|hang\w*|carry by)\b/i, TIGHTEN = /\b(tighten\w*|push\w*|press\w*|beat\w*|tap\w*|pack\w*|squeez\w*|mend\w*|re-?weav\w*|work\w*|close up|firm\w*)\b/i;
const hash = (t) => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) % 99991; return h % 997; };
export const slackNow = (i) => !!(i && i.wv && i.wv.green && wetOf(i) < 30);
// what a woven thing that he did not make here looks to be made of, from its own words
export const clothOf = (i) => { const t = `${nm(i)} ${i.note || ''}`, of = Object.keys(WEAVES).find((k) => WEAVES[k].re.test(nm(i))) || Object.keys(WEAVES).find((k) => WEAVES[k].re.test(t)) || (/\b(sticks?|twigs?|hazel|rods?)\b/i.test(t) ? 'rod' : 'willow'); return { of, rough: 0.6, c: WEAVES[of].color, c2: WEAVES[of].c2, t: WEAVES[of].color, s: hash(`${i.id || ''}${nm(i)}`) }; };
export const lookOf = (w) => ({ v: 3, parts: [], bit: { k: 'woven', ...w } });
// ---------- how much more he can have with him ----------
// a basket somebody gave him is a basket as well. One that has other things put by in it, or has gone rotten, is no use for this
const GIVEN = /^(?:an? |the |my )?(?:[\w'-]+ ){0,4}(?:basket|creel|rucksack|backpack|knapsack|satchel)$/i, SPOILT = /\b(broken|crushed|torn|flat|trap|toy|tiny|unfinished)\b/i;
export const basketRoom = (i) => {
  if (has(i, 'rotten') || (i.holds || []).length || i.sea || i.brew) return 0; const w = i.wv;
  if (w && w.as === 'basket') return Math.max(1, WEAVES[w.of].room - (w.small ? 1 : 0) - (w.loop ? 0 : 1) - (slackNow(i) ? 1 : 0));
  return !w && GIVEN.test(nm(i)) && !SPOILT.test(nm(i)) ? 3 : 0;
};
const frameRoom = (i, basket) => (!i.wv || i.wv.as !== 'frame' || has(i, 'rotten') ? 0 : !i.wv.loop || slackNow(i) ? 1 : basket ? 4 : 3);
const onHead = (i) => !!(i && i.wv && i.wv.as === 'hat' && i.wv.on); // what is on his head is not in his hands, and is not put down to make room
export const isCarrier = (i) => basketRoom(i) > 0 || frameRoom(i) > 0 || onHead(i);
export const bearing = (pack) => { const b = Math.max(0, ...(pack || []).map(basketRoom)); return b + Math.max(0, ...(pack || []).map((i) => frameRoom(i, b > 0))) + ((pack || []).some(onHead) ? 1 : 0); };
// ---------- one go at it ----------
const spend = (o, i) => { const n = Number.isFinite(i.left) ? i.left : 1; if (n > 1) o.edit[i.id] = { ...(o.edit[i.id] || {}), left: n - 1 }; else o.used.push(i.id); };
const colorOf = (i) => (STUFF[srcOf(i)] || { color: '#8d8a4c' }).color;
const triesAt = (m, re) => (m.tries || []).filter((t) => t && re.test(String(t.intent || ''))).length;
const inIt = (m, items) => { const l = (m.pack || []).filter((i) => !items.some((x) => x.id === i.id) && !i.wv && !i.sewn).slice(0, 2).map((i) => `the ${bare(nm(i))}`); return l.length ? `He put ${l.join(' and ')} in it and lifted, and ${l.length > 1 ? 'they' : 'it'} came up with it.` : 'He put a stone in it and lifted, and the stone came up with it.'; };
const plainly = (i) => bare(nm(i)).replace(/^(?:length|piece|bit|strand)s? of /i, '');
const slung = 'He put his arms through the loops, and it hung at his back, and both his hands were empty.';
const loopSays = 'He put his arms through, and it sat on his back, and both his hands were empty.';
function noteFor(w, by) {
  if (w.as === 'frame') return `${w.n > 3 ? 'Four' : 'Three'} sticks tied where they cross, so that it stays flat and does not fold up. ${w.loop ? 'Two loops hang from it, wide enough for his arms.' : 'There is nothing to hold it by but the sticks.'}`;
  return `${{ willow: 'Thin shoots', rod: 'Brown rods', vine: 'Vines', bark: 'Strips of bark', reed: 'Flattened reeds', grass: 'Twists of grass' }[w.of]} going in and out of one another, up from a round bottom. ${w.rough > 0.55 ? 'It leans, and the gaps are not all the same.' : 'The rows lie close.'} ${w.sling ? `Two long loops ${by ? `of ${by} ` : ''}hang from one side of the rim.` : w.loop ? 'Some of the ends go over the top to the other side, for a handle.' : 'It has no handle.'}`;
}
function frame(m, items, said, rnd) {
  const R = (o) => ({ used: [], edit: {}, made: [], ...o }), sticks = items.filter(isStick), n = sticks.reduce((a, i) => a + (isLot(i) ? countOf(i) : 1), 0), binds = items.filter((i) => isBind(i) && !sticks.includes(i)); if (!sticks.length) return null;
  if (!binds.length) return R({ got: false, fact: 'He laid the sticks across one another. They lay very well until he picked them up, and then he had one stick in his hand and the rest round his feet.' });
  if (n < 3) return R({ got: false, fact: 'He tied them where they crossed. It held at the knot, and then the two sticks folded shut on one another like a beak. He opened them, and they folded again.' });
  const bind = binds[0], dry = srcOf(bind) === 'vine' && wetOf(bind) < 22; if (dry) return R({ got: false, fact: `The ${bare(nm(bind))} cracked at the first turn round the sticks, and would not be drawn tight.` });
  const before = triesAt(m, /\bframe|\bback\b/i), o = R({}); if (rnd() > Math.min(0.95, 0.5 + 0.18 * before)) return R({ got: false, fact: 'He tied two corners, and by the time he came to the third the first had slipped along the stick. He lifted it, and it leaned over sideways and lay down.' });
  for (const s of sticks) o.used.push(s.id); spend(o, bind); const second = binds[1] || (Number.isFinite(bind.left) && bind.left > 1 ? bind : null), loop = LOOPS.test(said) && !!second; if (loop) { if (second === bind) { if (bind.left > 2) o.edit[bind.id] = { left: bind.left - 2 }; else { delete o.edit[bind.id]; o.used.push(bind.id); } } else spend(o, second); }
  const w = { as: 'frame', of: 'rod', n: Math.min(4, n), loop: loop ? 1 : 0, rough: r2(Math.max(0.1, 0.8 - 0.15 * before)), c: '#7d6244', c2: '#94754f', t: colorOf(bind), s: hash(sticks.map((s) => s.id).join() + said), ...(srcOf(bind) === 'vine' ? { green: 1 } : {}) };
  return { ...o, got: true, made: [{ name: loop ? 'a stick frame with two shoulder loops' : 'a frame of crossed sticks', note: noteFor(w), traits: ['stiff', 'light', 'long'], model: lookOf(w), wet: w.green ? wetOf(bind) : Math.max(...sticks.map(wetOf)), kept: { wv: w, wood: undefined } }],
    fact: `${n > 3 ? 'He tied the sticks where they crossed, and put the last one slantwise from corner to corner.' : 'He tied two of them together at the top and the third across below, so that there were three corners.'} After that it did not fold. ${loop ? loopSays : LOOPS.test(said) ? 'There was nothing left to make a loop with, so he stood holding it in front of him with both arms.' : 'He stood holding it in front of him with both arms.'}` };
}
export function work(m, req, items, rnd = Math.random) {
  const said = String(req.intent || ''), R = (o) => ({ used: [], edit: {}, made: [], ...o }), it = items.find((i) => i.wv && i.wv.as !== 'hat');
  // something he has woven or tied already
  if (it) {
    const w = it.wv, bind = items.find((i) => i !== it && isBind(i)), re = (nw, extra = {}) => ({ [it.id]: { wv: nw, note: noteFor(nw, bind ? plainly(bind) : ''), base: undefined, done: [], model: lookOf(nw), modelRev: undefined, ...extra } });
    if (slackNow(it) && TIGHTEN.test(said) && !/\bbreak|burn\b/i.test(said)) return R({ got: true, edit: re({ ...w, green: 0 }), fact: w.as === 'frame' ? 'He undid each corner, pulled it hard, and tied it again. It has stopped shrinking now, and nothing moved when he shook it.' : 'He pushed the rows down on one another, all the way round, and they went down a long way. There was room at the top for the ends to go in again. Nothing moved after that.' });
    if (LOOPS.test(said) && bind && !w.loop) { const o = R({ got: true }); spend(o, bind); const nw = { ...w, loop: 1, ...(w.as === 'basket' ? { sling: 1 } : {}), t: colorOf(bind) }; return { ...o, edit: { ...o.edit, ...re(nw, w.as === 'frame' ? { name: 'a stick frame with two shoulder loops' } : {}) }, fact: w.as === 'frame' ? `He tied the ${bare(nm(bind))} on in two loops. ${loopSays}` : `He tied the ${bare(nm(bind))} on at the rim, in two loops. ${slung}` }; }
    return null;
  }
  if (FRAME.test(said) && LOAD.test(said) && !NO_FRAME.test(said)) return frame(m, items, said, rnd);
  if (!WEAVE.test(said) || !HOLDS.test(said) || OTHER.test(said) || EMPTY.test(said)) return null;
  const all = items.map((i) => ({ i, k: weaveOf(i) })).filter((x) => x.k); if (!all.length) return null;
  const W = all.map((x) => WEAVES[x.k]), stiff = all.find((x, n) => wetOf(x.i) < W[n].need); // the driest of them is what cracks
  if (stiff) return R({ got: false, fact: { reed: 'The reeds were dry. Each one went flat and split where it had to turn, and he had a heap of sharp corners.', grass: 'The grass was dry, and it broke at every turn.' }[stiff.k] || `The ${bare(nm(stiff.i))} would not go round. At the first turn it cracked across, and stood out stiff on both sides of the crack.` });
  const count = all.reduce((a, x) => a + stems(x.i), 0); if (count < 3) return R({ got: false, fact: 'He bent it round until the ends met, and tucked one behind the other. It was a ring. There was nothing to go across it.' });
  if (count < ENOUGH) return R({ got: false, fact: 'He laid some of them across the others and went round with the rest, in and out. It made a small round bottom with ends sticking up all about it, and then there was nothing left to go round with. When he let go it slid apart.' });
  const before = triesAt(m, /\b(weav\w*|basket)\b/i), main = all.reduce((a, x) => (WEAVES[x.k].room < WEAVES[a.k].room ? x : a)), K = WEAVES[main.k];
  if (rnd() > Math.min(0.96, K.holds - 0.15 + 0.17 * before)) return R({ got: false, fact: ['The bottom came out well enough. When he turned the ends up to make a side they sprang out flat again, one after another, faster than he could catch them.', 'He went in and out, and round again, and the second row lay exactly on the first and not between. He pulled one end, and all of it came out in his hand.'][before % 2] });
  const other = all.find((x) => x.k !== main.k), ties = items.find((i) => !all.some((x) => x.i === i) && isBind(i)), wants = LOOPS.test(said), own = wants && !ties && ['willow', 'rod', 'vine'].includes(main.k) && count >= ENOUGH + 1, loop = (wants && !!ties) || own, small = /\b(small|little|tiny)\b/i.test(said) || count < 6, o = R({});
  for (const x of all) o.used.push(x.i.id); if (loop && ties) spend(o, ties);
  const green = !all.every((x) => onceDry(x.i) || has(x.i, 'dead')), w = { as: 'basket', of: main.k, small: small ? 1 : 0, deep: /\b(deep|tall|high)\b/i.test(said) ? 1 : 0, loop: loop ? 1 : 0, ...(loop && ties ? { sling: 1 } : {}), rough: r2(Math.max(0.08, 0.85 - 0.18 * before)), c: K.color, c2: other ? WEAVES[other.k].color : K.c2, t: loop && ties ? colorOf(ties) : K.color, s: hash(all.map((x) => x.i.id).join() + said), ...(green ? { green: 1 } : {}) };
  const wet = r2(all.reduce((a, x) => a + wetOf(x.i), 0) / all.length);
  return { ...o, got: true, made: [{ name: `a ${small ? 'small ' : ''}woven ${K.word} basket`, note: noteFor(w, loop && ties ? plainly(ties) : ''), traits: ['hollow', 'light', ...(K.room > 4 ? ['tough'] : [])], model: lookOf(w), wet, kept: { wv: w, wood: undefined } }],
    fact: `He laid some across the others and went round and round them, in and out, and then bent the ends up and went on. It took a long time and it leaned to one side, but it stayed. ${inIt(m, items)}${loop && ties ? ` ${slung}` : loop ? ' It hung from his arm by the handle.' : ''}` };
}
// what can be seen of one, when he looks at what he has
export const saysWoven = (i) => (!i || !i.wv ? '' : slackNow(i) ? (i.wv.as === 'frame' ? 'The ties have shrunk, and the corners move.' : 'It has dried, and there are gaps between the rows that were not there before. Small things could fall through.') : '');
export function wovenNow(i) { if (!i || !i.wv) return i; const slack = slackNow(i) ? 1 : 0; return { ...i, model: lookOf({ ...i.wv, slack, ...(i.tarred ? { tar: 1 } : {}) }) }; }
