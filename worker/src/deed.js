// What he set out to do, as a plain deed that can follow "to" or "I will", whichever way he began it. A line that only gives a reason is a wish to see if it is so
const LEAD = /^(?:(?:so|and|then|now|next|first)\b[, ]*)*(?:to\s+)?(?:(?:I(?:['’]ll| will| want to| mean to| hope to| am going to|['’]m going to))\s+(?:try (?:to|and) )?)/i;
export const deed = (text) => {
  const s = String(text || '').trim(), x = s.replace(LEAD, '').replace(/^because\s+/i, 'see whether ');
  return x === s ? s : x.charAt(0).toLowerCase() + x.slice(1);
};
// one time: what was written down from such lines before, wherever it was kept
const RIGHT = [[/\btrying to I(?:['’]ll| will) /g, 'trying to '], [/\b(tried|trying)(?: to)? because holds the dust that I think will catch(?: and is the bow that spins it)?/gi, '$1 to see whether the dust would catch'], [/\bbecause holds the dust that I think will catch(?: and is the bow that spins it)?/gi, 'see whether the dust will catch'], [/^Because p\d+ holds the dust/, 'Because the peg holds the dust']];
const right = (v) => (typeof v === 'string' ? RIGHT.reduce((s, [a, b]) => s.replace(a, b), v) : Array.isArray(v) ? v.map(right) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, right(x)])) : v);
export function saidRight(m) {
  if (m.saidRight1) return m; const out = { ...m, saidRight1: 1 };
  for (const k of ['tries', 'events', 'lessons', 'projects', 'pack', 'workshop', 'scenes', 'story', 'nerves', 'flames']) if (m[k]) out[k] = right(m[k]);
  return out;
}
