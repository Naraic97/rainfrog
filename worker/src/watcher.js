// Looks him over for the ways he has gone wrong before, for the people who look after him. He is never told what is found here. (That he keeps saying a thing he does by himself in his own thoughts: errand.js)
// Each finding has a key, so that the same one is not reported over and over (.github/workflows/watch.yml).
import * as life from '../../docs/life.js';
import { saidAgain, HANDS } from './errand.js';
import { roomOf } from './sewing.js';
const H = 3600_000, MIN = 60_000, hrs = (ms) => (ms < 1.5 * H ? `${Math.round(ms / 60_000)} minutes` : `${Math.round(ms / H)} hours`), clip = (t, n) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t);
// Only report what the recorded actions support. A warm-up is often useful;
// repeated warm-ups without a change of activity are worth looking at,
// but does not prove that warmth has not improved between observations.
const WARMING = /^(?:sitting in the burrow, getting warm before he goes on|lying still at the back of the burrow, to get warm|sitting quietly in the burrow, keeping his feet warm)$/i;
const warming = e => e.kind === 'stay' && WARMING.test(e.label || '');
const interrupts = e => HANDS(e) || ['work', 'use', 'go', 'gather', 'sleep', 'nap', 'browse', 'read', 'play', 'greet'].includes(e.kind) || (e.kind === 'stay' && !warming(e));
function warmingPattern(sim, m, now, p, ev, tries, at) {
  const warm = Number.isFinite(m.warm) ? m.warm : sim.chill;
  const target = sim.warmTo;
  if (p.sleeping || !life.inHome(p) || !WARMING.test(p.label || '') ||
      !Number.isFinite(warm) || !Number.isFinite(target) || warm >= target ||
      !Number.isFinite(sim.needs?.rest) || sim.needs.rest < 70) return null;
  const since = Math.max(now - 2 * H,
    ...ev.filter(interrupts).map(e => e.t),
    ...tries.map(at).filter(t => t <= now));
  const starts = [...new Set(ev.filter(e => warming(e) && e.t > since).map(e => e.t))].sort((a, b) => a - b);
  if (starts.length < 4 || starts.at(-1) - starts[0] < 40 * MIN || now - starts.at(-1) > 20 * MIN) return null;
  return { count: starts.length, span: starts.at(-1) - starts[0], warm, target };
}

// Keep separate reasons separate. Count distinct recorded decisions rather
// than duplicate records emitted for one decision.
function refusalGroups(ev) {
  const by = new Map();
  for (const e of ev) {
    if (e.kind !== 'refused' || typeof e.text !== 'string' || !e.text.trim()) continue;
    const k = e.text.toLowerCase().replace(/\b[a-z]\d+\b/g, '#').replace(/\s+/g, ' ').trim();
    if (!by.has(k)) by.set(k, new Map());
    by.get(k).set(e.t, e);
  }
  return [...by.entries()].map(([key, events]) => ({ key, events: [...events.values()].sort((a,b) => a.t - b.t) }))
    .filter(g => g.events.length >= 4).sort((a, b) => b.events.length - a.events.length || b.events.at(-1).t - a.events.at(-1).t);
}
export function lookOver(sim, m, now) {
  const out = [], add = (key, text) => out.push({ key, text }), T = (m.thoughts || []).filter((t) => t && now - t.at < 8 * H && now >= t.at), ev = (m.events || []).filter((e) => Number.isFinite(e.t) && e.t <= now && now - e.t < 8 * H), tries = m.tries || [], at = (t) => t.at || t.t || 0, p = life.pose(sim, now);
  // the same thing meant again and again, and not done
  { const best = saidAgain(m, now);
    if (best) add(`stuck:${best.key}`, `He has said much the same thing ${best.n} times over ${hrs(best.span)} and not done it: “${clip(best.s, 180)}”`); }
  { const w = warmingPattern(sim, m, now, p, ev, tries, at);
    if (w) add('warming', `He has started warming up ${w.count} times over ${hrs(w.span)}, with no recorded change to work, travel or another physical activity. Warmth is now ${Math.round(w.warm)}/100, target ${Math.round(w.target)}/100; rest is ${Math.round(sim.needs.rest)}/100. Check whether he can resume his plans; this is an observation, not proof that warming is ineffective.`); }
  // nothing done with his hands for a long while, awake and thinking all the time
  { const last = Math.max(0, ...tries.map(at).filter(t => t <= now), ...(m.events || []).filter(e => e.t <= now && HANDS(e)).map((e) => e.t), ...(m.creations || []).map((c) => c.madeAt || 0).filter((x) => x <= now)), n = (m.thoughts || []).filter((t) => t.at > last && t.at <= now).length; if (!p.sleeping && last && now - last > 5 * H && n >= 8) add('idle', `Nothing made or tried for ${hrs(now - last)}, over ${n} thoughts.`); }
  // one place, or the radio, taking up his whole day
  { const S = ev.filter((e) => ['use', 'radio', 'go'].includes(e.kind) && e.kind === 'use' && e.place), by = {}; for (const e of S) by[e.place] = (by[e.place] || 0) + 1; const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; if (top && S.length >= 9 && top[1] / S.length > 0.6 && top[0] !== 'burrow') add(`place:${top[0]}`, `He keeps going back to one place: ${(life.PLACES[top[0]] || {}).name || top[0]}, ${top[1]} of his last ${S.length} outings.`); }
  // told no for the same reason, over and over
  for (const g of refusalGroups(ev).slice(0, 2)) add(`refused:${g.key}`, `Turned away ${g.events.length} times for the same reason: “${clip(g.events.at(-1).text, 140)}”`);
  { const said = T.slice(-5); if ((m.pack || []).length >= roomOf(m) && said.length >= 4 && said.filter((t) => /\bpack\b[^.]*\b(?:full|heavy|too much)\b|\bfull pack\b/i.test(t.text)).length >= 3) add('pack', 'His pack is full and it keeps getting in his way.'); }
  // the machinery
  { const last = ((m.thoughts || []).at(-1) || {}).at || 0; if (last && now - last > 3 * H && !p.sleeping) add('silent', `He is awake and has not had a thought for ${hrs(now - last)}.`);
    if (m.lastError && now - m.lastError.at < 3 * H) add('model', 'The model behind his thoughts is not answering.');
    if (m.wakeDispatch && m.wakeDispatch.error) add('reflection', `His reflections could not be started: ${clip(String(m.wakeDispatch.error), 120)}`);
    const E = Object.entries((m.health && m.health.errors) || {}).filter(([, v]) => (typeof v === 'number' ? v : (v && v.n) || 0) >= 5); if (E.length) add(`errors:${E.map(([k]) => k).join(',')}`, `Something in him is failing again and again: ${E.map(([k]) => k).join(', ')}.`);
    if ((sim.needs || {}).belly < 6) add('hungry', 'He is starving, and not doing anything about it.'); }
  // The finite report must not hide an urgent need or failing machinery.
  const urgent = f => /^(?:hungry|model|silent|reflection|errors:)/.test(f.key);
  return out.sort((a,b) => Number(urgent(b)) - Number(urgent(a))).slice(0, 6);
}
