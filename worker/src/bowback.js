// one time: his bow was taken for a stick that had been struck too often, because every go at blowing on a glow was counted as a blow. It was never struck.
// He has it again, and what was told of it, and of the goes after it, is what comes of drawing a bow with nothing standing in it
const BROKE = 1798329236297, AFTER = [1798330110482, 1798330984888], CRACK = / ?It cracked right through\./, MISSED = /\s*\((?:there is )?none made yet\)/;
const TURNED = 'He drew the bow back and forth, and the loop went round nothing. The peg lay there with its notch open, and there was nothing standing in it to turn. It did not grow warm.';
export const LASHED = { name: 'lashed bow stick', note: "A straight brown stick bound along the tip of the strung bow with reed cord. The binding is lumpy and holds firm, and the old ribbon still makes the bow's curve.", at: 1798313387512, uses: 0, traits: ['stiff', 'long', 'dry', 'light'], made: true, chose: 'Because the smooth brown wood bends a long way and comes back, and the ribbon slid off its ends each time.',
  src: { by: 'made', at: 1798313387512, how: "when he set out to lash the reed cord from the smooth brown stick's end to the strung bow's end, to see whether the bend holds the loop better than the slipping ribbon" },
  model: { v: 3, rope: { k: 'cord', as: 'tangle', n: 3, dry: 1, knot: 'tight', woods: ['#94744c', '#7f6243', '#a08057'] }, parts: [] },
  madeOf: { what: 'Wood and reeds', how: 'He made it from a straight smooth stick, a small strung bow and a reed fibre cord. The small strung bow was a springy stick held in a curve by a ribbon tied from one end to the other. He had made the reed fibre cord from some rough reed fibres.' } };
export function bowBack(m) {
  if (m.bowBack1) return m; const o = { ...m, bowBack1: 1 }, go = (m.tries || []).find((t) => t && t.t === BROKE && CRACK.test(t.what || '')); if (!go) return o;
  const piece = (i) => i && i.at === BROKE && /^two short pieces of stick$/.test(i.name || ''), W = m.workshop || {}, everywhere = [...(m.pack || []), ...(m.out || []), ...(W.items || [])]; let back = everywhere.some((i) => /\bbow\b/i.test(i.name || ''));
  const mend = (i) => { if (!piece(i) || back) return i; back = true; const at = Object.fromEntries(['id', 'x', 'y', 'z', 'wet', 'where', 'from', 'lastUsedAt'].filter((k) => i[k] !== undefined).map((k) => [k, i[k]])); return { ...LASHED, ...at }; };
  if (m.pack) o.pack = m.pack.map(mend); if (m.out) o.out = m.out.map(mend); if (W.items) o.workshop = { ...W, items: W.items.map(mend) };
  if (!back) { const n = m.packNext || 1; o.pack = [...(o.pack || []), { id: `p${n}`, wet: 13, ...LASHED }]; o.packNext = n + 1; }
  const told = (at, was) => (at === BROKE ? String(was || '').replace(CRACK, '') : AFTER.includes(at) ? TURNED : was), said = (s) => String(s || '').replace(MISSED, '');
  o.tries = m.tries.map((t) => (!t || (t.t !== BROKE && !AFTER.includes(t.t)) ? t : { ...t, intent: said(t.intent), what: told(t.t, t.what), ...(t.sc ? { sc: { ...t.sc, end: 'same', after: 'It did not grow warm.' } } : {}) }));
  if (m.events) o.events = m.events.map((e) => (e.kind === 'make' && (e.t === BROKE || AFTER.includes(e.t)) ? { ...e, label: said(e.label), text: told(e.t, e.text) } : e));
  if (m.lessons) o.lessons = m.lessons.map((l) => (l.at === BROKE || AFTER.includes(l.at) ? { ...l, text: `${said(String(l.text).split(': ')[0]).replace(/\s*\(there$/, '')}: ${TURNED}` } : l));
  if (m.projects && m.projects.list) o.projects = { ...m.projects, list: m.projects.list.map((p) => ({ ...p, steps: (p.steps || []).map((s) => (s.at === BROKE || AFTER.includes(s.at) ? { ...s, did: said(s.did), came: told(s.at, s.came) } : s)) })) };
  return o;
}
