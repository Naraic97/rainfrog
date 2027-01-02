// What happens at the workshop bench and at the radio. Both only happen while the body is really there doing it,
// so what the page shows (and what it hears) is what the frog is doing.
import { namedFully } from './trial.js';
import { pilesOf } from './piles.js';
import { roomOf } from './sewing.js';
import { joinsPublic } from './pieces.js';
import { stuffNow } from './madeof.js';
import * as life from '../../docs/life.js';
import * as weathering from './weathering.js';
import { plantable } from './weathering.js';
import { plantedAs } from './brain.js';
import * as mind from '../../engine/mind.mjs';
import { hearClip, ask, skillsOf, practiseOn, KEEP_EVENTS, placeCreation, materialsOf, hearRadio, HEAR_PER_DAY, addLesson, HEALTH } from './brain.js';
import { noteHabit } from './gauge.js';
import { stems, cueOf } from './remember.js';
import { openOnes } from './projects.js';
import { BANDS, broadcast, period, showsOf, showNow, addShow, radioLevel, LEVEL_WORDS, untilNext, emptyRadio, favouritesOf, scheduleOf, dialAt, freqOf, tunedTo, pickBand, pickTopic, signalContent, noteListen } from '../../docs/radio.js';
import { handParts } from './handmodels.js';
import { woodOf } from './points.js';
import { isShell } from './drumhead.js';
import { madeFrom } from './spend.js';
import { OWN_REV } from './spend.js';
import { drawBare } from './thatch.js';
import { keepsake } from './present.js';
import { named as woodNamed } from './woods.js';
import { modelFromText, DESIGN_SYSTEM, MODEL_VERSION, BUILD_SYSTEM, BUILD_STAGES, MAX_BUILD_PARTS, buildingPartsFromText, materialRules, givenRules, settleParts } from '../../docs/shapes.js';
import { findStation, probe, probeAny, discover, discoveriesOf, keepDiscovery, findsLeft, noteAnswer, resting } from './realradio.js';
import { STATIONS, bandOfStation, dialText, freqFor, WAVES, stationAtDial } from '../../docs/dial.js';
// a frequency written in words or numbers, as someone might leave it in a note: 198 kHz, 93.5 FM, 648 MW, 198 lw
// stations played lately, so a wider range comes round instead of the same few
// some programmes are not sent out to the whole world: all there is then is a voice saying so, over and over
export const SHUT = /\bNO PROGRAMME\b|\brights (?:restrictions?|reasons)\b|\b(?:programme|content|broadcast)\b[^.]{0,60}\b(?:not available|cannot be (?:played|broadcast|heard)|can't be (?:played|heard))\b/i, SHUT_SAID = 'Only one voice, saying again and again that what is on now cannot be sent here.';
// What to leave out for now: what is shut, what is on already, and the last few he had on. One he has gone back to again and again is only left out for the next two,
// so he can keep a favourite without hearing nothing else
const HOLD = 6, HOLD_FAVOURITE = 2, FAVOURITE_AT = 3;
export const timesHeard = (radio, name) => ((tunedTo(radio)[name] || [0])[0]);
export function recentStations(radio, now = Date.now()) {
  if (!radio) return [];
  const last = (radio.log || []).map((e) => e.station).filter(Boolean).slice(-HOLD).reverse();
  return [...new Set([...Object.entries(radio.shut || {}).filter(([, t]) => t > now).map(([n]) => n), ...last.filter((n, i) => i < HOLD_FAVOURITE || timesHeard(radio, n) < FAVOURITE_AT), radio.house && radio.house.station && radio.house.station.name].filter(Boolean))];
}
import { unitWave, frequenciesIn, spotsWanted, marksIn } from './spots.js';
import { satBy } from './earful.js';
import { layOut } from './setdown.js';
export { frequenciesIn };
import { tidyDesign } from './designcheck.js';
import { known, look, noteNow } from './ropes.js';
import { draw as drawIt, howMade, stuffIn } from './designer.js';
import { drawnBefore } from './tokens.js';
import { tellsMore, usual } from './telling.js';
import { kindOf as drawnKind } from '../../docs/drawn.js';
import { emptyWorkshop, addOffer, atWord, whole, parseDecision, applyDecision, benchPrompt, withButton, madeOfItself } from './shelf.js';

const RAW_THINGS = /\b(seeds?|bulbs?|vines?|fib(?:re|er)s?|hemp|cannabis|nettles?|flax|leaf|leaves|herbs?|stones?|flint|clay|wood\w*|bark|reeds?|roots?|bones?|hides?|shells?|feathers?|berr(?:y|ies)|flowers?|cuttings?|moss|sand|salt|sticks?|twigs?|grass|bamboo|rope|cord|string|ore|metal|copper|iron|mud|fruit|nuts?|acorns?)\b/i;
const hasModel = (env) => !!(env.GEMINI_API_KEY || env.ANTHROPIC_API_KEY);
const addEvent = (m, e) => ({ ...m, events: [...m.events, e].slice(-KEEP_EVENTS) });
const learnedFrom = (sim, m, text) => skillsOf(sim, m).filter((k) => life.mentions(text, k.name)).map((k) => k.key);
const doSeg = (sim, use) => { const act = sim.act; const seg = act && act.segs && act.segs.find((g) => g.k === 'do' && g.use === use); return seg ? { act, seg } : null; };

// ---------- its first call ----------
// The first time it speaks it makes a little sound it did not know it could, and is surprised by it.
// It says so out loud, so the peep the page plays happens at the same moment as its surprise.
export function peepStep(sim, m, now) {
  if (m.peeped) return { sim, m };
  const spoke = (m.events || []).some((e) => e.kind === 'think' && e.text);
  if (!spoke || (sim.act && sim.act.kind === 'sleep')) return { sim, m };
  const text = 'Oh! Did you hear that? A little peep came out of me when I spoke!';
  return { sim: { ...sim, queue: [{ a: 'say', text }, ...(sim.queue || [])] }, m: addEvent({ ...m, peeped: now }, { t: now, kind: 'think', label: 'startled itself', text }) };
}

// ---------- what the objects look like ----------
// One object at a time, the model designs a small 3D model out of simple shapes. It is only data; the page draws it.
// what has been done to it that could be seen, and whether it has been drawn since
const UNSEEN = /^(?:it (?:is|was) )?(?:still )?(?:firm|soft|cool|dry|damp|wet|unchanged|the same|held)\b/i, doneTo = (i) => (i.done || []).map((d) => String(d.now || '')).filter((t) => t && !UNSEEN.test(t)), doneKey = (i) => doneTo(i).join('|').slice(0, 200), stale = (i) => !!doneKey(i) && i.drawnFor !== doneKey(i) && !known(i) && !i.art && (!drawnKind(i.name) || usual(i.name)) && !isMaterialLump(i) && (i.staleTries || 0) < 2;
const isMaterialLump = (i) => /\b(lump|heap|handful|pile)\b/i.test(i.name || '');
const since = (i) => (doneKey(i) ? `\nWhat has been done to it since, which has to be seen on it, in the right place and as it would really look: ${doneTo(i).join('; ')}.${i.model && i.model.parts && i.model.parts.length ? ` This is how it looked before. Keep everything that has not changed exactly as it is: ${JSON.stringify({ parts: i.model.parts }).slice(0, 5000)}` : ''}` : '');
// changed by hand since it was made: the drawing shows that, and wins over how such a thing usually looks (docs/drawn.js)
const asItIs = (i, model) => (doneKey(i) || tellsMore(i.name, i.note || i.desc) ? { ...model, since: 1 } : model), settled = (i) => drawnKind(i.name) && !tellsMore(i.name, i.note);
const drawnNow = (i) => (doneKey(i) ? { drawnFor: doneKey(i), staleTries: 0 } : {});
export async function modelStep(m, now, env, fetchFn = fetch) {
  if (now < (m.modelAt || 0)) return m;
  const w = m.workshop || emptyWorkshop(m.started || 0);
  const triesOf = (i) => (i.modelRev === MODEL_VERSION ? i.modelTries || 0 : 0); // a new design brief gives every object a fresh few tries
  // a few things are drawn by hand (see handmodels.js): no model needed, and any earlier drawing of them is replaced once
  const hand = w.items.find((i) => !i.hand && handParts(i.name, i.note, woodOf(i), i));
  if (hand) {
    const model = modelFromText(JSON.stringify({ parts: handParts(hand.name, hand.note, woodOf(hand), hand) }));
    if (model) return { ...m, workshop: { ...w, items: w.items.map((i) => (i.id === hand.id ? { ...i, model, hand: true, modelRev: MODEL_VERSION } : i)) }, modelAt: now };
  }
  const item = w.items.find((i) => !settled(i) && !known(i) && (!i.model || i.model.v !== MODEL_VERSION) && triesOf(i) < 3) || w.items.find(stale);
  if (!item) return m;
  const again = !stale(item) && drawnBefore(m, item, MODEL_VERSION); if (!again && !hasModel(env)) return m;
  const model = again || await drawIt(`${DESIGN_SYSTEM}\n${givenRules()}`, `Design: ${item.name}.${item.note ? ' ' + item.note : ''}${howMade(m, item)}${since(item)}`, item.name, null, env, fetchFn);
  const items = w.items.map((i) => (i.id === item.id ? { ...i, ...(model ? { model: asItIs(i, model), ...drawnNow(i) } : { staleTries: (i.staleTries || 0) + 1 }), modelRev: MODEL_VERSION, modelTries: triesOf(i) + (model ? 0 : 1) } : i));
  return { ...m, workshop: { ...w, items }, modelAt: now + (model ? 20_000 : 3 * 60_000) };
}

// a thing the frog invented on its own gets a design of simple shapes, like the objects on the bench
export { OWN_REV };
// how hand-made things really look, so they come out simple and believable rather than busy
const OWN_BRIEF = [
  'FOR THIS ONE (this overrides the part count above): keep it a believable object with ONE clear silhouette, 10 to 16 parts, shaped by hand. Use the extra parts for the small details that show it was made and used by hand: a thick rolled rim, a band or ridge pressed round the body, a worn or chipped lip, a slightly uneven second layer, a lashing of cord or a seam, pegs, a handle or a beater that fits. Every part must touch or sit on another part and belong to the object. Nothing floats, no stray sticks poking out, no cages, no legs or arms unless the name says so, and no flat stone disc under it unless it really is a stand.',
  'How hand-made things really look: a clay drum is a squat round barrel, about as wide as it is tall, with a flat round skin over the top a little wider than the barrel, a thin cord ring just under the edge of the skin, and one short stick lying beside it; nothing else. A clay bowl is a wide frustum, narrower at the bottom, with a thick rim. A rain-cup is a narrow tall frustum with a thick lip. A hollow or dish is a shallow bowl pressed into a low mound. A bench is a flat seat on two to four legs. A face is a rounded lump with two eyes, a nose and a mouth pressed in. A rattle is a small hollow ball on a short handle. A whistle or pipe is a short tube with a mouthpiece end and small holes. A lump of clay is just a lump.',
].join('\n');
export async function designOwnStep(m, now, env, fetchFn = fetch) {
  if (!hasModel(env) || now < (m.ownDesignAt || 0)) return m;
  const triesOf = (x) => (x.designRev === OWN_REV ? x.designTries || 0 : 0);
  const c = (m.creations || []).find((x) => x.kind === 'own' && !(drawnKind(x.name) && x.designOk) && !(x.designRev === OWN_REV && (x.designOk || triesOf(x) >= 3)));
  if (!c) return m;
  const allowed = madeFrom(c, materialsOf(m)).filter((k) => !isShell(c) || !['rawhide', 'leather', 'cord'].includes(k)); // a drum with no skin on it is a shell
  const system = DESIGN_SYSTEM + '\nIt was made by a small rain frog out of its own idea, so it can be odd and personal, but it should still look like what it is called.\n' + OWN_BRIEF + '\n' + materialRules(allowed);
  const model = await drawIt(system, `Design: ${isShell(c) ? `a hollow shell for ${c.name}, open at the top, with nothing over it` : c.name || 'a small made thing'}.${c.desc ? ` What it looks like: ${c.desc}` : ''}${howMade(m, c)}`, c.name, allowed, env, fetchFn);
  const mats = model ? [...new Set(model.parts.map((p) => p.mat).filter(Boolean))] : null;
  const creations = m.creations.map((x) => (x.id === c.id ? { ...x, ...(model ? { model, mats, designOk: true } : {}), designRev: OWN_REV, designTries: triesOf(x) + (model ? 0 : 1) } : x));
  return { ...m, creations, ownDesignAt: now + (model ? 15_000 : 3 * 60_000) };
}

// Things he has shaped with his hands, and things he has left lying about, get a look of their own too, so they can be seen on the island
// and not only read about. One at a time, once each, and never more than a dozen a day.
export async function handThingStep(m, now, env, fetchFn = fetch) {
  if (now < (m.handDesignAt || 0)) return m;
  const byHand = (i) => !i.art && !i.handDrawn && handParts(i.name, i.note, woodOf(i), i), old = [...(m.pack || []), ...(m.out || [])].find((i) => !i.was && byHand(i)); // something drawn badly before gets its proper look once
  const want = (i) => !i.art && !settled(i) && !known(i) && !(i.model && i.model.v === MODEL_VERSION) && (i.lookTries || 0) < 2;
  const it = old || (m.out || []).find(want) || (m.pack || []).find(want) || [...(m.pack || []), ...(m.out || [])].find((i) => !i.was && stale(i));
  if (!it) return m;
  const put = (patch) => { const f = (i) => (i.id === it.id ? { ...i, ...patch } : i); return { ...m, out: (m.out || []).map(f), pack: (m.pack || []).map(f) }; };
  const hand = stale(it) ? null : handParts(it.name, it.note, woodOf(it), it);
  if (hand) { const model = modelFromText(JSON.stringify({ parts: hand })); if (model) return { ...put({ model, handDrawn: true }), handDesignAt: now }; }
  const again = !stale(it) && drawnBefore(m, it, MODEL_VERSION); if (again) noteHabit(HEALTH, 'drawings used again', now); if (again) return { ...put({ model: again }), handDesignAt: now };
  if (!hasModel(env)) return m;
  const day = Math.floor(now / 86_400_000), used = m.handDesignDay === day ? m.handDesigns || 0 : 0;
  if (used >= 12) return m;
  const stuff = it.made ? stuffIn(m, it) : null, model = await drawIt(DESIGN_SYSTEM + '\nIt was found or shaped by hand by a small rain frog, with no tools to speak of. Draw exactly what the name and description say, no neater than that and with nothing added: if it is crude, uneven, marked or cracked, let that show. One clear shape, and the plain colours of the real material.' + `\n${stuff ? materialRules(stuff) : givenRules()}`, `Design: ${it.name}.${it.note ? ` ${it.note}` : ''} It is small enough to be held in his hands.${howMade(m, it)}${since(it)}`, it.name, stuff, env, fetchFn);
  return { ...put(model ? { model: asItIs(it, model), ...drawnNow(it) } : { lookTries: (it.lookTries || 0) + 1, staleTries: (it.staleTries || 0) + 1 }), handDesignAt: now + (model ? 20_000 : 5 * 60_000), handDesignDay: day, handDesigns: used + 1 };
}

// a structure he has started grows a few parts at a time, every few hours, until it is finished (one at a time)
export async function buildStep(m, now, env, fetchFn = fetch) {
  if (!hasModel(env)) return m;
  const c = (m.creations || []).find((x) => x.kind === 'build' && !x.done);
  if (!c || now < (c.nextAddAt || 0) || now < (c.at || 0)) return m;
  const stage = (c.stage || 0) + 1;
  const have = (c.model && c.model.parts) || [];
  const brief = (p) => `${p.shape} size ${p.size.map((v) => +v.toFixed(2)).join(',')} pos ${p.pos.map((v) => +v.toFixed(2)).join(',')}${p.rot.some((r) => r) ? ` rot ${p.rot.map((v) => +v.toFixed(2)).join(',')}` : ''} ${p.color}${p.glow ? ' glow' : ''}`;
  const user = `Structure: ${c.name || 'a small shelter'}.\nThis is stage ${stage} of ${BUILD_STAGES}.\nParts already built (${have.length}):\n${have.length ? have.map(brief).join('\n') : '(nothing yet)'}`;
  const allowed = madeFrom(c, materialsOf(m));
  const res = await ask(BUILD_SYSTEM + '\n' + materialRules(allowed) + drawBare(c), user, env, fetchFn, { design: true, job: 'building' });
  const add = res.text ? buildingPartsFromText(res.text, MAX_BUILD_PARTS - have.length, allowed) : null;
  const wait = Number(env.BUILD_EVERY_MIN) > 0 ? Number(env.BUILD_EVERY_MIN) * 60_000 : 3 * 3600_000;
  if (!add || !add.length) {
    const fails = (c.buildFails || 0) + 1;
    return { ...m, creations: m.creations.map((x) => (x.id === c.id ? { ...x, buildFails: fails, nextAddAt: now + (fails % 3 ? 10 * 60_000 : wait) } : x)) };
  }
  const done = stage >= BUILD_STAGES || have.length + add.length >= MAX_BUILD_PARTS;
  const next = { ...c, model: { v: MODEL_VERSION, parts: settleParts([...have, ...add]) }, mats: [...new Set([...have, ...add].map((p) => p.mat).filter(Boolean))], stage, buildFails: 0, nextAddAt: now + wait, done: done || undefined, finishedAt: done ? now : undefined };
  const label = done ? `finished building ${c.name || 'the structure'}` : `added to ${c.name || 'the structure'} (${stage} of ${BUILD_STAGES})`;
  return addEvent({ ...m, creations: m.creations.map((x) => (x.id === c.id ? next : x)) }, { t: now, kind: 'make', label, text: null });
}

// ---------- things people leave for it ----------
// an item for his pack: not for the bench, but a real thing to use out on the island (seeds to plant, a tool, a gift)
// ---------- following a programme ----------
// For as long as he sits at the radio he hears it, minute after minute. Each stretch is listened to away from his other thoughts (so nothing
// has to wait for it), then written down as the next part of what he is following. When he gets up he looks back over the whole of it.
export const FOLLOW_EVERY_MS = 50_000;
export function followWant(sim, m, now) {
  const at = doSeg(sim, 'listen'), r = m.radio;
  if (!at || !r || now < at.seg.start || now >= at.seg.end || !r.now || !r.now.stream || r.now.actStart !== at.act.start) return null;
  const f = r.follow && r.follow.stream === r.now.stream && now - (r.follow.last || r.follow.start) < 12 * 60_000 ? r.follow : null;
  if (f && now - (f.last || 0) < FOLLOW_EVERY_MS) return null;
  const day = Math.floor(now / 86400000);
  if (r.hearDay === day && (r.hears || 0) >= HEAR_PER_DAY) return null;
  return { stream: r.now.stream, station: (r.now.station && r.now.station.name) || r.now.title || 'the radio', after: f ? f.piece || null : null, soFar: f && f.notes.length ? f.notes.slice(-7).map((n) => n.text).join(' ').slice(-1800) : r.now.heard || '' };
}
// the radio is on and he is busy near it: he does not follow it, but bits of it reach him all the same
export const OVERHEAR_EVERY_MS = 4 * 60_000, OVERHEAR_CAP = Math.round(HEAR_PER_DAY * 0.75);
export function overhearWant(sim, m, now) {
  const r = m.radio, h = r && r.house, name = h && ((h.station && h.station.name) || h.title); if (!r || !h || !h.stream || !(r.keep && r.keep.until > now) || doSeg(sim, 'listen') || ((r.shut || {})[name] || 0) > now || now - (r.overAt || 0) < OVERHEAR_EVERY_MS) return null;
  if (r.hearDay === Math.floor(now / 86400000) && (r.hears || 0) >= OVERHEAR_CAP) return null; // what is left is for when he really sits down to it
  const p = life.pose(sim, now), P = life.PLACES.radio; if (p.sleeping || ['sleep', 'nap', 'walk', 'swim', 'soak', 'catch'].includes(p.mode) || Math.hypot(p.x - P.x, p.z - P.z) > 9) return null;
  return { over: true, stream: h.stream, station: name || 'the radio', soFar: '', doing: p.label };
}
export function overhearNote(m, w, got, now) {
  const r = m.radio; if (!r) return m; const day = Math.floor(now / 86400000), base = { ...r, overAt: now, hearDay: day, hears: (r.hearDay === day ? r.hears || 0 : 0) + 1 }, text = got && got.text;
  if (!text) return { ...m, radio: base }; if (SHUT.test(text)) return { ...m, radio: { ...base, shut: { ...(r.shut || {}), [w.station]: now + 2 * 3600_000 } } };
  const out = { ...m, radio: { ...base, bits: [...(r.bits || []), { at: now, station: w.station, text: mind.clip(text, 420) }].slice(-10) } };
  return now - (r.bitToldAt || 0) < 25 * 60_000 ? out : addEvent({ ...out, radio: { ...out.radio, bitToldAt: now } }, { t: now, kind: 'radio', label: `half heard ${w.station} while he was busy`, text: mind.clip(text, 420) });
}
export async function followHear(w, env, fetchFn = fetch) { return hearClip({ stream: w.stream }, env, fetchFn, 45_000, { soFar: w.soFar, after: w.after, pieces: w.over ? 6 : 10 }); }
export function followNote(m, w, got, now) {
  const r = m.radio; if (!r) return m;
  const day = Math.floor(now / 86400000), old = r.follow && r.follow.stream === w.stream && now - (r.follow.last || r.follow.start) < 12 * 60_000 ? r.follow : { stream: w.stream, station: w.station, start: now, notes: [] };
  if (got && SHUT.test(got.text || '')) return { ...m, leaveRadio: now, radio: { ...r, shut: { ...(r.shut || {}), [w.station]: now + 2 * 3600_000 }, follow: { ...old, last: now, done: old.notes.length < 2 } } };
  const notes = got && got.text ? [...old.notes, { at: now, text: got.text }].slice(-60) : old.notes;
  return { ...m, radio: { ...r, hearDay: day, hears: (r.hearDay === day ? r.hears || 0 : 0) + 1, follow: { ...old, notes, last: now, piece: (got && got.last) || old.piece || null } } };
}
// he has got up (or the time is up): what it all came to, what he makes of it, and whether he wants to go on
export async function followEnd(sim, m, now, env, fetchFn = fetch) {
  const f = m.radio && m.radio.follow, at = doSeg(sim, 'listen');
  if (!f || f.done || !f.notes.length || !hasModel(env)) return { sim, m };
  const nearEnd = at && m.radio.now && m.radio.now.actStart === at.act.start && at.seg.end - now < 75_000;
  if (at && !nearEnd && now - f.last < 5 * 60_000) return { sim, m };
  if (now < (f.tryAt || 0)) return { sim, m };
  const minutes = Math.max(1, Math.round((f.last - f.start) / 60_000) + 1), stays = f.stays || 0;
  const res = await ask(['You are a small rain frog who has been sitting by the radio in your workshop, listening. You look back over what you followed.', mind.NAIVE,
    'Reply in exactly this form:', 'WHOLE: <two to four plain sentences: what it was about from beginning to end, or how the music went, as you understood it>', 'MINE: <one or two sentences, first person: what you make of it, what puzzled you, or what it gives you an idea for>', 'KEEP: <up to four separate things out of it that are worth remembering, with | between them: something you did not know, a word and what it seems to mean, how something is done, what somebody did and what came of it, a sound you would know again. Particular things, not that it was nice. Or none>', 'WONDER: <one thing it makes you want to find out, or try, in your own words, or none>', 'STAY: <yes if you want to keep listening to the rest now, or no>'].join('\n'),
  `You listened to ${f.station} for about ${minutes} minutes. What you heard, in order:\n${f.notes.map((n) => `- ${n.text}`).join('\n')}`, env, fetchFn, { job: 'radio end' });
  const line = (k) => { const x = String((res && res.text) || '').match(new RegExp(`^\\s*${k}\\s*:\\s*(.+)$`, 'im')); return x ? x[1].trim() : ''; };
  const whole = mind.clip(line('WHOLE'), 700), mine = mind.clip(line('MINE'), 400);
  if (!whole) return { sim, m: { ...m, radio: { ...m.radio, follow: { ...f, tryAt: now + 4 * 60_000 } } } };
  const kept = line('KEEP').split('|').map((x) => mind.clip(x.trim(), 220)).filter((x) => x.length > 8 && !mind.isEmptyAnswer(x)).slice(0, 4), w0 = mind.clip(line('WONDER'), 220), wonder = w0 && !mind.isEmptyAnswer(w0) ? w0 : null;
  const stay = /^yes/i.test(line('STAY')) && at && stays < 3 && minutes + satBy({ radio: { programmes: (m.radio.programmes || []).filter((p) => !(stays && p.station === f.station && now - p.at < 40 * 60_000)) } }, now) < 60; // up to about an hour and a half at one sitting
  const programme = { at: now, station: f.station, minutes, text: whole, mine, ...(kept.length ? { kept } : {}), ...(wonder ? { wonder } : {}) };
  const programmes = [...(m.radio.programmes || []).filter((p) => !(stays && p.station === f.station && now - p.at < 40 * 60_000)), programme].slice(-10);
  let out = { ...m, radio: { ...m.radio, programmes, follow: stay ? { ...f, stays: stays + 1, tryAt: now + 3 * 60_000 } : { ...f, done: true } }, lessons: [whole, ...kept].reduce((L, x) => addLesson(L, { at: now, by: 'radio', text: `${f.station}: ${x}` }), m.lessons) };
  out = addEvent(out, { t: now, kind: 'radio', label: `listened to ${f.station} for ${minutes} minutes: ${whole}`, text: [mine, kept.length ? `Kept: ${kept.join(' / ')}` : '', wonder ? `Wants to know: ${wonder}` : ''].filter(Boolean).join(' ') || null });
  out = practiseOn(out, learnedFrom(sim, out, `${whole} ${mine}`), 3);
  return { sim: stay ? { ...sim, cooldowns: { ...(sim.cooldowns || {}), 'radio:listen': 0 }, queue: [{ a: 'use', place: 'radio' }, ...(sim.queue || [])].slice(0, 8), radioStay: f.stream } : sim, m: out };
}

export const MAX_PACK = 8;
export function packItem(m, name, note, now) {
  const nm = atWord(name, 60);
  const nt = whole(note, 700);
  if (!nm) return { error: 'Say what it is.' };
  const pack = m.pack || [];
  if (pack.length >= roomOf({ pack })) return { error: 'His pack is full for now. Give him a little while to use what is in it.' };
  const item = { id: `p${(m.packNext || 1)}`, name: nm, note: nt, at: now, uses: 0 };
  const words = nm.toLowerCase().split(/\W+/).filter((x) => x.length >= 4);
  const wishes = (m.wishes || []).filter((x) => !words.some((w) => x.name.toLowerCase().includes(w)));
  return { m: addEvent({ ...m, wishes, pack: [...pack, item], packNext: (m.packNext || 1) + 1 }, { t: now, kind: 'workshop', label: `someone left ${nm} in your pack`, text: null }), item };
}
export function offerItem(m, name, note, now, dest = 'bench') {
  // a full pack does not turn a gift away: it goes on the offer table instead, where he finds it
  if (dest === 'pack') { const r = packItem(m, name, note, now); if (!r.error || !/pack is full/.test(r.error)) return r; }
  const w = m.workshop || emptyWorkshop(m.started || 0);
  const r = addOffer(w, name, note, now);
  if (r.error) return r;
  // once something he wished for is left, the wish is met
  const words = String(name).toLowerCase().split(/\W+/).filter((x) => x.length >= 4);
  const wishes = (m.wishes || []).filter((x) => !words.some((w) => x.name.toLowerCase().includes(w)));
  return { m: addEvent({ ...m, wishes, workshop: r.w }, { t: now, kind: 'workshop', label: `someone left ${r.item.name} on the offer table`, text: null }), item: r.item };
}

// ---------- the bench ----------
// what the sky is doing, so that nothing he does at the bench lets him hear or feel rain that is not falling
export function skyNow(w) {
  if (!w || !w.kind) return '';
  if (['drizzle', 'rain', 'storm'].includes(w.kind)) return `Outside right now: ${life.weatherSentence(w)}.`;
  return `Outside right now: ${life.weatherSentence(w)}. No rain is falling, so in what you say happens now, no drops land on anything and nothing sounds of rain. You may wonder how it will be when it does rain, but you have not heard it yet.`;
}

// what he was thinking when he came, so that what he does at the bench goes on from it and does not come out of nowhere
export const onHisMind = (m, now) => { const th = (m.thoughts || []).at(-1); return th && th.text && now - (th.at || 0) < 2 * 3600_000 ? `What you were thinking as you came here: "${mind.clip(String(th.text), 500)}"` : ''; };
// Small choices that need no thinking over: when everything on the bench has been gone over already and none of it is on his mind, he puts the oldest of it on a shelf, or leaves the bench as it is.
// Anything he has not yet had in his hands there, or has in mind, or was given by Quill, he still thinks about. plain: today's allowance for the bench is spent, and he thinks about none of it
const GONE_OVER = 2;
export function benchByRule(sim, m, w, now, plain = false) {
  const on = w.items.filter((i) => i.where === 'bench' && !i.button), cue = cueOf(sim, { ...m, pack: [] }, openOnes(m).map((p) => `${p.name} ${p.why || ''}`));
  const settled = (i) => ((i.looked || 0) + (i.used || 0) >= GONE_OVER || i.mended) && i.from !== 'quill' && !i.dear && ![...stems(i.name)].some((x) => cue.has(x));
  if (on.every(settled)) return { action: 'collect', item: on.sort((a, b) => (a.at || 0) - (b.at || 0))[0].id, with: '', result: '', names: [], thought: '' };
  return plain ? { action: 'nothing', names: [], result: '', thought: '' } : null;
}
// Older shrine decisions could place ordinary objects in a special pocket,
// which was intended only for the sound button. Move them into real pack slots
// when there is room, without duplicating them or changing their material.
export function pocketToPack(m) {
  const w=m.workshop; if(!w) return m; let pack=[...(m.pack||[])], n=m.packNext||1; const moved=new Set();
  for(const i of w.items||[]) { if(i.where!=='carried'||i.button||pack.length>=roomOf({...m,pack})) continue; const {where,looked,ignored,visits,...it}=i; pack.push({...it,id:'p'+n++});moved.add(i.id); }
  return moved.size?{...m,pack,packNext:n,workshop:{...w,items:w.items.filter(i=>!moved.has(i.id))}}:m;
}
export async function workshopStep(sim, m, now, env, fetchFn = fetch, plain = false) {
  m=pocketToPack(m);
  if (m.workshop && !m.workshop.buttonMade) m = { ...m, workshop: withButton(m.workshop, now) }; // the rain frog sound button, left at the shrine once
  const at = doSeg(sim, 'workbench');
  if (!at || now < at.seg.start) return m;
  const mine = m.workshopNow && m.workshopNow.actStart === at.act.start ? m.workshopNow : null;
  if (mine && (mine.done || (mine.tries || 0) >= 2 || now < (mine.tryAt || 0))) return m;
  let w = m.workshop || emptyWorkshop(m.started || 0);
  const b = benchPrompt(w);
  b.offered = [];
  if (!b.bench.length) return addEvent({ ...m, workshop: w, workshopNow: { actStart: at.act.start, done: true } }, { t: now, kind: 'workshop', label: 'tidied the bench, with nothing new to work on', text: null });
  const rule = benchByRule(sim, m, w, now, plain); if (!hasModel(env) && !rule) return m;
  const sk = skillsOf(sim, m).slice(0, 5).map((k) => `${k.name} (${life.skillWord(k.level)})`);
  const system = [
    'You are a small rain frog at your workbench in a little workshop. You do not have to do anything with the things here. You decide.',
    mind.NAIVE,
    'For ONE thing, choose one of: investigate, take apart, repair, modify, combine (needs a second thing), use (only for something that leaves marks, such as paints or a pencil: what you paint or draw with it; the thing is kept), set out (carry the thing itself outside and leave it by the workshop; it stays just what it is), nothing (leave the bench as it is), collect (keep it on a shelf), give away, ignore. For a thing someone has offered you that is not yours yet: accept, decline, or ignore.',
    'What is on your mind comes first. If nothing here has to do with it, and nothing here draws you, choose nothing: that is quite all right, and better than doing something for the sake of it.',
    'Never invent facts about the real world. Make small, believable, slightly wondrous discoveries about the object itself. Plain words, first person.',
    'Only what is on the bench is there. When you combine, only those two things go into it, so nothing gets tied or stuck unless one of the two can do that. The new name and what you tell are about those two things. Nothing here is alight unless it says so.',
    'Reply in exactly this form, nothing else:',
    'ACTION: <one choice>',
    'ITEM: <the id in square brackets>',
    'WITH: <a second id, only for combine>',
    'NEW: <for take apart: up to 3 parts, separated by ;  for repair, modify or combine: the name of what it becomes;  for use: what you make with it, in a few plain words>',
    'RESULT: <one or two short plain sentences: what you did with your hands and what really happened, so that somebody who was not there could picture it. No likenesses and no riddles>',
    'THOUGHT: <one short sentence about how it felt>',
  ].join('\n');
  const user = [
    m.name ? `Your name is ${m.name}.` : '',
    sk.length ? `What you are interested in: ${sk.join(', ')}.` : '',
    onHisMind(m, now),
    b.offered.length ? `Left for you by a visitor (yours only if you accept):\n${b.offered.join('\n')}` : '',
    b.bench.length ? `On the bench:\n${b.bench.join('\n')}` : '',
    b.shelf.length ? `Already kept on your shelves: ${b.shelf.join(', ')}.` : '',
    skyNow(sim.weather || m.weather),
    mine && mine.said ? `Just now it came to nothing: ${mine.said}.` : '',
    'What do you do?',
  ].filter(Boolean).join('\n');
  const res = rule ? null : await ask(system, user, env, fetchFn, { job: 'bench', effort: 'low' }); if (rule) noteHabit(HEALTH, 'the bench by habit', now);
  const tries = (mine ? mine.tries || 0 : 0) + 1;
  const retry = { ...m, workshop: w, workshopNow: { actStart: at.act.start, tries, tryAt: now + 5 * 60_000 } };
  if (!rule && !res.text) return retry;
  const d = rule || parseDecision(res.text);
  // he had a look and left it all alone. Nothing happened, so nothing is told
  if (d.action === 'nothing') return { ...m, workshop: w, workshopNow: { actStart: at.act.start, done: true } };
  const r = applyDecision(w, d, now);
  if (r.error) return { ...retry, workshopNow: { ...retry.workshopNow, said: r.error } };
  if (r.setOut) { const o = layOut({ ...m, workshop: r.w }, r.setOut, now); if (!o) return { ...m, workshop: w, workshopNow: { actStart: at.act.start, done: true } };
    return addEvent({ ...o, workshopNow: { actStart: at.act.start, done: true } }, { t: now, kind: 'workshop', label: r.sentence.charAt(0).toUpperCase() + r.sentence.slice(1), text: d.thought || null }); }
  let creations = m.creations || [];
  if (r.made) {
    const spot = placeCreation(sim, m, { kind: 'own', where: 'workshop', name: r.made.length > 40 ? r.made.slice(0, 41).replace(/\s+\S*$/, '') : r.made }, now, null, { force: true, of: (w.items.find((i) => i.id === d.item) || {}).name });
    const it = w.items.find((i) => i.id === d.item) || { name: 'it' };
    // it did not come to anything, so nothing is told as if it had
    if (!spot.creation) return addEvent({ ...m, workshopNow: { actStart: at.act.start, done: true } }, { t: now, kind: 'workshop', label: `Meant to use ${it.name} to make ${r.made}, but it came to nothing`, text: null });
    creations = [...creations, { ...spot.creation, from: d.item }];
    // a thing made out of the thing itself, a loop out of the wire: the wire is in the loop now, and no longer on the bench
    if (madeOfItself(it, r.made)) r.w = { ...r.w, items: r.w.items.filter((i) => i.id !== it.id) };
  }
  let out = addEvent({ ...m, creations, workshop: r.w, workshopNow: { actStart: at.act.start, done: true } }, { t: now, kind: 'workshop', label: r.sentence.charAt(0).toUpperCase() + r.sentence.slice(1), text: d.thought || null });
  out = practiseOn(out, learnedFrom(sim, out, `${d.names.join(' ')} ${d.result} ${(w.items.find((i) => i.id === d.item) || {}).name || ''}`), 2);
  return out;
}

// ---------- the offering shrine ----------
// What people leave appears at the shrine. He walks over, looks, and decides for one thing at a time: take it to the workshop, keep it in
// his pack, plant it, use it to make something, or leave it for now.
// what is picked up is the same thing it was: its shape, its make and its state come with it
const same = (it) => Object.fromEntries(['model', 'traits', 'fired', 'crop', 'fruit', 'fibre', 'wood', 'wet', 'marks', 'salt', 'salted', 'cooked', 'smoked', 'tar', 'tarred', 'painted', 'pig', 'pigLeft', 'putty', 'slaked', 'potash', 'burnt', 'dryAt', 'dampH', 'holds', 'lid', 'gnawed', 'fungus', 'magic', 'brew', 'sea', 'art', 'made', 'knot', 'base', 'done', 'src', 'seen', 'parts', 'why', 'caught', 'neck', 'bait', 'n', 'lots', 'woods', 'loose', 'from', 'wv', ...(it.craftShared ? ['craftShared','cut','strikes','worn','chips','left','of','kind'] : [])].filter((k) => it[k] !== undefined && it[k] !== null).map((k) => [k, it[k]]));
const LOG = /\blogs?\b/i;
export async function shrineStep(sim, m, now, env, fetchFn = fetch) {
  const at = doSeg(sim, 'offerings');
  if (!at || now < at.seg.start) return m;
  const mine = m.shrineNow && m.shrineNow.actStart === at.act.start ? m.shrineNow : null;
  if (mine && (mine.done || (mine.tries || 0) >= 2 || now < (mine.tryAt || 0))) return m;
  let w = m.workshop || emptyWorkshop(m.started || 0);
  let there = w.items.filter((i) => i.where === 'offered');
  if (!there.length) return addEvent({ ...m, shrineNow: { actStart: at.act.start, done: true } }, { t: now, kind: 'workshop', label: 'looked over the shrine, and nothing new had been left', text: null });
  // a frog picks things up: raw things (seeds, fibres, stones, clay, plants) go straight into his pack, and anything he has now seen twice does too.
  // What to do with them is for later, with them in his hands.
  {
    const grab = there.filter((i) => !i.button && (RAW_THINGS.test(`${i.name} ${i.note || ''}`) || (i.visits || 0) >= 1));
    // what he came for goes first; and with a full pack, that one thing goes home in his arms ("arms", see roomOf). On 30 December he went three times for an oak log and came back without it
    const last = (m.thoughts || []).at(-1), wants = last && now - last.at < 45 * 60_000 ? namedFully(`${last.text || ''} ${(last.plan || []).join('. ')}`, grab) : []; grab.sort((a, b) => (wants.includes(b) ? 1 : 0) - (wants.includes(a) ? 1 : 0) || (LOG.test(b.name) ? 1 : 0) - (LOG.test(a.name) ? 1 : 0));
    let pack = m.pack || [], packNext = m.packNext || 1, items = w.items, taken = [], armful = null;
    for (const it of grab) {
      const full = pack.length >= roomOf({ pack }); if (full && (armful || !wants.includes(it) || pack.some((i) => i.arms))) break; if (full) armful = it;
      pack = [...pack, { ...same(it), ...(full ? { arms: true } : {}), id: `p${packNext++}`, name: it.name, note: it.note || '', at: now, uses: it.craftShared ? it.uses || 0 : 0 }];
      items = items.filter((x) => x.id !== it.id); taken.push(it.name);
    }
    items = items.map((x) => (x.where === 'offered' ? { ...x, visits: (x.visits || 0) + 1 } : x));
    if (taken.length) {
      const left = items.filter((i) => i.where === 'offered');
      const m2 = addEvent({ ...m, pack, packNext, workshop: { ...w, items }, ...(left.length ? {} : { shrineNow: { actStart: at.act.start, done: true } }) }, { t: now, kind: 'workshop', label: `picked up ${taken.join(', ')} at the shrine and ${armful && taken.length === 1 ? 'took it in his arms, because his pack is full' : `put ${taken.length > 1 ? 'them' : 'it'} in the pack${armful ? `, and has the last in his arms` : ''}`}`, text: null });
      if (!left.length) return m2;
      m = m2; there = left; w = { ...w, items };
    } else if (grab.length && pack.length >= roomOf({ pack })) {
      // nothing could be picked up because his pack is full: say so, so he can see why
      return addEvent({ ...m, workshop: { ...w, items }, shrineNow: { actStart: at.act.start, done: true } }, { t: now, kind: 'workshop', label: `looked over ${grab.slice(0, 3).map((i) => i.name).join(', ')} at the shrine, but my pack is full, so ${grab.length > 1 ? 'they stay' : 'it stays'} there until I make room`, text: null });
    } else if (items !== w.items) { w = { ...w, items }; m = { ...m, workshop: w }; }
  }
  if (!hasModel(env)) return m;
  const system = [
    'You are a small rain frog at a little stone shrine where things appear that someone has left for you. You do not have to take anything. You decide.',
    mind.NAIVE,
    'For ONE thing, choose one of: workshop (pick it up to take to your workshop bench later; you are at the shrine now, not at the workshop), keep (put it in your pack to use later), plant (put seeds or a cutting into the ground out on the island), use (use it to make something new, set out on the island), leave (leave it on the shrine for now).',
    'Keeping a thing costs nothing, and holding it is how you find out what it can do. If you are not sure what you would do with it, that is a reason to keep it, not to leave it.',
    'Never invent facts about the real world. Plain words, first person. Reply in exactly this form, nothing else:',
    'ACTION: <one choice>', 'ITEM: <the id in square brackets>', 'NEW: <for plant or use: what grows or what you make, in a few plain words>', 'RESULT: <one or two sentences: what you noticed and did just now, here at the shrine. Do not say you have already reached another place>', 'THOUGHT: <one sentence about how it felt>',
  ].join('\n');
  const sk = skillsOf(sim, m).slice(0, 5).map((k) => `${k.name} (${life.skillWord(k.level)})`);
  const user = [m.name ? `Your name is ${m.name}.` : '', sk.length ? `What you are interested in: ${sk.join(', ')}.` : '', `Left at the shrine:\n${there.map((i) => `[${i.id}] ${i.name}${i.note ? ` (${i.note})` : ''}`).join('\n')}`, 'What do you do?'].filter(Boolean).join('\n');
  const res = await ask(system, user, env, fetchFn, { job: 'shrine', effort: 'low' });
  const tries = (mine ? mine.tries || 0 : 0) + 1;
  const retry = { ...m, shrineNow: { actStart: at.act.start, tries, tryAt: now + 5 * 60_000 } };
  if (!res.text) return retry;
  const t = String(res.text);
  const line = (k) => { const x = t.match(new RegExp(`^\\s*${k}\\s*:\\s*(.+)$`, 'im')); return x ? x[1].trim() : ''; };
  let act = line('ACTION').toLowerCase().replace(/[^a-z ]/g, '').trim();
  const it = there.find((i) => i.id === line('ITEM').replace(/[^a-z0-9]/gi, '').toLowerCase());
  if (it && it.button) act = act.startsWith('workshop') || act.startsWith('keep') ? 'carry' : 'leave'; // the button is only ever picked up (it lives in his pocket); never planted, packed or used up here
  if (act === 'carry' && it && !it.button) act = 'keep';
  if (it && keepsake(it) && !act.startsWith('workshop') && !act.startsWith('keep')) act = 'leave';
  const nm = line('NEW').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  const thought = line('THOUGHT').slice(0, 2000), result = line('RESULT').slice(0, 2000);
  if (!it) return retry;
  let items = w.items, pack = m.pack || [], creations = m.creations || [], wishes = m.wishes || [], sentence = null, packNext = m.packNext || 1;
  const gone = () => { items = items.filter((i) => i.id !== it.id); };
  const toPack = () => { if (pack.length < roomOf({ pack })) { pack = [...pack, { ...same(it), id: `p${packNext++}`, name: it.name, note: it.note || '', at: now, uses: it.craftShared ? it.uses || 0 : 0 }]; return true; } return false; };
  const words = it.name.toLowerCase().split(/\W+/).filter((x) => x.length >= 4);
  wishes = wishes.filter((x) => !words.some((wd) => x.name.toLowerCase().includes(wd)));
  if (act === 'carry') { items = items.map((i) => (i.id === it.id ? { ...i, where: 'carried' } : i)); sentence = `picked up ${it.name} at the shrine and put it in a pocket to keep with me`; }
  else if (act.startsWith('workshop')) { items = items.map((i) => (i.id === it.id ? { ...i, where: 'bench' } : i)); sentence = `picked up ${it.name} at the shrine to take to the workshop bench`; }
  else if (act.startsWith('keep')) { if (!toPack()) return retry; gone(); sentence = `took ${it.name} from the shrine and kept it in the pack`; }
  else if (act.startsWith('plant') || act.startsWith('use')) {
    const seedy = plantable(it);
    const planting = act.startsWith('plant') && seedy;
    const spot = placeCreation(sim, { ...m, creations }, { kind: planting ? 'plant' : 'own', where: 'shrine', name: nm || (planting ? 'something from the seeds' : it.name) }, now, null, { force: true });
    if (spot.error) return retry;
    creations = [...creations, { ...spot.creation, from: it.id, ...(planting ? plantedAs(it) : {}) }];
    if (planting || /seed|berry|nut|bulb|grain|food|spore/i.test(it.name)) gone(); else { if (toPack()) gone(); }
    sentence = `${planting ? 'planted' : 'used'} ${it.name}${nm ? ` to make ${nm}` : ''}`;
  } else { items = items.map((i) => (i.id === it.id ? { ...i, ignored: (i.ignored || 0) + 1 } : i)); if ((it.ignored || 0) + 1 >= 5 && !it.button && !keepsake(it)) gone(); sentence = `left ${it.name} on the shrine for now`; }
  const label = sentence.charAt(0).toUpperCase() + sentence.slice(1) + (result ? `. ${result}` : '');
  return addEvent({ ...m, creations, pack, packNext, wishes, workshop: { ...w, items, history: [...w.history, { at: now, action: act, item: it.name, text: sentence }].slice(-25) }, shrineNow: { actStart: at.act.start, done: true } }, { t: now, kind: 'workshop', label, text: thought || null });
}

// ---------- the radio ----------
// his turn of the dial: a few real stations he passes over, each with its frequency, and he stops on one
const wantingText = (m) => [...(m.fileWants || []), ...(m.fileInterests || []).filter((i) => !i.faded).map((i) => i.why || '')].join('. ');
// what he was thinking about the radio when he set off for it, if he was
export const radioThought = (m, now) => { const t = (m.thoughts || []).at(-1); return t && now - t.at < 2 * 3600_000 ? String(t.text || '').split(/(?<=[.!?])\s+/).filter((s) => /\b(radio|dial|station|tun(?:e|ing)|LW|MW|FM|SW|hiss|static)\b|\b(?:long|medium|short) ?wave\b/.test(s)).join(' ').slice(0, 300) : ''; };
async function tuneStep(sim, radio0, now, env, rnd, fetchFn, o, notes = [], wanting = '', intent = '') {
  let radio = radio0; const level = radioLevel(radio.listens);
  const found = level >= 4 ? radio.found || [] : [];
  // now and then something he has never met is on the dial as he turns it: up to four in an hour, and each keeps its place from then on
  let fresh = [], ready = new Map();
  if (o.discoverFn !== false) {
    const bands = ['music', 'history', 'nature', ...found.filter((b) => BANDS[b] && BANDS[b].far)].map((band) => ({ band, w: 2 + Math.min(6, (radio.counts || {})[band] || 0) }));
    try { ({ radio, fresh, real: ready } = await (o.discoverFn || discover)(radio, now, rnd, fetchFn, { bands, far: level >= 4 })); } catch (e) { /* the directory is down: what he knows is still there */ }
  }
  const known = discoveriesOf(radio), bandAt = (s) => s.band || bandOfStation(s.name), spot = (w, f) => stationAtDial(w, f, known), miss = (r = radio) => ({ radio: r, station: null });
  // every mark on the radio is his to use from the start. What a better aerial brings in is the stations from a long way off
  const reach = (s) => { const b = bandAt(s); return BANDS[b] && (!BANDS[b].far || level >= 4 || found.includes(b) || s.wave === 'MW'); };
  const heard = new Set(Object.keys(tunedTo(radio))), lately = new Set((radio.log || []).map((e) => e.station).filter(Boolean)), recent = new Set(recentStations(radio, now));
  const pool = [...STATIONS, ...known.filter((s) => !resting(s, now) && !fresh.includes(s))].filter(reach).filter((s) => !recent.has(s.name));
  const bag = [...pool].map((s) => [rnd(), s]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  // frequencies people have told him about lately are on the dial for him whether or not he has found that part of it
  const told = [];
  for (const g of notes) for (const f of frequenciesIn(g.text)) { const s = spot(f.wave, f.freq); told.push({ ...f, station: s }); }
  const toldStations = told.filter((x) => x.station).map((x) => x.station);
  // and the ones he has been wanting to find himself: a hand on the dial can always go back to a number he remembers
  const wanted = spotsWanted(wanting).map((f) => spot(f.wave, f.freq)).filter((x) => x && !lately.has(x.name)).slice(0, 2);
  // he can click the switch round to any of the four marks and turn the dial there. If he has said which one he means to try, he turns it there and nowhere else.
  // Medium and short wave come in from much further off after dark, as they really do
  const dark = ['evening', 'night'].includes(period(now)), aim = marksIn(intent), last = (radio.log || []).filter((e) => e.wave).at(-1), on = (last && last.wave) || 'FM';
  const each = aim.length ? Object.fromEntries(aim.map((w) => [w, Math.ceil(6 / aim.length)])) : { LW: 1, MW: dark ? 3 : 2, FM: 3, SW: dark ? 3 : 2 };
  const passed = Object.entries(each).flatMap(([w, n]) => bag.filter((s) => s.wave === w).slice(0, n));
  const beeps = (aim.includes('SW') || !aim.length) && level >= 2 && rnd() < (dark ? 0.35 : 0.15) ? [{ name: 'signal', signal: true, wave: 'SW', freq: Math.round((6.35 + Math.floor(rnd() * 40) * 0.35) * 100) / 100 }] : []; // somebody sending numbers or beeps, which is where they are to be found
  // one he has gone back to before is often somewhere under his hand, a better-liked one more often
  const liked = pool.filter((s) => (!aim.length || aim.includes(s.wave)) && timesHeard(radio, s.name) >= 2).map((s) => [rnd() / Math.min(8, timesHeard(radio, s.name)), s]).sort((a, b) => a[0] - b[0]).slice(0, rnd() < 0.7 ? 1 : 0).map((x) => x[1]);
  const newOnes = fresh.filter((s) => !aim.length || aim.includes(s.wave));
  const scan = [...new Map([...wanted, ...toldStations, ...newOnes, ...liked, ...beeps, ...passed].map((s) => [s.name, s])).values()].slice(0, 18).sort((a, b) => (a.wave === b.wave ? a.freq - b.freq : a.wave < b.wave ? -1 : 1));
  if (scan.length < 2) return miss();
  const system = ['You are a small rain frog turning the dial of an old radio in your workshop. It has a switch with four marks, LW, MW, FM and SW, and the dial finds different stations at each. Between stations there is only static. You pass over a few real stations, and you stop on one.',
    mind.NAIVE, 'Reply with exactly one line, nothing else: TUNE: <the frequency exactly as written, with its unit>'].join('\n');
  const user = `The switch is on ${on}, where it was left. You turn it round and pass over these:\n${scan.map((s) => `- ${dialText(s.wave, s.freq)}: ${s.signal ? 'no name, only beeps or a flat voice, over and over' : s.name}${s.country ? `, from ${s.country}` : ''}${s.genre ? ` (${s.genre})` : ''}${heard.has(s.name) ? ' (you have heard this before)' : ''}${wanted.includes(s) ? ' (the number you have been wanting to hear)' : toldStations.includes(s) ? ' (someone told you about this one)' : ''}`).join('\n')}${told.length ? `\nSomeone told you about ${told.map((x) => dialText(x.wave, x.freq)).join(' and ')}, so you could go straight there.` : ''}${intent ? `\nWhat was on your mind as you came over: ${intent}` : ''}\nWhere do you stop?`;
  const res = await (o.tuneFn || ask)(system, user, env, fetchFn);
  const m1 = String(res && res.text || '').match(/TUNE\s*:\s*([\d.]+)\s*(kHz|MHz)?/i);
  if (!m1) return miss();
  const f = Number(m1[1]);
  const w1 = unitWave(f, m1[2] || (f < 300 ? 'kHz' : f < 2000 ? 'kHz' : 'MHz'));
  const near = (list) => [...list].sort((a, b) => Math.abs(a.freq - f) - Math.abs(b.freq - f))[0]; // the nearest, now that stations can sit close together
  const station = near(scan.filter((s) => (!w1 || s.wave === w1) && Math.abs(s.freq - f) <= (WAVES[s.wave].lock))) || near(scan.filter((s) => Math.abs(s.freq - f) < 0.06));
  if (!station) return miss();
  if (station.signal) return { radio, station, real: null, band: 'signal' };
  let real = ready.get(station.name) || (station.ukOnly ? { ...station, nowPlaying: null } : await probeAny(station, fetchFn)); // or the same from another address, when that one will not answer
  radio = noteAnswer(radio, station, !!real, now);
  if (!real) return miss();
  return { radio, station, real, band: bandAt(station) };
}

const NOW_PLAYING_EVERY_MS = 60_000;
export async function radioStep(sim, m, now, env, o = {}) {
  const rnd = o.rnd || Math.random, browseFn = o.browseFn || mind.browse, fetchFn = o.fetchFn || fetch;
  let radio = m.radio || emptyRadio();
  const level0 = radioLevel(radio.listens);
  // once a day, with a programme of its own on, it writes tomorrow's show
  const day = Math.floor(now / 86400000);
  if (level0 >= 7 && hasModel(env) && (!radio.programme || radio.programme.day !== day) && now >= (radio.programmeTryAt || 0) && (radio.log || []).length >= 3) {
    const recent = radio.log.slice(-8).map((e) => `${BANDS[e.band].name}: ${e.title || e.topic}`).join('; ');
    const res = await ask('You are a small rain frog who runs a little radio show for visitors. Write the show: a short title on the first line, then two or three sentences of what you will play or say, in your own plain words. No quotes.', `Things you have listened to lately: ${recent}.${m.name ? ` Your name is ${m.name}.` : ''}`, env, fetchFn, { job: 'radio show', effort: 'low' });
    const lines = String(res.text || '').split('\n').map((s) => s.trim()).filter(Boolean);
    if (lines.length) {
      radio = { ...radio, programme: { day, at: now, title: lines[0].replace(/^[#*"' ]+|[#*"' ]+$/g, '').slice(0, 80), text: lines.slice(1).join(' ').slice(0, 400) } };
      m = addEvent({ ...m, radio }, { t: now, kind: 'radio', label: 'put together a radio programme of its own', text: radio.programme.title });
    } else m = { ...m, radio: { ...radio, programmeTryAt: now + 30 * 60_000 } };
    radio = m.radio;
  }
  // what is on when nobody is sitting at it is the last thing he had on himself, so whoever listens in hears what he chose. Only if he has never tuned to anything real is something found for it
  { const last = radio.now && radio.now.stream ? { ...radio.now } : [...(radio.catalogue || [])].filter((c) => c.stream && c.station).sort((a, b) => b.at - a.at)[0], F = radio.follow, f = F && F.stream && (!last || (F.last || F.at || 0) > (last.at || Number(last.id) || 0)) ? { stream: F.stream, station: { name: F.station, country: F.country || '', genre: F.genre || '' }, title: F.station, band: F.band || 'music', at: F.last || now } : null, his = f || last;
    if (his && his.stream && !(radio.house && radio.house.mine && radio.house.stream === his.stream)) { const e = (radio.log || []).filter((x) => x.station === (his.station && his.station.name)).at(-1) || {}; radio = { ...radio, house: radio.house && radio.house.stream === his.stream ? { ...radio.house, mine: true } : { ...his, id: `house${now}`, at: now, npAt: 1, mine: true, freq: his.freq || e.freq || freqFor({ name: his.station.name }, discoveriesOf(radio)).freq, wave: his.wave || e.wave || 'FM', extract: his.extract || his.station.name } }; m = { ...m, radio }; } }
  if (o.stationFn !== false && (!radio.house || !radio.house.stream || (!radio.house.mine && now - (radio.house.at || 0) > 25 * 60_000)) && now >= (radio.houseTryAt || 0) && !(radio.keep && radio.keep.until > now)) {
    const hb = ['music', 'history', 'nature', 'music'][Math.floor(now / (25 * 60_000)) % 4];
    const ht = pickTopic(hb, radio, rnd());
    let real = null;
    try { real = await (o.stationFn || findStation)(hb, ht, rnd, fetchFn, recentStations(radio, now), { known: discoveriesOf(radio).filter((s) => !resting(s, now)), search: false }); } catch (e) { real = null; }
    if (real) {
      const np = real.nowPlaying;
      radio = { ...radio, houseTryAt: 0, house: { id: `house${now}`, at: now, band: hb, ...freqFor(real, discoveriesOf(radio)), topic: ht, title: np || real.name, nowPlaying: np || null, stream: real.url, station: { name: real.name, country: real.country || '', genre: real.genre || '' },
        extract: `${real.name}${real.country ? `, from ${real.country}` : ''}. ${np ? `Playing now: ${np}.` : ''}` } };
    } else radio = { ...radio, houseTryAt: now + 4 * 60_000 };
    m = { ...m, radio };
  }
  // what is playing changes every few minutes while the station plays on, so the title is read again from the stream about once a minute
  if (o.stationFn === undefined && o.nowFn !== false) {
    const nowFn = o.nowFn || ((url, name) => probe({ url, name }, fetchFn));
    const fresh = async (st) => {
      if (!st || !st.stream || /\.m3u8(\?|$)/i.test(st.stream) || now - (st.npAt || st.at || 0) < NOW_PLAYING_EVERY_MS) return st;
      let p = null;
      try { p = await nowFn(st.stream, st.station && st.station.name); } catch (e) { p = null; }
      const np = p && p.nowPlaying ? String(p.nowPlaying) : null;
      if (!np || np === st.nowPlaying) return { ...st, npAt: now };
      const nm = st.station && st.station.name;
      return { ...st, npAt: now, nowPlaying: np, title: np, ...(nm ? { extract: `${nm}${st.station.country ? `, from ${st.station.country}` : ''}. Playing now: ${np}.` } : {}) };
    };
    const house = await fresh(radio.house);
    const nowSt = radio.now && radio.now.stream && radio.now.stream === (house && house.stream) ? { ...radio.now, nowPlaying: house.nowPlaying, title: house.title, npAt: house.npAt } : radio.now;
    if (house !== radio.house || nowSt !== radio.now) { radio = { ...radio, house, now: nowSt }; m = { ...m, radio }; }
  }
  const at = doSeg(sim, 'listen');
  if (!at || now < at.seg.start) return m;
  if (radio.now && radio.now.actStart === at.act.start) return m;
  // he has said which station he wants, and goes straight to it
  const go = m.dial && now - m.dial.at < 30 * 60_000 ? stationAtDial(m.dial.wave, m.dial.freq, discoveriesOf(radio)) : null; if (m.dial) { m = { ...m, dial: null }; if (go) radio = { ...radio, follow: radio.follow ? { ...radio.follow, done: true } : radio.follow }; }
  // he sat down again to hear the rest: the same station, still tuned in
  if (!go && sim.radioStay && radio.follow && !radio.follow.done && radio.follow.stream === sim.radioStay && radio.now && radio.now.stream === sim.radioStay && now - (radio.follow.last || 0) < 6 * 60_000) return { ...m, radio: { ...radio, now: { ...radio.now, actStart: at.act.start, until: at.seg.end } } };

  const show = go ? null : showNow(radio, now);
  // he turns the dial himself: he is told which stations his turning passes over (with their real frequencies) and stops on one
  let tuned = null;
  if (go) { let real = go.ukOnly ? { ...go, nowPlaying: null } : null; if (!real) try { real = await probeAny(go, fetchFn); } catch (e) { real = null; } radio = noteAnswer(radio, go, !!real, now); if (real) tuned = { station: go, real, band: go.band || bandOfStation(go.name) }; }
  if (!tuned && !show && o.tune !== false && hasModel(env)) { try { tuned = await tuneStep(sim, radio, now, env, rnd, fetchFn, o, (m.gifts || []).filter((g) => now - (g.at || 0) < 12 * 3600_000).slice(-6), wantingText(m), radioThought(m, now)); radio = tuned.radio; if (!tuned.station) tuned = null; } catch (e) { tuned = null; } }
  const pick = tuned ? { band: tuned.band, discovered: BANDS[tuned.band] && BANDS[tuned.band].far && !(radio.found || []).includes(tuned.band) ? tuned.band : null } : show ? { band: show.band } : pickBand(radio, now, rnd(), rnd());
  const band = pick.band;
  let st = { id: String(now), actStart: at.act.start, until: at.seg.end, band, freq: tuned ? tuned.station.freq : freqOf(band), wave: tuned ? tuned.station.wave : 'FM', topic: null, title: null, extract: '', speech: '', discovered: pick.discovered || null };
  let secret = null;
  if (tuned && tuned.real) {
    const real = tuned.real, np = real.nowPlaying;
    st = { ...st, topic: real.genre || null, title: np || real.name, station: { name: real.name, country: real.country || '', genre: real.genre || '' }, stream: real.url, nowPlaying: np || null, lines: [], speech: '',
      extract: `${real.name}${real.country ? `, from ${real.country}` : ''}, at ${dialText(tuned.station.wave, tuned.station.freq)}. ${np ? `The track playing now: ${np}.` : 'No track name came through.'}` };
  } else if (band === 'signal') {
    const sig = signalContent(rnd());
    secret = sig.answer;
    st = { ...st, title: sig.title, extract: sig.extract, digits: sig.digits, morse: sig.morse, kind: sig.kind };
  } else {
    // an ordinary radio: tunes, a presenter, the real weather outside, little tales. Nothing here is a fact about the world.
    const topic = show ? show.topic : pickTopic(band, radio, rnd());
    const weather = sim.weather ? life.weatherSentence(sim.weather) : '';
    // a real station if one is playing right now; otherwise something made up so there is always something on
    let real = null;
    if (o.stationFn !== false) { try { real = await (o.stationFn || findStation)(band, topic, rnd, fetchFn, recentStations(radio, now), { known: discoveriesOf(radio).filter((s) => !resting(s, now)), search: findsLeft(radio, now) > 0 }); } catch (e) { real = null; } }
    if (real) { if (real.url && real.band && o.stationFn === undefined) radio = keepDiscovery(radio, real, now).radio; const fq = freqFor(real, discoveriesOf(radio)); st = { ...st, freq: fq.freq, wave: fq.wave }; }
    if (real) {
      const np = real.nowPlaying;
      st = { ...st, topic, title: np || real.name, station: { name: real.name, country: real.country || '', genre: real.genre || '' }, stream: real.url, nowPlaying: np || null, lines: [], speech: '',
        extract: `${real.name}${real.country ? `, from ${real.country}` : ''}. ${np ? `The track playing now: ${np}.` : 'No track name came through.'}` };
    } else {
      const b = broadcast(band, topic, rnd(), { weather, period: period(now), hour: new Date(now).getUTCHours() });
      st = { ...st, topic, title: b.title, extract: b.extract, lines: b.lines, speech: b.speech };
    }
  }
  // he really listens for a little while: what is said, or what the music is like
  let heardNow = null, shut = false;
  const hearsToday = radio.hearDay === day ? radio.hears || 0 : 0;
  if (st.stream && o.hearFn !== false && hearsToday < HEAR_PER_DAY) { heardNow = await (o.hearFn || hearRadio)(st, env, fetchFn); radio = { ...radio, hearDay: day, hears: hearsToday + 1 }; if (heardNow && SHUT.test(heardNow)) { heardNow = SHUT_SAID; shut = true; radio = { ...radio, shut: { ...(radio.shut || {}), [st.station ? st.station.name : st.title]: now + 2 * 3600_000 } }; } if (heardNow) st = { ...st, heard: heardNow }; }
  let thought = null, notable = false;
  if (shut) thought = 'There was only a voice saying that what is on now cannot be sent here, again and again. I will leave it and do something else.';
  else if (hasModel(env)) {
    const system = `You are a small rain frog listening to a real radio in your workshop. It picks up real stations from around the world, and you can hear what is playing. Say what you make of what you hear, in one or two plain sentences, first person. Do not invent facts beyond what the broadcast says. Then on a new line write NOTABLE: yes if you would want to remember it, or NOTABLE: no.\n${mind.NAIVE}`;
    const user = `You are tuned to ${st.station ? st.station.name : BANDS[band].name} (${st.station ? 'a real station' : BANDS[band].blurb}) at ${dialText(st.wave || 'FM', st.freq)}.\n${st.title}\n${st.extract || '(just static and a little hum)'}${heardNow ? `\nWhat comes out of it as you listen: ${heardNow}` : ''}${secret ? '\n(Nobody tells you what it means. Work it out if you can.)' : ''}`;
    const res = await ask(system, user, env, fetchFn, { job: 'radio', effort: 'low' });
    if (res.text) {
      thought = res.text.replace(/\n?\s*NOTABLE:.*$/is, '').replace(/\s+/g, ' ').trim().slice(0, 2000) || null;
      notable = /NOTABLE:\s*yes/i.test(res.text);
    }
  }
  const solved = !!(secret && thought && new RegExp(`\\b${secret}\\b`, 'i').test(thought));
  const entry = { at: now, band, topic: st.topic || st.kind || null, title: st.title, heard: heardNow || undefined, station: st.station ? st.station.name : undefined, country: st.station ? st.station.country : undefined, thought, wave: st.wave, freq: st.freq, discovered: pick.discovered || null, solved: secret ? solved : undefined };
  radio = noteListen({ ...radio, now: st }, entry, now);
  const level = radio.level;
  // the bits it liked are saved with what was said, so they can be played again
  const keep = level >= 5 && (notable || rnd() < 0.3);
  if (keep) radio = { ...radio, catalogue: [...(radio.catalogue || []), { at: now, band, topic: st.topic || null, freq: st.freq, title: st.title, lines: st.lines || [], stream: st.stream, station: st.station, nowPlaying: st.nowPlaying, digits: st.digits, morse: st.morse, note: thought || '' }].slice(-20) };
  // something it really liked becomes a show it will tune in to at that time of day
  let newShow = null;
  // a show is only set once it has heard that same thing a few times and kept liking it: it takes a while to become a habit
  if (band !== 'signal' && st.topic) {
    const key = `${band}:${st.topic}`;
    radio = { ...radio, plays: { ...(radio.plays || {}), [key]: ((radio.plays || {})[key] || 0) + 1 }, likes: { ...(radio.likes || {}), [key]: ((radio.likes || {})[key] || 0) + (notable ? 1 : 0) } };
  }
  const k2 = `${band}:${st.topic}`;
  const habit = (radio.plays || {})[k2] >= 3 && (radio.likes || {})[k2] >= 2 || (radio.likes || {})[k2] >= 4;
  if (level >= 6 && habit && band !== 'signal' && !show) { radio = addShow(radio, { band, topic: st.topic, title: st.title }, now); newShow = (radio.shows || []).find((s) => s.at === now) || null; }
  if (st.stream) radio = { ...radio, house: { ...st, at: now } };
  let out = { ...m, radio, ...(shut ? { leaveRadio: now } : {}) };
  if (heardNow && notable) out = { ...out, lessons: addLesson(out.lessons, { at: now, by: 'radio', text: `${st.station ? st.station.name : 'the radio'}: ${heardNow}` }) };
  out = addEvent(out, { t: now, kind: 'radio', label: st.station ? `tuned to ${st.station.name} (${dialText(st.wave || 'FM', st.freq)})${st.nowPlaying ? `: ${st.nowPlaying}` : ''}` : `listened to ${BANDS[band].name}${st.title ? `: ${st.title}` : ''}`, text: thought });
  if (show) out = addEvent(out, { t: now + 1, kind: 'radio', label: `tuned in for its show, ${st.title}`, text: null });
  if (newShow) out = addEvent(out, { t: now + 1, kind: 'radio', label: `set its radio to play ${st.title} around ${String(newShow.hour).padStart(2, '0')}:00 every day`, text: null });
  if (pick.discovered) out = addEvent(out, { t: now + 1, kind: 'radio', label: `found a distant station, ${BANDS[band].name}`, text: null });
  if (level > level0) out = addEvent(out, { t: now + 2, kind: 'radio', label: `the radio got better (level ${level}): it ${LEVEL_WORDS[level - 1]}`, text: null });
  out = practiseOn(out, learnedFrom(sim, out, `${st.topic || ''} ${st.title || ''} ${st.extract || ''} ${thought || ''}`), solved ? 5 : 2);
  return out;
}

// ---------- for the page ----------
export function workshopPublic(sim, m, now) {
  const w = m.workshop || emptyWorkshop(m.started || 0), piles = pilesOf(w.items);
  const r = m.radio || emptyRadio();
  const level = radioLevel(r.listens);
  const act = sim.act;
  const on = r.now && act && r.now.actStart === act.start && now < r.now.until ? r.now : null;
  const entry = (e) => ({ at: e.at, band: e.band, station: e.station, country: e.country, title: e.title, thought: e.thought, heard: e.heard, solved: e.solved });
  return {
    voice: m.voice || null,
    workshop: { items: w.items.map((i) => ({ ...look(i), name: woodNamed(m,i), ...(piles.has(i.id) ? { pile: piles.get(i.id) } : {}), note: noteNow(i), ...(i.asm ? { joins: joinsPublic(i), asm: undefined } : {}), mix: undefined, mixHow: undefined, madeOf: stuffNow(i) || undefined, now: weathering.conditionOf(i).text, feel: weathering.feelOf(i) })), history: w.history.slice(-10) },
    radio: {
      level, words: LEVEL_WORDS[level - 1], listens: r.listens, next: untilNext(r.listens),
      keep: r.keep && r.keep.until > now ? { until: r.keep.until } : null,
      now: on, house: r.house && r.house.stream ? { id: r.house.id, band: r.house.band, freq: r.house.freq, wave: r.house.wave || 'FM', title: r.house.title, extract: r.house.extract, stream: r.house.stream, station: r.house.station, nowPlaying: r.house.nowPlaying } : null, dial: dialAt(now, level >= 4 ? r.found : []),
      favourites: favouritesOf(r), schedule: scheduleOf(r), found: level >= 4 ? r.found : [],
      shows: showsOf(r),
      catalogue: level >= 5 ? (r.catalogue || []).slice(-8) : [], programme: level >= 7 ? r.programme || null : null,
      discoveries: discoveriesOf(r).map(({ name, url, country, genre, band, wave, freq, at }) => ({ name, url, country, genre, band, wave, freq, at })),
      recent: (r.log || []).slice(-8).map(entry), tuned: tunedTo(r), aerial: level >= 4,
      follow: r.follow && r.follow.notes.length ? { station: r.follow.station, start: r.follow.start, live: !r.follow.done, notes: r.follow.notes.slice(-6) } : null, programmes: (r.programmes || []).slice(-5),
    },
  };
}

// a show it has set itself to hear: when the hour comes round it walks over to the radio, once a day
export function showStep(sim, m, now) {
  const radio = m.radio;
  if (!radio) return { sim, m };
  const show = showNow(radio, now);
  if (!show) return { sim, m };
  const day = Math.floor(now / 86400000);
  if ((radio.showDay || {})[show.id] === day) return { sim, m };
  const act = sim.act;
  const busy = act && act.segs && act.segs.some((g) => now >= g.start && now < g.end && (g.use === 'sleep' || g.use === 'listen'));
  if (busy) return { sim, m };
  const queue = [{ a: 'go', place: 'radio' }, { a: 'use', place: 'radio' }, ...(sim.queue || [])].slice(0, 8);
  return { sim: { ...sim, queue }, m: { ...m, radio: { ...radio, showDay: { ...(radio.showDay || {}), [show.id]: day } } } };
}
