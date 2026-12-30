// His body changes with what he does with it, slowly, over weeks: arms from hauling and digging, legs from rough ground and swimming, wind from any of it. What is not used goes again.
// None of it is shown anywhere, and he is told no number. He tires less, comes off better when something goes for him, and now and then notices that a thing has become easy.
import { K } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
const H = 3600_000, BASE = 0.1, FADE = 21 * 24, r4 = (v) => Math.round(v * 10000) / 10000, clamp = (v) => Math.max(0, Math.min(1, v));
const HEAVY = /\b(haul\w*|drag\w*|heav\w*|lift\w*|carry\w*|push\w*|roll\w*|dig\w*|chop\w*|fell\w*|pull\w*|pound\w*|knead\w*|climb\w*)\b/i;
// What the cold does to somebody who keeps meeting it: over a week or two it takes his warmth a little more slowly and wears on him less. It never makes him safe in it: numb is numb (NUMB, docs/life.js).
// Mild days take it away again, sooner than strength goes. Being numb teaches him nothing
const COLD_FADE = 10 * 24;
export const harderBy = (v, warm, hours) => (!(warm < 46) ? v * 0.5 ** (hours / COLD_FADE) : warm < life.NUMB ? v : v + (1 - v) * (warm < life.SHIVERS ? 0.01 : 0.007) * hours);
export const coldKeeps = (m) => 1 - 0.2 * (((m && m.body) || {}).cold || 0); // how fast his warmth goes, against how fast it went at first
export const coldBites = (m) => 1 - 0.3 * (((m && m.body) || {}).cold || 0); // and how much shivering takes out of him
// What his hands have done often they do with less: he does not grip so hard, and slips less. Each kind of movement for itself, and it goes when he leaves it for a month or more.
// It has no say in what comes of a go: that is for the things themselves
const MOVES = { spin: /\b(spin\w*|spun|twirl\w*|drill\w*)\b/i, cut: /\b(cut\w*|scrap(?:e|es|ing)|shav(?:e|es|ing)|carv\w*|whittl\w*|slic\w*|saw\w*|split\w*|sharpen\w*)\b/i, strike: /\b(strik\w*|struck|knock\w*|hammer\w*|chip\w*|pound\w*)\b/i, tie: /\b(twist\w*|weav\w*|plait\w*|tie|ties|tying|lash\w*|bind\w*|wind|winds|winding|wrap\w*|knot\w*|sew\w*|stitch\w*)\b/i, press: /\b(knead\w*|press\w*|daub\w*|smear\w*|shap\w*|dig\w*|pack\w*)\b/i }, KNACK_FADE = 30 * 24;
export const movesIn = (t) => Object.keys(MOVES).filter((k) => MOVES[k].test(String(t || '')));
export const knackOf = (m, text) => Math.max(0, ...movesIn(text).map((k) => ((m && m.body && m.body.knack) || {})[k] || 0));
const learnt = (knack, text) => { const o = { ...knack }; for (const k of movesIn(text)) o[k] = r4((o[k] || 0) + (1 - (o[k] || 0)) * 0.05); return o; };
// what he had been through before any of this was kept: the goes he remembers, and the times he shivered that are still written down
const before = (m) => ({ cold: r4(Math.min(0.35, 0.03 * (m.events || []).filter((e) => e && e.kind === 'feeling' && e.label === 'began to shiver').length)), knack: (m.tries || []).reduce((k, t) => learnt(k, t && t.intent), {}), goAt: ((m.tries || []).at(-1) || {}).t || 0 });
export const fresh = () => ({ arms: BASE, legs: BASE, wind: BASE, tough: 0 });
export const bodyOf = (m) => ({ ...fresh(), ...(m.body || {}) });
// the same work does less and less for him the stronger he is
const grow = (v, hours) => v + (1 - v) * 0.008 * hours, fade = (v, hours) => BASE + (v - BASE) * 0.5 ** (hours / FADE);
const NOTICED = { arms: ['Your arms do not ache after work the way they used to.', 'Things that were too heavy for you once are only heavy now.'], legs: ['You are hardly out of breath at the top of a slope that used to stop you.', 'Your legs push off harder than they did. You notice it getting up a bank.'], cold: ['The cold does not get into you as quickly as it did when the frost first came.', 'You have been cold so often that you know it. It is still cold, and it takes longer to get to your belly.'], hands: ['Your hands know this kind of work by now. You do not hold so tight, and you are less tired after it.'], wind: ['You can keep at a thing longer than you once could before you have to sit down.', 'You get to the end of a long job and there is still something left in you.'] };
export function bodyStep(sim, m, now) {
  const b0 = bodyOf(m), dt = Math.max(0, Math.min(1, (now - (b0.at || now)) / H)), p = life.pose(sim, now), out = Math.hypot(p.x, p.z) > 15.5 * K; let b = { ...(b0.knack ? b0 : { ...b0, ...before(m) }), at: now }, s = sim;
  const last = (m.tries || []).at(-1), heavy = !!last && now - last.t < 6 * 60_000 && HEAVY.test(last.intent || '');
  const does = { arms: ['dig', 'place'].includes(p.mode) ? 0.7 : p.mode === 'swim' ? 0.6 : 0, legs: p.mode === 'swim' ? 1 : p.mode === 'walk' ? (out ? 1.4 : 0.35) : 0, wind: 0 }; const at = !!last && now - last.t < 6 * 60_000 ? knackOf({ body: b }, last.intent) : 0, handy = at || (last && now - last.t < 6 * 60_000 && movesIn(last.intent).length) ? 1 : 0; if (heavy) does.arms += 1.5; else if (handy) does.arms += 0.5; does.wind = Math.max(does.arms, does.legs) * 0.8;
  for (const k of ['arms', 'legs', 'wind']) b[k] = r4(clamp(grow(fade(b[k], dt), does[k] * dt)));
  for (const t of (m.tries || []).slice(-6)) if (t && t.t > (b.goAt || 0)) b = { ...b, knack: learnt(b.knack, t.intent), goAt: t.t };
  if (dt) b.knack = Object.fromEntries(Object.entries(b.knack).map(([k, v]) => [k, v * 0.5 ** (dt / KNACK_FADE)]));
  b.cold = p.sleeping ? b.cold : harderBy(b.cold || 0, m.warm ?? 60, dt);
  if (at && s.needs && !p.sleeping) s = { ...s, needs: { ...s.needs, rest: Math.min(100, s.needs.rest + dt * (life.START_NEED / life.NEED_HOURS.rest) * 0.5 * at) } };
  // tiring less: some of what the work took is not taken
  if (does.wind && s.needs && !p.sleeping) s = { ...s, needs: { ...s.needs, rest: Math.min(100, s.needs.rest + dt * (life.START_NEED / life.NEED_HOURS.rest) * 0.6 * Math.max(0, b.wind - BASE)) } };
  // now and then he notices. Each only once
  const told = b.told || []; for (const k of Object.keys(NOTICED)) [0.35, 0.6].forEach((at, i) => { const id = `${k}${i}`, v = k === 'hands' ? Math.max(0, ...Object.values(b.knack)) : b[k]; if (NOTICED[k][i] && v >= at && (k !== 'hands' || handy && knackOf({ body: b }, last.intent) >= at) && !told.includes(id) && !(b.felt && now - b.felt.at < 24 * H)) b = { ...b, told: [...(b.told || []), id], felt: { at: now, text: NOTICED[k][i] } }; });
  return { sim: s, m: { ...m, body: b } };
}
export const harden = (m, by) => { const b = bodyOf(m); return { ...m, body: { ...b, tough: r4(clamp(b.tough + by * (1 - b.tough))) } }; };
export const bodyLines = (m, now) => (m.body && m.body.felt && now - m.body.felt.at < 10 * H ? [m.body.felt.text] : []);
