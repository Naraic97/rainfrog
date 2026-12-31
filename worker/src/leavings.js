// What a fire leaves, and what covering it does. An open fire that burns to the end eats nearly all of its own charcoal: under two parts in a hundred of the wood's weight are left. Put out
// halfway, it leaves the black insides of what was still burning. With earth over it no air gets in, the wood chars and cannot burn, and much more is left. Ash over a glow only slows it.
// Everything is counted in hours of fire, as the wood is (fire.js). He is never told any of this, only what he sees.
import { rnd } from '../../docs/life.js';
import { together } from './pickings.js';
import { piecesOf, coalCalled } from './coals.js';
import { fireProfile, mixProfiles, profileOf } from './combustion.js';
const H = 3600_000, r2 = (v) => Math.round(v * 100) / 100;
// part of the wood's heat that is still in the charcoal: by weight about 2, 9 and 16 in a hundred, and charcoal gives about 1.75 times the heat of wood for its weight
const OPEN = 0.035, QUENCHED = 0.15, BURIED = 0.28, GLOWING = 0.12;
// Earth insulates the red beneath it. Only a little heat reaches its surface,
// fading as the covered fire finishes. This is not an exposed hearth.
export function coveredHeat(f, now) {
  if (!f?.buried || f.state !== 'embers' || !Number.isFinite(f.emberUntil) || f.emberUntil <= f.buried) return 0;
  const left = Math.max(0, Math.min(1, (f.emberUntil - now) / (f.emberUntil - f.buried)));
  return 2.25 * left;
}
// how: out (burned to the end), wet (the rain, or he put it out), buried (under earth). glow: what part of its red time it had left
export function leavings(f, how = 'out', glow = 0) {
  const burnt = f.burnt || 0, still = f.fuel || 0, charMade = f.charMade ?? burnt, fresh = still * (f.combustion?.yield ?? 1), coals = f.state === 'embers' ? Math.min(4, charMade) * GLOWING * glow : 0;
  return { coal: r2(OPEN * charMade + coals + fresh * (how === 'buried' ? BURIED : how === 'wet' ? QUENCHED : OPEN)), ash: how === 'wet' ? 0 : r2(burnt) };
}
const BLACK = 'Black, very light, and shaped like the wood it was. It squeaks, and comes off on everything.', GREY = 'Finer than any dust. It is what was left when the wood was gone, and it feels slippery between wet fingers.';
// about how many pieces of it there will be, before it is cold and they can be counted. wood: all that will have been on it
export const coalGuess = (h, wood) => (h < 0.02 ? null : `about ${coalCalled(piecesOf(wood, 0.5), h)}`);
export const ashName = (h) => (h < 0.3 ? null : h < 3 ? 'a pinch of soft grey ash' : h < 9 ? 'a handful of soft grey ash' : 'a heap of soft grey ash');
// where on the fire each lies: in the black, side by side, and never beside it. The page draws the black ground 0.55 wide to each side
const SPOT = { charcoal: [0.19, 0.12], ash: [-0.2, 0.06], sticks: [0.02, -0.2] }, ON = 0.6, gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), spotOn = (f, of) => ({ x: r2(f.x + SPOT[of][0]), z: r2(f.z + SPOT[of][1]) });
export const isLeft = (i) => !!i && i.place === 'fire' && !!SPOT[i.of]; // what he has carried off has no place any more, wherever he puts it down
export const leftOn = (m, f) => [...(m.out || []).filter((o) => o.wild), ...(m.lying || [])].filter((i) => isLeft(i) && gap(i, f) < ON);
// nothing black is left on it, only the pile of ash (Ciaran: then it is just the ash)
export const onlyAsh = (m, f) => { if (f.tree || f.state !== 'out' || f.unburnt > 0) return false; const on = leftOn(m, f); return on.length > 0 && on.every((i) => i.of === 'ash'); };
// what lies there once it is cold, as things to be come across
export function lieThere(m, f, left, now) {
  if (!m.hap) return m; const n = left.coal < 0.02 ? 0 : piecesOf((f.burnt || 0) + (f.unburnt || 0), rnd(1337, now, Math.round(f.x * 100) + 977)), c = n ? coalCalled(n, left.coal) : null, a = ashName(left.ash), wood = f.unburnt || 0, add = [], at = (of) => ({ of, ...spotOn(f, of), place: 'fire', at: now, uses: 0, wet: 6 });
  if (c) add.push({ name: c, note: BLACK, char: left.coal, bits: n, ...at('charcoal'), goneAt: now + 300 * H });
  if (a) add.push({ name: a, note: GREY, burnt: left.ash, ...at('ash'), goneAt: now + 120 * H });
  if (wood >= 0.1) add.push({ name: wood < 0.5 ? 'a half-burnt stick' : 'some half-burnt sticks', note: 'Black at one end, and still wood at the other. It smells of smoke.', burns: wood, ...(f.wood ? { wood: f.wood } : {}), ...at('sticks'), wet: 50, goneAt: now + 300 * H });
  return add.length ? { ...m, hap: { ...m.hap, n: m.hap.n + add.length }, lying: [...(m.lying || []), ...add.map((x, k) => ({ id: `w${m.hap.n + k}`, ...x }))] } : m;
}
// lit again on the same spot: the black wood that lies there burns with the rest, and the new ash falls on the old
export function burnsAgain(m, f) {
  const on = leftOn(m, f); if (!on.length) return { f, m }; const sum = (of, k) => on.filter((i) => i.of === of).reduce((a, i) => a + (Number(i[k]) || 0), 0), rest = (l) => (l || []).filter((i) => !on.includes(i));
  const c=sum('charcoal','char'), wood=sum('sticks','burns'), combustion=mixProfiles([[fireProfile(f),f.fuel||0],[profileOf({},0,true),c],[profileOf({wood:f.wood}),wood]]);
  return { f: { ...f, combustion, coalFuel:(f.coalFuel||0)+c, fuel: r2((f.fuel || 0) + c + wood), burnt: r2((f.burnt || 0) + sum('ash', 'burnt')) }, m: { ...m, out: rest(m.out), lying: rest(m.lying) } };
}
// a cold fire with nothing on it any more is only ground again. If he set stones round it, those stay, with nothing black inside them
export function tidied(m, fires, now) {
  return fires.flatMap((f) => { if (f.tree || f.state !== 'out' || f.leave || f.unburnt > 0 || (m.baking || []).some((b) => b.fire === f.id) || !(f.had || now - f.outAt > 24 * H) || leftOn(m, f).length) return [f]; return f.ring ? [f.bare ? f : { ...f, bare: true }] : []; });
}
// one time: what older fires left was lying round them. It is on them now, and two lots of one kind are one
export function ontoFires(m) {
  if (m.onFires1) return m; let out = m.out || [], lying = m.lying || []; const fires = (m.fires || []).map((f) => {
    if (f.tree || f.state !== 'out') return f; let had = f.had;
    for (const of of ['charcoal', 'ash']) {
      const mine = (l) => isLeft(l) && l.of === of && gap(l, f) < 2.5 && !(m.fires || []).some((g) => g !== f && gap(l, g) < gap(l, f)), seen = out.filter((o) => o.wild && mine(o)), all = [...seen, ...lying.filter(mine)]; if (!all.length) continue; had = true;
      const one = { ...together(all), ...spotOn(f, of) }; out = out.filter((o) => o === seen[0] || !all.includes(o)).map((o) => (o === seen[0] ? one : o)); lying = lying.filter((l) => !all.includes(l) || (!seen.length && l === all[0])).map((l) => (l === all[0] ? one : l));
    }
    return had ? { ...f, had } : f; });
  return { ...m, onFires1: 1, fires, ...(m.out ? { out } : {}), ...(m.lying ? { lying } : {}) };
}
// ---- covering it, and opening it up ----
const COVER = /\b(cover\w*|bur(?:y|ies|ied|ying)|heap\w*|bank\w*|smother\w*|pile\w*|pil(?:e|ing)|blanket\w*|hide|tuck\w*|shovel\w*|scoop\w*|push\w*|rak\w*|spread\w*|sprinkl\w*|scatter\w*|pat\w*|seal\w*|put\w*|lay\w*|throw\w*|pack\w*|drop\w*)\b/i;
const OVER = /\b(over|on top|on to|onto|on|cover\w*|bur(?:y|ied|ying)|bank\w*|smother\w*|under)\b/i, EARTH = /\b(earth|soil|mud|sand|turf|turves|sods?|dirt|clay|peat|moss)\b/i, ASH = /\b(ash(?:es)?|the grey)\b(?!\s+(?:sticks?|wood|rods?|branch\w*|logs?|twigs?))/i, IT = /\b(fire|flames?|embers?|glow\w*|coals?|red|burning|it)\b/i;
const OPENS = /\b(dig\w*|open\w*|uncover\w*|scrap\w*|clear\w*|brush\w*|rak\w*|lift\w*|pull\w*|take|look\w*|poke\w*|stir\w*|blow\w*|break\w*|sweep\w*|move|push\w*)\b/i, SOFT = (i) => EARTH.test(i.name || '') && !i.fired && !/\b(bowl|pot|cup|jug|drum|brick\w*|tile|face|dry|dried|hard|baked)\b/i.test(i.name || '');
// Deliberately exposing the mound is distinct from blowing at its surface.
export const uncovering = (s) => /\b(?:uncover\w*|open\w*|dig\w*|scrap\w*|clear\w*|brush\w*|rak\w*|lift\w*|pull\w*|take|sweep\w*|move\w*|push\w*)\b[^.;]{0,70}\b(?:earth|soil|mound|heap|mud|sand|turf|covered fire|fire)\b/i.test(s) && !/\b(?:cover|bury|bank)\w*\b[^.;]{0,30}\b(?:again|more)\b/i.test(s);
export function cover(req, items, f, now, glowH) {
  if (!f || f.tree) return null; const s = String(req.intent || ''), set = (x) => (fires) => fires.map((y) => (y.id === f.id ? { ...y, ...x } : y));
  if (f.buried) {
    if (!uncovering(s)) return null;
    // air gets in again. What has not charred yet takes fire
    const past = Math.max(0, Math.min(1, (now - f.buried) / Math.max(1, f.emberUntil - f.buried))), left = r2((f.fuel || 0) * (1 - past));
    // A hot mound made from embers can still have red coals, even without any
    // wood left. Exposing them speeds their cooling; it cannot create new fuel.
    if (left <= 0.3 && now < f.emberUntil && (f.leave?.coal || 0) > 0.02) return { fires: set({ state: 'embers', buried: undefined, banked: undefined, leave: undefined, fuel: 0, last: now, emberUntil: now + Math.max(1, (f.emberUntil - now) / 3), hot: Math.min(300, f.hot || 300) }), fact: 'He scraped the earth back. A dull red glow showed beneath it, and brightened where the air reached it.' };
    return left > 0.3 ? { fires: set({ state: 'flames', buried: undefined, leave: undefined, fuel: left, burnt: r2((f.burnt || 0) + f.fuel - left), last: now }), fact: 'Thick smoke came out where he opened it. The wood under there was black all over and glowing at the edges, and a moment after the air reached it, it was burning again.' } : { fires: set({ state: 'out', outAt: now, buried: undefined, leave: { ...f.leave } }), fact: 'The earth was warm to his hands. Under it there was no red left, and it was all black.' };
  }
  if (f.state === 'embers' && f.banked && OPENS.test(s) && !EARTH.test(s) && !(COVER.test(s) && ASH.test(s) && /\b(more|over|again|on top)\b/i.test(s))) return { fires: set({ banked: undefined, emberUntil: now + Math.max(0.2 * H, (f.emberUntil - now) / 3) }), fact: 'The grey slid away, and it was red underneath, as red as when he had covered it.' };
  if (!COVER.test(s) || !OVER.test(s) || !IT.test(s)) return null;
  const soil = EARTH.test(s), held = items.find((i) => (soil ? SOFT(i) : /\bash(?:es)?\b/i.test(i.name || '') && !i.wood)), used = held ? [held.id] : [];
  if (soil && !/\b(clay|pot|bowl)\b[^.;]*\b(in|into|inside|under)\b[^.;]*\b(fire|flames?|embers?)\b/i.test(s)) {
    const hours = Math.min(8, 2 + (f.fuel || 0)), glow = f.state === 'embers' ? Math.max(0, Math.min(1, (f.emberUntil - now) / H / glowH / (f.banked ? 3 : 1))) : 0;
    return { used, fires: set({ state: 'embers', buried: now, banked: undefined, leave: leavings(f, 'buried', glow), emberUntil: now + hours * H, hot: 420, last: now }), fact: `${f.state === 'flames' ? 'The flames went under one after another. White smoke pushed out through the cracks, and where he patted them shut it came out somewhere else, thinner each time.' : 'The red went out of sight. A little smoke came through, and then none.'} It is a dark heap now, and warm on top.` };
  }
  if (ASH.test(s) && f.state === 'embers' && !f.banked && (held || (f.burnt || 0) >= 0.3)) return { used, fires: set({ banked: now, emberUntil: now + Math.max(0, f.emberUntil - now) * 3 }), fact: 'The grey closed over the red until no light came through at all. It looks quite dead. A hand held over it is warm.' };
  if (ASH.test(s) && f.state === 'flames') return { used, fires: set({}), fact: 'The ash slid down between the burning sticks. The flames ducked, and came up again beside it.' };
  return null;
}
// ---- what he sees of it ---- as it stood when he last looked, and which wood he has watched go down
const level = (f) => (f.buried ? 'buried' : f.state === 'flames' ? (f.fuel > 4 ? 'high' : f.fuel > 1 ? 'well' : 'low') : f.state === 'embers' ? (f.banked ? 'grey' : 'glow') : 'cold');
const BURNS = ['high', 'well', 'low'], FOUND = { low: 'burning low, with little left in it', glow: 'down to a red glow', cold: 'cold and grey', grey: 'grey all over' };
export function lookAt(m, f, now) {
  if (f.tree) return { f, m }; const l = level(f), was = f.saw; let o = m, event = null; if (was && was.level === l && now - was.at < 4 * 60_000) return { f, m };
  if (was && was.level !== l && now - was.at > 20 * 60_000 && FOUND[l]) event = { t: now, kind: 'fire', label: `came back to his fire and it was ${FOUND[l]}`, text: null };
  if (was && BURNS.includes(was.level) && l === 'cold' && now - was.at > 20 * 60_000) o = { ...o, fireLost: now };
  if (was && BURNS.includes(was.level) && !BURNS.includes(l) && l !== 'buried' && now - was.at < H && f.wood && !f.mixed) o = { ...o, fireSeen: { ...(o.fireSeen || {}), [f.wood]: now } };
  return { f: { ...f, saw: { level: l, at: now } }, m: o, event };
}
const LASTS = (k) => (k >= 1.4 ? 'burned slowly, and glowed long after' : k >= 0.85 ? 'burned for a fair while' : 'was very soon gone');
export function sawLines(m, WOOD, LOOK, now) {
  const seen = Object.keys(m.fireSeen || {}).filter((k) => LOOK[k]), out = []; if (seen.length) out.push(`What you have watched burn down in fires of yours: ${seen.map((k) => `${LOOK[k]} ${LASTS(WOOD[k])}`).join('; ')}.`);
  if (m.fireLost && now - m.fireLost < 72 * H) out.push('The last time you went away from a fire that was burning, it was cold when you came back.'); return out;
}
