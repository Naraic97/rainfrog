// One time: things that were told, or stood on the island, and never were. His own thoughts are his, and stay as they are.
// Three tries at a fire were written down as a go at a platform of forked sticks he had read about, and it went out of his mind untried.
// And one little speaker, carried out from the bench five times, was each time made into a new thing beside it. The last time it was lost itself, so he has it back.
// Any other thing that was only "used", and is still on the bench, was made into something out of nothing in the same way.
import { MARKS } from './shelf.js';
const PLATFORM = 1798266242184, SPEAKER = 'n67', SPRING = 'n96', USED = /^used .+? to make /i;
const BACK = { id: SPEAKER, name: 'speaker', note: 'Small and round, with rows of little holes in the front.', from: 'made', where: 'bench', looked: 8, ignored: 0, src: { by: 'apart', how: 'the worn-out rain frog sound button' }, madeOf: { what: 'Plastic' } };
export function neverWas(m, now) {
  if (m.neverWas1) return m;
  const e = (m.events || []).find((x) => x.t === PLATFORM && x.kind === 'learned' && /four forked sticks/.test(x.text || '')), W = m.workshop, there = (id) => ((W && W.items) || []).find((i) => i.id === id);
  const bad = (m.creations || []).filter((c) => c.kind === 'own' && c.from && ([SPEAKER, SPRING].includes(c.from) || (there(c.from) && there(c.from).used && !MARKS.test(there(c.from).name)))), gone = new Set(bad.map((c) => c.id)), at = [...new Set(bad.map((c) => c.madeAt))], then = (t) => at.some((a) => Math.abs(a - t) < 1000);
  // the day log only goes back so far, and his story keeps the same words for longer
  const told = e ? `${e.label}: ${e.text}` : ((m.story || []).find((s) => s.at === PLATFORM && s.kind === 'found') || {}).text || '', wish = told.match(/“([^”]+)”: ([^]+)$/), lost = bad.some((c) => c.from === SPEAKER) && ![...((W && W.items) || []), ...(m.pack || []), ...(m.out || [])].some((i) => i.id === SPEAKER || i.name === 'speaker');
  return { ...m, neverWas1: 1,
    ...(bad.length ? { creations: m.creations.filter((c) => !gone.has(c.id)) } : {}),
    events: (m.events || []).filter((x) => x !== e && !(x.kind === 'workshop' && USED.test(x.label || '') && then(x.t))),
    ...(W && bad.length ? { workshop: { ...W, items: lost ? [...W.items, { ...BACK, at: now }] : W.items, history: (W.history || []).filter((h) => !(USED.test(h.text || '') && then(h.at))) } } : {}),
    ...(m.story ? { story: m.story.filter((s) => !(s.at === PLATFORM && s.kind === 'found') && !(s.kind === 'made' && then(s.at) && !/^Drew/.test(s.text || ''))).map((s) => (s.kind === 'found' && /^Took from “/.test(s.text || '') ? { ...s, kind: 'read' } : s)) } : {}),
    ...(wish && !m.fromBook ? { fromBook: { title: wish[1], text: wish[2], at: now, goes: [] } } : {}) };
}
