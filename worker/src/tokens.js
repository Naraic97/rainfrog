// What each kind of asking really uses, day by day, so that saving can go by what is so and not by a guess. Kept with his health, and nothing he ever reads.
// For each job of a day: n answers, i tokens read, o tokens written (thinking counts as written), c how many were cut off at the limit. The model's name is kept because they cost differently.
export const KEEP_DAYS = 10;
const num = (x) => Math.max(0, Math.round(Number(x) || 0));
export function noteTokens(health, job, model, usage, stop, day = new Date().toISOString().slice(0, 10)) {
  if (!usage) return;
  const days = health.tokens || {}, k = `${job}|${model}`, d = { ...(days[day] || {}) }, x = d[k] || { n: 0, i: 0, o: 0, c: 0 };
  d[k] = { n: x.n + 1, i: x.i + num(usage.input_tokens) + num(usage.cache_read_input_tokens) + num(usage.cache_creation_input_tokens), o: x.o + num(usage.output_tokens), c: x.c + (stop === 'max_tokens' ? 1 : 0) };
  const all = { ...days, [day]: d }; health.tokens = Object.fromEntries(Object.keys(all).sort().slice(-KEEP_DAYS).map((q) => [q, all[q]]));
}
// Small moments (a remark about a page, or which shelf a thing goes on) want little working out. An older small model does not know the word, and would refuse the whole question
export const effortFor = (effort, model) => (effort && !/haiku-4|sonnet-4-5/.test(model) ? { output_config: { effort } } : {});

// A thing he has found again, told in the very same words as one that is already drawn, looks the same: it is not drawn a second time.
// Never for what he made himself, or what has been changed since, for no two of those are alike
const bare = (n) => String(n || '').toLowerCase().replace(/^(an?|the|some)\s+/, '').replace(/\s+/g, ' ').trim();
const own = (i) => !!(i.made || i.kind || i.art || i.was || i.fired || (i.done || []).length || (i.model && i.model.since));
export function drawnBefore(m, it, version) {
  if (own(it) || !bare(it.note)) return null;
  const like = [...(m.pack || []), ...(m.out || []), ...((m.workshop && m.workshop.items) || [])].find((o) => o.id !== it.id && !own(o) && o.model && o.model.v === version && (o.model.parts || []).length && (o.wood || null) === (it.wood || null) && bare(o.name) === bare(it.name) && bare(o.note) === bare(it.note));
  return like ? structuredClone(like.model) : null;
}
