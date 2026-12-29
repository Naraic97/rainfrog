// What he has learnt by doing, set side by side. He used to remember only the last few goes, so what had once worked dropped out of his head, and five goes that all ended the same way
// filled it. Here every go is kept, short: what he did, what he had, whether it came off and how it ended. When something like it is on his mind the ones that came off are put next to
// the last one that did not. All of it is his own memory. What it means, and what he does with it, is his to find: nothing here says what to try, or names a thing he never used.
import { forFire, howFar } from './flames.js';
import { stems } from './remember.js';
import { conditionOf, wetOf } from './weathering.js';
const KEEP = 120, DAY = 24 * 3600_000, clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); if (t.length <= n) return t; const c = t.slice(0, n), k = c.lastIndexOf(' '); return `${c.slice(0, k > n * 0.6 ? k : n)}…`; };
// spinning wood in something with something dry packed in is a go at fire, whether or not he says so
const atFire = (t) => forFire(t) || (/\b(?:spin\w*|twirl\w*|drill\w*)\b/i.test(t.intent || '') && /\b(?:pegs?|sticks?|spindle|wood)\b/i.test(t.intent) && /\b(?:shavings|notch|hoof|cup|tinder)\b/i.test(t.intent));
const tidy = (s) => clip(String(s || '').replace(/^(?:tried |I(?:'ll| will| want to| mean to) )?(?:to )?/i, '').replace(/,? (?:to see|and (?:watch|see))\b.*$/i, '').replace(/[….\s]+$/, ''), 150);
// the end of it is what he learns from: the last two sentences of what he saw
const ending = (s) => { const x = String(s || '').replace(/\s*Now holding:.*$/, '').match(/[^.!?]+[.!?]+/g) || [String(s || '')]; return clip(x.slice(-2).join(' '), 230); };
// the things in it, out of his own words for them
const THINGS = 'notch|hoof|cup|bowl|bow|loop|shavings?|grass|cord|string|pegs?|cap|press|vines?|ribbon|reeds?|clay|mud|flint|pebbles?|stones?|slate|bark|moss|leaves|feathers?|hide|rawhide|resin|sand|water|bone|shell|ash|charcoal|knots?|frame|poles?|sticks?|thread|nettles?|fur', WHAT = new RegExp(`\\b(?:${THINGS})\\b`, 'gi'), one = (w) => w.toLowerCase().replace(/^leaves$/, 'leaf').replace(/(?<!gras|pres)s$/, '');
export const thingsIn = (g) => new Set((String(g.did || '').replace(/\b(?:without|not|no|instead of)\b[^,.;]*/gi, ' ').replace(/\bwith (?:the|a|my)? ?(?:sharp )?flint \w+/gi, ' ').replace(/\bstone (cup|bowl)\b/gi, '$1').replace(/\bpeg press\b/gi, 'press').match(WHAT) || []).map(one));
const PLURAL = new Set(['shaving', 'reed', 'vine', 'leaf']), named = (w) => (PLURAL.has(w) ? w === 'leaf' ? 'leaves' : `${w}s` : ['grass', 'cord', 'string', 'clay', 'mud', 'flint', 'bark', 'moss', 'hide', 'rawhide', 'resin', 'sand', 'water', 'ash', 'charcoal', 'thread', 'fur'].includes(w) ? w : `a ${w}`);
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export function keepGoes(m) {
  const since = m.goesAt || 0, add = []; let at = since;
  for (const t of m.tries || []) { if (!t || !t.t || t.t <= since || !t.intent || !t.what) continue; at = Math.max(at, t.t); const fire = atFire(t), made = (t.made || []).map((x) => (typeof x === 'string' ? x : x && x.name)).filter(Boolean); add.push({ at: t.t, did: tidy(t.intent), end: ending(t.what), ok: fire ? howFar(t.what) >= 4 : made.length > 0 || t.got === true, ...(fire ? { fire: 1 } : {}), ...(made.length ? { made: made.slice(0, 2) } : {}) }); }
  return at === since ? m : { ...m, goesAt: at, goes: [...(m.goes || []), ...add].slice(-KEEP) };
}
const like = (a, b) => { if (a.fire || b.fire) return !!(a.fire && b.fire); const A = stems(a.did), B = stems(b.did); let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.max(1, Math.min(A.size, B.size)) >= (n >= 2 ? 0.45 : 0.5) && (n >= 2 || Math.max(A.size, B.size) <= 4); };
const same = (a, b) => { const A = stems(a), B = stems(b); let n = 0; for (const w of A) if (B.has(w)) n++; return !!A.size && !!B.size && n / Math.max(A.size, B.size) >= 0.7; };
export function sideBySide(m, now, cue = null) {
  const G = (m.goes || []).filter((g) => now - g.at < 6 * DAY), near = [...G].reverse().filter((g) => { if (g.ok || now - g.at > 2 * DAY) return false; if (!cue) return true; let n = 0; for (const w of stems(g.did)) if (cue.has(w)) n++; return n >= 2; });
  for (const last of near.slice(0, 4)) { const got = beside(m, G, last); if (got.length) return got; } return [];
}
function beside(m, G, last) {
  const kin = G.filter((g) => g !== last && like(g, last)), good = last.fire ? [...(m.flames || []).map((f) => ({ ...f, ok: true, fire: 1 }))] : kin.filter((g) => g.ok), out = [];
  if (good.length) {
    // the goes that ended in a flame are told elsewhere, each by itself (flames.js), so here it is only what they had in common
    if (!last.fire) out.push(...good.slice(-2).map((g) => `- It came off when you did this: ${g.did}.${g.made ? ` It gave you ${list(g.made)}.` : ''}`)); out.push(`- The last time it did not come off: ${last.did}. ${last.end}`);
    const sets = good.map(thingsIn), all = [...sets[0]].filter((w) => sets.every((s) => s.has(w))), had = thingsIn(last), not = all.filter((w) => !had.has(w)), some = new Set(sets.flatMap((s) => [...s])), odd = [...had].filter((w) => !some.has(w));
    if (all.length && (not.length || odd.length)) out.push(`- ${good.length > 1 ? `In all ${good.length} that came off` : 'In the one that came off'} there was ${list(all.slice(0, 4).map(named))}.${not.length ? ` In the last one there was no ${list(not.slice(0, 3).map((w) => named(w).replace(/^an? /, ''))).replace(/ and /, ' or ')}.` : ''}${odd.length ? ` In the last one there was ${list(odd.slice(0, 3).map(named))}, and in none of the ones that came off.` : ''}`);
    return [`Looking back over your own goes at this, side by side:\n${out.join('\n')}\nThese are differences in the recorded attempts, not proof that any one of those things caused the result or is necessary. What was actually touching, moving or changing can matter more than what was nearby.`];
  }
  const bad = [...kin, last]; if (bad.length < 3) return []; const ends = []; for (const g of [...bad].reverse()) if (!ends.some((x) => same(x.end, g.end))) ends.push(g);
  return [`You have gone at something like this ${bad.length} times, and it has not come off yet. ${ends.length === 1 ? 'It ended the same way every time' : `It ended ${ends.length > 2 ? 'in several ways' : 'in two ways'}`}:\n${ends.slice(0, 3).map((g) => `- ${g.did}: ${g.end}`).join('\n')}`];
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
