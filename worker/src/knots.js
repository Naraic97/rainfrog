// A knot is only as good as what it is tied in. Green stems are fat with water; as that goes they get thinner, and a knot that was tight round them is then
// tight round nothing. Skin and sinew go the other way: they draw up as they dry and set like wood. Pulling a knot tight again takes the slack out of it.
// None of this is told to him. He finds a knot that held yesterday and slides today.
const DRAWS = /\b(rawhide|hides?|skins?|sinews?|gut)\b/i, SPUN = /\b(cord|cordage|rope|string|twine|thong|thread|yarn)\b/i;
export const BINDS = ['fibre', 'cord', 'hide', 'withy', 'grass'];
// how far a knot has gone slack. Above nought it is loose, below it is gripping harder than when he drew it
export function slack(i) {
  if (!i || !i.knot) return 0; const gone = i.knot.wet - (Number.isFinite(i.wet) ? i.wet : i.knot.wet), n = i.name || '';
  return DRAWS.test(n) ? -Math.abs(gone) * (gone > 0 ? 1 : 0) + (gone < -30 ? 22 : 0) : gone * (SPUN.test(n) ? 0.45 : 1);
}
export const SLIPS = 34, GIVES = 15;
// what can be seen of it without touching it
export const seen = (i) => { const s = slack(i); return !i || !i.knot ? '' : s >= SLIPS ? '. The knot in it hangs open a little' : s <= -30 && DRAWS.test(i.name || '') ? '. The knot in it has sunk in and gone hard' : ''; };
const TIES = /\b(tie|tying|ties|bind|binding|lash|lashing|hitch|knotting|(?:make|another|new|second|fresh) (?:a )?(?:\w+ )?knot|knot (?:it|them|two|one|the|together))\b/i, UNDO = /\b(untie|undo|unpick|unknot|loosen|take (?:out|apart) the knot)\b/i, PULL = /\b(knots?|tied|strands|joined|pull\w*|tug\w*|yank\w*)\b/i;
// how: what the item becomes when something has been done to it (carry.worked). kind and wet: from weathering
export function work(req, items, { worked, kindOf, wetOf }, now) {
  const said = String(req.intent || ''), R = (fact, edit = {}) => ({ used: [], made: [], edit, fact }), tied = items.find((i) => i.knot), tie = TIES.test(said) && !UNDO.test(said);
  if (tie) {
    const dead = items.find((i) => kindOf(i.name).id === 'fibre' && wetOf(i) < 20 && !(i.marks || []).includes('loosened'));
    return dead ? R('It would not go round. At the first bend the skin split, at the second the whole stem did, and there were two stiff ends in his hands where the knot should have been.') : null;
  }
  if (!tied) return null; const s = slack(tied), hide = DRAWS.test(tied.name || ''), keep = (how, knot) => { const w = worked({ ...tied, base: tied.base !== undefined ? tied.base : tied.note || '', done: (tied.done || []).filter((d) => !/\b(knot|tied)\b/i.test(d.now || '')) }, how, now); return { [tied.id]: { note: w.note, done: w.done, base: w.base, knot } }; }, drawn = { ...tied.knot, wet: Math.round(wetOf(tied) * 10) / 10, at: now };
  if (UNDO.test(said)) return s <= -12 ? R('He worked at it with both hands and then with his mouth. It has swallowed itself, and there is no end to get hold of.') : R(s >= GIVES ? 'It fell open almost before he had begun.' : 'He pushed the loop back through itself, a little at a time, and it came undone.', keep('the knot has been undone, and the strands are apart', undefined));
  if (!PULL.test(said) || /\b(cut|slice|saw|burn|twist|peel|split|soak|eat|roll)\b/i.test(said)) return null;
  const bend = /\bbend\w*\b/i.test(said) && kindOf(tied.name).id === 'fibre' ? (wetOf(tied) >= 45 ? ' The rest of it bends and springs back.' : wetOf(tied) >= 22 ? ' The rest of it folds over and stays where it is put.' : ' The rest of it cracks along the skin when it is bent.') : '';
  if (s >= SLIPS) return R(`He pulled, and there was nothing there to pull against. The end slid back through the loop and out, and the two strands came apart in his hands. The bend of the knot is still in them, but it is wider than they are now.${bend}`, keep('the knot slid out when it was pulled, and the strands are apart. The shape of it is still in them', undefined));
  if (s >= GIVES) return R(`It gave. The end crept back through the loop by the width of a finger, and then it bit and stopped. There is less of the tail showing than there was.${bend}`, keep('the knot in it slid a little when it was pulled, and then held', drawn));
  if (hide && s <= -20) return R(`Nothing moved at all. It has drawn itself in and gone as hard as a stone, and he could sooner break the strand than shift it.${bend}`, keep('the knot in it has drawn up hard and does not move', tied.knot));
  if (s <= -15) return R(`It held, and harder than before. The strands have swelled against each other and there is no daylight through the loop.${bend}`, keep('the knot in it has swelled tight and holds', tied.knot));
  return R(`It drew down on itself and held.${bend}`, keep('the knot in it was pulled tight and held', drawn));
}
// after a try: if he tied something and it stayed tied, the knot is as wet as the thing was
export function note(pack, ids, req, what, { kindOf, wetOf }, now) {
  if (!TIES.test(String(req.intent || '')) || !/\b(knot\w*|tied|ties|lash\w*|bound|binds?|hitch\w*|joined)\b/i.test(what) || /\b(slip(?:s|ped)? (?:out|free|apart|undone)|undone|will not hold|would not hold|does not hold|did not hold|snap\w*|falls? apart|fell apart|came apart|comes apart)\b/i.test(what)) return pack;
  return pack.map((i) => (ids.includes(i.id) && BINDS.includes(kindOf(i.name).id) ? { ...i, knot: { wet: Math.round(wetOf(i) * 10) / 10, at: now } } : i));
}
// one time: the knot he has been carrying in his vines. He drew it tight again on the morning of the 23rd, half dry, and it held
// and the pad Quill made him, which was dry when it was given and was taken for something freshly picked
export const dryPad = (m) => (m.padDry ? m : { ...m, padDry: true, pack: (m.pack || []).map((i) => (/\bbark-shred pad\b/i.test(i.name || '') && i.wet > 40 ? { ...i, wet: 18, key: 'dry', dampH: 0, peak: undefined } : i)) });
export function carried(m) { if (m.knotWet) return m; return { ...m, knotWet: true, pack: (m.pack || []).map((i) => (!i.knot && /\bvines\b/i.test(i.name || '') && (i.done || []).some((d) => /knot/i.test(d.now || '')) ? { ...i, knot: { wet: Math.min(34.2, Number.isFinite(i.wet) ? i.wet : 34.2), at: 1798013260297 } } : i)) }; }

// one time: his stone rim was drawn with glass in it, because he owns a jar. It is stones and mud, and is drawn again
export const noGlass = (m) => (m.rimDrawn ? m : { ...m, rimDrawn: true, creations: (m.creations || []).map((c) => ((c.mats || []).includes('glass') ? { ...c, designOk: false, designTries: 0 } : c)) });
