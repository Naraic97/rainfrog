// What each kind of asking really uses, day by day, so that saving can go by what is so and not by a guess. Kept with his health, and nothing he ever reads.
// For each job of a day: n answers, i tokens read, o tokens written (thinking counts as written), c how many were cut off at the limit; of i, r were remembered from the time before (a tenth of the price) and w were put by to be remembered (twice the price). The model's name is kept because they cost differently.
export const KEEP_DAYS = 10;
const num = (x) => Math.max(0, Math.round(Number(x) || 0));
export function noteTokens(health, job, model, usage, stop, day = new Date().toISOString().slice(0, 10)) {
  if (!usage) return;
  const days = health.tokens || {}, k = `${job}|${model}`, d = { ...(days[day] || {}) }, x = d[k] || { n: 0, i: 0, o: 0, c: 0 }, r = num(usage.cache_read_input_tokens), w = num(usage.cache_creation_input_tokens);
  d[k] = { n: x.n + 1, i: x.i + num(usage.input_tokens) + r + w, o: x.o + num(usage.output_tokens), c: x.c + (stop === 'max_tokens' ? 1 : 0), ...(r || x.r ? { r: (x.r || 0) + r } : {}), ...(w || x.w ? { w: (x.w || 0) + w } : {}) };
  const all = { ...days, [day]: d }; health.tokens = Object.fromEntries(Object.keys(all).sort().slice(-KEEP_DAYS).map((q) => [q, all[q]]));
}
// The part of the asking that never changes is remembered for an hour, and each asking within the hour keeps it another. He thinks about every twelve minutes, so five minutes would be too short
export const keptFor = (system, steady) => (steady && steady.length < system.length && system.startsWith(steady) ? [{ type: 'text', text: steady, cache_control: { type: 'ephemeral', ttl: '1h' } }, { type: 'text', text: system.slice(steady.length) }] : system);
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

// a number of minutes out of the settings; missing or nonsense means the old behaviour
export function minutesSetting(raw, fallback, min = 1, max = 60) {
  const n = Number(raw);
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}
