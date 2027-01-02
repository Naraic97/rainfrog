import { talkEvidence } from './winter.js';
// Quill, the hedgehog. A second small mind that lives its own life beyond the island, thinks on its own, gathers interests nobody gave it,
// and visits the frog every few hours. When they meet they really talk, and what they talk about moves both of their interests on.
// The friendship is a number that grows from talking and fades a little when they do not meet.
import { whisperLines, WHISPER_MS } from './whisper.js';
import { minutesSetting, TALK_ROOM } from './tokens.js';
import { quillSees } from './toadskin.js';
import { quillLine as quillTrip, phaseOf as tripPhase } from './trip.js';
import { DEEDS, choices, begin, didLines, coldNose, longWalk } from './quillife.js';
import { habit, settled } from './quillhabit.js';
import { readIdea, homeLine } from './quillhome.js';
import { countedLine } from './counts.js';
import { ownLine, doText, sleepText, moveText, talkLines, TOLD, heardOf, meeting, campPublic } from './quillcamp.js';
import { nestPublic } from './quilloldnest.js';
import * as life from '../../docs/life.js';
import * as mind from '../../engine/mind.mjs';
import { overlapOf, ask, skillsOf, practiseOn, practiceMentions, KEEP_EVENTS, describeVideo, HEALTH } from './brain.js';
import { noteHabit } from './gauge.js';
import { offerItem } from './workshop.js';
import { stageOf } from './shelf.js';
import { kindOf } from './weathering.js';
import { quillMerry, phaseOf as drunkPhase } from './brew.js';
import * as herbs from './herbs.js';
import { plan as planMake, line as makeLine, flopLine, gatherText, makeText, handmade, canGive, TOOLS } from './quillmake.js';
import { doorAnswer, doorTalk, coldFacts, INSIDE, insideOf, settleTalk, isCold, atDoor, shiverOf } from './guest.js';
import { sharedWay } from './quillcraft.js';
import { knowsHow, waysLine, learningPublic } from './quilllearn.js';

export const QUILL = 'Quill';
export const THINK_EVERY_MS = 8 * 60_000;
// where he lives, once he lives on the island (the home Mizzle made for him)
export const homeOf = (m) => life.quillLives(m.quill);
// strong drink, his own or the frog's
const merryLine = (q, now) => (quillMerry(q, now) ? 'Quill has had a good drink of something strong. He is warm to the ends of his spines, his feet are not all going the same way, and he says rather more than he means to.' : '');
const DRUNK = { merry: 'very pleased with everything, and loud', weepy: 'sorry for everything, and close to tears', sleepy: 'half asleep on his feet' };
const drunkLine = (m) => { const p = drunkPhase(m); return p && p.id !== 'glow' ? `The frog is not himself: he has been drinking something strong. He is ${DRUNK[p.way]}, he hiccups, ${p.id === 'merry' ? 'and he sways a little' : 'and he cannot keep his feet or finish what he begins to say'}.` : ''; };
const qat = (m, now, sim) => life.quillAt(now, sim.seed, { home: homeOf(m), doing: m.quill && m.quill.doing });
export const STAY_MIN_BOND = 50, STAY_SURE_BOND = 75;
const hasModel = (env) => !!(env.GEMINI_API_KEY || env.ANTHROPIC_API_KEY);
// A word he has not got a meaning for is not something to be interested in, and the site's name means nothing to a hedgehog:
// the screen shows moving pictures. Interests and thoughts that are stuck on such a word are dropped, and it is never fed back in.
const STRAY = /you ?tube|unknown word|the word|\bwords?\b|the frog'?s word|strange word/i;
const scrub = (s) => String(s || '').replace(/you ?tube/gi, 'the glowing screen');
// the same thing under five names is one interest. What a name is really about is the word in it that is not just how or where
const HOW = /^(count\w*|recount\w*|again|disagree\w*|near|bank|rain\w*|washed|wash|water|smell\w*|scent|trail|survives?|sharp|strong|with|from|that|this|the|and|end|wet|cold|dry|old|new|things?|small|under|over|along|night|by|on|in|at|of|a|my|his|frog\w*)$/;
export const about = (name) => String(name || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !HOW.test(w)).map((w) => w.replace(/(ings?|es|s)$/, ''));
export function oneEach(list) { const out = []; for (const i of [...(list || [])].sort((a, b) => b.strength - a.strength || String(a.name).length - String(b.name).length)) { const w = about(i.name), same = out.find((o) => { const v = about(o.name); return w.some((x) => v.includes(x)); }); if (same) same.at = Math.max(same.at || 0, i.at || 0); else out.push({ ...i }); } return out; }
const stickWise = (q, t) => learningPublic(q).some((l) => l.way === 'stick') && /\b(?:stick|root|bone)\b/i.test(t || ''); // he has come upon that by himself
const byTool = (t) => TOOLS.test(t || '') || /\b(?:stick|root|bone|antler|flint|shell)\b[^.]*\bdigs?\b/i.test(t || '');
// A natural digging implement may be experimented with before he knows how to use it.
// Unsupported fabricated tools still require a real action resolver.
const stickExperiment = (t) => /\b(?:stick|root|bone|antler)\b/i.test(t || '') && /\b(?:dig\w*|scrap\w*|pry|prise\w*|lever\w*)\b/i.test(t || '') && !/\b(?:flint|metal|steel|iron|copper|bronze|axe|knife|blade|spear|hammer|shell)\b/i.test(t || '');
const blockedToolPlan = (t) => byTool(t) && !stickExperiment(t);
const tidyQuill = (q, m) => ({ ...q, interests: ownFirst(oneEach(q.interests).filter((i) => !STRAY.test(i.name) && (!TOOLS.test(i.name) || stickWise(q, i.name))), q, m), ...(q.plan && !q.plan.done && blockedToolPlan(q.plan.text) ? { plan: null } : {}), thoughts: (q.thoughts || []).filter((t) => !/you ?tube|unknown word/i.test(t.text)) });
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// a name that is too long ends at a whole word, and not on one that leads nowhere
export const wholeName = (s, n = 60) => { const t = clean(s, 400); return t.length <= n ? t : t.slice(0, n + 1).replace(/\s+\S*$/, '').replace(/(\s+(with|and|of|in|on|by|the|a|an|to|for|together|from))+$/i, ''); };
export { stageOf };

// Friendship is not a hobby. He may be fond of the frog, but at most one of the things he is into is about it, and never above the rest.
const ABOUT_FROG = (i, m) => new RegExp(`\\b(frog|${String((m && m.name) || 'mizzle').toLowerCase().replace(/[^a-z ]/g, '')}|mizzle)\\b`, 'i').test(i.name);
export function ownFirst(list, q, m) { let n = 0; return (list || []).slice().sort((a, b) => (b.strength || 0) - (a.strength || 0)).filter((i) => !ABOUT_FROG(i, m) || n++ < 1).map((i) => (ABOUT_FROG(i, m) ? { ...i, strength: Math.min(3, i.strength || 1) } : i)); }
// What being a hedgehog is like. Only his body and his senses: what he makes of them is his own business.
const NATURE = 'sees badly and mostly in greys, so goes by nose first and ears second: knows who passed, when, and in what mood, by smell, and can hear a beetle walking under leaves. A night animal: dusk and dark are when he is properly awake and things happen to him, and bright day makes him short-tempered and sleepy. Rolls into a ball when something alarms him. A strong new smell makes him froth and lick it on to his own spines, and he could not say why. Eats beetles, slugs and worms, walks a long way every night on the same paths, puts on fat before the cold, climbs badly and swims better than anyone expects';
export const HEDGEHOG = `Being a hedgehog is most of who you are. This is a hedgehog: ${NATURE}.`;
export const QUILL_VOICE = 'short. Blunt. Dry. He says what a thing smells or sounds like before what it looks like. He does not say pretty things and does not go on about feelings: if he is fond of somebody he grumbles at them or brings them something. He is stubborn, holds small grudges, and likes a thing to be where it was yesterday';
// Things that happen to a hedgehog on his rounds: a couple between thoughts, from the weather and the hour. They are his, and nobody else saw them.
const HAPPENS = [
  [() => true, ['a slug trail across the path stopped dead in the middle, with no slug at the end of it', 'somebody has moved the flat stone under the hedge, and the smell on it is nobody known', 'an owl went over so low that it was felt before it was heard', 'the gap in the hedge that is always used has a bramble grown across it', 'a beetle was followed by ear for a long way and lost at the wall', 'there were eleven snails under the board last night and nine tonight', 'something died behind the bank a while ago and today the smell of it has gone', 'there is a hole that goes further in than a nose does', 'a feather on the path smelled of the wrong bird']],
  [(c) => c.night, ['a fox stood in the lane, staring, and neither side moved first', 'a badger has been digging on the path and has not filled it in', 'another hedgehog went through at dusk, not seen, but smelled three times', 'the moths were all on one side of the hedge', 'a hare ran past with nothing behind it']],
  [(c) => !c.night, ['a wren was shouting at nothing, very early', 'the light got into the nest through a gap that was not there yesterday', 'a woodpecker went on the whole time there was sleeping to be done']],
  [(c) => c.wet, ['the worms came up, more than could be eaten, and they were eaten', 'the ditch is running and has taken the crossing twig', 'the rain has washed every smell off the path', 'the nest is damp on the left side']],
  [(c) => c.cold, ['the ground is too hard to nose into', 'there is ice in the hoofprints, and it cracks when leaned on', 'the leaves in the nest have gone crisp and noisy']],
  [(c) => c.windy, ['a branch came down right on the usual path', 'the hedge was so loud that nothing else could be heard in it', 'smells came from the far field all at once and in the wrong order']],
];
export function whatHappened(sim, now, n = 2) {
  const w = sim.weather || {}, hour = new Date(now).getUTCHours(), c = { night: hour >= 17 || hour < 7, wet: ['rain', 'drizzle', 'storm'].includes(w.kind), cold: Number(w.tempC) < 5, windy: Number(w.windKmh) > 24 };
  const pool = HAPPENS.filter(([ok]) => ok(c)).flatMap(([, l]) => l), slot = Math.floor(now / (2 * 3600_000));
  return [...new Set(Array.from({ length: n }, (_, i) => pool[Math.floor(life.rnd(sim.seed || 1, slot * 60000, 501 + i) * pool.length)]))];
}

export function emptyQuill(now) {
  return { name: QUILL, bond: 0, interests: [], thoughts: [], talks: [], gifts: 0, lastTalkAt: now, lastThinkAt: 0, thinkTryAt: 0, visits: [] };
}

// the bond fades slowly when they have not met
export function decayBond(q, now) {
  const idleH = (now - q.lastTalkAt) / 3600_000;
  if (idleH <= 8 || q.bond <= 0) return q;
  const lost = Math.min(q.bond, (now - (q.decayedAt || q.lastTalkAt + 8 * 3600_000)) / 3600_000 * 0.4);
  return lost > 0.05 ? { ...q, bond: Math.round((q.bond - lost) * 100) / 100, decayedAt: now } : q;
}

// ---------- what he finds and brings ----------
// He does not bring the same thing twice, and three of a kind in a row is enough of that kind for a while.
const wordsIn = (x) => new Set(String(x || '').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length >= 4 && !/^(small|smooth|round|flat|grey|gray|little|with|from|under|near|that|very|cold|damp)$/.test(w)).map((w) => w.replace(/s$/, '')));
export function likeAny(name, others) {
  const a = wordsIn(name);
  if (!a.size) return (others || []).some((o) => String(o).toLowerCase().trim() === String(name).toLowerCase().trim());
  return (others || []).some((o) => { const b = wordsIn(o); let n = 0; for (const w of a) if (b.has(w)) n += 1; return b.size && n / Math.min(a.size, b.size) >= 0.6; });
}
// everything he has brought, made or found so far, newest last
const broughtBy = (m, q) => [...new Set([...(q.given || []), ...((m.workshop && m.workshop.items) || []).filter((i) => i.from === 'quill').map((i) => i.name)])].slice(-30);
export function freshFind(m, q, name) {
  const past = [...broughtBy(m, q), ...(q.finds || []).map((f) => f.name), ...(q.things || []).map((t) => t.name)];
  if (likeAny(name, past)) return false;
  const kind = kindOf(name).id, last = past.slice(-6).filter((x) => kindOf(x).id === kind).length;
  return kind === 'other' || last < 2;
}
// what the frog has been struggling with or found out lately, as a friend would know it
const frogNews = (m) => (m.tries || []).slice(-3).map((t) => `${t.intent}: ${String(t.what).slice(0, 140)}`).join(' / ');
const seasonOf = (now) => ['deep winter', 'late winter', 'early spring', 'spring', 'late spring', 'early summer', 'high summer', 'late summer', 'early autumn', 'autumn', 'late autumn', 'early winter'][new Date(now).getUTCMonth()];
// what he turns to next: something he is into that he has not just been reading or watching about
export function nextTopic(q, past, ok = () => true) {
  const list = (q.interests || []).filter((i) => !STRAY.test(i.name) && ok(i)).sort((a, b) => b.strength - a.strength).slice(0, 5);
  const last = (i) => (past || []).map((p, n) => (p.about === i.name ? n : -1)).reduce((a, b) => Math.max(a, b), -1);
  return list.slice().sort((a, b) => last(a) - last(b) || b.strength - a.strength)[0] || null;
}
// One time: the heap of near-identical pebbles he brought becomes one heap, and doubles of a gift become one
export function tidyBench(m, now) {
  if (m.benchTidied || !m.workshop) return m;
  const items = m.workshop.items, pebbles = items.filter((i) => i.where === 'bench' && /\bpebbles?$/i.test(i.name.trim()) || (i.where === 'bench' && /smooth,? .*pebble/i.test(i.name)));
  const single = pebbles.filter((i) => !/roof|propped/i.test(i.name));
  let next = items;
  if (single.length >= 3) next = [...next.filter((i) => !single.includes(i)), { ...single[0], name: 'a small heap of smooth pebbles', note: `${single.length} pebbles Quill brought, one visit after another.` }];
  const seen = new Set();
  next = next.filter((i) => { const k = `${i.where}:${i.name.toLowerCase().trim()}`; if (i.from === 'quill' && seen.has(k)) return false; seen.add(k); return true; });
  return { ...m, benchTidied: now, workshop: { ...m.workshop, items: next } };
}

const section = (text, name) => { const m = String(text || '').match(new RegExp(`=== ${name} ===\\s*([\\s\\S]*?)(?:\\n=== [A-Z ]+ ===|$)`)); return m ? m[1].trim() : ''; };
const weatherLine = (sim) => (sim.weather ? `The weather: ${life.weatherTold(sim.weather) || 'quiet'}.` : '');

// ---------- Quill's own thoughts, whether or not the frog is about ----------
// Every few hours Quill watches a short stretch of a video about something he is into, on the cafe's screen, and remembers what it showed.
export async function quillWatch(sim, m, now, env, fetchFn = fetch, browseFn = mind.browse) {
  const q = m.quill;
  if (!q || !env.YOUTUBE_API_KEY || !env.GEMINI_API_KEY || now - (q.watchAt || 0) < 3 * 3600_000) return m;
  const hour = new Date(now).getUTCHours();
  if (hour >= 1 && hour < 5) return m;
  const topic = nextTopic(q, q.watched, (i) => !/youtube/i.test(i.name));
  if (!topic) return m;
  const page = await browseFn(`youtube: ${topic.name}`, { youtubeKey: env.YOUTUBE_API_KEY });
  const desc = page && page.url ? await describeVideo(page.url, env, fetchFn) : null;
  const next = { ...q, watchAt: now };
  if (desc) next.watched = [...(q.watched || []), { at: now, title: page.title || 'a video', desc: desc.slice(0, 500), about: topic.name }].slice(-5);
  return { ...m, quill: next };
}

export async function quillThink(sim, m, now, env, fetchFn = fetch) {
  let q = tidyQuill(decayBond(m.quill || emptyQuill(now), now), m);
  if (JSON.stringify(q) !== JSON.stringify(m.quill)) m = { ...m, quill: q };
  if (!hasModel(env) || now < q.thinkTryAt || now - q.lastThinkAt < THINK_EVERY_MS) return m;
  const hour = new Date(now).getUTCHours();
  if (qat(m, now, sim).asleep) return { ...m, quill: { ...q, thinkTryAt: q.doing && q.doing.end > now ? q.doing.end : now + 30 * 60_000 } }; // asleep in his den: the same body clock the page draws (01:00 to 05:00 UTC)
  const could = choices(sim, m, q, now), at = qat(m, now, sim), free = !at.visiting && !(q.doing && now < q.doing.end);
  if (!free && settled(q, now)) return { ...m, quill: { ...q, lastThinkAt: now } }; // in the middle of something, or in company, and nothing new to think about
  { const k = free ? habit(q, could, DEEDS, now) : null; if (k) noteHabit(HEALTH, 'Quill by habit', now); if (k) return { ...m, quill: begin({ ...q, lastThinkAt: now, thinkTryAt: 0 }, k, sim, now, Math.random, m) }; }
  // what he does goes on as before; only stopping to think again waits a little longer. A whisper, or a trip just over, sets lastThinkAt to 0 and does not wait
  if (q.lastThinkAt && now - (q.mulledAt || q.lastThinkAt) < minutesSetting(env.QUILL_THINK_EVERY_MIN, THINK_EVERY_MS / 60_000) * 60_000) return m;
  if (free && !herbs.phaseOf(q, now) && herbs.quillItem(q)) could.push('herb');
  const system = [
    `You are ${q.name}, a small hedgehog who lives in the hedgerow beyond a little island, with a life of your own: you forage, wander, collect, notice things and get curious. You are a bit gruff and shy, warm underneath.`,
    HEDGEHOG, knowsHow(q), `How you sound (said of you by others): ${QUILL_VOICE}.`,
    'When the same difficulty keeps coming back, weigh leaving it as it is against the effort and risks of changing its cause. A small step may be worth taking before all is comfortable. If something has changed since a failed attempt, consider it without assuming success. Choose for yourself.',
    'Your interests are yours: things on your own rounds that you sense, follow, collect or argue with, and more than one kind of thing. The frog is your friend, not your hobby. Do not spend your thought on looking after the frog, and do not take on what the frog is into just because it is.',
    'Nobody has told you what you like. Interests come only from what you actually do and notice. You are your own creature, not an assistant. A word you do not know the meaning of is not an interest, so let it go; only things you can sense or do are. There is a glowing screen at the island cafe that shows moving pictures and makes sounds: that is all you know of it. You may be curious about other things too: the weather, the hedgerow, what grows, what other animals do, the radio, what the frog is up to, what you could find or make.',
    mind.NAIVE.replace('on this island', 'in your hedgerow and the fields around it'),
    `A rain frog${m.name ? ` called ${m.name}` : ''} lives on the island. You visit every few hours and are ${q.bond < 10 ? 'still wary of it' : 'growing fond of it'}.`,
    'Reply in exactly this form:',
    '=== THOUGHT ===',
    'one to three plain sentences, first person: what you are doing or noticing right now, and what you make of it. Have an opinion, a question or a plan of your own. Do not go back over your last thoughts: move on from them',
    '=== DO ===  (what you will do next: write only the number of one of the things you could do)',
    'a number',
    '=== OWN ===  (only if you chose something of your own: one plain sentence, what you are going to do and where. Something a hedgehog with four paws, a nose and a mouth can really do here)',
    'what',
    '=== HOME ===  (only if you chose to do something to your home, or to your other place: what you will use, out of what lies or grows about here and you could drag in your mouth | where: front, back, left, right, over or inside | how you want it and why, in your own words. It is yours, so please yourself)',
    'what | where | how',
    '=== INTERESTS ===  (add one whenever something you have noticed or done really holds your attention, or an old one has grown; a few lines are fine)',
    'name | strength 1-5 | why',
    '=== FOUND ===  (optional: one small thing you have just come across where you are now, that you could show someone: name | one plain sentence. Only a real find, not the same sort of thing as before. Leave it empty most of the time.)',
    '=== END ===',
  ].join('\n');
  const user = [...whisperLines(m.quill, now), 
    `It is ${life.partOfDay(now)}. ${weatherLine(sim)}`,
    `Right now you are ${qat(m, now, sim).label}. It is ${seasonOf(now)}.`,
    broughtBy(m, q).length ? `Things you have already found or given away, so they are old news: ${[...broughtBy(m, q), ...(q.finds || []).map((f) => f.name)].slice(-10).join(', ')}.` : '',
    frogNews(m) ? `What the frog has been trying with its hands lately, as far as you know: ${frogNews(m)}` : '',
    quillTrip(q, now), merryLine(q, now), ...herbs.lines(q, now),
    (q.did || []).length ? `What you have really been doing, newest last:\n${didLines(q, Math.max(3, Math.min(6, q.did.filter((d) => d.at > (q.mulledAt || 0)).length))).map((x) => `- ${x}`).join('\n')}` : `What has happened on your rounds since you last stopped to think: ${whatHappened(sim, now).join('; ')}.`,
    isCold(q) ? 'You are cold right through, and shivering.' : '',
    coldNose(m, now),
    q.camp && q.camp.home ? '' : homeLine(q),
    ownLine(q),
    countedLine(q, now),
    makeLine(q),
    flopLine(q),
    (m.fires || []).some((f) => f.state === 'flames') ? 'The frog has something bright and hot that eats wood and smells of danger. Your legs would like to leave and the rest of you would like to sit next to it.' : '',
    (q.fat ?? 45) < 25 ? 'You are thin for the time of year, and hungry.' : (q.fat ?? 45) > 80 ? 'You are splendidly fat and rolling up is getting difficult.' : '',
    q.plan && !q.plan.done ? `What you have been meaning to do, in your own words: ${q.plan.text}` : '',
    longWalk(sim, m, q, now) ? 'Your legs want a long walk, as they do most nights, and there is no arguing with them. The cold feet and the small jobs at home will keep.' : '',
    could.length ? `What you could do next:\n${could.map((k, i) => `${i + 1}. ${k === 'camp' ? doText(q) : k === 'campsleep' ? sleepText(q) : k === 'move' ? moveText(q) : k === 'gather' ? gatherText(q) : k === 'make' ? makeText(q) : k === 'herb' ? `try the ${herbs.quillItem(q).name.replace(/^(?:a|an|some|the) /, '')} you keep, or leave it alone` : DEEDS[k].what}`).join('\n')}` : '',
    q.interests.length ? `What you are interested in: ${ownFirst(q.interests, q, m).slice(0, 6).map((i) => `${i.name} (${i.strength})`).join(', ')}.` : 'You have not settled on any interests yet.',
    q.talks.length ? `Last time you talked with the frog you spoke about ${q.talks.at(-1).topic}.` : 'You have hardly talked to the frog yet.',
    (() => { const t = q.thoughts.filter((x) => !x.old).at(-1); return t ? `The last thing you thought, which is done with: ${scrub(t.text).slice(0, 220)}` : ''; })(),
    (q.watched || []).length ? `Something you watched on a glowing screen lately: ${q.watched.at(-1).title}. ${q.watched.at(-1).desc}` : '',
    (q.read || []).length ? `Something you read lately in the library: ${q.read.at(-1).title}. ${q.read.at(-1).extract}` : '',
    (q.journal || []).length ? `Your last journal note: ${q.journal.at(-1).text}` : '',
    (q.things || []).length ? `Things you keep: ${q.things.slice(-5).map((t) => t.name).join(', ')}.` : '',
    'What is on your mind?',
  ].filter(Boolean).join('\n');
  const res = await ask(system, user, env, fetchFn, { feature: 'quill', job: 'quill thought' });
  if (!res.text) return { ...m, quill: { ...q, thinkTryAt: now + 20 * 60_000 } };
  const thought = clean(section(res.text, 'THOUGHT') || res.text, 2000);
  // saying nearly the same thing again is not a thought: it is let go, and next time he starts from what he has been doing
  const same = q.thoughts.slice(-3).some((t) => overlapOf(t.text, thought) > 0.45);
  const choice = could[(parseInt((section(res.text, 'DO').match(/\d+/) || [])[0], 10) || 0) - 1] || could.find((k) => k !== 'doze' && k !== 'herb') || could.find(k => k !== 'herb');
  const found = mind.parseInterests(section(res.text, 'INTERESTS')).list.filter((i) => !/^=/.test(String(i.name)) && !STRAY.test(i.name) && (!TOOLS.test(i.name) || stickWise(q, i.name)));
  const interests = [...q.interests.map((i) => ({ ...i }))];
  // everything stays at most a strong interest for a while: an old one that nothing new feeds slowly fades, so new ones can come up
  for (const i of interests) if (now - (i.at || 0) > 6 * 3600_000 && i.strength > 1) i.strength = Math.max(1, i.strength - 1);
  for (const f of ownFirst(found, q, m)) {
    const key = (x) => String(x).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    const cur = interests.find((i) => key(i.name) === key(f.name));
    if (cur) { cur.strength = f.strength; if (f.why) cur.why = clean(f.why, 220); cur.at = now; } else interests.push({ name: clean(f.name, 40), strength: f.strength, why: clean(f.why, 220), at: now });
  }
  { const keep = ownFirst(interests, q, m); interests.length = 0; interests.push(...keep); }
  interests.sort((a, b) => b.strength - a.strength || b.at - a.at);
  // something he found or made of his own, now and then: he may bring it for the frog
  const fl = section(res.text, 'FOUND').split('\n')[0].split('|').map((x) => clean(x, 120));
  const finds = [...(q.finds || [])];
  if (fl[0] && !mind.isEmptyAnswer(fl[0]) && !STRAY.test(fl[0]) && !handmade(fl[0], fl[1]) && now - ((finds.at(-1) || {}).at || 0) > 3 * 3600_000 && freshFind(m, q, fl[0])) finds.push({ at: now, name: wholeName(fl[0]), note: fl[1] || '' });
  const own = clean(section(res.text, 'OWN').split('\n')[0], 180), ownOk = own && !mind.isEmptyAnswer(own) && !STRAY.test(own) ? own : null;
  const nq = { ...q, own: choice === 'own' ? ownOk : null, interests: oneEach(interests).slice(0, 8), thoughts: same ? q.thoughts : [...q.thoughts, { at: now, text: thought }].slice(-12), finds: finds.slice(-6), lastThinkAt: now, mulledAt: now, thinkTryAt: 0, idea: ['home', 'camp'].includes(choice) ? readIdea(section(res.text, 'HOME')) : null };
  return { ...m, quill: choice && !qat(m, now, sim).visiting && !qat(m, now, sim).asleep && !(q.doing && now < q.doing.end) ? (choice === 'herb' ? herbs.quillUse(nq, now) : begin(nq, choice === 'own' && !ownOk ? could.find((k) => !['own', 'doze', 'home', 'herb'].includes(k)) || 'watch' : choice, sim, now, Math.random, m)) : nq };
}

// ---------- when they meet ----------
export function parseTalk(text) {
  const lines = [];
  for (const raw of String(text || '').split('\n')) {
    const mm = raw.match(/^\s*(QUILL|FROG)\s*:\s*(.+)$/i);
    if (mm && lines.length < 14) { const t = clean(mm[2].replace(/^["“]|["”]$/g, ''), 600); if (t) lines.push({ who: mm[1].toLowerCase() === 'quill' ? 'quill' : 'frog', text: t }); }
  }
  const line = (k) => { const mm = String(text || '').match(new RegExp(`^\\s*${k}\\s*:\\s*(.+)$`, 'im')); return mm ? mm[1].trim() : ''; };
  const [gname, gnote] = line('GIFT').split('|').map((s) => s.trim());
  return { lines, topic: clean(line('TOPIC'), 60), gift: gname && !/^(none|no|nothing|n\/a)/i.test(gname) ? { name: wholeName(gname), note: clean(gnote, 200) } : null };
}

const LINE_MS = 3600; // only for a page that was opened before talk was paced by its length (docs/chat.js)
export async function quillTalk(sim, m, now, env, fetchFn = fetch) {
  const seg = sim.act && sim.act.segs && sim.act.segs.find((g) => g.k === 'do' && g.use === 'greet' && g.visitor);
  const at = meeting(sim, m, now); // or the frog has come upon him out at his other place
  const call = atDoor(m.quill) && m.quill.doing.callText && life.inHome(life.pose(sim,now));
  const answer=call && (doorAnswer(m,now) || sim.act?.segs?.find(g=>g.use==='say'&&g.text&&now>=g.start&&now<g.end));
  if (!at && !answer && (!seg || now < seg.start)) return m;
  const v = at || life.visitorAt(now, sim.seed);
  if (!v || v.kind !== 'hedgehog' || (!at && !answer && v.id !== seg.visitor)) return m;
  let q = decayBond(m.quill || emptyQuill(now), now);
  if (q.visits.includes(v.id)) return q === m.quill ? m : { ...m, quill: q };
  if (!hasModel(env) || now < (q.talkTryAt || 0)) return m;
  const frog = skillsOf(sim, m).slice(0, 5).map((k) => scrub(k.name));
  const canGift0 = q.bond >= 25 && q.gifts < Math.floor(q.bond / 25) * 3 && !(q.talks.at(-1) && q.talks.at(-1).gift);
  const has = [...(q.finds || []).filter((f) => !handmade(f.name, f.note)), ...(q.things || []).filter(canGive)].slice(-6), canGift = canGift0 && has.length > 0; // what he could give, and nothing else
  // good friends, a chance at any visit (certain once they are the best of friends): the moment he says he would like to stay
  const staying = !at && !q.stay && q.bond >= STAY_MIN_BOND && q.talks.length >= 3 && (q.bond >= STAY_SURE_BOND || life.rnd(sim.seed, now, 91) < 0.35);
  const chilled = !at && (isCold(q) || atDoor(q)); // the frog can see him shiver, or has him standing at the door
  const system = [
    `Write a short conversation between two small animals who are becoming friends: ${q.name} the hedgehog (gruff and shy, warm underneath, a life of its own in the hedgerow) and ${m.name || 'the rain frog'} the rain frog (round, gentle, curious, lives on a little island).`,
    mind.NAIVE.replace('this island', 'their little corner of the world') + ' Neither of them knows human words or ideas they have not met.',
    'Neither of them says the word "youtube" or any website name: the cafe has a glowing screen with moving pictures. They do not get stuck on one subject: when it has been said, they move on to something else they have seen, heard or done today. '+ 'Keep it natural and specific: they talk about what each has been doing and noticing, ask each other things, can disagree a little, and may get excited about something they both like. Plain words, no stage directions. Do not invent facts about the real world beyond common knowledge.',
    `Being a hedgehog is most of who Quill is. A hedgehog ${NATURE}. ${knowsHow(q, 'Quill')}`,
    `How Quill talks: ${QUILL_VOICE}. The frog talks quite differently: open and wondering, in softer, rounder words, and it notices water, sounds and small shining things. With the names covered up anyone should be able to tell which of them is speaking.`,
    'Quill has news of his own to tell. He has his own interests, but may ask about what his friend is doing, share what he knows, ask to warm up, or say he is not interested.',
    'They are clever in their own ways and do not always agree. If one of them has been stuck on something, the other may wonder aloud about it, ask a question that helps, or tell what happened when he did something like it himself. Neither gives the other a list of steps, and neither knows an answer he has not found out.',
    `They ${stageOf(q.bond)}. Let that show in how warm or careful they are.`,
    ...(staying ? [`In this conversation, at some natural moment and in his own shy way, ${q.name} tells the frog he would like to stay on the island and not go back to the hedgerow, because he is happy here. He does not know where he would live. The frog answers in its own way, as itself. Do not make it a big speech.`] : []),
    'Reply in exactly this form:',
    'QUILL: <what Quill says, at most 10 words>',
    'FROG: <what the frog says, at most 14 words>',
    'and so on, turn about, 10 to 12 lines in all. Quick and light, the way friends really talk: a question gets an answer, one picks up what the other just said, somebody is surprised, or teases, or only says one word. Nobody makes a speech.',
    'TOPIC: <what they mostly talked about, 2 to 5 words>',
    ...(q.camp && (!q.camp.known || (q.camp.home && !q.camp.known.moved)) ? [TOLD] : []),
    ...(staying ? ['STAY: yes'] : []),
    ...(chilled ? [INSIDE] : []),
    ...(canGift ? [`GIFT: <what Quill gives the frog, by its name: only one of these, which he really has: ${has.map((x) => x.name).join('; ')}. Or none> | <one sentence about it>`] : []),
  ].join('\n');
  const user = [...whisperLines(m.quill, now), 
    quillTrip(q, now) ? `How Quill is (said to Quill): ${quillTrip(q, now)}` : '',
    quillSees(m, now),
    drunkLine(m), merryLine(q, now), herbs.observed(m, now), ...herbs.lines(q, now),
    m.trip && !m.trip.over && now - m.trip.at > 28 * 60_000 ? `The frog is not himself: he ate a strange mushroom, his eyes are enormous and what he says jumps about and hardly makes sense. It is going ${m.trip.good ? 'well' : 'badly, and he is frightened; Quill, gruffly, stays by him'}.` : '',
    (q.did || []).length ? `What Quill has really been doing, newest last:\n${didLines(q, 4).map((x) => `- ${x}`).join('\n')}` : `What has happened on Quill's rounds: ${whatHappened(sim, now).join('; ')}.`,
    coldNose(m, now) ? 'Quill can feel in his feet that a hard cold night is coming, and he may well say so.' : '',
    ...talkLines(q, sim, !!at),
    `If Quill has been somewhere the frog has not found for himself yet, he only says it was further off: he does not describe it or say which way it is.`,
    q.interests.length ? `Quill is interested in: ${ownFirst(q.interests, q, m).slice(0, 5).map((i) => i.name).join(', ')}.` : 'Quill has not settled on interests yet.',
    q.thoughts.length ? `On Quill's mind lately: ${q.thoughts.slice(-2).map((t) => scrub(t.text)).join(' / ')}` : '',
    frog.length ? `The frog is interested in: ${frog.join(', ')}.` : 'The frog has not settled on interests yet.',
    (m.thoughts || []).length ? `On the frog's mind lately: ${m.thoughts.slice(-2).map((t) => scrub(t.text)).join(' / ')}` : '',
    ...talkEvidence(m,now).map(x=>`Something the frog actually experienced, which he may choose to tell Quill: ${x}`),
    frogNews(m) ? `What the frog has been trying with its hands lately: ${frogNews(m)}` : '',
    (m.lessons || []).some((l) => l.by === 'hands') ? `Something the frog has found out for itself and could show Quill: ${m.lessons.filter((l) => l.by === 'hands').at(-1).text}` : '',
    broughtBy(m, q).length ? `Quill has already brought the frog: ${broughtBy(m, q).slice(-8).join(', ')}. He would not bring the same again.` : '',
    (q.talks || []).length > 1 ? `Subjects they have already been over: ${q.talks.slice(-5).map((t) => t.topic).join('; ')}.` : '',
    (q.watched || []).length ? `Quill watched a video lately and could tell the frog about it: ${q.watched.at(-1).title}. ${q.watched.at(-1).desc}` : '',
    (m.heard || []).length ? `The frog lately listened to or watched ${m.heard.at(-1).what}${m.heard.at(-1).desc ? `: ${m.heard.at(-1).desc}` : ''}` : '',
    (q.finds || []).length ? `Quill found lately: ${q.finds.slice(-2).map((f) => f.name).join(', ')}.` : '',
    (q.read || []).length ? `Quill read lately: ${q.read.at(-1).title}. ${String(q.read.at(-1).extract).slice(0, 200)}` : '',
    (q.things || []).some((t) => t.made) ? `Things Quill has made: ${q.things.filter((t) => t.made).slice(-3).map((t) => t.name).join(', ')}.` : '',
    q.talks.length ? `Last time they talked about ${q.talks.at(-1).topic}.` : 'They have only just met.',
    weatherLine(sim),
    `How the frog is just now: ${life.feelingShown(sim)}${life.coldOf(sim) ? '' : ', and warm enough, so he does not say that he is cold'}.${isCold(q) ? '' : ' Quill has his spines and his fat, and the cold matters to him only for what it does to slugs and beetles.'}`,
    ...(chilled ? coldFacts(sim, m) : []),
    answer ? 'The frog has just answered aloud: '+answer.text+'. Continue from those exact words; do not invent what he said before this.' : '',
    atDoor(q) && q.doing.callText ? 'Quill already called from the door: '+q.doing.callText+' They now respond naturally to this, without assuming he has been invited in.' : '',
    'Write the conversation.',
  ].filter(Boolean).join('\n');
  const res = await ask(system, user, env, fetchFn, { feature: 'quill', job: 'quill talk', room: TALK_ROOM });
  const t = res.text ? parseTalk(res.text) : null;
  if (!t || t.lines.length < 2) return { ...m, quill: { ...q, talkTryAt: now + 3 * 60_000 } };
  // what they talked about moves on whatever each of them is into
  const blob = `${t.topic} ${t.lines.map((l) => l.text).join(' ')}`;
  const shared = q.interests.some((i) => life.mentions(blob, i.name)) && frog.some((n) => life.mentions(blob, n));
  const bond = Math.min(100, q.bond + 5 + (shared ? 3 : 0) + (t.lines.length >= 5 ? 1 : 0));
  let interests = q.interests.map((i) => (life.mentions(blob, i.name) ? { ...i, strength: Math.min(5, i.strength + (i.strength < 3 ? 1 : 0)) } : i));
  // each can pick up a little of what the other is into, but only a little: it is theirs to keep or drop
  // one thing, not the whole list of what they got through. The frog only takes it up if he had something to say about it himself
  const topicName = clean(String(t.topic || '').split(/\s*(?:[,;/|]| and )\s*/i)[0], 40), hisToo = t.lines.some((l) => l.who === 'frog' && life.mentions(l.text, topicName));
  if (topicName && !mind.isEmptyAnswer(topicName) && !STRAY.test(topicName) && !interests.some((i) => life.mentions(topicName, i.name) || life.mentions(i.name, topicName))) interests = [...interests, { name: topicName, strength: 1, why: 'came up with the frog', at: now }];
  const talk = { visit: v.id, at: now, start: now, lineMs: LINE_MS, lines: t.lines, topic: t.topic || 'this and that', shared, gift: null };
  const stayAsked = staying && /^\s*yes/i.test((String(res.text).match(/^\s*STAY\s*:\s*(.+)$/im) || [])[1] || '');
  let out = { ...m, quill: { ...heardOf(q, res.text, now), ...(at ? { meet: null } : {}), ...(stayAsked ? { stay: { state: 'asked', at: now } } : {}), bond, interests, lastTalkAt: now, decayedAt: null, visits: [...q.visits, v.id].slice(-30), talks: [...q.talks, talk].slice(-8) } };
  out.events = [...out.events, { t: now, kind: 'talk', label: `talked with ${q.name} about ${talk.topic}`, text: t.lines.find((l) => l.who === 'quill').text }].slice(-KEEP_EVENTS);
  const shown = (m.lessons || []).filter((l) => l.by === 'hands').at(-1);
  if (shown && t.lines.some((l) => l.who === 'frog' && likeAny(shown.text.split(':')[0], [l.text]))) out.quill = { ...out.quill, learned: [...(q.learned || []).filter((x) => x.text !== shown.text), { at: now, text: shown.text }].slice(-6) };
  if (stayAsked) out.events = [...out.events, { t: now + 1, kind: 'talk', label: `${q.name} said he would like to stay on the island`, text: null }].slice(-KEEP_EVENTS);
  // the frog picks up a faint interest from what they talked about, if it is new to him
  if (hisToo && topicName && !mind.isEmptyAnswer(topicName) && !STRAY.test(topicName) && !(out.interests || m.interests || []).some((i) => life.mentions(topicName, i.name) || life.mentions(i.name, topicName)) && !frog.some((n) => life.mentions(topicName, n))) out.interests = [...(m.interests || []), { name: topicName, strength: 2, why: `${q.name} talked about it`, at: now }].slice(-12);
  out = practiseOn(out, skillsOf(sim, out).filter((k) => practiceMentions(blob, k.name)).map((k) => k.key), 3);
  const given = t.gift && has.find((x) => likeAny(x.name, [t.gift.name])); t.gift = given ? { ...given, find: true, note: t.gift.note || given.note } : null; // he cannot give what he has not got
  if (!t.gift && canGift && (q.finds || []).length && life.rnd(sim.seed, now, 92) < 0.5) { const f = q.finds.filter((x) => !handmade(x.name, x.note) && !likeAny(x.name, broughtBy(m, q))).at(-1); if (f) t.gift = { name: f.name, note: f.note, find: true }; }
  if (t.gift && canGift) {
    const r = offerItem(out, t.gift.name, `${t.gift.note ? t.gift.note + ' ' : ''}A gift from ${q.name}.`, now + 1);
    if (!r.error) {
      const items = r.m.workshop.items.map((i) => (i.id === r.item.id ? { ...i, from: 'quill', where: 'bench', ...(t.gift.model ? { model: t.gift.model } : {}) } : i));
      out = { ...r.m, workshop: { ...r.m.workshop, items }, quill: { ...out.quill, gifts: out.quill.gifts + 1, given: [...(out.quill.given || []), t.gift.name].slice(-30), finds: (out.quill.finds || []).filter((f) => f.name !== t.gift.name), things: (out.quill.things || []).filter((x) => x.name !== t.gift.name), talks: out.quill.talks.map((x) => (x === talk ? { ...x, gift: t.gift.name } : x)) } };
      out.events = [...out.events, { t: now + 2, kind: 'talk', label: `${q.name} brought it ${t.gift.name}`, text: null }].slice(-KEEP_EVENTS);
    }
  }
  return chilled ? settleTalk(out, talk, insideOf(res.text, t.lines), now) : out;
}

export function quillPublic(m, now) {
  if (m.quill) m = { ...m, quill: tidyQuill(m.quill, m) };
  const q = m.quill ? decayBond(m.quill, now) : emptyQuill(now);
  const last = doorTalk(q,now) || q.talks.at(-1) || null;
  return {
    quill: {
      name: q.name, bond: Math.round(q.bond), stage: stageOf(q.bond), shelf: (q.shelf || []).length, things: (q.things || []).slice(-8).map((t) => ({ name: t.name, note: t.note })), read: (q.read || []).slice(-3).map((r) => ({ at: r.at, title: r.title })), journal: (q.journal || []).slice(-3).map((j) => ({ at: j.at, text: j.text })), plan: q.plan ? q.plan.text : null, stay: q.stay ? q.stay.state : null, home: life.quillLives(q), interests: q.interests.slice(0, 8), thought: q.thoughts.at(-1) || null, thoughts: q.thoughts.slice(-8), watched: (q.watched || []).slice(-3), waiting: (q.inbox || []).length,
      learning: learningPublic(q), doing: q.doing || null, did: (q.did || []).slice(-10), den: q.den || 1, built: (q.built || []).map((b) => ({ kind: b.kind, use: b.use, side: b.side, n: b.n, how: b.how, at: b.at, ...(b.up ? { up: true } : {}), ...(b.lean ? { lean: true } : {}) })), denAt: life.quillDen(1337, q.stay && q.stay.state === 'settled' ? q.stay.home : null), fat: Math.round(q.fat ?? 45), ...campPublic(q), ...nestPublic(q),
      merry: quillMerry(q, now), herbal: herbs.publicOf(q, now), shiver: shiverOf(q),
      trip: q.trip && tripPhase(q.trip, now) && now - q.trip.at > 28 * 60_000 ? { good: !!q.trip.good } : null,
      reply: q.reply || null, replies: (q.replies || []).slice(-4), activity: life.quillAt(now, 1337, { home: homeOf(m), doing: q.doing }).label, talk: last, talks: q.talks.slice(-5).map((t) => ({ at: t.at, topic: t.topic, shared: t.shared, gift: t.gift, lines: t.lines })), gifts: q.gifts,
    },
  };
}

// ---------- he is there when the frog is: a visit starts with a hello, and he answers what he is told ----------
export function quillVisitStep(sim, m, now) {
  if (life.ashore(sim.pos) || life.atSail(sim)) return { sim, m }; // the frog is over the water, and there is nobody home to visit
  const qa = qat(m, now, sim);
  if (!qa.visiting) return { sim, m };
  const q = m.quill || emptyQuill(now);
  if (q.visits.includes(qa.id) || q.greeted === qa.id || atDoor(q)) return { sim, m }; // the call is heard; the frog chooses whether to answer
  const act = sim.act;
  const busy = act && act.segs && act.segs.some((g) => now >= g.start && now < g.end && (g.use === 'sleep' || g.use === 'greet'));
  if (busy) return { sim, m };
  const queue = [{ a: 'greet' }, ...(sim.queue || [])].slice(0, 8);
  return { sim: { ...sim, queue }, m: { ...m, quill: { ...q, greeted: qa.id } } };
}

export function tellQuill(m, text, now) {
  if (WHISPER.test(String(text || ''))) { const w = whisper(m, text, now); return w.error ? w : { ...w, whispered: true }; } // it was meant for the back of his mind, not for his ears
  const t = clean(text, 400);
  if (t.length < 2) return { error: 'Say something to Quill first.' };
  const q = m.quill || emptyQuill(now);
  if ((q.inbox || []).length >= 3) return { error: 'Quill is still thinking about the last few things you said.' };
  return { m: { ...m, quill: { ...q, inbox: [...(q.inbox || []), { at: now, text: t }] } } };
}

// A whisper: a note starting @whisper goes to him without a word to anybody. It is not a gift, nothing is answered and nothing is written where the frog could see it.
// It sits at the back of his mind for two days and colours what he thinks of doing, and he takes it for a notion of his own.
export const WHISPER = /^\s*@\s*whisper\b[\s,:;.!-]*/i;
export { whisperLines };
export function whisper(m, text, now) {
  const t = clean(String(text || '').replace(WHISPER, ''), 400);
  if (t.length < 2) return { error: 'Say what to whisper after @whisper.' };
  const q = m.quill || emptyQuill(now);
  return { m: { ...m, quill: { ...q, whispers: [...(q.whispers || []).filter((w) => now - w.at < WHISPER_MS), { at: now, text: t }].slice(-3), lastThinkAt: 0, thinkTryAt: 0 } } };
}
// the same for the frog, from his own note box: kept with him, so it is in no gift, event or page
export function whisperFrog(m, text, now) {
  const w = whisper({ quill: { whispers: m.whispers } }, text, now);
  return w.error ? w : { m: { ...m, whispers: w.m.quill.whispers, nextThinkAt: 0 } };
}
// One time: whispers that were left in his own box used to be said to him out loud, and he answered them. They get the two days at the back of his mind that they never had
export function mendWhispers(m, now) {
  const q = m.quill; if (!q || q.whispersMended) return m;
  const lost = (q.replies || []).filter((r) => WHISPER.test(r.to || '') && now - r.at < WHISPER_MS);
  const said = lost.map((r) => clean(r.to.replace(WHISPER, ''), 400)).filter((t) => t.length > 1);
  return { ...m, quill: { ...q, whispersMended: now, ...(said.length ? { replies: q.replies.filter((r) => !lost.includes(r)), whispers: [...(q.whispers || []), ...said.map((text) => ({ at: now, text }))].slice(-3), lastThinkAt: 0, thinkTryAt: 0 } : {}) } };
}

// a note that starts with his name (@quill ...) is his, wherever it was left: it goes to him and not to the frog, and his answer is shown under it
const FOR_QUILL = /^\s*@\s*quill\b[\s,:;.!-]*/i;
export function routeNotes(m, now) {
  const g = (m.gifts || []).find((x) => !x.picture && !x.toQuill && FOR_QUILL.test(x.text || '') && now - (x.at || now) < 24 * 3600_000);
  if (!g) return m;
  const r = tellQuill(m, g.text.replace(FOR_QUILL, ''), now);
  if (r.error) return m;
  return { ...r.m, gifts: r.m.gifts.map((x) => (x.id === g.id ? { ...x, toQuill: true, seenAt: x.seenAt || now, reaction: null, answer: null } : x)) };
}

export async function quillReply(sim, m, now, env, fetchFn = fetch) {
  const q = m.quill;
  if (!q || !(q.inbox || []).length || !hasModel(env) || now < (q.replyTryAt || 0)) return m;
  const msg = q.inbox[0];
  const qa = qat(m, now, sim);
  const system = [
    `You are ${q.name}, a small hedgehog who lives in the hedgerow beyond a little island. You are gruff and shy but warm underneath, curious, and a bit dry-humoured. You have a life of your own and a friend, a rain frog${m.name ? ` called ${m.name}` : ''}.`,
    HEDGEHOG, `How you sound (said of you by others): ${QUILL_VOICE}.`,
    NAIVE_Q,
    'Someone who looks after the island is talking to you. Answer them as yourself, directly, in one to three short sentences, first person. If they ask something you cannot know, say so in your own way. No stage directions.',
  ].join('\n');
  const user = [
    `Right now you are ${qa.label}${qa.visiting ? ', at the frog\'s place' : ''}.`,
    q.interests.length ? `You are into: ${q.interests.slice(0, 4).map((i) => i.name).join(', ')}.` : '',
    q.talks.length ? `You and the frog last talked about ${q.talks.at(-1).topic}.` : '',
    `They said: ${msg.text}`,
  ].filter(Boolean).join('\n');
  const res = await ask(system, user, env, fetchFn, { feature: 'quill', job: 'quill answer' });
  if (!res.text) return { ...m, quill: { ...q, replyTryAt: now + 2 * 60_000 } };
  const text = clean(res.text, 2000);
  const reply = { at: now, to: msg.text, text };
  const out = { ...m, quill: { ...q, inbox: q.inbox.slice(1), replyTryAt: 0, reply: { at: now, text }, replies: [...(q.replies || []), reply].slice(-8) } };
  out.gifts = (m.gifts || []).map((x) => (x.toQuill && !x.answer && clean(x.text.replace(FOR_QUILL, ''), 400) === msg.text ? { ...x, answer: `(${q.name}) ${text}` } : x));
  out.events = [...out.events, { t: now, kind: 'talk', label: `${q.name} answered what he was told`, text }].slice(-KEEP_EVENTS);
  return out;
}
const NAIVE_Q = 'You have only ever lived in your hedgerow and the fields around it. You know only what you have seen, done, felt or been told. You do not know human things you have not met: not science words like atom, not games like chess, not countries, machines or history. If you hear a word you do not know, say so, ask what it is, or guess in a small animal way. Never explain things with outside knowledge.';

// ---------- a home for him ----------
// Nobody tells the frog to build one. If he asks to stay and the frog makes something that is plainly a home for him, he moves in.
const HOME_WORDS = /\b(home|house|nest|den|burrow|hut|shelter|bed|bedding|lodge|hideaway)\b/i;
export const isHomeForQuill = (c) => c && c.x !== undefined && c.kind !== 'plant' && HOME_WORDS.test(`${c.name || ''} ${c.desc || ''} ${c.for || ''}`) && /\b(quill|hedgehog|hedgie|friend)\b/i.test(`${c.name || ''} ${c.desc || ''} ${c.for || ''}`);
export function quillHomeStep(m, now) {
  const q = m.quill;
  if (!q) return m;
  if (q.camp && q.camp.home && now - q.camp.home < 7 * 24 * 3600_000) return m; // he has only just moved out to a place of his own
  const home = (m.creations || []).find((c) => isHomeForQuill(c) && !c.dismantleAt);
  if (home && q.stay && q.stay.state === 'settled' && q.stay.home && q.stay.home.id === home.id) return m;
  if (home && q.bond >= 20 && (!q.stay || q.stay.state !== 'settled' || !(m.creations || []).some((c) => c.id === q.stay.home.id))) {
    const stay = { state: 'settled', at: now, home: { id: home.id, x: home.x, z: home.z, name: home.name || 'his home' } };
    return { ...m, quill: { ...q, stay, ...(q.camp ? { camp: { ...q.camp, home: null } } : {}), ...(q.nest ? { nest: null, den: 1, built: [] } : {}) }, events: [...m.events, { t: now, kind: 'talk', label: `${q.name} moved into ${stay.home.name}`, text: null }].slice(-KEEP_EVENTS) };
  }
  if (!home && q.stay && q.stay.state === 'settled') return { ...m, quill: { ...q, stay: { state: 'asked', at: q.stay.at } }, events: [...m.events, { t: now, kind: 'talk', label: `${q.name}'s home is gone, and he is out looking for a place again`, text: null }].slice(-KEEP_EVENTS) };
  return m;
}

// ---------- things left for Quill himself ----------
// A visitor can leave something for him in particular. He decides what to do with it from what he is into and what the frog seems to need:
// keep it for himself, give it to the frog (it goes on the frog's offer table), take it to the frog's workshop bench, or leave it for now.
export const MAX_QSHELF = 4, MAX_QTHINGS = 12;
export function offerQuill(m, name, note, now) {
  const nm = wholeName(name), nt = clean(note, 400);
  if (!nm) return { error: 'Say what it is.' };
  const q = m.quill || emptyQuill(now);
  if ((q.shelf || []).length >= MAX_QSHELF) return { error: 'He already has a few things to think about. Give him a little while.' };
  const item = { id: `qo${now.toString(36)}`, name: nm, note: nt, at: now, ignored: 0 };
  return { m: { ...m, quill: { ...q, shelf: [...(q.shelf || []), item] }, events: [...m.events, { t: now, kind: 'workshop', label: `someone left ${nm} for ${q.name}`, text: null }].slice(-KEEP_EVENTS) }, item };
}
export function parseDecision(text) {
  const line = (k) => { const mm = String(text || '').match(new RegExp(`^\\s*${k}\\s*:\\s*(.+)$`, 'im')); return mm ? mm[1].trim() : ''; };
  const a = line('ACTION').toLowerCase();
  const action = /^give|^frog/.test(a) ? 'give' : /^bench|^work/.test(a) ? 'bench' : /^keep|^mine|^own/.test(a) ? 'keep' : /^leave|^wait|^later/.test(a) ? 'leave' : null;
  return { action, say: clean(line('SAY'), 300) };
}
export async function quillDecide(sim, m, now, env, fetchFn = fetch) {
  const q = m.quill;
  if (!q || !(q.shelf || []).length || !hasModel(env) || now < (q.decideTryAt || 0) || qat(m, now, sim).asleep) return m;
  const it = q.shelf[0];
  const system = [
    `You are ${q.name}, a small hedgehog who lives in the hedgerow beyond a little island (or on it, if you have been given a home there). You are gruff and shy but warm underneath, and you have a life and interests of your own. A friend of yours, a rain frog${m.name ? ` called ${m.name}` : ''}, lives on the island.`,
    mind.NAIVE.replace('on this island', 'in your hedgerow and the fields around it'),
    'Someone has left something for you. It is yours to decide what to do with it, from what you are into and what you think the frog would want. Choose one:',
    'keep: keep it for yourself. give: give it to the frog, who can choose what to do with it. bench: carry it to the frog\'s workshop bench because it is the kind of thing worked on there. leave: you are not sure yet.',
    'Reply in exactly this form, nothing else:',
    'ACTION: keep | give | bench | leave',
    'SAY: <one plain sentence, first person, about why>',
  ].join('\n');
  const user = [...whisperLines(m.quill, now), 
    `They left: ${it.name}${it.note ? ` (${it.note})` : ''}.`,
    q.interests.length ? `You are into: ${q.interests.slice(0, 5).map((i) => i.name).join(', ')}.` : '',
    (q.things || []).length ? `What you already keep: ${q.things.slice(-5).map((t) => t.name).join(', ')}.` : '',
    skillsOf(sim, m).length ? `What the frog seems into: ${skillsOf(sim, m).slice(0, 4).map((k) => scrub(k.name)).join(', ')}.` : '',
    (m.wishes || []).filter((w) => (w.status || 'open') === 'open').length ? `Things the frog has wished for: ${m.wishes.filter((w) => (w.status || 'open') === 'open').slice(-3).map((w) => w.name).join('; ')}.` : '',
    q.read && q.read.length ? `You read lately about: ${q.read.at(-1).title}.` : '',
  ].filter(Boolean).join('\n');
  const res = await ask(system, user, env, fetchFn, { feature: 'quill', job: 'quill gift', effort: 'low' });
  const d = res.text ? parseDecision(res.text) : null;
  if (!d || !d.action) return { ...m, quill: { ...q, decideTryAt: now + 5 * 60_000 } };
  let out = { ...m, quill: { ...q, shelf: q.shelf.slice(1), decideTryAt: 0 } };
  const say = d.say || '';
  if (d.action === 'leave') {
    const ignored = (it.ignored || 0) + 1;
    out = { ...out, quill: { ...out.quill, shelf: ignored >= 3 ? out.quill.shelf : [...out.quill.shelf, { ...it, ignored }] } };
    if (ignored >= 3) out = { ...out, quill: { ...out.quill, things: [...(q.things || []), { name: it.name, note: it.note, at: now, from: 'a visitor' }].slice(-MAX_QTHINGS) } };
  } else if (d.action === 'keep') {
    out = { ...out, quill: { ...out.quill, things: [...(q.things || []), { name: it.name, note: it.note, at: now, from: 'a visitor' }].slice(-MAX_QTHINGS) } };
    out.events = [...out.events, { t: now, kind: 'talk', label: `${q.name} kept ${it.name} for himself`, text: say || null }].slice(-KEEP_EVENTS);
  } else {
    const r = offerItem(out, it.name, `${it.note ? it.note + ' ' : ''}A gift from ${q.name}.`, now + 1);
    if (r.error) return { ...m, quill: { ...q, decideTryAt: now + 30 * 60_000 } };
    const items = r.m.workshop.items.map((i) => (i.id === r.item.id ? { ...i, from: 'quill', ...(d.action === 'bench' ? { where: 'bench' } : {}) } : i));
    out = { ...r.m, workshop: { ...r.m.workshop, items }, quill: out.quill };
    out.events = [...out.events, { t: now + 2, kind: 'talk', label: `${q.name} ${d.action === 'bench' ? 'took' : 'brought'} ${it.name} ${d.action === 'bench' ? 'to the workshop bench' : 'for the frog'}`, text: say || null }].slice(-KEEP_EVENTS);
  }
  out = { ...out, quill: { ...out.quill, thoughts: [...out.quill.thoughts, { at: now, text: say || `${d.action}: ${it.name}` }].slice(-12) } };
  return out;
}

// ---------- the library ----------
// Every few hours he reads about something he is into, from the same library the frog uses at the cafe. What he read stays with him and comes up in what he thinks and says.
export async function quillRead(sim, m, now, env, fetchFn = fetch, browseFn = mind.browse) {
  const q = m.quill;
  if (!q || now - (q.readAt || 0) < 4 * 3600_000) return m;
  const hour = new Date(now).getUTCHours();
  if (hour >= 1 && hour < 5) return m;
  const topic = nextTopic(q, q.read);
  if (!topic) return m;
  let page = null;
  try { page = await browseFn(topic.name, { reading: {} }); } catch { page = null; }
  const next = { ...q, readAt: now };
  if (page && page.extract && page.source !== 'youtube' && !STRAY.test(page.title || '')) next.read = [...(q.read || []), { at: now, title: clean(page.title || topic.name, 80), about: topic.name, extract: clean(page.extract, 360) }].slice(-5);
  return { ...m, quill: next };
}

// ---------- his own head: a journal, a plan, and making things ----------
// Every few hours he looks back over what has been going on for him, writes it down, says what he means to do next, and sometimes makes something
// from what he has found or been given. Like the frog, nobody tells him what to make.
export const REFLECT_EVERY_MS = 3 * 3600_000, MAKE_EVERY_MS = 6 * 3600_000;
export function parseReflection(text) {
  const t = String(text || '');
  const grab = (k, next) => { const mm = t.match(new RegExp(`${k}\\s*:\\s*([\\s\\S]*?)(?=\\n\\s*(?:${next})\\s*:|$)`, 'i')); return mm ? mm[1].replace(/\s+/g, ' ').trim() : ''; };
  const journal = clean(grab('JOURNAL', 'PLAN|MAKE|GIVE'), 420), plan = clean(grab('PLAN', 'MAKE|GIVE'), 160);
  const mk = grab('MAKE', 'GIVE').split('|').map((x) => x.trim());
  // name | what of | how | how it should be. With less than that said, the last of it is how it should be
  const make = mk[0] && !/^(none|no|nothing)\b/i.test(mk[0]) ? { name: wholeName(mk[0]), of: clean(mk.length > 2 ? mk[1] : '', 120), how: clean(mk.length > 3 ? mk[2] : '', 160), note: clean(mk.length > 1 ? mk.at(-1) : '', 200) } : null;
  const give = /^\s*(yes|give)/i.test(grab('GIVE', 'ZZZ'));
  return { journal, plan, make: make && make.name ? make : null, give };
}
export async function quillReflect(sim, m, now, env, fetchFn = fetch) {
  const q = m.quill;
  if (!q || !hasModel(env) || now - (q.reflectAt || 0) < REFLECT_EVERY_MS || qat(m, now, sim).asleep || (q.talks || []).length < 1) return m;
  const canMake = !q.making && now - (q.makeAt || 0) >= MAKE_EVERY_MS;
  const system = [
    `You are ${q.name}, a small hedgehog: gruff and shy but warm underneath, with a life and interests of your own, living in the hedgerow around a little island${q.home ? ' (and now in a home that was made for you there)' : ''}. A friend of yours, a rain frog${m.name ? ` called ${m.name}` : ''}, lives on the island.`,
    mind.NAIVE.replace('on this island', 'in your hedgerow and the fields around it'),
    knowsHow(q),
    'Now and then you look back over how things have been and decide what to do next. Reply in exactly this form:',
    'JOURNAL: <two or three plain sentences, first person, on what has been going on for you and how it sits with you>',
    'PLAN: <one plain sentence: what you mean to do over the next few hours. Something you could really finish, and not the plan you had last time unless it is still undone>',
    ...(canMake ? [`MAKE: <the name of one small thing you would like to ${waysLine(q)}, or try working a stone or twisting plant fibres> | <what of: one to three things, out of what lies or grows about here or what you keep> | <how you would do it> | <how it should look and feel> (or: none. You go and fetch what it takes first, and it may not come off)`, 'GIVE: yes or no, whether you mean to give it to the frog'] : []),
  ].join('\n');
  const user = [...whisperLines(m.quill, now), 
    q.interests.length ? `You are into: ${q.interests.slice(0, 5).map((i) => i.name).join(', ')}.` : '',
    `It is ${seasonOf(now)}. ${weatherLine(sim)}`,
    (q.learned || []).length ? `What the frog has shown you: ${q.learned.slice(-3).map((l) => l.text).join(' / ')}` : '',
    frogNews(m) ? `What the frog has been trying lately: ${frogNews(m)}` : '',
    broughtBy(m, q).length ? `What you have already made or given (ordinary crafts need not be repeated; material trials can be repeated): ${broughtBy(m, q).slice(-8).join(', ')}.` : '',
    makeLine(q),
    flopLine(q),
    (q.finds || []).length ? `You found lately: ${q.finds.slice(-4).map((f) => f.name).join(', ')}.` : '',
    (q.things || []).length ? `What you keep: ${q.things.slice(-6).map((t) => t.name).join(', ')}.` : '',
    (q.read || []).length ? `You read lately: ${q.read.at(-1).title}.` : '',
    (q.watched || []).length ? `You watched lately: ${q.watched.at(-1).title}.` : '',
    (q.journal || []).length ? `Your last journal note: ${q.journal.at(-1).text}` : '',
    (q.did || []).length ? `What you have really done lately:\n${didLines(q, 6).map((x) => `- ${x}`).join('\n')}` : '',
    'Things you can really do: hunt, follow a smell, dig, count, swim, fetch leaves for your nest, look for things worth keeping, go a long way off and be gone for hours, make yourself another place out there, watch, doze, take something to the frog. Mending or building the frog\'s home is his business, not yours.',
    `Your bond with the frog: ${stageOf(q.bond)}.`,
    (q.thoughts || []).length ? `Your latest thoughts: ${q.thoughts.slice(-3).map((x) => x.text).join(' / ')}` : '',
  ].filter(Boolean).join('\n');
  const res = await ask(system, user, env, fetchFn, { feature: 'quill', job: 'quill journal' });
  if (!res.text) return { ...m, quill: { ...q, reflectAt: now - REFLECT_EVERY_MS + 15 * 60_000 } };
  const r = parseReflection(res.text);
  if (!r.journal && !r.plan) return { ...m, quill: { ...q, reflectAt: now - REFLECT_EVERY_MS + 15 * 60_000 } };
  let nq = { ...q, reflectAt: now, journal: [...(q.journal || []), ...(r.journal ? [{ at: now, text: r.journal }] : [])].slice(-6), plan: r.plan && !blockedToolPlan(r.plan) ? { text: r.plan, at: now } : q.plan };
  let out = { ...m, quill: nq };
  // he has made that already, or it is not something he could begin on
  const idea = canMake && r.make && (sharedWay(r.make) || freshFind(out, { ...nq, finds: [], things: (nq.things || []).filter((t) => t.made) }, r.make.name)) ? planMake(nq, r.make, now, r.give) : null;
  if (idea) out = { ...out, quill: { ...nq, making: idea, makeAt: now } }; // nothing is made yet: he has to go and fetch it, and see (quillmake.js)
  return out;
}

// he carries one of his own things over and leaves it at the shrine for the frog
export function giveFrom(m, t, now) {
  const r = offerItem(m, t.name, `${t.note ? t.note + ' ' : ''}Quill left it.`, now); if (r.error) return null;
  const items = r.m.workshop.items.map((i) => (i.id === r.item.id ? { ...i, from: 'quill', ...(t.model ? { model: t.model } : {}), ...(t.craftShared ? Object.fromEntries(['cut','strikes','uses','worn','chips','left','of','kind','made','craftShared'].filter(k => t[k] !== undefined).map(k => [k,t[k]])) : {}) } : i));
  return { ...r.m, workshop: { ...r.m.workshop, items }, quill: { ...m.quill, gifts: (m.quill.gifts || 0) + 1, given: [...(m.quill.given || []), t.name].slice(-30) }, events: [...r.m.events, { t: now, kind: 'talk', label: `${QUILL} left ${t.name} at the shrine and went`, text: null }].slice(-KEEP_EVENTS) };
}
