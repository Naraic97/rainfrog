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
