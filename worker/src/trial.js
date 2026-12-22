// TRY: working things from his pack, alone or together, to see what comes of it.
// There is no recipe list. The island decides from what the things are like (props.js) and where he is, so a bow, a snare
// or a better cord are not steps anyone wrote; they are only things that can happen if the materials and the idea are right.
// This file is pure: it builds the question for the judge, reads the answer, checks it and applies it to his pack.
import { TRAITS, cleanTraits, traitsOf } from './props.js';

export const TRY_EVERY_MS = 8 * 60_000;
export const MAX_TRY_ITEMS = 3;
export const MAX_PACK = 6;
export const KEEP_TRIES = 14;
export const MAX_EFFECT = { belly: 25, comfort: 20, curiosity: 15 };

// what lives where, so a trap or a line can really catch something. Only the judge sees this.
export const ISLAND_LIFE = {
  pond: 'small silver fish and tadpoles in the water, water beetles, pond snails, reeds at the edge, soft clay and mud at the margin',
  puddle: 'a shallow rain puddle with tiny water insects and a muddy rim',
  bugpatch: 'flies, beetles and small crawling bugs among the stems',
  hill: 'small birds that come and go, grass, flat stones, loose pebbles, the wind',
  burrow: 'worms and grubs in the soil, cool damp earth',
  workshop: 'a bench, a pile of stones, clay, sticks, nothing alive to catch',
  cafe: 'nothing alive to catch', mirror: 'nothing alive to catch', shrine: 'nothing alive to catch',
  mound: 'worms, ants and grubs in loose soil', garden: 'slugs, snails, small beetles, seedlings',
};

// "p1, p3 | to see if ..." -> { ids, intent }
export function parseTry(section) {
  const line = String(section || '').split('\n')[0];
  if (!line.trim() || /^(none|no|nothing)\b/i.test(line.trim())) return null;
  const [left, ...rest] = line.split('|');
  const ids = [...new Set((left.match(/\bp\d+\b/gi) || []).map((x) => x.toLowerCase()))].slice(0, MAX_TRY_ITEMS);
  const intent = rest.join(' ').replace(/\s+/g, ' ').trim().slice(0, 200) || left.replace(/\bp\d+\b/gi, '').replace(/[,\s]+/g, ' ').trim().slice(0, 200);
  return { ids, intent };
}

export function canTry(m, req, now) {
  if (!req) return { error: 'TRY: say which things, then what you hope to find out' };
  if (!req.ids.length) return { error: 'TRY: say which things from your pack, by id, like p1' };
  const items = req.ids.map((id) => (m.pack || []).find((p) => p.id === id));
  if (items.some((x) => !x)) return { error: `TRY: there is nothing in your pack with the id ${req.ids[items.findIndex((x) => !x)]}` };
  if (!req.intent || req.intent.length < 6) return { error: 'TRY: say what you hope to make or find out' };
  if (now - (m.tryAt || 0) < TRY_EVERY_MS) return { error: 'TRY: you tried something a little while ago. Give it a while.' };
  return { items };
}

// the question for the judge
export function judgePrompt(m, items, intent, ctx) {
  const used = new Set(items.map((i) => i.id));
  const space = MAX_PACK - (m.pack || []).length + items.length;
  const past = (m.tries || []).filter((t) => items.some((i) => (t.names || []).some((n) => n && String(i.name).toLowerCase().includes(String(n).toLowerCase().replace(/^an? /, '')))) || (t.intent && intent && t.intent.toLowerCase().split(/\W+/).some((w) => w.length > 4 && intent.toLowerCase().includes(w)))).slice(-5);
  const system = [
    'You are the island: its physics and its chance. A small rain frog with two hands and nothing else, living in the stone age, tries to work some things from his pack. You decide, honestly and plainly, what happens.',
    'Rules:',
    '- Only the things he is holding, his hands, and what is really at this place. Nothing appears from nowhere. No magic, no metal unless a thing is metal, no tool he does not have.',
    '- Only what the listed things really are. If his idea leans on a part, fitting or tool that the list does not show (pegs, a rim ring, a handle, a second hand), it is not there: let him find that out by trying, and nothing changes. Never add parts to a thing to make his idea work.',
    '- Clay is only as hard as it is dry. Wet, damp or rained-on clay stays soft, slumps and loses fine marks; air-drying takes a day or more of dry air, and what comes out is brittle, chalky and crumbles or turns soft again the next time it is soaked. Only a real fire makes clay stay hard in water. A try that leaves clay out in rain or in a puddle does not harden it. Time passes slowly: nothing dries or sets within a few minutes.',
    '- Use real physics, from what the things are like (their traits) and what such materials are really like. A green stick bends, a dry one snaps; cord slips unless it is tied or notched; wet clay slumps; flint chips along its grain.',
    '- Most first tries at something new come out crude, weak, or only half work, or fail in a way that shows why (a stick that snaps, a knot that slips, an arrow that wobbles). A crude result is still something: make it an item and say it is crude. Better results need better materials, a sensible change of idea, or another go. Use his earlier tries so that you are consistent, and let him improve when he changes something sensible.',
    '- Never say what would have worked, never suggest what to try next, never name a recipe. Only show what happened, as he would see and feel it.',
    '- Things can be used up, broken or worn. Say which (by id). Use the ids given and no others.',
    `- A new thing gets a short plain name, a short note on how it looks and feels (and how well it came out), and 2 to 5 traits chosen only from: ${TRAITS.join(', ')}. At most 2 new things, and he has room for ${Math.max(0, space)} in his pack after the used-up ones go.`,
    '- If what he does would really feed, comfort or interest a frog here, with something that lives here, you may give a small effect (belly, comfort, curiosity). Only when it truly fits the place, the thing he made and a fair chance; many tries catch nothing. Crafting alone gives no effect. Put what he gets in "catch", plainly.',
    '- Fire only exists if the user message says he has a fire here. Dried cannabis (hemp) flowers burn; if he burns some at a fire and breathes the smoke, it really does make a small animal feel strange in the head. Describe the smell and the first tingling only. Then set "high": true. Only for that, only with a fire, and never for green or fresh flowers. Hemp stalks are just tough fibre. Fresh things dry in the sun over a day or so, not at once.',
    '- "what_happens" is one to three plain sentences, past tense, from his point of view. No game words, no numbers.',
    'Reply with strict JSON only, no other text:',
    '{"what_happens": "...", "used_up": ["p1"], "worn": ["p2"], "new_items": [{"name": "...", "note": "...", "traits": ["..."]}], "effect": {"belly": 0, "comfort": 0, "curiosity": 0}, "catch": "", "high": false}',
  ].join('\n');
  const user = [
    `He is at ${ctx.placeName || 'a spot on the island'}. ${ctx.weather ? `The weather: ${ctx.weather}.` : ''}`,
    `What lives or lies here: ${ctx.life || 'nothing in particular'}.`,
    ctx.fire ? 'He has a fire of his own here to use.' : 'He has no fire here.',
    'What he is working:',
    ...items.map((i) => `- ${i.id}: ${i.name}${i.note ? ` (${i.note})` : ''}. Traits: ${traitsOf(i).join(', ') || 'unknown'}.${i.strikes ? ` Struck ${i.strikes} times.` : ''}`),
    `What he hopes to make or find out: ${intent}`,
    past.length ? `His earlier tries with these things or this idea (for consistency):\n${past.map((t) => `- tried ${t.intent} with ${(t.names || []).join(', ')}: ${t.what}`).join('\n')}` : 'He has not tried anything like this before.',
    used.size ? '' : '',
  ].filter(Boolean).join('\n');
  return { system, user };
}

const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

// the judge's reply, checked
export function readJudge(text, ids) {
  const raw = String(text || '');
  const a = raw.indexOf('{'), b = raw.lastIndexOf('}');
  if (a < 0 || b <= a) return { error: 'no answer' };
  let j;
  try { j = JSON.parse(raw.slice(a, b + 1)); } catch { return { error: 'unreadable answer' }; }
  const what = clip(j.what_happens, 420);
  if (!what) return { error: 'nothing happened' };
  const ok = new Set(ids);
  const pick = (l) => [...new Set((Array.isArray(l) ? l : []).map((x) => String(x || '').toLowerCase().trim()).filter((x) => ok.has(x)))];
  const usedUp = pick(j.used_up), worn = pick(j.worn).filter((x) => !usedUp.includes(x));
  const items = (Array.isArray(j.new_items) ? j.new_items : []).slice(0, 2).map((x) => ({
    name: clip(x && x.name, 60).replace(/[^\p{L}\p{N} '\-]/gu, '').trim(),
    note: clip(x && x.note, 200),
    traits: cleanTraits(x && x.traits),
  })).filter((x) => x.name.length >= 3);
  const e = j.effect && typeof j.effect === 'object' ? j.effect : {};
  const effect = {};
  for (const k of Object.keys(MAX_EFFECT)) {
    const v = Math.round(Number(e[k]));
    if (v > 0) effect[k] = Math.min(MAX_EFFECT[k], v);
  }
  const catchText = clip(j.catch, 160);
  return { what, usedUp, worn, items, effect: Object.keys(effect).length ? effect : null, catchText, high: j.high === true };
}

// Clay left in rain or water does not harden, whatever the judge writes: it stays soft and slumps. A backstop for the physics rule in the prompt.
export function softenClay(it, usedItems, text) {
  const usedClay = (usedItems || []).some((i) => /\b(clay|mud)\b/i.test(`${i.name}`));
  const wet = /\b(rain\w*|puddle|wet\w*|soak\w*|damp|water\w*)\b/i.test(text), fired = /\b(fire|fired|kiln|hearth|baked|embers?)\b/i.test(text);
  const hard = /\b(tile|brick|hard\w*|set|baked|fired|tablet|slab|dried)\b/i.test(`${it.name} ${it.note}`);
  if (!usedClay || !wet || fired || !hard || !/\b(clay|mud|tile|brick|tablet|slab)\b/i.test(`${it.name} ${it.note}`)) return it;
  return { name: 'soft wet clay with marks pressed in it', note: 'It was left in the wet and has not hardened. It is soft and slumps, and the marks are fading.', traits: cleanTraits(['soft', 'wet', 'heavy']) };
}

// apply the verdict to his pack. Used-up things go first so the new ones have room.
export function applyTry(m, req, items, verdict, now) {
  let pack = (m.pack || []).map((p) => ({ ...p }));
  let packNext = m.packNext || 1;
  pack = pack.filter((p) => !verdict.usedUp.includes(p.id));
  pack = pack.map((p) => (verdict.worn.includes(p.id) || (items.some((i) => i.id === p.id) && !verdict.usedUp.includes(p.id)) ? { ...p, lastUsedAt: now, ...(verdict.worn.includes(p.id) ? { worn: (p.worn || 0) + 1 } : {}) } : p));
  const made = [];
  for (const it0 of verdict.items) {
    const it = softenClay(it0, items, `${req.intent} ${verdict.what}`);
    if (pack.length >= MAX_PACK) break;
    const item = { id: `p${packNext}`, name: it.name, note: it.note, at: now, uses: 0, ...(it.traits.length ? { traits: it.traits } : {}), made: true };
    packNext += 1; pack.push(item); made.push(item);
  }
  const tries = [...(m.tries || []), { t: now, intent: req.intent, names: items.map((i) => i.name), what: verdict.what, made: made.map((x) => x.name) }].slice(-KEEP_TRIES);
  return { pack, packNext, made, tries, tryAt: now };
}

// the nearest named place to a spot, for the judge
export function placeNear(places, x, z, within = 6) {
  let best = null, d = Infinity;
  for (const [id, p] of Object.entries(places)) {
    if (typeof p.x !== 'number') continue;
    const dd = Math.hypot(p.x - x, p.z - z);
    if (dd < d) { d = dd; best = id; }
  }
  return best && d <= within ? best : null;
}
