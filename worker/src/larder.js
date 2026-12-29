// What comes of having more to eat than he can eat. A hot fire cooks whatever blunders into it; cooked food is soft and wet and goes bad like any other; and food that is
// left lying is food for somebody else as well. Each thing that goes well for him brings the next trouble along with it, and what he does about that is his own affair.
// Nothing here is told to him: he finds crumbs, or a thing gone bad, or a pot that nobody has been able to get into.
import { unlessNot } from './trip.js';
import * as life from '../../docs/life.js';
import { owlAt } from '../../docs/owl.js';
import { alight } from './fire.js';
import { kindOf, wetOf, airAt, weather1, plantable } from './weathering.js';
import { POT, FLAT, LEAKS } from './salt.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, ''), listed = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const MOST = 4; // things that go into one pot
const NOTFOOD = /\b(wing case|shells?$|cups?|husks?|stones?|cinder)\b/i, LID = /\b(leaf|leaves|bark|hide|skin|cloth|leather|slate|slabs?|stones?|lids?|wood|clay|tiles?|dish|plate|saucer)\b/i, HARD = /\b(slate|slabs?|stones?|clay|tiles?|dish|plate|saucer|fired)\b/i;
export const isFood = (i) => !!i && !i.brew && !i.sea && !i.holds && !i.art && !NOTFOOD.test(i.name || '') && (['food', 'seed'].includes(kindOf(i.name).id) || !!i.cooked || !!i.fungus || /\bpips?\b/i.test(i.name || ''));
// what somebody gave him is his, and no mouse has it, though it is good to eat: not from where it lies, and not out of a pot
export const isGift = (i) => !!i && (['visitor', 'quill'].includes(i.from) || ['you', 'quill'].includes((i.src || {}).by));
const mousy = (i) => isFood(i) && !isGift(i);
export const isPot = (i) => !!i && POT.test(i.name || '') && !i.brew && !i.sea && !i.cooked && !/\b(drums?|snail|acorn|crushed)\b/i.test(i.name || '') && !FLAT.test(i.name || '') && !['food', 'seed'].includes(kindOf(i.name).id) || (!!i && /\bbasket\b/i.test(i.name || '') && !/\btrap\b/i.test(i.name || ''));
// anything else small enough to go down into a pot: charcoal, shells, feathers, chips of flint, clay, sand. Not what is alight, or wet stuff in a pot of its own, nor what is long, wide or big
const SMALL = /\b(charcoal|coals?|ash|ashes|cinders?|shells?|feathers?|down|fluff|fur|wool|hair|chips?|flakes?|splinters?|shavings?|tinder|flints?|pebbles?|stones?|beads?|rings?|clay|sand|salt|earth|mud|lime|ochre|chalk|resin|pitch|wax|gum|moss|lichen|petals?|leaves|leaf|bark|cones?|acorns?|nuts?|hazelnuts?|bones?|teeth|tooth|claws?|scales?|pellets?|thread|twine|cord|string|scraps?|bits?|crumbs?|powder|dust|pigment|spring|button|coins?|needles?|awl|hooks?|glass|knobs?|lumps?)\b/i;
const LARGE = /\b(big|large|huge|heavy|great|long|wide|broad|heap|slabs?|boulders?|sticks?|branch(?:es)?|poles?|logs?|planks?|boards?|beams?|panels?|spears?|arrows?|bows?|staffs?|rods?|antlers?|mats?|sheets?|hides?|cloaks?|hats?|baskets?|traps?|nets?|drums?|stools?|chairs?|shelters?|walls?|screens?|frames?|axes?|hammers?|books?|snow globe|speaker|bundles?|armfuls?|tiles?)\b/i, FINE = /\b(sand|ash|ashes|dust|powder|salt|lime|pigment)\b/i, FLAMES = /\b(light|lit|burn\w*|spark\w*|smoulder\w*|ember|fire|flame\w*|kindl\w*|smok\w*)\b/i;
const SHELL = /\bshells?\b/i;
export const fitsIn = (i) => !!i && !isFood(i) && (!isPot(i) || SHELL.test(i.name)) && !i.holds && !i.sea && !i.brew && !i.art && !i.asm && !(i.ember > 0) && SMALL.test(i.name || '') && !LARGE.test(i.name || '') && !(i.lots > 3);
const bad = (i) => (i.marks || []).includes('rotten'), hard = (l) => !!l && (l.fired || HARD.test(l.name || ''));
const FISHY = /\b(fish|shrimps?|crayfish|crabs?|meat|worms?|beetles?|grubs?)\b/i;
export const worth = (i) => Math.round((FISHY.test(i.name) ? 12 : kindOf(i.name).id === 'seed' ? 8 : 10) * Math.min(3, i.lots || 1) * (i.cooked ? 1.45 : 1));
const loose = ({ id, at, uses, x, z, y, place, at2, leftAt, seen, up, wild, goneAt, of, where, from, looked, ignored, lastUsedAt, key, gone, ...i }) => i; // the thing itself, without where it was
const back = (i) => ({ ...loose(i), note: i.note || '', traits: i.traits || [], kept: loose(i) });
// ---- one try to do with it: put away, covered, looked at, taken out, eaten ----
const AWAY = /\b(put\w*|keep\w*|stor\w*|fill\w*|plac\w*|drop\w*|tip\w*|pack\w*|hid\w*|stow\w*|sav\w*|lay\w*|leav\w*|stash\w*|pour\w*)\b/i, WET = /\b(crush\w*|mash\w*|squash\w*|squeez\w*|press\w*|soak\w*|steep\w*|mix\w*|stir\w*|pound\w*|grind\w*|juice|water|brine|sea|brew\w*|paint\w*|dye\w*|boil\w*|stew\w*|cook\w*|warm\w*|heat\w*)\b/i;
const COVER = /\b(cover\w*|lid|close\w*|shut\w*|seal\w*|over|on top|weigh\w*|keep .* out|tie\w*)\b/i, TAKE = /\b(take|taking|get|tip|empty|remove|lift|pull|fetch|uncover|out of)\b/i, LOOK = /\b(look\w*|open\w*|check\w*|see|peer\w*|smell\w*|sniff\w*)\b/i, EAT = /\b(eat\w*|ate|swallow\w*|gulp\w*|bite|chew\w*|taste|nibble\w*)\b/i, OTHERS = /\b(quill|hedgehog|mouse|mice|bird|feed)\b/i;
const eaten = (i) => (bad(i) ? { comfort: -10, belly: 2, fact: 'It had gone soft, and it was wrong the moment it was in his mouth. He got most of it out again.' } : { comfort: i.cooked ? 6 : 2, belly: worth(i), fact: i.cooked ? (wetOf(i) < 26 ? 'It was tough and dark, and he had to pull at it. Then the taste came, smoke and all, and went on for a long time.' : 'It came apart in his mouth, soft all through, and tasted of far more than it ever had raw.') : wetOf(i) < 26 ? 'Small and tough, and sweeter than it looked. It took a good deal of chewing.' : 'It was as good as on the day he put it there.' });
export function work(m, sim, req, items, targets, room = 0) {
  const said = String(req.intent || ''), R = (o) => ({ used: [], edit: {}, made: [], ...o }); if ((targets || []).some((t) => t.type === 'fire') || OTHERS.test(said)) return null;
  const pot = items.find((i) => i.holds) || items.find((i) => isPot(i) && !SHELL.test(i.name)) || items.find(isPot), foods0 = items.filter((i) => i !== pot && isFood(i)), over = COVER.test(said), stuff = pot && !(pot.sea || pot.brew) && !FLAMES.test(said) && /\b(in|into|inside|fill\w*)\b/i.test(said) ? items.filter((i) => i !== pot && fitsIn(i) && !(LID.test(i.name) && (over || foods0.length))) : [], foods = [...foods0, ...stuff], lid = items.find((i) => i !== pot && !foods.includes(i) && !isPot(i) && LID.test(i.name || '')) || items.find((i) => i !== pot && !foods.includes(i) && !i.holds && /\b(lid|dish|plate|saucer)\b/i.test(i.name || ''));
  // the first cooked thing he eats that is not a fish (those are in fish.js)
  if (!pot || (!pot.holds && EAT.test(unlessNot(said)))) { const f = foods.find((i) => i.cooked && !i.fungus); return f && EAT.test(unlessNot(said)) ? R({ used: [f.id], ...eaten(f) }) : null; }
  const inIt = (pot.holds || []).filter((x) => !x.gone), P = bare(pot.name);
  if (inIt.length && !foods.length) {
    if (EAT.test(unlessNot(said))) { const f = inIt.filter(isFood).find((x) => bare(x.name).split(/\s+/).some((w) => w.length > 3 && new RegExp(`\\b${w.replace(/[^\w]/g, '')}`, 'i').test(said))) || inIt.find(isFood); if (!f || f.fungus) return null; const left = pot.holds.filter((x) => x !== f); return R({ edit: { [pot.id]: { holds: left.length || pot.lid ? left : undefined } }, ...eaten(f) }); }
    if (TAKE.test(said) && !(lid && COVER.test(said))) {
      const named = inIt.filter((x) => bare(x.name).split(/\s+/).some((w) => w.length > 3 && !bare(pot.name).includes(w) && new RegExp(`\\b${w.replace(/[^\w]/g, '').replace(/s$/, '')}`, 'i').test(said))), want = named.length ? named : inIt, out = want.slice(0, Math.max(0, room)), left = inIt.filter((x) => !out.includes(x)); if (!out.length) return R({ fact: 'He had no hand free to take it with.' }); const off = pot.lid && !left.length && room > out.length;
      return R({ edit: { [pot.id]: { holds: left.length || (pot.lid && !off) ? left : undefined, ...(off ? { lid: undefined, gnawed: undefined } : {}) } }, made: [...out, ...(off ? [pot.lid] : [])].map(back), fact: `He reached in and took out ${listed(out.map((x) => x.name))}. ${out.some(bad) ? 'The smell came up with it. Some of it has gone bad.' : 'It is just as he put it in.'}` });
    }
  }
  if (lid && pot.holds && !foods.length && COVER.test(said)) return R({ used: [lid.id], edit: { [pot.id]: { lid: loose(lid), gnawed: undefined } }, ...(pot.lid && room > 0 ? { made: [back(pot.lid)] } : {}), fact: shutSays(lid, P) });
  if (!foods.length || !AWAY.test(said) && !COVER.test(said) || WET.test(said) || !/\b(in|into|inside|fill\w*|away|safe|stor\w*|keep\w*|pack\w*|stow\w*|hid\w*|cover\w*)\b/i.test(said)) return pot.holds && LOOK.test(said) && inIt.length ? R({ fact: `He looked in. ${listed(inIt.map((x) => `${x.name}${bad(x) ? ', gone bad' : ''}`)).replace(/^\w/, (c) => c.toUpperCase())}.` }) : null;
  if (LEAKS.test(pot.name) && !/\bbasket\b/i.test(pot.name)) return null;
  if (kindOf(pot.name).id === 'clay' && !pot.fired && wetOf(pot) > 45) return R({ fact: `The ${P} was still soft. Its side leaned out as soon as there was anything against it, and he took it all out again before it fell.` });
  if (stuff.some((x) => FINE.test(x.name)) && /\bbasket\b/i.test(pot.name)) return R({ fact: `It ran out through the sides of the ${P} as fast as he put it in, and lay on the ground under it. He scraped it together again.` });
  const free = MOST - inIt.length, goes = foods.slice(0, Math.max(0, free)); if (!goes.length) return R({ fact: `The ${P} was full already. What he laid on top rolled off again.` });
  const cover = lid && (COVER.test(said) || !pot.lid) ? lid : null;
  return R({ used: [...goes.map((x) => x.id), ...(cover ? [cover.id] : [])], edit: { [pot.id]: { holds: [...inIt, ...goes.map(loose)], ...(cover ? { lid: loose(cover), gnawed: undefined } : {}) } }, ...(cover && pot.lid && room > 0 ? { made: [back(pot.lid)] } : {}), fact: `${listed(goes.map((x) => x.name)).replace(/^\w/, (c) => c.toUpperCase())} went into the ${P}${goes.length < foods.length ? ', and then there was no room for more' : ''}. ${wetOf(pot) > 45 && stuff.length ? `The inside of the ${P} is damp. ` : ''}${cover ? shutSays(cover, P) : pot.lid ? `He put the ${bare(pot.lid.name)} back over it.` : 'It is open at the top, and he can see them lying there.'}` });
}
const shutSays = (l, P) => (hard(l) ? `The ${bare(l.name)} sat down on the ${P} with a clack, and it was dark in there.` : `He pressed the ${bare(l.name)} down over the ${P} all round the edge.`);
// ---- how much of it he sees ----
export const holdsText = (i) => { const l = (i.holds || []); return i.holds ? `. ${l.length ? `In it: ${listed(l.map((x) => `${x.name}${bad(x) ? ' (gone bad)' : ''}`))}` : 'There is nothing in it'}${i.lid ? `. The ${bare(i.lid.name)} lies over it${i.gnawed ? ', and something has gnawed at the edge' : ''}` : ''}` : ''; };
// ---- time passing: what is in the pots, who comes for what lies about, and what he finds when he gets back ----
const BLACK = 'a few small black grains, no bigger than seeds';
const night = (now) => life.daylight(now) < 0.35;
const safeSpot = (m, i) => ['puddle', 'pond', 'shallows', 'stream', 'marsh', 'lake'].includes(i.place) || (m.fires || []).some((f) => alight(f) && d2(f, i) < 2.6);
// everything to eat that is lying anywhere but on his back
function stores(m, now) {
  const S = life.PLACES.workshop, L = [], add = (i, list, at) => { if (i.wild || i.gone || i.caught || i.bait || now - (i.leftAt || i.at || now) < 5 * H) return; if (i.holds ? i.holds.some((x) => !x.gone && mousy(x)) : mousy(i) && !bad(i)) L.push({ i, list, at }); };
  for (const i of m.out || []) if (Number.isFinite(i.x) && !safeSpot(m, i)) add(i, 'out', i); for (const i of (m.workshop || {}).items || []) if (['shelf', 'bench'].includes(i.where)) add(i, 'shed', S); return L;
}
const change = (m, s, f) => (s.list === 'out' ? { ...m, out: m.out.map((i) => (i.id === s.i.id ? f(i) : i)) } : { ...m, workshop: { ...m.workshop, items: m.workshop.items.map((i) => (i.id === s.i.id ? f(i) : i)) } });
function mouseComes(sim, m, now, dt, rnd) {
  const p = life.pose(sim, now), k = m.mice || {}, L = stores(m, now).filter((s) => p.sleeping || d2(p, s.at) > 4), smell = L.reduce((a, { i }) => a + (i.holds || [i]).filter(mousy).reduce((b, x) => b + (x.cooked || FISHY.test(x.name) ? 1.6 : 1), 0) * (i.lid ? 0.75 : 1), 0);
  if (!L.length || smell < (m.cookedAt ? 1.4 : 3) || now - (k.last || 0) < 4 * H) return m; const o = owlAt(now, sim.seed || 1337, m.trees || {});
  if (rnd() > dt * 0.05 * Math.min(6, smell) * (night(now) ? 1.6 : 0.6) * (o && o.perched ? 0.3 : 1)) return m;
  const s = L[Math.floor(rnd() * L.length)], mark = (took) => ({ ...k, last: now, n: (k.n || 0) + (took ? 1 : 0), ...(took && plantable(took) && !bad(took) ? { hid: [...(k.hid || []), { at: now, ...loose(took) }].slice(-3) } : {}) });
  if (!s.i.holds) return { ...change(m, s, (i) => ({ ...i, gone: now })), mice: mark(s.i) };
  if (s.i.lid && hard(s.i.lid)) return { ...change(m, s, (i) => ({ ...i, tried: now })), mice: mark(null) };
  if (s.i.lid && !s.i.gnawed) return { ...change(m, s, (i) => ({ ...i, gnawed: now })), mice: mark(null) };
  const x = s.i.holds.find((y) => !y.gone && !bad(y) && mousy(y)); if (!x) return m; return { ...change(m, s, (i) => ({ ...i, holds: i.holds.map((y) => (y === x ? { ...y, gone: now } : y)) })), mice: mark(x) };
}
const hit = (i) => !!i.gone || !!i.tried || (i.holds || []).some((x) => x.gone);
// he is there and looks: what is gone is gone, and what is left of it is on the ground
export function find(m, now, here = () => true, keep = 400) {
  const S = life.PLACES.workshop, l = [...(m.pack || []).filter(hit), ...(m.out || []).filter((i) => hit(i) && here(i)), ...((m.workshop || {}).items || []).filter((i) => hit(i) && here(S))]; if (!l.length) return m;
  const ids = new Set(l.map((i) => i.id)), tidy = (list) => list.flatMap((i) => (!ids.has(i.id) || !hit(i) ? [i] : i.gone ? [] : [{ ...i, tried: undefined, ...(i.holds ? { holds: i.holds.filter((x) => !x.gone) } : {}) }]));
  const lost = l.filter((i) => i.gone), pots = l.filter((i) => !i.gone && (i.holds || []).some((x) => x.gone)), kept = l.filter((i) => !i.gone && i.tried && !(i.holds || []).some((x) => x.gone)), says = [];
  if (lost.length) says.push([`went to where he had left ${listed(lost.map((i) => i.name))}, and there was nothing there`, `Only crumbs, and ${BLACK}. He had not eaten it.`]);
  for (const i of pots) says.push([`looked into ${i.name}, and some of what he had put there was gone`, `${i.lid ? `There was a hole in the ${bare(i.lid.name)}, with tiny tooth marks all round the edge of it. ` : ''}${listed(i.holds.filter((x) => x.gone).map((x) => x.name)).replace(/^\w/, (c) => c.toUpperCase())}: gone. In the bottom lay crumbs, and ${BLACK}.`]);
  for (const i of kept) says.push([`found small scratches all round ${i.name}`, `Somebody had been at it, and there were ${BLACK} on the ground beside it. The ${bare(i.lid ? i.lid.name : 'cover')} had not moved, and everything was still inside.`]);
  const took = lost.length + pots.length, r = m.robbed || { n: 0 };
  return { ...m, pack: tidy(m.pack || []), out: tidy(m.out || []), ...(m.workshop ? { workshop: { ...m.workshop, items: tidy(m.workshop.items) } } : {}), events: [...(m.events || []), ...says.map(([label, text], i) => ({ t: now + i, kind: 'found', label, text }))].slice(-keep), robbed: { at: now, n: r.n + (took ? 1 : 0), text: says.map(([a, b]) => `You ${a.replace(/\bhe had\b/g, 'you had')}. ${b.replace(/\bHe had\b/g, 'You had')}`).join(' ') }, ...(m.nextThinkAt ? { nextThinkAt: Math.min(m.nextThinkAt, now + 90_000) } : {}) };
}
// against the wet side of a pot a dry thing takes up some of it
const soaked = (pot, x, dt) => { const p = Math.min(65, wetOf(pot)), w = wetOf(x); return p > 45 && w < p ? { ...x, wet: Math.round((w + (p - w) * (1 - Math.exp(-dt / 8))) * 10) / 10 } : x; };
export const missing = (m, ids) => [...(m.out || []), ...((m.workshop || {}).items || [])].filter((i) => i.gone && (ids || []).includes(i.id));
export function step(sim, m, now, rnd = Math.random) {
  const p = life.pose(sim, now), dt = Math.min(1, Math.max(0, (now - (m.larderAt || now)) / H)); let o = m;
  if (!p.sleeping) o = find(o, now, (i) => Number.isFinite(i.x) && d2(i, p) < 3.6);
  if (m.larderAt && dt < 0.08) return o; o = { ...o, larderAt: now };
  if (!o.cookedAt && [...(o.pack || []), ...(o.out || [])].some((i) => i.cooked)) o = { ...o, cookedAt: now };
  // food in a pot: under a cover the damp cannot get out again, and what was dry stays dry
  const age = (place) => (i) => { if (!i.holds || !i.holds.length) return i; return { ...i, holds: i.holds.map((x) => soaked(i, x, dt)).map((x) => ({ ...weather1(x, airAt(o.weather, i.lid && wetOf(x) > 30 ? 'sweat' : i.lid ? 'lidded' : place(i)), dt), id: undefined })) }; };
  if ([...(o.pack || []), ...(o.out || []), ...((o.workshop || {}).items || [])].some((i) => i.holds)) o = { ...o, pack: (o.pack || []).map(age(() => 'pack')), out: (o.out || []).map(age((i) => i.place)), ...(o.workshop ? { workshop: { ...o.workshop, items: o.workshop.items.map(age(() => 'workshop')) } } : {}) };
  o = mouseComes(sim, o, now, dt, rnd);
  o = blunder(sim, o, now, dt, rnd, p);
  // what a mouse has buried and forgotten comes up by itself
  const h = ((o.mice || {}).hid || []).find((x) => now - x.at > 30 * H); if (h && o.hap && (o.lying || []).length < 9 && !(o.lying || []).some((l) => l.of === 'cache') && Number((o.weather || {}).tempC ?? 9) > 3) {
    const a = rnd() * 6.283, B = life.PLACES[rnd() < 0.5 ? 'berrybush' : 'log'], s = life.clearSpot({ x: B.x + Math.cos(a) * 2, z: B.z + Math.sin(a) * 2 }), { at, dampH, soakH, ...it } = h;
    o = { ...o, mice: { ...o.mice, hid: o.mice.hid.filter((x) => x !== h) }, hap: { ...o.hap, n: o.hap.n + 1 }, lying: [...(o.lying || []), { ...it, id: `w${o.hap.n}`, of: 'cache', note: `Pushed down into a small hole in the ground and covered over, and forgotten. They have split, and pale shoots are standing up out of the earth where they lie. ${bare(it.name).replace(/^\w/, (c) => c.toUpperCase())}, like the ones he had once.`, wet: 62, marks: ['sprouted'], at: now, uses: 0, goneAt: now + 200 * H, x: r2(s.x), z: r2(s.z), y: 0, place: rnd() < 0.5 ? 'berrybush' : 'log' }] };
  }
  return o;
}
// something small runs the wrong way, out of the wood he is burning. That is all it takes, once, for him to find out what fire does to food
function blunder(sim, m, now, dt, rnd, p) {
  if (m.cookedAt || p.sleeping || !m.hap || (m.lying || []).some((l) => l.of === 'roast') || now - (m.roastAt || 0) < 20 * H) return m;
  const f = (m.fires || []).find((x) => x.state === 'flames' && !x.tree && now - (x.litAt || x.at) > 20 * 60_000 && d2(x, p) < 6); if (!f || rnd() > dt * 1.6) return m;
  const it = { id: `w${m.hap.n}`, of: 'roast', name: 'a fat beetle, roasted in its shell', note: 'It came out of the burning wood and ran the wrong way. It has gone brown and split down the back, and the smell of it made his mouth water before he knew what it was.', cooked: true, wet: 55, at: now, uses: 0, goneAt: now + 20 * H, x: r2(f.x + 0.75), z: r2(f.z + 0.5), y: 0, place: 'fire', model: { v: 1, parts: [{ shape: 'sphere', size: [0.17, 0.1, 0.24], pos: [0, 0.05, 0], color: '#5a3018' }, { shape: 'sphere', size: [0.11, 0.08, 0.09], pos: [0, 0.05, 0.14], color: '#3c2112' }, { shape: 'box', size: [0.018, 0.012, 0.2], pos: [0, 0.1, -0.01], color: '#d9b27a' }, ...[-1, 1].flatMap((s) => [-0.07, 0, 0.07].map((z) => ({ shape: 'cylinder', size: [0.012, 0.13, 0.012], pos: [s * 0.1, 0.035, z], rot: [0, 0, s * 1.1], color: '#2e1a0e' })))] } };
  return { ...m, roastAt: now, hap: { ...m.hap, n: m.hap.n + 1 }, lying: [...(m.lying || []), it], events: [...(m.events || []), { t: now, kind: 'fire', label: 'saw a beetle run out of the burning wood and straight through the red', text: 'It lay at the edge of the ash and ticked. Then a smell came off it.' }].slice(-400) };
}
export const larderLines = (m, now) => (m.robbed && now - m.robbed.at < 20 * H ? [`${m.robbed.text}${m.robbed.n > 1 ? ` It is not the first time: food of yours has gone like that ${m.robbed.n} times now.` : ''}`] : []);
