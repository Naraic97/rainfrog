// The stinging plants by the old log. Bare skin that brushes them is stung, and it goes off again in an hour or two. Something between the hand and the hairs, or an edge at the
// foot of the stem, or a hard quick grip that lays the hairs flat, and they can be had. The stalks have long fibres in them, and an edge drawn down them takes off the green. The young
// tops, left in hot water, make a drink that warms and settles. Dried, crushed or scalded, they do not sting. He is told none of this: he only feels it, and sees what comes of what he does.
import * as life from '../../docs/life.js';
import { PATCH, cutsLeft, nettlesUp } from '../../docs/nettles.js';
import { hurt } from './injuries.js';
import { alight } from './fire.js';
import { wetOf } from './weathering.js';
import { fibresOf, edgeIn as tool } from './thread.js';
import { isFresh } from './fresh.js';
import { dress, empty } from './salt.js';
const H = 3600_000, KEEP = 400, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|his)\s+/i, '');
export const PLANT = /\b(nettles?|stinging (?:\w+ )?(?:plants?|stalks?|stems?|leaves|weeds?|things?)|toothed (?:\w+ )?(?:plants?|stalks?|stems?|leaves)|hairy (?:\w+ )?(?:plants?|stalks?|stems?))\b/i;
export const DOCK = /\b(docks?|dock lea(?:f|ves)|broad (?:\w+ )?(?:\w+ )?lea(?:f|ves))\b/i;
export const atPatch = (p, r = 2.6) => !life.ashore(p) && near(p, PATCH) < PATCH.r + r;
const isBunch = (i) => !!i.nettle, isTops = (i) => !!i.tops;
// the hairs are only glass-sharp while the plant is full of sap
export const stings = (i) => (isBunch(i) || isTops(i)) && !i.tame && wetOf(i) > 38;
const TOPS = { name: 'a handful of nettle tops', note: 'The small soft leaves from the very ends, folded together. They smell green, like rain on hot stones.', traits: ['soft', 'light'] };
const say = (m, now, label, text = null, kind = 'hurt') => ({ ...m, events: [...(m.events || []), { t: now, kind, label, text }].slice(-KEEP) });
// stung. It is not a wound, so it neither uses up his luck with knives nor counts as one of those
export function stung(m, now, part, deep, by = 'the toothed plants') { const o = hurt(m, { part, kind: 'sting', deep, by }, now); return { ...o, hurtAt: m.hurtAt, stungAt: now }; }

// ---- walking past ----
export function nettleStep(sim, m, now, rnd = Math.random) {
  const p = life.pose(sim, now); if (p.sleeping || life.ashore(p)) return { sim, m };
  const d = near(p, PATCH); let o = m;
  if (d < 3.4 && !o.nettleSeen) o = say({ ...o, nettleSeen: now }, now, 'saw some tall toothed plants growing by the old log', 'They stand close together, higher than he is. Fine hairs all over them catch the light. Broad flat leaves of another kind grow low round the edge.', 'found');
  // he goes round them if he has been stung not long ago; otherwise a leg against one is enough
  if (d < PATCH.r + 0.2 && nettlesUp(o.nettleCuts, now) > 0 && now - (o.stungAt || 0) > 10 * H && rnd() < 0.7) o = say(stung(o, now, 'leg', 0.13 + rnd() * 0.05), now, 'brushed against the tall toothed plants', 'It was like a hot spark, and then a whole row of them. Small white lumps came up on his leg, and they burned and itched.');
  return { sim, m: o };
}
// what he can see from where he stands
export function nettleLines(sim, m, now) {
  const p = life.pose(sim, now), out = []; if (p.sleeping) return out;
  if (m.nettleSeen && atPatch(p, 3)) out.push(`Close by, beside the old log, tall green plants with toothed leaves stand in a clump${nettlesUp(m.nettleCuts, now) < 10 ? ', thinner than it was' : ''}. Fine hairs stand all over them.${m.stungAt ? ' Those are the ones that burned your skin.' : ''} Low round the edge grow broad flat leaves of some other plant.`);
  return out;
}

// ---- getting hold of them ----
const TAKE = /\b(pick\w*|gather\w*|pull\w*|pluck\w*|take|taking|grab\w*|grasp\w*|grip\w*|hold|cut\w*|slic\w*|saw\w*|collect\w*|harvest\w*|get|break|snap\w*|uproot\w*|carry|fetch|lift\w*|dig\w*)\b/i;
const COVER = /\b(leather|hides?|rawhide|skin|bark|cloth|felt|moss|fur|lea(?:f|ves)|mitts?|mittens?|gloves?|hand covers?|reeds?|grass|clay|mud)\b/i, COVERED = /\b(cover\w*|wrap\w*|with|through|round|around|using|between|over|protect\w*|pad\w*|inside)\b/i;
const HARD = /\b(firm\w*|hard|tight\w*|quick\w*|fast|squeez\w*|crush\w*|from (?:below|underneath|the (?:bottom|root|foot|base))|at the (?:bottom|root|foot|base)|by the (?:bottom|roots?|foot|base|stalks?|stems?))\b/i, EDGE = /\b(cut\w*|slic\w*|saw\w*)\b/i, ANYWAY = /\b(anyway|no matter|even (?:if|though)|don'?t let go|without letting go|put up with|bear)\b/i;
// does he mean the ones that are growing
export const picking = (req, held = []) => { const t = `${req.intent || ''} ${(req.on || []).join(' ')}`; return PLANT.test(t) && TAKE.test(t) && !held.some((i) => isBunch(i) || isTops(i)); };
const TWO = ['It came away in his hand', 'He came away with an armful'];
export function pick(m, text, items, now, rnd = Math.random) {
  if (nettlesUp(m.nettleCuts, now) <= 4) return { m, fact: 'There were only a few short new ones, just showing.' };
  const t = String(text || ''), glove = (m.pack || []).find((i) => i.sewn && i.sewn.as === 'mitt'), edge = EDGE.test(t) && tool(items), cover = glove || ((items.some((i) => COVER.test(nm(i))) || /\b(broad|dock|big|thick)\b[^.]{0,14}\blea(?:f|ves)\b/i.test(t)) && COVERED.test(t) && !/\bwithout\b/i.test(t)), have = (o, fact) => ({ m: { ...o, nettleCuts: [...cutsLeft(o.nettleCuts, now), now] }, fact, item: { name: 'a bunch of nettles', note: 'Long square green stalks with toothed leaves in pairs. Fine clear hairs stand all over them.', traits: ['fibrous', 'long', 'tough'], nettle: 1, wet: 75 } });
  if (cover) return have(m, `He took hold of them with ${glove ? bare(glove.name) : 'something'} between his skin and the plant, and pulled. ${TWO[1]}, and nothing burned.`);
  if (edge) return rnd() < 0.7 ? have(m, `He leaned the ${bare(nm(edge))} against the stalks low down, where there are hardly any hairs, and they fell over one after another. He picked them up by the cut ends.`) : have(stung(m, now, 'hand', 0.1), 'They fell over when they were cut, and one of them fell across his hand and burned it. He picked up the rest by the cut ends.');
  if (HARD.test(t) && rnd() < 0.65) return have(m, `He shut his hand on them all at once and as hard as he could, close to the ground. The hairs went flat under it. ${TWO[1]}, and hardly felt a thing.`);
  if (ANYWAY.test(t)) return have(stung(m, now, 'hand', 0.2), `It burned like embers from the first one, and he pulled all the same. ${TWO[1]}, and his hand full of white lumps.`);
  return { m: stung(m, now, 'hand', 0.14 + rnd() * 0.04), fact: 'He had let go before he knew why. His fingers burned as if he had put them in a fire, and small white lumps came up all along them. The plants stood where they were.' };
}

// the same, when he sets about it with something in his hands
export function pickTry(m, req, items, now, room = 1, rnd = Math.random) {
  if (room < 1) return { used: [], edit: {}, made: [], fact: 'He had no room to carry any, so he left them standing.' };
  const got = pick(m, `${req.intent || ''} ${(req.on || []).join(' ')}`, items, now, rnd), { name, note, traits, wet, nettle } = got.item || {}, { nettleCuts, hurts, hurtN, stungAt } = got.m;
  return { used: [], edit: {}, made: got.item ? [{ name, note, traits, wet, kept: { nettle } }] : [], fact: got.fact, stung: { nettleCuts, hurts, hurtN, stungAt } };
}
// where he stands to reach them: at the edge, and not in among them
export function standBy(p) { const d = near(p, PATCH) || 1, r = PATCH.r + 0.55, at = (k) => Math.round(k * 100) / 100; return { x: at(PATCH.x + ((p.x - PATCH.x) / d) * r), z: at(PATCH.z + ((p.z - PATCH.z) / d) * r), face: { x: PATCH.x, z: PATCH.z } }; }

// ---- what can be done with them ----
const LEAFY = /\b(lea(?:f|ves)|tops?|tips?|young (?:ends?|bits))\b/i, STRIP = /\b(pick\w*|strip\w*|pull\w*|pluck\w*|take|tak\w*|nip\w*|tear\w*|pinch\w*|cut\w*|snap\w*|separat\w*|remov\w*)\b/i;
const OPEN = /\b(peel\w*|split\w*|crack\w*|crush\w*|pound\w*|beat\w*|bash\w*|scrap\w*|skin|strip\w*|fib(?:re|er)s?|strands?|thread|open|hammer\w*|separat\w*)\b/i;
const STEEP = /\b(put\w*|drop\w*|steep\w*|soak\w*|boil\w*|brew\w*|stir\w*|add\w*|cook\w*|heat\w*|warm\w*|tea|mak\w*|leav\w*|lay|float\w*|infus\w*|simmer\w*)\b/i, DRINK = /\b(drink\w*|drank|sip\w*|swallow\w*|taste\w*|gulp\w*|lap\w*|try (?:it|some)|finish\w*)\b/i, POUR = /\b(pour\w*|tip\w*|empty|splash\w*)\b[^.]{0,30}\b(over|on|onto)\b[^.]{0,10}\b(me|myself|him|himself|my|his)\b/i;
export const isTea = (i) => !!(i && i.sea && i.sea.tea);
const hotness = (i, now) => { const h = (now - i.sea.tea) / 60_000; return h < 45 ? 2 : h < 100 ? 1 : 0; };
export function work(m, sim, req, items, targets, p, now, room = 1, rnd = Math.random) {
  const r = come(m, sim, req, items, targets, p, now, room, rnd); if (!r || !r.sting) return r;
  const { hurts, hurtN, stungAt } = stung(m, now, 'hand', r.sting); return { ...r, stung: { hurts, hurtN, stungAt } };
}
function come(m, sim, req, items, targets, p, now, room, rnd) {
  const said = String(req.intent || ''), R = (o) => ({ used: [], edit: {}, made: [], ...o }), bunch = items.find(isBunch), tops = items.find(isTops), tea = items.find(isTea);
  if (tea && (DRINK.test(said) || POUR.test(said)) && !/\b(quill|snail)\b/i.test(said)) {
    const s = tea.sea, all = /\b(all|every|whole|rest|finish)\b/i.test(said), take = all ? s.water : Math.min(s.water, 40), left = s.water - take, hot = hotness(tea, now), again = now - (m.teaAt || 0) < 2.5 * H, k = (take >= 30 ? 1 : 0.6) * (again ? 0.4 : 1);
    const edit = { [tea.id]: left > 6 ? dress(tea, { ...s, water: left }) : empty(s) };
    return R({ edit, wets: Math.round(take * 0.5), comfort: Math.round([6, 11, 18][hot] * k), soothe: { k, hot }, fact: hot === 2 ? `He held it in both hands and drank it a little at a time. It tasted green and dark, like the ground after rain. The heat went down the middle of him and out to his feet, ${again ? 'though not so far as the last time' : 'and his shoulders came down by themselves. The small noises outside were only small noises'}.` : hot ? 'It was just warm. It tasted green and dark, and it settled in him quietly.' : 'It had gone cold, and tasted green and a little bitter. It was good all the same, though it did not warm him.' });
  }
  const water = items.find((i) => isFresh(i) && !isTea(i));
  if (tops && water && STEEP.test(said)) {
    const fire = (m.fires || []).some((f) => alight(f) && near(f, p) < 4); if (!fire) return R({ fact: 'The leaves lay on the cold water and turned slowly round. The water stayed as it was.' });
    const s = { ...water.sea, tea: now }; return R({ used: [tops.id], edit: { [water.id]: dress(water, s) }, fact: 'He stood it close against the fire. When the small bubbles came, the leaves went limp and dark and sank, and the water turned green from the bottom up. The steam smelled of wet woods.' });
  }
  const g = bunch || tops; if (!g || items.some((i) => i.fibre)) return null;
  const leafy = bunch && bunch.nettle === 1 && LEAFY.test(said) && STRIP.test(said), open = bunch && OPEN.test(said) && !leafy, eats = /\b(eat\w*|chew\w*|bite|nibbl\w*|swallow\w*)\b/i.test(said);
  const burns = stings(g) && !items.some((i) => COVER.test(nm(i)) && i !== g) && !(m.pack || []).some((i) => i.sewn && i.sewn.as === 'mitt') && !HARD.test(said), hit = burns && rnd() < 0.4;
  const ow = hit ? { sting: 0.08 } : {}, felt = hit ? ' One of them caught him across the fingers on the way, and it burned.' : '';
  if (eats) return stings(g) ? R({ sting: 0.09, comfort: -5, fact: 'It bit him before he could bite it. His lips burned, and he spat it out.' }) : R({ used: tops ? [tops.id] : [], comfort: 1, belly: tops ? 8 : 0, fact: tops ? 'They were soft and tasted of earth and rain, and did not bite back.' : 'It was all strings. He chewed it for a while and gave it up.' });
  if (leafy) return R({ ...ow, edit: { [bunch.id]: { nettle: 2, name: 'some bare nettle stalks', note: 'Long square stalks with the leaves off. The outside is stringy.' } }, made: room > 0 ? [{ ...TOPS, wet: wetOf(bunch), kept: { tops: 1 } }] : [], fact: `He took the small leaves off the ends and stripped the big ones away.${felt}${room > 0 ? '' : ' He had nowhere to put them, and they blew about.'}` });
  if (open) { const edge = /\b(scrap\w*|shav\w*)\b/i.test(said) && tool(items), out = fibresOf('nettle', !!edge);
    return R({ ...ow, used: [bunch.id], made: [out, ...(bunch.nettle === 1 && room > 0 ? [{ ...TOPS, wet: wetOf(bunch), kept: { tops: 1 } }] : [])], fact: `The stalks were hollow, and cracked flat. The outside came away from the woody middle in long strips.${edge ? ` He drew them along the edge of the ${bare(nm(edge))} until the green was gone and they were thin and pale.` : ''}${felt}` }); }
  return hit ? R({ sting: 0.08, fact: 'He had hardly touched them before they burned his fingers, and he put his hand in his mouth.' }) : null;
}
// a warm drink settles what is on his nerves, and goes on easing it for a while
export function drank(m, needs, now, { k, hot }) {
  const N = m.nerves; needs.rest = Math.min(100, (needs.rest || 0) + Math.round(5 * k));
  return { ...m, teaAt: now, ...(hot ? { warm: Math.min(100, (Number.isFinite(m.warm) ? m.warm : 70) + (hot === 2 ? 20 : 8) * k) } : {}), calm: { until: now + 2.5 * H * k }, ...(N ? { nerves: { ...N, v: Math.round(N.v * (1 - 0.4 * k) * 100) / 100, jolts: (N.jolts || []).map((j) => ({ ...j, w: Math.round(j.w * (1 - 0.5 * k) * 100) / 100 })) } } : {}) };
}
