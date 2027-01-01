// Putting seeds in the ground with his hands. What he is told went into the mud is there: it leaves his pack and becomes a plant, the same as when he says he will use them.
// Where they lie matters. Most seeds rot in mud that stands full of water, and some will not stir until a winter has passed over them (crops.js). He is told none of it.
import * as life from '../../docs/life.js';
import * as crops from './crops.js';
import { plantable } from './weathering.js';
const PUTS = /\b(?:plant(?:s|ed|ing)?|sow(?:s|n|ed|ing)?|bur(?:y|ies|ied|ying)|(?:press(?:es|ed|ing)?|push(?:es|ed|ing)?|poke[sd]?|poking|tuck(?:s|ed|ing)?|set(?:s|ting)?|put(?:s|ting)?|drop(?:s|ped|ping)?)\b[^.;]{0,60}?\b(?:in|into|under)\b[^.;]{0,30}?\b(?:mud|earth|soil|ground|hole|dirt|sand|turf))\b/i;
const NOT = /\b(?:dig(?:s|ging)? (?:up|out)|take[sn]? (?:up|out)|without planting)\b/i, SODDEN = /\b(?:puddle|pond|stream|shallows|water'?s edge|wet mud|soft mud|soggy|sodden|waterlogged|bog)\b/i, ROTS = 0.6;
const seedOf = (i) => plantable(i) && !!crops.cropOf(i);
export function sown(item, said, x, z, near, now) {
  const species = crops.cropOf(item), rot = SODDEN.test(said) && life.rnd(4242, now, Math.round(x * 100)) < ROTS;
  return { id: `c${now.toString(36)}s`, kind: 'plant', name: item.name, x: Math.round(x * 1000) / 1000, z: Math.round(z * 1000) / 1000, at: now, madeAt: now, watered: now, near, from: item.id, species, grown: 0, sawLook: 'bare ground where seeds were pressed in, with nothing showing', ...(rot ? { sodden: true } : {}) };
}
export function work(m, req, items, here, near, now) {
  here = life.outside(here);
  const s = String((req && req.intent) || ''), item = PUTS.test(s) && !NOT.test(s) && (items || []).find(seedOf); if (!item) return null;
  return { fact: `He presses ${/\bseeds\b|\bgrains\b|\bpips\b/i.test(item.name) ? 'them' : 'it'} into the ${/\bmud\b/i.test(s) ? 'mud' : 'ground'} and closes it over. There is nothing to see now but the place where his fingers were.`, used: [item.id], made: [], edit: {}, outcome: 'waiting', sown: sown(item, s, here.x + 0.45, here.z + 0.25, near, now) };
}
// one time: he was told that his three seeds went into the mud by the puddle, and they stayed in his pack
const TOLD = 1798452923453;
export function seedsLaid(m, now) {
  if (m.seedsLaid1) return m; const o = { ...m, seedsLaid1: 1 }; if (!(m.events || []).some((e) => e.t === TOLD)) return o;
  const shelf = (m.workshop && m.workshop.items) || [], item = [...shelf, ...(m.pack || []), ...(m.out || [])].find((i) => i.name === 'three small hard seeds' && i.lastUsedAt === TOLD), by = (m.creations || []).find((c) => c.species === 'willow');
  if (!item || !by) return o;
  return { ...o, ...(m.workshop ? { workshop: { ...m.workshop, items: shelf.filter((i) => i !== item) } } : {}), pack: (m.pack || []).filter((i) => i !== item), ...(m.out ? { out: m.out.filter((i) => i !== item) } : {}), creations: [...(m.creations || []), sown(item, 'the wet mud at the puddle edge', by.x + 0.55, by.z + 0.3, 'the puddle', now)] };
}
