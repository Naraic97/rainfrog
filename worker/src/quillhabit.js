// What Quill does without stopping to think. Most of a hedgehog's night is habit: he hunts, follows his nose, digs, sits and watches, and does not make up his mind about any of it.
// He stops to think when there is something to think about: something was said to him, he has been far, tried something or found something, his legs want a long walk, or his other place or his home is on his mind.
// And however quiet it is, he thinks every so often all the same, so that his mind is never only his feet.
const MIN = 60_000;
export const MULL_EVERY_MS = 45 * MIN;
// what wants an idea of his own, or is too big to be done out of habit
const WANTS_THOUGHT = new Set(['own', 'home', 'camp', 'campsleep', 'move', 'trip']);
// after these, there is something to be said about how it went
const TELLING = new Set(['own', 'home', 'camp', 'campsleep', 'move', 'trip', 'errand', 'make']);
const latest = (l) => ((l || []).at(-1) || {}).at || 0;
const words = (s) => new Set(String(s || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 4)));
// has anything come his way since he last thought?
export const stirred = (q) => { const t = q.mulledAt || 0; return [latest(q.talks), latest(q.watched), latest(q.read), latest(q.whispers), latest(q.replies), (q.trip || {}).at || 0, q.reply ? q.reply.at || 0 : 0].some((x) => x > t) || (q.did || []).some((d) => d.at > t && (TELLING.has(d.kind) || (d.kind === 'search' && (d.sc || {}).end === 'got'))); };
// nothing new, and he has not long since had a think: he need not stop for another
export const settled = (q, now) => (q.thoughts || []).length > 0 && now - (q.mulledAt || 0) < MULL_EVERY_MS && !stirred(q);
// what he does next out of habit, or null when he had better think
export function habit(q, could, deeds, now, rnd = Math.random) {
  if (!settled(q, now) || !could.length) return null;
  if (WANTS_THOUGHT.has(could[0])) return null; // a long walk, his other place: that is for him to settle
  if (['errand', 'gather', 'make', 'hunt', 'fetch'].includes(could[0])) return could[0]; // he has made up his mind already, or his belly has
  const l = could.filter((k) => !WANTS_THOUGHT.has(k)); if (!l.length) return null;
  // what he is taken up with draws him
  const mine = words((q.interests || []).map((i) => i.name).join(' ')), pull = l.map((k) => 1 + 2 * [...words(`${k} ${deeds[k].say} ${deeds[k].what}`)].filter((w) => mine.has(w)).length);
  let x = rnd() * pull.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) { x -= pull[i]; if (x <= 0) return l[i]; } return l.at(-1);
}
