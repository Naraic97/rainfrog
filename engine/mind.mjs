// Everything about the frog as a creature that grows: what it has unlocked, what it plans, what it is
// interested in and wants, what it looks up at the cafe, and what visitors leave for it.
// No dependencies. Imported by wake.mjs.

import { rawBody, placeOf, pictureFor, tidyNotes } from './bookpics.mjs';
import { CRAFT_BOOKS, craftBooksFor, bodyOf, bestPart, craftUrl } from './craft.mjs';
import { bookFor, titled } from './books.mjs';
import * as life from '../docs/life.js';
import { WILD_SETS } from './wildsounds.mjs';
import * as sight from './sight.mjs';

// ---------- abilities that unlock as it goes ----------

export const ABILITIES = [
  { id: 'cafe', wake: 3, label: 'The internet cafe opens', desc: 'You can look things up on Wikipedia with a LOOK UP block, and the frog can browse at the cafe.' },
  { id: 'library', wake: 4, label: 'The cafe gets a bookshelf', desc: 'You can read real old books a few pages at a time (LOOK UP with library:), and poems (poetry:).' },
  { id: 'longer_plans', wake: 5, label: 'Longer plans', desc: 'Your PLAN can have 16 steps instead of 8.' },
  { id: 'listening', wake: 6, label: 'A listening booth', desc: 'You can listen to real recordings of frogs, rain and wild places (LOOK UP with sounds:). Hearing them helps your own voice grow.' },
  { id: 'reshape', wake: 8, label: 'Reshape the world', desc: 'You can change the ground and light (world.js), the panel (ui.js) and the front page (index.html). Your own body stays as it is.' },
  { id: 'more_hands', wake: 15, label: 'More hands', desc: 'You can write 10 files a wake instead of 6, up to 60 KB each instead of 40 KB.' },
];
// It has only ever lived on its island, so it must not know the human world by itself.
// his mind is his own: said to him plainly, with nothing in it about what he should look at
export const FREE = 'You can wonder about anything at all, near or far, big or small, and look it up. What you read is yours to think about, even when it is about things that are not on this island. You can follow a question from one page to the next, doubt what a page says, change your mind, or have an idea nobody gave you. It does not have to be useful, or about frogs, or lead to making anything.';
export const NAIVE = 'You are a small animal who has only ever lived on this island. You know only what you have seen, done, felt, read or been told here. You do not know human things you have not met: not science words like atom, not games like chess, not countries, machines or history. When you read or hear a word or idea you have no experience of, you do not know it. Say you have not heard that word, ask what it is, or guess from what you do know in a small animal way (a guess can be wrong). Never explain it with outside knowledge. Something you were told is only words someone said to you until you understand it.';
// he is a rain frog and there is nobody else like him, so a page about rain frogs is about somebody else. What his own body can do he finds out from his own body
export const OWN_KIND = 'You are a rain frog of your own kind, and nobody has ever met another one like you. What people write or say about rain frogs is about other frogs in other places: how they live, what they eat, what they cannot do. Some of it may be so for you as well, and some of it is not. Your own body and what you have really done tell you which.';
// and once he has met one, that is no longer so
export const ONE_OTHER = OWN_KIND.replace('of your own kind, and nobody has ever met another one like you.', 'and you have met one other that is made as you are, on the other side of the water. It is not you: it has its own colours, its own mind and its own life.');
export const ownKind = (met) => (met ? ONE_OTHER : OWN_KIND);
export const aboutFrogs = (t) => /\b(rain ?frogs?|breviceps|frogs?|toads?|amphibians?)\b/i.test(String(t || ''));
export const CORE_FILES = ['docs/world.js', 'docs/ui.js', 'docs/index.html'];

export function abilitiesFor(n) { return ABILITIES.filter((a) => n >= a.wake).map((a) => a.id); }
export function nextAbility(n) { return ABILITIES.find((a) => n < a.wake) || null; }
export function limitsFor(n, base) {
  const has = abilitiesFor(n);
  return {
    ...base,
    maxFilesPerWake: has.includes('more_hands') ? 10 : base.maxFilesPerWake,
    maxFileBytes: has.includes('more_hands') ? 60_000 : base.maxFileBytes,
    planSteps: has.includes('longer_plans') ? 16 : 8,
  };
}
export function abilityReport(n) {
  return { wake: n, list: ABILITIES.map((a) => ({ ...a, unlocked: n >= a.wake })) };
}

// ---------- the plan: what it intends to do over the next few hours ----------

export const clip = (t, n) => { t = String(t == null ? '' : t); if (t.length <= n) return t; const c = t.slice(0, n); const i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); if (i > n * 0.5) return c.slice(0, i + 1); const j = c.lastIndexOf(' '); return (j > n * 0.5 ? c.slice(0, j) : c).replace(/[,;:\s]+$/, '') + '…'; };
const clean = (s, max) => String(s || '').replace(/\s+/g, ' ').replace(/[<>]/g, '').trim().slice(0, max);

export function parsePlan(text, maxSteps) {
  const intents = [];
  const problems = [];
  for (const raw of String(text || '').split('\n')) {
    const line = raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim();
    if (!line) continue;
    const m = line.match(/^(use|go|walk|sleep|stay|touch|play|wander|explore|think|say|wait|greet)\b\s*(.*)$/i);
    if (!m) { problems.push(`plan line not understood: "${line.slice(0, 60)}"`); continue; }
    const verb = m[1].toLowerCase();
    const rest = m[2].trim();
    if (intents.length >= maxSteps) { problems.push(`plan: only ${maxSteps} steps are kept, the rest were dropped`); break; }
    if (verb === 'stay') { const t = clean(rest.replace(/^(?:in|home|at home)\b[\s:,]*/i, '').replace(/^["“]|["”]$/g, ''), 160); intents.push({ a: 'stay', what: life.stayKind(t), ...(t ? { said: t } : {}) }); }
    else if (verb === 'sleep') { if (/\b(out|outside|here|open|under)\b/i.test(rest)) intents.push({ a: 'sleepout' }); else intents.push({ a: 'use', place: 'burrow' }); }
    else if (verb === 'walk') { const to = clean(rest.replace(/^(?:over )?to\s+/i, ''), 90); if (to) intents.push({ a: 'walk', to }); else problems.push('plan: walk needs to say where, such as a direction or something that stands there'); }
    else if (verb === 'use' || verb === 'go') {
      // "go workshop to sort the wet charcoal": the place, and what he goes there for
      const plain = (t) => t.toLowerCase().replace(/^(the|to)\s+/, '').replace(/[^a-z]/g, ''), why = /^(.+?)[\s,:]+(?:in order )?(?:to|and)\s+(\S.*)$/i.exec(rest.replace(/^to\s+/i, '')), named = !!why && !life.PLACES[plain(rest)] && !!life.PLACES[plain(why[1])];
      const id = plain(named ? why[1] : rest);
      if (!life.PLACES[id] && verb === 'go' && rest) { intents.push({ a: 'walk', to: clean(rest.replace(/^to\s+/i, ''), 90) }); continue; }
      if (!life.PLACES[id]) { problems.push(`plan: "${line.slice(0, 40)}" is not a place (places: ${Object.keys(life.PLACES).filter((x) => !life.PLACES[x].wild).join(', ')}, and anywhere else you have found)`); continue; }
      intents.push({ a: verb, place: id, ...(named ? { for: clean(why[2].replace(/[.!]+$/, ''), 160) } : {}) });
    } else if (verb === 'touch') {
      const name = clean(rest.replace(/^(the|a|an)\s+/i, '').replace(/^["“]|["”]$/g, ''), 40);
      if (!name) { problems.push('plan: touch needs the name or kind of a thing you made'); continue; }
      intents.push({ a: 'touch', thing: name });
    } else if (verb === 'play') {
      const pm = rest.match(/^(.*?)(?:\s+["“]?([xXo.\- ]{3,20})["”]?)?$/);
      const name = clean((pm ? pm[1] : rest).replace(/^(the|a|an|my)\s+/i, '').replace(/^["“]|["”]$/g, ''), 40);
      if (!name) { problems.push('plan: play needs the name of something you made'); continue; }
      intents.push({ a: 'touch', thing: name, pattern: pm && pm[2] ? pm[2].trim() : '' });
    } else if (verb === 'explore') {
      const dir = rest.toLowerCase().replace(/[^a-z]/g, '').match(/^(?:to|the)*(north(?:east|west)?|south(?:east|west)?|east|west)/);
      if (!dir) { problems.push('plan: explore needs a direction, such as north or south-west'); continue; }
      intents.push({ a: 'explore', dir: dir[1] });
    } else if (verb === 'wander') intents.push({ a: 'wander' });
    else if (verb === 'greet') intents.push({ a: 'greet' });
    else if (verb === 'think') intents.push({ a: 'think', text: clip(clean(rest, 1500), 800) || undefined });
    else if (verb === 'say') {
      const t = clip(clean(rest.replace(/^["“]|["”]$/g, ''), 1000), 400);
      if (!t) { problems.push('plan: say needs something to say'); continue; }
      intents.push({ a: 'say', text: t });
    } else if (verb === 'wait') intents.push({ a: 'wait', minutes: Math.min(3, Math.max(1, parseInt(rest, 10) || 2)) });
  }
  return { intents, problems };
}

// ---------- interests and wants ----------

// "no", "(none)", "nothing new": an empty answer is not an interest or a want
const EMPTY_ANSWER = /^\(?\s*(no|none|nothing|nil|n\/?a|nothing new|nothing yet|same|unchanged|no change|nope|(?:leave|left) (?:it |this )?(?:empty|blank)|empty|blank)\s*\)?\.?$/i;
export const isEmptyAnswer = (s) => { const t = String(s || '').trim(); return t.length < 3 || EMPTY_ANSWER.test(t); };
const STOPW = new Set('the a an to of and or in on at for with from i my me is it be that this as by up out how what into have has been something seen looked told know find learn see'.split(' '));
const sig = (s) => [...new Set(String(s || '').toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOPW.has(w)))];
// two wants are the same if their plain words mostly overlap ("to know how flint is struck" / "to learn how flint is worked")
export const sameWant = (a, b) => { const A = sig(a), B = sig(b); if (!A.length || !B.length) return false; const t = new Set(B); return A.filter((w) => t.has(w)).length / Math.min(A.length, B.length) >= 0.6; };
const dedupeWants = (list, textOf = (x) => x) => { const out = []; for (const x of list) { const i = out.findIndex((y) => sameWant(textOf(x), textOf(y))); if (i < 0) out.push(x); else out[i] = x; } return out; };
const keyOf = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function parseInterests(text) {
  const out = [];
  const problems = [];
  for (const raw of String(text || '').split('\n')) {
    const line = raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim();
    if (!line || /^=+/.test(line) || /===/.test(line)) continue; // a section marker is never an interest
    const parts = line.split('|').map((x) => x.trim());
    const name = clean(parts[0], 40);
    if (!name || isEmptyAnswer(name)) continue;
    let strength = parseInt(parts[1], 10);
    if (!Number.isFinite(strength)) strength = 3;
    strength = Math.min(5, Math.max(1, strength));
    out.push({ name, strength, why: clean(parts.slice(2).join(' | '), 240) });
    if (out.length >= 12) { problems.push('interests: only 12 are kept'); break; }
  }
  return { list: out, problems };
}

export function parseWants(text) {
  const out = [];
  for (const raw of String(text || '').split('\n')) {
    const line = clean(raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ''), 140);
    if (line && !isEmptyAnswer(line)) out.push(line);
  }
  return dedupeWants(out).slice(0, 6);
}

// Some wants can be met for good. Once he has really heard wild rain frog recordings he has heard a call, and he cannot hold his own
// croak up next to them to compare, so those wants are settled and stop being carried from wake to wake.
export const SETTLED_WANTS = [
  { min: 1, re: /\bhear\w*\b[^.]*\bfrog\w*\b[^.]*\b(call|croak|recording|sound)/i },
  { min: 1, re: /\b(croak|call|voice|sound)s?\b[^.]*\blike\b[^.]*\bfrogs?\b|\bsound\w* like\b[^.]*\bfrogs?\b/i },
];
export const isSettledWant = (text, heardCount) => SETTLED_WANTS.some((x) => heardCount >= x.min && x.re.test(String(text || '')));
// takes the settled wants out of the list and into the ones he no longer wants
export function dropSettledWants(data, heardCount) {
  if (!data || !Array.isArray(data.wants) || !heardCount) return data;
  const gone = data.wants.filter((w) => isSettledWant(w.text, heardCount));
  if (!gone.length) return data;
  return { ...data, wants: data.wants.filter((w) => !gone.includes(w)), pastWants: [...(data.pastWants || []), ...gone].slice(-20) };
}

export function emptyInterests() { return { interests: [], wants: [], pastWants: [] }; }

export function mergeInterests(prev, newInterests, newWants, n, at) {
  const data = JSON.parse(JSON.stringify(prev && prev.interests ? prev : emptyInterests()));
  for (const it of newInterests) {
    const key = keyOf(it.name);
    if (!key) continue;
    let cur = data.interests.find((x) => x.key === key);
    if (!cur) { cur = { key, name: it.name, strength: it.strength, why: it.why, first: n, firstAt: at, last: n, mentions: 0, history: [] }; data.interests.push(cur); }
    cur.name = it.name;
    cur.strength = it.strength;
    if (it.why) cur.why = it.why;
    cur.last = n;
    cur.mentions += 1;
    cur.history.push([n, it.strength]);
    cur.history = cur.history.slice(-40);
  }
  if (newWants) {
    const keep = [];
    for (const text of newWants) {
      const key = keyOf(text);
      const old = data.wants.find((w) => keyOf(w.text) === key || sameWant(w.text, text));
      keep.push({ text, first: old ? old.first : n, last: n });
    }
    for (const w of data.wants) {
      if (!keep.some((k) => keyOf(k.text) === keyOf(w.text) || sameWant(k.text, w.text))) data.pastWants.push({ text: w.text, first: w.first, last: w.last });
    }
    data.pastWants = data.pastWants.slice(-20);
    data.wants = keep;
  }
  data.interests = data.interests.filter((i) => !isEmptyAnswer(i.name));
  data.wants = dedupeWants(data.wants.filter((w) => !isEmptyAnswer(w.text)), (w) => w.text);
  const nowKept = data.wants;
  data.pastWants = dedupeWants((data.pastWants || []).filter((w) => !isEmptyAnswer(w.text) && !nowKept.some((k) => sameWant(k.text, w.text))), (w) => w.text).slice(-20);
  data.interests.sort((a, b) => b.strength - a.strength || b.last - a.last);
  return data;
}

// ---------- the cafe: looking things up ----------

// "none", "(none)", "wikipedia: none", "none this time": nothing to look up, and not a page called None
const NO_LOOKUP = /^(no|none|nothing|nil|n a|nope|same|unchanged|no change)( (new|yet|now|today|tonight|for now|right now|this time|at the moment|to look up|to read|to search))*$/;
export const isNoLookup = (s) => NO_LOOKUP.test(String(s || '').toLowerCase().replace(/^\W*[a-z]+\s*:/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim());
export function parseLookups(text) {
  return String(text || '').split('\n').map((l) => clean(l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ''), 80)).filter((l) => l && !isNoLookup(l)).slice(0, 3);
}

async function getJson(url, ms = 8000, again = false) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project, GitHub Actions)', Accept: 'application/json' } });
  // asked to slow down: wait a moment and ask once more
  if (r.status === 429 && !again) { await new Promise((f) => setTimeout(f, 2500)); return getJson(url, ms, true); }
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export async function lookUp(topics, base = process.env.WIKI_BASE || 'https://en.wikipedia.org') {
  const found = [];
  for (const topic of topics) {
    try {
      const s = await getJson(`${base}/w/rest.php/v1/search/page?q=${encodeURIComponent(topic)}&limit=1`);
      const page = s.pages && s.pages[0];
      if (!page) { found.push({ topic, title: null, extract: 'Nothing was found for that.' }); continue; }
      const sum = await getJson(`${base}/api/rest_v1/page/summary/${encodeURIComponent(page.key)}`);
      const opening = articleParts(await wholeText(base, sum.title || page.title, getJson), 1500)[0];
      found.push({ topic, title: String(sum.title || page.title || '').slice(0, 100), extract: String((opening && opening.text) || sum.extract || page.description || '').slice(0, 1700) });
    } catch (e) {
      found.push({ topic, title: null, extract: `The cafe could not look that up (${String(e.message).slice(0, 60)}).` });
    }
  }
  return found;
}

// What the frog sees on its screen at the cafe: a search, the first few results, and the page it opens.
// Sources are a short fixed list of sites with proper APIs. It only ever gets back plain text, never a page.
export const SOURCES = ['wikipedia', 'wikibooks', 'how', 'dictionary', 'books', 'library', 'poetry', 'sounds', 'news', 'youtube'];
// some places in the cafe only open once the frog has grown into them
export const SOURCE_NEEDS = { library: 'library', poetry: 'library', sounds: 'listening' };
export const sourcesFor = (abilities, hasYoutube) => SOURCES.filter((s) => (!SOURCE_NEEDS[s] || (abilities || []).includes(SOURCE_NEEDS[s])) && (s !== 'youtube' || hasYoutube)).map((s) => (s === 'youtube' ? 'watch' : s)); // to him it is the moving pictures
const HOWISH = /^\s*(?:how (?:to|do|does|is|are|people)\b|ways? (?:to|of)\b|making\b)|\b(?:step by step|by hand|instructions?|method (?:of|for))\b|^\s*(?!spring|morning|evening|king|ring|wing|string|living|being|feeling|building|lightning|sting|ceiling|pudding|wedding)[a-z]{3,}ing (?:a |an |the |some |wet |dry |raw |green )?(?:raw)?(?:hides?|skins?|leather|clay|pots?|bowls?|fire|flint|stones?|wood|sticks?|bark|cord|rope|string|vines?|reeds?|grass|baskets?|nets?|fish|traps?|water|roofs?|shelters?|bows?|drums?|paint|dye|bread|glue|beads?|bricks?|tiles?|cloth|wool|thread|mats?|knots?)\b/i;
export function parseSource(topic) {
  topic = String(topic || '').replace(/^\s*(?:watch|videos?)\s*:/i, 'youtube:');
  const m = String(topic || '').match(/^\s*(wikipedia|wikibooks|dictionary|books|library|poetry|sounds|news|youtube|how|craft)\s*[:\-]\s*(.+)$/i);
  if (m) return { source: m[1].toLowerCase(), q: clean(m[2], 80) };
  // asking how a thing is done, whether or not he says so in the right words, is not asking what the word means
  return { source: HOWISH.test(String(topic || '')) ? 'how' : 'wikipedia', q: clean(topic, 80) };
}
// does a lookup sound like it wants to HEAR something? (used to send it to the listening booth when it did not name a source)
// a recording on Commons that can be played: its plain address, without what is hung on the end of it
export const playable = (u) => { const s = String(u || '').split(/[?#]/)[0]; return /^https:\/\/upload\.wikimedia\.org\/.+\.(ogg|oga|mp3|wav|flac|opus|webm)$/i.test(s) ? s : null; };
export const soundish = (topic) => !/^\s*(wikipedia|wikibooks|dictionary|books|library|poetry|sounds|news|youtube|watch|how)\s*[:\-]/i.test(String(topic || '')) && /\b(calls?|sounds?|hear|listen\w*|recordings?|songs?|sing\w*|croak\w*|noises?|voices?)\b/i.test(String(topic || ''));
const SOUND_FILLER = /\b(the|a|an|of|real|recordings?|recorded|calls?|sounds?|songs?|noises?|voices?|hear|listen\w*|sing\w*|croak\w*|what|does|do|like|how)\b/gi;
const WILD_AUDIO = /^https:\/\/(static\.inaturalist\.org|inaturalist-open-data\.s3\.amazonaws\.com)\/sounds\/[\w.\-]+\.(mp3|m4a|wav|ogg|aac)(\?\d+)?$/i;
// real recordings of wild animals, from iNaturalist (only ones their makers shared openly)
// a real recording from the kept set, if the question is about one of those animals (a rain frog is heard as a rain frog, not just any frog)
export function keptSound(q, pick = Math.random) {
  const s = String(q || '').toLowerCase();
  const key = Object.keys(WILD_SETS).filter((k) => s.includes(k) || (k === 'owl' && /\bowls?\b/.test(s)) || (k === 'thrush' && /thrush/.test(s))).sort((a, b) => b.length - a.length)[0];
  if (!key) return [];
  const set = WILD_SETS[key], at = Math.floor(pick() * set.length) % set.length;
  return [...set.slice(at), ...set.slice(0, at)].map((w) => ({ ...w }));
}
export async function wildSound(q, base = 'https://api.inaturalist.org', getJson, useKept = true) {
  const kept = useKept ? keptSound(q) : [];
  if (kept.length) return kept;
  const words = String(q || '').replace(SOUND_FILLER, ' ').replace(/\s+/g, ' ').trim() || String(q || '');
  const d = await getJson(`${base}/v1/observations?sounds=true&quality_grade=research&license=cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa,cc0&per_page=6&order_by=votes&q=${encodeURIComponent(words)}`);
  const hits = ((d && d.results) || []).map((o) => ({ o, s: (o.sounds || []).find((x) => x && WILD_AUDIO.test(String(x.file_url || '')) && x.license_code) })).filter((h) => h.s && h.o.taxon);
  // only if it is the creature that was asked for. A place or the weather is not an animal, however the library sorts it
  const want = words.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !/^(and|wild|night|rain|wind|water|leaves|leaf|trees?|forest|river|stream|sea|storm|thunder)$/.test(w)), called = (h) => `${h.o.taxon.preferred_common_name || ''} ${h.o.taxon.name || ''}`.toLowerCase();
  return hits.filter((h) => want.some((w) => called(h).includes(w.replace(/s$/, '')))).map((h) => ({ name: h.o.taxon.preferred_common_name || h.o.taxon.name, audio: h.s.file_url, who: String(h.s.attribution || '').replace(/\(c\)\s*/i, '').slice(0, 80), url: typeof h.o.uri === 'string' && /^https:\/\/www\.inaturalist\.org\//.test(h.o.uri) ? h.o.uri : null }));
}
async function getText(url, ms = 10000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project)', Accept: 'text/plain' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}
// the next stretch of a book: about a page, cut at the end of a sentence
// a book opens where its story or its first real page begins, not at who typed it up or the list of chapters
function storyStart(body) {
  const re = /[^\n]+(?:\n[^\n]+)*/g; let m, last = null;
  while ((m = re.exec(body)) && m.index < 15000) {
    const t = m[0].replace(/\s+/g, ' ').trim(), low = (t.match(/[a-z]/g) || []).length, prose = t.length > 110 && low > t.length * 0.6 && /[.!?,;:][”"’')]*$/.test(t) && !/transcriber|produced by|proofread|gutenberg|copyright|illustrat|printed (?:in|by)|published|all rights/i.test(t);
    if (prose) return last && last.t.length < 70 ? last.i : m.index; last = { i: m.index, t };
  }
  return 0;
}
export function nextPassage(full, offset, size = 1000, opens = '') {
  let body = String(full || '');
  const a = body.search(/\*\*\* ?START OF[^\n]*\n/);
  if (a >= 0) body = body.slice(body.indexOf('\n', a) + 1);
  const z = body.search(/\*\*\* ?END OF/);
  if (z > 0) body = body.slice(0, z);
  body = body.replace(/\r/g, '');
  if (!offset) { const i = opens ? body.search(new RegExp(opens.replace(/ /g, '\\s+'))) : -1; offset = i >= 0 ? i : storyStart(body); }
  if (offset >= body.length - 50) return { text: '', next: offset, done: true };
  let end = Math.min(body.length, offset + size);
  const stop = body.slice(end).search(/[.!?”"]\s/);
  if (end < body.length && stop >= 0 && stop < 200) end += stop + 1;
  return { text: body.slice(offset, end).replace(/\s+/g, ' ').trim(), from: offset, next: end, done: end >= body.length - 50, total: body.length };
}
const okThumb = (t) => (typeof t === 'string' && /^https:\/\/(upload\.wikimedia\.org|i\.ytimg\.com)\//.test(t) ? t : null);
const text = (v, n) => String(v == null ? '' : v).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
// plain text cut at the end of a sentence (or at least a word), never halfway through one
export function readable(v, n) {
  const t = String(v == null ? '' : v).replace(/<[^>]*>/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  if (t.length <= n) return t;
  const c = t.slice(0, n), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? '), c.lastIndexOf('.\n'));
  return i > n * 0.5 ? c.slice(0, i + 1) : c.replace(/\s+\S*$/, '') + '…';
}
// a whole article as plain text, headings kept as short lines and the reference sections left out
const SKIP_SECTION = /^(see also|references|notes|footnotes|external links|further reading|bibliography|sources|citations|gallery|works cited)$/i;
export function articleText(plain, max = 9000) {
  const parts = String(plain || '').replace(/\r/g, '').split(/\n=+\s*([^=\n]+?)\s*=+\s*\n/);
  const out = [parts[0].trim()];
  for (let i = 1; i < parts.length; i += 2) {
    if (SKIP_SECTION.test(parts[i].trim())) continue;
    const body = (parts[i + 1] || '').trim();
    if (body) out.push(`${parts[i].trim()}\n${body}`);
  }
  return readable(out.filter(Boolean).join('\n\n'), max);
}
// The real article, word for word, in parts he can take in at one sitting. Cut at its own headings where they fall well, and at the end of a sentence where they do not.
export const PART = 3000;
export function articleParts(plain, size = PART) {
  const raw = String(plain || '').replace(/\r/g, '').replace(/\{\\displaystyle[^\n]*\n?/g, '').split(/\n=+\s*([^=\n]+?)\s*=+\s*\n/), secs = [{ h: null, b: raw[0].trim() }];
  let skip = false; for (let i = 1; i < raw.length; i += 2) { const h = raw[i].trim(), b = (raw[i + 1] || '').trim(); skip = SKIP_SECTION.test(h); if (!skip && b) secs.push({ h, b }); }
  const out = []; let cur = { heads: [], text: '' }; const push = () => { if (cur.text.trim()) out.push({ heads: cur.heads, text: cur.text.trim() }); cur = { heads: [], text: '' }; };
  for (const { h, b } of secs) {
    let rest = b, head = h; if (!rest) continue;
    if (cur.text.length > size * 0.6 || (cur.text && cur.text.length + rest.length > size * 1.15)) push();
    while (rest) { const room = size - cur.text.length, bit = rest.length <= room * 1.1 ? rest : readable(rest, Math.max(600, room)).replace(/…$/, ''); cur.text += `${cur.text ? '\n\n' : ''}${head ? `${head}\n` : ''}${bit}`; if (h && !cur.heads.includes(h)) cur.heads.push(h); rest = rest.slice(bit.length).trim(); head = rest && h ? `${h} (carried on)` : null; if (rest) push(); }
  }
  push(); return out;
}
// which part to open: the heading he asked for, the next one after where he stopped, or the first
export function openPart(parts, { next = 0, heading = '' } = {}) {
  const want = String(heading || '').toLowerCase().trim(); if (want) { const i = parts.findIndex((p) => p.heads.some((h) => h.toLowerCase() === want)), j = i >= 0 ? i : parts.findIndex((p) => p.heads.some((h) => h.toLowerCase().includes(want) || want.includes(h.toLowerCase()))); if (j >= 0) return j; }
  return next > 0 && next < parts.length ? next : 0;
}
async function wholeText(base, title, getJson) { const d = await getJson(`${base}/w/api.php?action=query&prop=extracts&explaintext=1&format=json&redirects=1&titles=${encodeURIComponent(title)}`).catch(() => null), page = d && d.query && Object.values(d.query.pages || {})[0]; return page && page.extract ? page.extract : ''; }
function putPart(out, title, parts, i) { out.extract = parts[i].text; out.article = { title, part: i + 1, of: parts.length, heads: [...new Set(parts.slice(i + 1).flatMap((p) => p.heads))].slice(0, 16) }; }
async function fullArticle(base, title, getJson, max) {
  const d = await getJson(`${base}/w/api.php?action=query&prop=extracts&explaintext=1&format=json&redirects=1&titles=${encodeURIComponent(title)}`).catch(() => null);
  const page = d && d.query && Object.values(d.query.pages || {})[0];
  return page && page.extract ? articleText(page.extract, max) : '';
}

// the part of an article that says how something is done (a section on method, technique, process, making...), as plain text
// the words in a question that carry its meaning, cut to a stem so "soaking" finds "soaked"
const HOW_STOP = new Set(['how', 'what', 'the', 'and', 'with', 'from', 'into', 'that', 'this', 'made', 'make', 'making', 'done', 'does', 'people', 'first', 'long', 'ago', 'simple', 'simply', 'way', 'ways', 'about', 'using', 'used', 'get', 'getting', 'hand', 'hands', 'without', 'over', 'when', 'keep', 'work', 'working', 'together', 'things', 'thing', 'step', 'steps', 'method', 'instructions']);
export const queryStems = (q) => [...new Set(String(q || '').toLowerCase().match(/[a-z]{4,}/g) || [])].filter((w) => !HOW_STOP.has(w)).map((w) => w.slice(0, 5));
const stemHits = (stems, t) => { const x = String(t || '').toLowerCase(); return stems.filter((w) => x.includes(w)).length; };

export function methodPassage(plain, q = '') {
  const t = String(plain || '').replace(/\r/g, '');
  if (!t) return '';
  const parts = t.split(/\n=+\s*([^=\n]+?)\s*=+\s*\n/);
  const secs = [];
  for (let i = 1; i < parts.length; i += 2) secs.push({ h: parts[i], b: (parts[i + 1] || '').trim() });
  const long = secs.filter((x) => x.b.length > 150);
  const skip = /history|etymology|origin|see also|references|notes|external|further|bibliography|gallery|sources|legal|culture|in popular|name/i;
  const stems = queryStems(q);
  // when the question has words in it, the section that talks about them comes first; a section that does not is not an answer
  const onTopic = stems.length ? long.filter((x) => stemHits(stems, `${x.h} ${x.b}`) > 0).sort((a, b) => stemHits(stems, `${b.h} ${b.b}`) - stemHits(stems, `${a.h} ${a.b}`)) : long;
  if (stems.length && !onTopic.length) return '';
  // asked how to grow a thing, the part about growing it is the answer, whatever else mentions it
  const grow = /\b(grow\w*|plant\w*|sow\w*|seeds?|garden\w*)\b/i.test(q) && long.find((x) => /cultivat|growing|planting|sowing|propagat|agricultur/i.test(x.h));
  const pick = grow || onTopic.find((x) => /method|technique|process|production|making|manufactur|preparation|procedure|construction|how|use|usage|working|build|strik|tool/i.test(x.h)) || onTopic.find((x) => !skip.test(x.h)) || (stems.length ? onTopic[0] : null);
  if (pick) return readable(`${pick.h}. ${pick.b}`, 4500);
  return '';
}

// a search that finds nothing is tried again in plainer words, and from the encyclopedia, so he is not left looking at an empty page
export async function browse(topic, opts = {}) {
  const first = await browseOnce(topic, opts);
  if (!first.error || opts.noRetry) return first;
  const { source, q } = parseSource(topic);
  const words = q.split(/\s+/).filter((w) => w.length > 3);
  const tries = [];
  if (source !== 'wikipedia') tries.push(`wikipedia: ${q}`);
  if (words.length > 2) { tries.push(`wikipedia: ${words.slice(0, 2).join(' ')}`); tries.push(`wikipedia: ${words.slice(-2).join(' ')}`); }
  if (words.length) tries.push(`wikipedia: ${words[0]}`);
  for (const t of [...new Set(tries)]) {
    const r = await browseOnce(t, { ...opts, noRetry: true });
    if (!r.error && r.extract) return { ...r, extract: `Nothing came up for "${q}", so this is the nearest thing.\n\n${r.extract}`, fellBack: true };
  }
  return first;
}
// a film, a game or a song that only shares a word with the question is a story about something else, not an answer to it
const MADE_UP = /\b(films?|movies?|video ?games?|games?|television|tv|series|sitcom|episodes?|novels?|albums?|songs?|singles?|bands?|musicals?|soundtracks?|anime|manga|comics?|characters?|franchise|record label)\b/i;
// people, towns, companies and things that happened once: not how a thing is done
export const NEWSY = /\b(1[5-9]\d\d|20\d\d)\b|\b(born|died|actor|actress|politician|singer|musician|footballer|city|town|village|county|township|census|suburb|compan(?:y|ies)|corporation|labou?r union|trade union|sit-down|crisis|election|battle|war|ranch|school|university|airport|station|disambiguation|surname|topics referred|brand|candy|confectionery|sweets?|snack|restaurant|manufacturer|trademark|software|nonprofit|ballet|dance|martial art)\b/i;
export const isStory = (p) => /\((?:[^)]*\s)?(film|video game|game|tv series|series|novel|album|song|band|musical|soundtrack|comics|character|play)\)$/i.test(String(p.title || '')) || MADE_UP.test(String(p.description || ''));
// asked is what he looked up. Stories go to the back (or out, when he wants to know how a thing is done), unless a story is what he asked for by name
export function realPages(pages, asked, only = false) {
  if (MADE_UP.test(asked)) return pages; const plain = (x) => String(x || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const story = (p) => isStory(p) && (only || plain(p.title) !== plain(asked)); const real = pages.filter((p) => !story(p)); return only ? real : [...real, ...pages.filter(story)];
}
// The blue words in the part he is reading: the other pages it leads to, in the order they come up. All of them that fit, none picked out for him
export function linksIn(partText, titles, own = '', max = 30) {
  const t = String(partText || '').toLowerCase(), out = [];
  for (const title of titles || []) {
    const name = String(title).replace(/\s*\([^)]*\)/g, '').trim(), n = name.toLowerCase(); if (n.length < 3 || n === String(own).toLowerCase()) continue;
    let i = t.indexOf(n); while (i >= 0 && (/[a-z0-9]/.test(t[i - 1] || '') || /^s?[a-z0-9]/.test(t.slice(i + n.length, i + n.length + 2).replace(/^s$/, '').replace(/^s(?![a-z0-9])/, '')))) i = t.indexOf(n, i + 1);
    if (i >= 0) out.push([i, String(title)]);
  }
  out.sort((a, b) => a[0] - b[0] || b[1].length - a[1].length); const step = Math.max(1, out.length / max); // too many to show: spread evenly along the page
  return Array.from({ length: Math.min(max, out.length) }, (_, i) => out[Math.floor(i * step)][1]);
}
async function browseOnce(topic, opts = {}) {
  const r = await browsePage(topic, opts); if (!r.article || r.source === 'craft') return r;
  const base = r.source === 'wikibooks' ? (opts.wikibooksBase || 'https://en.wikibooks.org') : (opts.wikiBase || 'https://en.wikipedia.org');
  const d = await getJson(`${base}/w/api.php?action=query&prop=links&plnamespace=0&pllimit=500&format=json&redirects=1&titles=${encodeURIComponent(r.article.title)}`).catch(() => null), pg = d && d.query && Object.values(d.query.pages || {})[0];
  const links = linksIn(r.extract, ((pg && pg.links) || []).map((l) => l.title), r.article.title); if (links.length) r.article.links = links;
  return r;
}
const NO_PICTURE = /\b(sex\w*|porn\w*|erotic\w*|nud(?:e|ity)|genital\w*|penis\w*|vagina\w*|vulva\w*|breasts?|anus|orgasm|masturbat\w*|torture|execution|massacre|genocide|lynching|corpse|cadaver|mutilat\w*|decapitat\w*|suicide|self-harm|gore)\b/i;
// the picture on the pages of an old book that he has open, if there is one he has not looked at yet (bookpics.mjs)
function onPage(out, id, full, piece, opts, stems = [], span = null) {
  const body = rawBody(full), at = span || placeOf(body, piece), p = at && pictureFor(String(id), body, at[0], at[1], { seen: opts.sawPictures || [], stems }); if (p && !NO_PICTURE.test(p.about)) out.picture = { url: p.url, about: p.about };
}
// an old craft book, opened at the part about what he asked. Two books at most, and if neither will load he gets the encyclopedia as before
async function craftPage(q, opts, found = 0) {
  const stems = queryStems(q); if (!stems.length) return null; let best = null;
  for (const b of craftBooksFor(stems).slice(0, 2)) {
    const full = await getText(craftUrl(b.id), 12000).catch(() => ''); if (!/PROJECT GUTENBERG/i.test(String(full))) continue;
    const parts = articleParts(bodyOf(full)), hit = bestPart(parts, stems); if (hit.i >= 0 && hit.found >= Math.min(2, stems.length) && hit.found >= found && (!best || hit.score > best.hit.score)) best = { b, parts, hit, full };
  }
  if (!best) return null; const { b, parts, hit } = best, out = { source: 'craft', query: q, results: [b.title], title: `${b.title}, by ${b.by}`, extract: '', thumb: null, url: `https://www.gutenberg.org/ebooks/${b.id}`, error: null }; putPart(out, b.title, parts, hit.i); onPage(out, b.id, best.full, parts[hit.i].text, opts, stems); return out;
}
async function browsePage(topic, opts = {}) {
  const { source, q } = parseSource(topic);
  if (source === 'craft') { // going on with one of the old books
    const b = CRAFT_BOOKS.find((x) => x.title === (opts.open && opts.open.title)), full = b ? await getText(craftUrl(b.id), 12000).catch(() => '') : '', parts = full ? articleParts(bodyOf(full)) : []; const o = { source, query: q, results: [], title: null, extract: '', thumb: null, url: null, error: null };
    if (!parts.length) { o.error = 'The page would not load just now. It is still there for another time.'; return o; }
    o.title = `${b.title}, by ${b.by}`; o.results = [b.title]; o.url = `https://www.gutenberg.org/ebooks/${b.id}`; putPart(o, b.title, parts, openPart(parts, opts.open)); onPage(o, b.id, full, o.extract, opts); return o;
  }
  const out = { source, query: q, results: [], title: null, extract: '', thumb: null, url: null, error: null };
  const none = () => { out.error = 'Nothing came up for that.'; return out; };
  try {
    if (source === 'wikipedia' || source === 'wikibooks') {
      const base = source === 'wikibooks' ? (opts.wikibooksBase || 'https://en.wikibooks.org') : (opts.wikiBase || 'https://en.wikipedia.org');
      if (opts.open) { // going on with a page he has already begun
        const parts = articleParts(await wholeText(base, opts.open.title, getJson)); if (!parts.length) return none();
        out.title = text(opts.open.title, 100); out.results = [out.title]; out.url = `${base}/wiki/${encodeURIComponent(String(opts.open.title).replace(/ /g, '_'))}`; putPart(out, opts.open.title, parts, openPart(parts, opts.open)); return out;
      }
      const s = await getJson(`${base}/w/rest.php/v1/search/page?q=${encodeURIComponent(q)}&limit=10`);
      const pages = realPages(s.pages || [], q).slice(0, 4);
      out.results = pages.map((p) => text(p.title, 80)).filter(Boolean);
      if (!pages.length) return none();
      const sum = await getJson(`${base}/api/rest_v1/page/summary/${encodeURIComponent(pages[0].key)}`);
      out.title = text(sum.title || pages[0].title, 100);
      out.extract = text(sum.extract || pages[0].description, 700);
      // the whole article, not just its opening lines
      if (opts.paged) { const name = sum.title || pages[0].title, parts = articleParts(await wholeText(base, name, getJson)); if (parts.length) putPart(out, name, parts, openPart(parts, { next: (opts.pages || {})[name] })); }
      else { const whole = await fullArticle(base, sum.title || pages[0].title, getJson, 9000); if (whole && whole.length > out.extract.length) out.extract = whole; }
      out.thumb = NO_PICTURE.test(`${sum.title || ''} ${sum.description || ''}`) ? null : okThumb(sum.thumbnail && sum.thumbnail.source); // the words are his to read; the picture would also go up on a public page
      const link = sum.content_urls && sum.content_urls.desktop && sum.content_urls.desktop.page;
      out.url = typeof link === 'string' && /^https:\/\/[a-z.]*wiki(pedia|books)\.org\//.test(link) ? link : null;
    } else if (source === 'how') {
      // how people actually do a thing: the method / technique / process part of the best matching articles, not the opening summary
      const base = opts.wikiBase || 'https://en.wikipedia.org';
      const s = await getJson(`${base}/w/rest.php/v1/search/page?q=${encodeURIComponent(q)}&limit=10`);
      // the thing itself is looked up too: what the last word names (flint, in striking flint)
      const words = q.toLowerCase().match(/[a-z]{4,}/g) || [], thing = words.filter((w) => !HOW_STOP.has(w)).at(-1);
      if (thing && words.length > 1) { const s2 = await getJson(`${base}/w/rest.php/v1/search/page?q=${encodeURIComponent(thing)}&limit=5`).catch(() => null); s.pages = [...(s.pages || []), ...((s2 && s2.pages) || []).filter((p) => !(s.pages || []).some((x) => x.title === p.title))]; }
      // a page named for the thing comes before one that only mentions it (rawhide before a mallet with a rawhide head)
      const only = (t) => { const w = String(t || '').toLowerCase().replace(/\([^)]*\)/g, '').match(/[a-z]{3,}/g) || [], st = queryStems(q); return w.length > 0 && w.every((x) => st.some((y) => x === y || (x.startsWith(y) && x.length <= y.length + 3))); }, named = (t) => stemHits(queryStems(q), t) + (only(t) ? 1.5 : 0), pages = realPages(s.pages || [], q, true).filter((p) => !NEWSY.test(`${p.title} ${p.description || ''}`)).map((p, i) => [p, i]).sort((a, b) => named(b[0].title) - named(a[0].title) || a[1] - b[1]).map(([p]) => p).slice(0, 4);
      if (!pages.length) return (opts.paged && await craftPage(q, opts)) || none();
      out.results = pages.map((p) => text(p.title, 80)).filter(Boolean);
      const stems = queryStems(q);
      let best = null, missed = 0;
      for (const pg of pages.slice(0, 4)) {
        const d = await getJson(`${base}/w/api.php?action=query&prop=extracts&explaintext=1&format=json&redirects=1&titles=${encodeURIComponent(pg.title)}`).catch(() => { missed += 1; return null; });
        const page = d && d.query && Object.values(d.query.pages || {})[0];
        const passage = methodPassage(page && page.extract, q);
        if (!passage) continue;
        const score = stems.length ? stemHits(stems, `${page.title} ${passage}`) + 2 * named(page.title) : 1;
        if (!best || score > best.score) best = { score, page, passage };
        if (score >= stems.length + 2 || (!named(page.title) && score >= Math.max(2, stems.length))) break;
      }
      if (opts.paged) { const old = await craftPage(q, opts, best ? stemHits(stems, best.passage) : 0); if (old) return old; }
      if (best) { out.title = `${text(best.page.title, 80)}: how it is done`; out.extract = best.passage; out.url = `https://en.wikipedia.org/wiki/${encodeURIComponent(String(best.page.title).replace(/ /g, '_'))}`; }
      // the page itself, opened at the part that tells how, so he can go on from there
      if (best && opts.paged) { const name = String(best.page.title), parts = articleParts(best.page.extract), h = best.passage.split('. ')[0]; if (parts.length) { out.title = text(name, 100); const n = (opts.pages || {})[name]; putPart(out, name, parts, n ? openPart(parts, { next: n }) : openPart(parts, { heading: h })); } }
      if (!out.extract && missed) { out.error = 'The page would not load just now. It is still there for another time.'; return out; }
      if (!out.extract) return none();
    } else if (source === 'dictionary') {
      const base = opts.dictBase || 'https://en.wiktionary.org';
      const word = q.split(/\s+/)[0].toLowerCase();
      const d = await getJson(`${base}/api/rest_v1/page/definition/${encodeURIComponent(word)}`);
      const entries = d.en || [];
      if (!entries.length) return none();
      out.results = entries.slice(0, 4).map((e) => `${word} (${text(e.partOfSpeech, 20).toLowerCase()})`);
      out.title = word;
      out.extract = text(entries.slice(0, 3).map((e) => `${text(e.partOfSpeech, 20)}: ${text(e.definitions && e.definitions[0] && e.definitions[0].definition, 160)}`).join(' · '), 700);
      out.url = `https://en.wiktionary.org/wiki/${encodeURIComponent(word)}`;
    } else if (source === 'books') {
      const base = opts.booksBase || 'https://openlibrary.org';
      const d = await getJson(`${base}/search.json?q=${encodeURIComponent(q)}&limit=4&fields=title,author_name,first_publish_year,key`);
      const docs = (d.docs || []).slice(0, 4);
      if (!docs.length) return none();
      out.results = docs.map((x) => text(x.title, 80));
      const f = docs[0];
      out.title = text(f.title, 100);
      out.extract = text(`By ${(f.author_name || ['an unknown author']).slice(0, 2).join(' and ')}${f.first_publish_year ? `, first published ${f.first_publish_year}` : ''}.`, 300);
      out.url = typeof f.key === 'string' && /^\/works\/[A-Za-z0-9]+$/.test(f.key) ? `https://openlibrary.org${f.key}` : null;
    } else if (source === 'library') {
      // real books from Project Gutenberg, read a page at a time and picked up where it left off
      const base = opts.gutendexBase || 'https://gutendex.com';
      const rest = Object.entries(opts.finished || {}).filter(([, x]) => x).map(([k]) => k), kept = opts.gutendexBase ? null : bookFor(q, rest);
      const d = kept ? { results: [{ id: kept.id, title: kept.title, authors: [{ name: kept.by }], formats: { 'text/plain': `https://www.gutenberg.org/cache/epub/${kept.id}/pg${kept.id}.txt` } }] } : await getJson(`${base}/books?search=${encodeURIComponent(q)}&languages=en`);
      const books = (d.results || []).slice(0, 4);
      if (!books.length) return none();
      out.results = books.map((b) => text(b.title, 80));
      const f = books[0];
      const fmt = f.formats || {};
      const url = fmt['text/plain; charset=utf-8'] || fmt['text/plain; charset=us-ascii'] || fmt['text/plain'];
      if (typeof url !== 'string' || !/^https?:\/\/([a-z0-9.-]+\.)?(gutenberg\.org|gutenberg\.lib\.md\.us)\//.test(url)) { out.title = text(f.title, 100); out.extract = 'The cafe only has the cover of this one, no readable copy.'; return out; }
      const id = String(f.id);
      const at = Math.max(0, Number((opts.reading || {})[id]) || 0), start = (opts.finished || {})[id] ? 0 : at; // one that he has finished begins again
      const full = await getText(opts.gutenbergBase ? url.replace(/^https?:\/\/[^/]+/, opts.gutenbergBase) : url);
      // the title and then a thing: the book is opened at the part about that, and his place in it stays where it was
      const thing = titled(q) ? q.slice(q.toLowerCase().indexOf(titled(q).title.toLowerCase()) + titled(q).title.length).replace(/^\s*[:,\-]\s*/, '').trim() : '', stems = queryStems(thing);
      if (stems.length) {
        const parts = articleParts(bodyOf(full)), hit = bestPart(parts, stems); out.title = `${text(f.title, 100)}${kept ? `, by ${kept.by}` : ''}`; out.url = `https://www.gutenberg.org/ebooks/${encodeURIComponent(id)}`;
        if (hit.i >= 0) { out.extract = text(`Opened at the part about ${thing}: ${parts[hit.i].text}`, 6400); out.book = { id, title: text(f.title, 100), next: at, done: !!(opts.finished || {})[id], far: null, peek: thing }; onPage(out, id, full, parts[hit.i].text, opts, stems); } else out.extract = `You went through it for ${thing}, and found nothing about that.`;
        return out;
      }
      const p = nextPassage(full, start, 5600, kept ? kept.opens : '');
      const by = (f.authors || []).slice(0, 2).map((a) => text(a.name, 50)).join(' and ');
      out.title = text(f.title, 100) + (by ? `, by ${by}` : '');
      out.book = { id, title: text(f.title, 100), next: p.next, done: p.done, far: p.total ? Math.min(100, Math.max(1, Math.round((p.next / p.total) * 100))) : p.done ? 100 : null };
      out.extract = p.text ? text(`${start ? 'Picking up where it left off: ' : 'From the start: '}${tidyNotes(p.text)}`, 6400) : 'It has reached the end of this book.';
      if (p.text) onPage(out, id, full, p.text, opts, [], [p.from, p.next]);
      out.url = `https://www.gutenberg.org/ebooks/${encodeURIComponent(id)}`;
    } else if (source === 'poetry') {
      const base = opts.poetryBase || 'https://poetrydb.org';
      let poems = [];
      for (const kind of ['title', 'author']) {
        const d = await getJson(`${base}/${kind}/${encodeURIComponent(q)}/title,author,lines`).catch(() => null);
        if (Array.isArray(d) && d.length) { poems = d; break; }
      }
      poems = poems.filter((x) => x && Array.isArray(x.lines)).slice(0, 4);
      if (!poems.length) return none();
      out.results = poems.map((x) => text(x.title, 80));
      const f = poems[0];
      out.title = `${text(f.title, 80)}, by ${text(f.author, 50)}`;
      out.extract = text(f.lines.slice(0, 16).join(' / '), 900);
    } else if (source === 'sounds') {
      // real recordings of wild animals first (a rain frog really calling), then Wikimedia Commons for rain, wind and other places
      const wild = await wildSound(q, opts.wildBase || 'https://api.inaturalist.org', getJson, !opts.noKept).catch(() => []);
      if (wild.length) {
        out.results = wild.map((w) => text(w.name, 60));
        out.title = `a ${text(wild[0].name, 60)}`;
        out.extract = text(`A real recording of a ${wild[0].name}, made far away in the wild${wild[0].who ? `, shared by ${wild[0].who}` : ''}.`, 300);
        out.audio = wild[0].audio; out.url = wild[0].url; out.wild = true;
        return out;
      }
      const base = opts.commonsBase || 'https://commons.wikimedia.org';
      const look = (words) => getJson(`${base}/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch=${encodeURIComponent(`filetype:audio ${words}`)}&prop=imageinfo&iiprop=url|extmetadata|size`);
      // the ones that will really play come first, and among those the ones whose names say most of what was asked for
      const asked = q.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !/^(the|and|sounds?|recordings?)$/.test(w)), fits = (p) => asked.filter((w) => String(p.title).toLowerCase().includes(w.replace(/s$/, ''))).length;
      // someone reading an article or saying a word is not the sound itself
      const readAloud = (p) => /^File:\s*(LL-Q|[A-Z][a-z]{1,2}-)|\barticle\b|spoken|pronunciation|wikipedia/i.test(String(p.title)) || /spoken (wikipedia|article|version)|audio version of|wikipedia article|pronunciation of/i.test(String(((p.imageinfo[0].extmetadata || {}).ImageDescription || {}).value || ''));
      const sorted = (d) => Object.values((d.query && d.query.pages) || {}).filter((p) => p.imageinfo && p.imageinfo[0] && !readAloud(p)).sort((a, b) => (!!playable(b.imageinfo[0].url) - !!playable(a.imageinfo[0].url)) || (fits(b) - fits(a)) || (a.index || 0) - (b.index || 0));
      let pages = sorted(await look(q)), nearest = false;
      // the library wants every word to match, so when the whole thing finds nothing it tries the main word, and only keeps what is named for it
      if (!pages.length && asked.length > 1) { for (const w of [`${asked[0]} sound`, `${asked[0]} ambience`, asked[0]]) { if (pages.length) break; pages = sorted(await look(w)).filter((p) => new RegExp(`\\b${asked[0].replace(/s$/, '')}`, 'i').test(String(p.title)) && playable(p.imageinfo[0].url)); } nearest = pages.length > 0; }
      if (!pages.length) {
        // nothing to listen to: read about it instead, so the visit is not wasted on a blank page
        const alt = await browse(`wikipedia: ${q}`, opts);
        // a page that only shares a word with what was asked is not an answer (rain on leaves is not a game with rain in its name)
        const near = alt && alt.title && asked.length && asked.filter((w) => String(alt.title).toLowerCase().includes(w.replace(/s$/, ''))).length >= Math.ceil(asked.length * 0.6);
        if (near && alt.extract) return { ...alt, extract: `There was no recording of that to listen to, so you read about it instead.\n\n${alt.extract}`, fellBack: true };
        return none();
      }
      out.results = pages.map((p) => text(String(p.title).replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, ''), 80));
      const f = pages[0], info = f.imageinfo[0], md = info.extmetadata || {};
      out.title = out.results[0];
      const desc = text(md.ImageDescription && md.ImageDescription.value, 400);
      const who = text(md.Artist && md.Artist.value, 60);
      out.extract = text(`${nearest ? `There was nothing for exactly "${q}". This was the nearest. ` : ''}A recording${who ? ` by ${who}` : ''}. ${desc || 'No description came with it.'}`, 600);
      out.audio = playable(info.url);
      out.url = typeof info.descriptionurl === 'string' && /^https:\/\/commons\.wikimedia\.org\//.test(info.descriptionurl) ? info.descriptionurl : null;
    } else if (source === 'news') {
      const base = opts.newsBase || 'https://hn.algolia.com';
      const d = await getJson(`${base}/api/v1/search?query=${encodeURIComponent(q)}&tags=story&hitsPerPage=4`);
      const hits = (d.hits || []).filter((h) => h.title).slice(0, 4);
      if (!hits.length) return none();
      out.results = hits.map((h) => text(h.title, 90));
      out.title = text(hits[0].title, 100);
      out.extract = text(`A Hacker News story with ${hits[0].points || 0} points and ${hits[0].num_comments || 0} comments.`, 200);
      out.url = hits[0].objectID && /^\d+$/.test(String(hits[0].objectID)) ? `https://news.ycombinator.com/item?id=${hits[0].objectID}` : null;
    } else if (source === 'youtube') {
      if (!opts.youtubeKey) { out.error = 'YouTube is not switched on for the cafe yet.'; return out; }
      const base = opts.youtubeBase || 'https://www.googleapis.com';
      const d = await getJson(`${base}/youtube/v3/search?part=snippet&type=video&safeSearch=strict&maxResults=4&q=${encodeURIComponent(q)}&key=${encodeURIComponent(opts.youtubeKey)}`);
      const items = (d.items || []).filter((i) => i.id && /^[\w-]{6,20}$/.test(String(i.id.videoId))).slice(0, 4);
      if (!items.length) return none();
      out.results = items.map((i) => text(i.snippet && i.snippet.title, 90));
      const f = items[0];
      out.title = text(f.snippet.title, 100);
      out.extract = text(`${f.snippet.channelTitle ? `From the channel ${text(f.snippet.channelTitle, 60)}. ` : ''}${text(f.snippet.description, 300)}`, 450);
      out.thumb = okThumb(f.snippet.thumbnails && ((f.snippet.thumbnails.medium || f.snippet.thumbnails.default || {}).url));
      out.url = `https://www.youtube.com/watch?v=${f.id.videoId}`;
    }
  } catch (e) { out.error = `The page would not load (${text(e.message, 60)}).`; }
  return out;
}

// ---------- gifts: things the owner leaves as GitHub issues ----------

export async function fetchGifts(env = process.env) {
  const repo = env.GITHUB_REPOSITORY;
  const token = env.GITHUB_TOKEN;
  if (!repo || !token) return [];
  const base = env.GITHUB_API_BASE || 'https://api.github.com';
  const owner = repo.split('/')[0];
  try {
    const r = await fetch(`${base}/repos/${repo}/issues?state=open&creator=${encodeURIComponent(owner)}&per_page=5&sort=created&direction=asc`, {
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'rainfrog', 'X-GitHub-Api-Version': '2022-11-28' },
    });
    if (!r.ok) return [];
    const issues = await r.json();
    return issues
      .filter((i) => !i.pull_request && i.user && i.user.login === owner && !/^\s*mizzle watch\b/i.test(i.title || ''))
      .slice(0, 4)
      .map((i) => ({ file: `gift #${i.number}`, number: i.number, text: `${i.title}\n${i.body || ''}`.trim().slice(0, 1500) }));
  } catch { return []; }
}

export async function closeGifts(gifts, wake, env = process.env) {
  const repo = env.GITHUB_REPOSITORY;
  const token = env.GITHUB_TOKEN;
  if (!repo || !token) return;
  const base = env.GITHUB_API_BASE || 'https://api.github.com';
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'rainfrog', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' };
  for (const g of gifts) {
    if (!g.number) continue;
    try {
      await fetch(`${base}/repos/${repo}/issues/${g.number}/comments`, { method: 'POST', headers, signal: AbortSignal.timeout(8000), body: JSON.stringify({ body: `The frog read this on wake ${wake}.` }) });
      await fetch(`${base}/repos/${repo}/issues/${g.number}`, { method: 'PATCH', headers, signal: AbortSignal.timeout(8000), body: JSON.stringify({ state: 'closed', state_reason: 'completed' }) });
    } catch { /* a gift that stays open is simply read again */ }
  }
}

// ---------- telling the frog about its body and the island ----------

const hhmm = (t) => new Date(t).toISOString().slice(11, 16);

// how his body feels, in the words a body has. He is never shown a number or told that anything is full or used up: a creature that sees its
// own meters starts topping them up instead of living. Clear signs of satiety and being rested are just as real as hunger and tiredness.
export function feels(needs = {}) {
  const n = (k) => (Number.isFinite(needs[k]) ? needs[k] : 60), out = [];
  if (n('belly') < 18) out.push('You are very hungry and it is hard to think of much else'); else if (n('belly') < 40) out.push('You are hungry, and there is not much in your belly'); else if (n('belly') < 58) out.push('What you ate last has gone down, and you could eat again'); else if (n('belly') >= life.FULL) out.push('Your belly is comfortably full; you are not hungry'); else out.push('You have enough in your belly for now');
  if (n('rest') < 18) out.push('Your eyes keep closing by themselves'); else if (n('rest') < 38) out.push('You are tired'); else if (n('rest') >= life.WELL_RESTED) out.push('You are awake and well rested'); else out.push('You have been awake for a while; you can still do things, but you could rest later');
  if (n('comfort') < 18) out.push('Your skin is tight and sore and nowhere feels right'); else if (n('comfort') < 38) out.push('Your skin feels a bit dry and uncomfortable');
  if (n('social') < 18) out.push('It has been very quiet, and you are lonely'); else if (n('social') < 40) out.push('You miss company; it has been too quiet and you would like someone to be with');
  if (n('curiosity') < 38) out.push('You feel restless and would like something to hold your attention');
  return out.length ? `${out.join('. ')}.` : 'Nothing about your body is bothering you.';
}
export function describeBody(sim, events, n, nowMs) {
  const p = life.pose(sim, nowMs);
  const mood = life.feeling(sim);
  const places = Object.entries(life.PLACES).filter(([id, pl]) => { if (!life.canReach(sim, id)) return false; const u0 = Object.values(pl.uses)[0]; return !(u0.requires && !sim.abilities.includes(u0.requires)); }).map(([id, pl]) => {
    const [uid, u] = Object.entries(pl.uses)[0];
    const closed = u.requires && !sim.abilities.includes(u.requires);
    const wait = Math.max(0, Math.ceil(((sim.cooldowns[`${id}:${uid}`] || 0) - nowMs) / 60000));
    // only what really runs out is ever said to have: food that has been eaten, sleep he does not need, a box nobody has put anything in
    const spent = id === 'nook' && sim.bookRest > nowMs ? ' [your eyes are tired of small print, and will be for a while yet]' : !wait ? '' : uid === 'nap' ? '' : uid === 'mail' ? ' [you looked not long ago and nothing has come since]' : life.runsOut(uid) ? ' [you have eaten what there was, and more has not come yet]' : '';
    return `- ${id} (${pl.name}): ${id === 'burrow' ? 'your home, to be in out of the weather, and to lie down in when you are tired' : u.doing}${closed ? ' [not open yet]' : spent}`;
  });
  // the last dozen things, plus any step that was refused (so it always learns why)
  const keep = new Set([...events.filter((e) => e.kind !== 'refused').slice(-12), ...events.filter((e) => e.kind === 'refused').slice(-6)]);
  const recent = events.filter((e) => keep.has(e)).map((e) => `${hhmm(e.t)} ${e.kind === 'refused' ? 'could not: ' + e.text : (e.label || e.kind)}${e.text && e.kind !== 'refused' ? ` ("${e.text}")` : ''}`);
  const nxt = nextAbility(n);
  const lines = [
    `It is ${life.partOfDay(nowMs)} on the island. Right now you are: ${p.label}.`,
    `${feels(sim.needs)} You feel ${mood}.`,
    `A day on your island is six real hours long, so four island days and four nights pass in each real day; the sky follows that. When you are tired ${life.ashore(sim.pos) ? 'you sleep where you are, or in the hollow in the rock if you have found one' : 'you go home and sleep in the burrow'}, mostly at night. That happens by itself.`,
    'If you get very hungry, tired or lonely, your body goes and sees to it by itself before carrying on with your plan. When nothing is planned it potters about, strolls and visits places.',
    life.callerAt({ ...sim, stray: null }, nowMs) ? `A ${life.callerAt({ ...sim, stray: null }, nowMs).kind} is visiting the island right now. It will not stay all day.` : null,
    'You can plant a "plant" with MAKE: it grows by itself over real time, a seedling at first and in flower after about two days.',
    (sim.things || []).length ? null : 'You have not made anything for the island yet. Things you make stay and make it yours. They are made out there, by your own hands and from what you find. From in here you can make a sound in docs/sounds.json, if your skills allow it.',
    life.weatherTold(sim.weather) ? `The weather outside right now is ${life.weatherTold(sim.weather)}. Rain suits you; cold and heat wear you down, and shelter helps.` : null,
    sight.lookAround(sim, null, nowMs),
    'Places you can use:',
    ...places,
    ...(life.thingsList ? life.thingsList(sim, nowMs) : []),
    sim.skills === undefined ? null : `What you know how to do comes from what you care about and do: ${(sim.skills || []).length ? sim.skills.slice(0, 8).map((k) => `${k.name} (${life.skillWord(k.level)})`).join(', ') : 'nothing yet, since skills only come from interests you properly hold'}.`,
    (() => {
      const g = life.canUnlock('sound', sim.skills || []);
      return g.ok
        ? `You can make sounds: write docs/sounds.json (see "Sounds" in your guide). People who switch sound on will hear them. How rich a sound can be depends on how well you know sounds.`
        : `You already have one small call, a peep when you speak, which nobody taught you.`;
    })(),
    recent.length ? `What your body did since you last woke:\n${recent.join('\n')}` : 'Nothing happened since you last woke (this is your first wake, or the island was just made).',
    `What you have the use of: ${sim.abilities.length ? ABILITIES.filter((a) => sim.abilities.includes(a.id)).map((a) => a.label).join('; ') : 'nothing yet'}.`,
  ];
  return lines.join('\n');
}

// His notes and journal are his own, but two kinds of line in them go stale and then hold him back: lists of what he carries, and lines that say
// there is no way or no step for doing something. What he carries is told to him fresh, and there is always a way to try, so those are left out when they are read back.
const UNTRUE = /\b(?:wetting does not undo the drying|clay (?:question|lump) is (?:closed|settled)|lump went into the puddle\b[^.]*\bcame out(?: still)? firm|(?:that is |is still |that is still )?the only fire (?:so far|I have made)|flint str(?:ike|uck)\b[^.]*\bsparks?|(?:never|not) (?:yet )?(?:blown|leaned in and blown|leaned in and blew) on (?:a|the) red point|stopped before I leaned in and blew|(?:next red point|red point shows)\b[^.]*\blean in and blow[^.]*|(?:bow ?string|bow|cord)?\s*loop (?:keeps )?slip(?:s|ped|ping)?)\b/i; // his clay never got properly wet: the tests were run where there was no water
const STALE = /\bmy pack (?:holds|has|is|still)\b|\bnot in (?:my|the) pack\b|\bno (?:hand |tie |tying )?steps?\b|\bhand steps?\b|\bcan only look at\b|\b(?:cannot|can't|can not) (?:touch|pull|work|hold) (?:it|them|the \w+) (?:by name|from)|\bnot (?:something|a thing) I can (?:touch|pull)\b|\bwill not work any\b|\bnot (?:bind|work|touch|soak|try) (?:it|them|anything|any of them) on a guess\b/i;
// where his things are changes by the hour, and he is always told it as it is. Written down it is wrong by the next time he reads it
const MOVES = /^\s*(?:my |the )?pack\b\s*(?:\([^)]*\))?\s*(?::|holds|has|now)|\bin (?:my|the) pack\b|\b(?:is|are|lies?|sits?|kept|waiting|now) (?:\w+ )?(?:on|in|at) (?:the|my) (?:workshop(?: shel(?:f|ves)| bench)?|shel(?:f|ves)|bench|burrow)\b|\bnotes are out of date\b/i;
export const heardSpots = (radio) => ((radio && radio.log) || []).filter((e) => e && e.freq).map((e) => new RegExp(`\\b${String(e.freq).replace('.', '\\.')}\\b`));
export function freshNotes(text, heard = null) {
  return String(text || '').split('\n').map((line) => {
    const lead = (line.match(/^\s*[-*]\s*/) || [''])[0], body = line.slice(lead.length);
    const kept = (body.match(/[^.!?]+[.!?]*\s*/g) || [body]).filter((x) => !STALE.test(x) && !MOVES.test(x) && !UNTRUE.test(x) && !(heard && heard.some((h) => h.test(x)) && /\b(?:unheard|try|have not heard|not yet heard)\b/i.test(x))).join('').trim();
    return body.trim() && !kept ? null : body.trim() ? lead + kept : line;
  }).filter((l) => l !== null).join('\n');
}

// The last thing he really did about an interest, as the record has it: a try, a page, a programme, a picture, something made. Thinking about it is not doing.
export function lastDone(name, m, now) {
  const hit = (t) => life.mentions(String(t || ''), name);
  const all = [
    ...((m && m.lessons) || []).map((l) => ({ at: l.at, text: l.text, how: l.by === 'hands' ? 'tried' : l.by === 'page' ? 'read' : l.by === 'radio' ? 'heard' : 'was told' })),
    ...((m && m.tries) || []).map((t) => ({ at: t.at, text: `${t.intent} ${t.what || ''}`, say: t.intent, how: 'tried' })),
    ...((m && m.browsed) || []).map((b) => ({ at: b.at, text: `${b.topic || ''} ${b.title || ''}`, say: b.title || b.topic, how: 'read' })),
    ...((m && m.art) || []).map((a) => ({ at: a.at, text: `${a.title} ${a.what || ''}`, say: a.title, how: 'drew' })),
    ...((m && m.creations) || []).map((c) => ({ at: c.madeAt || c.at, text: `${c.name || c.kind} ${c.desc || ''}`, say: c.name || c.kind, how: 'made' })),
  ].filter((x) => x.at && x.at <= now && hit(x.text)).sort((a, b) => b.at - a.at)[0];
  if (!all) return 'nothing yet, only thinking about it';
  const h = (now - all.at) / 3600_000;
  return `${all.how} ${clip(String(all.say || all.text).split(':')[0], 90)}, ${h < 1 ? 'just now' : h < 6 ? 'earlier today' : h < 30 ? `${Math.round(h / 6)} island days ago` : `${Math.round(h / 6)} island days ago, a long while`}`;
}
