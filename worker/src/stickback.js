// one time: pressing the cap down on the peg was counted as a blow, so the notched pale stick he was drilling in broke in two, though nothing had struck it.
// He has it whole again, and nothing is said any more of a crack, there or an hour later when the same mistake was made of a piece that was short already
const BROKE = 1798350306233, SAID = [BROKE, 1798352673614], CRACK = / ?It cracked right through\./g;
export const PALE = { name: 'a pale stick, very light', note: 'Pale and soft, and it weighs almost nothing. There is a notch in one side, with a small round hollow in it, black at the bottom from the peg.', at: BROKE, uses: 0, wood: 'willow', traits: ['stiff', 'long', 'burns'], model: { v: 3, rope: { k: 'cord', as: 'pile', n: 1, dry: 1, woods: ['#c9b98a'], kinds: ['willow'] }, parts: [] } };
export function stickBack(m) {
  if (m.stickBack1) return m; const o = { ...m, stickBack1: 1 }, W = m.workshop || {}; let back = false;
  const mend = (i) => { if (back || !i || i.at !== BROKE && (i.src || {}).at !== BROKE || !/^two short pieces of stick$/.test(i.name || '')) return i; back = true; return { ...PALE, ...Object.fromEntries(['id', 'x', 'y', 'z', 'up', 'wet', 'where', 'from', 'looked', 'ignored', 'place', 'at2', 'leftAt', 'seen', 'lastUsedAt'].filter((k) => i[k] !== undefined).map((k) => [k, i[k]])) }; };
  if (m.pack) o.pack = m.pack.map(mend); if (m.out) o.out = m.out.map(mend); if (W.items) o.workshop = { ...W, items: W.items.map(mend) };
  const mine = (at) => SAID.includes(at), said = (s) => (typeof s === 'string' ? s.replace(CRACK, '') : s);
  if (m.tries) o.tries = m.tries.map((t) => (!t || !mine(t.t) ? t : { ...t, what: said(t.what), ...(t.sc ? { sc: { ...t.sc, end: t.sc.end === 'broke' ? 'same' : t.sc.end } } : {}) }));
  if (m.events) o.events = m.events.map((e) => (mine(e.t) && e.kind === 'make' ? { ...e, text: said(e.text) } : e));
  if (m.lessons) o.lessons = m.lessons.map((l) => (mine(l.at) ? { ...l, text: said(l.text) } : l));
  if (m.projects && m.projects.list) o.projects = { ...m.projects, list: m.projects.list.map((p) => ({ ...p, steps: (p.steps || []).map((x) => (mine(x.at) ? { ...x, came: said(x.came) } : x)) })) };
  return o;
}
