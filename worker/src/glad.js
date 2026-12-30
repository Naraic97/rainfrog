// A fire that he made himself, after all that had come to nothing, is a thing to be glad of. His body knows it at once: his heart goes, he sits up tall, and what he was uneasy about is further off.
// What he thinks of it is his own. He is told what he did and how long it had been, and no more.
import { forFire, howFar } from './flames.js';
import { KEEP_EVENTS } from './steady.js';
const MIN = 60_000, H = 60 * MIN, FRESH = 3 * H, AGAIN = 6 * H; // several fires in one afternoon are not a triumph each
export const lastFlame = (m, now) => { const f = (m.flames || []).at(-1); return f && f.at <= now && now - f.at < FRESH ? f : null; };
const before = (m, f) => (m.flames || []).filter((x) => x.at < f.at).at(-1) || null;
const now48 = (t, f) => f.at - t.t < 48 * H;
export function hardWon(m, f) { const b = before(m, f), n = (m.tries || []).filter((t) => t && t.t < f.at && t.t > (b ? b.at : 0) && now48(t, f) && forFire(t) && howFar(t.what) < 4).length; return { goes: n, since: b ? f.at - b.at : null }; }
export function gladStep(sim, m, now) {
  const f = lastFlame(m, now); if (!f || m.gladFor === f.at) return { sim, m }; const w = hardWon(m, f), old = w.since != null && w.since < AGAIN && w.goes < 2; m = { ...m, gladFor: f.at }; if (old) return { sim, m };
  const words = w.goes >= 2 ? ['proud', 'delighted'] : ['proud'];
  return { sim: { ...sim, felt: { words, at: Math.max(now, sim.t || 0) } }, m: { ...m, ...(m.nerves ? { nerves: { ...m.nerves, v: Math.round((m.nerves.v || 0) * 0.4 * 10) / 10 } } : {}), events: [...(m.events || []), { t: now, kind: 'feeling', label: 'proud of the fire he made', text: `His heart is going fast and he is sitting up tall.${w.goes ? ` It had come to nothing ${times(w.goes)} before.` : ''}` }].slice(-KEEP_EVENTS) } };
}
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
export function gladLines(m, now) {
  const f = lastFlame(m, now); if (!f) return []; const w = hardWon(m, f), ago = Math.round((now - f.at) / MIN);
  return [`${ago < 4 ? 'Just now' : ago < 90 ? `${ago} minutes ago` : 'A few hours ago'} you made a real flame, yourself, with your own hands.${w.goes ? ` The goes before it had come to nothing, ${times(w.goes)}.` : ''}${w.since > 24 * H ? ` It was your first in ${Math.round(w.since / (24 * H)) === 1 ? 'a day' : `${Math.round(w.since / (24 * H))} days`}.` : ''}${ago < 45 ? ' Your heart still beats quicker when you think of it.' : ''}`];
}
