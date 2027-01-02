import {MEADOW_STOCK,meadowItem,meadowKind} from './meadowstock.js';
// What lies and grows on the island is so much and no more. Each place has its own store of each kind of thing, and what he takes is gone from it. Some of it comes back, always by
// something that really happens: rough seas throw up stones, shells and driftwood, a full stream rolls new cobbles down and cuts its bank, wind brings sticks down, rain makes mud, and
// what is alive grows, slowly when it is cold. What is part of the ground itself (flint in the chalk, slate, clay, ochre) does not come back. He is told none of this: he goes to
// a place and sees how much is there, and beside that how it was when he last stood there.
// Counted elsewhere, and not again here: pond reeds (docs/reeds.js), nettles (docs/nettles.js), trees (timber.js), fish (fish.js), mushrooms (fungi.js), what the sea leaves (washed.js), dead leaves under the trees (leaves.js).
import * as life from '../../docs/life.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// what brings a thing back, and how many hours of that fill an empty place again
const FULL_AFTER = { sea: 50, flood: 120, wind: 40, rain: 14, grow: 240, slow: 720, meadow: 210 };
// in this order: the first that fits is what it is. n: how much there is where nothing else is said. back: what brings it back, or nothing. at: places that have their own amount, and their own way of getting it back
const KINDS = [
  { id: 'driftwood', say: 'driftwood', re: /\bdrift ?wood\b/i, n: 6, back: 'sea', at: { shore: 14, sands: 8, blackshore: 10 } },
  { id: 'weed', say: 'seaweed', re: /\b(sea ?weed|kelp|weed|bladderwrack)\b/i, n: 40, back: 'sea' },
  { id: 'shells', say: 'shells', re: /\b(shells?|cockles?|limpets?|winkles?|barnacles?)\b/i, n: 10, back: 'sea', at: { sands: 45, shore: 24, blackshore: 24 } },
  { id: 'cones', say: 'cones', re: /\bcones?\b/i, n: 6, back: 'wind', at: { wood: 24 } },
  { id: 'bark', say: 'loose bark', re: /\b(bark|bast)\b/i, n: 6, back: 'wind', at: { wood: 16 } },
  { id: 'pumice', say: 'light stones full of holes', re: /\b(pumice|(?:stones?|rocks?) (?:full of|with) (?:tiny |small )?holes|holey stones?|floating stones?)\b/i, n: 2, back: 'sea', at: { blackshore: 20 } },
  { id: 'glass', say: 'glassy black stone', re: /\b(obsidian|(?:black|dark|volcanic) glass\w*|glassy (?:\w+ )?stones?)\b/i, n: 4, at: { blackshore: [14, 'sea'], vents: 20 } },
  { id: 'seaglass', say: 'frosted stones', re: /\bsea ?glass\b/i, n: 3, back: 'sea' },
  { id: 'flint', say: 'flints', re: /\bflints?\b/i, n: 2, at: { shore: [12, 'sea'], stream: [4, 'flood'], ridge: 18 } },
  { id: 'saltpetre', say: 'white fur on the wall', re: /\b(saltpet(?:re|er)|white (?:\w+ )?(?:crusts?|fur|needles?|frost|powder|crystals?)|cave (?:crust|fur))\b/i, n: 6, back: 'slow' },
  { id: 'sulphur', say: 'yellow crust', re: /\b(sulphur|yellow (?:crusts?|crystals?|powder|stones?))\b/i, n: 12, back: 'slow' },
  { id: 'greenstone', say: 'green stones', re: /\bgreen[- ](?:\w+[- ])?(?:stones?|rocks?|skin|crust)\b/i, n: 12 },
  { id: 'cubes', say: 'bright cubes', re: /\b(cubes?|brassy)\b/i, n: 6 },
  { id: 'quartz', say: 'white glassy stone', re: /\b(quartz|crystals?)\b/i, n: 4, at: { ridge: 10, stream: [6, 'flood'] } },
  { id: 'ochre', say: 'coloured earth', re: /\b(ochre|(?:red|yellow|orange) (?:earth|powder|clay))\b/i, n: 24 },
  { id: 'chalk', say: 'chalk', re: /\bchalk\b/i, n: 4, at: { ridge: 40 } },
  { id: 'slate', say: 'slate', re: /\bslates?\b/i, n: 2, at: { ridge: 45 } },
  { id: 'clay', say: 'clay', re: /\bclay\b/i, n: 5, at: { pond: 24, shallows: 24, marsh: 36, lake: 24, stream: [16, 'flood'], springs: 40, workshop: 12, open: 12 } },
  { id: 'mud', say: 'mud', re: /\bmud\b/i, n: 6, back: 'rain', at: { marsh: 60, lake: 30, pond: 30, shallows: 30, puddle: 10, stream: 14, springs: [60, 'slow'] } },
  { id: 'charcoal', say: 'charcoal', re: /\bcharcoal\b/i, n: 5 },
  { id: 'needles', say: 'needles', re: /\bneedles?\b/i, n: 20, back: 'grow' },
  { id: 'reeds', say: 'reeds', re: /\b(reeds?|rush(?:es)?|bulrush\w*|cattails?|sedges?)\b/i, n: 6, back: 'grow', at: { marsh: 45, stream: 8, lake: 30 } },
  { id: 'canes', say: 'canes', re: /\b(canes?|bamboo)\b/i, n: 24, back: 'slow' },
  { id: 'gourds', say: 'gourds', re: /\bgourds?\b/i, n: 6, back: 'slow' },
  { id: 'resin', say: 'resin', re: /\b(resin|sap|pitch)\b/i, n: 4, back: 'slow', at: { wood: 10 } },
  { id: 'nuts', say: 'nuts or seeds', re: /\b(acorns?|\w*nuts?|seeds?|pips?|grains?)\b/i, n: 6, back: 'grow', at: { wood: 16 } },
  { id: 'berries', say: 'berries', re: /\b(berr\w+|fruits?)\b/i, n: 4, back: 'grow', at: { berrybush: 40, grove: 40, heath: 40 } },
  { id: 'flowers', say: 'flowers', re: /\b(flowers?|blossoms?|petals?|dandelions?|heather)\b/i, n: 12, back: 'grow', at: { open: 40, heath: 60 } },
  { id: 'feathers', say: 'feathers', re: /\bfeathers?\b/i, n: 2, back: 'slow' },
  { id: 'bones', say: 'bones', re: /\b(bones?|owl pellets?)\b/i, n: 2, back: 'slow' },
  { id: 'worms', say: 'worms or grubs', re: /\b(worms?|grubs?|ants?)\b/i, n: 10, back: 'rain' },
  { id: 'roots', say: 'roots', re: /\b(roots?|bulbs?|shoots?)\b/i, n: 8, back: 'slow' },
  { id: 'moss', say: 'moss', re: /\b(moss\w*|lichens?)\b/i, n: 14, back: 'slow', at: { wood: 30, marsh: 40 } },
  { id: 'ferns', say: 'ferns', re: /\b(ferns?|bracken|ivy)\b/i, n: 6, back: 'grow', at: { wood: 26 } },
  { id: 'thorns', say: 'thorns', re: /\bthorns?\b/i, n: 10, back: 'grow' },
  { id: 'cress', say: 'cress', re: /\b(water)?cress\b/i, n: 8, back: 'grow' },
  { id: 'vines', say: 'vines', re: /\bvines?\b/i, n: 6, back: 'slow', at: { grove: 20 } },
  { id: 'sticks', say: 'loose sticks', re: /\b(sticks?|twigs?|pegs?|branch\w*|(?:dead|fire)?wood|beaters?|mallets?|willow|withy|withies)\b/i, n: 12, back: 'wind', at: { wood: 60, log: 16, hill: 5, workshop: 20, open: 40 } },
  { id: 'grass', say: 'long grass', re: /\b(grass\w*|marram|straw|fib(?:re|er)s?|flax|fluff|down)\b/i, n: 40, back: 'grow', at: { open: 120 } },
  { id: 'peat', say: 'peat', re: /\b(peat|humus)\b/i, n: 60 },
  { id: 'ground', say: 'loose earth', re: /\b(sand|earth|soil|dirt|crumbs?|towers?|dust)\b/i, n: 80, at: { sands: [400, 'sea'], shore: [80, 'sea'], blackshore: [200, 'sea'], mounds: 24 } },
  { id: 'stones', say: 'loose stones', re: /\b(stones?|pebbles?|rocks?|cobbles?|gravel|boulders?|slabs?|limestone)\b/i, n: 8, at: { shore: [60, 'sea'], stream: [40, 'flood'], ridge: 40, lake: 50, heath: 10, peak: 20, hill: 16, blackshore: [30, 'sea'], springs: 14, vents: 20, hollow: 12, workshop: 20, open: 40 } },
];
const byId = Object.fromEntries(KINDS.map((k) => [k.id, k]));
// a tree has its own, so that picking one bare leaves the next as it was
const TREE = { nuts: [3, 'grow'], needles: [10, 'grow'], flowers: [4, 'grow'], bark: [4, null], resin: [3, 'slow'], cones: [4, 'wind'], sticks: [8, 'slow'] }, isTree = (at) => /^t\d+$/.test(at);
// a square of open ground (wherever.js) has a small part of what the whole of the open has
const SQUARE = { grass: 30, flowers: 8, stones: 5, sticks: 8, clay: 3, mud: 4, ground: 40, worms: 4, roots: 3, moss: 4, feathers: 1, thorns: 3, cones: 6, needles: 10, nuts: 5 }, isSquare = (at) => /^g-?\d+_-?\d+$/.test(at);
export const kindOf = (name, at) => (at==='meadow' && meadowKind(name) ? 'meadow_'+meadowKind(name) : null) || (KINDS.find((k) => k.re.test(String(name || ''))) || {}).id || null;
export function storeOf(at, id) { if(MEADOW_STOCK[id])return at==='meadow'?MEADOW_STOCK[id]:null; const K = byId[id]; if (!K) return null; const o = isSquare(at) ? SQUARE[id] || 2 : isTree(at) ? TREE[id] || [4, 'slow'] : (K.at || {})[at] ?? K.n, [n, back] = Array.isArray(o) ? o : [o, K.back]; return { n, back: back || null, say: K.say }; }
const keyOf = (at, id) => `${at}/${id}`;
// how much there is, and what part of all there was
export function leftOf(m, at, id) { const S = storeOf(at, id); if (!S) return null; const e = (m.stock || {})[keyOf(at, id)]; return { ...S, left: e ? e.left : S.n, share: e ? clamp(e.left / S.n) : 1 }; }
export const bare = (m, at, id) => { const s = leftOf(m, at, id); return !!s && s.left < 1; };
// one of a thing, or as many as he can carry
// as many sticks as his arms go round
const ARMFUL = /\b(armfuls?|bundles?|loads?|heaps?|piles?)\b/i, ARMS = 8;
export const counted = (name, got) => (kindOf(name) === 'sticks' && ARMFUL.test(name) && got > 1 ? { n: got, loose: true } : {});
// what lies under the trees where he stands, for as long as there is plenty of it
export const fallen = (m, at) => { const s = leftOf(m, at, 'sticks'); return s && s.left >= ARMS ? ['Fallen sticks lie about under the trees here.'] : []; };
export const amountIn = (name) => (kindOf(name) === 'sticks' && ARMFUL.test(name) ? ARMS : /\b(some|a few|few|several|many|handfuls?|armfuls?|bundles?|bunch(?:es)?|piles?|heaps?|lots?|two|three|four|five|six|loads?)\b|\b(?!(?:\w*grass|moss|cress|glass)\b)\w{3,}s\b|\b(?:leaves|pebbles)\b/i.test(String(name || '')) ? 3 : 1);
const put = (m, key, e) => ({ ...m, stock: { ...(m.stock || {}), [key]: e } });
// takes it. He gets what there is, if that is less than he came for
export function take(m, at, id, n, now) {
  const s = leftOf(m, at, id); if (!s) return { m, got: n, share: 1 }; if (s.left < 1) return { m, got: 0, share: 0 };
  const got = Math.min(n, id === 'sticks' ? Math.floor(s.left) : s.left), left = r2(s.left - got), share = clamp(left / s.n); return { m: put(m, keyOf(at, id), { left, at: now, saw: share }), got, share };
}
const FEW = 0.25, FEWER = 0.6;
// how the place looks for having been picked over, as he sees it
const plural = (say) => /s$/.test(say) && !/(moss|cress|grass)$/.test(say);
const sees = (say, share, left) => { const many = plural(say); return left < 1 ? `You can see no ${say} here now. The ground is bare where you took ${many ? 'them' : 'it'} up.` : share < FEW ? `There ${many ? 'are' : 'is'} hardly any ${say} left here.` : share < FEWER ? `There ${many ? 'are fewer' : 'is less'} ${say} here than there ${many ? 'were' : 'was'}.` : null; };
// after he has taken some
export const afterwards = (at, id, share, left) => { const S = storeOf(at, id); if (!S || share >= FEW) return ''; return left < 1 ? ' That was the last there was to see.' : ' He had to look about for it. There is not much more there.'; };
const entries = (m, at) => Object.entries(m.stock || {}).filter(([k]) => k.startsWith(`${at}/`)).map(([k, e]) => [k.slice(at.length + 1), e]);
export function stockLines(m, at) { if (!at) return []; return entries(m, at).map(([id, e]) => { const S = storeOf(at, id); return S && sees(S.say, clamp(e.left / S.n), e.left); }).filter(Boolean).slice(0, 5); }
// what whoever judges a try has to know of it, so that nothing is picked up that is not there
export function forJudge(m, at) { const l = at ? entries(m, at).map(([id, e]) => [storeOf(at, id), e]).filter(([S]) => S) : [], none = l.filter(([, e]) => e.left < 1).map(([S]) => S.say), few = l.filter(([S, e]) => e.left >= 1 && e.left / S.n < FEW).map(([S]) => S.say); return `${none.length ? `. He has picked up all there was here of: ${none.join(', ')}. There is none of it to be had` : ''}${few.length ? `. Nearly all gone, for he has taken it: ${few.join(', ')}` : ''}`; }

// ---- what he comes away with from a try ----
// a new thing is off the ground if nothing of his went into it, and he was not holding the same stuff already
const PICKS = /\b(pick\w*|gather\w*|collect\w*|tak\w*|find\w*|dig\w*|scoop\w*|pull\w*|pluck\w*|fetch\w*|get|grab\w*|look\w* for|search\w*|peel\w*|strip\w*|break\w* off|snap\w* off|scrap\w*|chip\w*|pris\w*|shak\w*)\b/i;
export function pickedUp(v, held, said = '', at) { if (held.length && !PICKS.test(said)) return []; const used = (v.usedUp || []).length || (v.build || []).length, had = new Set(held.map((i) => kindOf(i.name,at)).filter(Boolean)); if (used) return []; return (v.items || []).map((i) => ({ i, id: kindOf(i.name,at) })).filter((x) => x.id && !had.has(x.id) && !(x.i.build || []).length && !((x.i.kept || {}).nettle || (x.i.kept || {}).tops)); }
const ON_TREE = new Set(['nuts', 'needles', 'flowers', 'bark', 'resin']);
// v with whatever is no longer there left out of it, and m with the rest taken from the store
export function settleTry(m, v, held, at, tree, now, said = '') {
  let o = m, items = v.items || []; const none = [];
  for (const { i, id } of pickedUp(v, held, said,at)) { const from = tree && ON_TREE.has(id) ? tree.id : at || 'open'; if (from === 'pond' || from === 'shallows' ? id === 'reeds' : false) continue; // the reeds of the pond are counted one by one
    const season=id.startsWith('meadow_')?meadowItem(i.name,now,o.weather):null; const t = season?.unavailable?{got:0,m:o}:take(o, from, id, (i.kept || {}).lumps || amountIn(i.name), now); if (t.got) o = t.m; else { none.push(storeOf(from, id).say); items = items.filter((x) => x !== i); } }
  if (!none.length) return { m: o, v }; const what = `He looked all about for ${none.join(' and ')}. There was none ready to take.`;
  return { m: o, v: { ...v, items, what: items.length ? `${v.what} ${what}` : what, ...(items.length ? {} : { effect: null, catchText: '', changes: [] }) } };
}

// ---- what he makes out of what lies about ----
const NEEDED = { cairn: ['stones'], bench: ['sticks'], hut: ['sticks'], build: ['sticks'], mound: ['ground'], sign: ['sticks'] }, LOOSE = ['stones', 'sticks', 'clay', 'leaves', 'slate', 'driftwood', 'reeds', 'grass'];
// near: other places he can get to from there, the nearest first. When there is none left where he builds, he fetches it from the next
export function takeFor(m, at, spec, now, near = []) {
  if (!['own', ...Object.keys(NEEDED)].includes(spec.kind)) return { m };
  const words = `${spec.name || ''} , ${spec.desc || ''}`.split(/[\s,.;]+/), said = [...new Set(words.map(kindOf).filter((k) => LOOSE.includes(k)))], held = new Set([...(m.pack || []), ...(((m.workshop || {}).items) || [])].map((i) => kindOf(i.name))), want = (said.length ? said : NEEDED[spec.kind] || []).filter((k) => !held.has(k) && !(k === 'reeds' && ['pond', 'shallows'].includes(at))); let o = m;
  for (const id of want) { const from = [at || 'open', ...near].find((p) => !bare(o, p, id)), t = from ? take(o, from, id, 3, now) : { got: 0 }; if (!t.got) return { short: storeOf(at || 'open', id).say }; o = t.m; } return { m: o };
}

// ---- how it comes back ----
export function rates(m) {
  const w = m.weather || {}, wind = Number(w.windKmh) || 0, t = Number(w.tempC), warm = clamp(((Number.isFinite(t) ? t : 8) - 1) / 11, 0.08, 1), storm = w.kind === 'storm';
  return { sea: storm || wind >= 40 ? 2 : wind >= 26 ? 1 : 0, flood: clamp((((m.stream || {}).level || 0) - 0.5) * 2 + 2 * ((m.stream || {}).flood || 0)), wind: wind >= 34 ? 2 : wind >= 22 ? 1 : 0.08, rain: ['rain', 'storm'].includes(w.kind) ? 1 : w.kind === 'drizzle' ? 0.5 : 0, grow: warm * (1 + 2 * ((m.stream || {}).flush || 0)), slow: warm, meadow: (w.kind==='snow'||t<=1?0:warm)*(w.kind==='rain'||w.kind==='drizzle'?1.45:1) }; // (what grows comes on fast after a flood or a thaw)
}
export function stockStep(m, at, now, keep = 400) {
  const was = m.stockAt; if (!m.stock || !Object.keys(m.stock).length) return was ? { ...m, stockAt: undefined } : m; if (!was) return { ...m, stockAt: now }; const h = Math.min(6, (now - was) / H); if (h < 0.1) return m;
  const R = rates(m), stock = {}; let events = m.events;
  for (const [k, e] of Object.entries(m.stock)) {
    const [p, id] = k.split('/'), S = storeOf(p, id); if (!S) continue; const left = S.back ? Math.min(S.n, e.left + (S.n / FULL_AFTER[S.back]) * R[S.back] * h) : e.left, share = left / S.n, x = { ...e, left: Math.round(left * 1000) / 1000 };
    if (p === at && share - (e.saw ?? 1) > 0.35) { x.saw = share; events = [...(events || []), { t: now, kind: 'found', label: `saw that there ${plural(S.say) ? 'were' : 'was'} more ${S.say} at ${(life.PLACES[p] || {}).name || 'the place'} than when he left`, text: 'He had left the place nearly bare.' }].slice(-keep); }
    if (left < S.n || (p !== at && !isTree(p) && (x.saw ?? 1) < 0.65)) stock[k] = x; // a place that has filled while he was away is kept in mind until he has seen it
  }
  return { ...m, stock, stockAt: now, ...(events ? { events } : {}) };
}
// the bush and the fruit tree feed him as well: each meal off them is a handful fewer, and there is no meal to be had off a bare one
const MEALS = { berrybush: 'berrybush:pick', grove: 'grove:pick' };
export function mealStep(sim, m, now) {
  let o = m, s = sim; for (const [at, key] of Object.entries(MEALS)) {
    const until = (s.cooldowns || {})[key] || 0, was = (m.meals0 || {})[at];
    if (until !== was) { o = { ...o, meals0: { ...(o.meals0 || {}), [at]: until } }; if (was !== undefined && until > was) o = take(o, at, 'berries', 1, now).m; }
    if (bare(o, at, 'berries') && until < now + 0.5 * H) { const next = now + H; s = { ...s, cooldowns: { ...(s.cooldowns || {}), [key]: next } }; o = { ...o, meals0: { ...(o.meals0 || {}), [at]: next } }; }
  }
  return { sim: s, m: o };
}
// what the page draws: for each place, what part of each kind is still there
export function stockPublic(m) { const o = {}; for (const [k, e] of Object.entries(m.stock || {})) { const [p, id] = k.split('/'), S = storeOf(p, id); if (S && !isTree(p)) (o[p] = o[p] || {})[id] = { share: id === 'sticks' ? Math.floor(e.left) / S.n : r2(clamp(e.left / S.n)), say: S.say, back: !!S.back }; } return o; }

export function meadowGather(m,name,now) {
  const g=meadowItem(name,now,m.weather);
  if(!g)return null;
  const id='meadow_'+g.kind;
  if(g.unavailable)return {m,fact:'Only old stems stood there. Nothing of that kind was ready to take.'};
  const t=take(m,'meadow',id,amountIn(name),now);
  return t.got?{m:t.m,item:g.item,fact:g.item.note+afterwards('meadow',id,t.share,leftOf(t.m,'meadow',id).left)}:{m,fact:'The patch had already been picked over. There was none left.'};
}
