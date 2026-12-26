// One time: things that were told, or stood on the island, and never were. His own thoughts are his, and stay as they are.
// Three tries at a fire were written down as a go at a platform of forked sticks he had read about, and it went out of his mind untried.
// And one little speaker, carried out from the bench three times, was each time made into a new thing beside it, while the speaker was still on the bench.
const PLATFORM = 1798266242184, SPEAKER = 'n67', MADE = /^used speaker to make (?:a quiet sound-stone|a quiet listening spot|a rain drum set out)/i;
export function neverWas(m, now) {
  if (m.neverWas1) return m;
  const e = (m.events || []).find((x) => x.t === PLATFORM && x.kind === 'learned' && /four forked sticks/.test(x.text || '')), bad = (m.creations || []).filter((c) => c.from === SPEAKER && c.kind === 'own'), gone = new Set(bad.map((c) => c.id)), at = new Set(bad.map((c) => c.madeAt));
  const title = e && (e.label.match(/“(.+)”/) || [])[1], W = m.workshop;
  return { ...m, neverWas1: 1,
    ...(bad.length ? { creations: m.creations.filter((c) => !gone.has(c.id)) } : {}),
    events: (m.events || []).filter((x) => x !== e && !(x.kind === 'workshop' && MADE.test(x.label || ''))),
    ...(W && bad.length ? { workshop: { ...W, history: (W.history || []).filter((h) => !MADE.test(h.text || '')) } } : {}),
    ...(m.story ? { story: m.story.filter((s) => !(s.at === PLATFORM && s.kind === 'found') && !(s.kind === 'made' && at.has(s.at))).map((s) => (s.kind === 'found' && /^Took from “/.test(s.text || '') ? { ...s, kind: 'read' } : s)) } : {}),
    ...(e && title && !m.fromBook ? { fromBook: { title, text: e.text, at: now, goes: [] } } : {}) };
}
