// Music. What a thing can sound like is worked out from how it is built and not from what anybody calls it, so an odd pot with a hole in its side is as good
// as one that has a name. Here is: what kind of instrument a thing is, which sounds are in it, how a tune is written down, and how he plays it (unevenly
// to begin with, and better as his hands learn it). No sound is made here (synth.js does that) and nothing is drawn (playing.js). The frog cannot change this file.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v)), r3 = (v) => Math.round(v * 1000) / 1000;
export const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rnd = (...k) => { let h = hash(k.join('|')); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, a: 1, single: 1 };
const count = (t, of, d, lo, hi) => { const m = new RegExp(`\\b(${Object.keys(NUM).join('|')}|\\d)\\s+(?:\\w+\\s+){0,2}${of}`, 'i').exec(t); return m ? clamp(NUM[m[1].toLowerCase()] || Number(m[1]) || d, lo, hi) : d; };

// Every kind: how it is held (pose), whether the mouth is free to hum, and its sounds. The first ones are what anybody finds at once, and the others come with playing.
// letter, what he would call it, and which hand or how it is struck. Kinds that play notes have them as numbers, 1 the lowest.
export const KINDS = {
  drum: { pose: 'lap', hum: true, words: 'a skin drawn over something hollow', sounds: [['d', 'the deep one, from the middle'], ['e', 'the ringing one, from the edge'], ['s', 'the sharp crack, with a flat hand near the rim'], ['m', 'the shut one, with the hand left lying on it'], ['r', 'a run of fingertips']] },
  shell: { pose: 'lap', hum: true, words: 'a hollow shell with nothing over it', sounds: [['d', 'a dull knock on the side'], ['e', 'a small dry tap on the rim']] },
  pot: { pose: 'pot', hum: true, words: 'a hollow pot', sounds: [['t', 'a small tap on the side, with one finger'], ['d', 'the deep soft one, with a hand clapped over the hole and off again'], ['k', 'a knock on the neck'], ['g', 'the deep one that slides, with the hand lifted slowly'], ['r', 'a run of fingertips on the belly']] },
  slit: { pose: 'lap', hum: true, words: 'a hollow piece of wood', sounds: [['d', 'the low side'], ['e', 'the high side'], ['k', 'a knock on the end']] },
  rattle: { pose: 'shake', hum: true, words: 'something loose shut up in something hollow', sounds: [['s', 'one shake'], ['k', 'a short stop'], ['w', 'round and round, a long hiss']] },
  rasp: { pose: 'rub', hum: true, words: 'a row of notches', sounds: [['s', 'a long scrape away'], ['k', 'a short scrape back']] },
  clappers: { pose: 'clap', hum: true, words: 'two hard things knocked together', sounds: [['k', 'a clear clack'], ['m', 'a shut clack, held tight']] },
  stones: { pose: 'lap', hum: true, notes: [3, 6], words: 'stones that ring' }, bars: { pose: 'lap', hum: true, notes: [3, 7], words: 'a row of sounding wood' }, chimes: { pose: 'strike', hum: true, notes: [2, 5], words: 'hanging things that ring' },
  flute: { pose: 'blow', hum: false, notes: [2, 7], words: 'a tube with holes in it' }, whistle: { pose: 'blow', hum: false, notes: [2, 4], words: 'a small hollow thing that is blown' }, panpipe: { pose: 'blow', hum: false, notes: [3, 7], words: 'tubes of different lengths side by side' },
  horn: { pose: 'blow', hum: false, notes: [2, 3], words: 'a wide hollow thing, blown at the narrow end' }, bow: { pose: 'pluck', hum: false, notes: [2, 5], words: 'a string on a bent stick' }, strings: { pose: 'pluck', hum: true, notes: [2, 7], words: 'strings drawn tight' },
  roarer: { pose: 'whirl', hum: true, words: 'a flat slip on the end of a cord', sounds: [['w', 'whirled slowly, a low growl'], ['r', 'whirled fast, and it climbs']] },
  friction: { pose: 'rub', hum: true, words: 'a stick standing on a skin, and rubbed', sounds: [['g', 'a long groan'], ['k', 'a short grunt']] },
  struck: { pose: 'lap', hum: true, words: 'something of his own that answers when it is struck', sounds: [['d', 'a knock in the middle'], ['e', 'a knock at the end']] },
  self: { pose: 'self', hum: true, words: 'your own hands, feet and voice', sounds: [['c', 'a clap'], ['s', 'a stamp'], ['p', 'a pat on the belly'], ['r', 'a short croak']] },
};
export const NOTES = '1234567';
// the same strokes on clay that has never been in a fire: it does not ring, and the air in it hardly stirs
const RAW = { t: 'a dull pat on the side, with one finger', d: 'a faint puff, with a hand clapped over the hole and off again', k: 'a dead knock on the neck', g: 'a long faint puff, with the hand lifted slowly', r: 'a patter of fingertips on the belly' };
export const isRaw = (s) => !!s && s.stuff === 'clay' && ['pot', 'shell', 'struck', 'stones', 'bars', 'chimes', 'clappers', 'slit'].includes(s.kind);

// is there something here that sounds, and what sort of thing is it? `i` is anything he carries, keeps or has made
const VESSEL = /\b(pot|jar|jug|vessel|urn|bottle|flask|gourd|bowl|cup)s?\b/i, FULL = /\b(seeds?|pebbles?|grit|beans?|stones?|berries|peas|sand|gravel|teeth|buttons?)\b/i, INSIDE = /\b(inside|shut up in|shut in|sealed|closed up|that rattles?|rattling|rattles)\b/i;
// has it been through a fire? Words like "unfired" and "it has not been fired" are about a fire too, and mean the opposite
const NOT_FIRED = /\b(?:un|non-?)(?:fired|baked)\b|\b(?:not|never|hasn't|isn't|wasn't|nor|without being)\b(?: \w+){0,4} (?:fired|baked)\b|\b(?:before|until|till|once|when|if|after) (?:it|they|he|she|this|that)?(?: \w+){0,3} ?(?:fired|baked)\b|\b(?:to be|ready to be|could be|can be|should be|must be|wants to be|needs to be|waiting to be) (?:fired|baked)\b/g;
export function isFired(i) { if (!i) return false; if (i.fired || (i.mats || []).includes('firedclay')) return true; return /\b(fired|baked)\b/.test(`${i.name || ''}. ${i.desc || ''}. ${i.base || i.note || ''}`.toLowerCase().replace(NOT_FIRED, ' ')); }
export function soundOf(i) {
  if (!i || !i.name) return null; const n = String(i.name).toLowerCase(), t = `${n}. ${i.desc || ''}. ${i.base || i.note || ''}`.toLowerCase(), has = (re) => re.test(t), is = (re) => re.test(n), mats = i.mats || [];
  if (/\b(drill|page|book|painting|picture|drawing|recording|broken|half of|pieces of|bits of|sticks? for|beater|loudspeaker|speaker|button)\b/.test(n)) return null;
  let kind = null, notes = 0;
  if (is(/\bbull-? ?roarer\b/) || (is(/\b(slat|slip|blade|paddle|sliver|flat (?:piece|bit|stick|bone|stone))\b.*\b(?:on|tied to|at the end of)\b.*\b(cord|string|twine|vine|thong)\b/) && !is(/\baxe|knife|hammer\b/))) kind = 'roarer';
  else if (is(/\bfriction drum\b/)) kind = 'friction';
  else if (is(/\b(udu|ghatam|pot ?-?drum)\b/) || (is(VESSEL) && has(/\b(?:hole|opening) (?:in|through|cut in|bored in|pushed through) (?:its|the|one) (?:side|belly|wall|shoulder)\b|\bside[- ]hole\b|\bsecond (?:hole|mouth)\b/) && !has(/\bcracked right|no bottom\b/))) kind = 'pot';
  else if (is(/\b(pan ?pipes?|syrinx)\b/) || (is(/\b(tubes|pipes|reeds|canes|straws)\b/) && has(/\b(different|stepped|longer and shorter|of all) lengths?\b/) && has(/\bside by side|in a row|tied|bound\b/) && has(/\b(blow\w*|notes?|sings?|whistl\w*)\b/))) { kind = 'panpipe'; notes = count(t, '(?:tubes|pipes|reeds|canes|straws)', 5, 3, 7); }
  else if (is(/\b(flute|fife|recorder|flageolet)\b/) || (is(/\b(pipe|tube|reed|cane|bone|elder)\b/) && has(/\bholes?\b/) && has(/\b(blow\w*|notes?|whistl\w*|sings?)\b/))) { kind = 'flute'; notes = 1 + count(t, 'holes?', 2, 1, 6); }
  else if (is(/\b(whistle|ocarina)\b/)) { kind = 'whistle'; notes = 1 + count(t, 'holes?', 1, 1, 3); }
  else if (is(/\b(conch|trumpet|blowing horn|shell horn)\b/) || (is(/\bhorn\b/) && has(/\bblow\w*\b/)) || (is(/\bshell\b/) && has(/\b(tip|point|end)\b[^.]*\b(knocked|cut|ground|broken|rubbed) (?:off|away|through)\b/))) { kind = 'horn'; notes = 3; }
  else if (is(/\b(lyre|harp|zither|lute|fiddle|banjo|guitar)\b/) || has(/\b(?:two|three|four|five|six|seven|\d) (?:\w+ )?strings (?:drawn|stretched|pulled|tied) (?:tight|across|over)\b/)) { kind = 'strings'; notes = count(t, 'strings?', 4, 2, 7); }
  else if (is(/\b(musical|mouth|singing|humming|strung) bow\b/) || (is(/\bbow\b/) && has(/\b(string|cord|sinew|gut)\b/) && !is(/\b(slack|unstrung)\b/))) { kind = 'bow'; notes = 3; }
  else if (is(/\b(slit|log|hollow(?:ed)? (?:log|branch|wood\w*))[- ]?drum\b/) || (is(/\bhollow(?:ed)? (?:log|branch|piece of wood)\b/) && has(/\b(slit|slot|tongue)\b/))) kind = 'slit';
  else if (is(/\b(rattles?|shakers?|maracas?)\b/) || (is(/\b(pot|cup|gourd|pod|shell|box|jar|ball|purse|skin|bark)\b/) && has(FULL) && has(INSIDE) && has(/\brattl\w*|\bshak\w*/))) kind = 'rattle';
  else if (is(/\b(rasp|scraper|guiro)\b/) && has(/\b(notch\w*|ridge\w*|teeth|cuts)\b/) || is(/\bnotched (?:stick|bone|wood|antler)\b/)) kind = 'rasp';
  else if (is(/\b(clappers?|claves?|clap ?sticks?|clackers?|castanets?)\b/)) kind = 'clappers';
  else if (is(/\b(xylophone|marimba|balafon)\b/) || is(/\brow of (?:sounding |ringing |singing )?(?:sticks|bars|wood)\b/) && has(/\b(ring|notes?|sound|sing)\w*\b/)) { kind = 'bars'; notes = count(t, '(?:sticks|bars|pieces)', 5, 3, 7); }
  else if (is(/\blithophone\b/) || (is(/\bstones?\b/) && has(/\b(ring(?:s|ing)?|sing(?:s|ing)?|chimes?)\b/) && (is(/\bchimes?|row|ringing|singing\b/)))) { kind = 'stones'; notes = count(t, 'stones?', 4, 3, 6); }
  else if (is(/\b(wind ?chimes?|chimes?|bells?|gong)\b/)) { kind = 'chimes'; notes = is(/\b(bell|gong)\b/) ? 2 : count(t, '(?:shells?|pieces|bells|sticks|tubes)', 4, 2, 5); }
  else if (/\b(drum|tabor|tom-?tom|bodhran|darbuka|djembe|bongos?|tambourine)\b(?! ?(?:sticks?|skins?|heads?|pegs?))/.test(n)) kind = i.bare || (i.was && /drum|tabor|djembe|darbuka/i.test(i.was.name || '') && !i.was.skin) || is(/\bshell\b/) ? 'shell' : 'drum';
  // What he has made himself has to be built like the thing for it to sound like one, whatever he calls it. What was given to him ready made is what it is
  const his = !!(i.made || i.kind === 'own' || (i.src && i.src.by === 'made')), mute = has(/\b(?:only|nothing but|just) (?:a )?(?:breath|air|hiss|(?:dull )?thuds?)\b|\bno (?:real |clear )?(?:note|sound)\b|\b(?:will|would|does|did) not (?:sound|ring|speak|sing)\b|\bmakes? (?:no|hardly any) sound\b/), part = (re) => !his || has(re);
  if (['flute', 'whistle', 'panpipe', 'horn'].includes(kind) && (mute || !part(/\b(holes?|open(?:ing)?|hollow|tip|tubes?|blow\w*)\b/) || his && has(/\b(blocked|solid|split (?:along|right|open)|not hollow)\b/))) return null;
  if (kind === 'pot' && !part(/\b(hole|opening|mouth in)\b/)) kind = 'shell'; if (kind === 'drum' && !part(/\b(skin|hide|rawhide|leather|stretched|membrane)\b/) && !mats.includes('rawhide') && !mats.includes('leather')) kind = 'shell'; if (['strings', 'bow'].includes(kind) && (mute || !part(/\b(strings?|cord|sinew|gut|twine|vine)\b/))) return null;
  if (kind === 'rattle' && (mute || !part(FULL) || !part(/\b(inside|in it|shut|sealed|closed|filled|full|loose|hold(?:s|ing)|with)\b/))) return null; if (kind === 'roarer' && (mute || !part(/\b(cord|string|twine|vine|thong)\b/))) return null; if (['stones', 'bars', 'chimes', 'slit', 'clappers', 'rasp', 'friction'].includes(kind) && mute) return null;
  // and a thing nobody has a word for, that answers all the same
  if (!kind && his && !mute && has(/\b(?:rings?|booms?|hums?|sings?|chimes?|clacks?|knocks?|sounds?) (?:\w+ ){0,4}(?:when|if|as) (?:it is |he |you |they are )?(?:struck|hits?|taps?|tapped|knock\w*|beat\w*)\b|\b(?:struck|tapped|hit|knocked)\b[^.]{0,40}\b(?:rings?|booms?|hums?|sings?|gives? (?:out )?an? (?:\w+ ){0,3}(?:note|sound|boom|ring))\b/)) kind = 'struck';
  if (!kind) return null; const rough = his && has(/\b(crude|crudely|rough|roughly|uneven|leaks?|leaky|wobbl\w*|weak|loose(?:ly)?|badly|lopsided|cracked)\b/) ? 1 : 0;
  // a pot that came to him ready made has been fired by whoever made it, unless it says otherwise
  const given = !his && kind === 'pot' && !/\bunfired\b|\bnot (?:been |yet )*fired\b/.test(t), stuff = isFired(i) || given && has(/\b(clay|pot|udu|ghatam)\b/) ? 'fired' : has(/\bclay\b/) || mats.includes('clay') ? 'clay' : has(/\bbone|antler|ivory\b/) ? 'bone' : has(/\bstones?|slate|flint\b/) || mats.includes('stone') ? 'stone' : has(/\bshells?\b/) ? 'shell' : has(/\breeds?|cane|bamboo|straw\b/) || mats.includes('reeds') ? 'reed' : has(/\b(brass|metal|copper|bronze|iron|tin)\b/) ? 'metal' : { pot: 'clay', stones: 'stone', chimes: 'shell', horn: 'shell', flute: 'reed', panpipe: 'reed', whistle: 'clay' }[kind] || 'wood';
  const parts = (i.model && i.model.parts) || [], big = parts.length ? Math.max(...parts.map((p) => Math.max(...(p.size || [0.3])))) : 0, size = clamp((is(/\b(small|little|tiny)\b/) ? 0.78 : is(/\b(big|large|great|huge|long)\b/) ? 1.3 : 1) * (kind === 'drum' && !is(/\b(small|big|little|large)\b/) && big ? clamp(big / 0.7, 0.8, 1.25) : 1), 0.7, 1.45);
  const wet = Number.isFinite(i.wet) ? i.wet : kind !== 'drum' && stuff === 'clay' && i.clay && Number.isFinite(i.clay.wet) ? i.clay.wet : i.skin && !i.skin.tight ? 70 : 12, slack = ['drum', 'friction', 'strings', 'bow'].includes(kind) ? (wet > 45 ? 1 : wet > 28 && kind !== 'bow' ? 0.45 : 0) : stuff === 'clay' && wet > 34 ? 1 : 0; // a wet skin only thuds, and so does soft clay
  const K = KINDS[kind]; return { kind, stuff, size: r3(size), slack, ...(rough ? { rough } : {}), ...(K.notes ? { notes: clamp(notes || K.notes[0], K.notes[0], K.notes[1]) } : {}), tune: hash(i.id || n) % 1000 };
}
export const SELF = { kind: 'self', stuff: 'self', size: 1, slack: 0, tune: 7 };
// all its sounds, in the order in which they are come upon
export const soundsIn = (s) => (!s ? [] : s.notes ? NOTES.slice(0, s.notes).split('').map((c, k) => [c, k === 0 ? 'the lowest' : k === s.notes - 1 ? 'the highest' : 'one between']) : KINDS[s.kind].sounds.filter(([c]) => !(s.kind === 'pot' && s.slack && c !== 't')).map(([c, w]) => [c, s.kind === 'pot' && isRaw(s) ? RAW[c] : w]));

// ---------- how a tune is written down ----------
// One line for each part of it, a letter or number for each sound, a dot for a rest, a dash to let the last note go on. Capitals are loud. Lines under it: his foot, and his voice if his mouth is free.
export const PACE = { slow: 66, steady: 88, quick: 112 }, MAX_STEPS = 32;
const strip = (x) => String(x || '').replace(/[|/\\\s,]+/g, '').replace(/[–—]/g, '-');
export function cleanLine(x, ok) { return strip(x).split('').map((c) => (c === '.' || c === '-' ? c : c === '_' || c === '0' ? '.' : ok.includes(c.toLowerCase()) ? c : '')).join('').slice(0, MAX_STEPS); }
export function readTune(text, s, known = null) {
  const lines = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean), ok = (known || soundsIn(s).map(([c]) => c)).join(''), parts = {}, out = { parts }; let order = null;
  for (const l of lines) {
    const m = /^(?:part\s+)?([a-d]|foot|feet|hum|voice|order)\s*[:=]\s*(.+)$/i.exec(l), k = m ? m[1].toLowerCase() : null, v = m ? m[2] : l;
    if (k === 'order') { order = (v.toUpperCase().match(/[A-D]/g) || []).slice(0, 12); continue; }
    if (k === 'foot' || k === 'feet') { const f = strip(v).replace(/[^.]/g, (c) => (/[xo*]/i.test(c) ? 'x' : '')).slice(0, MAX_STEPS); if (/x/.test(f)) out.foot = f; continue; }
    if (k === 'hum' || k === 'voice') { const h = cleanLine(v, '12345'); if (KINDS[s.kind].hum && /[1-5]/.test(h)) out.hum = h; continue; }
    const c = cleanLine(v, ok); if (!/[a-z1-7]/i.test(c)) continue; const id = k ? k.toUpperCase() : 'ABCD'[Object.keys(parts).length]; if (id && !parts[id]) parts[id] = c;
  }
  const ids = Object.keys(parts); if (!ids.length) return null; const steps = Math.max(...ids.map((k) => parts[k].length)), bar = steps <= 8 ? 8 : steps <= 12 ? 12 : steps <= 16 ? 16 : steps <= 24 ? 24 : 32;
  for (const k of ids) parts[k] = parts[k].padEnd(bar, '.'); out.order = (order || []).filter((k) => parts[k]); if (!out.order.length) out.order = ids.length > 1 ? [ids[0], ids[0], ids[1], ids[0]] : [ids[0], ids[0]]; out.bar = bar; return out;
}
export const sameTune = (a, b) => JSON.stringify([a.parts, a.order, a.foot || '', a.hum || '', a.pace]) === JSON.stringify([b.parts, b.order, b.foot || '', b.hum || '', b.pace]);

// ---------- how he plays it ----------
export const stepOf = (tune) => 60 / (PACE[tune.pace] || PACE.steady) / 2; // two steps to a beat
export const lengthOf = (tune) => tune.order.length * tune.bar * stepOf(tune);
// the times through it at one sitting: about a minute and a half of it, and never less than twice
export const roundsOf = (tune) => clamp(Math.round(90 / lengthOf(tune)), 2, 6);
export const REST = 1.6, LEAD = 2.2; // a breath between rounds, and settling himself before he starts
export const sittingMs = (tune) => Math.round((LEAD + roundsOf(tune) * (lengthOf(tune) + REST)) * 1000 + 1500);
// every sound of one time through, in seconds from its start. `ease` is how well his hands know it, 0 to 1: at first the beat wanders, some strokes come late or not at all.
// `take` makes one playing differ a little from the next, as they do
export function perform(tune, s, ease = 1, take = 0) {
  const st = stepOf(tune), ev = [], loose = 1 - clamp(ease, 0, 1), last = {}; let at = 0, drift = 0, hand = 0; const sw = KINDS[s.kind].notes ? 0.03 : 0.055; // the second of two leans on the first a little
  tune.order.forEach((id, b) => {
    const line = tune.parts[id] || '', turn = b === tune.order.length - 1;
    for (let k = 0; k < tune.bar; k++) {
      const c = line[k] || '.', T = at + k * st + (k % 2 ? sw * st : 0), key = [tune.id || tune.name, take, b, k];
      if (tune.foot) { const f = tune.foot[k % tune.foot.length]; if (f === 'x') ev.push({ t: T + (rnd(...key, 'f') - 0.5) * 0.03 * loose, v: 'foot', vel: k % 8 === 0 ? 0.8 : 0.6, by: 'foot', dur: st }); }
      if (tune.hum) { const h = tune.hum[k % tune.hum.length]; if (/[1-5]/.test(h)) { let n = 1; while (tune.hum[(k + n) % tune.hum.length] === '-' && n < 16) n++; ev.push({ t: T, v: `h${h}`, vel: 0.62, by: 'mouth', dur: n * st * 0.96 }); } }
      if (c === '.' || c === '-') continue;
      if (rnd(...key, 'miss') < loose * 0.1 && k % 8) continue; // his hand was not there in time
      drift = clamp(drift + (rnd(...key, 'd') - 0.5) * 0.05 * loose, -0.09, 0.09); let n = 1; while (line[k + n] === '-') n++;
      const loud = c !== c.toLowerCase(), strong = k % 8 === 0 ? 0.16 : k % 4 === 0 ? 0.08 : k % 2 ? -0.06 : 0, vel = clamp(0.62 + (loud ? 0.26 : 0) + strong + (turn && k > tune.bar - 5 ? 0.05 : 0) + (rnd(...key, 'v') - 0.5) * (0.08 + 0.3 * loose), 0.22, 1);
      hand = k % 4 === 0 ? 1 : hand === 1 ? 0 : 1; const v = c.toLowerCase(), t = Math.max(0, T + drift + (rnd(...key, 't') - 0.5) * (0.012 + 0.09 * loose));
      ev.push({ t, v, vel, by: hand, dur: Math.max(n * st * (n > 1 ? 0.97 : 0.9), 0.12), ...(loose > 0.35 && rnd(...key, 'w') < loose * 0.12 ? { weak: 1 } : {}) }); last[v] = t;
    }
    at += tune.bar * st;
  });
  return ev.sort((a, b) => a.t - b.t).map((e) => ({ ...e, t: r3(e.t), vel: r3(e.vel), dur: r3(e.dur) }));
}
// what is sounding at a moment of a whole sitting: which round, and how far into it
export function whereIn(play, ms) {
  const t = ms / 1000 - LEAD, one = lengthOf(play.tune) + REST, n = roundsOf(play.tune); if (t < 0) return { round: -1, t: t }; const r = Math.floor(t / one); return r >= n ? { round: n, t: 0 } : { round: r, t: t - r * one };
}
// a bit of tapping about, with no tune to it yet: what hands do with a thing that answers
export function fiddle(s, known, seed) {
  const L = known.length ? known : soundsIn(s).slice(0, 2).map(([c]) => c), one = () => { let o = ''; for (let k = 0; k < 16; k++) o += rnd(seed, 'g', k) < (k % 4 === 0 ? 0.85 : k % 2 === 0 ? 0.5 : 0.18) ? L[Math.floor(rnd(seed, 'n', k) * L.length)] : '.'; return o; }, a = one();
  return { id: `f${seed}`, name: null, pace: ['slow', 'steady'][Math.floor(rnd(seed, 'p') * 2)], bar: 16, parts: { A: /[a-z1-7]/.test(a) ? a : `${L[0]}...${L[0]}...`.padEnd(16, '.') }, order: ['A', 'A'] };
}

// ---------- what he hears in it ----------
// Only what an ear would tell him, and never what to do about it
export function heardIn(tune, s, ease) {
  const all = tune.order.map((k) => tune.parts[k]).join(''), hits = all.replace(/[.\-]/g, ''), used = new Set(hits.toLowerCase()), full = hits.length / Math.max(1, all.replace(/-/g, '').length), ids = new Set(tune.order), out = [];
  if (s.slack) out.push(['drum', 'friction', 'strings', 'bow'].includes(s.kind) ? 'It was damp and slack, and every sound in it was dull.' : 'It was too soft to ring.');
  else if (isRaw(s)) out.push('It was a dull pat every time, and nothing in it rang.');
  if (ease < 0.25) out.push('Your hands got in each other\'s way, and it never came out twice alike.'); else if (ease < 0.55) out.push('It held together for a while and then slipped, and you found it again.'); else if (ease > 0.85) out.push('Your hands went by themselves, and you could listen to it as if somebody else were playing.');
  if (used.size === 1) out.push('It was the one sound all through.'); else if (used.size >= 4) out.push('There were a good many different sounds in it.');
  if (full > 0.72) out.push('There was hardly a gap in it anywhere.'); else if (full < 0.24) out.push('There was more quiet in it than sound.');
  if (ids.size > 1 && tune.order[0] === tune.order.at(-1)) out.push('When the first part came round again you knew it at once.'); else if (ids.size === 1 && tune.order.length > 3) out.push('It went round and round on the same thing.');
  if (tune.foot) out.push('Your foot kept going under it.'); if (tune.hum) out.push('You could feel the hum in your own chest and in the thing you were playing at once.');
  return out.slice(0, 3).join(' ');
}
export const sketch = (tune) => [...Object.entries(tune.parts).map(([k, v]) => `${k}: ${v.replace(/(.{8})(?=.)/g, '$1 ')}`), ...(tune.foot ? [`foot: ${tune.foot}`] : []), ...(tune.hum ? [`hum: ${tune.hum}`] : []), `order: ${tune.order.join(' ')}`].join('\n');
