// What comes back to him. He keeps far more than he can have in his head at once: the last few things he found out are always there, and older ones return when something
// in front of him or on his mind has to do with them. They are his own words from the time, and nothing is added to them.
import { staleBow } from './bowdry.js';
import { pagesInMind } from './tomind.js';
import { READ_BEFORE } from './readbefore.js';
const SMALL = new Set('about after again along also another anything around back because been before being below beside between both came come could does doing down each either even ever every from found gave give goes going have here hold holds into itself just keep kept know last left like little long look looked made make many more most much near never next nothing once only other over rather same seem seen should small some something still take than that their them then there these they thing things this those through time together tried trying under until very want wanted well were what when where whether which while will with without would your hand hands'.split(' '));
export const stems = (s) => new Set(String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !SMALL.has(w)).map((w) => w.replace(/(?:ings?|ies|es|s|ed)$/, '').slice(0, 7)).filter((w) => w.length > 2));
// how much a memory has to do with what is at hand. A word that is in everything he remembers says little, and a rare one says a lot
function weights(all) { const n = {}; for (const t of all) for (const w of stems(t)) n[w] = (n[w] || 0) + 1; return (w) => 1 / Math.sqrt(n[w] || 1); }
const score = (text, cue, wt) => { let s = 0; for (const w of stems(text)) if (cue.has(w)) s += wt(w); return s; };
export function cueOf(sim, m, wants = []) {
  const T = (m.thoughts || []).slice(-2).map((t) => t.text), held = (m.pack || []).slice(-8).map((i) => i.name), news = (m.gifts || []).filter((g) => !g.seenAt).map((g) => g.text || ''), plan = (sim.queue || []).map((q) => q.text || q.thing || '');
  return stems([...T, ...held, ...news, ...plan, ...wants].join(' '));
}
export function comesBack(sim, m, memory, now, inMind = []) {
  const D = (memory && memory.interests) || {}, wants = (D.wants || []).map((w) => w.text), cue = cueOf(sim, m, wants), L = m.lessons || [], old = L.filter((l) => !inMind.includes(l)), out = []; if (!cue.size) return out;
  const wt = weights(L.map((l) => l.text)), hits = old.map((l) => [score(l.text, cue, wt), l]).filter(([s]) => s >= 0.55).sort((a, b) => b[0] - a[0] || b[1].at - a[1].at).slice(0, 4).map(([, l]) => l).sort((a, b) => a.at - b.at);
  if (hits.length) out.push('Older things you found out, that come back to you now:\n' + hits.map((l) => `- ${l.by === 'page' ? '(from a page) ' : l.by === 'friend' ? '(a friend told you) ' : l.by === 'radio' ? '(from the radio) ' : ''}${l.text}`).join('\n'));
  // what he once wanted and has not spoken of since: when it has to do with now, or now and then for no reason, the way old wishes do
  const past = (D.pastWants || []).filter((w) => w && w.text), pw = weights(past.map((w) => w.text)), near = past.map((w) => [score(w.text, cue, pw), w]).filter(([s]) => s >= 0.9).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, w]) => w), H = Math.floor(now / 3600_000);
  if (!near.length && past.length && H % 3 === 0) near.push(past[Math.floor(H / 3) % past.length]);
  const still = near.filter((w) => !staleBow(m, w.text)); if (still.length) out.push(`Something you used to want: ${still.map((w) => w.text).join('; ')}. You have not spoken of it for a while. You may have done it since, or it may not matter to you now.`);
  const all = D.interests || [], last = Math.max(0, ...all.map((i) => i.last || 0)), quiet = all.filter((i) => (i.last || 0) < last - 3 && score(i.name, cue, () => 1) >= 1).slice(0, 4).map((i) => i.name);
  if (quiet.length) out.push(`Things you used to be more taken with, that this puts you in mind of: ${quiet.join(', ')}.`);
  return out;
}
// one time: what his hands found out before there was room to keep it is still in the story of his days, so it is put back
export function backfill(m) {
  if (m.lessonsBack) return m; const L = m.lessons || [], first = L.length ? Math.min(...L.map((l) => l.at || Infinity)) : Infinity, have = new Set(L.map((l) => l.text.slice(0, 60)));
  const more = (m.events || []).filter((e) => e.kind === 'make' && e.t < first && e.text && /^tried /.test(e.label || '') && !/\btile\b/i.test(`${e.label} ${e.text}`)).map((e) => ({ at: e.t, by: 'hands', times: 1, text: `${e.label.replace(/^tried (?:to )?/, '').replace(/\.\.\.$/, '')}: ${e.text}`.slice(0, 260) })).filter((l) => !have.has(l.text.slice(0, 60)));
  return { ...m, lessonsBack: 1, lessons: [...more, ...L].slice(-200) };
}

// ---- every page he has ever opened ----  the title, how often, and a line of what it said, so that he knows what he has read and can go back to it
const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase(), KEEP_READ = 160;
export function readList(m) {
  let R = m.read || [], B = (m.browsed || []).filter((b) => b.title); const first = !m.read; if (first) R = READ_BEFORE.filter(([, at]) => at >= (m.started || Infinity)).map(([title, at, times]) => ({ title, at, times }));
  for (const b of B) {
    const x = R.find((r) => same(r.title, b.title)), gist = String(b.took || b.extract || '').replace(/^Picking up where it left off:\s*/, '').replace(/\s+/g, ' ').trim().slice(0, 240); if (x && x.at >= b.at && (x.gist || !gist) && (!b.took || x.took)) continue;
    const y = { ...(x || { title: b.title, times: 0 }), at: Math.max(b.at, x ? x.at : 0), times: x ? x.times + (b.at > x.at ? 1 : 0) : 1, ...(gist && (b.took || !(x && x.took)) ? { gist, ...(b.took ? { took: 1 } : {}) } : {}) }; R = x ? R.map((r) => (r === x ? y : r)) : [...R, y];
  }
  return !first && R === m.read ? m : { ...m, read: [...R].sort((a, b) => a.at - b.at).slice(-KEEP_READ) };
}
export function readLines(sim, m, now, held = [], mind = null) {
  const R = m.read || []; if (!R.length) return []; const cue = cueOf(sim, m), wt = weights(R.map((r) => r.title)), back = R.filter((r) => r.gist && !(m.browsed || []).slice(-2).some((b) => same(b.title, r.title)) && !held.some((l) => l.text.startsWith(r.title))).map((r) => [score(`${r.title} ${r.title}`, cue, wt) + score(r.gist, cue, () => 0.2), r]).filter(([s]) => s >= 0.9).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, r]) => r);
  const P = pagesInMind(R, mind);
  return [`${P.more ? 'Pages you have opened at the cafe, the latest and those you are put in mind of' : 'Every page you have opened at the cafe so far'}: ${P.told.map((r) => `${r.title}${r.times > 1 ? ` (${r.times} times)` : ''}`).join('; ')}${P.more ? `; and ${P.more} more, whose names you see again when you are at the cafe` : ''}. They are all still there, and any of them can be opened again.`, ...(back.length ? [`Something you read once that comes back to you now:\n${back.map((r) => `- ${r.title}: ${r.gist}`).join('\n')}`] : [])];
}

// ---- what he has set aside to see what comes of it ----  it is where he put it, and it takes the time it takes
const ASIDE = /\b(?:set|put|leave|lay|place|stand|hang|prop|keep|rest)\b[^.]*\b(?:to (?:dry|harden|set|see|find out|watch)|see (?:whether|if|how)|and (?:see|watch|wait)|dr(?:y|ies|ying)|harden\w*)\b/i;
// work with his hands is not a thing left lying to see what comes of it, whatever words he uses for how he sets it up
const AT_IT = /\b(?:spin\w*|spun|twirl\w*|drill\w*|strik\w*|struck|rub\w*|scrap\w*|shav\w*|carv\w*|whittl\w*|tie|tying|bind\w*|lash\w*|blow\w*|knock\w*|grind\w*|scoop\w*|bend\w*|try the bow)\b/i, isAside = (t) => ASIDE.test(t || '') && !AT_IT.test(t || '');
const alike = (a, b) => { const A = stems(a), B = stems(b); if (!A.size || !B.size) return 0; let n = 0; for (const w of A) if (B.has(w)) n++; return n / Math.min(A.size, B.size); };
const all = (m) => [...(m.pack || []), ...((m.workshop || {}).items || []), ...(m.out || [])], ago = (ms) => (ms < 40 * 60_000 ? 'a short while ago' : ms < 100 * 60_000 ? 'a good while ago' : ms < 4 * 3600_000 ? 'half a day ago' : ms < 9 * 3600_000 ? 'about a day ago' : 'more than a day ago');
export function aside(m, now) {
  const got = []; for (const t of [...(m.tries || [])].reverse()) { if (!t || now - t.t > 26 * 3600_000) break; if ((t.made || []).length || !isAside(t.intent)) continue; const it = all(m).find((i) => (t.names || []).some((n) => n && String(i.name).toLowerCase() === String(n).toLowerCase())); if (it && !got.some((g) => g.it.id === it.id)) got.push({ it, t }); } return got.slice(0, 3);
}
// the first time that he put it there is when it began
const since = (m, g) => Math.min(...(m.tries || []).filter((t) => t && g.t.t - t.t < 26 * 3600_000 && (t.names || []).some((n) => (g.t.names || []).includes(n)) && isAside(t.intent) && alike(t.intent, g.t.intent) >= 0.5).map((t) => t.t));
export function already(m, req, now, look) {
  if (!isAside(req.intent)) return null; const g = aside(m, now).find((x) => (req.ids || []).includes(x.it.id) && alike(x.t.intent, req.intent) >= 0.5); return g ? `You have done that: you put ${g.it.name} there ${ago(now - since(m, g))}, and that is where it is. It is ${look(g.it)}. It goes on by itself, and there is nothing more to do to it for now.` : null;
}
export const asideLines = (m, now, look) => { const g = aside(m, now); return g.length ? [`What you have set aside to see what comes of it (it goes on by itself, whatever else you are doing):\n${g.map((x) => `- ${x.it.name}, put there ${ago(now - since(m, x))}. Just now it is ${look(x.it)}.`).join('\n')}`] : []; };
