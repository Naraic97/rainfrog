// A strung bow is a thin stick and a cord. A little wet in the wood does not stop it: it springs back, its cord is tight, and it turns what it is looped round. It is only when it is
// wet all through that it goes slack. Mizzle nursed his in his lap from 28 to 29 December because "not quite dry" was all he was ever told of it.
export const STRUNG = /\b(?:strung|fire) bow\b/i, FIT = 45;
export const isBow = (i) => !!i && STRUNG.test(i.name || '') && !/\bbroken\b/i.test(i.name);
const wet = (i) => (Number.isFinite(i.wet) ? i.wet : 14), WETNESS = /\b(?:damp|wet|dull|slack|not quite dry|dr(?:y|ies|ying))\b/i;
// what he said of a wet bow is not read back to him when the bow he has is fit to use
export const staleBow = (m, s) => /\bbow\b/i.test(s) && WETNESS.test(s) && [...(m.pack || []), ...((m.workshop || {}).items || []), ...(m.out || []).filter((o) => !o.gone)].some((i) => isBow(i) && wet(i) < FIT);
// one time: twelve hours in a warm lap have dried it, and he finds it so
const PLAYED = /^playing the small strung bow: It was damp and slack/i, SAT = /^sit beside the small strung bow to see if it dries/i;
export function bowDry(m, now) {
  if (m.bowDry1) return m; const o = { ...m, bowDry1: 1 }, bow = (m.pack || []).find((i) => isBow(i) && wet(i) >= 22 && wet(i) < FIT); if (!bow) return o;
  const { cold, ...rest } = bow, dry = { ...rest, wet: 16, key: 'dry', ...(bow.dear ? { dear: { ...bow.dear, why: String(bow.dear.why || '').replace(/,? (?:and I want it near me )?while it dries\b/i, '') } } : {}) };
  o.pack = m.pack.map((i) => (i === bow ? dry : i)); o.events = [...(m.events || []), { t: now, kind: 'weathered', label: 'felt the small strung bow over, and it has dried in his lap: it springs back, and its cord is tight', text: null }];
  const said = (l) => l.by === 'hands' && (PLAYED.test(l.text || '') || SAT.test(l.text || '')); o.lessons = [...(m.lessons || []).filter((l) => !said(l)), { at: now, by: 'hands', times: 1, text: 'the small strung bow, after hours in his lap: It has dried. It springs back when it is pulled, and its cord is tight.' }];
  return o;
}
