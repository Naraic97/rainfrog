// Wood ash and water, and burnt shells and water. Ash holds something that goes into water and leaves the grey behind: the water turns slippery, loosens black and grease, bites a frog's skin,
// and a little of it is good for what grows, where a lot scorches it. Rain takes it out of ash that lies about. Shells or pale stone that have been white-hot drink water with a hiss and
// great heat, and go to a white paste, which turns slowly back to stone in the air. Nothing here is told to him: he sees what came of what he did.
import * as life from '../../docs/life.js';
import { kindOf, wetOf, airAt, liesAt } from './weathering.js';
import { alight } from './fire.js';
import { freshAt, isFresh, holds } from './fresh.js';
import { dress, empty } from './salt.js';
import { ashName } from './leavings.js';
import { hurt } from './injuries.js';
import { strengthOf } from './liquids.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|his)\s+/i, ''), R = (o) => ({ used: [], edit: {}, made: [], ...o });
export const isAsh = (i) => !!i && !i.sea && !i.wood && (!!i.potash || (/\b(?:grey|wood|white|cold|plant|soft|of|some|the|fine)\s+ash(?:es)?$|^ash(?:es)?$/i.test(nm(i)) && !/\b(sticks?|rods?|branch|logs?|twigs?|bow|shaft|bark|leaf|leaves|keys?|seeds?|piece|length|splinters?|shavings?|curls|bundle)\b/i.test(nm(i))));
export const isQuick = (i) => !!i && /\bwhite crumbling lumps$/i.test(nm(i)), isSlaked = (i) => !!i && !!i.slaked, isPutty = (i) => !!i && i.putty > 0;
// how much is in it, in hours of fire, and how much of its good the rain has already had
export const amountOf = (i) => (i.potash ? 3 * i.potash : Number.isFinite(i.burnt) ? i.burnt : /\bheap\b/i.test(nm(i)) ? 11 : /\bpinch\b/i.test(nm(i)) ? 1.5 : 5);
export const goodOf = (i) => (i.potash ? 3 : 1 - 0.7 * Math.min(1, (i.dampH || 0) / 90));
const HANDFUL = 4.5, ALL = /\b(all|every|whole|the lot|rest)\b/i, PINCH = /\b(pinch|a little|a bit)\b/i;
const taken = (ash, said, most = HANDFUL) => Math.min(amountOf(ash), ALL.test(said) ? 99 : PINCH.test(said) ? 1.3 : most);
// what is left of the ash when so much of it has gone
const lessAsh = (ash, n) => { const left = r2(amountOf(ash) - n), name = ash.potash ? null : ashName(left); return ash.potash || !name ? { used: [ash.id] } : { edit: { [ash.id]: { burnt: left, name } } }; };
const join = (a, b) => ({ ...a, ...b, used: [...(a.used || []), ...(b.used || [])], edit: { ...(a.edit || {}), ...(b.edit || {}) } });
const PUT = /\b(put\w*|pour\w*|mix\w*|stir\w*|add\w*|drop\w*|tip\w*|soak\w*|steep\w*|wash\w*|shake\w*|sprinkl\w*|throw|fill\w*|wet\w*|swirl\w*|make|making|let|leav\w*|cover\w*|dissolv\w*|dip\w*)\b/i, WATERY = /\b(water|wet|soak\w*|puddle|pond|rain|stream|steep\w*|dissolv\w*|cup|bowl|pot|shell|in it|into it)\b/i;
const FEED = /\b(put|spread|dig|bury|feed|give|scatter|mix|lay|sprinkl|pour|water|tip|push|work|cover|dust|empty)\w*\b/i, SCOUR = /\b(scour\w*|scrub\w*|clean\w*|rub\w*|polish\w*|wash\w*|wip\w*|rins\w*|shin\w*)\b/i, DRINK = /\b(drink\w*|sip\w*|tast\w*|swallow\w*|lick\w*|gulp\w*)\b/i, ONME = /\b(?:on|over|onto) (?:my|his|me|him|myself|himself)\b|\bwash (?:myself|himself|my|his)\b/i;
const SPREAD = /\b(spread\w*|smear\w*|cover\w*|coat\w*|plaster\w*|daub\w*|paint\w*|rub\w*|put\w*|smooth\w*|brush\w*|fill\w*|whiten\w*|line|lay|press\w*)\b/i;
const raining = (sim, m, p) => ['rain', 'storm'].includes(((sim.weather || m.weather) || {}).kind) && !life.inShed(p) && !life.inHome(p) && !life.inCafe(p, 0);
// ash is to go into water first, whatever he means to do with it then
const INTO = /\b(mix|stir|put|pour|add|drop|tip|soak|steep|make|shak|swirl|sprinkl|dissolv)\w*\b[^.;]{0,40}?\b(?:in|into|with|to|and|of)\b[^.;]{0,24}?\b(water|cup|bowl|pot|shell|puddle|pond|stream|rain)\b/i, first = (s, re) => { const x = re.exec(s); return x ? x.index : 1e9; };
const BLACKED = /\s*(?:Smoked black[^.]*\.|There is a hard dark crust in the bottom\.|[^.]*\bonly a black skin is left\.|Black outside[^.]*\.)/gi;
// the plant has had some already these last days
const fedLately = (c, now) => !!c.fed && c.fed.ash && now - c.fed.at < 60 * H;
const feed = (c, k, wet, now) => { const burn = k > 1.6 || fedLately(c, now); return { id: c.id, ...(wet ? { fresh: true } : {}), ...(k < 0.12 ? {} : { fed: { at: now, from: now + (burn ? 32 : wet ? 12 : 20) * H, until: now + (burn ? 60 : k < 0.35 ? 50 : 100) * H, burn, ash: 1 } }) }; };
const potOf = (items) => items.find((i) => isFresh(i) && !i.sea.tea && !i.sea.steep && !i.sea.inside) || null;

export function work(m, sim, req, items, targets, p, now) {
  const said = String(req.intent || ''), full = items.find((i) => i.sea && i.sea.ash), ash = items.find((i) => i !== full && isAsh(i)), onFire = (targets || []).find((t) => t.type === 'fire' && !(m.fires || []).some((f) => f.id === t.id && !alight(f))); // the ash of a fire long out is only ash
  const plant = (targets || []).find((t) => t.type === 'made' && t.c && t.c.kind === 'plant'), made = (targets || []).find((t) => t.type === 'made' && t.c && t.c.kind !== 'plant'), source = freshAt(p, m) || (raining(sim, m, p) ? 'the rain' : null);
  if (items.some((i) => isQuick(i) || isSlaked(i) || isPutty(i))) return limeWork(m, sim, req, items, made, onFire, source, now);
  if ((!full && !ash) || items.some((i) => i.felt)) return null;
  if (onFire && ash) return null;
  if (full && onFire && !/\b(out|douse|quench\w*)\b/i.test(said)) {
    const f = (m.fires || []).find((x) => x.id === onFire.id); if (!f || !alight(f)) return R({ fact: 'He set it down in the cold ash. Nothing there was in any hurry.' });
    return R({ leave: { id: full.id, x: r2(f.x + 0.42), z: r2(f.z + 0.3), place: 'fire', at2: 'by the fire' }, fact: 'He pushed it in close against the red and let go. After a while it began to tick, and then a little white breath went up from the top of it.' });
  }
  if (full && full.sea.water <= 4) { // only what was in the water is left
    if (!/\b(scrap\w*|scratch\w*|collect\w*|gather\w*|brush\w*|knock\w*|pick\w*|chip\w*|loosen|take|lift|get|peel\w*)\b/i.test(said)) return null;
    return R({ edit: { [full.id]: empty(full.sea, 8) }, made: [{ name: 'some greyish white crust', note: 'Scraped out of the bottom. It is damp to touch even on a dry day, and a crumb of it bites the tongue.', traits: ['small', 'brittle'], wet: 20, model: CRUST, kept: { potash: 1 } }], fact: 'It came up in damp grey flakes, and his fingers were slippery afterwards.' });
  }
  const k = full ? strengthOf(full.sea) : 0, n = ash ? taken(ash, said) : 0;
  if (plant && FEED.test(said) && !DRINK.test(said)) {
    if (full) return R({ edit: { [full.id]: empty(full.sea) }, plant: feed(plant.c, k, true, now), fact: `The earth drank it and left a grey line where it had stood.${k > 1.6 ? ' Where a splash had caught a leaf there was a pale spot.' : ''} The plant did nothing that he could see.` });
    const few = Math.min(amountOf(ash), ALL.test(said) ? 99 : PINCH.test(said) ? 1.3 : 2.5); return R({ ...lessAsh(ash, few), plant: feed(plant.c, (few / 3) * goodOf(ash), false, now), fact: few > 6 ? 'He tipped it all round the stem until the earth there was grey, and the lowest leaves too.' : 'He scattered it round the stem and scratched it in with his fingers. The earth went a little paler. The plant did nothing that he could see.' });
  }
  if (full && DRINK.test(said)) return R({ comfort: k > 1 ? -12 : -6, edit: { [full.id]: dress(full, { ...full.sea, water: Math.max(5, full.sea.water - 2) }) }, fact: `It was bitter, and slippery on his tongue${k > 0.35 ? ', and then it stung. He wiped his mouth on his arm for a long time' : ', and he let it run out again'}.` });
  if (full && ONME.test(said)) return R({ comfort: k > 1 ? -14 : k > 0.35 ? -7 : -1, edit: { [full.id]: empty(full.sea) }, fact: k > 0.35 ? 'Where it ran his skin went slippery, as if the top of it were coming away, and then it burned. He was glad when it was gone.' : 'It was cold and a little slippery, and dirt ran off with it.' });
  // rubbing something with it
  const mixing = !!ash && first(said, INTO) < first(said, SCOUR), thing = !mixing && SCOUR.test(said) && items.find((i) => i !== full && i !== ash && !(i.sea && !i.sea.fresh) && !['food', 'seed', 'flower', 'grass', 'moss', 'shavings', 'salt', 'paper', 'coal', 'feather'].includes(kindOf(nm(i)).id) && !i.art && !i.brew && !(isFresh(i) && items.some((x) => x !== i && x !== ash && x !== full && SCOUR.test(said) && !x.sea)));
  if (thing) return scour(thing, ash, full, source || items.some((i) => isFresh(i)) || wetOf(thing) > 60 && 'its own wet', said, k);
  // ash into water
  if (ash && PUT.test(said) && WATERY.test(said)) {
    const pot = full || potOf(items) || (source && items.find((i) => i !== ash && holds(i)));
    if (!pot) return source && /\b(puddle|pond|stream|water|rain)\b/i.test(said) ? R({ ...lessAsh(ash, n), fact: `It went out over ${source === 'the rain' ? 'the wet ground' : source} in a grey skin, and turned, and sank or drifted off. The water felt like water.` }) : null;
    if (!pot.sea && kindOf(nm(pot)).id === 'clay' && !pot.fired && !pot.tarred) return null; // the clay goes soft: that is settled where pots are filled
    const s = pot.sea || { pot: pot.name, model: pot.model || null, water: source === 'the rain' ? 18 : 100, salt: 0, at: now }, add = (n / HANDFUL) * goodOf(ash), next = { ...s, fresh: undefined, ash: { k: r2(((s.ash && s.ash.k) || 0) + add), at: now } };
    if (s.water < 8) return R({ fact: 'There was hardly any water in it, and it only made a grey paste that dried on his fingers.' });
    return join(R(lessAsh(ash, n)), { edit: { [pot.id]: dress(pot, next) }, fact: `${pot.sea ? '' : `He dipped the ${bare(pot.name)} full. `}The ash lay on top like dust, and then it all went under at once. ${add < 0.35 ? 'The water turned a thin grey. He felt it between two fingers, and it was hardly different from water.' : 'The water went grey and thick. When he took his fingers out they slid over one another, as if they were wet with slime.'}` });
  }
  if (full && /\b(empty|pour\w*|tip\w*|throw|spill\w*)\b/i.test(said) && !items.some((i) => i !== full)) return R({ edit: { [full.id]: empty(full.sea) }, fact: 'It ran away, and left a tongue of grey mud behind it.' });
  return null;
}
const CRUST = { v: 1, parts: [{ shape: 'dome', size: [0.36, 0.08, 0.32], pos: [0, 0, 0], color: '#d5d1c5' }, { shape: 'chip', size: [0.16, 0.05, 0.12], pos: [0.12, 0.06, 0.05], rot: [0.2, 0.7, 0.1], color: '#c4bfb1' }, { shape: 'chip', size: [0.14, 0.05, 0.1], pos: [-0.1, 0.06, -0.04], rot: [0.1, 2, 0.2], color: '#e2dfd5' }] };
function scour(it, ash, full, wet, said, k) {
  const id = kindOf(nm(it)).id, bites = full ? k : ash ? goodOf(ash) : 0, sting = bites > 0.7 ? { comfort: -3 } : {}, use = full ? { edit: { [full.id]: dress(full, { ...full.sea, water: Math.max(5, full.sea.water - 22) }) } } : lessAsh(ash, 1.2), by = full ? 'the grey water' : 'the wet ash', done = (patch, fact) => join(R({ ...use, ...sting }), { edit: { [it.id]: patch }, fact });
  if (!full && !wet) return R({ fact: 'It was dry, and only slid about. It left the thing dusty and grey, and he blew it off again.' });
  if (id === 'clay' && !it.fired || id === 'mud') return done({ wet: Math.min(90, wetOf(it) + 25) }, 'The clay came off with it, and he was rubbing a hole. He stopped.');
  const note = String(it.note || ''), black = note.replace(BLACKED, '').trim();
  if (it.painted && !it.painted.lime && it.painted.hold < 0.6) return done({ painted: undefined }, `The colour went into ${by} and ran down his arms, and in a while there was none left on it.`);
  if (it.tarred) return join(R(use), { fact: 'The black shone less when he had done. It did not come off.' });
  if (black !== note) return done({ note: `${black} It has been rubbed clean.`.trim().slice(0, 200) }, `The black came off on his hands, a little at a time. He rubbed until ${by} was as dark as mud, and under it was the colour it had been before the fire.`);
  if (['stone', 'pot', 'iron', 'gourd'].includes(id) || /\b(bone|shell|horn|antler|tooth|glass)\b/i.test(nm(it))) return done(/rubbed clean/.test(note) ? {} : { note: `${note} It has been rubbed clean.`.trim().slice(0, 200) }, `Grey ran off it, and then brown. When he had rinsed it, it was paler than he had thought it was, and a wet finger squeaked on it.`);
  if (id === 'wood') return done(/It has come up pale/.test(note) ? {} : { note: `${note} It has come up pale, and a little furry.`.trim().slice(0, 200) }, 'What ran off it was brown. The wood came up pale and clean, and a little furry where he had rubbed longest.');
  return null;
}

// ---- burnt shells and burnt pale stone ----
const paste = (n) => ({ v: 1, parts: [{ shape: 'dome', size: [0.4, 0.14 + 0.02 * n, 0.36], pos: [0, 0, 0], color: '#f0ede3' }, { shape: 'dome', size: [0.2, 0.1, 0.2], pos: [0.08, 0.09, 0.04], color: '#f8f6ef' }, { shape: 'sphere', size: [0.09, 0.05, 0.08], pos: [-0.14, 0.03, 0.12], color: '#e6e2d6' }] });
const POWDER = { v: 1, parts: [{ shape: 'dome', size: [0.4, 0.14, 0.38], pos: [0, 0, 0], color: '#f3f1ea' }, { shape: 'dome', size: [0.16, 0.07, 0.16], pos: [0.13, 0.02, 0.1], color: '#e9e6dc' }] };
const puttyItem = (n) => ({ name: 'some thick white paste', note: 'As smooth as cream, heavy and slippery. It dries his fingers and makes them sore.', traits: ['soft', 'sticky', 'heavy'], wet: 85, model: paste(n), kept: { putty: n } });
const powderItem = { name: 'some fine white powder', note: 'What were lumps have fallen to dust, softer than any sand. It is quite cold.', traits: ['soft', 'light', 'dry'], wet: 6, model: POWDER, slaked: 1 };
function limeWork(m, sim, req, items, made, onFire, source, now) {
  const said = String(req.intent || ''), quick = items.find(isQuick), dust = items.find(isSlaked), putty = items.find(isPutty), pot = items.find((i) => isFresh(i) || (i.sea && i.sea.ash)) || null; if (onFire) return null;
  if ((quick || dust) && !putty && (pot || source) && (PUT.test(said) && WATERY.test(said) || /\bwet\w*\b/i.test(said))) {
    const it = quick || dust, vessel = pot || items.find((i) => holds(i)), low = pot && pot.sea.water < 25; if (vessel && !pot && kindOf(nm(vessel)).id === 'clay' && !vessel.fired && !vessel.tarred) return null;
    const emptied = pot ? { edit: { [pot.id]: empty(pot.sea) } } : {};
    if (dust) return join(R({ used: [it.id], made: [puttyItem(3)] }), { ...emptied, fact: 'It drank the water without a sound and went to a white paste. Nothing about it was warm.' });
    if (low) return join(R({ used: [it.id], made: [{ ...powderItem, kept: { slaked: 1 } }] }), { ...emptied, fact: 'The lumps drank it all with a hiss and steamed. They swelled, cracked across, and fell down into a heap of white dust, too hot to touch.' });
    const lead = 'It hissed. The lumps ticked and cracked and swelled, and steam came up, though there was no fire anywhere. ';
    if (vessel) return join(R({ used: [it.id], made: [puttyItem(4)] }), { ...emptied, fact: `${lead}The ${bare(vessel.sea ? vessel.sea.pot : vessel.name)} grew too hot to hold, and he set it down and stood back. When it was quiet there was a thick white paste in it, and he scraped it out with a stick.` });
    const h = hurt(m, { part: 'hand', kind: 'burn', deep: 0.14, by: 'white lumps that boiled in the water' }, now); return R({ used: [it.id], made: [puttyItem(2)], comfort: -10, stung: { hurts: h.hurts, hurtN: h.hurtN, hurtAt: h.hurtAt }, fact: `${lead}It was in his bare hands, and it burned them before he could let go. About half of it he found again afterwards, gone to a soft white paste.` });
  }
  if (quick && DRINK.test(said) || (dust || putty) && DRINK.test(said)) return R({ comfort: -12, fact: `${quick ? 'It stuck to his tongue and hissed there.' : 'It bit.'} He spat, and went on spitting.` });
  if (!putty || !SPREAD.test(said) || /\b(draw|picture)\b/i.test(said) || items.some((i) => i.sea && i.sea.paint)) return null;
  const less = (n) => (putty.putty - n > 0 ? { edit: { [putty.id]: { putty: putty.putty - n, model: paste(putty.putty - n) } } } : { used: [putty.id] }), white = { c: '#ece8dc', a: 1, hold: 1, keep: 1, lime: 1, at: now };
  if (made) {
    const c = made.c; if (!['own', 'build', 'cairn', 'bench', 'hut'].includes(c.kind) || c.kind === 'build' && !c.done && !(c.stage > 0)) return null; if (c.painted && c.painted.lime && c.painted.a > 0.95) return R({ fact: 'It was white all over already, and he smoothed a little more on where it was thin.' });
    const big = ['build', 'hut'].includes(c.kind), had = c.painted && c.painted.lime ? c.painted.a : 0, n = Math.min(putty.putty, big ? 4 : 1), a = r2(Math.min(1, had + n / (big ? 4 : 1)));
    return join(R(less(n)), { patch: { id: c.id, painted: { ...white, a }, ...(c.daub && c.daub.cracked && a > 0.95 ? { daub: { ...c.daub, cracked: false } } : {}) }, fact: `He spread it over ${c.name || 'it'} with the flat of his hand, and it went on like thick cream.${c.daub && c.daub.cracked && a > 0.95 ? ' It ran into every crack and filled it.' : ''} ${a > 0.95 ? 'It is grey and wet where it has just been put, and it will be white.' : 'There was not enough of it to go all the way round.'}` });
  }
  const on = items.find((i) => i !== putty && !i.sea && !i.brew && !i.art && ['stone', 'pot', 'wood', 'clay', 'mud', 'bark', 'gourd'].includes(kindOf(nm(i)).id)); if (!on || items.filter((i) => i !== putty).length > 1) return null;
  if (on.tarred) return R({ fact: 'It slid about on the black and would not take hold.' });
  return join(R(less(1)), { edit: { [on.id]: { painted: white } }, fact: `He smoothed it over the ${bare(on.name)} until nothing of it showed. His fingers were dry and sore when he had done.` });
}
// what the island must know about these, for whatever else he does with them. Only the judge sees this
export const facts = (items) => [
  ...(items.some((i) => i.sea && i.sea.ash) ? ['- The ash water he is holding is weak lye: slippery, it loosens grease and soot, softens skins and plant stems if they lie in it for days, turns red and purple berry juice blue-green, and stings the skin of a frog. It does nothing sudden.'] : []),
  ...(items.some(isQuick) ? ['- The light white lumps are quicklime: dry they do nothing but crumble and dry the skin. With water they hiss, swell and grow very hot. They do not flame by themselves.'] : []),
  ...(items.some((i) => isPutty(i) || isSlaked(i)) ? ['- The white paste or powder is slaked lime. It is cold and smooth, sore on the skin, and turns slowly back to stone in the air over days, never in minutes. With sand in it, it grips stones when it has had those days.'] : []),
];

// ---- what goes on by itself ----
const KEEP = 400;
export function ashStep(sim, m, now) {
  const p = life.pose(sim, now), sees = (o) => !p.sleeping && Number.isFinite(o.x) && near(o, p) < 5, w = m.weather || {}; let events = m.events || [], n = m; const say = (label, text) => { events = [...events, { t: now, kind: 'weathered', label, text }].slice(-KEEP); };
  const one = (carried) => (i) => {
    if (i.sea && i.sea.ash && !i.sea.ash.clear && now - i.sea.ash.at > 0.6 * H) { if (!carried && sees(i)) say(`saw that the grey water in ${i.sea.pot} has gone clear`, 'The grey has sunk to the bottom, and what is over it is clear and a little yellow.'); return dress(i, { ...i.sea, ash: { ...i.sea.ash, clear: 1 } }); }
    if (isQuick(i)) { // the damp of the air is enough, in a few days. Rain does it at once
      const since = i.dryAt || now, roof = carried || life.inHome(i) || life.inShed(i) || life.inCafe(i, 0) || i.place === 'burrow', air = airAt(w, roof ? 'indoors' : liesAt(i)), rained = !roof && (air.water || air.rain > 0.3);
      if (!rained && now - since < 80 * H) return i.dryAt ? i : { ...i, dryAt: now }; if (!carried && sees(i) && rained) say(`saw ${nm(i)} hiss and smoke in the ${air.water ? 'water' : 'rain'}`, 'There was no fire near them. They swelled and cracked and steamed, and then there was only a heap of white dust.');
      return { ...i, ...powderItem, dryAt: undefined };
    }
    if (isPutty(i)) { const since = i.dryAt || now; if (now - since < 60 * H) return i.dryAt ? i : { ...i, dryAt: now }; return { ...i, name: 'a hard white lump', note: 'It was soft, and nobody touched it, and now it is stone. It keeps the marks of his fingers.', traits: ['hard', 'heavy'], putty: undefined, dryAt: undefined, wet: 6 }; }
    return i;
  };
  const list = (l, f) => { if (!l || !l.length) return l; const o = l.map(f); return o.some((x, j) => x !== l[j]) ? o : l; }, pack = list(m.pack, one(true)), out = list(m.out, one(false)), lying = list(m.lying, one(false)), items = m.workshop && list(m.workshop.items, one(true));
  if (pack !== m.pack || out !== m.out || lying !== m.lying || (m.workshop && items !== m.workshop.items)) n = { ...n, ...(pack ? { pack } : {}), ...(out ? { out } : {}), ...(lying ? { lying } : {}), ...(m.workshop ? { workshop: { ...m.workshop, items } } : {}) };
  // the rain runs through old ash, and what comes out below it has cleaned the stone it ran over. He may see that once in a while, if he is there
  if (['rain', 'storm'].includes(w.kind) && !p.sleeping && now - (m.ashSeen || 0) > 200 * H) { const a = [...(out || []), ...(lying || [])].find((i) => isAsh(i) && !life.inHome(i) && near(i, p) < 3 && amountOf(i) > 3); if (a) { n = { ...n, ashSeen: now }; say(`saw the rain run out from under ${nm(a)}`, 'It came out yellowish. A stone that it ran over had come up pale and clean along that one line, and the wet there was slippery to his foot.'); } }
  // a great fire on a shore of shells burns some of them through
  if ((m.fires || []).some((f) => !f.tree && (f.shellH || f.hot >= 780) && f.shellH !== 'done')) {
    let hap = n.hap, more = []; const dt = Math.min(1, Math.max(0, (now - (m.ashAt || now)) / H)), fires = m.fires.map((f) => {
      if (f.tree || f.shellH === 'done') return f; if (f.state === 'flames') return f.hot >= 780 && ['shore', 'sands'].some((k) => near(f, life.PLACES[k]) < 6) ? { ...f, shellH: r2((f.shellH || 0) + dt) } : f;
      if (!f.shellH || f.state !== 'out') return f; if (f.shellH < 1.2 || !hap) return { ...f, shellH: 'done' }; more.push({ id: `w${hap.n}`, name: 'some light white crumbling lumps', note: 'They have the shapes of shells, and weigh next to nothing. They were lying under where the fire was hottest. Where a wet finger touches, it hisses and grows hot.', traits: ['light', 'brittle'], x: r2(f.x + 0.75), z: r2(f.z + 0.4), place: 'shore', at: now, uses: 0, goneAt: now + 300 * H, wet: 3 }); hap = { ...hap, n: hap.n + 1 }; return { ...f, shellH: 'done' };
    }); n = { ...n, fires, hap, lying: more.length ? [...(n.lying || []), ...more] : n.lying };
  }
  return { ...n, ashAt: now, events };
}
