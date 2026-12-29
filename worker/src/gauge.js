// What goes into each thought, and what sets one off, measured as it happens, for whoever looks after him. Kept with his health and never shown to him: nothing here decides anything.
// A day: n thoughts, chars (letters by part of the asking), same/of (how many of the letters were in the thought before, word for word), why (what set it off), quiet (nothing had happened since the last one).
// "habit" counts what was done without asking at all. "store" is how big his memory is, and what takes up the room.
import { takesUp } from './steady.js';
export const KEEP_DAYS = 5;
const num = (x) => Math.max(0, Math.round(Number(x) || 0)), add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const today = (h, day) => { const all = h.gauge || {}, d = all[day] || { n: 0 }; h.gauge = Object.fromEntries(Object.entries({ ...all, [day]: d }).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-KEEP_DAYS)); return h.gauge[day] || {}; };
const dayOf = (now) => new Date(now).toISOString().slice(0, 10);

// how many letters each part has. marks: [where it begins in parts, its name], in order
export function sizesOf(steady, system, parts, marks) {
  const out = { 'fixed rules': steady.length }, rest = system.slice(steady.length);
  add(out, 'what he can answer with', rest.length);
  marks.forEach(([from, name], i) => { const to = marks[i + 1] ? marks[i + 1][0] : parts.length, n = parts.slice(from, to).reduce((a, p) => a + String(p).length + 2, 0); if (n) add(out, name, n); });
  return out;
}
let before = null; // the lines of the last thought, only while the server stays awake
const linesOf = (t) => String(t).split('\n').map((l) => l.trim()).filter(Boolean);
export function sameAs(lines, old) { let same = 0, of = 0; for (const l of lines) { of += l.length; if (old.has(l)) same += l.length; } return { same, of }; }
export function noteThought(h, { sizes, text, why, quiet }, now) {
  const d = today(h, dayOf(now)), lines = linesOf(text); d.n = (d.n || 0) + 1;
  d.chars = { ...(d.chars || {}) }; for (const [k, n] of Object.entries(sizes || {})) add(d.chars, k, num(n));
  d.why = { ...(d.why || {}) }; add(d.why, why || 'other'); if (quiet) add(d, 'quiet');
  if (before) { const s = sameAs(lines, before); add(d, 'same', s.same); add(d, 'of', s.of); }
  before = new Set(lines);
}
export const forget = () => { before = null; };
export function noteHabit(h, what, now) { const d = today(h, dayOf(now)); d.habit = { ...(d.habit || {}) }; add(d.habit, what); }

// which allowances were spent, and at what time of the day they first were
export function noteWaits(h, held, now) { const on = Object.keys(held).filter((k) => held[k]); if (!on.length) return; const d = today(h, dayOf(now)); d.held = { ...(d.held || {}) }; for (const k of on) d.held[k] ||= now; }

// what set this thought off, said in the order that shouldThink asks. Only for the record
export const whyOf = ({ note, shut, alarm, place, now, due, here }) => (note ? 'a note' : shut ? 'a book shut' : alarm ? 'the heron' : here ? 'got where he was going' : now < due ? 'nothing left to do' : place ? 'a new place' : 'the set time');
// goings-on that are only his feet, the weather or his own plan going on: nothing to think about in themselves
const PLAIN = new Set(['go', 'stay', 'amble', 'wander', 'walk', 'wait', 'think', 'say', 'sleep', 'weather', 'weathered', 'feeling', 'instinct', 'use', 'touch', 'snack']);
export const wasQuiet = (events, since) => !(events || []).some((e) => e.t > since + 5000 && !PLAIN.has(e.kind));

// how big his memory is, looked at now and then
export const STORE_EVERY_MS = 3 * 3600_000;
export function noteStore(h, m, now) {
  const d = today(h, dayOf(now)); if (d.store && now - d.store.at < STORE_EVERY_MS) return;
  const by = Object.entries(m).map(([k, v]) => [k, v === undefined ? 0 : JSON.stringify(v).length]).sort((a, b) => b[1] - a[1]);
  d.store = { at: now, all: by.reduce((a, [, n]) => a + n, 0), utf8Bytes: new TextEncoder().encode(JSON.stringify(m)).length, stored: takesUp(m), most: Object.fromEntries(by.slice(0, 24)) };
}

// Record only counts and sizes, not the archived words. Old health records work unchanged.
export function noteArchive(h, stats, now) {
  if (!(stats.written || stats.failed || stats.indexed || stats.indexFailed)) return; const d = today(h, dayOf(now));
  d.archive = { ...(d.archive || {}) }; for (const k of ['written', 'failed', 'bytes', 'indexed', 'indexFailed']) add(d.archive, k, num(stats[k]));
}

// Cumulative checkpoint totals, not daily sums. No archive text, keys or cursor are reported.
export function noteReindex(h, p, now) {
  const d = today(h, dayOf(now));
  d.reindex = { epoch: num(p.epoch), status: ['running', 'retry', 'done'].includes(p.status) ? p.status : 'unknown', scanned: num(p.scanned), eligible: num(p.eligible), skipped: num(p.skipped), indexWrites: num(p.indexWrites), failures: num(p.failures), doneAt: p.doneAt == null ? null : num(p.doneAt) };
}

// Count-only progress for the private historical recovery; no source IDs or memory text.
export function noteBackfill(h, p, now, actor='mizzle') {
  const d = today(h, dayOf(now)), k0=actor==='quill'?'quillBackfill':'backfill';
  d[k0] = { status: ['running','retry','done','waiting'].includes(p.status) ? p.status : 'unknown' };
  for (const k of ['epoch','copies','retainedCopies','mapCopies','legacyBarriers','checkedCopies','skippedCopies','scanned','imported','existing','active','fromTries','indexWrites','failures','oldest','newest','doneAt']) d[k0][k] = p[k] == null ? null : num(p[k]);
}

// dollars for a million tokens, as listed in December 2026. MODEL_PRICES (JSON, the same shape) puts others in their place without touching the code.
// in: read fresh, kept: read from what was remembered, put: put by for an hour, out: written
export const PRICES = { 'claude-haiku-5-5': { in: 0.1, kept: 0.01, put: 0.2, out: 0.5 }, 'claude-sonnet-5-6': { in: 2, kept: 0.1, put: 4, out: 10 } };
export function pricesFrom(env) { try { const own = JSON.parse((env && env.MODEL_PRICES) || '{}'); return own && typeof own === 'object' && !Array.isArray(own) ? { ...PRICES, ...own } : PRICES; } catch { return PRICES; } }

// Counts only: never publish the recalled words or search cues.
export function noteRecall(h, r, now, actor='mizzle') {
  const d=today(h,dayOf(now)), k=actor==='quill'?'quillRecall':'recall';
  const mode=['waiting','dry-run','active'].includes(r.mode)?r.mode:'unknown';
  const old=d[k]||{};
  d[k]={mode,checks:num(old.checks)+1,matches:num(old.matches)+num(r.matches)};
}
