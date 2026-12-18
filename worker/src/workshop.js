// What happens at the workshop bench and at the radio. Both only happen while the body is really there doing it,
// so what the page shows (and what it hears) is what the frog is doing.
import * as life from '../../docs/life.js';
import * as mind from '../../engine/mind.mjs';
import { ask, skillsOf, practiseOn, KEEP_EVENTS } from './brain.js';
import { BANDS, radioLevel, LEVEL_WORDS, untilNext, emptyRadio, favouritesOf, scheduleOf, dialAt, freqOf, pickBand, pickTopic, signalContent, noteListen } from '../../docs/radio.js';
import { modelFromText } from '../../docs/shapes.js';
import { emptyWorkshop, addOffer, parseDecision, applyDecision, benchPrompt } from './shelf.js';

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
export async function modelStep(m, now, env, fetchFn = fetch) {
  if (!hasModel(env) || now < (m.modelAt || 0)) return m;
  const w = m.workshop || emptyWorkshop(m.started || 0);
  const item = w.items.find((i) => !i.model && (i.modelTries || 0) < 3);
  if (!item) return m;
  const system = [
    'You design tiny 3D models of objects out of simple shapes. Reply with ONE JSON object and nothing else:',
    '{"parts":[{"shape":"box|sphere|cylinder|cone|torus|capsule","size":[x,y,z],"pos":[x,y,z],"rot":[x,y,z],"color":"#rrggbb","metal":0-1,"glow":false}]}',
    'Between 3 and 10 parts. The whole object fits in a space about 1 unit across, y is up, and it stands on y = 0. size is the width, height and depth of each shape (for a sphere, cylinder, cone, torus or capsule the first number is the diameter and the second the height). rot is in radians. Use believable colours and materials, and give it the details that make it recognisable.',
  ].join('\n');
  const res = await ask(system, `Design: ${item.name}.${item.note ? ' ' + item.note : ''}`, env, fetchFn);
  const model = res.text ? modelFromText(res.text) : null;
  const items = w.items.map((i) => (i.id === item.id ? { ...i, ...(model ? { model } : {}), modelTries: (i.modelTries || 0) + (model ? 0 : 1) } : i));
  return { ...m, workshop: { ...w, items }, modelAt: now + (model ? 20_000 : 3 * 60_000) };
}

// ---------- things people leave for it ----------
export function offerItem(m, name, note, now) {
  const w = m.workshop || emptyWorkshop(m.started || 0);
  const r = addOffer(w, name, note, now);
  if (r.error) return r;
  return { m: addEvent({ ...m, workshop: r.w }, { t: now, kind: 'workshop', label: `someone left ${r.item.name} on the offer table`, text: null }), item: r.item };
}

// ---------- the bench ----------
export async function workshopStep(sim, m, now, env, fetchFn = fetch) {
  const at = doSeg(sim, 'workbench');
  if (!at || now < at.seg.start) return m;
  const mine = m.workshopNow && m.workshopNow.actStart === at.act.start ? m.workshopNow : null;
  if (mine && (mine.done || (mine.tries || 0) >= 2 || now < (mine.tryAt || 0))) return m;
  let w = m.workshop || emptyWorkshop(m.started || 0);
  const b = benchPrompt(w);
  if (!b.bench.length && !b.offered.length) return addEvent({ ...m, workshop: w, workshopNow: { actStart: at.act.start, done: true } }, { t: now, kind: 'workshop', label: 'tidied the bench, with nothing new to work on', text: null });
  if (!hasModel(env)) return m;
  const sk = skillsOf(sim, m).slice(0, 5).map((k) => `${k.name} L${k.level}`);
  const system = [
    'You are a small rain frog at your workbench in a little workshop. You do not have to do anything with the things here. You decide.',
    'For ONE thing, choose one of: investigate, take apart, repair, modify, combine (needs a second thing), collect (keep it on a shelf), give away, ignore. For a thing someone has offered you that is not yours yet: accept, decline, or ignore.',
    'Never invent facts about the real world. Make small, believable, slightly wondrous discoveries about the object itself. Plain words, first person.',
    'Reply in exactly this form, nothing else:',
    'ACTION: <one choice>',
    'ITEM: <the id in square brackets>',
    'WITH: <a second id, only for combine>',
    'NEW: <for take apart: up to 3 parts, separated by ;  for repair, modify or combine: the name of what it becomes>',
    'RESULT: <one or two sentences: what you found or did>',
    'THOUGHT: <one sentence about how it felt>',
  ].join('\n');
  const user = [
    m.name ? `Your name is ${m.name}.` : '',
    sk.length ? `What you are interested in: ${sk.join(', ')}.` : '',
    b.offered.length ? `Left for you by a visitor (yours only if you accept):\n${b.offered.join('\n')}` : '',
    b.bench.length ? `On the bench:\n${b.bench.join('\n')}` : '',
    b.shelf.length ? `Already kept on your shelves: ${b.shelf.join(', ')}.` : '',
    'What do you do?',
  ].filter(Boolean).join('\n');
  const res = await ask(system, user, env, fetchFn);
  const tries = (mine ? mine.tries || 0 : 0) + 1;
  const retry = { ...m, workshop: w, workshopNow: { actStart: at.act.start, tries, tryAt: now + 5 * 60_000 } };
  if (!res.text) return retry;
  const d = parseDecision(res.text);
  const r = applyDecision(w, d, now);
  if (r.error) return retry;
  let out = addEvent({ ...m, workshop: r.w, workshopNow: { actStart: at.act.start, done: true } }, { t: now, kind: 'workshop', label: r.sentence.charAt(0).toUpperCase() + r.sentence.slice(1), text: d.thought || null });
  out = practiseOn(out, learnedFrom(sim, out, `${d.names.join(' ')} ${d.result} ${(w.items.find((i) => i.id === d.item) || {}).name || ''}`), 2);
  return out;
}

// ---------- the radio ----------
export async function radioStep(sim, m, now, env, o = {}) {
  const rnd = o.rnd || Math.random, browseFn = o.browseFn || mind.browse, fetchFn = o.fetchFn || fetch;
  let radio = m.radio || emptyRadio();
  const level0 = radioLevel(radio.listens);
  // once a day, with a programme of its own on, it writes tomorrow's show
  const day = Math.floor(now / 86400000);
  if (level0 >= 7 && hasModel(env) && (!radio.programme || radio.programme.day !== day) && now >= (radio.programmeTryAt || 0) && (radio.log || []).length >= 3) {
    const recent = radio.log.slice(-8).map((e) => `${BANDS[e.band].name}: ${e.title || e.topic}`).join('; ');
    const res = await ask('You are a small rain frog who runs a little radio show for visitors. Write the show: a short title on the first line, then two or three sentences of what you will play or say, in your own plain words. No quotes.', `Things you have listened to lately: ${recent}.${m.name ? ` Your name is ${m.name}.` : ''}`, env, fetchFn);
    const lines = String(res.text || '').split('\n').map((s) => s.trim()).filter(Boolean);
    if (lines.length) {
      radio = { ...radio, programme: { day, at: now, title: lines[0].replace(/^[#*"' ]+|[#*"' ]+$/g, '').slice(0, 80), text: lines.slice(1).join(' ').slice(0, 400) } };
      m = addEvent({ ...m, radio }, { t: now, kind: 'radio', label: 'put together a radio programme of its own', text: radio.programme.title });
    } else m = { ...m, radio: { ...radio, programmeTryAt: now + 30 * 60_000 } };
    radio = m.radio;
  }
  const at = doSeg(sim, 'listen');
  if (!at || now < at.seg.start) return m;
  if (radio.now && radio.now.actStart === at.act.start) return m;

  const pick = pickBand(radio, now, rnd(), rnd());
  const band = pick.band;
  let st = { id: String(now), actStart: at.act.start, until: at.seg.end, band, freq: freqOf(band), topic: null, title: null, extract: '', speech: '', discovered: pick.discovered || null };
  let secret = null;
  if (band === 'signal') {
    const sig = signalContent(rnd());
    secret = sig.answer;
    st = { ...st, title: sig.title, extract: sig.extract, digits: sig.digits, morse: sig.morse, kind: sig.kind };
  } else {
    const topic = pickTopic(band, radio, rnd());
    let page = {};
    try { page = await browseFn(topic, {}); } catch (e) { page = {}; }
    const extract = String(page.extract || '').replace(/\s+/g, ' ').slice(0, 520);
    st = { ...st, topic, title: page.title || topic, extract, speech: `${page.title || topic}. ${extract.slice(0, 340).replace(/\s+\S*$/, '')}` };
  }
  let thought = null, notable = false;
  if (hasModel(env)) {
    const system = 'You are a small rain frog listening to a radio in your workshop. Say what you make of what you hear, in one or two plain sentences, first person. Do not invent facts beyond what the broadcast says. Then on a new line write NOTABLE: yes if you would want to remember it, or NOTABLE: no.';
    const user = `You are tuned to ${BANDS[band].name} (${BANDS[band].blurb}) at ${st.freq} MHz.\n${st.title}\n${st.extract || '(just static and a little hum)'}${secret ? '\n(Nobody tells you what it means. Work it out if you can.)' : ''}`;
    const res = await ask(system, user, env, fetchFn);
    if (res.text) {
      thought = res.text.replace(/\n?\s*NOTABLE:.*$/is, '').replace(/\s+/g, ' ').trim().slice(0, 300) || null;
      notable = /NOTABLE:\s*yes/i.test(res.text);
    }
  }
  const solved = !!(secret && thought && new RegExp(`\\b${secret}\\b`, 'i').test(thought));
  const entry = { at: now, band, topic: st.topic || st.kind || null, title: st.title, thought, discovered: pick.discovered || null, solved: secret ? solved : undefined };
  radio = noteListen({ ...radio, now: st }, entry, now);
  const level = radio.level;
  if (level >= 5 && (notable || rnd() < 0.3)) radio = { ...radio, catalogue: [...(radio.catalogue || []), { at: now, band, title: st.title, note: thought || '' }].slice(-20) };
  let out = { ...m, radio };
  out = addEvent(out, { t: now, kind: 'radio', label: `listened to ${BANDS[band].name}${st.title ? `: ${st.title}` : ''}`, text: thought });
  if (pick.discovered) out = addEvent(out, { t: now + 1, kind: 'radio', label: `found a distant station, ${BANDS[band].name}`, text: null });
  if (level > level0) out = addEvent(out, { t: now + 2, kind: 'radio', label: `the radio got better (level ${level}): it ${LEVEL_WORDS[level - 1]}`, text: null });
  out = practiseOn(out, learnedFrom(sim, out, `${st.topic || ''} ${st.title || ''} ${st.extract || ''} ${thought || ''}`), solved ? 5 : 2);
  return out;
}

// ---------- for the page ----------
export function workshopPublic(sim, m, now) {
  const w = m.workshop || emptyWorkshop(m.started || 0);
  const r = m.radio || emptyRadio();
  const level = radioLevel(r.listens);
  const act = sim.act;
  const on = r.now && act && r.now.actStart === act.start && now < r.now.until ? r.now : null;
  const entry = (e) => ({ at: e.at, band: e.band, title: e.title, thought: e.thought, solved: e.solved });
  return {
    workshop: { items: w.items, history: w.history.slice(-10) },
    radio: {
      level, words: LEVEL_WORDS[level - 1], listens: r.listens, next: untilNext(r.listens),
      now: on, dial: dialAt(now, level >= 4 ? r.found : []),
      favourites: favouritesOf(r), schedule: scheduleOf(r), found: level >= 4 ? r.found : [],
      catalogue: level >= 5 ? (r.catalogue || []).slice(-8) : [], programme: level >= 7 ? r.programme || null : null,
      recent: (r.log || []).slice(-8).map(entry),
    },
  };
}
