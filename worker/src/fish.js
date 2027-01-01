// What lives in the water, and catching it. How many there are goes down when they are taken and comes back slowly. How a catch goes depends on what is after them: hands, a point,
// something woven, or something left lying there with a way in that is hard to find from the inside. He is told only what can be seen from the bank.
import { unlessNot } from './trip.js';
import * as life from '../../docs/life.js';
import { nearWater, streamAt, lakeOut, brookAt, POND } from '../../docs/terrain.js';
import { BEASTS } from '../../docs/beasts.js';
import { atSea } from './salt.js';
import { shut } from './ice.js';
import { kindOf, liesAt } from './weathering.js';
import { lookOf, clothOf } from './basket.js';
import { isSpear, tipOf, bite, knock } from './points.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, '');
// most: how many can live there. day: how many come back in a day. hand/point/net: the chance of one in a go. in: how readily it goes into a trap, an hour
export const KINDS = {
  fish: { where: ['pond', 'marsh', 'lake'], most: 7, day: 1.6, hand: 0.04, point: 0.14, net: 0.36, in: 0.1, name: 'a small silver fish with spines on its back', note: 'As long as his hand, silver and green, with three sharp spines that it can put up or fold away.', belly: 15, traits: ['small', 'slippery'] },
  shrimps: { where: ['stream', 'lake'], most: 9, day: 5, hand: 0.42, point: 0, net: 0.6, in: 0.12, name: 'a few small curled shrimps', note: 'Curled up on their sides, brown and nearly clear, and still flicking.', belly: 9, traits: ['small', 'light'] },
  crayfish: { where: ['stream'], most: 3, day: 0.35, hand: 0.16, point: 0.12, net: 0.2, in: 0.07, name: 'a small brown crayfish', note: 'A hard brown shell in rings, long feelers, and two claws that it holds up at him.', belly: 18, traits: ['hard', 'small'], nips: true },
  prawns: { where: ['shore'], most: 9, day: 6, hand: 0.24, point: 0, net: 0.55, in: 0.12, name: 'some clear little sea shrimps', note: 'So clear that he can see right into them. They smell of the shore.', belly: 9, traits: ['small', 'light'] },
  crabs: { where: ['shore'], most: 4, day: 0.8, hand: 0.24, point: 0.1, net: 0.2, in: 0.09, name: 'a small green crab', note: 'It goes sideways, and has a claw for whatever comes near.', belly: 14, traits: ['hard', 'small'], nips: true },
};
const LOOK = { fish: 'fish', shrimps: 'shrimps', crayfish: 'crayfish', prawns: 'shrimps', crabs: 'crab' };
const itemOf = (k) => ({ name: KINDS[k].name, note: KINDS[k].note, traits: KINDS[k].traits, wet: 85, model: { v: 3, parts: BEASTS[LOOK[k]].slice(0, 20) } });
// shrimps come by the handful: two lots of them in a trap are one bigger lot in his hands
const handfuls = (got) => { const seen = {}; for (const k of got) seen[k] = (seen[k] || 0) + 1; return Object.keys(seen).slice(0, 3).flatMap((k) => (seen[k] === 1 ? [itemOf(k)] : LOOK[k] === 'shrimps' ? [{ ...itemOf(k), name: k === 'shrimps' ? 'a good handful of small curled shrimps' : 'a good handful of clear little sea shrimps', lots: Math.min(3, seen[k]) }] : Array.from({ length: Math.min(2, seen[k]) }, () => itemOf(k)))).slice(0, 4); };
export const fresh = () => ({ fish: 6, shrimps: 7, crayfish: 2, prawns: 8, crabs: 3 });
const OF = { fish: /\bfish(?:es)?\b(?! ?trap)|\bsilver\b/i, shrimps: /\bshrimps?\b/i, crayfish: /\b(crayfish|crawfish|claws?|clawed)\b/i, crabs: /\bcrabs?\b/i, prawns: /\b(shrimps?|prawns?)\b/i };
export const waterAt = (p, m) => {
  const b=brookAt(p.x,p.z), running=streamAt(p.x,p.z).d<1.7||(b.n===2&&b.d<1.5);
  return atSea(p)&&near(p,life.PLACES.marsh)>5?'shore':running&&m.stream?.on&&m.stream.level>.06?'stream':near(p,life.PLACES.marsh)<6?'marsh':lakeOut(p.x,p.z)<1.8||(b.n!==2&&b.d<1.5)?'lake':nearWater(p.x,p.z,1.8)||near(p,life.PLACES.shallows)<2.5?'pond':null;
};
const lives = (w) => Object.keys(KINDS).filter((k) => KINDS[k].where.includes(w));
const CATCH = /\b(catch\w*|grab\w*|snatch\w*|scoop\w*|net|spear\w*|stab\w*|jab\w*|hunt\w*|fish(?:ing)?|get hold|take|pick up|lift|turn\w*|look under|feel (?:about |around )?under|reach|pounce|chase)\b/i, PREY = /\b(fish|shrimps?|prawns?|crayfish|crawfish|crabs?|creatures?|clawed|things? (?:in|under)|something (?:in|under|alive)|swimm\w+|under (?:the |a |some )?(?:stones?|rocks?))\b/i;
const WOVEN = /\b(net|basket|creel|trap|sieve|scoop|scooped|bag|cage|weel)\b/i, POINT = /\b(spear|harpoon|pointed|sharp(?:ened)? (?:stick|branch|rod)|prong\w*)\b/i, LINE = /\b(line|cord|string|thread)\b/i, HOOK = /\b(hook|thorn|gorge)\b/i;
export const isTrap = (i) => /\b(trap|creel|weel|basket|cage|net|fish ?pot)\b/i.test(i.name || '') && !/\b(crushed|broken|flat)\b/i.test(i.name || '');
// it is down in the water, and not only beside it
export const isSet = (i) => isTrap(i) && !!i.setAt && ['pond', 'shallows', 'stream', 'shore', 'marsh', 'lake'].includes(liesAt(i));
const NECK = /\b(funnel\w*|narrow\w*|neck\w*|inward|mouth (?:that|which) (?:goes|points|turns) in|points? inward|cone|one way|small way in|small hole)\b/i;
// a woven trap is drawn from what it is woven of, whether its mouth goes in, and what is in it. Traps of another kind (a box, a net, a snare) keep the drawing they have
const CALLED = /\b(trap|weel|fish ?pot|eel ?pot)\b/i, ANOTHER = /\b(box|snare|net|deadfall|pit|stone|clay|slate|bark box|mouse|fly|beetle|bird|half|unfinished|crushed|broken|flat|piece|bits?|toy|drawing|picture)\b/i, SHAPE = /\b(basket|woven|weav\w*|wove|fish|eel|crayfish|shrimps?|funnel|creel|weel|willow|reeds?|rush(?:es)?|withies|vines?)\b/i;
export const trapNow = (i) => {
  if (!i || i.art || !isTrap(i)) return i; const got = (i.caught || []).slice(0, 4).map((k) => LOOK[k]).filter(Boolean), more = { ...(got.length ? { got } : {}), ...(isSet(i) ? { under: 1 } : {}) };
  if (i.wv) return got.length && i.model && i.model.bit ? { ...i, model: { ...i.model, bit: { ...i.model.bit, ...more } } } : i;
  if (!CALLED.test(i.name || '') || ANOTHER.test(i.name) || !SHAPE.test(`${i.name} ${i.note || ''}`)) return i;
  return { ...i, model: lookOf({ as: 'trap', ...clothOf(i), neck: i.neck || NECK.test(`${i.name} ${i.note || ''}`) ? 1 : 0, ...more }) };
};
const EAT = /\b(eat|ate|swallow\w*|gulp\w*|bite|chew\w*|taste)\b/i, OUT_OF = /\b(empty|emptied|take|tip|pour|lift|pull|get|shake|open|look|see|check|reach)\b/i;
const kindOfFood = (i) => Object.keys(KINDS).find((k) => String(i.name || '').includes(bare(KINDS[k].name).replace(/^(few|some) /, ''))) || null;
export function work(m, sim, req, items, targets, p, now, rnd = Math.random) {
  const said = String(req.intent || ''), R = (o) => ({ used: [], edit: {}, made: [], ...o }), pool = m.pool || fresh(), w = waterAt(p, m), full = items.find((i) => (i.caught || []).length);
  // what a trap has in it
  if (full && OUT_OF.test(said)) { const got = full.caught; return R({ edit: { [full.id]: { caught: [], bait: null } }, made: handfuls(got), fact: `${got.length > 1 ? 'They were all in there, going round and round' : 'It was in there, going round and round'} the inside and never finding the way it had come. He tipped it, and out ${got.length > 1 ? 'they' : 'it'} came, flapping and snapping on the stones.` }); }
  const meal = items.find((i) => kindOfFood(i) || (i.cooked && /\b(fish|shrimps?|crayfish|crab)\b/i.test(i.name)));
  if (meal && EAT.test(unlessNot(said)) && !/\b(quill|hedgehog)\b/i.test(said)) {
    const k = kindOfFood(meal) || 'fish', off = (meal.marks || []).includes('rotten'), shell = KINDS[k].nips; if (off) return R({ used: [meal.id], comfort: -10, belly: 2, fact: 'It had gone soft, and it was wrong the moment it was in his mouth. He got most of it out again.' });
    return R({ used: [meal.id], comfort: meal.cooked ? 6 : 1, belly: Math.min(36, Math.round(KINDS[k].belly * (meal.lots || 1) * (meal.cooked ? 1.45 : 1))), fact: meal.cooked ? (shell ? 'The shell had gone red and cracked open in his fingers, and what was inside was white, and sweet, and gone too soon.' : 'It fell apart into flakes, and he licked each of his fingers.') : shell ? 'It was mostly shell. He sucked at the cracks, and there was a little sweet meat in there, and a good deal of crunching.' : 'It went down whole, head first, and he felt it all the way.' });
  }
  if (!w) return null;
  // leaving something in the water for them to go into
  const trap = items.find((i) => isTrap(i) && !i.sea);
  if (trap && /\b(set|leave|sink|lay|place|put|drop|lower|weigh)\b/i.test(said) && /\b(water|pond|stream|pool|sea|in|under)\b/i.test(said) && !/\b(on|over) (?:my|his)\b/i.test(said)) {
    const bait = items.find((i) => i !== trap && (kindOf(i.name).id === 'food' || i.cooked)), a = rnd() * 6.283, c = w === 'pond' ? { x: POND.x + (p.x - POND.x) * 0.72, z: POND.z + (p.z - POND.z) * 0.72 } : p;
    return R({ used: bait ? [bait.id] : [], edit: { [trap.id]: { setAt: now, trapAt: now, bait: bait ? bare(bait.name) : null, caught: trap.caught || [], neck: trap.neck || NECK.test(`${trap.name} ${trap.note || ''} ${said}`) } }, leave: { id: trap.id, x: r2(c.x + Math.cos(a) * 0.3), z: r2(c.z + Math.sin(a) * 0.3), place: w, at2: { pond: 'in the pond', stream: 'in the running water', shore: 'in a pool among the rocks', marsh: 'in the dark pool', lake: 'in the lake' }[w] }, fact: `It filled, leaned over, and went down until only the top of it showed.${bait ? ` The ${bare(bait.name)} went down inside it.` : ''}${kindOf(trap.name).id === 'grass' || w === 'stream' ? ' He put a stone in it so that it would stay where it was.' : ''}` });
  }
  if (!CATCH.test(said) || !(PREY.test(said) || items.some((i) => (WOVEN.test(i.name) || POINT.test(i.name) || isSpear(i)) && /\bwater|pond|stream|pool\b/i.test(said)))) return null;
  if (/\b(tadpoles?|beetles?|mud|clay|weed|gravel|sand)\b/i.test(said) && !PREY.test(said)) return null;
  const here = lives(w), want = here.find((k) => OF[k].test(said)), under = /\b(under|stones?|rocks?|turn)\b/i.test(said), k = want || (under && w === 'stream' ? (rnd() < 0.75 ? 'shrimps' : 'crayfish') : here[Math.floor(rnd() * here.length)]); if (!k) return R({ fact: 'He looked until his eyes ached. There was water, and what the water lay on.' });
  const K = KINDS[k], left = Math.floor(pool[k] || 0), dark = life.daylight(now) < 0.35, net = items.find((i) => WOVEN.test(i.name)), point = items.find(isSpear) || items.find((i) => POINT.test(i.name)), hook = items.find((i) => HOOK.test(i.name)), line = items.find((i) => LINE.test(i.name));
  if (left < 1) return R({ fact: 'Nothing moved. He has been here before, and whatever there was has either been eaten or remembers him.' });
  const slow = /\b(slow\w*|still|wait\w*|quiet\w*|creep\w*|behind)\b/i.test(said) ? 1.5 : 1, chance = Math.min(0.8, (hook && line ? 0.3 : net ? K.net : point ? K.point * bite(point, now) : K.hand) * slow * (dark && K.nips ? 1.5 : 1) * Math.min(1, 0.45 + left / K.most)), got = rnd() < chance;
  // a stone tip knocks on the bottom, and the wet gets into what holds it
  const k2 = !net && !(hook && line) && tipOf(point) ? knock(point, now, rnd, w !== 'pond' && !got) : null, edit = k2 ? { [point.id]: k2.patch } : {}, after = !k2 ? '' : k2.off ? ' The stone had gone from the end of it, down among the others.' : k2.dull ? ' The edge of the stone was chipped away.' : '';
  if (got) return R({ edit, made: [itemOf(k)], pool: { ...pool, [k]: r2(Math.max(0, pool[k] - 1)) }, comfort: K.nips && !net && !point && rnd() < 0.5 ? -6 : 0, fact: net ? 'He brought it up from underneath with the water pouring out of it, and something was left behind in the bottom, jumping.' : point ? 'He held quite still, and then he did not. When he lifted it there was something on the end.' + after : hook && line ? 'The line went tight and ran sideways. He walked backwards up the bank with it until something silver came out of the water after him.' : K.nips ? 'He lifted the stone, and it stood up on its back legs and showed him what it had. He took it from behind, and it still got a finger.' : k === 'fish' ? 'He had his hands in the water so long that it forgot them, and then he shut them.' : 'He lifted a stone slowly, and they went in all directions, and some of the directions were into his hands.' });
  return R({ edit, comfort: K.nips && !net && !point && rnd() < 0.35 ? -7 : 0, fact: net ? 'He swept it through, and the water got out of it quicker than he could lift it, and so did everything else.' : point ? 'It was not where it looked. The stick went in, and bent, and the place was empty.' + after : k === 'fish' ? 'They let his hands get so close, and then they were somewhere else. He did not see them go.' : K.nips ? 'It shot off backwards in a cloud of mud, and it had been under the next stone before he had put the first one down.' : 'By the time the mud had settled there was nothing there but the marks of a great many small feet.' });
}
// time: they breed, and they find their way into things
export function fishStep(sim, m, now, rnd = Math.random) {
  const pool = m.pool || fresh(), dt = Math.min(6, (now - (m.poolAt || now)) / H); if (m.pool && dt < 0.08) return m;
  const next = Object.fromEntries(Object.keys(KINDS).map((k) => [k, r2(Math.min(KINDS[k].most, (pool[k] || 0) + (KINDS[k].day * dt) / 24 * (pool[k] > 0 ? 1 : 0.4)))])), p = life.pose(sim, now); let events = m.events || [];
  const out = (m.out || []).map((i) => {
    const w = i.place === 'shallows' ? 'pond' : i.place; if (!isTrap(i) || !['pond', 'stream', 'shore', 'marsh', 'lake'].includes(w)) return i; if (w === 'stream' && !(m.stream && m.stream.level > 0.06)) return i;
    const neck = i.neck || NECK.test(`${i.name} ${i.note || ''}`); let caught = [...(i.caught || [])];
    // they come in, and unless the way in is hard to find from the inside, they go out again
    caught = caught.filter(() => neck || rnd() > 1 - Math.exp(-dt * 0.5));
    for (const k of lives(w)) if (caught.length < 4 && next[k] >= 1 && rnd() < 1 - Math.exp(-dt * KINDS[k].in * (i.bait ? 2.6 : 1) * (shut(m, w) ? 0.35 : 1) * (life.daylight(now) < 0.35 ? 1.5 : 1) * (next[k] / KINDS[k].most))) { caught.push(k); next[k] = r2(next[k] - 1); }
    const more = caught.length > (i.caught || []).length; if (more && near(p, i) < 5 && !p.sleeping) events = [...events, { t: now, kind: 'found', label: `saw something moving in ${i.name}`, text: null }].slice(-400);
    return { ...i, caught, ...(i.bait && now - (i.setAt || now) > 14 * H ? { bait: null } : {}) };
  });
  return { ...m, pool: next, poolAt: now, ...(m.out ? { out } : {}), events };
}
export function fishLines(sim, m, now) {
  const p = life.pose(sim, now), w = waterAt(p, m), L = m.pool || fresh(), out = []; if (p.sleeping) return out;
  if (w === 'pond' && L.fish >= 1 && shut(m, 'pond')) { if (!(m.ice.pond.snow > 0.03)) out.push('Under the ice some small silver fish are hanging near the bottom. They hardly move.'); } else if (w === 'pond' && L.fish >= 1) out.push('Down in the clear part of the pond some small silver fish are hanging, all pointing the same way. When your shadow moves, so do they.');
  if (w === 'stream') { if (L.shrimps >= 1) out.push('Small curled things flick about between the stones in the running water.'); if (L.crayfish >= 1 && Math.floor(now / 1200_000) % 2) out.push('Two long feelers are sticking out from under one of the bigger stones in the water. They are moving.'); }
  if (w === 'shore' && near(p, life.PLACES.shore) < 6) out.push(`In the pools between the rocks ${[L.prawns >= 1 ? 'clear little things dart backwards when you lean over' : '', L.crabs >= 1 ? 'something green goes sideways under the weed' : ''].filter(Boolean).join(', and ') || 'nothing is moving'}.`);
  for (const i of [...(m.out || []), ...(m.pack || [])]) if (isTrap(i) && (i.caught || []).length && (!Number.isFinite(i.x) || near(i, p) < 4)) out.push(`Something is moving about inside ${i.name} [${i.id}].`);
  return out;
}
export const fishPublic = (m) => ({ ...Object.fromEntries(Object.entries(m.pool || fresh()).map(([k, v]) => [k, Math.floor(v)])), level: (m.stream && m.stream.on && m.stream.level) || 0 });

// ---- feeding what grows ---- Dung, ash, rotted leaves, the bits of a fish. It has to go down into the ground first, and when it is put on fresh and thick against something small it burns it
const FEEDS = /\b(dung|droppings|poo|manure|ash(?:es)?|compost|leaf mould|rotten|rotted|mouldy|old leaves)\b/i, HOT = /\b(dung|droppings|poo|manure)\b/i;
export function feed(req, items, targets, now) {
  const plant = targets.find((t) => t.type === 'made' && t.c.kind === 'plant'), f = items.find((i) => FEEDS.test(i.name) || (i.marks || []).includes('rotten') || kindOfFood(i)); if (!plant || !f || !/\b(put|spread|dig|bury|feed|give|rub|scatter|mix|lay|drop|place|pile|heap|push|work|sprinkle|tuck|cover)\w*\b/i.test(String(req.intent || ''))) return null;
  const hot = HOT.test(f.name) && !(f.at && now - f.at > 40 * H), deep = /\b(dig|bury|mix|under|push|away|round|around|ring|thin|little|bit)\b/i.test(req.intent);
  return { used: [f.id], edit: {}, made: [], plant: { id: plant.c.id, fed: { at: now, from: now + (hot ? 20 : 8) * H, until: now + (HOT.test(f.name) ? 120 : 84) * H, burn: hot && !deep } }, fact: `${HOT.test(f.name) ? 'It crumbled when he pressed it, and the smell got into everything.' : 'He crumbled it up small.'} ${deep ? 'He worked it down into the earth a little way off from the stem, and patted it flat.' : 'He heaped it up close against the stem.'} The plant did nothing. It does not do things while anybody is looking.` };
}
// how fast it grows for what it has been given
export const fedRate = (c, now) => { const f = c.fed; return !f ? 1 : now < f.from ? (f.burn ? 0.25 : 1) : now < f.until ? 1.45 : 1; };
export const fedLook = (c, now) => { const f = c.fed; return !f ? '' : f.burn && now < f.from + 10 * H && now > f.at + 4 * H ? ', brown along the edges of its leaves' : now > f.from + 10 * H && now < f.until + 40 * H ? ', and a darker green than it was' : ''; };
