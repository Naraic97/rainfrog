import { radioInMind } from './tomind.js';
import { roomOf } from './sewing.js';
import { joinTold, cold } from './benchtrue.js';
import { atOf } from './bedding.js';
import { strayLine } from './belongings.js';
import { isLot, countOf, tied, tieOf } from './sticks.js';
import { isCoal, bitsOf } from './coals.js';
import { frequenciesIn } from './spots.js';
import * as weathering from './weathering.js';
import * as present from './present.js';
import * as hat from './hat.js';
import { fits, byPile, placesTaken } from './piles.js';
// The workshop and the radio, as plain rules with no network. Objects only get onto the bench because someone offers them
// (plus a few it starts with); what happens to them is the frog's own choice.
import { BANDS, radioLevel, LEVEL_AT, LEVEL_WORDS, untilNext, emptyRadio, favouritesOf, scheduleOf, dialAt, period } from '../../docs/radio.js';

export const STAGES = [[0, 'barely know each other'], [10, 'are getting to know each other'], [25, 'are friends'], [50, 'are good friends'], [75, 'are the best of friends']];
export const stageOf = (bond) => STAGES.filter(([n]) => (Number(bond) || 0) >= n).at(-1)[1];
// what the frog is told about its friend the hedgehog
export function quillPrompt(m) {
  const q = m.quill;
  if (!q) return [];
  const bits = [`Your friend ${q.name}, a hedgehog with a mind of its own who lives in the hedgerow and visits every few hours. You ${stageOf(q.bond)}.`];
  if (q.interests.length) bits.push(`${q.name} is into: ${q.interests.slice(0, 4).map((i) => i.name).join(', ')}.`);
  if (q.talks.length) bits.push(`You last talked about ${q.talks.at(-1).topic}.`);
  if (q.stay && q.stay.state === 'asked' && !(q.camp && q.camp.home)) bits.push(`${q.name} told you he would like to stay on the island, but he has nowhere to live here. Whether he gets a home, and what it is like, is yours to decide.`);
  if (q.stay && q.stay.state === 'settled') bits.push(`${q.name} lives on the island now, in ${q.stay.home.name || 'the home you made him'}, because you made him a home.`);
  if ((q.finds || []).length) bits.push(`${q.name} lately found: ${q.finds.slice(-2).map((f) => f.name).join(', ')}.`);
  return [bits.join(' ')];
}
export const MAX_BENCH = 6, MAX_SHELF = 57, MAX_NAME = 60, MAX_NOTE = 700, KEEP_HISTORY = 25;
export const ACTIONS = ['investigate', 'take apart', 'repair', 'modify', 'combine', 'collect', 'give away', 'ignore', 'accept', 'decline', 'use', 'set out'];

const START = [
  { name: 'a brass music box with no key', note: 'Cold to the touch. There is a small hole where a crank should go.' },
  { name: 'a jar of mismatched buttons', note: 'Some are shell, some are wood, one is shaped like a tiny star.' },
  { name: 'a cracked pocket compass', note: 'The needle swings and settles in a direction that is not quite north.' },
];

// The rain frog sound button: a thing that plays what the label says is a rain frog in the wild. It only has so many presses in it (BUTTON_MAX);
// when it gives out he can take it apart, and his own call changes to the rain frog's (m.voice = 'rainfrog').
export const BUTTON_MAX = 10, BUTTON_PER_PRESS = 1;
export const BUTTON_CAPTION = 'This is a rain frog in the wild.';
const BUTTON = { id: 'rfb', name: 'a rain frog sound button', note: 'A small round button with a speaker grille. A label on the side reads: THIS IS A RAIN FROG IN THE WILD. It feels like there are only so many presses in it.', button: true, pressed: 0 };
// pressing the button: one press plays the recording; after BUTTON_MAX it gives out for good and ends up on the bench, where it can be taken apart
export function pressButton(w, now) {
  const item = w.items.find((i) => i.button && !i.worn && i.where === 'carried');
  if (!item) return null;
  const pressed = Math.min(BUTTON_MAX, (item.pressed || 0) + BUTTON_PER_PRESS), spent = pressed >= BUTTON_MAX;
  const patch = spent
    ? { pressed, worn: true, pressedAt: now, where: 'bench', name: 'a worn-out rain frog sound button', note: 'The button does not click any more and the speaker is silent. The label on the side still reads: THIS IS A RAIN FROG IN THE WILD. It would come apart quite easily.' }
    : { pressed, pressedAt: now, note: `A small round button with a speaker grille. The label on the side reads: THIS IS A RAIN FROG IN THE WILD. Pressed ${pressed} time${pressed === 1 ? '' : 's'} so far.` };
  const sentence = `pressed the rain frog sound button. The label says: ${BUTTON_CAPTION}${spent ? ' Then it clicked once more and went silent for good' : ''}`;
  return { w: { ...w, items: w.items.map((i) => (i.id === item.id ? { ...i, ...patch } : i)), history: [...w.history, { at: now, action: 'use', item: item.name, text: sentence }].slice(-KEEP_HISTORY) }, sentence, spent, pressed };
}
// Leaving the radio on: he can let a station play in the workshop for a few hours while he does other things (RADIO: on / off in the live think)
export const KEEP_MS = 3 * 3600_000;
export const radioKept = (m, now) => !!(m.radio && m.radio.keep && m.radio.keep.until > now);
export const radioStation = (m) => (m.radio && ((m.radio.now && m.radio.now.stream && m.radio.now) || (m.radio.house && m.radio.house.stream && m.radio.house) || m.radio.now)) || null;
export const carriedButton = (m) => !!(m.workshop && m.workshop.items.some((i) => i.button && i.where === 'carried' && !i.worn));
export const buttonLocked = (i) => !!(i && i.button && !i.worn);
// leave the button on the offering table once (never again, even if it is later taken apart). He carries it to the bench himself.
export function withButton(w, now) {
  if (w.buttonMade) return w;
  return { ...w, buttonMade: true, items: [...w.items, { ...BUTTON, from: 'offering', where: 'offered', at: now, looked: 0, ignored: 0 }] };
}

export function emptyWorkshop(now) {
  return { items: START.map((s, i) => ({ id: `s${i}`, ...s, from: 'workshop', where: 'bench', at: now, looked: 0, ignored: 0 })), history: [], nextId: 1 };
}
const clean = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

export const atWord = (s, max) => { const t = clean(s, 400); return t.length <= max ? t : t.slice(0, max + 1).replace(/\s+\S*$/, '').replace(/(\s+(with|and|of|in|on|by|the|a|an|to|for|from))+$/i, '').slice(0, max); };
// somebody leaves an object for it. It sits on the offer table until the frog decides.
export function addOffer(w, name, note, now) {
  const nm = atWord(name, MAX_NAME).replace(/([^.])\.$/, '$1'), nt = whole(note, MAX_NOTE); // what is too long ends at a whole word
  if (!nm) return { error: 'Say what it is.' };
  const offered = w.items.filter((i) => i.where === 'offered').length;
  if (offered >= 4) return { error: 'There are already a few things waiting for it to look at. Give it a little while.' };
  if (w.items.filter((i) => i.where !== 'shelf').length >= 24) return { error: 'The workshop is full for now.' };
  const id = `o${w.nextId}`;
  const item = { id, name: nm, note: nt, from: 'visitor', where: 'offered', at: now, looked: 0, ignored: 0 };
  // things long since put away on the shelf make way for new ones, oldest first, so the table never stays closed for good
  let items = [...w.items, item];
  while (placesTaken(items) + items.filter((x) => x.where !== 'shelf').length > MAX_SHELF + 24) { const i = items.findIndex((x) => x.where === 'shelf'); if (i < 0) break; items = items.filter((_, j) => j !== i); }
  return { w: { ...w, nextId: w.nextId + 1, items }, item };
}

const findItem = (w, id) => w.items.find((i) => i.id === id) || null;
const byWhere = (w, where) => w.items.filter((i) => i.where === where);

// as many whole sentences as there is room for: a note that stops in the middle of one reads as nonsense
export const whole = (s, max) => { const t = clean(s, 4000); if (t.length <= max) return t; const c = t.slice(0, max), i = Math.max(...['. ', '! ', '? '].map((e) => c.lastIndexOf(e)), /[.!?]$/.test(c) ? c.length - 1 : -1); return i > max * 0.3 ? c.slice(0, i + 1) : `${c.slice(0, c.lastIndexOf(' ')).replace(/[,;:\s]+$/, '')}…`; };
// read the model's reply
// a name that is too long ends at a whole word, and at the first comma if what comes after is where it goes and what it is for
export const shortName = (s) => { const t = clean(s, 400), a = t.split(/\s*[,:]\s+|\s+(?:hung|set|laid|placed|put|so that|so the|so rain)\s/i)[0]; const n = t.length > MAX_NAME && a.length >= 4 ? a : t; return n.length <= MAX_NAME ? n : n.slice(0, MAX_NAME + 1).replace(/\s+\S*$/, ''); };
export function parseDecision(text) {
  const t = String(text || '');
  const line = (k) => { const m = t.match(new RegExp(`^\\s*${k}\\s*:\\s*(.+)$`, 'im')); return m ? m[1].trim() : ''; };
  const act = line('ACTION').toLowerCase().replace(/[^a-z ]/g, '').trim();
  const action = ACTIONS.find((a) => act === a || act.startsWith(a)) || (/^(?:none|nothing|leave)/.test(act) ? 'nothing' : act.startsWith('take') ? 'take apart' : act.startsWith('give') ? 'give away' : null);
  const names = line('NEW').split(/\s*[;|]\s*|\s*,\s*(?=an? |the |some )/).map((s) => shortName(s)).filter((s) => s && !/^(none|nothing|n\/a)$/i.test(s));
  // he is shown ids in square brackets and gives them back the same way, sometimes with the name after
  const idIn = (x) => { const mm = String(x).toLowerCase().match(/\b(rfb|[a-z]\d+)\b/); return mm ? mm[1] : clean(x, 12); };
  return { action, item: idIn(line('ITEM')), with: idIn(line('WITH')), result: whole(line('RESULT'), 300), names, thought: whole(line('THOUGHT'), 240) };
}

// wire is more than he should have yet, so none turns up inside anything, and the little speaker is all one piece
const WIRE = /\bwires?\b/i;
// what he joined comes apart into what he joined: the pieces as they went in, and nothing that was never there. null for a thing whose insides nobody has written down
const piece = (i) => Object.fromEntries(['name', 'note', 'seen', 'src', 'traits', 'wood', 'wet', 'made', 'fired', 'parts', 'from'].filter((k) => i[k] !== undefined && i[k] !== null).map((k) => [k, i[k]]));
export function joinedOf(i) {
  if (present.isParcel(i)) return present.benchParts(i);
  if (Array.isArray(i.parts) && i.parts.length) return i.parts;
  const m = i.src && i.src.by === 'made' && /^by putting (.+) together with (.+)$/i.exec(i.src.how || ''); return m ? m.slice(1).map((name) => ({ name, note: '' })) : null;
}

// what leaves a mark can make a picture and still be there. Anything else is only itself: carried out and set down it is not a new thing, and there is not one more of it
export const MARKS = /\b(paints?|pencils?|chalk|crayons?|ink|charcoal|dyes?|brush(?:es)?)\b/i;
const lastWord = (n) => (String(n).toLowerCase().trim().split(/\s+/).at(-1) || '').replace(/[^a-z]/g, '');
export const madeOfItself = (item, made) => { const w = lastWord(item.name); return w.length > 2 && !item.button && new RegExp(`\\b${w}\\b`, 'i').test(String(made).split(/\b(?:where|when|by|for|that|which|so|to|in|on|under|near|beside|with)\b/i)[0]) && !/\b(paints?|pencil|chalk|crayon|ink|charcoal|tools?|knife|flake|needle)\b/i.test(w); };
// do what it chose. Returns the new workshop and a short sentence for the day log, or an error.
export function applyDecision(w, d, now) {
  const item = findItem(w, d.item);
  if (!d.action || !item) return { error: 'that was not something on the bench' };
  const log = (text) => ({ at: now, action: d.action, item: item.name, text });
  let items = w.items;
  const set = (id, patch) => { items = items.map((i) => (i.id === id ? { ...i, ...patch } : i)); };
  const drop = (id) => { items = items.filter((i) => i.id !== id); };
  let nextId = w.nextId;
  const make = (name, note, where = 'bench', src = null) => { items = [...items, { id: `n${nextId++}`, name, note: note || '', from: 'made', where, at: now, looked: 0, ignored: 0, ...(src ? { src } : {}) }]; };
  let sentence;
  const res = d.action === 'combine' ? d.result : cold(d.result, item);
  if (buttonLocked(item) && !['investigate', 'ignore', 'accept'].includes(d.action)) return { error: 'the button is still working, so it stays as it is' };
  if (['repair', 'modify', 'combine'].includes(d.action)) { const o = d.action === 'combine' ? findItem(w, d.with) : null, r = hat.atBench(item, o, d); if (r) { items = items.filter((i) => !r.used.includes(i.id)).map((i) => (r.edit[i.id] ? { ...i, ...r.edit[i.id], where: i.where === 'offered' ? 'bench' : i.where } : i)); const s = `worked on ${(hat.isHat(item) ? item : o).name}. ${r.fact}`; return { w: { ...w, items, history: [...w.history, log(s)].slice(-KEEP_HISTORY) }, sentence: s }; } }
  if (!present.benchOk(item, d.action)) return { error: 'that is not a thing to do to this one' };
  if (item.where === 'offered' && !['accept', 'decline', 'ignore'].includes(d.action)) set(item.id, { where: 'bench' }); // it took it in by working on it
  switch (d.action) {
    case 'accept': set(item.id, { where: 'bench' }); sentence = `took in ${item.name}`; break;
    case 'decline': drop(item.id); sentence = `politely turned down ${item.name}`; break;
    case 'investigate': set(item.id, { looked: item.looked + 1, ...(res && item.looked < 2 ? { seen: res } : {}) }); sentence = `looked closely at ${item.name}${res ? `: ${res}` : ''}`; break;
    case 'take apart': {
      if (item.where === 'shelf') set(item.id, { where: 'bench' });
      const parts = d.names.filter((n) => !WIRE.test(n)).slice(0, 3), whole2 = joinedOf(item);
      if (!whole2 && (/\bspeaker$/i.test(item.name) || (d.names.length && !parts.length))) { set(item.id, { looked: item.looked + 1 }); sentence = `tried to take ${item.name} apart, and nothing came loose`; break; }
      drop(item.id);
      if (whole2) {
        for (const p of whole2) items = [...items, { from: 'made', ...p, id: `n${nextId++}`, where: 'bench', at: now, looked: 0, ignored: 0 }];
        sentence = `took ${item.name} apart, back into ${whole2.map((p) => p.name).join(' and ')}`; // his own account can name things that were not in it
        break;
      }
      for (const p of parts.length ? parts : ['a small spring', 'a handful of screws']) make(p, '', 'bench', { by: 'apart', how: item.name });
      sentence = `took ${item.name} apart${res && !WIRE.test(res) ? `. ${res}` : ''}`;
      break;
    }
    case 'repair': case 'modify': {
      const name = d.names[0] || item.name;
      set(item.id, { name, note: res || item.note, seen: undefined, looked: item.looked + 1, mended: true, ...(name !== item.name ? { model: null, modelTries: 0 } : {}) });
      sentence = `${d.action === 'repair' ? 'repaired' : 'changed'} ${item.name}${name !== item.name ? ` into ${name}` : ''}${res ? `. ${res}` : ''}`;
      break;
    }
    case 'combine': {
      const other = findItem(w, d.with);
      if (!other || other.id === item.id) return { error: 'combining needs two different things' };
      const name = d.names[0] || `${item.name} joined with ${other.name}`;
      const told = joinTold(item, other, name, res); if (told.error) return told;
      drop(item.id); drop(other.id); make(name, told.note, 'bench', { by: 'made', at: now, how: `by putting ${item.name} together with ${other.name}` }); items = items.map((i, k) => (k === items.length - 1 ? { ...i, parts: [piece(item), piece(other)] } : i));
      sentence = `put ${item.name} together with ${other.name} and made ${name}`;
      break;
    }
    case 'use': case 'set out': {
      if (d.action === 'use' && d.names[0] && !MARKS.test(item.name) && !madeOfItself(item, d.names[0])) return { error: `${item.name} leaves no marks, so nothing new comes of using it` };
      if (d.action === 'set out') {
        drop(item.id); sentence = `carried ${item.name} out and set it down on the grass by the workshop`;
        return { w: { ...w, items, nextId, history: [...w.history, log(sentence)].slice(-KEEP_HISTORY) }, sentence, setOut: item };
      }
      // using a thing to make something new: paints to paint, a pencil to draw. The thing is kept; the new thing goes out onto the island.
      const made = d.names[0];
      if (!made) return { error: 'using something needs a name for what it makes' };
      // the same thing made out of the same thing again: it is there already
      { const key = (n) => String(n).toLowerCase().replace(/[^a-z ]/g, ' ').trim().split(/\s+/).slice(-2).join(' '), k = key(made.split(/[:,]/)[0]); if ((w.history || []).slice(-14).some((h) => h.action === 'use' && String(h.text || '').toLowerCase().startsWith(`used ${item.name.toLowerCase()} to make`) && String(h.text).toLowerCase().includes(k))) return { error: `you have already made ${made.split(/[:,]/)[0]} with ${item.name}, and it is as you left it` }; }
      set(item.id, { looked: item.looked + 1, used: (item.used || 0) + 1 });
      sentence = `used ${item.name} to make ${String(made).replace(/\s+set out on the island(?:\s+(?:to|for|so|by|with))?[\s.]*$/i, '')}${res ? `. ${res}` : ''}`;
      return { w: { ...w, items, nextId, history: [...w.history, log(sentence)].slice(-KEEP_HISTORY) }, sentence, made };
    }
    case 'collect':
      if (!fits(items.filter((i) => i.id !== item.id), MAX_SHELF, item)) return { error: 'the shelves are full' };
      set(item.id, { where: 'shelf' }); sentence = `put ${item.name} on a shelf to keep`; break;
    case 'give away': drop(item.id); sentence = `gave away ${item.name}${res ? `. ${res}` : ''}`; break;
    case 'ignore': {
      const ignored = item.ignored + 1;
      if (ignored >= 3 && !item.button && !present.keepsake(item)) { drop(item.id); sentence = `left ${item.name} alone for so long that it was taken away`; } else { set(item.id, { ignored }); sentence = `left ${item.name} where it was`; }
      break;
    }
    default: return { error: 'unknown action' };
  }
  // the bench only holds so much; the oldest things drift onto the shelf, then out
  const bench = items.filter((i) => i.where === 'bench' && !buttonLocked(i));
  if (bench.length > MAX_BENCH) { const old = bench.sort((a, b) => a.at - b.at)[0]; items = items.map((i) => (i.id === old.id ? { ...i, where: 'shelf' } : i)); }
  return { w: { ...w, items, nextId, history: [...w.history, log(sentence)].slice(-KEEP_HISTORY) }, sentence };
}

// what is on the bench or shelf, with ids, so it can be picked up again
export const keptList = (w) => (w ? w.items.filter((i) => (i.where === 'bench' || i.where === 'shelf') && !i.button) : []);

export function benchPrompt(w) {
  const list = (where) => byWhere(w, where).map((i) => `[${i.id}] ${i.name}${i.note ? ` (${i.note})` : ''}${i.src && i.src.by === 'made' && /^by putting /.test(i.src.how || '') ? `. You made it ${i.src.how}` : ''}${i.seen ? `. When you looked closely: ${i.seen.replace(/[.\s]+$/, '')}` : ''}${i.looked > 1 ? `. You have looked closely at it ${i.looked} times, and it is the same as it was. There is nothing more to be seen in it by looking` : ''}`);
  return { bench: list('bench'), offered: list('offered'), shelf: byWhere(w, 'shelf').map((i) => i.name) };
}

// what the live prompt tells it about its workshop and radio
// things that get used up as you work with them, a portion at a time (a tool or a keepsake is not one)
export const MATERIAL = /\b(clay|wood|timber|wool|paint|dye|string|rope|twine|cloth|fabric|paper|wax|sand|metal|glass|resin|bark|reed|thread|ink|chalk|charcoal|plaster|mud|feathers?|leaves|stones?|pebbles?)\b/i;
export const START_PORTIONS = 3;
export const isMaterial = (it) => !hat.isHat(it) && MATERIAL.test(`${it.name || ''}`);
// an item with no count yet (one handed over before portions existed) gets what is left of a lump after its past uses, at least one
export const portionsLeft = (it) => (isCoal(it) ? bitsOf(it) : isLot(it) ? Math.ceil(countOf(it) / 3) : !isMaterial(it) ? null : Number.isFinite(it.left) ? it.left : Math.max(1, START_PORTIONS - (it.uses || 0)));

// things of which the very same would be said are said once, with the id of each
const alike = (l) => { const by = new Map(); for (const [id, t] of l) by.set(t, [...(by.get(t) || []), `[${id}]`]); return [...by].map(([t, ids]) => `${ids.join(' ')} ${ids.length > 1 ? `${ids.length} of them: ` : ''}${t}`); };
const DIAL = 'The radio has a dial with numbers round it, and four marks you can switch between: LW, MW, FM and SW. A number and a mark together are one spot on the dial. At some spots there are voices, at some there is music, and between them only hiss. Each place that sends out sound has a name, called a station. Now and then a station plays people talking about things that happen, how things are done, or what they think.';
// focus (belongings.js): which things are told of in full. Without it all of them are
export function promptLines(m, now, focus = null, mind = null) {
  const dial = radioInMind(mind);
  const out = [];
  const w = m.workshop;
  if (w) {
    const b = benchPrompt(w);
    const bits = [];
    if (b.bench.length) bits.push(`${b.bench.length} on the bench`);
    if (b.shelf.length) bits.push(`${b.shelf.length} kept on the shelves`);
    const all = keptList(w).slice(-(MAX_SHELF + MAX_BENCH)), told = focus ? all.filter(focus.shelf) : all, kept = byPile(told);
    if (kept.length) bits.push(`${told.length < all.length ? 'all named further on. Those on your mind' : 'there, with the id of each'}: ${kept.map((g) => { const one = (i) => { const c = weathering.traitsNow(i).slice(0, 4).join(', '); return `[${i.id}] ${i.name}${c ? ` (${c})` : ''}`; }; return g.length > 1 ? `in one pile: ${g.map(one).join(' and ')}` : one(g[0]); }).join('; ')}`);
    out.push(`Your workshop (use workshop): ${bits.join(', ') || 'the bench is empty'}. At the bench you choose what to do with things: look closely, take apart, repair, change, combine, keep, give away or leave alone. `);
    if (b.offered.length) out.push(`Waiting at the offering shrine, and not in your pack yet (use shrine), ${b.offered.length > 1 ? `${b.offered.length} things have` : 'a thing has'} appeared: ${b.offered.join('; ')}. Someone left ${b.offered.length > 1 ? 'them' : 'it'} for you. Walk over and look, then you can carry it to the workshop, keep it in your pack, plant it, use it, or leave it.`);
  }
  if (w) out.push(...weathering.shelfSeenLines(w.items, now));
  if ((m.pack || []).length) out.push(`In your pack. You are carrying these right now, wherever you are, and nothing of them is anywhere else (the id is in square brackets):\n${m.pack.map((p) => `[${p.id}] ${p.name}: right now it is ${weathering.conditionOf(p).text}${isLot(p) && tied(p) ? `, ${countOf(p)} of them, already tied together with ${tieOf(p)}` : ''}${p.note ? ` (when you got it: ${String(p.note).slice(0, 160)})` : ''}${p.chose ? ` (you wrote then: ${String(p.chose).slice(0, 180)})` : ''}${portionsLeft(p) !== null ? ` [${portionsLeft(p)} ${portionsLeft(p) === 1 ? 'portion' : 'portions'} left; each thing you make to stand on the island uses one]` : ''}`).join('\n')}`);
  const lying = (m.out || []).filter((p) => !focus || focus.out(p)), stray = focus ? strayLine(m.out ? m.out.filter((p) => p.wild && !p.gone && !focus.out(p)) : []) : null;
  if (lying.length || stray) out.push(`${lying.length ? `Things you left out on the island${focus ? ', those near you or on your mind (the rest are named further on)' : ''}, and how each was when you last looked at it:\n${alike(lying.filter((p) => !(p.unseen && p.unseen.of)).map((p) => p.unseen ? [p.id, `${p.unseen.name}, standing where you made it: ${p.unseen.was}`] : [p.id, `${p.name}, ${p.wild ? `not yours, only lying ${p.at2} where you came across it` : `left ${atOf(p)} ${weathering.agoIsland(now - p.leftAt)} ago`}: ${p.seen ? p.seen.text : 'you have not looked since'}`])).join('\n')}` : ''}${stray ? `${lying.length ? '\n' : ''}${stray}` : ''}`);
  if ((m.pack || []).length >= roomOf(m)) out.push(`Your pack is full (${m.pack.length} things), so nothing more goes into it until something has been set down or used up. It does not get in the way of anything you do with your hands.`);
  const r = m.radio || emptyRadio();
  const lvl = radioLevel(r.listens);
  const fav = favouritesOf(r).map((b) => BANDS[b].name);
  out.push(`Your radio (use radio) ${LEVEL_WORDS[lvl - 1]}.${fav.length ? ` You keep coming back to: ${fav.join(', ')}.` : ''}`);
  // the marks on the radio itself, which he can see. A note that names a spot on it is recognised as one
  if (dial) out.push(DIAL);
  { const spots = (m.gifts || []).filter((g) => !g.toQuill && now - (g.at || 0) < 24 * 3600_000).flatMap((g) => frequenciesIn(g.text)); const tuned = new Set(((m.radio && m.radio.log) || []).filter((e) => e.wave).map((e) => `${e.wave}${e.freq}`)); const fresh = [...new Map(spots.map((f) => [`${f.wave}${f.freq}`, f])).values()].filter((f) => !tuned.has(`${f.wave}${f.freq}`)).slice(0, 3); if (fresh.length && !dial) out.push(DIAL); if (fresh.length) out.push(`Someone wrote you ${fresh.map((f) => `${f.freq} ${f.wave}`).join(' and ')}: that is a spot on your radio's dial. You have not turned to it yet. When you next use the radio you could.`); }
  if (m.peeped && now - m.peeped < 6 * 3600_000) out.push('You have just found out that you can make a sound: a little peep came out of you when you spoke, and it surprised you. You can learn to make richer calls as you get better at anything to do with sound.');
  const carried = w && w.items.find((i) => i.button && i.where === 'carried' && !i.worn);
  if (carried) out.push('In your pocket you carry the rain frog sound button, left for you at the shrine. A label on it says it plays a rain frog in the wild. You can press it whenever you like (the PRESS block).');
  if (m.voice === 'rainfrog') out.push('The button gave out, and now, when you speak, it is a real rain frog\'s call that comes out of you: a short bright chirp in a little group of three. It is yours now, and you do not have to keep wondering what a rain frog sounds like.');
  if (radioKept(m, now)) { const st = radioStation(m); out.push(`Your radio is on in the workshop${st ? `, playing ${st.nowPlaying || st.title || (st.station && st.station.name) || 'a station'}` : ''}, and it will stay on while you do other things. You hear it when you are near the workshop. You can turn it off whenever you like (the RADIO block).`); }
  else if (radioStation(m) && (m.radio.listens || 0) > 0) out.push('You can leave the radio playing while you go and do other things (the RADIO block), instead of only sitting beside it.');
  const heard = ((m.radio && m.radio.log) || []).filter((e) => e.station).slice(-3).map((e) => `${e.title && e.title !== e.station ? e.title + ' on ' : ''}${e.station}${e.country ? ` (from ${e.country})` : ''}`);
  if (heard.length) out.push(`On your radio lately you heard: ${heard.join('; ')}.`);
  const lastHeard = ((m.radio && m.radio.log) || []).filter((e) => e.heard).at(-1);
  if (lastHeard && (dial || now - (lastHeard.at || lastHeard.t || 0) < 3 * 3600_000)) out.push(`The last thing you really listened to on it (${lastHeard.station || 'a station'}): ${lastHeard.heard}`);
  const shows = (m.radio && m.radio.shows) || [];
  if (shows.length && (m.radio.listens || 0) >= LEVEL_AT[5]) out.push(`Your radio is set to play ${shows.map((s) => `${s.title} around ${String(s.hour).padStart(2, '0')}:00`).join(', ')}, and you go over to hear it.`);
  const heardCalls = (m.heard || []).filter((h) => !focus || !h.desc).slice(-2).map((h) => `${h.what}${h.desc ? `: ${h.desc}` : ' (you could not put it into words)'}`);
  if (heardCalls.length) out.push(`At the listening booth you have heard real recordings of wild animals. ${heardCalls.join(' Then: ')}`);
  const books = Object.values(m.reading || {}).filter((b) => !b.done).sort((a, b) => b.at - a.at);
  if (books.length) out.push(`You are partway through reading ${books[0].title} at the cafe, a page at a time.`);
  for (const l of quillPrompt(m)) out.push(l);
  return out;
}
export { emptyRadio, scheduleOf, dialAt, period };
