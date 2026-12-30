// What he has learnt by doing, set side by side. He used to remember only the last few goes, so what had once worked dropped out of his head, and five goes that all ended the same way
// filled it. Here every go is kept, short: what he did, what he had, whether it came off and how it ended. When something like it is on his mind the ones that came off are put next to
// the last one that did not. All of it is his own memory. What it means, and what he does with it, is his to find: nothing here says what to try, or names a thing he never used.
import { forFire, howFar } from './flames.js';
import { stems } from './remember.js';
import { conditionOf, wetOf } from './weathering.js';
import { wentWrong } from './journey.js';
import * as life from '../../docs/life.js';
const KEEP = 120, DAY = 24 * 3600_000, clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n), k = c.lastIndexOf(' '); return `${c.slice(0, k > n * 0.6 ? k : n)}…`; };
// spinning wood in something with something dry packed in is a go at fire, whether or not he says so
const atFire = (t) => forFire(t) || (/\b(?:spin\w*|twirl\w*|drill\w*)\b/i.test(t.intent || '') && /\b(?:pegs?|sticks?|spindle|wood)\b/i.test(t.intent) && /\b(?:shavings|notch|hoof|cup|tinder)\b/i.test(t.intent));
const tidy = (s) => clip(String(s || '').replace(/^(?:tried |I(?:'ll| will| want to| mean to) )?(?:to )?/i, '').replace(/,? (?:to see|and (?:watch|see))\b.*$/i, '').replace(/[….\s]+$/, ''), 150);
// the end of it is what he learns from: the last two sentences of what he saw
const ending = (s) => { const x = String(s || '').replace(/\s*Now holding:.*$/, '').match(/[^.!?]+[.!?]+/g) || [String(s || '')]; return clip(x.slice(-2).join(' '), 230); };
// ---- how a go came out ----  An object in his hands is not the same as what he wanted it for. What the island settled goes first, then what he saw, and where neither says it is left unsaid.
export const OUTCOMES = ['worked', 'partly', 'not', 'waiting', 'unknown'];
// some things are not over when his hands stop: whether it dries, whether it roots. Asking after a thing that has dried already is no waiting
const DRIES = /\b(?:if|whether|which|how|until|till|see)\b[^.;]{0,40}\b(?:dries|dry out|hardens?)\b|\bto (?:dry|harden)\b(?! \w+ (?:sticks?|grass|wood))|\blet (?:\w+ ){1,4}dry\b|^(?:to )?dry (?:the|my|it|them|this)\b/i, AS_DRY = /\b(?:as|when|once|while) (?:it|they|the \w+) (?:dry|dries|is drying|hardens?)\b/i, OVER = /\b(?:had (?:its |some )?time|ha(?:s|ve) (?:now )?(?:dried|hardened)|now that)\b/i;
const GROWS = /\b(?:plant|sow|press|push|bury|poke|tuck|set|stick)\w*\b[^.]*\b(?:seeds?|cutting|acorns?|bulbs?|nuts?|pips?|spores?)\b|\b(?:seeds?|cutting|acorns?|bulbs?)\b[^.]*\b(?:roots?|sprouts?|takes? hold|grows?)\b/i;
const waitsFor = (t) => { const s = String(t.intent || ''); return OVER.test(s) ? null : GROWS.test(s) ? 'grow' : AS_DRY.test(s) ? 'look' : DRIES.test(s) ? 'dry' : null; };
const madeOf = (t) => (t.made || []).map((x) => (typeof x === 'string' ? x : x && x.name)).filter(Boolean), TESTS = /\b(?:to|and) (?:see|find out|hear|feel|test)\b|\bwhether\b|\bso (?:that|it)\b/i, COLD = /\b(?:do(?:es)? not|did not|no|nothing) (?:\w+ )?(?:glow\w*|smok\w*|caught|catch\w*)\b/i;
export function outcomeOf(t, fire = atFire(t)) {
  if (OUTCOMES.includes(t.outcome)) return t.outcome; const made = madeOf(t), bad = wentWrong(t.what) || COLD.test(t.what || '');
  if (fire) { const far = howFar(t.what); return far >= 4 ? 'worked' : far === 3 || made.length ? 'partly' : 'not'; } // a red point is on the way to a fire, and is not one
  if (!made.length && !bad && waitsFor(t)) return 'waiting';
  if (t.got === true) return 'worked'; if (t.got === false || bad) return made.length ? 'partly' : 'not';
  const W = stems(t.intent); return made.length && !TESTS.test(t.intent || '') && made.some((n) => [...stems(n)].some((w) => W.has(w))) ? 'worked' : 'unknown';
}
// goes from before this was kept say only whether something came of them, and an object was enough for that. Nothing is made of them that their own words do not bear out
export const wentOf = (g) => g.out || (g.ok ? (g.made && !g.fire ? 'unknown' : 'worked') : g.fire ? (howFar(g.end) === 3 ? 'partly' : 'not') : wentWrong(g.end) ? 'not' : 'unknown');
// where he was and what it was like, in a few words
export function aroundNow(sim, p, place, byFire) {
  const w = life.weatherInfo(sim.weather), home = life.inHome(p), inn = home || life.inCafe(p);
  return [home ? 'in your burrow' : life.inCafe(p) ? 'in the cafe' : place ? `at ${place}` : 'out in the open', ...(w ? [inn ? '' : w.word, w.cold ? 'cold' : w.hot ? 'hot' : '', inn ? '' : life.windWord(sim.weather)] : []), byFire ? 'by a fire' : ''].filter(Boolean).join(', ');
}
// how things were, short: only what is not as such a thing always is
const bare = (n) => clip(String(n || '').split(/,| with /i)[0].replace(/^(?:an?|the|some|his|my) /i, ''), 34), howWas = (t) => clip([t.around, ...(t.conditions || []).filter((c) => c.key && !['plain', 'as', 'made'].includes(c.key) && !new RegExp(`\\b${c.key}\\b`, 'i').test(c.name)).slice(0, 4).map((c) => `the ${bare(c.name)} ${c.key}`)].filter(Boolean).join('; '), 170);
const DRY = /^(?:dry|threads|firm)$/, SPOILT = /^(?:rotten|slumped|gone)$/;
export function keepGoes(m, now = null) {
  const since = m.goesAt || 0, add = []; let at = since;
  for (const t of m.tries || []) {
    if (!t || !t.t || t.t <= since || !t.intent || !t.what) continue; at = Math.max(at, t.t); const fire = atFire(t), made = madeOf(t), how = howWas(t); let out = outcomeOf(t, fire), w = out === 'waiting' ? waitsFor(t) || 'grow' : null; const wet = w && w !== 'grow' ? (t.conditions || []).filter((c) => !DRY.test(c.key)) : [];
    if (w && w !== 'grow' && !wet.length) { out = 'unknown'; w = null; } // it was dry when he began, so its being dry later would say nothing
    add.push({ at: t.t, did: tidy(t.intent), end: ending(t.what), ok: out === 'worked', out, ...(fire ? { fire: 1 } : {}), ...(made.length ? { made: made.slice(0, 2) } : {}), ...(how ? { how } : {}), ...(t.guess ? { guess: clip(t.guess, 120) } : {}), ...(w ? { waits: { for: w, on: w === 'grow' ? (t.ids || []).slice(0, 5) : wet.slice(0, 3).map((c) => ({ id: c.id, name: c.name })) } } : {}) });
  }
  const goes = at === since ? m.goes || [] : [...(m.goes || []), ...add].slice(-KEEP), done = now ? goes.map((g) => (g.out === 'waiting' ? settle(m, g, now) : g)) : goes, moved = done.some((g, i) => g !== goes[i]);
  return at === since && !moved ? m : { ...m, goesAt: at, goes: moved ? done : goes };
}
// what he waited for is settled by what he has seen of it since, and never by what has gone on where he was not. After three days, or with the thing gone, it is not known
function settle(m, g, now) {
  const { waits, ...rest } = g, end = (out, came) => ({ ...rest, out, ok: out === 'worked', ...(came ? { came: clip(came, 150) } : {}) }), W = waits || {}; if (!W.on || now - g.at > 3 * DAY) return end('unknown');
  if (W.for === 'grow') {
    const c = (m.creations || []).find((x) => x.kind === 'plant' && W.on.includes(x.from) && Math.abs((x.madeAt || 0) - g.at) < 60_000); if (!c || !c.sawLook) return g;
    if (/\b(?:dead|gone)\b/i.test(c.sawLook)) return end('not', c.sawLook); return !W.was ? { ...g, waits: { ...W, was: c.sawLook } } : W.was !== c.sawLook && !/\bwilting\b/i.test(c.sawLook) ? end('worked', c.sawLook) : g;
  }
  for (const o of W.on) {
    const pack = (m.pack || []).find((i) => i.id === o.id), away = pack ? null : (m.out || []).find((i) => i.id === o.id && !i.gone) || ((m.workshop || {}).items || []).find((i) => i.id === o.id || i.name === o.name), c = pack ? conditionOf(pack) : away && away.seen && away.seen.at > g.at ? away.seen : null; if (!c) continue;
    const spoilt = SPOILT.test(c.key); if (spoilt || c.key === 'cracked' || DRY.test(c.key)) return end(W.for === 'look' ? 'unknown' : spoilt ? 'not' : c.key === 'cracked' ? 'partly' : 'worked', `${o.name}: ${c.text}`);
  }
  return g;
}
const like = (a, b) => { if (a.fire || b.fire) return !!(a.fire && b.fire); const A = stems(a.did), B = stems(b.did); let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.max(1, Math.min(A.size, B.size)) >= (n >= 2 ? 0.45 : 0.5) && (n >= 2 || Math.max(A.size, B.size) <= 4); };
const same = (a, b) => { const A = stems(a), B = stems(b); let n = 0; for (const w of A) if (B.has(w)) n++; return !!A.size && !!B.size && n / Math.max(A.size, B.size) >= 0.7; };
const FAILED = new Set(['not', 'partly']), SAID = { worked: 'It did what you wanted', partly: 'Only part of it came off', not: 'It did not come off' };
// one go as it was: what he did, how things were, what he had thought would happen, and what did. What made the difference is not said
export const evidence = (g, did = 130, end = 170) => `${SAID[wentOf(g)]}: ${clip(g.did, did)}.${g.how ? ` How it was: ${g.how}.` : ''}${g.guess ? ` You had thought: "${g.guess.replace(/[.\s"]+$/, '')}".` : ''} ${clip(g.came || g.end, end)}`.trim();
export function sideBySide(m, now, cue = null) {
  const G = (m.goes || []).filter((g) => now - g.at < 6 * DAY || wentOf(g) === 'worked'), near = [...G].reverse().filter((g) => { if (!FAILED.has(wentOf(g)) || now - g.at > 2 * DAY) return false; if (!cue) return true; let n = 0; for (const w of stems(g.did)) if (cue.has(w)) n++; return n >= 2; });
  for (const last of near.slice(0, 4)) { const got = beside(m, G, last); if (got.length) return got; } return [];
}
const NO_PROOF = 'This is only what happened. It does not prove what made the difference.';
function beside(m, G, last) {
  const kin = G.filter((g) => g !== last && like(g, last)), good = kin.filter((g) => wentOf(g) === 'worked');
  if (good.length) return [`Looking back over your own goes at this, side by side:\n${[...good.slice(-2), last].map((g) => `- ${evidence(g)}`).join('\n')}\n${NO_PROOF}`];
  // the flames he had before goes were kept are told with his fires (flames.js), so here they are only named
  if (last.fire && (m.flames || []).length) return [`Beside your goes that ended in a flame, this is the last one at it:\n- ${evidence(last)}\n${NO_PROOF}`];
  const bad = [...kin.filter((g) => FAILED.has(wentOf(g))), last]; if (bad.length < 3) return []; const ends = []; for (const g of [...bad].reverse()) if (!ends.some((x) => same(x.end, g.end))) ends.push(g);
  return [`You have gone at something like this ${bad.length} times, and it has not done what you wanted yet. ${ends.length === 1 ? 'It ended the same way every time' : `It ended ${ends.length > 2 ? 'in several ways' : 'in two ways'}`}:\n${ends.slice(0, 3).map((g) => `- ${evidence(g, 100, 130)}`).join('\n')}`];
}
// the last few things his hands found out, with those that ended alike told once: so there is room for what else he found out
export function distinct(lessons, n) {
  const got = []; for (const l of [...lessons].reverse()) { const came = (t) => String(t).split(': ').slice(1).join(': ') || String(t), k = got.find((g) => came(g.l.text).length > 40 && same(came(g.l.text), came(l.text))); if (k) k.more += l.times || 1; else if (got.length < n) got.push({ l, more: 0 }); else break; }
  return got.reverse().map(({ l, more }) => (more ? { ...l, alike: more } : l));
}

// Capture observable item conditions before the trial, not after its effects. Old
// records without these snapshots remain useful observations, but cannot prove that
// circumstances have stayed the same.
export function trialConditions(items) {
  return (items || []).slice(0,8).map(i=>({id:i.id,name:clip(i.name,80),key:conditionOf(i).key,wet:Math.round(wetOf(i)),note:clip(i.note,100)}));
}
const sameIds=(a,b)=>a.length===b.length && a.every(i=>b.some(j=>i.id===j.id));
const unchanged=(a,b)=>sameIds(a,b)&&a.every(i=>b.some(j=>j.id===i.id&&i.name===j.name&&i.key===j.key&&Math.abs(i.wet-j.wet)<=4&&i.note===j.note));
// A change in a previously used item is evidence, not a prediction that the next
// attempt will work. Away from the pack use only a later firsthand observation,
// never the unseen current moisture/state of something left elsewhere.
export function observedTrialChange(m, now, matches = () => true, already = []) {
  const held = new Map((m.pack || []).map(i => [i.id, { key: conditionOf(i).key, text: conditionOf(i).text, at: now }]));
  for (const i of [...(m.workshop?.items || []), ...(m.out || [])].filter(i => !i.gone && !i.wild && !i.button)) {
    if (!held.has(i.id) && i.seen?.key && i.seen?.text && Number.isFinite(i.seen.at)) held.set(i.id, i.seen);
  }
  const checked = new Set();
  for (const t of [...(m.tries || [])].reverse()) {
    if (!Number.isFinite(t.t) || t.t > now || now - t.t > 7 * DAY || !matches(t) || !Array.isArray(t.conditions)) continue;
    const relevant = ['not', 'partly', 'waiting'].includes(outcomeOf(t));
    for (const c of t.conditions) {
      if (!c.id || checked.has(c.id)) continue;
      checked.add(c.id); // do not resurrect an older condition after using it again
      const seen = held.get(c.id);
      if (!relevant || !seen || seen.at <= t.t || seen.at > now || !c.key || seen.key === c.key) continue;
      const key = [t.t, c.id, seen.key].join(':');
      if (already.includes(key)) continue;
      return { key, text: `When you tried "${tidy(t.intent)}", ${c.name} was ${c.key}. When you last had it before you, it was ${seen.text}. That is a change, not proof of what will happen next.` };
    }
  }
  return null;
}
export function retryEvidence(m,now,cue) {
  const held=[...(m.pack||[]),...(m.workshop?.items||[]),...(m.out||[]).filter(i=>!i.gone)];
  const missedFire=t=>atFire(t)&&/\b(?:make|start|light|get|kindle) (?:a |the |my |some )?(?:fire|flame)\b/i.test(t.intent||'')&&howFar(t.what)<4;
  const failed=(m.tries||[]).filter(t=>(t.got===false||missedFire(t))&&!t.made?.length&&Array.isArray(t.conditions)&&t.conditions.length&&now-t.t<2*DAY&&t.t<=now);
  for (const latest of failed.slice(-8).reverse()) {
    if(cue&&[...stems(latest.intent)].filter(w=>cue.has(w)).length<2) continue;
    const found=latest.conditions.map(c=>held.find(i=>i.id===c.id));
    if(found.some(i=>!i)) continue;
    const current=trialConditions(found);
    const similar=failed.filter(t=>same(t.intent,latest.intent)&&sameIds(t.conditions,latest.conditions));
    if(similar.length<2) continue;
    const repeated=similar.filter(t=>unchanged(t.conditions,current));
    if(repeated.length>=2) return [`You have already tried ${clip(latest.intent,130)} at least ${repeated.length} times with these same things in much the same observed condition. The last recorded result: ${clip(latest.what,160)}. Their condition has not noticeably changed; that does not rule out practice, chance, or a different way of using them.`];
  }
  return [];
}
