// His own company. Making something with his hands, and playing, take the edge off being alone, and so does a creature he knows sitting by him. None of it does the work of
// somebody to talk to: the less lonely he is the less there is in it for him, and past SOLO there is nothing at all.
import { FAMILIAR } from './friends.js';
const MIN = 60_000;
export const SOLO = 65, MAKING = 10, PLAYING = 10, TAPPING = 5, BESIDE = 5, MAKE_GAP = 15 * MIN;
const MADE = /^(?:tried|made|finished building|added to|wove|carved)\b/i, NOT = /\b(?:eat|eating|taste|tasting|drink|drinking|swallow)\b/i;
// how much of it reaches him: all of it when he is really lonely, and none once he is well enough
export const room = (social) => Math.max(0, Math.min(1, (SOLO - social) / 40));
export function companyStep(sim, m, now) {
  const S = m.solo; if (!S) return { sim, m: { ...m, solo: { seen: now, madeAt: 0 } } };
  // what was done since the last look, up to but not including this moment, since more of this moment may still be to come
  const since = (m.events || []).filter((e) => e.t >= S.seen && e.t < now), next = { ...S, seen: now }; let social = sim.needs.social, own = 0, what = null; const ease = (n) => { const x = n * room(social); social += x; return x; };
  for (const e of since) {
    if (e.kind === 'make' && MADE.test(e.label || '') && !NOT.test(e.label) && e.t - (next.madeAt || 0) >= MAKE_GAP) { next.madeAt = e.t; own += ease(MAKING); what = 'made'; }
    if (e.kind === 'music') { own += ease(/^(?:played|made up)/.test(e.label || '') ? PLAYING : TAPPING); what = 'played'; }
  }
  // somebody he knows, doing something close by
  for (const r of Object.values(m.folk || {})) if ((r.bond || 0) >= FAMILIAR) for (const x of r.moments || []) if (x.seen && x.at >= S.seen && x.at < now) ease(BESIDE);
  if (own >= 3) { next.at = now; next.what = what; }
  return { sim: social === sim.needs.social ? sim : { ...sim, needs: { ...sim.needs, social } }, m: { ...m, solo: next } };
}
// how it felt, for a little while afterwards
export function companyLines(m, now) {
  const S = m.solo; if (!S || !S.at || now - S.at > 40 * MIN) return [];
  return [S.what === 'played' ? 'There is still something of what you played going round in you, and the quiet does not feel so big.' : 'You were so taken up with what your hands were doing that for a while you forgot how quiet it was.'];
}
