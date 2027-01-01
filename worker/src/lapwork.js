// Quiet hours at home. Left to himself in there he takes up something that lies near and turns it over in his hands, and what he finds in it is true of that thing as it is now.
// Or his hands go back to something he likes: scratching marks in the earth, twisting a bit of fibre, tapping his drum. Over the days they get better at it.
// Nobody tells him what any of it is good for: he is told what his hands found, and no more.
import * as life from '../../docs/life.js';
import { traitsNow, wetOf } from './weathering.js';
import { pigmentOf, surfaceOf } from './art.js';
import { isCoal } from './coals.js';
import { isStore } from './stores.js';
import { bookIn } from './present.js';
import { slim } from './hands.js';
import { namedFully } from './trial.js';
import { practiseOn, makeLearners, skillsOf } from './brain.js';
const H = 3600_000, KEEP = 40, lower = (s) => String(s || '').toLowerCase(), many = (n) => /^(?:some|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/i.test(n) || /(?<!s)s$/i.test(lower(n).replace(/\b(?:of|with|in|off)\b.*$/, '').trim());
const the = (n) => `the ${lower(n).split(',')[0].replace(/^(?:a|an|the|some|my) /, '')}`, cap = (s) => s[0].toUpperCase() + s.slice(1);
const STONE = /\b(?:stones?|pebbles?|flint|slate)\b/i, WOOD = /\b(?:sticks?|twigs?|pegs?|wood)\b/i;
const bedAt = life.homeSpot('bed'), inBed = (o) => !(o.y > 0.3) && Math.hypot(o.x - bedAt.x, o.z - bedAt.z) < 0.7;
// what lies in there with him, and what he has on him
export const nearHim = (m) => [...(m.pack || []), ...(m.out || []).filter((o) => o.place === 'burrow' && !o.gone && Number.isFinite(o.x) && !inBed(o))].filter((i) => i.name && !isStore(i) && !i.live && !bookIn(i) && !/\bbooks?\b/i.test(i.name));

// all there is to find in a thing with nothing but his hands: { k, say }
export function findings(i, near = []) {
  const t = new Set(traitsNow(i)), wet = wetOf(i), n = the(i.name), p = many(i.name), it = p ? 'they' : 'it', is = p ? 'are' : 'is', s = (v) => (p ? v : `${v}s`), out = [], add = (k, say) => out.push({ k, say: cap(say) });
  const face = near.find((o) => o.id !== i.id && surfaceOf(o) === 'stone' && wetOf(o) < 40), wood = near.find((o) => o.id !== i.id && WOOD.test(o.name) && traitsNow(o).length && !o.dear);
  if (isCoal(i) && wet < 40) { add('mark', `${n} ${s('come')} off on your fingers, and leave${p ? '' : 's'} them black`); if (face) add('line', `${p ? 'one of ' : ''}${n}, drawn across ${the(face.name)}, leaves a black line on it. A thumb smears it and does not take it all away`); }
  else if (/\bclay\b/i.test(i.name) && pigmentOf(i) && wet >= 18) add('mark', `${n} ${s('leave')} a smear on your fingers, and ${s('take')} the print of them`);
  if (wet >= 45) add('damp', `${n} ${is} damp right through, and heavier for it`);
  if (STONE.test(i.name) && t.has('hard')) { add('cold', `${n} ${is} cold at first, and take${p ? '' : 's'} a long while to warm in your hands`); if (wood) add('dent', `${n}, pressed on ${the(wood.name)}, make${p ? '' : 's'} a dent in the wood. The wood does nothing to ${p ? 'them' : 'it'}`); }
  if (t.has('hollow')) add('hollow', `tapped with a claw, ${n} ${s('sound')} of the empty space inside`);
  if (t.has('sharp')) add('sharp', `there is an edge on ${n} that catches in the skin of a finger before you press`);
  if (t.has('fibrous')) add('threads', `${n} ${is} all threads lying side by side, and one of them can be teased loose at the end`);
  if (t.has('springy')) add('spring', `bent a little and let go, ${n} ${s('go')} back to how ${it} ${p ? 'were' : 'was'}`);
  if (t.has('sticky')) add('sticky', `${n} ${s('hold')} on to a finger, and ${s('let')} go slowly`);
  if (t.has('soft') && !t.has('sticky')) add('soft', `${n} ${s('give')} under a finger`);
  if (t.has('light')) add('light', `${n} ${s('weigh')} hardly anything in the hand`);
  if (t.has('heavy') && wet < 45) add('heavy', `${n} ${is} heavier in the lap than ${it} look${p ? '' : 's'}`);
  if (t.has('rough')) add('rough', `${n} ${s('grip')} when you rub ${p ? 'them' : 'it'} on your palm, and ${p ? 'do' : 'does'} not slide`);
  if (t.has('smooth')) add('smooth', `${n} ${s('slide')} over your palm without catching anywhere`);
  if (t.has('stiff') && !t.has('springy')) add('stiff', `${n} will not bend for you, however you lean on ${p ? 'them' : 'it'}`);
  return out;
}
const felt = (m) => (Array.isArray(m.lapFelt) ? m.lapFelt : Array.isArray(m.felt) ? m.felt : []), /* `m.felt` belongs to feel.js, which keeps a line of words there */ had = (m, i) => new Set(felt(m).filter((f) => f.id === i.id).map((f) => f.k));
// the next thing he would take up: not the one he had last, and one with something still to find in it
export function lapThing(m) {
  const near = nearHim(m), last = (i) => Math.max(0, ...felt(m).filter((f) => f.id === i.id).map((f) => f.at)), l = near.map((i) => ({ i, f: findings(i, near).find((f) => !had(m, i).has(f.k)), at: last(i) })).filter((x) => x.f).sort((a, b) => a.at - b.at);
  return l.length ? l[0] : null;
}

// ---- what his hands go back to by themselves ----
const KINDS = {
  marks: { on: (m) => (m.art || []).length > 0, words: 'drawing marks charcoal picture', doing: ['scratching small marks in the earth floor with a claw, and smoothing them out again', 'scratching rows of small marks in the earth floor', 'scratching shapes in the earth floor, one line to each'] },
  twist: { on: (m, near) => near.some((i) => traitsNow(i).includes('fibrous') && !i.dear) && likes(m, /\b(?:cord|knots?|lashing|fibres?|vines?|string|twist\w*|weav\w*)\b/i), words: 'cord string fibre knots', doing: ['twisting a few loose fibres between his fingers', 'twisting loose fibres, and laying one against another', 'twisting loose fibres evenly, without looking'] },
  drum: { on: (m, near) => near.some((i) => /\bdrum\b/i.test(i.name)) && likes(m, /\b(?:drums?|sounds?|music|rhythm)\b/i), words: 'drum sounds', doing: ['tapping softly at the edge of his drum', 'tapping one slow beat on his drum, over and over', 'tapping a steady soft beat on his drum'] },
};
const likes = (m, re) => (m.interests || []).some((x) => re.test(x.name || '')), skill = (n) => (n >= 24 ? 2 : n >= 8 ? 1 : 0);
export function fiddle(m) {
  const near = nearHim(m), F = m.fiddles || {}, l = Object.keys(KINDS).filter((k) => KINDS[k].on(m, near)).sort((a, b) => ((F[a] || {}).at || 0) - ((F[b] || {}).at || 0)); if (!l.length) return null;
  return { k: l[0], doing: KINDS[l[0]].doing[skill((F[l[0]] || {}).n || 0)] };
}
const BETTER = { marks: ['The marks come out closer to where you mean them now.', 'Your claw goes where you mean it to, and the lines join up.'], twist: ['The fibres stay together a little longer before they spring apart.', 'The fibres lie evenly now, and hold when you let go.'], drum: ['The beat does not wander as much as it did.', 'The beat keeps going by itself now, and your hands are quiet about it.'] };

// what docs/life.js goes by when it picks something for him to do in there
export const atHand = (m) => { const l = lapThing(m), f = fiddle(m); return { ...(l ? { lap: { id: l.i.id, name: the(l.i.name).slice(0, 60) } } : {}), ...(f ? { fiddle: f } : {}) }; };
export function lapStep(sim, m, now) {
  const p = life.pose(sim, now), a = sim.act; if (!a || !(a.kind === 'stay' || a.kind === 'use' && a.place === 'burrow') || now < a.start || now >= a.end || !['turn', 'fiddle'].includes(p.stay) || m.lapAt === a.start) return m;
  const learn = (o, words) => practiseOn(o, makeLearners(skillsOf(sim, o), 'own', words), 1);
  if (p.stay === 'fiddle') {
    const k = String(p.hold || '').replace(/^fiddle:/, ''); if (!KINDS[k]) return m; const F = m.fiddles || {}, n = ((F[k] || {}).n || 0) + 1, up = skill(n) > skill(n - 1);
    return learn({ ...m, lapAt: a.start, fiddles: { ...F, [k]: { n, at: now } }, ...(up ? { events: [...(m.events || []), { t: now, kind: 'feeling', label: 'noticed that his hands have got better at something', text: BETTER[k][skill(n) - 1] }] } : {}) }, KINDS[k].words);
  }
  const id = String(p.hold || '').replace(/^lap:/, ''), near = nearHim(m), i = near.find((x) => x.id === id); if (!i) return m;
  const f = findings(i, near).find((x) => !had(m, i).has(x.k));
  const held = { ...m, lapAt: a.start, ...(m.hands ? {} : { hands: { id: p.hold, act: 'turn', at: a.start, x: Number.isFinite(i.x) ? i.x : p.x, z: Number.isFinite(i.z) ? i.z : p.z, ...(i.y ? { y: i.y } : {}), item: slim(i), shows: i.id } }) };
  // Turning a familiar thing still has a visible action, but invents no discovery.
  if (!f) return held;
  return learn({ ...held, lapFelt: [...felt(m), { id, name: i.name, k: f.k, at: now, say: f.say }].slice(-KEEP), events: [...(m.events || []), { t: now, kind: 'feeling', label: `found something out about ${the(i.name)}`, text: `${f.say}.` }] }, i.name);
}
export function lapLines(m, now) {
  const l = felt(m).filter((f) => now - f.at < 24 * H).slice(-3); return l.length ? [`What your own hands have found lately, sitting at home with nothing else to do: ${l.map((f) => f.say).join('. ')}.`] : [];
}

// ---- "I will take the bow home" ----  Then it goes with him: it is taken up as if he had said so under PICK UP. Only what is on the workshop shelf, only when he
// says it of himself and is on his way home by the same plan, and only when it is plain which thing he means.
const TAKES = /\b(?:i(?:'ll| will| am going to| want to| mean to)|then|and|so|let me)\s+(?:(?:first|then|just|go(?: and)?|to)\s+)*(?:take|bring|carry|fetch|get)\s+([^.;!?]*?)\s*\b(?:(?:back |with me )?(?:home|(?:in)?to (?:the|my) (?:warm )?burrow))\b/gi, NOT = /\b(?:not|never|don't|won't|rather than|instead of|if|might|could)\b/i;
const headOf = (n) => (lower(n).replace(/\b(?:of|with|in|on|from|off)\b.*$/, '').match(/[a-z]+/g) || []).at(-1) || '';
// "the stiff grey stick and the hard knobbly stick are both here. I will take them home", or "I will fetch them now" on the way there and back: they are the things he has just named in full
const THEM = /\b(?:i(?:'ll| will| am going to| mean to)|then|and|so|let me)\s+(?:(?:first|then|just|now|go(?: and)?|to)\s+)*(?:take|bring|carry|fetch|get|pick)\s+(?:up\s+)?(?:them|it|both|these|those|the two)\b/i;
export function takesHome(r, m) {
  if (!(r.intents || []).some((i) => i.a === 'stay' || (['go', 'use'].includes(i.a) && i.place === 'burrow'))) return [];
  const shelf = ((m.workshop || {}).items || []).filter((i) => ['shelf', 'bench'].includes(i.where) && !i.button), all = lower(r.thought), ids = [];
  for (const s of String(r.thought || '').match(/[^.!?;]+/g) || []) for (const x of s.matchAll(TAKES)) {
    if (NOT.test(s.slice(0, x.index + 12)) || NOT.test(x[1])) continue;
    for (const bit of x[1].split(/,|\band\b/i)) {
      const words = new Set(lower(bit.replace(/\b(?:of|with|from|off|on|in)\b.*$/i, '')).match(/[a-z]+/g) || []), fit = shelf.filter((i) => words.has(headOf(i.name))), score = (i) => (lower(i.name).match(/[a-z]{3,}/g) || []).filter((w) => new RegExp(`\\b${w}\\b`).test(all)).length, top = Math.max(0, ...fit.map(score)), best = fit.filter((i) => score(i) === top);
      if (best.length === 1 || (best.length && best.every((i) => lower(i.name) === lower(best[0].name)))) ids.push(best[0].id);
    }
  }
  if (!ids.length) { const S = String(r.thought || '').match(/[^.!?;]+/g) || [], k = S.findIndex((s) => { const x = THEM.exec(s); return x && !NOT.test(s.slice(0, x.index + 12)); }); if (k >= 0) ids.push(...namedFully(S.slice(Math.max(0, k - 2), k + 1).join('. '), shelf).map((i) => i.id)); }
  return [...new Set(ids)].slice(0, 3);
}
