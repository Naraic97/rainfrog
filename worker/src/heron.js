// The heron. It comes in the daytime to fish the pond, the stream and the marsh (heronwater.js), stands as still as a post, and eats frogs when it can get them. It is one particular bird, and it learns: how easy he was last time, and what it cost.
// Nothing here says what he ought to do about it. He sees it, or he does not, and whatever he does then is his own: go, keep still, make a noise, give it something, or go for it. What comes of that
// depends on what is in his hand, how near it is, how whole he is and how strong he has got. It cannot kill him and he cannot kill it. (How it looks is in docs/heron.js.)
import * as life from '../../docs/life.js';
import { heronAt } from '../../docs/heron-move.js';
import { daily, alight as comeDown, awayFrom, wayTo, openBetween } from './heronwater.js';
import { alight } from './fire.js';
import { hurt, load, handHurt, legHurt } from './injuries.js';
import { bodyOf, harden } from './body.js';
import { milky, smeared } from './toadskin.js';
import { isArrow, isBow, isSpear, tipOf, bite, knock } from './points.js';

const MIN = 60_000, H = 3600_000, KEEP = 400, d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a = 0.04, b = 0.88) => Math.max(a, Math.min(b, v));
export const REACH = 2, SEES = 9, FAR = 13, FLY = 14_000, SOON = 30_000;
const NAME = 'the tall grey bird';
const known = (m) => ({ visits: 0, fights: 0, won: 0, hits: 0, fed: 0, fear: 0, nextAt: 0, ...(m.heronKnown || {}) });
const know = (m, patch) => ({ ...m, heronKnown: { ...known(m), ...patch } });
// what has passed between them is kept with the bird as well, for the page: it comes so seldom that the list of events has moved on by the next time
const jot = (m, now, text) => know(m, { moments: [...(known(m).moments || []), { at: now, text }].slice(-8) });
const say = (m, now, label, text = null) => jot({ ...m, events: [...(m.events || []), { t: now, kind: 'heron', label, text }].slice(-KEEP) }, now, label);
export const here = (m, now) => (m.heron && m.heron.phase !== 'leaving' && now < m.heron.until + 10 * MIN ? m.heron : null);
const covered = (p) => p.sleeping || life.inHome(p) || life.inCafe(p, 0) || life.inShed(p);
// he has seen it and has not yet had the chance to think what to do
export const alarmed = (m, now) => { const h = here(m, now), a = h && h.alarm; return !!(a && !a.thought && now - a.at < 4 * MIN); };
export const answered = (m) => (m.heron && m.heron.alarm ? { ...m, heron: { ...m.heron, alarm: { ...m.heron.alarm, thought: true } } } : m);
// his hands are free for it at once, whatever he was in the middle of
const alarm = (m, now) => { const a = m.heron.alarm; if (a && a.n >= 4) return m; return { ...m, tryAt: 0, pendingTry: null, tryNext: [], heron: { ...m.heron, alarm: { at: now, thought: false, n: ((a && a.n) || 0) + 1 } } }; };

// it is where its plan has got to, and from here on it does this: a list of things with a start and an end (docs/heron-move.js reads it)
const r3 = (p) => ({ x: r2(p.x), z: r2(p.z) }), whereIs = (h, now) => { const at = heronAt(h, now); return at ? r3(at) : { x: h.x, z: h.z }; };
const go = (h, path, now, ms, doing) => { const at = whereIs(h, now); return { ...h, ...at, segs: [{ do: doing, start: now, end: now + ms, path: [at, ...path.map(r3)] }] }; };
// soon: it goes in half a minute and not this moment, so that whoever is looking sees it go
const leave = (m, now, hours, soon = 0) => { const at = whereIs(m.heron, now), { segs, ...h } = m.heron; return know({ ...m, heron: { ...h, ...at, from: at, to: at, start: now, end: now + 1, away: awayFrom(at), phase: 'leaving', leaveAt: now + soon, until: now } }, { nextAt: now + hours * H, last: now }); };

// once he has been here a while and has things of his own, and not before
export const ready = (m, now) => !!m.started && now - m.started > 4 * 24 * H && (m.creations || []).length >= 4;

// the bird strikes at him. Being hit is a wound and never the end: he wrenches loose
function strike(sim, m, now, rnd, p, unseen) {
  const b = bodyOf(m), h = m.heron, dodge = 0.12 * b.legs + (p.mode === 'walk' ? 0.22 : 0) + (known(m).hits ? 0.06 : 0), odds = clamp(0.56 + (unseen ? 0.2 : 0) + 0.2 * legHurt(m) - dodge, 0.12, 0.85);
  const at = { ...h, stab: now, strikes: (h.strikes || 0) + 1 };
  if (rnd() >= odds) return { sim, m: say({ ...m, heron: at }, now, `${NAME} struck at him, and missed`, 'The beak went into the ground where he had been. He felt the wind of it.'), hit: false };
  const roll = rnd(), part = roll < 0.4 ? 'leg' : roll < 0.7 ? 'side' : roll < 0.88 ? 'hand' : 'back', deep = load(m) > 0.9 ? 0.12 : (0.3 + 0.5 * rnd()) * (1 - 0.3 * b.tough);
  // he has the white stuff off the toad on his skin: it gets a mouthful of that, and lets go
  if (smeared(m, now)) {
    const o = hurt({ ...m, heron: { ...at, hit: true, seen: h.seen || now } }, { part, kind: 'graze', deep: 0.08 + 0.1 * rnd(), by: NAME }, now), K = known(m);
    return { sim, m: know(leave(say(o, now, `${NAME} had hold of him, and let go at once`, `It had him by the ${part}. Then its beak came open, and he fell out of it. It shook its head, over and over, and wiped its beak on the ground, first one side and then the other, and went.`), now, 260 + rnd() * 160, SOON), { hits: K.hits + 1, spat: (K.spat || 0) + 1, fear: Math.min(0.9, K.fear + 0.45) }), hit: true };
  }
  const o = hurt({ ...m, heron: { ...at, hit: true, until: Math.min(h.until, now + 3 * MIN) } }, { part, kind: deep < 0.25 ? 'graze' : 'gash', deep, by: NAME }, now);
  return { sim: bolt(sim, now), m: know(say(o, now, `${NAME} got him`, `It had him by the ${part} and lifted him clear of the ground. He twisted, and kicked, and came loose, and fell, and went.`), { hits: known(m).hits + 1 }), hit: true };
}
// the body does this by itself, once it has really been hurt
const bolt = (sim, now) => { const p = life.pose(sim, now); return { ...sim, act: null, pos: { x: p.x, z: p.z }, queue: [{ a: 'go', place: 'burrow' }, { a: 'wait', minutes: 5 }] }; };

// what it does with itself goes on being decided a little ahead of time, so that the page always knows what comes next
export function heronStep(sim, m, now, rnd = Math.random) {
  const r = decide(sim, m, now, rnd), h = r.m.heron; if (!h || h.phase !== 'fishing') return r;
  const d = daily(h, r.m, now, rnd); let o = { ...r.m, heron: d.h, ...(d.pool ? { pool: d.pool } : {}) }; const p = life.pose(r.sim, now);
  if (d.got && h.seen && !h.told && !covered(p) && d2(p, d.h) < SEES + 2) o = say({ ...o, heron: { ...d.h, told: true } }, now, `saw ${NAME} take something out of the water`, 'It had been so still. Then its neck went out and back, quicker than he could follow, and there was something shining in its beak, and then there was not.');
  return { sim: r.sim, m: o };
}
function decide(sim, m, now, rnd) {
  const K = known(m), w = m.weather || {}, dt = Math.max(0, Math.min(1, (now - (m.heronLook || now)) / H)); let o = { ...m, heronLook: now }, h = m.heron || null;
  if (h && h.phase === 'leaving') return now - h.leaveAt > 2 * MIN ? { sim, m: { ...o, heron: null } } : { sim, m: o };
  const day = life.daylight(now) > 0.4, foul = w.kind === 'storm' || (Number(w.windKmh) || 0) > 50;
  if (!h) {
    if (!day || foul || now < K.nextAt || !ready(m, now) || rnd() >= dt * 0.45) return { sim, m: o };
    const c = comeDown(m, rnd), at = now + SOON; if (!c) return { sim, m: o };
    h = { id: `h${K.visits + 1}`, phase: 'fishing', water: c.water, x: c.to.x, z: c.to.z, came: at, segs: [{ do: 'arrive', start: at, end: at + FLY, path: [c.from, c.to] }], until: at + (24 + rnd() * 24) * MIN };
    return { sim, m: know({ ...o, heron: h }, { visits: K.visits + 1, last: now, fear: r2(K.fear * 0.85) }) };
  }
  if (now >= h.until || !day || foul) return { sim, m: leave(o, now, h.hit ? 60 + rnd() * 40 : 96 + rnd() * 90, SOON) };
  const spot = heronAt(h, now); if (!spot || spot.fly || (h.phase === 'stalking' && spot.walk)) return { sim, m: o };
  h = { ...h, x: r2(spot.x), z: r2(spot.z) }; o = { ...o, heron: h };
  const p = life.pose(sim, now), hid = covered(p), at = { x: h.x, z: h.z }, d = hid ? 99 : d2(p, at);
  if (h.phase === 'eating' || h.phase === 'toad') return { sim, m: o }; // it has its beak full, or means to
  // ---- does he notice it? The more he has seen of it the sooner, and hardly at all with his head down over some work
  const busy = ['work', 'tinker', 'workbench', 'listen', 'read', 'readbook', 'think'].includes(p.use) || ['dig', 'catch', 'tinker'].includes(p.mode), far = SEES + Math.min(3, K.visits), ice = busy ? 0.45 : 0.9;
  if (!h.seen && d < far && rnd() < (d < 3.5 ? Math.max(ice, 0.6) : ice)) {
    h = { ...h, seen: now }; o = say({ ...o, heron: h }, now, K.visits > 1 && K.saw ? 'saw the tall grey bird again, standing by the water' : 'saw a grey bird on long thin legs, far taller than he is, standing quite still', K.hits ? 'He knew it at once.' : null); o = know(o, { saw: true }); o = alarm(o, now);
    return { sim, m: o };
  }
  if (hid) return h.phase === 'stalking' ? { sim, m: { ...o, heron: { ...h, phase: 'fishing' } } } : { sim, m: o };
  // ---- does it notice him? What moves, it sees. What keeps still it may look straight past
  const still = p.speed < 0.05 && !busy && p.mode !== 'walk', quill = m.quill && life.quillAt(now, sim.seed || 1337, sim.qctx || {}), guarded = (quill && !quill.asleep && d2(quill, p) < 3) || (m.fires || []).some((f) => alight(f) && d2(f, p) < 3.2);
  // he called out at it, or just called out: it looks up, and now and then thinks better of it
  if (p.text && h.heard !== p.text && p.use === 'say' && d < 7) { h = { ...h, heard: p.text }; o = { ...o, heron: h }; if (rnd() < 0.12 + 0.3 * K.fear) return { sim, m: leave(say(o, now, `${NAME} heard him, and lifted off`), now, 120) }; }
  if (d < REACH + 0.3 && !guarded && openBetween(at, p) && (h.strikes || 0) < 2 && !h.hit) {
    if (h.lost && now < h.lost) return { sim, m: o };
    // if he has only this moment seen it there is time for one thought first
    if (alarmed(o, now)) return { sim, m: o };
    const r = strike(sim, o, now, rnd, p, !h.seen); return r.hit ? { sim: r.sim, m: { ...r.m, heron: { ...r.m.heron, seen: now } } } : { sim: r.sim, m: alarm({ ...r.m, heron: { ...r.m.heron, seen: now } }, now) };
  }
  const wants = !guarded && !h.hit && (h.strikes || 0) < 2 && !(h.lost && now < h.lost), range = K.visits <= 1 ? 4 : FAR - 6 * K.fear; // it stands high, and sees what hops about on open ground from a good way off
  if (wants && d < range && rnd() < (still ? 0.3 : 0.85)) {
    const way = wayTo(at, p, Math.min(d > 5 ? 2.6 : 1.7, d - REACH * 0.75)), first = h.phase !== 'stalking'; if (!way) return { sim, m: { ...o, heron: { ...h, phase: 'fishing', lost: now + 4 * MIN } } }; // no way through to him: it gives him up and goes back to the water
    h = { ...go(h, way, now, 22_000, 'stalk'), phase: 'stalking' }; o = { ...o, heron: h };
    if (h.seen && first) { o = say(o, now, `${NAME} turned its head and began to walk, one slow foot at a time, towards him`); o = alarm(o, now); }
    return { sim, m: o };
  }
  return { sim, m: h.phase === 'stalking' && (!wants || d >= range) ? { ...o, heron: { ...h, phase: 'fishing' } } : o };
}

// ---- what he does about it ----
const BIRD = /\b(bird|heron|beak|it|its)\b/i;
const FEED = /\b(give|gave|offer\w*|toss\w*|throw\w*|feed\w*|leave|hold out|share)\b/i, FISH = /\b(fish|tadpoles?|minnow|eel|worms?|snails?|beetles?|meat)\b/i;
const SHOOT = /\b(shoot\w*|loose|let fly|draw|fire (?:an|the|my) arrow)\b/i, THROW = /\b(throw\w*|hurl\w*|fling\w*|lob\w*|toss\w*|pelt\w*|sling)\b/i;
const FIGHT = /\b(stab\w*|jab\w*|thrust\w*|spear|hit\w*|swing\w*|strik\w*|poke\w*|fight\w*|attack\w*|charge\w*|rush\w*|kick\w*|bit(?:e|ing)|club\w*|bash\w*|slash\w*|cut|wrestl\w*|grab\w*|go for|drive (?:it|the bird)|fend\w*|beat)\b/i;
const NOISE = /\b(shout\w*|scream\w*|yell\w*|roar\w*|croak\w*|call\w*|wav\w*|puff\w*|swell\w*|look big\w*|bigger|drum\w*|bang\w*|rattl\w*|clap\w*|stamp\w*|scare|frighten|noise|loud\w*|brandish\w*|hiss\w*|whirl\w*|smok\w*|flap\w*)\b/i;
const HIDE = /\b(hid\w*|keep still|stay still|be still|freeze|not move|crouch\w*|flatten\w*|dig (?:in|down|myself)|burrow (?:in|down)|bury|cover myself|back into|under (?:the|a|some)|play dead|slip away|creep\w*)\b/i;
export const about = (m, req, now) => { const h = here(m, now); if (!h || !h.seen) return null; const t = `${req.intent || ''} ${(req.on || []).join(' ')}`; const named = /\b(bird|heron|beak)\b/i.test(t); if (!named && !(h.alarm && now - h.alarm.at < 12 * MIN && BIRD.test(t) && !FISH.test(t))) return null; return FEED.test(t) && FISH.test(t) ? 'feed' : SHOOT.test(t) ? 'shoot' : THROW.test(t) ? 'throw' : FIGHT.test(t) ? 'fight' : NOISE.test(t) ? 'noise' : HIDE.test(t) ? 'hide' : named ? 'other' : null; };
// what is in his hand, and how much use it is against something three times his height. reach: he need not come inside the beak
const ARMS = [[/\b(pointed|sharpened|sharp) (stick|branch|rod|pole)\b/i, 0.34, true], [/\b(axe|adze|club)\b/i, 0.32, false], [/\b(stick|branch|pole|rod|staff)\b/i, 0.24, true], [/\b(flake|blade|knife|flint)\b/i, 0.2, false], [/\b(stone|rock|pebble|cobble)\b/i, 0.16, false]];
export function weaponOf(items, how, now = 0) {
  if (how === 'shoot') { const bow = items.find(isBow), arrow = items.find((i) => i !== bow && isArrow(i)) || items.find((i) => i !== bow && isSpear(i)); return bow && arrow ? { i: arrow, power: 0.3 * bite(arrow, now) * (arrow.fletch || isArrow(arrow) ? 1 : 0.5), reach: true, away: true } : null; }
  { const s = items.find(isSpear); if (s) return { i: s, power: Math.min(0.5, 0.27 * bite(s, now)), reach: true, ...(how === 'throw' ? { away: true } : {}) }; }
  for (const [re, power, reach] of ARMS) { const i = items.find((x) => re.test(x.name || '')); if (i) return how === 'throw' ? { i, power: power * (/\b(stone|rock|pebble|cobble|spear)\b/i.test(i.name) ? 0.95 : 0.6) + (/\b(stone|rock|pebble|cobble)\b/i.test(i.name) ? 0.12 : 0), reach: true, away: true } : { i, power, reach }; }
  return how === 'fight' ? { i: null, power: 0.08, reach: false } : null;
}
// where he has to be for it: close, for anything that is not thrown or shouted
export function aim(m, req, from, now) {
  if (about(m, req, now) !== 'fight') return null; const h = here(m, now), at = { x: h.x, z: h.z }, d = d2(from, at); if (d < 2.6) return null;
  return { x: r2(at.x + ((from.x - at.x) / d) * 1.6), z: r2(at.z + ((from.z - at.z) / d) * 1.6), face: at };
}
// one go at it. Gives back what he sees happen, and the mind after it
export function act(sim, m, req, items, now, rnd = Math.random) {
  const how = about(m, req, now); if (!how || how === 'other') return null; const p = life.pose(sim, now), h = m.heron, K = known(m), d = d2(p, h), b = bodyOf(m), shaken = m.nerves && m.nerves.v >= 72 ? 0.12 : 0;
  const done = (fact, o, more = {}) => ({ fact, sim, used: [], worn: [], ...more, m: o });
  if (heronAt(h, now)?.fly || d > 11 || (how === 'fight' && d > 5)) return done('It was too far off. By the time he had got any nearer it had moved again.', m);
  if (how === 'feed') {
    const f = items.find((i) => FISH.test(i.name || '')); if (!f) return done('He had nothing it would want. It looked at his hands, one eye and then the other, and then at him.', m);
    if (milky(f, now)) return done(`He let ${f.name} go in front of it and got back. It was gone, down the long neck, and then it came up again. The bird shook its head, over and over, and wiped its beak on the ground, and opened its great wings, and went.`, know(leave(jot(m, now, `${NAME} would not keep down what he let go of`), now, 200 + rnd() * 100, 6000), { fear: Math.min(0.9, K.fear + 0.25) }), { used: [f.id] });
    return done(`He let ${f.name} go in front of it and got back. It looked at him, and at that. Then it was gone, down the long neck, and the bird stood there and had no more interest in him.`, know(jot({ ...m, heron: { ...h, ...whereIs(h, now), segs: [{ do: 'swallow', start: now, end: now + 7000, at: whereIs(h, now) }], phase: 'eating', until: Math.min(h.until, now + 7 * MIN) } }, now, `${NAME} ate what he let go of`), { fed: K.fed + 1 }), { used: [f.id] });
  }
  if (how === 'hide') { const lost = rnd() < clamp(0.6 + (d > 4 ? 0.2 : 0) - 0.2 * Math.min(1, K.hits * 0.3)); return done(lost ? 'He went down flat and did not so much as blink. The bird stood with its head on one side for a long time. Then it looked at the water again.' : 'He went down flat and kept still. The yellow eye did not move off him.', lost ? { ...m, heron: { ...h, phase: 'fishing', lost: now + 9 * MIN } } : m); }
  if (how === 'noise') {
    const tool = items.find((i) => /\b(drum|rattle|roarer|horn|whistle|clapper)\b/i.test(i.name || '')), brand = items.find((i) => i.ember > now || /\b(burning|torch|glowing|brand)\b/i.test(i.name || '')), odds = clamp(0.24 + (tool ? 0.2 : 0) + (brand ? 0.35 : 0) + 0.35 * K.fear + 0.1 * b.tough - shaken);
    if (rnd() < odds) return done(`${brand ? 'He went at it with the fire in his hand.' : tool ? `He made all the noise there was in ${tool.name}.` : 'He blew himself up as round as he would go and made the biggest noise he had.'} The bird took one step back, and another, and then it opened its great wings and was up and away.`, drivenOff(m, now, rnd, 0.12));
    return done(`${tool ? `He made all the noise there was in ${tool.name}.` : 'He made himself big and loud.'} The bird stopped, and looked, and did not go.`, alarm(m, now));
  }
  // ---- he goes for it ----
  const arm = weaponOf(items, how, now); if (!arm) return done(how === 'shoot' ? 'He had not got both a bow and an arrow in his hands, and there was nothing to let fly.' : 'He had nothing in his hands to throw.', m);
  const kind = how === 'shoot' ? 'bow' : 'arm', shots = (m.shots || {})[kind] || 0, skill = Math.min(0.15, K.fights * 0.04) + (arm.away ? 0.15 * (1 - Math.exp(-shots / 14)) - 0.06 : 0), odds = clamp(arm.power + 0.12 + 0.22 * (b.arms - 0.1) + skill - 0.3 * handHurt(m) - 0.12 * legHurt(m) - shaken - (arm.away && d > 6 ? 0.1 : 0)), it = arm.i ? arm.i.name : 'his bare hands', met = know(arm.away ? { ...m, shots: { ...(m.shots || {}), [kind]: shots + 1 } } : m, { fights: K.fights + 1 }), gone = arm.away && arm.i && rnd() < 0.5 ? [arm.i.id] : [], worn = arm.i && !gone.length && rnd() < 0.35 && !tipOf(arm.i) ? [arm.i.id] : [];
  const verb = how === 'shoot' ? `let fly with ${it}` : how === 'throw' ? `threw ${it}` : `went at it with ${it}`, lostIt = gone.length ? ' He did not see where it came down.' : '';
  if (rnd() < odds) {
    // the stone on the end takes a knock when it goes home
    const k = arm.i && !gone.length ? knock(arm.i, now, rnd, false) : null, edit = k ? { [arm.i.id]: k.patch } : {};
    const sore = (h.sore || 0) + 0.35 + arm.power; if (sore >= 1.1 || rnd() < 0.2 + arm.power * 0.7) return done(`He ${verb}, and it went home, under the wing. The bird screamed, a dreadful sound, and beat at the air, and went up, and he was still standing there.${lostIt}`, harden(drivenOff(met, now, rnd, 0.2 + arm.power * 0.5), 0.05), { used: gone, worn, edit, won: true });
    return done(`He ${verb}, and it struck. The bird leapt back with its feathers on end. It did not go.${lostIt}`, alarm({ ...met, heron: { ...met.heron, sore } }, now), { used: gone, worn, edit });
  }
  // missing it at close quarters is where it gets its turn
  if (d < 3.2 && !arm.away && rnd() < (arm.reach ? 0.45 : 0.7) && !h.hit) { const s = strike(sim, met, now, rnd, { mode: 'stand' }, false); const got = s.m.events.at(-1); if (s.hit) return { ...done(`He ${verb}, and it was not there. Then it was. ${got.text}`, { ...s.m, events: s.m.events.slice(0, -1) }, { worn }), sim: s.sim, struck: true }; return done(`He ${verb}, and it was not there. Its beak went past his head and into the ground.`, alarm({ ...s.m, events: s.m.events.slice(0, -1) }, now), { worn }); }
  return done(`He ${verb}, and it was not there. It had only leaned out of the way.${lostIt}`, alarm(met, now), { used: gone, worn });
}
// it goes, and it remembers. Sometimes a feather is left lying
function drivenOff(m, now, rnd, fear) {
  const K = known(m), h = m.heron; let o = leave(jot(m, now, `${NAME} was driven off`), now, 200 + rnd() * 160); o = know(o, { won: K.won + 1, fear: Math.min(0.9, K.fear + fear) });
  if (rnd() < 0.55 && o.hap && (o.lying || []).length < 9) o = { ...o, hap: { ...o.hap, n: o.hap.n + 1 }, lying: [...(o.lying || []), { id: `w${o.hap.n}`, of: 'heron-feather', name: 'a long grey feather', note: 'As long as his arm and stiff down the middle. It came off the tall grey bird.', at: now, uses: 0, goneAt: now + 200 * H, x: r2(h.x + 0.3), z: r2(h.z + 0.2), place: Object.keys(life.PLACES).filter((id) => !life.PLACES[id].wild && !['cafe', 'nook'].includes(id)).sort((a, b) => d2(life.PLACES[a], h) - d2(life.PLACES[b], h))[0], model: { v: 1, parts: [{ shape: 'cylinder', size: [0.028, 0.86, 0.028], pos: [0, 0.03, 0], rot: [0, 0, 1.5708], color: '#e4e0d4' }, { shape: 'box', size: [0.62, 0.012, 0.11], pos: [0.1, 0.03, 0.05], rot: [0, 0.05, 0], color: '#6f7a88' }, { shape: 'box', size: [0.6, 0.012, 0.08], pos: [0.11, 0.032, -0.05], rot: [0, -0.05, 0], color: '#8a94a1' }] } }] };
  return o;
}
// ---- what he sees ----
const DOING = {
  watch: 'It is standing in the water with its neck stretched out over it, looking down, and nothing about it moves', wade: 'It is wading, one slow step and then another, looking down into the water', back: 'It is walking back to the water',
  sneak: 'It is walking along the bank on slow feet, with its neck folded back, looking down at something low in the grass', eye: 'It has its neck stretched out and is looking down at something low in the grass', grab: 'Its beak has just gone down into the grass', hold: 'It has the toad crossways in its beak', spit: 'It is shaking its head, over and over', wipe: 'It is wiping its beak on the grass, first one side and then the other',
  peck: 'Its beak has just gone into the water', swallow: 'It has its beak in the air and something is going down its long neck', rest: 'It is standing on one leg in the water with its neck drawn in', preen: 'It is drawing its feathers through its beak, one after another',
};
export function heronLines(sim, m, now) {
  const h = here(m, now), K = known(m), p = life.pose(sim, now), was = K.spat ? 'It has had hold of you before, and it let go of you at once and wiped its beak.' : K.hits ? 'It has had hold of you before, and you know what that is.' : K.won ? 'You have seen it go, when it had had enough of you.' : K.fed ? 'It has taken food you let go of.' : '';
  if (!h || !h.seen || p.sleeping) return []; if (covered(p)) return now - h.seen < 30 * MIN ? ['The tall grey bird was out there when you came in. You cannot see from here whether it has gone.'] : [];
  const at = heronAt(h, now) || h, d = d2(p, at), doing = h.phase === 'eating' ? 'It has something in its beak and is not looking at you' : h.phase === 'stalking' ? 'It is walking towards you, slowly, lifting each foot right up before it puts it down, with its neck folded back and one yellow eye on you' : at.fly ? 'It is in the air, with its legs trailing out behind it' : DOING[at.do] || DOING.watch;
  return [`A tall grey bird is ${d < 2.6 ? 'so close that you have to look straight up at it' : d < 5 ? 'a few hops away from you' : 'over there, in plain sight'}. It is far bigger than you, and its beak is as long as you are. ${doing}.${was ? ` ${was}` : ''}${alarmed(m, now) ? ' Whatever you do now, you do at once.' : ''}`];
}
export const frightOf = (sim, m, now) => { const h = here(m, now), p = life.pose(sim, now); if (!h || !h.seen || covered(p)) return null; const d = d2(p, h); return d > 12 ? null : { id: h.id, w: h.phase === 'stalking' ? 44 : 22, what: h.phase === 'stalking' ? 'the tall grey bird, coming towards you' : 'the tall grey bird by the water', stalking: h.phase === 'stalking' }; };
export const heronPublic = (m) => (m.heron ? { id: m.heron.id, phase: m.heron.phase, from: m.heron.from, to: m.heron.to, start: m.heron.start, end: m.heron.end, x: m.heron.x, z: m.heron.z, segs: m.heron.segs || null, away: m.heron.away ?? null, came: m.heron.came, until: m.heron.until, leaveAt: m.heron.leaveAt || null, stab: m.heron.stab || null } : null);
// its card among the creatures on the page. Only the page is given this: none of it is ever put in front of him, and the name least of all
export function heronCard(m, now) {
  const K = known(m), old = (m.events || []).filter((e) => e.kind === 'heron').map((e) => ({ at: e.t, text: e.label })), kept = K.moments || [], all = [...old.filter((e) => !kept.some((k) => k.at === e.at)), ...kept].sort((a, b) => b.at - a.at).slice(0, 6);
  return { kind: 'heron', name: 'heron', about: 'A tall grey fisher on long thin legs. It stands as still as a post in the shallows, and it would eat a frog if it could get one.', visits: K.visits, last: K.last || null, here: !!here(m, now), saw: !!K.saw, hits: K.hits, won: K.won, fed: K.fed, moments: all.map((e) => ({ at: e.at, text: e.text.startsWith(NAME) ? `It${e.text.slice(NAME.length)}` : `He ${e.text}` })) };
}
