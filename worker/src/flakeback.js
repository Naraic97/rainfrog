// one time, on 29 December: his last good flake went to chips at the fire just before flint was made to last twice as long. By the wear as it is now it would have been half used,
// so he has it again like that, in the same place in his pack. Only if it is still the very chips it became. And a name left at the shrine with a full stop on the end loses it
const AT = 1798557849997;
const plain = (i) => (/[^.]\.$/.test(i.name || '') ? { ...i, name: i.name.slice(0, -1) } : i);
export function flakeBack(m) {
  if (m.flakeBack1) return m; const W = m.workshop, o = { ...m, flakeBack1: 1, ...(W && (W.items || []).some((i) => plain(i) !== i) ? { workshop: { ...W, items: W.items.map(plain) } } : {}) };
  const it = (m.pack || []).find((p) => p.id === 'p21' && p.at === AT && p.chips && p.name === 'a pinch of flint chips'); if (!it) return o;
  const { chips, model, done, base, feel, now: was, ...rest } = it;
  return { ...o, pack: m.pack.map((p) => (p === it ? { ...rest, name: 'a sharp flint flake', note: 'struck off a piece of flint. It has a thin, sharp edge', traits: ['sharp', 'hard', 'brittle'], cut: 0.5, worn: 5 } : p)) };
}
