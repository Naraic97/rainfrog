// An expired handwork plan is an intention, not an experiment or a new task.
// Remember a few exact intentions briefly; never restore a queue or schedule a thought.
import * as life from '../../docs/life.js';
import { clip } from '../../engine/mind.mjs';
import { alarmed } from './heron.js';
import { foggy } from './high.js';
import { foggy as drunk } from './brew.js';

const KEEP = 3, TTL = 24 * 3600_000;
const tidy = (s) => clip(String(s || '').replace(/\s+/g, ' ').trim(), 200);
const key = (s) => tidy(s).toLowerCase().replace(/^to\s+/, '').replace(/[.!?]+$/, '');
const tried = (m, r) => (m.tries || []).some((t) => t && t.t >= r.plannedAt && key(t.intent) === key(r.text));
const recent = (m, now) => (m.interruptedTries || []).filter((r) => r && r.text && now >= r.at && now - r.at < TTL && !tried(m, r)).slice(0, KEEP);

export function rememberInterrupted(m, requests, plannedAt, now) {
  const records = recent(m, now);
  // Preserve the order he chose; the first of this batch comes to mind first.
  const fresh = [];
  for (const req of requests.slice(0, 8)) {
    if (fresh.length >= KEEP) break;
    const text = tidy(req && req.intent), r = { text, at: now, plannedAt: Number.isFinite(plannedAt) && plannedAt <= now ? plannedAt : now };
    if (!text || tried(m, r) || fresh.some((x) => key(x.text) === key(text)) || records.some((x) => key(x.text) === key(text))) continue;
    fresh.push(r);
  }
  return { ...m, interruptedTries: [...fresh, ...records].slice(0, KEEP) };
}

// These are only cues in his own words, never decisions about which work he must do.
const NEEDS = [
  { value: (n, m) => m.warm ?? 70, low: 46, urgent: life.SHIVERS, words: /\b(?:fire|fires|flame\w*|ember\w*|warm\w*|heat\w*|cold|hearth|tinder|windbreak\w*|wind ?screen\w*|shelter\w*|draught\w*|draft\w*|roof\w*|bedding|insulat\w*|blanket\w*)\b/i },
  { value: (n) => n.belly, low: 35, urgent: 20, words: /\b(?:food|eat\w*|feed\w*|hungry|hunger|forag\w*|hunt\w*|fish\w*|grub\w*|berr\w*|edible|meal\w*|catch\w*)\b/i },
  { value: (n) => n.rest, low: 22, urgent: 12, words: /\b(?:sleep(?:s|ing|y)?|rest(?:s|ed|ing)?|bed(?:s|ding)?|nest(?:s|ing)?|mat(?:s|ting)?|cushion(?:s|ed|ing)?)\b/i },
  { value: (n, m) => m.water ?? 72, low: 30, urgent: 20, words: /\b(?:drink\w*|water|thirst\w*|soak\w*|rainwater|puddle\w*)\b/i },
];

// Mild needs do not stop his curiosity. When a need is pressing, work that may help comes to mind first;
// even when shivering or very hungry he may recall his own relevant intention. In acute need, unrelated reminders wait.
export function interruptedReminder(sim, m, now) {
  if (!(m.interruptedTries || []).length) return null;
  if (life.atSail(sim) || life.pose(sim, now).sleeping || alarmed(m, now) || foggy(m, now) || drunk(m) || m.pendingTry || (m.tryNext || []).length || (m.gifts || []).some((g) => !g.seenAt)) return null;
  const records = recent(m, now), n = sim.needs || {}, low = NEEDS.filter((x) => x.value(n, m) < x.low), urgent = low.filter((x) => x.value(n, m) < x.urgent);
  const relates = (r, needs) => needs.some((x) => x.words.test(r.text));
  if (urgent.length) return records.find((r) => relates(r, urgent)) || null;
  return records.find((r) => relates(r, low)) || records[0] || null;
}
export const interruptedLine = (r) => `Something you had meant to try with your hands, but did not get round to: "${r.text}". You may still want to try it, or you may not.`;

// Only after a successful ordinary thought in which it was actually shown. One reminder, not a nagging loop.
export function interruptedShown(m, r, now) {
  if (!m.interruptedTries) return m;
  const rest = recent(m, now).filter((x) => !r || key(x.text) !== key(r.text));
  return { ...m, interruptedTries: rest };
}

// ---- a thing he meant to do and could not, there and then ----
// Nothing he decided on goes without a word: it stays with him to come back to (above), it is told in the diary, and he may think again soon.
const KEEP_EVENTS = 1000, MIN = 60_000;
export const same = (a, b) => !!a && !!b && key(a.intent) === key(b.intent);
// the same go in other words: "lay the loose sticks, a few at a time, on the embers" and "lay the four loose sticks a few at a time on the embers"
const wordsOf = (r) => new Set((String((r && r.intent) || '').toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !/^(?:the|and|for|with|one|two|three|four|five|that|this|then|its?|his|from|into|onto|see|some)$/.test(w)));
export const alike = (a, b) => { if (same(a, b)) return true; const A = wordsOf(a), B = wordsOf(b), n = [...A].filter((w) => B.has(w)).length; return Math.min(A.size, B.size) >= 3 && n / Math.max(A.size, B.size) >= 0.7; };
const told = (m, label, text, now) => ({ ...m, events: [...(m.events || []), { t: now, kind: 'later', label: clip(label, 220), text: text || null }].slice(-KEEP_EVENTS) });
// what he had in hand and has left for something else, or could not start: `why` is what really stood in the way, said to him
export function letGo(m, reqs, plannedAt, now, why) {
  const L = (reqs || []).filter((r) => r && r.intent); if (!L.length) return m;
  let o = rememberInterrupted(m, L, plannedAt, now); for (const r of L) o = told(o, `did not get to it yet: ${tidy(r.intent).replace(/^to /i, '')}`, plainWhy(why), now);
  return thinkAgain({ ...o, ...(why ? { lastProblems: [String(why).slice(0, 220), ...(m.lastProblems || []).filter((x) => x !== why)].slice(0, 3), lastProblemsAt: now } : {}) }, now + MIN, now);
}
export const plainWhy = (why) => String(why || '').replace(/^[A-Z][A-Z ]*:\s*/, '').replace(/\s+/g, ' ').trim() || null;
export const heldFor = (m, req, now) => told(m, `means to do it next: ${tidy(req.intent).replace(/^to /i, '')}`, null, now);
// one fresh look at what stopped him, and not a string of them: after that he goes by his ordinary times
export const thinkAgain = (m, at, now) => (now - (m.rethoughtAt || 0) < 10 * MIN ? m : { ...m, rethinkAt: Math.min(m.rethinkAt || Infinity, at) });
export const thoughtAgain = (m, now) => (m.rethinkAt || m.warmFirst ? { ...m, rethinkAt: 0, warmFirst: 0, rethoughtAt: m.rethinkAt && now >= m.rethinkAt ? now : m.rethoughtAt || 0 } : m);
// Is there something that wants a thought now: what came of his last go, what stopped him, or being warm enough for what he put off until he was?
// Too cold for it? In his own burrow he gets no less warm for having something in his hands, so there only being numb stops him. To go out he waits until he has stopped shivering,
// or is as warm as the burrow will make him
export const tooCold = (sim, m, now, out = false) => { const v = m.warm ?? 60; return v < (life.inHome(life.pose(sim, now)) ? (out ? Math.max(life.NUMB, Math.min(life.SHIVERS, sim.warmTo ?? life.SHIVERS)) : life.NUMB) : life.SHIVERS); };
const RESTING = new Set(['stay', 'think', 'wait']);
export const onlyRest = (sim) => (sim.queue || []).every((q) => q && RESTING.has(q.a));
export function wantsThought(sim, m, now) {
  if (m.pendingTry || (m.tryNext || []).length || m.pendingDraw || m.lastError) return false;
  const last = ((m.thoughts || []).at(-1) || {}).at || 0; if (!last || now - last < 90_000) return false;
  if (m.rethinkAt && now >= m.rethinkAt) return true;
  if (!onlyRest(sim) || tooCold(sim, m, now) && (sim.queue || []).length) return false; // he has something else to do first, by his own plan
  const go = (m.tries || []).at(-1); if (go && go.t >= last && now - go.t >= 90_000) return true;
  return !!m.warmFirst && now - last >= 3 * MIN && (m.warm ?? 60) >= Math.min(50, Math.max(life.SHIVERS, sim.warmTo ?? 50)); // in hard frost his burrow never brings him to 50, and what he had put off "until I am warm" never came back to him
}
