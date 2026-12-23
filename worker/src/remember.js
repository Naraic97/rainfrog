// What comes back to him. He keeps far more than he can have in his head at once: the last few things he found out are always there, and older ones return when something
// in front of him or on his mind has to do with them. They are his own words from the time, and nothing is added to them.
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
  if (near.length) out.push(`Something you used to want: ${near.map((w) => w.text).join('; ')}. You have not spoken of it for a while. You may have done it since, or it may not matter to you now.`);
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
