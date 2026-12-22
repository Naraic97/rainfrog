// How things push, lift, balance and turn. The weights and the arms are settled here, so the same try gives the same answer twice; the judge only puts it into words.
// It answers only when it is sure what he is doing. Anything else is left to the judge. He is told what he saw, never what to do about it.
import { streamAt } from '../../docs/terrain.js';
import { kindOf, wetOf, traitsNow } from './weathering.js';
const r2 = (v) => Math.round(v * 100) / 100, bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, '');
const EACH = { stone: 5, pot: 3, clay: 4, mud: 4, iron: 2, wood: 1.6, withy: 0.7, bark: 0.4, fibre: 0.4, cord: 0.3, grass: 0.2, moss: 0.3, feather: 0.03, flower: 0.05, seed: 0.1, food: 0.4, coal: 0.5, resin: 0.5, paper: 0.3, hide: 0.8, leather: 0.7, drum: 1.5, other: 0.8 };
const SMALL = /\b(flakes?|chips?|small|tiny|little|slivers?|beads?|grains?|pebbles?|splinters?|needles?|thin)\b/i, BIG = /\b(big|large|huge|heavy|boulders?|logs?|slabs?|trunk|lumps?|thick)\b/i;
export const OWN = 8; // what he weighs, on the same scale
export function heft(i) { const k = kindOf(i.name).id, t = traitsNow(i), dry = EACH[k] ?? 0.8, soaks = !['stone', 'iron', 'resin', 'pot'].includes(k); // a wet thing is heavier by the water in it
  return r2(dry * (SMALL.test(i.name) || t.includes('small') ? 0.25 : BIG.test(i.name) ? 2.5 : 1) * (soaks ? 1 + (wetOf(i) / 100) * (k === 'wood' ? 0.6 : 0.9) : 1)); }
export const isArm = (i) => { const t = traitsNow(i); return (t.includes('long') || /\b(sticks?|poles?|branch|rods?|shafts?|planks?|length of wood|boards?)\b/i.test(i.name)) && /^(wood|withy)$/.test(kindOf(i.name).id) && !SMALL.test(i.name); };
const isLine = (i) => ['cord', 'fibre'].includes(kindOf(i.name).id) && !/\b(roots?|bark)\b/i.test(i.name), isStone = (i) => kindOf(i.name).id === 'stone';
const WEIGH = /\b(weigh\w*|balance|scales|which (?:one |of them )?is (?:the )?heav\w+|heavier|lighter)\b/i, PRY = /\b(levers?|levering|pry|prying|prise|prising|prize up|push\w* down on (?:the|one|its) (?:other |far )?end)\b/i, ROLL = /\b(rollers?|roll\w* (?:it|the \w+)? ?(?:along|over|on)\b.*\b(?:sticks?|logs?|branches|rods?|poles?)|on (?:the )?(?:round )?(?:sticks|logs|rods|poles) (?:to|so) (?:it )?(?:roll|slide|move))/i, HAUL = /\b(hoist|haul|pull|lift|raise)\w*\b.*\b(over|round)\b.*\b(branch|bough|limb)\b/i;
export const WHEEL = /\b(wheel|paddle ?wheel|water ?mill|mill|turbine)\b/i, SAIL = /\b(wind ?mill|pin ?wheel|whirligig|sails?|weather ?vane|vane)\b/i;
export function work(m, req, items, targets, w = {}) {
  const said = String(req.intent || ''), arm = items.find(isArm), rest = items.filter((i) => i !== arm), line = items.find(isLine), R = (fact) => ({ fact });
  if (WEIGH.test(said)) {
    const two = items.filter((i) => i !== arm && !(arm && i === line)); if (two.length !== 2) return null; const [a, b] = two.map((i) => [i, heft(i)]).sort((x, y) => y[1] - x[1]), k = a[1] / Math.max(0.01, b[1]), A = bare(a[0].name), B = bare(b[0].name);
    if (arm && (line || targets.length)) return k > 1.08 ? R(`He let the stick hang by its middle with one thing at each end. ${k > 2 ? 'At once' : 'Slowly'} the end with the ${A} went down and the end with the ${B} came up, and it stayed so.`) : R(`He let the stick hang by its middle with the ${A} at one end and the ${B} at the other. It swung a little and came to rest nearly level.`);
    return k > 1.6 ? R(`He held one in each hand. The ${A} pulled his hand down more than the ${B} did.`) : R(`He held the ${A} in one hand and the ${B} in the other, and changed them over, and could not tell which was heavier.`);
  }
  if (PRY.test(said) && arm) {
    const load = rest.filter((i) => i !== line).sort((a, b) => heft(b) - heft(a))[0], made = targets.find((t) => t.type === 'made'); if (!load && !made) return null;
    const kg = load ? heft(load) : 14, name = load ? bare(load.name) : bare(made.name), pivot = rest.some((i) => i !== load && isStone(i)) || /\b(over|on|against|across)\b.*\b(stone|rock|log|edge)\b/i.test(said), dry = !traitsNow(arm).includes('springy');
    if (!pivot) return R(`He pushed the end of the stick in under the ${name} and leaned on it. The stick sank into the soft ground instead, and the ${name} hardly stirred.`);
    if (kg > 26 || (kg > 12 && !BIG.test(arm.name) && !dry)) return R(dry ? `He leaned on the long end. The stick creaked and a white crack opened across it before the ${name} moved.` : `He leaned on the long end and the stick only bowed. The ${name} did not move.`);
    return R(`With the stone close up under it he leaned on the long end, and the ${name} came up, far more easily than he can lift it with his arms. His end went down a long way, and the ${name} rose only a little. When he let go it sat back where it was.`);
  }
  if (ROLL.test(said)) { const rods = items.filter((i) => isArm(i) || /\b(rollers?|logs?)\b/i.test(i.name)), load = items.find((i) => !rods.includes(i)) || (targets.find((t) => t.type === 'made') || null); if (!rods.length || !load) return null; const many = rods.length > 1 || /\b(some|few|several|handful|sticks|rods|logs|poles)\b/i.test(rods[0].name), n = bare(load.name);
    return R(many ? `He laid the sticks side by side and set the ${n} across them. One push and it went along, the sticks turning under it, until it ran off the last of them and stopped dead in the grass.` : `He set the ${n} on the one stick and pushed. It tipped, one end dug into the grass, and there it stuck.`); }
  if (HAUL.test(said) && line) { const load = rest.filter((i) => i !== line).sort((a, b) => heft(b) - heft(a))[0], tree = targets.some((t) => t.type === 'place') || /\btree|branch|bough\b/i.test(said); if (!load || !tree) return null; const kg = heft(load) * 1.3, n = bare(load.name);
    if (traitsNow(line).includes('brittle')) return R(`He threw the ${bare(line.name)} over the branch and pulled. It cracked where it bent, and the ${n} stayed on the ground.`);
    return R(kg > OWN ? `He threw the ${bare(line.name)} over the branch, tied the ${n} to one end and hung on the other. His own feet left the ground and the ${n} stayed where it was.` : `He threw the ${bare(line.name)} over the branch and pulled down on his end, and the ${n} went up. The line rubbed hard on the bark, and when he let go it came down again.`); }
  return null;
}
// What stands in moving water or wind and is made to turn, turns. Nothing has to be told: it follows from what the thing is and where it is.
export function turnOf(c, m) {
  if (!c || c.kind !== 'own' || c.dismantleAt) return 0; const n = `${c.name || ''}`, s = m.stream || {}, w = m.weather || {};
  if (SAIL.test(n)) { const v = Number(w.windKmh) || 0; return v > 14 && !/\bwater\b/i.test(n) ? r2(Math.min(1, (v - 14) / 40)) : 0; }
  if (WHEEL.test(n)) { const inIt = Math.max(streamAt(c.x, c.z).d < 0.9 && s.on ? s.level || 0 : 0, (m.channels || []).some((k) => k.pts.slice(0, k.wet || 0).some((q) => Math.hypot(q.x - c.x, q.z - c.z) < 0.6)) ? (s.level || 0) * 0.6 : 0); return inIt > 0.12 ? r2(Math.min(1, inIt)) : 0; }
  return 0;
}
export function turnStep(sim, m, now, pose, keep = 400) { let events = m.events, any = false;
  const creations = (m.creations || []).map((c) => { const t = turnOf(c, m), was = c.turning || 0; if (t === was) return c; any = true; const o = { ...c, turning: t };
    if (!!t !== !!was && Math.hypot(c.x - pose.x, c.z - pose.z) < 4.5 && !pose.sleeping) events = [...events, { t: now, kind: 'found', label: t ? `saw ${c.name} begin to turn by itself` : `saw ${c.name} stop turning`, text: null }].slice(-keep); return o; });
  return any ? { ...m, creations, events } : m; }
