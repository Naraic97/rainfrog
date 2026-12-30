// What a tree gives besides wood: needles, leaves, flowers and nuts, each in its season, and what comes of them in a pot of water. Needles make a sharp drink, bitter bark of the grey one
// by the water takes the ache out of a hurt, the pale flowers of high summer make him sleepy. Nuts of the ridged one are too bitter to eat until the bitterness has soaked out; and a skin left
// for days in water gone brown with its bark comes out as leather. He is told what he sees, smells and tastes, and never what it is good for.
import { dress, empty } from './salt.js';
import { alight } from './fire.js';
import { kindOf } from './weathering.js';
const H = 3600_000, nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|one|two|his)\s+/i, ''), clamp = (v) => Math.max(0, Math.min(1, v));
const day = (now) => { const d = new Date(now); return (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }, within = (now, a, b) => (a <= b ? day(now) >= a && day(now) <= b : day(now) >= a || day(now) <= b);
// from which tree, what he asks for, when it is there (month and day), and what he then has
const GIVES = [
  { k: 'needles', tree: 'pine', ask: /\b(needles?|leaves|green (?:bits|tips|ends?)|tips?)\b/i, name: 'a handful of long green needles', note: 'Two and two together, stiff and sharp at the ends. Crushed, they smell clean and strong, right up the nose.', traits: ['light', 'sharp', 'springy'], got: 'They came away in twos, and his fingers were sticky afterwards.' },
  { k: 'yew', tree: 'yew', ask: /\b(needles?|leaves|green (?:bits|tips|ends?)|tips?|berr(?:y|ies))\b/i, name: 'a sprig of soft flat needles', note: 'Dark green on top and paler below, in two flat rows. They hardly smell of anything.', traits: ['light', 'soft'], got: 'It snapped off with a small dry sound.' },
  { k: 'limeflower', tree: 'lime', from: 610, to: 725, ask: /\b(flowers?|blossoms?|bunch\w*)\b/i, name: 'some pale yellow hanging flowers', note: 'Small and pale, in bunches, each bunch on a thin leaf like a wing. They smell of honey, and the bees did not want to let them go.', traits: ['light', 'soft'], got: 'He pulled down a low branch and picked them one bunch at a time.' },
  { k: 'softleaf', tree: 'lime', from: 412, to: 531, ask: /\blea(?:f|ves)\b/i, name: 'some soft new leaves', note: 'Shaped like hearts, thin and bright, and a little slippery when they are chewed.', traits: ['soft', 'light'], got: 'They were so new that they were still creased.', food: 8, ate: 'They were soft and mild, and went slippery in his mouth. He ate them all.' },
  { k: 'softleaf', tree: 'beech', from: 418, to: 520, ask: /\blea(?:f|ves)\b/i, name: 'some soft new leaves', note: 'Bright green with a fringe of silver hairs. When they are older they are like paper.', traits: ['soft', 'light'], got: 'They were so new that they were still creased.', food: 7, ate: 'They were sharp and fresh and a little furry.' },
  { k: 'beechnuts', tree: 'beech', from: 918, to: 1130, ask: /\b(nuts?|seeds?|husks?)\b/i, name: 'some small three-cornered nuts', note: 'Brown and shiny, with three sharp edges, out of a prickly husk that had opened in four.', traits: ['small', 'hard'], got: 'He went through the husks under the tree. Most were empty.', food: 9, ate: 'It took a long time to get the skins off. Inside they were small, white and sweet.' },
  { k: 'hazelnuts', tree: 'hazel', from: 820, to: 1115, ask: /\bnuts?\b/i, name: 'some round brown nuts', note: 'Smooth, with a pale round patch at the end, each in a green frill.', traits: ['small', 'hard', 'round'], got: 'He shook the stems, and some of them dropped.', food: 14, ate: 'He cracked them with a stone, one by one. They were sweet, and he licked the shells.' },
  { k: 'acorns', tree: 'oak', from: 920, to: 115, ask: /\b(acorns?|nuts?|seeds?)\b/i, name: 'some smooth acorns', note: 'Heavy for their size, and shut tight in brown skins. There were cups lying about that they had come out of.', traits: ['small', 'hard', 'round'], got: 'He turned the leaves over under the tree and found some without holes in them.' },
];
// what is on a kind of tree today, for the people who watch
const SEEN = { needles: 'green needles', limeflower: 'pale yellow flowers', softleaf: 'soft new leaves', beechnuts: 'beech nuts', hazelnuts: 'hazelnuts', acorns: 'acorns' };
export const givesNow = (kind, now) => GIVES.filter((g) => g.tree === kind && SEEN[g.k] && (!g.from || within(now, g.from, g.to))).map((g) => SEEN[g.k]);
export const lookOf = (k) => ({ v: 3, parts: [], bit: { k: 'bough', of: k } });
const PICK = /\b(pick\w*|gather\w*|pull\w*|pluck\w*|take|tak\w*|collect\w*|find\w*|get|strip\w*|nip\w*|look\w* (?:for|under)|search\w*|shake|shak\w*)\b/i, STEEP = /\b(put\w*|drop\w*|steep\w*|soak\w*|boil\w*|brew\w*|stir\w*|add\w*|cook\w*|heat\w*|warm\w*|tea|mak\w*|leav\w*|lay|float\w*|infus\w*|simmer\w*|lower\w*|push\w*|sink\w*)\b/i, DRINK = /\b(drink\w*|drank|sip\w*|swallow\w*|tast\w*|gulp\w*|lap\w*|try (?:it|some)|finish\w*)\b/i, EAT = /\b(eat\w*|chew\w*|bite|nibbl\w*|tast\w*|swallow\w*)\b/i, OUT = /\b(take|tak\w*|lift\w*|pull\w*|fish\w*|get|bring|empty|tip\w*|pour\w*)\b/i, OTHERS = /\b(quill|snail|hedgehog|mouse|feed)\b/i;
// ---------- what is in the water ----------
export const STEEPS = {
  needles: { name: 'pale green water', color: '#b9c27a', cold: 0, look: 'Pale green, with needles lying in the bottom. The steam goes up the nose like cold air.', went: 'The needles turned from bright to dull, and the water went pale green. The smell filled the whole place, sharp and clean.' },
  limeflower: { name: 'pale gold water', color: '#d9b65c', cold: 0, look: 'Pale gold, with small flowers going round in it. It smells of honey and hay.', went: 'The flowers opened out as if they were still on the tree, and the water went gold under them.' },
  willowbark: { name: 'reddish water', color: '#a7633c', cold: 0.4, look: 'Reddish brown and clear. It smells of wet wood.', went: 'The colour came out of the bark in threads and sank, and then all of the water was reddish.' },
  oakbark: { name: 'dark brown water', color: '#4f2f1a', cold: 1, look: 'So brown that the bottom does not show. It smells of old leaves.', went: 'Brown came off the bark like smoke and hung in the water, and soon he could not see his finger in it.' },
  yew: { name: 'pale water with flat needles in it', color: '#b7bd8a', cold: 0, look: 'Hardly any colour at all.', went: 'The flat needles lay on top and nothing much seemed to happen. The water went a very little yellow.' },
  acorns: { name: 'water with acorns in it', color: '#a5794a', cold: 1, look: 'The acorns lie at the bottom.', went: 'They sank and lay there.' },
};
export const steepOf = (i) => (i.leafOf && STEEPS[i.leafOf] ? i.leafOf : /\bbark\b/i.test(nm(i)) && !i.box && !/\b(cord|thread|box|cup|tray|bucket|boat|raft)\b/i.test(nm(i)) && { oak: 'oakbark', willow: 'willowbark', poplar: 'willowbark' }[i.wood || (/\bpoplar\b/i.test(nm(i)) ? 'poplar' : '')] || null);
export const steepName = (s) => STEEPS[s.steep.k].name, steepColor = (s) => STEEPS[s.steep.k].color;
export const steepLook = (s) => `${STEEPS[s.steep.k].look}${s.inside && s.inside.k === 'hide' ? ' A skin lies in it, weighed down by its own wet.' : ''}`;
const strength = (s, now) => (s.steep.hot ? 1 : clamp((now - s.steep.at) / (24 * H)) * STEEPS[s.steep.k].cold);
const NEED = { hide: 72, acorns: 40 }; // hours
const gone = (s, now) => { const x = s.inside, q = x.k === 'hide' ? (s.steep.k === 'oakbark' ? 1 : 0.6) : 1; return (x.done || 0) + ((now - x.at) / H) * q / NEED[x.k]; };
export function work(m, sim, req, items, tree, p, now, room = 1) {
  const said = `${(req.on || []).join(' ')} ${req.intent || ''}`, R = (o) => ({ used: [], edit: {}, made: [], ...o }); if (OTHERS.test(said)) return null;
  const pot = items.find((i) => i.sea && i.sea.fresh && !i.sea.tea), s = pot && pot.sea, leaf = items.find((i) => i !== pot && steepOf(i)), hide = items.find((i) => i !== pot && kindOf(nm(i)).id === 'hide' && !i.sewn), fire = (m.fires || []).some((f) => alight(f) && Math.hypot(f.x - p.x, f.z - p.z) < 4);
  if (tree && !leaf && !pot && PICK.test(said)) {
    const list = GIVES.filter((g) => g.tree === tree.kind && g.ask.test(said) && !((m.trees || {})[tree.id] || {}).down), g = list.find((x) => !x.from || within(now, x.from, x.to));
    if (g) return room > 0 ? R({ made: [{ name: g.name, note: g.note, traits: g.traits, wet: ['acorns', 'hazelnuts', 'beechnuts'].includes(g.k) ? 14 : 50, model: lookOf(g.k), kept: { leafOf: g.k, wood: tree.kind } }], fact: g.got }) : R({ fact: 'He had no hand free to carry any.' });
    if (list.length && !/\b(dead|dry|brown|fallen|old)\b/i.test(said)) return R({ fact: /\b(flowers?|blossoms?)\b/i.test(said) ? 'He looked all along the branches. There were no flowers on it, only buds shut up tight.' : /\b(nuts?|acorns?|seeds?)\b/i.test(said) ? 'He went through the leaves under it. There were empty husks and some with holes in them, and nothing else.' : 'There was nothing on the branches but buds.' });
  }
  const food = items.find((i) => i.leafOf && i.leafOf !== 'yew' && i !== pot); if (food && !pot && EAT.test(said) && !/\b(not|without|before) (?:eat|chew|tast)/i.test(said)) {
    if (food.leafOf === 'acorns') return food.sweet ? R({ used: [food.id], belly: fire ? 18 : 13, comfort: 4, fact: `${fire ? 'He warmed them on a stone by the fire till they went dark at the edges. ' : ''}The bite had gone out of them. They were mealy and a little sweet, and he ate them all.` }) : R({ comfort: -4, fact: 'He bit one in half. It dried up his whole mouth and drew his tongue together, and he spat for some time.' });
    const g = GIVES.find((x) => x.k === food.leafOf && x.tree === food.wood && x.food); return g ? R({ used: [food.id], belly: g.food, comfort: 3, fact: g.ate }) : food.leafOf === 'needles' ? R({ comfort: 0, fact: 'They were sharp and sour, and tough as string. He chewed one for a while and took it out again.' }) : null;
  }
  if (!pot) return null;
  if (s.inside && OUT.test(said) && !(leaf && STEEP.test(said))) { // what has lain in it comes out as it has become
    const g = gone(s, now), x = s.inside, sea = { ...s, inside: undefined }, P = { [pot.id]: dress(pot, sea) }; if (room < 1) return R({ fact: 'He had no hand free to take it with.' });
    if (x.k === 'acorns') return R({ edit: P, made: [{ ...x.it, wet: 70, kept: { ...x.it, ...(g >= 1 ? { sweet: true } : { soaked: g }) } }], fact: g >= 1 ? 'The water was as brown as a puddle. The acorns had gone darker, and when he licked one there was hardly any bite in it.' : 'The water had gone a little brown. He licked one, and it still pulled his mouth together.' });
    if (g >= 1) return R({ edit: P, made: [{ name: 'a piece of brown leather', note: 'It was a stiff yellow skin. Now it is brown all the way through, soft and heavy, and it smells of old leaves.', traits: ['tough', 'soft', 'bendy'], wet: 90, kept: { tanned: 1, barked: true } }], fact: 'He pulled it out, dripping. It was brown right through where he pinched the edge, and it hung over his arms like a wet leaf and did not smell of skin any more.' });
    return R({ edit: P, made: [{ ...x.it, wet: 95, kept: { ...x.it, tanned: Math.round(g * 100) / 100, note: `${String(x.it.note || '').split(' It is brown')[0]} It is brown on both sides, with a pale line in the middle where it is cut.`.trim() } }], fact: g > 0.15 ? 'It came out brown and heavy. At the cut edge there was brown on both sides, and a pale line still in the middle.' : 'It came out as wet as it went in, and only a little darker.' });
  }
  if (s.steep && DRINK.test(said) && !(leaf && STEEP.test(said))) {
    const k = s.steep.k, take = /\b(all|every|whole|rest|finish)\b/i.test(said) ? s.water : Math.min(s.water, 40), left = s.water - take, hot = s.steep.hot && now - s.steep.at < 45 * 60_000, sip = /\btast\w*\b/i.test(said) && !/\bdrink/i.test(said), q = strength(s, now) * (take >= 30 && !sip ? 1 : 0.5), edit = { [pot.id]: left > 6 ? dress(pot, { ...s, water: sip ? s.water - 4 : left }) : empty(s) }, wets = Math.round((sip ? 4 : take) * 0.5);
    if (k === 'oakbark' || k === 'acorns') return R({ edit: { [pot.id]: dress(pot, { ...s, water: Math.max(5, s.water - 3) }) }, comfort: -4, fact: 'It was so bitter that his whole mouth shrank from it. He could feel his teeth, all of them, and he poured the rest of the mouthful out on the ground.' });
    if (k === 'yew') return R({ edit, wets, ill: true, fact: 'It tasted of very little. Of wood, and of water.' });
    if (k === 'willowbark') return R({ edit, wets, comfort: -2, dull: q >= 0.4 ? { from: now + 0.5 * H, until: now + 5 * H * q } : null, fact: `It was bitter, all the way down and for a long time after. ${hot ? 'It was hot, at least.' : 'He held his nose for the end of it.'}` });
    if (k === 'limeflower') return R({ edit, wets, comfort: hot ? 14 : 7, soothe: { k: 0.9 * q, hot: hot ? 2 : 0 }, fact: `It tasted of honey that was not there. ${hot ? 'The warmth went down through him, and his eyes wanted to shut.' : 'It had gone cold, and it was still sweet to smell.'}` });
    return R({ edit, wets, comfort: hot ? 11 : 5, belly: 1, soothe: { k: 0.35 * q, hot: hot ? 2 : 0 }, fact: hot ? 'It was sharp and sour and tasted the way frost smells. It cleared his nose and warmed him right down to his feet.' : 'Cold, it was sharp and sour. It made his mouth feel washed.' });
  }
  if (hide && STEEP.test(said) && !leaf) {
    if (s.inside) return R({ fact: 'There was something lying in it already, and no room for more.' });
    if (!s.steep || !['oakbark', 'willowbark'].includes(s.steep.k)) return null; if (strength(s, now) < 0.3) return R({ fact: 'He held it over the water. The brown was hardly in it yet, and he could still see the bottom.' });
    const { id, at, uses, ...it } = hide; return R({ used: [hide.id], edit: { [pot.id]: dress(pot, { ...s, inside: { k: 'hide', it, at: now, done: hide.tanned || 0 } }) }, fact: 'He pushed it under with both hands. It floated up again, and he held it down until it had drunk enough to stay.' });
  }
  if (leaf && STEEP.test(said)) {
    const k = steepOf(leaf); if (s.steep && s.steep.k !== k && !s.inside) return null; if (s.inside) return R({ fact: 'There was something lying in it already, and no room for more.' });
    if (k === 'acorns') { const { id, at, uses, ...it } = leaf; return R({ used: [leaf.id], edit: { [pot.id]: dress(pot, { ...s, steep: { k, at: now, hot: 0 }, inside: { k: 'acorns', it, at: now, done: leaf.soaked || 0 } }) }, fact: STEEPS.acorns.went }); }
    const S = STEEPS[k]; if (!fire && !S.cold) return R({ fact: 'They lay on the cold water and turned slowly round. The water stayed as it was.' });
    return R({ used: [leaf.id], edit: { [pot.id]: dress(pot, { ...s, steep: { k, at: now, hot: fire ? 1 : 0 } }) }, fact: fire ? `He stood it close against the fire. When the small bubbles came, it began. ${S.went}` : 'He pushed it under. A little brown came off it and hung there, thin as smoke.' });
  }
  return null;
}
// a hurt that has gone quiet, though it is still there
export const dulled = (m, now) => !!(m.dull && now >= m.dull.from && now < m.dull.until);
export const boughLines = (m, now) => (dulled(m, now) && (m.hurts || []).some((h) => h.deep > 0.1) ? ['Where you are hurt has gone quiet. It is still there when you look at it, but it does not throb as it did.'] : []);
