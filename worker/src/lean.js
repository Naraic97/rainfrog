// The page asks how he is twice a minute, and most of what there is to tell has not changed since. So each part of the answer has a short mark, the page says which marks
// it already has, and only the parts that are new are sent (docs/leanstate.js puts them together again).
const mark = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
export function leaner(state, have) {
  if (have === null || have === undefined) return JSON.stringify(state); const had = new Set(String(have).slice(0, 4000).split('.')), marks = {}, body = [], same = [];
  for (const [k, v] of Object.entries(state)) { if (v === undefined) continue; const s = JSON.stringify(v); if (s.length < 300) { body.push(`${JSON.stringify(k)}:${s}`); continue; } const q = mark(k + s); marks[k] = q; if (had.has(q)) same.push(k); else body.push(`${JSON.stringify(k)}:${s}`); }
  return `{${[...body, `"_marks":${JSON.stringify(marks)}`, `"_same":${JSON.stringify(same)}`].join(',')}}`;
}
