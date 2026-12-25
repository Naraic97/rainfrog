// His body changes with what he does with it, slowly, over weeks: arms from hauling and digging, legs from rough ground and swimming, wind from any of it. What is not used goes again.
// None of it is shown anywhere, and he is told no number. He tires less, comes off better when something goes for him, and now and then notices that a thing has become easy.
import { K } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
const H = 3600_000, BASE = 0.1, FADE = 21 * 24, r4 = (v) => Math.round(v * 10000) / 10000, clamp = (v) => Math.max(0, Math.min(1, v));
const HEAVY = /\b(haul\w*|drag\w*|heav\w*|lift\w*|carry\w*|push\w*|roll\w*|dig\w*|chop\w*|fell\w*|pull\w*|pound\w*|knead\w*|climb\w*)\b/i;
export const fresh = () => ({ arms: BASE, legs: BASE, wind: BASE, tough: 0 });
export const bodyOf = (m) => ({ ...fresh(), ...(m.body || {}) });
// the same work does less and less for him the stronger he is
const grow = (v, hours) => v + (1 - v) * 0.008 * hours, fade = (v, hours) => BASE + (v - BASE) * 0.5 ** (hours / FADE);
const NOTICED = { arms: ['Your arms do not ache after work the way they used to.', 'Things that were too heavy for you once are only heavy now.'], legs: ['You are hardly out of breath at the top of a slope that used to stop you.', 'Your legs push off harder than they did. You notice it getting up a bank.'], wind: ['You can keep at a thing longer than you once could before you have to sit down.', 'You get to the end of a long job and there is still something left in you.'] };
export function bodyStep(sim, m, now) {
  const b0 = bodyOf(m), dt = Math.max(0, Math.min(1, (now - (b0.at || now)) / H)), p = life.pose(sim, now), out = Math.hypot(p.x, p.z) > 15.5 * K; let b = { ...b0, at: now }, s = sim;
  const last = (m.tries || []).at(-1), heavy = !!last && now - last.t < 6 * 60_000 && HEAVY.test(last.intent || '');
  const does = { arms: ['dig', 'place'].includes(p.mode) ? 0.7 : p.mode === 'swim' ? 0.6 : 0, legs: p.mode === 'swim' ? 1 : p.mode === 'walk' ? (out ? 1.4 : 0.35) : 0, wind: 0 }; if (heavy) does.arms += 1.5; does.wind = Math.max(does.arms, does.legs) * 0.8;
  for (const k of ['arms', 'legs', 'wind']) b[k] = r4(clamp(grow(fade(b[k], dt), does[k] * dt)));
  // tiring less: some of what the work took is not taken
  if (does.wind && s.needs && !p.sleeping) s = { ...s, needs: { ...s.needs, rest: Math.min(100, s.needs.rest + dt * (life.START_NEED / life.NEED_HOURS.rest) * 0.6 * Math.max(0, b.wind - BASE)) } };
  // now and then he notices. Each only once
  const told = b.told || []; for (const k of Object.keys(NOTICED)) [0.35, 0.6].forEach((at, i) => { const id = `${k}${i}`; if (b[k] >= at && !told.includes(id) && !(b.felt && now - b.felt.at < 24 * H)) b = { ...b, told: [...(b.told || []), id], felt: { at: now, text: NOTICED[k][i] } }; });
  return { sim: s, m: { ...m, body: b } };
}
export const harden = (m, by) => { const b = bodyOf(m); return { ...m, body: { ...b, tough: r4(clamp(b.tough + by * (1 - b.tough))) } }; };
export const bodyLines = (m, now) => (m.body && m.body.felt && now - m.body.felt.at < 10 * H ? [m.body.felt.text] : []);
