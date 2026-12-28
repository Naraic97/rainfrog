// What a go at a fire stands on: the flat stone he sets it on, and the bed of clay or earth he lays over that. It is read out of what he says and what he has in his hands, for the
// replay (legs.js) and for the fire itself (fire.js). A fire straight on a cold, damp stone drives the wet inside it to steam, and now and then the stone goes with a bang. A bed over
// it keeps the worst of the heat off, and clay under a fire bakes. None of it makes a glow come sooner. He is told only what he sees and hears.
import { matterOf } from '../../docs/matter.js';
import { wetOf } from './weathering.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, name = (i) => String((i && i.name) || '');
const GROUND = '(?:clay|earth|soil|mud|sand)', BED = new RegExp(`\\bbed (?:out )?of (?:[\\w-]+ ){0,2}?(${GROUND.slice(3, -1)})\\b|\\b(${GROUND.slice(3, -1)}) bed\\b|\\b(${GROUND.slice(3, -1)}) (?:spread|laid|pressed|patted|smoothed)?\\s*(?:flat |out )?(?:on|over|across) (?:the|my|a) (?:[\\w-]+ ){0,3}(?:stone|slab|slate)\\b`, 'i');
const ON = /\b(?:on|onto|over|across) (?:the|my|a|that|this) (?:[\w-]+ ){0,3}(?:stone|slab|slate)\b/i, STONE = /\b(?:stone|slab|slate)\b/i, NOT = /\b(?:without|no|not|instead of)\s+(?:the |a |an |my )?(?:\w+ ){0,2}?(?:bed|clay|stone|slab|earth)\b[^,.;]*/gi;
const FLAT = (i) => /\b(?:stone|slab|slate)\b/i.test(name(i)) && !/\b(?:cup|bowl|dish|mortar|press|cap|axe|knife|flint|flake|chips?)\b/i.test(name(i)) && ['glint', 'crumbly'].includes((matterOf(i) || {}).kind);
const CLAY = (i) => /\bclay\b/i.test(name(i)) && !i.fired && !i.was && !/\b(?:cup|bowl|pot|drum|face|jug|brick\w*|tile|baked|fired)\b/i.test(name(i));
export function footing(intent, items) {
  const s = String(intent || '').replace(NOT, ' '), b = BED.exec(s), of = b && (b[1] || b[2] || b[3]).toLowerCase(), clay = of === 'clay' ? (items || []).find(CLAY) || null : null, bed = of && (of !== 'clay' || clay) ? { of, ...(clay ? { item: clay } : {}) } : null;
  const flat = (items || []).filter(FLAT), stone = flat.length && (ON.test(s) || (bed && STONE.test(s))) ? flat.find((i) => /\b(?:flat|slab|slate)\b/i.test(name(i))) || flat[0] : null;
  return stone || bed ? { ...(stone ? { stone } : {}), ...(bed ? { bed } : {}) } : null;
}
const called = (i) => name(i).split(/,| with /i)[0].replace(/^(?:an?|the|some|his|my) /i, '').trim();
// a fire that stood up there has them under it, and they are in his hands no longer
export function under(foot) {
  if (!foot) return null; const { stone, bed } = foot, used = [stone, bed && bed.item].filter(Boolean);
  return { on: { ...(stone ? { stone, damp: wetOf(stone) } : {}), ...(bed ? { bed } : {}) }, used: used.map((i) => i.id), fact: stone && bed ? ` It burns on the bed of ${bed.of}, with the ${called(stone)} under that.` : stone ? ` It burns on the bare ${called(stone)}.` : ` It burns on the bed of ${bed.of}.` };
}
// the bare stone under flames: damp or frozen it does not last long, and dry it mostly does
export function stoneStep(f, dt, tempC, rnd) {
  const o = f.on; if (!o || !o.stone || o.bed || o.split || f.state !== 'flames' || !(dt > 0)) return { f };
  const often = o.damp > 30 || tempC <= 0 ? 1.2 : 0.08; if (rnd() >= 1 - Math.exp(-often * dt)) return { f };
  return { f: { ...f, on: { ...o, split: true }, fuel: r2((f.fuel || 0) * 0.8) }, bang: { label: `heard the ${called(o.stone)} crack under the fire`, text: 'There was a loud bang, and hot bits of stone and burning wood flew out over the ground. The stone lies in two under what is left of the fire.' } };
}
// when it is cold, what was under it lies there: the stone, or its halves, and the clay as the heat has left it
export function cooled(f, now) {
  if (!f.on || f.state !== 'out') return { f, left: [] }; const { on, ...rest } = f, left = [], at = (id, dx, dz) => ({ id, at: now, uses: 0, wet: 6, x: r2(f.x + dx), z: r2(f.z + dz), y: 0, place: 'fire', at2: 'under the ash of your fire', leftAt: now, seen: { key: 'ash', text: 'lying under the ash', at: now } }), n = now.toString(36);
  if (on.stone && on.split) left.push({ name: `half of ${/^(?:an?|the) /i.test(name(on.stone)) ? name(on.stone) : `a ${name(on.stone)}`}`, note: 'It broke across in the fire. The broken side is rough and pale, and the rest is black.', traits: ['hard', 'rough'], ...at(`h${n}a`, 0.42, 0.2) }, { name: `the other half of ${name(on.stone)}`, note: 'It broke across in the fire. The broken side is rough and pale, and the rest is black.', traits: ['hard', 'rough'], ...at(`h${n}b`, 0.5, -0.24) });
  else if (on.stone) left.push({ ...on.stone, note: `${on.bed ? 'Grey with ash on top, and whole.' : 'Black on top from the fire, and whole.'} ${on.stone.note || ''}`.trim().slice(0, 240), ...at(`h${n}a`, 0.42, 0.2) });
  if (on.bed && on.bed.item) { const long = (f.burnt || 0) >= 1; left.push(long ? { name: 'a flat crust of baked clay', note: 'Red-brown on top where the fire was, and grey and crumbly underneath. It does not go soft in water where it is red.', fired: true, made: true, traits: ['hard', 'dry', 'rough'], ...at(`h${n}c`, -0.45, -0.2) } : { ...on.bed.item, note: 'Flat now, black on top, and dry right through. The fire was not on it for long.', ...at(`h${n}c`, -0.45, -0.2) }); }
  return { f: rest, left };
}
