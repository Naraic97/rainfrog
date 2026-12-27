// What happens to sweet wet things that are left alone. There is yeast on the skin of every berry, and in every handful of flour. It eats the sweetness and gives back bubbles, and
// something else. Left open too long, other small lives turn that sour. All of it takes its real time, faster in the warm and hardly at all in the cold. Nobody tells him any of it.
import { unlessNot } from './trip.js';
import * as life from '../../docs/life.js';
import { kindOf, wetOf } from './weathering.js';
import { nearWater } from '../../docs/terrain.js';
import { alight } from './fire.js';
import { givenLook, givenStep, kindBy, OPENS } from './given.js';
const H = 3600_000, MIN = 60_000, r2 = (v) => Math.round(v * 100) / 100, bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, ''), d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const VESSEL = /\b(flasks?|bowls?|cups?|pots?|jars?|jugs?|vessels?|basins?|gourds?|troughs?|buckets?|beakers?)\b/i, FRUIT = /\b(\w*berr(?:y|ies)|round fruits?|fruits?|apples?|plums?|sloes?|grapes?|haws|hips)\b/i, HONEY = /\bhoney\w*\b/i, GRAIN = /\b(grains?|barley|oats?|wheat|rye|malt)\b/i, LID = /\b(leaf|leaves|bark|hide|skin|cloth|slate|slab|flat stone|lid|clay)\b/i, HOPS = /\b(papery green cones?|hops?)\b/i;
export const DRINK = /\b(drink\w*|drank|sip\w*|taste\w*|swallow\w*|gulp\w*|lick\w*|try some)\b/i;
export const isVessel = (i) => VESSEL.test(i.name || '') && !/\bcrushed\b/i.test(i.name || '');
const GIVES = /\b(shar\w*|give|giving|offer\w*|pour\w*|let|hand\w*|pass\w*)\b/i, quillBy = (sim, now) => { const q = life.quillAt(now, sim.seed || 1337, sim.qctx || {}), p = life.pose(sim, now); return q && !q.asleep && d2(q, p) < 5; };
const emptied = (b) => ({ name: b.pot, note: 'Empty, and stained inside. It still smells of what was in it.', brew: undefined, wet: 40, ...(b.given ? { drunkUp: true } : {}) });
// how much of it gets to his head: 1 is a warm feeling
export const doseOf = (b, n = 1) => r2(b.alc * 0.75 * n);
const raw = (i) => kindOf(i.name).id === 'clay' && !i.fired && !i.tarred;
export function look(b) { // how it looks and smells just now
  if (b.given) return givenLook(b);
  const s = b.sour > 2.2 ? 'It has gone quiet and thin, and smells so sharp that it makes his eyes run.' : b.mould ? 'There is grey fur on the top of it, and it smells of cellars.' : b.alc < 0.25 ? (b.age > 20 ? 'It lies there, cold and still, much as he left it.' : 'Wet and still.') : b.sugar > b.start * 0.55 ? 'Small bubbles keep climbing up the side of it, and it ticks when he puts his ear close.' : b.sugar > b.start * 0.15 ? 'It is working by itself: a thick froth has pushed the skins up to the top, and it whispers. It is a little warm.' : 'It has gone quiet, and clear on top with dregs under it. It smells sweet and sharp at once, with something in it that goes up his nose.';
  return b.hops && b.alc > 0.25 && b.sour <= 2.2 ? `${s} There is a green bitter smell over it.` : s;
}
// one try to do with it: put together, covered, or drunk
export function work(m, sim, req, items, p, now) {
  const said = String(req.intent || ''), full = items.find((i) => i.brew); const R = (o) => ({ used: [], edit: {}, made: [], ...o });
  if (full) {
    const b = full.brew;
    const wants = DRINK.test(unlessNot(said)), shut = b.sealed ? `${b.wax ? 'He bit at the yellow wax until it cracked and came away in crumbs, and then he' : 'He'} twisted and pulled, and the stopper came out with a small thump. ` : '';
    // a drink for somebody else
    if (GIVES.test(said) && /\b(quill|hedgehog)\b/i.test(said)) {
      if (!quillBy(sim, now)) return R({ fact: 'There was nobody there to give it to.' }); const empty = b.left - 1 <= 0.05, off = b.mould || b.sour > 2.2;
      return R({ edit: { [full.id]: empty ? emptied(b) : { brew: { ...b, sealed: undefined, lid: b.given ? 'stopper' : b.lid, left: r2(b.left - 1) } } }, quill: off ? 0 : doseOf(b, 1), fact: `${shut}Quill put his whole nose in it. ${off ? 'He took it out again at once, and sneezed for some time.' : 'There was a good deal of lapping, and then he looked up with wet whiskers and wanted to know if there was more.'}` });
    }
    if (wants) {
      // a taste is not a drink, and there is only so much that will go into him at once
      const have = b.left ?? 3, all = /\b(all|whole|every drop|empty|as much as)\b/i.test(said), sip = !all && /\b(sip\w*|tast\w*|lick\w*|drop|(?:a|only a) (?:little|bit)|try some)\b/i.test(said), n = Math.min(have, all ? (b.given ? 3 : have) : sip ? 0.25 : 1), left = r2(have - n), empty = left <= 0.05;
      const taste = b.mould ? 'It tasted of old cupboards, and he spat most of it out.' : b.sour > 2.2 ? 'It was so sour that his whole face folded up. It was not bad, only not something to drink.' : b.given ? `${kindBy(b).taste}${b.sour > 1 ? ' There was something sour behind it.' : ''}` : b.alc < 0.25 ? 'Sweet, thick and full of bits.' : b.sugar > b.start * 0.3 ? 'It prickled all over his tongue. Sweet, and then sharp, and then a small warm feeling going down.' : `Not sweet any more. ${b.hops ? 'Bitter first, and then' : 'Sour first, and then'} a warmth that went down his throat and stayed in his belly.`;
      const careless = ['wobbly', 'legless'].includes((m.tipsy || {}).phase); // he does not always see to the stopper
      const after = !b.given || empty ? '' : careless ? ' He put it down somewhere, and did not think of the stopper.' : ' Then he pushed the stopper back in.';
      return R({ edit: { [full.id]: empty ? emptied(b) : { brew: { ...b, sealed: undefined, left, ...(b.given ? { lid: careless ? undefined : 'stopper' } : {}) } } }, dose: b.mould || b.sour > 2.2 ? 0 : doseOf(b, n), drink: { fizz: b.fizz || (b.sugar > b.start * 0.3 && !b.given ? 0.5 : 0), hops: !!b.hops, what: `from the ${bare(b.given ? full.name : b.pot)}` }, belly: Math.round(3 * n), fact: `${shut}He drank ${empty ? 'all there was' : all ? 'and drank until no more would go in' : sip ? 'a very little of it' : 'some of it'}. ${taste}${after}` });
    }
    if (b.given && !b.sealed && /\b(pour\w*|tip\w*|empty|throw|spill\w*)\b/i.test(said) && /\b(out|away|ground|grass|earth|sea|water)\b/i.test(said)) return R({ edit: { [full.id]: emptied(b) }, fact: 'It ran out in a long thin string, and the ground had it. The smell hung about for a while.' });
    if (b.given && b.sealed && OPENS.test(said)) return R({ edit: { [full.id]: { brew: { ...b, sealed: undefined } } }, fact: `${shut}${kindBy(b).smell} He pushed the stopper back in after.` });
    if (b.given && !b.sealed && b.lid && /\b(leav\w* (?:it )?open|without (?:the|its) stopper|stopper (?:off|out)|take (?:the|its) stopper)\b/i.test(said)) return R({ edit: { [full.id]: { brew: { ...b, lid: undefined } } }, fact: `He took the stopper out and left it out. ${kindBy(b).smell}` });
    if (b.given) return null;
    const hop = items.find((i) => i !== full && HOPS.test(i.name)); if (hop) return R({ used: [hop.id], edit: { [full.id]: { brew: { ...b, hops: true } } }, fact: 'They floated on it and slowly went dark. The smell went right through it.' });
    const more = items.find((i) => i !== full && FRUIT.test(i.name)); if (more && b.sour <= 2.2) return R({ used: [more.id], edit: { [full.id]: { brew: { ...b, sugar: r2(b.sugar + 3), start: r2(b.start + 3) } } }, fact: 'He crushed them and pushed them under with his fingers.' });
    const lid = items.find((i) => i !== full && LID.test(i.name)); if (lid && /\b(cover\w*|lid|close\w*|shut\w*|seal\w*|over the top|keep .* out|on top|tie\w*)\b/i.test(said)) return R({ used: [lid.id], edit: { [full.id]: { brew: { ...b, lid: bare(lid.name) } } }, fact: `He laid the ${bare(lid.name)} over the top and pressed it down all round. Nothing can get at it now but what is in it already.` });
    return null;
  }
  const pot = items.find(isVessel), src = items.find((i) => i !== pot && !i.brew && (FRUIT.test(i.name) || HONEY.test(i.name) || GRAIN.test(i.name) || i.fruit)); if (!pot || !src || !/\b(crush\w*|mash\w*|squash\w*|squeez\w*|press\w*|put\w*|soak\w*|steep\w*|mix\w*|fill\w*|leav\w*|stir\w*|pound\w*|grind\w*|pour\w*|juice)\b/i.test(said) || /\b(paint|dye|draw|stain|colou?r)\b/i.test(said)) return null;
  const fruit = FRUIT.test(src.name) || src.fruit, honey = HONEY.test(src.name), grain = !fruit && !honey, water = nearWater(p.x, p.z, 2) || ['rain', 'storm'].includes((sim.weather || {}).kind) || items.some((i) => /\bwater\b/i.test(i.name)) || d2(p, life.PLACES.puddle) < 2.4;
  if (raw(pot)) return R({ edit: { [pot.id]: { wet: 82, marks: [...new Set([...(pot.marks || []), 'slumped'])] } }, used: [src.id], fact: 'It held for a little while. Then the wet went into the clay itself, the bottom grew soft, and the whole of it ran out over his feet.' });
  if (!fruit && !water) return R({ fact: `He pushed the ${bare(src.name)} down into the ${bare(pot.name)}. ${grain ? 'Dry grains in a dry pot. They rustled.' : 'It stuck to everything.'} There was no water by him to put to it.` });
  const malted = grain && ((src.marks || []).includes('sprouted') || /\b(sprouted|malt)\b/i.test(src.name)), dried = malted && wetOf(src) < 30, hot = (m.fires || []).some((f) => alight(f) && d2(f, p) < 4), sugar = honey ? 9 : fruit ? 6 : malted ? (dried ? 5 : 4) * (hot ? 1 : 0.35) : 0.7;
  const what = grain ? `wet ${malted ? 'sprouted ' : ''}grain` : honey ? 'honey and water' : `crushed ${/berr/i.test(src.name) ? 'berries' : 'fruit'}`;
  return R({ used: [src.id], edit: { [pot.id]: { name: `${pot.name.replace(/^the /i, 'a ')} of ${what}`.slice(0, 60), note: '', brew: { pot: pot.name, base: grain ? 'grain' : honey ? 'honey' : 'fruit', sugar: r2(sugar), start: r2(sugar), alc: 0, sour: 0, age: 0, left: 3, at: now, malted } } }, fact: `${fruit ? 'The skins burst and the juice ran, and he pushed it down with his fist until it was all wet pulp.' : honey ? 'It hung in the water in ropes, and then it was gone, and the water was gold.' : `The ${malted ? 'sprouted ' : ''}grain went under and the water went cloudy.`} ${grain && malted && hot ? 'He kept it close to the fire, and it grew thick, and smelled sweet.' : ''} It is all in the ${bare(pot.name)} now.` });
}
// time passing in the pot
export function brewStep(sim, m, now) {
  m = givenStep(m, now); const all = [...(m.pack || []), ...(m.out || []), ...((m.workshop || {}).items || [])]; if (!all.some((i) => i.brew)) return m.brewAt ? { ...m, brewAt: now } : m; const dt = Math.min(2, (now - (m.brewAt || now)) / H), w = m.weather || {}, air = Number.isFinite(w.tempC) ? w.tempC : 10, p = life.pose(sim, now); if (dt < 0.05 && m.brewAt) return m;
  let events = m.events || [], first = m.brewed || null; const one = (at, carried) => (i) => { if (!i.brew) return i; if (i.brew.given && i.brew.sealed) return i; const b = i.brew, q = at || i, fire = (m.fires || []).some((f) => alight(f) && Number.isFinite(q.x) && d2(f, q) < 3), T = fire ? 23 : life.inHome(q) || carried ? 9 + air * 0.3 : life.inShed(q) || life.inCafe(q, 0) ? 5 + air * 0.6 : air, go = Math.max(0, Math.min(1.35, (T - 4) / 15));
    if (b.given) { const sour = b.sour + (dt * go) / (b.lid ? 420 : 46) / (1 + b.alc / 4), n = { ...b, sour, alc: b.sour > 1 ? Math.max(0, b.alc - (sour - b.sour) * 1.5) : b.alc, age: r2(b.age + dt) }; if (carried && b.sour <= 2.2 && sour > 2.2) events = [...events, { t: now, kind: 'weathered', label: `noticed that ${i.name} has changed`, text: look(n) }].slice(-400); return { ...i, brew: n }; }
    const eats = b.sugar * (1 - Math.exp((-dt * go) / 26)), done = b.sugar < b.start * 0.2, n = { ...b, sugar: r2(b.sugar - eats * 0.999), alc: r2(b.alc + eats), age: r2(b.age + dt) }; if (n.sugar === b.sugar && eats > 0) { n.sugar = b.sugar - eats; n.alc = b.alc + eats; }
    if (done && b.alc > 0.25) { const s = (dt * go) / (b.lid ? 220 : 46) / (b.hops ? 2.5 : 1); n.sour = b.sour + s; n.alc = Math.max(0, n.alc - s * 0.5); } if (n.age > 110 && n.alc < 0.25) n.mould = true;
    const was = look(b), is = look(n); if (was !== is && carried) events = [...events, { t: now, kind: 'weathered', label: `noticed that ${i.name} has changed`, text: is }].slice(-400); if (n.alc > 2 && !first) first = now; return { ...i, brew: n, note: is }; };
  return { ...m, brewAt: now, pack: (m.pack || []).map(one(p, true)), out: (m.out || []).map(one(null, false)), ...(m.workshop ? { workshop: { ...m.workshop, items: m.workshop.items.map(one(life.PLACES.workshop, false)) } } : {}), events, ...(first ? { brewed: first } : {}) };
}
// ---- what it does to him ----
// What he has drunk goes into his blood little by little, faster with bubbles in it and on an empty belly, and his body gets rid of it at one steady rate, whatever he does.
// So it comes on after he has put the cup down, and it goes on climbing for a while. How it takes him has to do with how he was when he began.
const RANK = ['glow', 'merry', 'wobbly', 'legless'], FROM = { glow: 0.5, merry: 1.8, wobbly: 4.5, legless: 8.5 }, OUT_A_MIN = 1 / 14, TOO_MUCH = 10.5;
const SLOW = { glow: 1, merry: 0.85, wobbly: 0.6, legless: 0.35 };
const FEELS = {
  glow: 'There is a warm feeling in your belly that is spreading out to your hands.', merry: 'The ground is a little further down than you remember, your face is hot, and you keep giving small jumps in the chest that say hic.',
  wobbly: 'Your legs are doing things on their own, there are two of most things, and your tongue is too big for your mouth.', legless: 'Everything goes round when you shut your eyes, and it goes round when you open them. You cannot get up. You want to lie down exactly here.',
};
const WAYS = {
  merry: { glow: 'You are pleased with everything, and a little louder than usual.', merry: 'Everything is very good, and you would like to tell somebody so. Your thoughts are fond, bold and run on too long. You are sure of things you are not usually sure of.', wobbly: 'You lose words, and start again, and forget why. Short, muddled, fond. Small things are very funny.' },
  weepy: { glow: 'You are softer than usual, and small things go to your heart.', merry: 'Whatever has been weighing on you is suddenly enormous, and rather beautiful. You are sorry for yourself and for everybody. You say more than you would have.', wobbly: 'You are close to tears about something, and lose hold of what it was. You begin sentences to people who are not here. Short, muddled, tender.' },
  sleepy: { glow: 'You are heavy and comfortable, and see no reason to move.', merry: 'Your thoughts come slowly and lie down halfway. You agree with everything. You would like something soft to lean on.', wobbly: 'You nod off in the middle of a word and wake up in a different thought. Very short, very slow.' },
};
// fond and loud, or weeping, or half asleep: by what was on him and in him when it reached his head
export function wayOf(sim, m, hops = false) { const N = sim.needs || {}, v = (m.nerves || {}).v || 0; return N.rest < (hops ? 46 : 32) ? 'sleepy' : v >= 38 || N.social < 26 || N.comfort < 22 ? 'weepy' : 'merry'; }
export function drank(m, now, dose, { fizz = 0, hops = false, what = '' } = {}) {
  if (!(dose > 0)) return m; const t = m.tipsy || { at: now, gut: 0, level: 0, peak: 0, t: now, goes: 0 };
  return { ...m, tipsy: { ...t, gut: r2(t.gut + dose), last: now, goes: r2(t.goes + 1), fizz: Math.max(fizz, t.fizz || 0), hops: hops || !!t.hops, what: what || t.what || '', sore: null, phase: t.phase === 'sore' ? null : t.phase || null } };
}
const phaseAt = (v) => RANK.filter((k) => v >= FROM[k]).at(-1) || null;
export const phaseOf = (m) => { const t = m.tipsy; return t && RANK.includes(t.phase) ? { id: t.phase, way: t.way || 'merry', level: t.level, slow: SLOW[t.phase] } : null; };
export const sore = (m) => !!(m.tipsy && m.tipsy.phase === 'sore');
export const slowOf = (m) => { const p = phaseOf(m); return p ? p.slow : sore(m) ? 0.8 : 1; };
export const foggy = (m) => { const p = phaseOf(m); return !!p && ['wobbly', 'legless'].includes(p.id); };
export const handsOf = (m) => { const p = phaseOf(m); return !p || p.id === 'glow' ? null : p.id === 'merry' ? 'His hands are not quite where he thinks they are, so anything fine or careful is likely to slip.' : 'He can hardly stand, and his hands miss what they reach for. Anything but the simplest thing goes wrong.'; };
const SAYS = {
  glow: () => 'came over warm and pleased with everything', wobbly: () => 'could not keep his feet and sat down in the wrong place', legless: () => 'lay down where he was, because the island would not keep still',
  merry: (w) => ({ merry: 'was very merry, and told the nearest stone so', weepy: 'grew sorry for everything, and told the nearest stone so', sleepy: 'leaned on the nearest stone, and stayed leaning' })[w], sore: () => 'had a thick head and a dry mouth, and the light was much too loud',
};
export function tipsyStep(sim, m, now) {
  const t0 = m.tipsy; if (!t0) return { sim, m }; if (!Number.isFinite(t0.gut)) return { sim, m: { ...m, tipsy: null } }; // from before it was worked out like this
  const p = life.pose(sim, now), N = { ...sim.needs }, add = (o) => { for (const [k, v] of Object.entries(o)) if (Number.isFinite(N[k])) N[k] = Math.max(Math.min(8, N[k]), Math.min(100, N[k] + v)); }; let t = { ...t0 }, events = m.events || [], sim2 = sim, more = {}; const say = (label, text = null) => { events = [...events, { t: now, kind: 'feeling', label, text }].slice(-400); };
  const mins = Math.max(0, Math.min(720, (now - t.t) / MIN)); if (mins <= 0) return { sim, m }; const tau = (15 + 0.16 * (N.belly || 0)) / (1 + 0.6 * (t.fizz || 0));
  for (let left = mins; left > 0; left -= 1) { const d = Math.min(1, left), goes = t.gut * (1 - Math.exp(-d / tau)); t.gut -= goes; t.level = Math.max(0, t.level + goes - OUT_A_MIN * d); t.peak = Math.max(t.peak, t.level); }
  t.t = now; const h = mins / 60;
  // it dries him out, lets the warm out of him while he feels warm, and he does not sleep well on it
  if (t.level > 1) { if (Number.isFinite(m.water)) more.water = Math.max(8, r2(m.water - 4 * h)); if (Number.isFinite(m.warm) && !life.inHome(p) && !life.inCafe(p, 0)) more.warm = Math.max(30, r2(m.warm - 5 * h)); if (p.sleeping) add({ rest: -3 * h }); }
  const id = phaseAt(t.level), was = RANK.indexOf(t.phase), up = RANK.indexOf(id) > was && RANK.indexOf(id) > (t.top ?? -1);
  if (id && !t.way && id !== 'glow') t.way = wayOf(sim, m, t.hops);
  if (up) {
    for (const k of RANK.slice((t.top ?? -1) + 1, RANK.indexOf(id) + 1)) {
      if (k === 'glow') { add({ comfort: 10 }); more.calm = { until: Math.max((m.calm || {}).until || 0, now + 45 * MIN) }; more.drunk = (m.drunk || 0) + 1; }
      if (k === 'merry') add(t.way === 'weepy' ? { social: -6, comfort: -4 } : t.way === 'sleepy' ? { comfort: 6, rest: -6 } : { social: 12, comfort: 8 }); if (k === 'wobbly') add({ rest: -14 });
      if (k === 'legless') { add({ rest: -30 }); if (!p.sleeping && !life.atSail(sim)) sim2 = { ...sim2, act: null, queue: [{ a: 'sleepout' }] }; }
    }
    t.top = RANK.indexOf(id); if (!p.sleeping) say(SAYS[id](t.way || 'merry')); if (id !== 'glow') more.nextThinkAt = Math.min(m.nextThinkAt || now, now + MIN);
  }
  if (id) t.phase = id;
  // more than a small body will keep
  if (t.level > TOO_MUCH && !t.sick) { t.sick = now; t.gut = 0; add({ belly: -20, comfort: -14 }); if (Number.isFinite(m.water)) more.water = Math.max(8, (more.water ?? m.water) - 12); say('was sick in the grass', 'It came up faster than it had gone down. He felt a little better, and then he did not.'); }
  if (!id && t.level < 0.3 && t.gut < 0.1) {
    if (t.phase !== 'sore' && t.peak >= FROM.wobbly) { t = { ...t, phase: 'sore', sore: now + Math.min(9, (t.peak - 3) * 0.8) * H }; add({ comfort: -24, rest: -10, belly: -6 }); say(SAYS.sore()); more.nextThinkAt = Math.min(m.nextThinkAt || now, now + MIN); }
    else if (t.phase === 'sore') { const wet = more.water ?? m.water; if (Number.isFinite(wet) && wet > 70) t.sore -= mins * MIN; } // water does it good, and nothing else but time
    if (t.phase !== 'sore' || now >= t.sore) { if (t.phase === 'sore') say('the thick head had gone'); return { sim: { ...sim2, needs: N }, m: { ...m, ...more, tipsy: null, drunks: t.peak >= FROM.glow ? [...(m.drunks || []), { at: t.at, over: now, peak: r2(t.peak), way: t.way || 'merry', what: t.what, goes: t.goes, sore: t.phase === 'sore', sick: !!t.sick }].slice(-6) : m.drunks || [], events } }; }
  }
  return { sim: { ...sim2, needs: N }, m: { ...m, ...more, tipsy: { ...t, gut: Math.round(t.gut * 1e4) / 1e4, level: Math.round(t.level * 1e4) / 1e4, peak: r2(t.peak) }, events } };
}
export function brewLines(m, now) {
  const p = phaseOf(m), t = m.tipsy, out = [];
  if (p) { out.push(`${FEELS[p.id]} It began a while after you drank ${t.what || 'from that pot'}. How your thoughts go right now: ${WAYS[p.way][p.id] || 'Three or four words at a time, and most of them wrong.'}${t.way && t.top > RANK.indexOf(p.id) ? ' It is wearing off a little.' : ''}`); if (foggy(m)) out.push('You cannot quite remember what you were doing a minute ago.'); }
  else if (sore(m)) out.push(`Your head is thick and sore, your mouth is dry, and everything is too bright. It came on after you drank ${t.what || 'from that pot'}. It will pass.${t.peak >= 7 ? ' There is a hole where some of the time before you slept ought to be.' : ''}`);
  const d = (m.drunks || []).at(-1);
  if (!p && !sore(m) && d && now - d.over < 12 * 24 * H) out.push(`The last time you drank ${d.what || 'from that pot'}, ${d.peak < FROM.merry ? 'you grew warm and pleased, and that was all' : `${d.way === 'weepy' ? 'everything grew large and sad' : d.way === 'sleepy' ? 'you grew heavy and slow' : 'everything was very good for a while'}${d.peak >= FROM.wobbly ? ', and then your legs would not do as they were told' : ''}`}${d.sick ? ', and you were sick' : ''}${d.sore ? ', and afterwards your head hurt for hours' : ''}. What you make of that is yours.`);
  return out;
}
// what the page is told, so that whoever watches can see it on him
export function tipsyPublic(m) { const p = phaseOf(m), t = m.tipsy; return p ? { phase: p.id, way: p.way, k: r2(Math.min(1, p.level / 9)), fizz: t.fizz || 0, last: t.last } : sore(m) ? { phase: 'sore', way: null, k: 0, fizz: 0, last: t.last } : null; }
// ---- the hedgehog ---- he is bigger than a sip and smaller than a cup
export const quillMerry = (q, now) => { const s = q && q.merry; if (!s) return null; const min = (now - s.at) / MIN; return min > 6 && min < 25 + s.dose * 13 ? { k: Math.min(1, s.dose / 8) } : null; };
export const quillDrinks = (m, now, dose) => (!m.quill || !(dose > 0) ? m : { ...m, quill: { ...m.quill, merry: { at: quillMerry(m.quill, now) ? m.quill.merry.at : now, dose: r2((quillMerry(m.quill, now) ? m.quill.merry.dose : 0) + dose) } } });
// Quill finds a cup that somebody has left standing open
export function quillSips(sim, m, now, rnd = Math.random) {
  const q = m.quill && m.quill.doing; if (!q) return m; const i = (m.out || []).find((x) => x.brew && !x.brew.lid && x.brew.alc > 2 && x.brew.sour < 2.2 && Number.isFinite(x.x) && d2(x, q) < 3.2); if (!i || now - (m.quill.sipAt || 0) < 12 * H || rnd() > 0.2) return m;
  const left = (i.brew.left ?? 3) - 1; return { ...m, out: m.out.map((x) => (x !== i ? x : left > 0 ? { ...x, brew: { ...x.brew, left } } : { ...x, name: x.brew.pot, note: 'Empty, and licked clean.', brew: undefined, ...(x.brew.given ? { drunkUp: true } : {}) })), quill: { ...m.quill, sipAt: now, merry: { at: now, dose: doseOf(i.brew, 1) }, doing: null, did: [...(m.quill.did || []), { at: now, kind: 'sip', where: q.where, what: 'seeing to a pot somebody had left about', came: 'It prickled. He saw to a good deal of it. The path was not where he had left it, and he slept on a stone and called it a bed.' }].slice(-10), lastThinkAt: 0 } };
}
