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
  if (it.src && /^by putting /.test(it.src.how || '') && (it.parts || []).length) out.push(`It is these pieces put together, and nothing else. Each of them has to be seen in it: ${it.parts.map((p) => `${bare(p.name)}${p.note ? ` (${clip(String(p.note), 100)})` : ''}`).join('; ')}.`);
  if (it.for) out.push(`What it is for: ${clip(String(it.for), 120)}.`);
  if (kind && (t || it.kind === 'own' || it.made)) { const before = [...(m.creations || []), ...(m.pack || []), ...(m.out || []), ...((m.workshop && m.workshop.items) || [])].filter((x) => x !== it && x.id !== it.id && (x.kind === 'own' || x.made) && kind[1].test(x.name || '') && (x.madeAt || x.at || 0) < (it.madeAt || it.at || 0)).length; out.push(before < 2 ? `It is one of the very first things he has made of ${kind[0]}, and it shows: thick, lopsided, no two sides the same.` : before < 7 ? `He has made ${before} things of ${kind[0]} before this one. It is still rough, but it is even, and its joints are where they should be.` : `He has made many things of ${kind[0]} by now. It is neat and well shaped for something made by hand.`); }
  return out.length ? `\n${out.join('\n')}` : '';
}
// a thing that is only one round or one block of itself, when its name does not say it is that plain, is no picture of it; and the same part drawn twice in one place is one part
const ONE_PIECE = /\b(balls?|marbles?|stones?|pebbles?|rocks?|lumps?|beads?|eggs?|bricks?|blocks?|cubes?|dice|slabs?|tiles?|coins?|discs?|sticks?|rods?|poles?|seeds?|nuts?|berr(?:y|ies)|peas?|pills?|moons?|bubbles?|boulders?|chalk|soap|clay|ice|butter|sponge|rings?|hoops?|bowls?|cups?|thing|sheets?|paper|cloths?|blankets?|flakes?|blobs?|crumbs?|bones?)\b/i;
export const tooPlain = (parts, name) => parts.length < 2 && !ONE_PIECE.test(String(name || ''));
export const once = (parts) => parts.filter((p, i) => !parts.slice(0, i).some((q) => q.shape === p.shape && [0, 1, 2].every((k) => Math.abs(p.pos[k] - q.pos[k]) < 0.004 && Math.abs(p.size[k] - q.size[k]) < 0.004 && Math.abs((p.rot || [0, 0, 0])[k] - (q.rot || [0, 0, 0])[k]) < 0.01)));
const settles = (parts) => { const f = letFall(parts); return f.length === parts.length && !faults(f).length && f.every((p, i) => p.pos.every((v, k) => Math.abs(v - parts[i].pos[k]) <= 0.1) && p.rot.every((v, k) => Math.abs(v - (parts[i].rot || [0, 0, 0])[k]) < 0.02)); };
export async function draw(system, user, name, allowed, env, fetchFn) {
  const one = async (u) => { const res = await ask(system, u, env, fetchFn, { design: true, job: 'drawing' }), txt = res && res.text ? tidyDesign(res.text, name) : ''; const raw = txt ? modelFromText(txt, allowed || undefined, true) : null, model = raw && { ...raw, parts: once(mendParts(raw.parts, name)) }; return model ? { model, wrong: [...(tooPlain(model.parts, name) ? [`It is one plain ${model.parts[0].shape}. Nobody would know it for ${String(name).slice(0, 60)}. Add the parts that make it one.`] : []), ...faults(model.parts)], txt } : res && res.text ? { lost: true } : null; };
  let a = await one(user); if (a && a.lost) a = await one(`${user}\n\nThe last try could not be used: it drew other things beside it, or was not whole JSON. Draw only the thing itself, in at most 16 parts, and reply with the whole JSON and nothing else.`).catch(() => null); // what came back could not be read, or was a scene
  if (!a || a.lost) return null;
  // it only hung a little, and has come down to where it rests: that is put right by letting go of it, and need not be drawn again
  if (a.wrong.length && !tooPlain(a.model.parts, name) && settles(a.model.parts)) a = { ...a, wrong: [] };
  if (a.wrong.length) { const b = await one(`${user}\n\nThis was drawn for it, and it was tried on the ground:\n${clip(a.txt, 5000)}\nIt does not work:\n${a.wrong.slice(0, 5).map((x) => `- ${x}`).join('\n')}\nDraw the same thing again with that put right, so that it stands as the real one would. Reply with the whole JSON.`).catch(() => null); if (b && !b.lost && b.wrong.length < a.wrong.length) a = b; }
  const parts = letFall(a.model.parts).map(({ is, ...p }) => p); return { ...a.model, parts, stood: a.wrong.length ? 2 : 1 };
}
