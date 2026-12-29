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
// mostly: the unchanging part and after it what seldom changes. Remembered as a second piece, so that when it does change the first is still remembered
const KEEP = { cache_control: { type: 'ephemeral', ttl: '1h' } };
export const keptFor = (system, steady, mostly = null) => {
  if (!(steady && steady.length < system.length && system.startsWith(steady))) return system;
  const two = mostly && mostly.length > steady.length && mostly.length < system.length && mostly.startsWith(steady) && system.startsWith(mostly) ? mostly : null;
  return [{ type: 'text', text: steady, ...KEEP }, ...(two ? [{ type: 'text', text: two.slice(steady.length), ...KEEP }] : []), { type: 'text', text: system.slice((two || steady).length) }];
};
// The most he may write in one go. The model thinks first, and what it thinks counts: a whole talk between two creatures, thought over and then written out, does not fit in what is plenty for a thought, and was broken off (or never begun)
export const ROOM = 3000, TALK_ROOM = 8000;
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

// One thought's asking, measured part by part, for the Worker's log (PROMPT_PROFILE = "1"). gauge.js keeps the day's sums by section; this says which single parts were the longest that time.
// Only the fixed names below, section names from the code (marks, as gauge.js has them) and numbers ever come out of here: never a word of what was asked. Letters, not billed tokens
const PROFILE_LABELS = [
  [/^What your own hands have found out/, 'first-hand lessons'],
  [/^What you took from pages/, 'reading lessons'],
  [/^What you have heard people talk about/, 'radio lessons'],
  [/^What a friend told you/, 'friend lessons'],
  [/^Your last (?:live )?thought/, 'recent thoughts'],
  [/^What you have just been reading/, 'current reading'],
  [/^Before that, in the same sitting/, 'earlier reading'],
  [/^Looking back over your own goes|^You have gone at something like this/, 'experiment comparison'],
  [/^What you want:|^What you are interested in/, 'interests and wants'],
  [/^What you have set aside to see/, 'pending experiments'],
  [/^Older things you found out/, 'recalled lessons'],
  [/^Clay things of yours/, 'nearby clay'],
  [/^Everything you make is built/, 'material stock'],
  [/^What your hands can do alone/, 'craft capabilities'],
  [/^Someone left you /, 'visitor notes'],
  [/^Things you have made:/, 'creations'],
  [/^Your latest journal entry/, 'journal'],
];
export const PROFILE_MOST = 12;
export function promptProfile(system, steady, parts, marks = []) {
  const blocks = parts.map((part, i) => {
    const text = String(part ?? ''), within = marks.filter(([from]) => from <= i).at(-1);
    return { label: (PROFILE_LABELS.find(([re]) => re.test(text)) || [])[1] || (within && within[1]) || `part ${i + 1}`, chars: text.length, index: i + 1 };
  });
  const dynamicSystemChars = system.length - steady.length, userChars = parts.join('\n\n').length;
  return {
    systemChars: system.length, stableChars: steady.length, dynamicSystemChars, userChars, dynamicChars: dynamicSystemChars + userChars, parts: blocks.length,
    largest: [{ label: 'dynamic system instructions', chars: dynamicSystemChars, index: 0 }, ...blocks].sort((a, b) => b.chars - a.chars).slice(0, PROFILE_MOST),
  };
}
