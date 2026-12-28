// Looks him over for the ways he has gone wrong before, for the people who look after him. He is never told what is found here. (That he keeps saying a thing he does by himself in his own thoughts: errand.js)
// Each finding has a key, so that the same one is not reported over and over (.github/workflows/watch.yml).
import * as life from '../../docs/life.js';
import { saidAgain, HANDS } from './errand.js';
import { roomOf } from './sewing.js';
const H = 3600_000, hrs = (ms) => (ms < 1.5 * H ? `${Math.round(ms / 60_000)} minutes` : `${Math.round(ms / H)} hours`), clip = (t, n) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t);
export function lookOver(sim, m, now) {
  const out = [], add = (key, text) => out.push({ key, text }), T = (m.thoughts || []).filter((t) => t && now - t.at < 8 * H && now >= t.at), ev = (m.events || []).filter((e) => now - e.t < 8 * H), tries = m.tries || [], at = (t) => t.at || t.t || 0;
  // the same thing meant again and again, and not done
  { const best = saidAgain(m, now);
    if (best) add(`stuck:${best.key}`, `He has said much the same thing ${best.n} times over ${hrs(best.span)} and not done it: “${clip(best.s, 180)}”`); }
  // nothing done with his hands for a long while, awake and thinking all the time
  { const last = Math.max(0, ...tries.map(at), ...(m.events || []).filter(HANDS).map((e) => e.t), ...(m.creations || []).map((c) => c.madeAt || 0).filter((x) => x <= now)), n = (m.thoughts || []).filter((t) => t.at > last).length; if (last && now - last > 5 * H && n >= 8) add('idle', `Nothing made or tried for ${hrs(now - last)}, over ${n} thoughts.`); }
  // one place, or the radio, taking up his whole day
  { const S = ev.filter((e) => ['use', 'radio', 'go'].includes(e.kind) && e.kind === 'use' && e.place), by = {}; for (const e of S) by[e.place] = (by[e.place] || 0) + 1; const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; if (top && S.length >= 9 && top[1] / S.length > 0.6 && top[0] !== 'burrow') add(`place:${top[0]}`, `He keeps going back to one place: ${(life.PLACES[top[0]] || {}).name || top[0]}, ${top[1]} of his last ${S.length} outings.`); }
  // told no for the same reason, over and over
  { const by = {}; for (const e of ev) if (e.kind === 'refused' && e.text) { const k = e.text.replace(/\b[a-z]\d+\b/g, '#').slice(0, 60); (by[k] = by[k] || []).push(e); } const top = Object.values(by).sort((a, b) => b.length - a.length)[0]; if (top && top.length >= 4) add(`refused:${top[0].text.slice(0, 30)}`, `Turned away ${top.length} times for the same reason: “${clip(top[0].text, 140)}”`); }
  { const said = T.slice(-5); if ((m.pack || []).length >= roomOf(m) && said.length >= 4 && said.filter((t) => /\bpack\b[^.]*\b(?:full|heavy|too much)\b|\bfull pack\b/i.test(t.text)).length >= 3) add('pack', 'His pack is full and it keeps getting in his way.'); }
  // the machinery
  { const last = ((m.thoughts || []).at(-1) || {}).at || 0, p = life.pose(sim, now); if (last && now - last > 3 * H && !p.sleeping) add('silent', `He is awake and has not had a thought for ${hrs(now - last)}.`);
    if (m.lastError && now - m.lastError.at < 3 * H) add('model', 'The model behind his thoughts is not answering.');
    if (m.wakeDispatch && m.wakeDispatch.error) add('reflection', `His reflections could not be started: ${clip(String(m.wakeDispatch.error), 120)}`);
    const E = Object.entries((m.health && m.health.errors) || {}).filter(([, v]) => (typeof v === 'number' ? v : (v && v.n) || 0) >= 5); if (E.length) add(`errors:${E.map(([k]) => k).join(',')}`, `Something in him is failing again and again: ${E.map(([k]) => k).join(', ')}.`);
    if ((sim.needs || {}).belly < 6) add('hungry', 'He is starving, and not doing anything about it.'); }
  return out.slice(0, 6);
}
