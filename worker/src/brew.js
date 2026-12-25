// What happens to sweet wet things that are left alone. There is yeast on the skin of every berry, and in every handful of flour. It eats the sweetness and gives back bubbles, and
// something else. Left open too long, other small lives turn that sour. All of it takes its real time, faster in the warm and hardly at all in the cold. Nobody tells him any of it.
import { unlessNot } from './trip.js';
import * as life from '../../docs/life.js';
import { kindOf, wetOf } from './weathering.js';
import { nearWater } from '../../docs/terrain.js';
import { alight } from './fire.js';
const H = 3600_000, MIN = 60_000, r2 = (v) => Math.round(v * 100) / 100, bare = (n) => String(n || '').replace(/^(a|an|some|the)\s+/i, ''), d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const VESSEL = /\b(bowls?|cups?|pots?|jars?|jugs?|vessels?|basins?|gourds?|troughs?|buckets?|beakers?)\b/i, FRUIT = /\b(\w*berr(?:y|ies)|round fruits?|fruits?|apples?|plums?|sloes?|grapes?|haws|hips)\b/i, HONEY = /\bhoney\w*\b/i, GRAIN = /\b(grains?|barley|oats?|wheat|rye|malt)\b/i, LID = /\b(leaf|leaves|bark|hide|skin|cloth|slate|slab|flat stone|lid|clay)\b/i, HOPS = /\b(papery green cones?|hops?)\b/i;
export const DRINK = /\b(drink\w*|drank|sip\w*|taste\w*|swallow\w*|gulp\w*|lick\w*|try some)\b/i;
export const isVessel = (i) => VESSEL.test(i.name || '') && !/\bcrushed\b/i.test(i.name || '');
const raw = (i) => kindOf(i.name).id === 'clay' && !i.fired && !i.tarred;
export function look(b) { // how it looks and smells just now
  const s = b.sour > 2.2 ? 'It has gone quiet and thin, and smells so sharp that it makes his eyes run.' : b.mould ? 'There is grey fur on the top of it, and it smells of cellars.' : b.alc < 0.25 ? (b.age > 20 ? 'It lies there, cold and still, much as he left it.' : 'Wet and still.') : b.sugar > b.start * 0.55 ? 'Small bubbles keep climbing up the side of it, and it ticks when he puts his ear close.' : b.sugar > b.start * 0.15 ? 'It is working by itself: a thick froth has pushed the skins up to the top, and it whispers. It is a little warm.' : 'It has gone quiet, and clear on top with dregs under it. It smells sweet and sharp at once, with something in it that goes up his nose.';
  return b.hops && b.alc > 0.25 && b.sour <= 2.2 ? `${s} There is a green bitter smell over it.` : s;
}
// one try to do with it: put together, covered, or drunk
export function work(m, sim, req, items, p, now) {
  const said = String(req.intent || ''), full = items.find((i) => i.brew); const R = (o) => ({ used: [], edit: {}, made: [], ...o });
  if (full) {
    const b = full.brew;
    if (DRINK.test(unlessNot(said))) {
      const left = (b.left ?? 3) - 1, all = /\b(all|whole|every drop|empty)\b/i.test(said), n = all ? b.left ?? 3 : 1, empty = all || left <= 0;
      const taste = b.mould ? 'It tasted of old cupboards, and he spat most of it out.' : b.sour > 2.2 ? 'It was so sour that his whole face folded up. It was not bad, only not something to drink.' : b.alc < 0.25 ? 'Sweet, thick and full of bits.' : b.sugar > b.start * 0.3 ? 'It prickled all over his tongue. Sweet, and then sharp, and then a small warm feeling going down.' : `Not sweet any more. ${b.hops ? 'Bitter first, and then' : 'Sour first, and then'} a warmth that went down his throat and stayed in his belly.`;
      return R({ edit: { [full.id]: empty ? { name: b.pot, note: 'Empty, and stained inside. It still smells of what was in it.', brew: undefined, wet: 40 } : { brew: { ...b, left } } }, dose: b.mould || b.sour > 2.2 ? 0 : r2(b.alc * n), belly: 3 * n, fact: `He drank ${all ? 'all of it' : 'some of it'}. ${taste}` });
    }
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
  const all = [...(m.pack || []), ...(m.out || [])]; if (!all.some((i) => i.brew)) return m.brewAt ? { ...m, brewAt: now } : m; const dt = Math.min(2, (now - (m.brewAt || now)) / H), w = m.weather || {}, air = Number.isFinite(w.tempC) ? w.tempC : 10, p = life.pose(sim, now); if (dt < 0.05 && m.brewAt) return m;
  let events = m.events || [], first = m.brewed || null; const one = (at, carried) => (i) => { if (!i.brew) return i; const b = i.brew, q = at || i, fire = (m.fires || []).some((f) => alight(f) && Number.isFinite(q.x) && d2(f, q) < 3), T = fire ? 23 : life.inHome(q) || carried ? 9 + air * 0.3 : life.inShed(q) || life.inCafe(q, 0) ? 5 + air * 0.6 : air, go = Math.max(0, Math.min(1.35, (T - 4) / 15));
    const eats = b.sugar * (1 - Math.exp((-dt * go) / 26)), done = b.sugar < b.start * 0.2, n = { ...b, sugar: r2(b.sugar - eats * 0.999), alc: r2(b.alc + eats), age: r2(b.age + dt) }; if (n.sugar === b.sugar && eats > 0) { n.sugar = b.sugar - eats; n.alc = b.alc + eats; }
    if (done && b.alc > 0.25) { const s = (dt * go) / (b.lid ? 220 : 46) / (b.hops ? 2.5 : 1); n.sour = b.sour + s; n.alc = Math.max(0, n.alc - s * 0.5); } if (n.age > 110 && n.alc < 0.25) n.mould = true;
    const was = look(b), is = look(n); if (was !== is && carried) events = [...events, { t: now, kind: 'weathered', label: `noticed that ${i.name} has changed`, text: is }].slice(-400); if (n.alc > 2 && !first) first = now; return { ...i, brew: n, note: is }; };
  return { ...m, brewAt: now, pack: (m.pack || []).map(one(p, true)), out: (m.out || []).map(one(null, false)), events, ...(first ? { brewed: first } : {}) };
}
// ---- what it does to him ----
const PHASES = [
  { from: 0, id: 'glow', slow: 1, line: 'There is a warm feeling in your belly that is spreading out to your hands.', style: 'You are pleased with everything, and a little louder than usual.' },
  { from: 14, id: 'merry', slow: 0.85, line: 'The ground is a little further down than you remember. Everything is very good, and you would like to tell somebody so.', style: 'Your thoughts are fond, bold and run on too long. You are sure of things you are not usually sure of.' },
  { from: 45, id: 'wobbly', slow: 0.6, line: 'Your legs are doing things on their own, and your tongue is too big for your mouth.', style: 'You lose words, and start again, and forget why. Short, muddled, fond.' },
];
export function drank(m, now, dose) { const t = m.tipsy && !m.tipsy.over ? m.tipsy : { at: now, dose: 0 }; return dose > 0.6 ? { ...m, tipsy: { ...t, dose: r2(t.dose + dose), last: now } } : m; }
const span = (t) => 25 + t.dose * 14; // minutes
export function phaseOf(m, now) { const t = m.tipsy; if (!t) return null; const min = (now - t.at) / MIN, L = span(t); if (min < 8 || min > L) return null; let ph = PHASES[0]; for (const x of PHASES) if (min >= x.from + 8 && (x.id !== 'wobbly' || t.dose > 4.5) && (x.id !== 'merry' || t.dose > 1.5)) ph = x; return ph; }
export const sore = (m, now) => { const t = m.tipsy; if (!t || t.dose < 5) return false; const min = (now - t.at) / MIN; return min > span(t) && min < span(t) + 60 * Math.min(9, t.dose * 0.8); };
export const slowOf = (m, now) => { const p = phaseOf(m, now); return p ? p.slow : sore(m, now) ? 0.8 : 1; };
export function tipsyStep(sim, m, now) {
  const t = m.tipsy; if (!t) return m; const ph = phaseOf(m, now), bad = sore(m, now), id = ph ? ph.id : bad ? 'sore' : now - t.at > span(t) * MIN ? 'over' : null; if (!id || id === t.phase) return m;
  const N = { ...sim.needs }, add = (o) => { for (const [k, v] of Object.entries(o)) N[k] = Math.max(8, Math.min(100, N[k] + v)); }; const E = { glow: 'came over warm and pleased with everything', merry: 'was very merry, and told the nearest stone so', wobbly: 'could not keep his feet and sat down in the wrong place', sore: 'woke to a thick head and a dry mouth, and light that was much too loud' }[id];
  if (id === 'glow') add({ comfort: 10 }); if (id === 'merry') add({ social: 12, comfort: 8 }); if (id === 'wobbly') add({ rest: -18 }); if (id === 'sore') add({ comfort: -30, rest: -14, belly: -10 });
  return { sim: { ...sim, needs: N }, m: { ...m, tipsy: id === 'over' ? null : { ...t, phase: id }, drunk: id === 'glow' ? (m.drunk || 0) + 1 : m.drunk || 0, events: E ? [...m.events, { t: now, kind: 'feeling', label: E, text: null }].slice(-400) : m.events } };
}
export function brewLines(m, now) { const p = phaseOf(m, now), out = []; if (p) out.push(`${p.line} How your thoughts go right now: ${p.style}`); else if (sore(m, now)) out.push('Your head is thick and sore, your mouth is dry, and everything is too bright. It came on after what you drank out of that pot. It will pass.'); return out; }
// Quill finds a cup that somebody has left standing open
export function quillSips(sim, m, now, rnd = Math.random) {
  const q = m.quill && m.quill.doing; if (!q) return m; const i = (m.out || []).find((x) => x.brew && !x.brew.lid && x.brew.alc > 2 && x.brew.sour < 2.2 && Number.isFinite(x.x) && d2(x, q) < 3.2); if (!i || now - (m.quill.sipAt || 0) < 12 * H || rnd() > 0.2) return m;
  const left = (i.brew.left ?? 3) - 1; return { ...m, out: m.out.map((x) => (x !== i ? x : left > 0 ? { ...x, brew: { ...x.brew, left } } : { ...x, name: x.brew.pot, note: 'Empty, and licked clean.', brew: undefined })), quill: { ...m.quill, sipAt: now, doing: null, did: [...(m.quill.did || []), { at: now, kind: 'sip', where: q.where, what: 'seeing to a pot somebody had left about', came: 'It prickled. He saw to a good deal of it. The path was not where he had left it, and he slept on a stone and called it a bed.' }].slice(-10), lastThinkAt: 0 } };
}
