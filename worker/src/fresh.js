// Sweet water, and being thirsty. A frog does not drink with his mouth: it goes in through the skin of his belly, sitting in water or in the rain. Wind, sun and a fire take
// it out of him again. What he can carry it in, how long it lasts there and what gets into it are all worked out here, with the same air that works on everything else.
import * as life from '../../docs/life.js';
import { nearWater, streamAt, lakeOut, brookAt, COLD_POOL } from '../../docs/terrain.js';
import { kindOf, airAt } from './weathering.js';
import { alight } from './fire.js';
import { shut, forSim } from './ice.js';
import { dress, empty, atSea, POT, LEAKS, FLAT } from './salt.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, '');
const DRINK = /\b(drink\w*|drank|sip\w*|swallow\w*|gulp\w*|lap\w*|quench\w*|wet (?:myself|himself|my skin|his skin)|(?:pour|tip|splash)\w* (?:it |some |water |the water )*(?:over|on|onto) (?:myself|himself|me|him|my|his)\b)/i, FILL = /\b(fill\w*|scoop\w*|dip\w*|collect\w*|catch\w*|carry|fetch\w*|bring|draw|gather\w*|take|get|store|save|keep)\b/i;
export const isFresh = (i) => !!(i && i.sea && i.sea.fresh), holds = (i) => (POT.test(i.name || '') || (i.tarred && /\bbasket\b/i.test(i.name || '')) || /\bslate\b/i.test(i.name || '')) && (!LEAKS.test(i.name || '') || i.tarred) && !i.brew && !i.sea;
// sweet water within reach of a spot: which it is, or null
export function freshAt(p, m) {
  const P = life.PLACES; if (life.ashore(p)) return near(p, COLD_POOL) < 3 ? 'the small cold pool' : null; if (atSea(p) && !(near(p, P.marsh) < 5)) return null;
  if (near(p, P.puddle) < 2.4) return shut(m, 'puddle') ? null : 'the puddle'; if (streamAt(p.x, p.z).d < 1.6 && m.stream && m.stream.on && m.stream.level > 0.03) return 'the running water';
  if (lakeOut(p.x, p.z) < 1.6 && !shut(m, 'lake')) return 'the lake'; const brook=brookAt(p.x,p.z); if(brook.d<1.6&&(brook.n!==2 || (m.stream?.on && m.stream.level>.03)))return brook.n===2?'the running water':'the brook';
  if (nearWater(p.x, p.z, 1.6) && near(p, P.marsh) >= 7 && !shut(m, lakeOut(p.x, p.z) < 1.6 ? 'lake' : 'pond')) return 'the pond'; if (near(p, P.marsh) < 7 && (nearWater(p.x, p.z, 1.6) || near(p, P.marsh) < 5) && !shut(m, 'marsh')) return 'the dark pool';
  return (m.channels || []).some((c) => c.wet > 1 && c.pts.slice(0, c.wet).some((q) => near(q, p) < 1.2)) ? 'the channel' : null;
}
// the snow over his roof melts through at the back, a drop at a time, once the earth up there is full of it
export const dripping = (m, p) => life.inHome(p) && !life.ashore(p) && ((m.roof || {}).stage || 0) >= 2;
const UNDER = /\b(?:under|beneath|below|where) (?:the |those |that )?(?:drips?|drops?|dripping|roof drips)\b/i, AWAY = /\b(?:out of|away from|off|not|clear of|cannot reach|can't reach)\b[^,.;]{0,24}\bdrips?\b|\bdrips? (?:cannot|can't|do not|don't|does not) /i;
export const underDrips = (s) => String(s || '').split(/[,;.]/).some((x) => UNDER.test(x) && !AWAY.test(x));
export function work(m, sim, req, items, targets, p, now) {
  const said = String(req.intent || ''), R = (o) => ({ used: [], edit: {}, made: [], ...o }), full = items.find(isFresh), from = freshAt(p, m), w = sim.weather || m.weather || {}, raining = ['rain', 'storm', 'drizzle'].includes(w.kind) && !life.inShed(p) && !life.inHome(p), fire = targets.find((t) => t.type === 'fire'), plant = targets.find((t) => t.type === 'made' && t.c.kind === 'plant');
  if (full) {
    const s = full.sea;
    if (fire && /\b(out|douse|quench\w*)\b/i.test(said)) return null;
    if (plant && /\b(pour\w*|water\w*|give|tip\w*|empty|wet)\b/i.test(said)) return R({ edit: { [full.id]: empty(s) }, plant: { id: plant.c.id, fresh: true }, fact: 'The earth went dark and drank it, and a few bubbles came up. By the time he had shaken out the last drops there was only wet ground.' });
    if (fire && /\b(on|over|by|near|beside|in|into|at|put|set|hang|boil\w*|heat\w*|warm\w*)\b/i.test(said)) { const f = (m.fires || []).find((x) => x.id === fire.id); if (!f || !alight(f)) return R({ fact: 'He set it down in the cold ash. Nothing there was in any hurry.' }); return R({ leave: { id: full.id, x: r2(f.x + 0.42), z: r2(f.z + 0.3), place: 'fire', at2: 'by the fire' }, fact: 'He pushed it in close against the red and let go. After a while it began to tick, and then a little white breath went up from the top of it.' }); }
    if (DRINK.test(said)) { const all = /\b(all|every|whole)\b/i.test(said), take = all ? s.water : Math.min(s.water, 55), left = s.water - take, over = /\b(pour|tip|splash|wet)/i.test(said); return R({ wets: Math.round(take * 0.62), comfort: 4, edit: { [full.id]: left > 6 ? dress(full, { ...s, water: r2(left) }) : empty(s) }, fact: over ? 'It ran down over his back and under him, cold, and where it had been his skin was soft again and shone.' : 'He put his mouth to it, and some went in. Then he held it against his belly and let the rest go in there, where it does the most good.' }); }
    if (/\b(empty|pour\w*|tip\w*|throw|spill\w*)\b/i.test(said) && !/\b(over|on|into|in)\b/i.test(said)) return R({ edit: { [full.id]: empty(s) }, fact: 'It ran away and the ground had it.' });
    return null;
  }
  const pot = items.find(holds);
  if (pot && (from || raining) && FILL.test(said) && /\b(water|rain|puddle|pond|stream|drips?|drops?)\b|\bfill/i.test(said) && !/\b(sand|mud|clay|stones?|weed|shrimps?|crabs?|crayfish|fish|tadpoles?|beetles?|creature)\b/i.test(said)) {
    if (kindOf(pot.name).id === 'clay' && !pot.fired && !pot.tarred) return R({ edit: { [pot.id]: { wet: 82, marks: [...new Set([...(pot.marks || []), 'slumped'])] } }, fact: 'It held for as long as it took to turn round. Then the clay drank it, went soft at the bottom, and let it all out over his feet.' });
    const s = { pot: pot.name, model: pot.model || null, flat: FLAT.test(pot.name), fresh: true, water: from ? 100 : 18, salt: 0, at: now };
    return R({ edit: { [pot.id]: dress(pot, s) }, fact: from ? `He pushed it under in ${from} and it filled with a gulp. It is a good deal heavier now, and it slops when he walks.` : 'He held it out in the rain. Drops rang in the bottom of it, and then they made no sound, and there was a little water there.' });
  }
  if (dripping(m, p) && !items.some((i) => i.brew || i.sea) && !pot && (DRINK.test(said) && /\bdrip|\bdrops?\b|\broof\b/i.test(said) || (underDrips(said) && /\b(?:sit\w*|lie|lying|stand\w*|skin|belly|back)\b/i.test(said)))) return R({ wets: 30, comfort: 3, fact: 'He sat down where the drops come through and kept still. They were very cold, and each one ran down his back and in under his belly, and his skin drank it before it could reach the floor.' });
  if (DRINK.test(said) && !items.some((i) => i.brew || i.sea) && (from || raining) && !/\b(sea|juice|milk|sap)\b/i.test(said)) return R({ wets: from ? 70 : 30, comfort: 5, fact: from ? `He let himself down into the edge of ${from} until his belly was under. It went in through his skin, cold, and he could feel himself filling out again.` : 'He spread himself flat in the open and let it fall on him. It went in all over his back.' });
  return null;
}
// a hollow thing left out under the sky has water in it after rain
export function rainIn(m) {
  const w = m.weather || {}; if (!['rain', 'storm', 'drizzle'].includes(w.kind) || !(m.out || []).some((i) => holds(i))) return m;
  return { ...m, out: m.out.map((i) => (!holds(i) || i.lost || i.holds || (kindOf(i.name).id === 'clay' && !i.fired && !i.tarred) || Number(i.up) || ['puddle', 'pond', 'shallows', 'stream', 'burrow'].includes(i.place) || life.inHome(i) || life.inShed(i) || life.inCafe(i, 0) ? i : dress(i, { pot: i.name, model: i.model || null, flat: FLAT.test(i.name), fresh: true, water: 6, salt: 0, at: m.weather.at || 0 }))) };
}

// ---- thirst ---- 100: he has all he can hold. It is worked out from the air he is in, and nobody shows him the number
export const START = 72;
// Same checks for a planned soak, the emergency trip and the viewer.
export function waterAccess(sim, m) {
  if (!shut(m,'puddle') || !sim?.pos || life.ashore(sim.pos) || life.atSail(sim)) return null;
  const state = { ...sim, cooldowns:sim.cooldowns || {}, abilities:sim.abilities || [], needs:sim.needs || {}, ice:forSim(m) };
  const places = ['stream','pond','lake'].filter(place =>
    life.knows(state,place) && !life.iced(state,place) &&
    (place !== 'stream' || (m.stream?.on !== false && m.stream?.level > 0.05)) &&
    !life.refusal(state,{a:'use',place}));
  places.sort((a,b) => near(state.pos,life.PLACES[a])-near(state.pos,life.PLACES[b]));
  return { frozen:true, places };
}
export function waterPlan(sim,m) {
  const first = sim.queue?.[0];
  if (!first || first.place !== 'puddle' || first.hold || first.gather || !(m.water < 52) || !shut(m,'puddle')) return sim;
  const said = [first.said,first.doing,first.what].join(' ');
  if (/\b(?:ice|break|crack|inspect|look|watch|study|test|chip|slide|skate)\b/i.test(said)) return sim;
  if (first.a !== 'use' && !(first.a === 'go' && /\b(?:drink|soak|thirst|hydrate|wet my skin)\b/i.test(said))) return sim;
  const access = waterAccess(sim,m);
  if (!access) return sim;
  const place = access.places[0];
  const step = place ? {a:'use',place} : {a:'stay',what:'lie',minutes:20};
  return {...sim,queue:[step,...sim.queue.slice(1)]};
}
export function frostHint(sim,m) {
  if (!(m.water < 52)) return [];
  const access = waterAccess(sim,m);
  if (!access) return [];
  return ['The puddle is sealed. Sitting on top cannot wet your belly. ' + (access.places.length ?
    'Water you know and can reach now: '+access.places.map(k=>life.PLACES[k].name+' ('+k+')').join(', ')+'.' :
    'The earth in your burrow is damp enough to give a little water back.')];
}
export function thirstStep(sim, m, now, keep = 400) {
  const p = life.pose(sim, now), w = sim.weather || m.weather || {}, was = Number.isFinite(m.water) ? m.water : START, dt = Math.min(1, Math.max(0, (now - (m.waterAt || now)) / H)), home = life.inHome(p) || p.sleeping, roof = home || life.inShed(p) || life.inCafe(p, 0), t = Number.isFinite(w.tempC) ? w.tempC : 10;
  const seg = sim.act && (sim.act.segs || []).find((g) => g.k === 'do' && now >= g.start && now < g.end), bath = (life.ashore(p) && near(p, COLD_POOL) < 1.4) || !!seg && ['soak', 'swim', 'dip', 'wade', 'forage'].includes(seg.use) && !(seg.place && (shut(m,seg.place) || life.iced(sim,seg.place))), wet = !roof && !life.snowing(w) && ['rain', 'storm', 'drizzle'].includes(w.kind);
  const fire = (m.fires || []).some((f) => alight(f) && near(f, p) < 3.4), out = 7.5 * (p.sleeping ? 0.35 : home ? 0.55 : roof ? 0.8 : 1 + Math.max(0, t - 10) * 0.06 + (Number(w.windKmh) || 0) / 60) * (fire ? 1.9 : 1) * (Number(w.humidity) > 85 && !fire ? 0.75 : 1);
  // with ice on the water, the damp earth of his home still gives a dry skin a little, as it does for any frog that sits out the cold underground
  const drops = dripping(m, p) && !p.sleeping && underDrips(((sim.act || {}).intent || {}).said) && !/\b(?:feed\w*|lay\w*)\b/i.test(sim.act.intent.said.split(/\bthen\b/i).at(-1)), earth = home && !life.ashore(p) && was < 50 && Object.keys(sim.ice || {}).length ? 16 : 0; // up to where he is not thirsty any longer: at 34 he stayed just as thirsty as he was for as long as the frost held
  let v = Math.max(0, Math.min(100, was + ((bath ? 420 : wet ? 26 : drops ? 60 : earth) - out) * dt)), events = m.events || [], needs = sim.needs, sim2 = waterPlan(sim,m), dry = m.dryNow || null; const say = (label, text) => { events = [...events, { t: now, kind: 'feeling', label, text }].slice(-keep); };
  if (v < 30) { const bite = (30 - v) / 30, d = (n, r) => (n > 24 ? Math.max(24, n - r * dt * bite) : n); needs = { ...needs, comfort: d(needs.comfort, 34), rest: d(needs.rest, 12) }; }
  if (!dry && v < 30) { dry = { at: now }; if (!p.sleeping) say('began to feel dry', 'His skin has gone dull, and it pulls a little when he bends.'); } else if (dry && v > 62) { say('was not thirsty any more', bath ? 'It went in all along his belly until he was round again.' : wet ? 'The rain did it, a drop at a time.' : null); dry = null; }
  // very dry, and his body goes to water by itself, as any frog's would
  const seeking = intent => intent?.a === 'use' && ['stream','lake','pond','puddle'].includes(intent.place) && !shut(m,intent.place);
  if (v < 13 && sim2 === sim && !seeking(sim.queue?.[0]) && !seeking(sim.act?.intent) && !p.sleeping && !life.atSail(sim) && !bath && !wet && now - (m.toWaterAt || 0) > 2 * H && !(sim.queue || []).some((q) => q.hold)) { const access = waterAccess(sim,m); const run = access ? (access.places[0] || 'home') : life.ashore(p) ? (life.knows(sim, 'grove') ? 'grove' : 'springs') : (sim.found || []).includes('stream') && m.stream && m.stream.level > 0.05 && (shut(m, 'puddle') || near(life.PLACES.stream, p) < near(life.PLACES.puddle, p)) ? 'stream' : life.knows(sim, 'lake') && !shut(m, 'lake') && (shut(m, 'puddle') || near(life.PLACES.lake, p) < near(life.PLACES.puddle, p)) ? 'lake' : shut(m, 'puddle') ? 'home' : 'puddle'; sim2 = { ...sim2, act: sim.act && sim.act.kind === 'sleep' ? sim.act : null, queue: [run === 'grove' ? { a: 'work', x: Math.round((COLD_POOL.x + 0.5) * 100) / 100, z: COLD_POOL.z + 0.4, minutes: 6, doing: 'sitting in the small cold pool among the canes' } : run === 'home' ? { a: 'stay', what: 'lie', minutes: 20 } : { a: 'use', place: run }, ...(sim.queue || [])].slice(0, 8) }; m = { ...m, toWaterAt: now }; }
  return { sim: { ...sim2, needs }, m: { ...m, water: r2(v), waterAt: now, dryNow: dry, events } };
}
export function thirstLines(m, items = []) {
  const v = m.water, out = []; if (!Number.isFinite(v)) return out;
  if (v >= 88) out.push('You are full of water, round and heavy with it. Your skin will take no more.');
  if (v < 16) out.push('You are parched. Your skin is tight and papery, and it is hard to think of anything but water.'); else if (v < 34) out.push('You are thirsty. Your skin is dry and wants water.'); else if (v < 52) out.push('You could do with some water.');
  if (v < 52) out.push('A frog drinks through the skin of his belly: by sitting in water, or lying out in the rain, or having it poured on him. The sea is no good for it.');
  return out;
}
