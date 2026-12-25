// What the toad has behind its eyes. When it is badly frightened (a great beak round it, an owl over it, rough hands) thick white drops stand out of its skin there. To whoever gets it on the
// skin or in the mouth it is horrible: numb, then sick, and then for about an hour nothing looks or sounds as it should. It wears off by itself and leaves nothing behind but an odd memory.
// A toad that is only sat with, or touched kindly, has none of it to show. Nobody tells him what it is, what it is for, or what could be done with it. He sees what happens in front of him, and
// feels what comes of what he does himself. What he makes of it is his. (How the drops look is in docs/folk.js, and the heron with the toad in its beak in docs/heron.js.)
import * as life from '../../docs/life.js';
import { heronAt } from '../../docs/heron-move.js';
import { owlAt } from '../../docs/owl.js';
import { wayTo } from './heronwater.js';
import { unlessNot } from './trip.js';

const MIN = 60_000, H = 3600_000, DAY = 24 * H, KEEP = 400, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100, clamp = (v) => Math.max(0, Math.min(100, v));
const BIRD = 'the tall grey bird';
export const DROPS = 3, REFILL = 2 * DAY, STANDS = 40 * MIN, ON_SKIN = 3 * H, KEEPS = 4 * DAY; // how often it can be taken off, how long until there is more, how long it stands, stays on him, and is any good on a thing
const T = (m) => m.toad || {}, set = (m, patch) => ({ ...m, toad: { ...T(m), ...patch } });
const tell = (m, now, kind, label, text = null) => ({ ...m, nextThinkAt: Math.min(m.nextThinkAt || now, now + 20_000), events: [...(m.events || []), { t: now, kind, label, text }].slice(-KEEP) });
const covered = (p) => p.sleeping || life.inHome(p) || life.inCafe(p, 0) || life.inShed(p);
export const toadHere = (sim, now) => { const v = life.callerAt(sim, now); return v && v.kind === 'toad' && !v.isle ? v : null; };
export const drops = (m, now) => { const o = T(m).ooze; return o && now >= o.at && now < o.until && o.left > 0 ? o : null; };
// a fright brings it out, if there is any to come
export function frighten(m, now, wet = false) { const t = T(m); if (t.ooze && now < t.ooze.at + REFILL) return m; return set(m, { ooze: { at: now, until: now + (wet ? STANDS / 2 : STANDS), left: DROPS, told: false } }); }
const moment = (m, now, text, bond, seen = true) => { const r = (m.folk || {}).toad; return r ? { ...m, folk: { ...m.folk, toad: { ...r, bond: clamp((r.bond || 0) + bond), moments: [...(r.moments || []), { at: now, text, seen }].slice(-12) } } } : m; };

// ---- what it does to him ----
const COURSE = {
  taste: { end: 95, by: [
    { from: 0, id: 'numb', slow: 1, label: 'his mouth has gone numb, and it tingles', line: 'Your mouth is numb and tingling, and wet at the corners, and your tongue does not feel like yours.', style: null, effect: { comfort: -8 } },
    { from: 7, id: 'sick', slow: 0.75, label: 'was sick, and sat down', line: 'Your belly has turned right over. You have been sick, and it may not be finished. Your heart bumps.', style: 'Short thoughts, mostly about your belly and sitting still.', effect: { comfort: -10, belly: -14 } },
    { from: 24, id: 'strange', slow: 0.7, label: 'looking at everything as if it had been put back wrong', line: 'You are not so sick now, but nothing is right. The colours are the wrong ones, and they lean. Sounds come late, or from the wrong side, or too big for what made them.', style: 'You are puzzled more than afraid. Say what you see and hear just as it seems to you, wrong as it is, and do not put it right. Plain words, small thoughts, and now and then one that goes off sideways.', effect: {} },
    { from: 80, id: 'thin', slow: 0.9, label: 'things are going back to where they belong', line: 'It is going off. Most of the colours are their own again. You are tired, and your mouth still tingles a little.', style: null, effect: { rest: -6 } },
  ] },
  touch: { end: 40, by: [
    { from: 0, id: 'numb', slow: 1, label: 'his fingers have gone numb where the white stuff was, and it is creeping up', line: 'Where the white stuff was on your skin it tingles and has no feeling in it, and the tingling has got as far as your mouth.', style: null, effect: { comfort: -5 } },
    { from: 9, id: 'queer', slow: 0.85, label: 'a bit sick, and the colours are not quite right', line: 'You feel a bit sick. The colours are a little too strong, and small sounds are too near.', style: 'You are not quite yourself. Notice one or two things that look or sound a little wrong, plainly.', effect: { comfort: -5, belly: -4 } },
  ] },
};
export const phaseOf = (m, now) => { const d = T(m).dose; if (!d || d.over) return null; const c = COURSE[d.how], min = (now - d.at) / MIN; if (min < 0 || min >= c.end) return null; let p = c.by[0]; for (const x of c.by) if (min >= x.from) p = x; return p; };
export const slowOf = (m, now) => { const p = phaseOf(m, now); return p ? p.slow : 1; };
const wrong = (p) => !!p && (p.id === 'strange' || p.id === 'queer');
// what presses on him while it lasts (nerves.js)
export const pressOf = (m, now) => { const p = phaseOf(m, now); return !p ? null : p.id === 'strange' ? { w: 15, what: 'nothing looking or sounding as it should' } : p.id === 'sick' ? { w: 14, what: 'feeling so sick' } : p.id === 'thin' ? null : { w: 7, what: 'the tingling' }; };
// one thing out of that hour that he will not get rid of: as it is then, and as he has it afterwards
const ODD = [
  [(c) => c.wet, 'every drop of the rain makes a small yellow noise', 'every drop of the rain made a small yellow noise'],
  [(c) => c.dark, 'the dark has a grain in it, like wood, and you can feel which way it runs', 'the dark had a grain in it, like wood, and you could feel which way it ran'],
  [(c) => !c.dark, 'your shadow is a little late, and hurries to catch you up', 'your shadow was a little late, and hurried to catch you up'],
  [() => true, 'something is humming one long low note, and you are sure that the note is green', 'something hummed one long low note, and you were sure that the note was green'],
  [() => true, 'the grass is counting under its breath, and has got to a number you do not know', 'the grass was counting under its breath, and got to a number you do not know'],
  [() => true, 'your feet are a very long way off, and they mean well', 'your feet were a very long way off, and they meant well'],
  [() => true, 'the stones have all just stopped talking', 'the stones had all just stopped talking'],
];
// a stronger go takes over from a weaker one, and nothing is ever piled on top of itself
export function dose(sim, m, now, how, rnd = Math.random) {
  const cur = phaseOf(m, now) && T(m).dose; if (cur && (cur.how === how || cur.how === 'taste')) return m;
  const w = (m.weather || {}).kind, c = { wet: ['rain', 'drizzle', 'storm'].includes(w), dark: life.daylight(now) < 0.35 }, had = (T(m).past || []).map((x) => x.odd), can = ODD.filter(([ok]) => ok(c)), left = can.filter((o) => !had.includes(o[2])), l = left.length ? left : can, o = l[Math.min(l.length - 1, Math.floor(rnd() * l.length))];
  return set(m, { dose: { at: now, how, phase: null, now: o[1], then: o[2] } });
}
function doseStep(sim, m, now) {
  const d = T(m).dose; if (!d || d.over) return { sim, m }; const p = phaseOf(m, now);
  if (!p) return { sim, m: tell(set(m, { dose: { ...d, over: now }, past: [...(T(m).past || []), { at: d.at, how: d.how, odd: d.then }].slice(-6) }), now, 'feeling', d.how === 'taste' ? 'everything looks and sounds like itself again' : 'the tingling has gone', d.how === 'taste' ? `It had been about an hour. What he could not get rid of was that ${ofHim(d.then)}.` : null) };
  if (p.id === d.phase) return { sim, m }; const needs = { ...sim.needs }; for (const [k, v] of Object.entries(p.effect)) if (Number.isFinite(needs[k])) needs[k] = needs[k] > 15 ? Math.max(15, needs[k] + v) : needs[k];
  return { sim: { ...sim, needs }, m: tell(set(m, { dose: { ...d, phase: p.id } }), now, 'feeling', p.label) };
}
const ofHim = (t) => t.replace(/\byou were\b/g, 'he was').replace(/\byou do\b/g, 'he does').replace(/\byour\b/g, 'his').replace(/\bcatch you\b/g, 'catch him').replace(/\byou\b/g, 'he');

// ---- on his own skin ----
export const smeared = (m, now) => { const s = T(m).smear; return !!s && now < s.until; };
export const milky = (i, now) => !!(i && i.milk && now - i.milk < KEEPS);

// ---- the bird and the toad ----
// It finds the toad in the wet grass at the edge of the water while he is there to see, and takes it for a frog. Worked out once, a little ahead of time, so that the page shows it as it happens.
const again = (t) => (t.sawIt ? 14 : 2) * DAY;
export function scene(sim, m, now, rnd = Math.random) {
  const h = m.heron, t = T(m); if (!h || h.phase !== 'fishing' || !h.seen || h.hit || h.alarm && !h.alarm.thought || sim.stray || life.atSail(sim) || life.ashore(sim.pos) || now - (t.sceneAt || 0) < again(t)) return null;
  const p = life.pose(sim, now), last = (h.segs || []).at(-1); if (covered(p) || !last || last.end - now > 3.5 * MIN || last.end < now + 40_000) return null;
  const at = last.at || last.path.at(-1), S = last.end, d = d2(p, at); if (d < 3.2 || d > 13 || h.until - S < 3 * MIN) return null;
  for (let k = now; k <= S + 45 * MIN; k += 4 * MIN) if (life.visitorAt(k, sim.seed || 1337)) return null; if (rnd() > 0.2) return null;
  for (let i = 0; i < 120; i++) {
    const a = rnd() * 6.283, r = 2.3 + rnd() * 2.6, x = r2(at.x + Math.sin(a) * r), z = r2(at.z + Math.cos(a) * r), c = life.clearSpot({ x, z }); if (!life.openGround(x, z) || d2(c, { x, z }) > 0.05 || d2(p, { x, z }) < 2.6) continue;
    const way = wayTo(at, { x, z }, r - 1.75); if (!way || !way.length) continue; const end = { x: r2(way.at(-1).x), z: r2(way.at(-1).z) }, gap = d2(end, { x, z }); if (gap < 1.5 || gap > 2.05) continue;
    const path = [at, ...way.map((q) => ({ x: r2(q.x), z: r2(q.z) }))], len = path.reduce((n, q, j) => n + (j ? d2(path[j - 1], q) : 0), 0), face = r2(Math.atan2(x - end.x, z - end.z)); let k = S; const segs = [];
    const add = (what, ms, more = {}) => { segs.push({ do: what, start: k, end: k + Math.round(ms), ...(more.path ? more : { at: end, face, ...more }) }); k += Math.round(ms); };
    add('sneak', Math.max(5000, len * 6500), { path }); add('eye', 5000); const grab = k; add('grab', 1300); add('hold', 3200); const drop = k; add('spit', 6000); add('wipe', 9000); add('eye', 4000);
    const id = `td${Math.floor(now / MIN)}`, stray = { id, kind: 'toad', x, z, start: S - 15_000, end: drop + 36 * MIN, held: { from: grab + 800, to: drop } };
    return { sim: { ...sim, stray, cooldowns: { ...(sim.cooldowns || {}), [`greet:${id}`]: k + 4 * MIN } }, m: set({ ...m, heron: { ...h, phase: 'toad', segs: [...h.segs, ...segs] } }, { sceneAt: now, scene: { id: h.id, stray: id, drop, end: k, x, z } }) };
  }
  return null;
}
function sceneStep(sim, m, now, rnd) {
  const c = T(m).scene; if (!c) return scene(sim, m, now, rnd) || { sim, m };
  const h = m.heron && m.heron.id === c.id ? m.heron : null, on = !!h && h.phase === 'toad'; let o = m, s = sim;
  // something sent the bird off before it came to that: the toad was never taken up, or it is let fall there and then
  if (!on && now < c.drop && !c.done) { const v = sim.stray && sim.stray.id === c.stray ? sim.stray : null, had = v && now >= v.held.from; if (v) s = { ...sim, stray: { ...v, held: had ? { ...v.held, to: now } : null } }; return { sim: s, m: set(had ? frighten(m, now) : m, { scene: null, sceneAt: now - again(T(m)) + 12 * H }) }; }
  if (now >= c.drop && !c.done) {
    const p = life.pose(sim, now), saw = !covered(p) && !life.ashore(p) && d2(p, c) < 14; o = set(frighten(o, now, ['rain', 'drizzle', 'storm'].includes((m.weather || {}).kind)), { scene: { ...c, done: true }, ...(saw ? { sawIt: now } : {}) });
    o = moment(o, now, `was taken up by ${BIRD}, and dropped again at once`, 0, saw);
    if (saw) { const label = `${BIRD} picked up the toad, and dropped it again at once`; o = tell(o, now, 'heron', label, 'It had the toad crossways in its beak. Then its beak came open and the toad fell out. It shook its head, over and over, and wiped its beak on the grass, first one side and then the other. The toad sat where it had fallen, swelled up tight.'); o = { ...o, heronKnown: { ...(o.heronKnown || {}), moments: [...((o.heronKnown || {}).moments || []), { at: now, text: label }].slice(-8) } }; }
  }
  if (now >= c.end || !on) o = set(on ? { ...o, heron: { ...o.heron, phase: 'fishing', lost: now + 9 * MIN } } : o, { scene: null });
  return { sim: s, m: o };
}

// ---- one round of it ----
export function toadStep(sim0, m0, now, rnd = Math.random) {
  let { sim, m } = sceneStep(sim0, m0, now, rnd); ({ sim, m } = doseStep(sim, m, now));
  const v = toadHere(sim, now), p = life.pose(sim, now), w = (m.weather || {}).kind, wet = ['rain', 'drizzle', 'storm'].includes(w);
  if (v && !T(m).scene) {
    const q = ((m.folk || {}).toad || {}).moments || [], big = q.filter((x) => /^swelled up to twice/.test(x.text)).at(-1); if (big && big.at > (T(m).quillAt || 0)) m = set(now - big.at < 5 * MIN ? frighten(m, now, wet) : m, { quillAt: big.at });
    const o = owlAt(now, sim.seed || 1337, m.trees || {}); if (o && o.perched && d2(o, v) < 9 && T(m).owl !== o.id) m = set(frighten(m, now, wet), { owl: o.id });
    const c = m.thunder; if (c && c.loud > 0.6 && now - c.at < 90_000) m = frighten(m, now, wet);
  }
  const o = drops(m, now);
  if (v && o && !o.told && !covered(p) && d2(p, v) < 4.2) m = tell(set(m, { ooze: { ...o, told: true } }), now, 'found', 'saw something white on the toad', 'It stood in thick drops behind its eyes, one side and the other, and it had not been there before. The toad kept quite still.');
  if (T(m).smear && (now >= T(m).smear.until || ['soak', 'swim'].includes(p.mode) || (wet && !covered(p) && !life.ashore(p) && w !== 'drizzle'))) m = set(m, { smear: null });
  for (const k of ['pack', 'out']) if ((m[k] || []).some((i) => i.milk && !milky(i, now))) m = { ...m, [k]: m[k].map((i) => (i.milk && !milky(i, now) ? { ...i, milk: undefined, note: String(i.note || '').replace(MARK, 'There is an old yellow crust on it that flakes off.') } : i)) };
  return { sim, m };
}

// ---- what he does with it ----
const MARK = 'There is a smear of thick white stuff on it, off the toad.', STUFF = '(?:toad\\w*|white|stuff|drops?|smear|ooze)';
const near = (verb) => new RegExp(`\\b(?:${verb})\\b((?:\\s+[\\w']+){0,5}?)\\s+${STUFF}\\b`, 'i'), ASIDE = /\b(beside|near|with|by|next|while|for|to|if|from|where|how|why|what)\b/i, OTHERS = /\b(?:give|giving|offer\w*|feed\w*|share|sharing|bring\w*|show\w*|let the toad|if the toad|whether the toad|for the toad)\b/i;
const at = (re, t) => { const x = re.exec(t); return !!x && !ASIDE.test(x[1] || ''); };
const TASTE = near('lick\\w*|tast(?:e|es|ing)|eat|eats|eating|nibbl\\w*|swallow\\w*|chew\\w*|suck\\w*'), TONGUE = /\b(?:lick\w*|suck\w*|tast(?:e|ing)) (?:it|them|that|this|(?:some|a bit|a little|a drop)(?: of (?:it|that))?|(?:it )?off (?:my|his)|my (?:fingers?|hands?))\b|\b(?:in|into|on|to) my (?:mouth|tongue|lips?)\b/i;
const ROUGH = near('squeez\\w*|pinch\\w*|grab\\w*|snatch\\w*|shak(?:e|ing)|hit|hitting|kick\\w*|bit(?:e|ing)|chas(?:e|ing)|scar(?:e|ing)|frighten\\w*|startl\\w*|jab\\w*|poke|poking|prod\\w*|stab\\w*|throw\\w*|wrestl\\w*|flip\\w*|turn over|push\\w*');
const TOUCH = near('touch\\w*|strok\\w*|pat|patting|feel|feeling|press\\w*|hold|holding|lift\\w*|pick(?:ing)? up|rub\\w*|dab\\w*|wip(?:e|ing)|wash\\w*|clean\\w*|put (?:my|a|one) (?:hand|finger)s? on|take|taking|smear\\w*|scrap(?:e|ing)|scoop\\w*|collect\\w*|gather\\w*|get|smell\\w*|sniff\\w*');
const TAKES = /\b(scrap\w*|scoop\w*|collect\w*|gather\w*|wip\w*|dab\w*|smear\w*|rub\w*|dip\w*|take|taking|get|catch|soak\w*|put|coat\w*)\b/i, NOSE = /\b(smell\w*|sniff\w*)\b/i;
const SELF = /\b(?:on|onto|over|into|across|down|all over) (?:my|his)(?: own)? (?:\w+ )?(?:skin|back|sides?|belly|arms?|legs?|head|body|shoulders?|face)\b|\b(?:on|over|all over) (?:myself|me)\b|\b(?:smear|cover|coat|rub|paint) (?:myself|me|my (?:\w+ )?(?:skin|back|sides?|belly|arms?|legs?|head|body))\b/i;
const NOT = /\b(?:without|not|never|don't|won't|instead of|rather than|no)\s+(?:(?:to|going|even|want|ever|be)\s+){0,2}\w+(?:\s+(?:it|the toad|the white stuff))?/gi;
// what he means by it. Null: it is no business of this file, and goes the way every other try goes
export function about(sim, m, req, now, items = []) {
  const raw = `${req.intent || ''}`, t = unlessNot(raw).replace(NOT, ' '), named = /\btoads?\b/i.test(`${raw} ${(req.on || []).join(' ')}`), v = toadHere(sim, now), it = items.find((i) => milky(i, now)), white = /\b(white|stuff|drops?|smear|ooze)\b/i.test(raw);
  if (OTHERS.test(t)) return null; const T1 = named && !/\btoads?\b/i.test(t) ? `${t} the toad` : t; // "TRY the toad | to stroke it"
  const eats = at(TASTE, T1) || (TONGUE.test(t) && (named || it || smeared(m, now) || white)) || (named && /\b(lick|taste)\b/i.test(t) && !(req.ids || []).length);
  if (it && !(named && v && drops(m, now)) && (eats || SELF.test(t))) return { how: SELF.test(t) ? 'self' : 'taste', it };
  if (!v || !(named || (white && drops(m, now)))) return null;
  if (at(ROUGH, T1)) return { how: 'rough', v, eats: eats || /\b(bite|biting|mouth)\b/i.test(t) }; if (SELF.test(t) && drops(m, now)) return { how: 'self', v }; if (eats) return { how: 'taste', v };
  const on = items.find((i) => !milky(i, now)); if (on && drops(m, now) && TAKES.test(t)) return { how: 'take', v, on };
  if (at(TOUCH, T1) || (named && /\b(touch|stroke|pat|feel|hold|smell|sniff)\b/i.test(t) && !(req.ids || []).length)) return { how: NOSE.test(t) && !/\b(touch|stroke|pat|hold)\b/i.test(t) ? 'smell' : 'touch', v }; return null;
}
// he has to be beside it for that
export function aim(sim, m, req, from, now, items = []) {
  const a = about(sim, m, req, now, items); if (!a || !a.v) return null; const v = life.clearSpot({ x: a.v.x, z: a.v.z }), d = d2(from, v); if (d < 2 || d > 14) return null;
  return { x: r2(v.x + ((from.x - v.x) / d) * 1.1), z: r2(v.z + ((from.z - v.z) / d) * 1.1), face: { x: r2(v.x), z: r2(v.z) } };
}
export function act(sim, m, req, items, now, rnd = Math.random) {
  const a = about(sim, m, req, now, items); if (!a) return null; const done = (fact, o, more = {}) => ({ fact, used: [], worn: [], edit: {}, ...more, m: o });
  if (a.it) {
    const bare = { [a.it.id]: { milk: undefined, note: String(a.it.note || '').replace(MARK, '').trim() } }, n = a.it.name;
    if (a.how === 'self') return done(`He rubbed the white stuff off ${n} on to his own skin. It was sticky, and went on thin, and where it was the skin began to tingle.`, dose(sim, set(m, { smear: { at: now, until: now + ON_SKIN } }), now, 'touch', rnd), { edit: bare });
    return done(`He put his tongue to the white stuff on ${n}. It was so bitter that his whole face shut. Then he could not feel his tongue.`, dose(sim, m, now, 'taste', rnd), { edit: bare });
  }
  const v = life.clearSpot({ x: a.v.x, z: a.v.z }), p = life.pose(sim, now); if (d2(p, v) > 3.2 || T(m).scene) return done('The toad was not near enough to reach.', m);
  let o = m, was = drops(m, now); const take = (x) => { const k = drops(x, now); return k ? set(x, { ooze: { ...k, told: true, left: k.left - 1 } }) : x; };
  if (a.how === 'rough') {
    o = moment(frighten(o, now), now, 'swelled up and went hard all over when he laid hold of it', -10); const out = drops(o, now), first = out && !was; o = take(o);
    const saw = first ? ' Then thick white drops came up out of the skin behind its eyes, on both sides.' : '';
    if (a.eats) return done(`The toad blew itself up, hard and tight, and shut its eyes.${out ? `${saw} It was in his mouth before he knew, so bitter that his whole face shut. He let go. Then he could not feel his tongue.` : ' It tasted of earth and old rain, and there was no getting his mouth round it. He let go.'}`, out ? dose(sim, o, now, 'taste', rnd) : o);
    return done(`The toad blew itself up, hard and tight, and shut its eyes, and would not be moved.${saw}${out ? ' Some of the white got on his fingers. It was sticky, and they began to tingle.' : ''}`, out ? dose(sim, o, now, 'touch', rnd) : o);
  }
  if (a.how === 'smell') return done(was ? 'He put his nose close. The white stuff had a sharp smell, like something burnt and something green, and the inside of his nose prickled. He drew back.' : 'It smelled of wet leaves and the undersides of stones. The toad let him.', o);
  if (!was) return done(a.how === 'taste' ? 'It tasted of earth and old rain. The toad drew its eyes down into its head, and after a while it brought them up again.' : a.how === 'take' ? null : 'It was cool and dry, and lumpy all over, and under the lumps it was soft. It breathed slowly under his hand and did not mind.', a.how === 'touch' ? moment(o, now, 'let him lay his hand on its back', 2) : o);
  o = take(o);
  if (a.how === 'taste') return done('It was thick and sticky and so bitter that his whole face shut. He spat, and spat again. Then he could not feel his tongue.', dose(sim, o, now, 'taste', rnd));
  if (a.how === 'self') return done('He took the white stuff off the toad with his fingers and rubbed it on to his own skin. It was sticky, and went on thin, and where it was the skin began to tingle. The toad looked straight in front of it.', dose(sim, set(o, { smear: { at: now, until: now + ON_SKIN } }), now, 'touch', rnd));
  if (a.how === 'take') return done(`He drew ${a.on.name} along behind the toad's eyes, slowly, and some of the white came away on it, thick and sticky. None of it got on his hands. The toad did not move.`, o, { edit: { [a.on.id]: { milk: now, note: `${MARK} ${String(a.on.note || '').replace(MARK, '').trim()}`.trim().slice(0, 240) } } });
  return done('It was cool and lumpy, and where the white drops were it was sticky. Some of it stayed on his fingers, and they began to tingle.', dose(sim, o, now, 'touch', rnd));
}

// ---- what he is told: what he can see and feel, and what has happened to him ----
export function toadLines(sim, m, now) {
  const out = [], p = life.pose(sim, now), t = T(m), ph = phaseOf(m, now), v = toadHere(sim, now), o = drops(m, now); if (p.sleeping) return out;
  if (ph) out.push(`${ph.line}${wrong(ph) && t.dose.how === 'taste' ? ` Just now ${t.dose.now}.` : ''}${ph.style ? ` How your thoughts go: ${ph.style}` : ''} It came on after you had the white stuff off the toad ${t.dose.how === 'taste' ? 'in your mouth' : 'on your skin'}.`);
  if (v && o && o.told && d2(p, v) < 5) out.push('There are thick white drops on the toad, behind its eyes, one side and the other.');
  if (smeared(m, now)) out.push('You have the white stuff off the toad on your skin. It has dried tight, and it tingles.');
  if (!ph) {
    const past = (t.past || []).filter((x) => now - x.at < 12 * DAY), x = past.filter((y) => y.how === 'taste').at(-1), y = past.at(-1);
    if (x) out.push(`Not long ago your mouth went numb, and you were sick, and then for about an hour the colours and the sounds were all wrong. It came on just after you had the white stuff off the toad in your mouth. What has stayed with you is that ${x.odd}. You do not know what any of that was.`);
    else if (y) out.push('Not long ago your skin went numb and tingled, and you felt a bit sick, just after you had the white stuff off the toad on it.');
  }
  if (t.sawIt && now - t.sawIt < 12 * DAY && now - t.sawIt > 10 * MIN && (v || (m.heron && m.heron.seen))) out.push(`You once saw ${BIRD} take up the toad, and drop it again at once, and wipe its beak on the grass.`);
  return out;
}
export const quillSees = (m, now) => { const p = phaseOf(m, now); return !p || p.id === 'numb' ? '' : p.id === 'sick' ? 'The frog is not well: he has been sick, and his mouth is numb.' : p.id === 'thin' ? 'The frog has been ill and strange for an hour, and is nearly himself again.' : 'The frog is not himself: he has been sick, and now colours and sounds seem wrong to him. Quill does not know why.'; };
// for the page: the drops on the toad, and how far the island looks as it looks to him
export const toadPublic = (m, now) => { const o = drops(m, now); return o ? { at: o.at, until: o.until, k: r2(o.left / DROPS) } : null; };
export const tripLike = (m, now) => { const p = phaseOf(m, now); return p && (wrong(p) || p.id === 'thin') ? { phase: p.id === 'strange' ? 'rising' : 'softening', good: true, toad: true } : null; };
