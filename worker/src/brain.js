// The always-on part of the frog's mind, written so it has no Cloudflare in it and can be tested anywhere.
// index.js gives it storage and the clock; this file decides what to do.

import * as life from '../../docs/life.js';
import * as mind from '../../engine/mind.mjs';

export const TICK_MS = 60_000;
const KEEP_EVENTS = 120;
const KEEP_THOUGHTS = 40;

export function emptyMind() {
  return { events: [], thoughts: [], thinksToday: 0, day: '', nextThinkAt: 0, adoptedPlanAt: 0, lastError: null, lastModel: null, started: null };
}

const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);

// bring the body forward and note what happened
export function tick(sim, m, now, wake) {
  // `wake` is the number of wakes so far; leave it out to keep the abilities the body already has
  const body = wake === undefined ? sim : { ...sim, abilities: mind.abilitiesFor(wake) };
  const r = life.advance(body, now);
  const events = [...m.events, ...r.events].slice(-KEEP_EVENTS);
  return { sim: r.state, m: { ...m, events } };
}

// the wake writes a plan into the published memory; if that is newer than anything the live mind did, take it
export function adoptWakePlan(sim, m, file) {
  if (file && file.plannedAt && file.plannedAt > m.adoptedPlanAt && Array.isArray(file.queue)) {
    return { sim: { ...sim, queue: file.queue }, m: { ...m, adoptedPlanAt: file.plannedAt } };
  }
  return { sim, m };
}

export function shouldThink(sim, m, now, cfg) {
  const day = dayOf(now);
  const used = m.day === day ? m.thinksToday : 0;
  if (used >= cfg.maxPerDay) return false;
  if (now < m.nextThinkAt) return false;
  if (life.pose(sim, now).sleeping) return false;
  // only when there is little left to do
  return (sim.queue || []).length < 2;
}

export function buildPrompt(sim, m, now, wake, memory) {
  const system = [
    'You are a small rain frog living alone on a round island. You live in real time: your body follows the clock and you decide what to do next.',
    'This is a short, live moment, not a full wake. Decide your next few steps and say what you are thinking.',
    'Do not invent facts about the world beyond what you are told. Keep it small and natural. First person, plain words.',
    'Reply in exactly this form:',
    '=== THOUGHT ===',
    'one or two sentences about what is on your mind',
    '=== PLAN ===',
    'up to 5 steps, one per line, each one of: use <place> | go <place> | wander | think "<words>" | say "<words>" | wait <minutes>',
    '=== INTERESTS ===  (optional, only if something new has caught your attention)',
    'name | strength 1-5 | why',
    '=== END ===',
  ].join('\n');
  const parts = [mind.describeBody(sim, m.events, wake, now)];
  if (memory.interests && (memory.interests.interests || []).length) {
    parts.push('What you are interested in: ' + memory.interests.interests.slice(0, 6).map((i) => `${i.name} (${i.strength})`).join(', '));
  }
  if (memory.interests && (memory.interests.wants || []).length) parts.push('What you want: ' + memory.interests.wants.map((w) => w.text).join('; '));
  if (memory.found && memory.found.length) { const f = memory.found.at(-1); parts.push(`Last thing you looked up: ${f.title}. ${String(f.extract || '').slice(0, 300)}`); }
  if (memory.journal) parts.push('Your latest journal entry:\n' + memory.journal.slice(-700));
  if (m.thoughts.length) parts.push('Your last live thoughts:\n' + m.thoughts.slice(-3).map((t) => `- ${t.text}`).join('\n'));
  return { system, user: parts.join('\n\n') };
}

// turn the model's reply into a plan and a thought
export function readReply(text, maxSteps = 5) {
  const section = (name) => {
    const m = String(text || '').match(new RegExp(`=== ${name} ===\\s*([\\s\\S]*?)(?:\\n=== [A-Z ]+ ===|$)`));
    return m ? m[1].trim() : '';
  };
  const thought = section('THOUGHT').replace(/\s+/g, ' ').slice(0, 400);
  const { intents, problems } = mind.parsePlan(section('PLAN'), maxSteps);
  const interests = mind.parseInterests(section('INTERESTS')).list;
  return { thought, intents, problems, interests };
}

// call the model; try each name in turn
export async function ask(system, user, env, fetchFn = fetch) {
  const models = String(env.FAST_MODELS || 'gemini-3.8-flash').split(',').map((s) => s.trim()).filter(Boolean);
  const base = env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';
  const errors = [];
  for (const model of models) {
    try {
      const r = await fetchFn(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { maxOutputTokens: 800, temperature: 1 },
        }),
        signal: AbortSignal.timeout(90_000),
      });
      const body = await r.text();
      if (!r.ok) { errors.push(`${model}: HTTP ${r.status}`); if (r.status === 401 || r.status === 403) break; continue; }
      const j = JSON.parse(body);
      const text = (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
      if (text.trim()) return { text, model, errors };
      errors.push(`${model}: empty answer`);
    } catch (e) { errors.push(`${model}: ${String(e.message || e).slice(0, 80)}`); }
  }
  return { text: null, model: null, errors };
}

// one live thought. Returns the new sim and mind.
export async function think(sim, m, now, wake, memory, env, fetchFn = fetch) {
  const day = dayOf(now);
  const cfg = { every: Number(env.THINK_EVERY_MIN) || 12 };
  const { system, user } = buildPrompt(sim, m, now, wake, memory);
  const res = await ask(system, user, env, fetchFn);
  const used = (m.day === day ? m.thinksToday : 0) + 1;
  if (!res.text) {
    // a busy or limited model: step back for a while instead of hammering it
    const limited = res.errors.some((e) => /HTTP (429|503)/.test(e));
    return { sim, m: { ...m, day, thinksToday: used, lastError: { at: now, errors: res.errors }, nextThinkAt: now + (limited ? 45 : 20) * 60_000 } };
  }
  const maxSteps = sim.abilities.includes('longer_plans') ? 8 : 5;
  const r = readReply(res.text, maxSteps);
  const next = { ...sim };
  if (r.intents.length) next.queue = r.intents;
  const thoughts = [...m.thoughts, { at: now, text: r.thought || '(quiet)', plan: r.intents.map((i) => i.a + (i.place ? ' ' + i.place : '')), model: res.model }].slice(-KEEP_THOUGHTS);
  return { sim: next, m: { ...m, day, thinksToday: used, thoughts, lastError: null, lastModel: res.model, nextThinkAt: now + cfg.every * 60_000 }, interests: r.interests };
}

// what the page and the wake can read
export function publicState(sim, m, now) {
  return {
    now,
    sim,
    events: m.events.slice(-60),
    thoughts: m.thoughts.slice(-15),
    mind: { thinksToday: m.thinksToday, day: m.day, nextThinkAt: m.nextThinkAt, lastModel: m.lastModel, lastError: m.lastError, started: m.started },
  };
}
