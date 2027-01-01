// What he goes somewhere for, and what he keeps saying and does not do. He used to walk to the workshop with something in mind, look about him for a moment and be off again
// before he had a thought there. Now the step keeps what it is for, he stops when he has got there, and he thinks there and then, with what he came for in front of him.
// Nothing is done for him, and he may always think better of it.
import { waitIsOver } from './weatherwas.js';
import { staleBow } from './bowdry.js';
import * as life from '../../docs/life.js';
import { stems } from './remember.js';
const H = 3600_000, MIN = 60_000, share = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n += 1; return n; };
const clip = (t, n) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t), sentences = (t) => (String(t || '').match(/[^.!?]+[.!?]*/g) || []).map((s) => s.trim());

// ---- what for ----
// something for his hands or his eyes. What the place gives him by itself (a meal, a drink, a warm) needs no thought when he gets there
const DEED = /\b(?:lay|set|sort|put|hang|tr(?:y|ies)|test|check|blow|spin|drill|make|build|mend|fix|tie|lash|bind|carve|shave|scrape|cut|split|weave|twist|knap|sew|stretch|peel|dig|press|shape|pick up|fetch|collect|turn over|look (?:at|over|closely|for)|find out|see (?:whether|if|how|what|which))\b/i;
// something he brings home to dry or thaw: it does that where he sets it down, and not in his pack
const SETTLE = /\b(?:dry|dries|drying|thaw\w*)\b/i, carried = (m, said) => (m.pack || []).find((i) => (String(i.name || '').toLowerCase().match(/[a-z]{4,}/g) || []).some((w) => new RegExp(`\\b${w.replace(/s$/, '')}s?\\b`, 'i').test(said)));
const word = (id) => ({ bugpatch: 'bug patch', berrybush: 'berry bush', nook: 'nook' })[id] || String((life.PLACES[id] || {}).name || id).replace(/^the /, '').split(' ').at(-1);
// the steps of a new plan: one that does not say what it is for is given his own words about the place, if he had any
// (where he will be standing already he has not got to go, and is not asked over again what he came for)
export function withReasons(sim, steps, thought, now) {
  const said = sentences(thought); let at = life.pose(sim, now), home = life.inHome(at), away = !home; /* away: he will have been out before he gets to this step */ return (steps || []).map((s) => {
    if (s.a === 'stay') { const back = away; away = false; home = true; at = life.PLACES.burrow; return back && s.said && SETTLE.test(s.said) ? { ...s, for: s.said } : s; }
    const P = life.PLACES[s.place]; if (!['go', 'use'].includes(s.a) || !P) { if (['walk', 'explore', 'wander'].includes(s.a)) { home = false; away = true; } return s; }
    const near = Math.hypot(P.x - at.x, P.z - at.z) < 4 || (s.place === 'burrow' && home); at = P; home = s.place === 'burrow'; if (!home) away = true;
    // A food errand explicitly meant for eating is the activity, not a look
    // around followed by forgetting to eat. A materials or sightseeing errand
    // to exactly the same place remains a go.
    if (s.a === 'go' && life.isFood(s.place) && /^(?:eat|feed|have (?:a |some )?(?:meal|food|breakfast|supper)|get (?:some )?food)\b/i.test(s.for || '') && !/\b(?:look|collect|gather|save|store|bring|carry)\b/i.test(s.for || '')) return (({ for: _, ...rest }) => ({ ...rest, a: 'use' }))(s);
    if (s.for) return life.quillSearch(s.for) || (!near && DEED.test(s.for)) ? s : (({ for: _, ...rest }) => rest)(s); if (near || home) return s;
    const re = new RegExp(`\\b${word(s.place)}\\b([^]*)`, 'i'), hit = said.find((x) => { const m = re.exec(x); return m && DEED.test(m[1]) && /\b(?:i(?:'ll| will| want to| mean to| am going to| would like to)|then|first|let me)\b/i.test(x) && !/\b(?:can wait|will wait|has to wait|not go|later)\b/i.test(x); }); return hit ? { ...s, words: clip(hit, 240) } : s;
  });
}
// A new, observed arrival can prompt a single earlier reflection while he is sitting quietly.
// Do not interrupt sleep, travel, meals, making, reading or a pending attempt.
export function quillChanged(sim, m, now) {
  const last = ((m.thoughts || []).at(-1) || {}).at || 0, act = sim.act;
  if (!last || now - last < 2 * MIN || m.pendingTry || (m.tryNext || []).length || m.lastError || (act && !['wait', 'stay', 'amble'].includes(act.kind))) return false;
  const p = life.pose(sim, now), q = !p.sleeping && life.quillHere({ ...sim, pos: p }, now);
  if (!q) return false;
  const deed = (sim.qctx || {}).doing, began = q.start || (deed && q.id === `d${deed.start}` ? deed.start : 0);
  return began > last && (sim.queue || []).some(s => {
    const P = s.a === 'go' && life.PLACES[s.place];
    return P && !s.gather && life.quillSearch(s.for) && Math.hypot(q.x - P.x, q.z - P.z) > life.HAIL_NEAR;
  });
}
// he has got to where he was going with something in mind, and has not had a thought since: { place, for, words }
export function gotThere(sim, m, now) {
  const act = sim.act, i = (act && act.intent) || {}; if (!act || !(i.for || i.words) || !['go', 'use', 'stay'].includes(act.kind)) return null; const it = act.kind === 'stay' ? carried(m, i.for) : null; if (act.kind === 'stay' && !it) return null;
  const seg = (act.segs || []).find((s) => now >= s.start && now < s.end); if (!seg || seg.k !== 'do') return null; const last = ((m.thoughts || []).at(-1) || {}).at || 0;
  return last >= seg.start || now - last < 2 * MIN || m.pendingTry || (m.tryNext || []).length ? null : { place: act.place || i.place, for: i.for, words: i.words, has: it };
}
export function errandLines(sim, m, now) {
  const g = gotThere(sim, m, now); if (!g) return []; const name = (life.PLACES[g.place] || {}).name || g.place;
  if (g.has) return [`You are home, and this is what you came in for, in your own words: “${g.for}”. ${g.has.name[0].toUpperCase()}${g.has.name.slice(1)} is still in your pack, up against you. You can set it down where you would have it (PUT DOWN), or keep it on you.`];
  return [`You have got to ${name}. ${g.for ? `You came here to ${g.for}.` : `What you said about it before you set out: “${g.words}”`} You are here now, and have what is here within reach. If you still want to, do it now, before you go on to anything else (TRY is how your hands do a thing). If you have thought better of it, that is all right too.`];
}

// ---- the same thing over and over ----
const MEANS = /\b(?:i(?:'ll| will| am going to| mean to| want to| should)|i can)\b(?! (?:not|never|wait|stop|rest|sleep)\b)/i;
export const HANDS = (e) => e.kind === 'make' && /^(?:tried|set|made|pushed|put|took|picked|gathered|finished|built|tied|twisted|played|wrote)\b/i.test(e.label || '');
const parts = (t) => sentences(t).filter((s) => s.length > 24 && MEANS.test(s));
// what he has meant again and again over the last hours, and not done: { n, s, span, key }, or nothing (watcher.js tells the people who look after him of it as well)
export function saidAgain(m, now) {
  const T = (m.thoughts || []).filter((t) => t && now - t.at < 8 * H && now >= t.at), ev = (m.events || []).filter((e) => now - e.t < 8 * H), tries = m.tries || [], at = (t) => t.at || t.t || 0;
  const said = T.flatMap((t) => parts(t.text).map((s) => ({ at: t.at, s, w: stems(s) }))); let best = null;
  for (const a of said) {
    if (a.w.size < 4 || waitIsOver(a.s, m.weather) || staleBow(m, a.s)) continue; const like = said.filter((b) => share(a.w, b.w) >= Math.max(3, Math.ceil(a.w.size * 0.4))), when = [...new Set(like.map((b) => b.at))].sort((x, y) => x - y); if (when.length < 4 || when.at(-1) - when[0] < 40 * MIN || now - when.at(-1) > 2 * H) continue;
    const done = [...tries.filter((t) => at(t) > when[0]).map((t) => stems(`${t.intent} ${(t.names || []).join(' ')}`)), ...ev.filter((e) => e.t > when[0] && (HANDS(e) || /^(?:left|saw that|looked closely at)\b/.test(e.label || '') || ['use', 'browse', 'radio'].includes(e.kind))).map((e) => stems(e.label))].some((w) => share(a.w, w) >= Math.max(3, Math.ceil(a.w.size * 0.4)));
    if (!done && (!best || when.length > best.n)) best = { n: when.length, s: a.s, span: when.at(-1) - when[0], key: [...a.w].sort().slice(0, 4).join('-') };
  }
  return best;
}
export const againLines = (m, now) => { const b = saidAgain(m, now); return b ? [`You have come back to this in ${b.n} of your thoughts, and it is still not done: “${clip(b.s, 200)}” Either let it be the very next thing you do, or let it go and think of something else. There is no harm in letting it go, and it does not have to be said again.`] : []; };

// Engine refusals occur after the thought has been accepted, so they need not
// be in the mind's lastProblems. Only repeat a reason that is still true now;
// a visitor leaving, a cooldown ending, or a new location clears the cue.
export function blockedPlanLines(sim, m, now) {
  const p = life.pose(sim, now);
  if (p.sleeping || life.atSail(sim)) return [];
  const s = { ...sim, t: now, pos: { x: p.x, z: p.z } }, recent = (m.events || []).filter(e => e.kind === 'refused' && now >= e.t && now - e.t < 90 * MIN);
  const seen = new Set(), reasons = [];
  const add = (step, last) => {
    if (!step) return;
    const why = life.refusal(s, step);
    if (!why || why.toLowerCase() !== String(last).toLowerCase() || seen.has(why)) return;
    seen.add(why); reasons.push(why);
  };
  for (const e of recent.slice(-25).reverse()) {
    const why = String(e.text || '');
    if (/^(?:you have (?:only just been to say hello to this visitor|already said hello to Quill)|Quill is in your burrow already|nobody is visiting right now)/i.test(why)) {
      if (sim.act?.kind !== 'greet') add({a:'greet'},why);
    } else if (/^Quill is not close enough to hear you right now$/i.test(why)) add({a:'say',text:'Quill, hello'},why);
    else {
      const k = /^you have done use:([a-z]+) too often just now$/i.exec(why);
      if (k && life.PLACES[k[1]]) add({a:'use',place:k[1]},why);
      else if (/^you have only just been sitting and thinking$/i.test(why)) add({a:'think'},why);
    }
  }
  return reasons.length ? [`These recent attempts were turned away, and the reason is still true at this moment: ${reasons.slice(0,3).map(x => x.replace(/[.!?]+$/,'')).join('; ')}. You can choose a different step for now, or revisit it when something has changed. A greeting already made does not need to be made again just because you remember planning it.`] : [];
}
