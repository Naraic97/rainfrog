// Drawing a thing he has made or found: what it is, what went into it and how it came out are told to whoever draws it, the drawing is tried on the ground (physics.js), and if it would not
// stand it goes back once with what was wrong. Whatever is still loose after that comes down, and whatever would fall over is drawn lying as it fell.
import { ask } from './brain.js';
import { modelFromText, mendParts, BASE_MATERIALS } from '../../docs/shapes.js';
import { tidyDesign } from './designcheck.js';
import { faults, letFall } from './physics.js';
import { mentioned } from './spend.js';
const bare = (n) => String(n || '').toLowerCase().replace(/^(an?|the|some)\s+/, '').trim(), clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, '')}...`);
const tryOf = (m, it) => (m.tries || []).filter((t) => (t.made || []).some((k) => bare(k) === bare(it.name))).at(-1);
// the stuff in a thing he has made: what he had in his hands when he made it, and what its own name says
export function stuffIn(m, it) { const t = tryOf(m, it), from = [...((t && t.names) || []), it.name, it.base || it.note || ''].join(', '); return [...new Set([...BASE_MATERIALS, ...mentioned(from)])]; }
const LOTS = [['clay', /\bclay\b/i], ['wood', /\b(sticks?|wood\w*|branch\w*|pegs?|plank\w*)\b/i], ['stone', /\b(stones?|flint|slate|pebbles?)\b/i], ['cord and fibre', /\b(cord|vines?|fib(?:re|er)s?|twine|grass|reeds?|woven|basket)\b/i], ['skin', /\b(hide|leather|rawhide|skin)\b/i]];
export function howMade(m, it) {
  const t = tryOf(m, it), out = [], kind = LOTS.find(([, re]) => re.test(it.name || '')); if (t) out.push(`He made it from ${(t.names || []).map(bare).join(', ')}. What he meant to do: ${clip(String(t.intent || ''), 220)}. How it went: ${clip(String(t.what || ''), 300)}`);
  if (it.for) out.push(`What it is for: ${clip(String(it.for), 120)}.`);
  if (kind && (t || it.kind === 'own' || it.made)) { const before = [...(m.creations || []), ...(m.pack || []), ...(m.out || []), ...((m.workshop && m.workshop.items) || [])].filter((x) => x !== it && x.id !== it.id && (x.kind === 'own' || x.made) && kind[1].test(x.name || '') && (x.madeAt || x.at || 0) < (it.madeAt || it.at || 0)).length; out.push(before < 2 ? `It is one of the very first things he has made of ${kind[0]}, and it shows: thick, lopsided, no two sides the same.` : before < 7 ? `He has made ${before} things of ${kind[0]} before this one. It is still rough, but it is even, and its joints are where they should be.` : `He has made many things of ${kind[0]} by now. It is neat and well shaped for something made by hand.`); }
  return out.length ? `\n${out.join('\n')}` : '';
}
export async function draw(system, user, name, allowed, env, fetchFn) {
  const once = async (u) => { const res = await ask(system, u, env, fetchFn, { design: true }), txt = res && res.text ? tidyDesign(res.text, name) : ''; const raw = txt ? modelFromText(txt, allowed || undefined, true) : null, model = raw && { ...raw, parts: mendParts(raw.parts, name) }; return model ? { model, wrong: faults(model.parts), txt } : null; };
  let a = await once(user); if (!a) return null;
  if (a.wrong.length) { const b = await once(`${user}\n\nThis was drawn for it, and it was tried on the ground:\n${clip(a.txt, 5000)}\nIt does not work:\n${a.wrong.slice(0, 5).map((x) => `- ${x}`).join('\n')}\nDraw the same thing again with that put right, so that it stands as the real one would. Reply with the whole JSON.`).catch(() => null); if (b && b.wrong.length < a.wrong.length) a = b; }
  const parts = letFall(a.model.parts).map(({ is, ...p }) => p); return { ...a.model, parts, stood: a.wrong.length ? 2 : 1 };
}
