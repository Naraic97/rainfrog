// A daily allowance for each kind of asking, in dollars, worked out from what the answers really used (health.tokens). It never shuts a character up: a note, a talk, a dream, his diary, what comes of a
// try and his own pictures are never held back. When an allowance is spent, what can wait waits: drawings of things until the next day (UTC), the bench by habit only, and more time between thoughts.
import { pricesFrom, PRICES } from './gauge.js';
export const BUDGETS = { day: 1, drawings: 0.3, bench: 0.02, quill: 0.15, thoughts: 0.4 };
const OF = { drawing: 'drawings', building: 'drawings', bench: 'bench', 'quill thought': 'quill', thought: 'thoughts' };
// DAILY_BUDGETS (JSON) puts other sums in their place; 0 or less means no limit for that one, and nonsense changes nothing
export function budgetsFrom(env) {
  let own = {}; try { own = JSON.parse((env && env.DAILY_BUDGETS) || '{}') || {}; } catch { /* as it was */ }
  return Object.fromEntries(Object.entries(BUDGETS).map(([k, d]) => { const n = own[k]; return [k, typeof n === 'number' && Number.isFinite(n) ? n : d]; }));
}
const costOf = (x, p) => (Math.max(0, x.i - (x.r || 0) - (x.w || 0)) * p.in + (x.r || 0) * p.kept + (x.w || 0) * p.put + x.o * p.out) / 1e6;
export function spentOn(health, env, now) {
  const prices = pricesFrom(env), out = { day: 0, drawings: 0, bench: 0, quill: 0, thoughts: 0 };
  for (const [k, x] of Object.entries(((health && health.tokens) || {})[new Date(now).toISOString().slice(0, 10)] || {})) {
    const [job, model] = k.split('|'), c = costOf(x, prices[model] || (/sonnet|opus/.test(model) ? PRICES['claude-sonnet-5-6'] : PRICES['claude-haiku-5-5'])); if (!Number.isFinite(c)) continue;
    out.day += c; if (OF[job]) out[OF[job]] += c;
  }
  return out;
}
// what has to wait now. With the whole day's sum spent, all of them do
export function waits(health, env, now) {
  const b = budgetsFrom(env), s = spentOn(health, env, now), over = (k) => b[k] > 0 && s[k] >= b[k], all = over('day');
  return { drawings: all || over('drawings'), bench: all || over('bench'), quill: all || over('quill'), thoughts: all || over('thoughts') };
}
// the same settings with nobody to ask: what can be done without asking still is
export const unasked = (env) => ({ ...env, ANTHROPIC_API_KEY: undefined, GEMINI_API_KEY: undefined });
export const LONGER = 2; // how many times longer between thoughts, once their allowance is spent
export const longer = (raw, fallback) => { const n = Number(raw); return String(Math.min(60, (Number.isFinite(n) && n > 0 ? n : fallback) * LONGER)); };
