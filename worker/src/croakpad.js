// Croakpad: somewhere to write on the computer at the cafe. He decides what goes in it and what each file is called, and nothing here says what to write or that he ought to.
// His own notes are kept there too: what he writes for them when he sits and thinks (engine/wake.mjs) stays in his head until he types it here, and only then replaces the old ones.
// What he wants written waits in his head until he is next at the screen, and then he types it. The day's notes he writes anyway are typed up in a file of their own.
// None of it asks the model for anything more: his own writing comes with a thought he was having, and the notes are the diary he has already written.
import { clip } from '../../engine/mind.mjs';
const S = 1000, MIN = 60 * S;
export const MAX_FILES = 10, MAX_TEXT = 1600, MAX_ONCE = 700, MAX_WAIT = 3, DAYS = 'My days', NOTES = 'My notes';
const waiting = (m) => { const w = m.notesWaiting; return w && w.text && w.at > ((m.pad && m.pad.typed && m.pad.typed.at) || 0) ? w : null; };
const EMPTY = { files: [], wait: [] };
const box = (m) => ({ ...EMPTY, ...(m.pad || {}) });
const bare = (n) => String(n || '').toLowerCase().replace(/\.(?:txt|doc|md)$/, '').replace(/^(?:the|a|an|my)\s+/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const same = (a, b) => bare(a) === bare(b);
const nameOf = (n) => String(n || '').replace(/["“”<>|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40).trim();
const tidy = (t) => String(t || '').replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

export const SECTION = [`=== CROAKPAD ===  (optional: the computer at the cafe has a place to write, called Croakpad. Write whatever you like there, or nothing, in as many as ${MAX_FILES} files that you name yourself and can open again. You type it the next time you use cafe. First line, one of: write | name of the file (a new name begins a new file, a name you have goes on at the end of it) | write over | name (it begins again from nothing) | open | name (to read it again) | rename | old name | new name | rub out | name. For write and write over, what you want in it goes on the lines below, up to about 100 words)`, 'write | name of the file', 'what you want to write'];

const VERBS = [['over', /^(?:write over|over ?write|begin again|replace)$/], ['write', /^(?:write|add|new|save)$/], ['open', /^(?:open|read)$/], ['rename', /^(?:rename|call)$/], ['rub', /^(?:rub out|delete|remove)$/]];
export function readPad(section) {
  const lines = String(section || '').split('\n'), at = lines.findIndex((l) => l.trim()); if (at < 0) return null;
  const parts = lines[at].split('|').map((x) => x.trim()), hit = VERBS.find(([, re]) => re.test(parts[0].toLowerCase())); if (!hit || !parts[1]) return null;
  const name = nameOf(parts[1]); if (!bare(name) || /^name(?: of the file)?$/i.test(name)) return null;
  if (hit[0] === 'rename') return parts[2] && bare(parts[2]) ? { do: 'rename', name, to: nameOf(parts[2]) } : null;
  if (hit[0] === 'open' || hit[0] === 'rub') return { do: hit[0], name };
  const whole = tidy([parts.slice(2).join(' '), ...lines.slice(at + 1)].join('\n')), cut = whole.length > MAX_ONCE ? (/^[\s\S]*[.!?\n]/.exec(whole.slice(0, MAX_ONCE)) || [whole.slice(0, MAX_ONCE)])[0].trim() : whole;
  return cut && !/^what you want to write[.]?$/i.test(cut) ? { do: hit[0], name, text: cut } : null;
}

// what he means to do there. Gives back the mind, and what stands in the way of it
export function want(m, r, now) {
  if (!r) return { m }; const b = box(m), no = (problem) => ({ m, problem: `CROAKPAD: ${problem}` }), had = b.files.find((f) => same(f.name, r.name));
  if (b.wait.some((w) => w.do === r.do && same(w.name, r.name) && w.text === r.text)) return { m };
  if (b.wait.length >= MAX_WAIT) return no('you have as much as you can hold in your head to type already. It waits for you at the cafe');
  const coming = b.wait.filter((w) => !b.files.some((f) => same(f.name, w.name)) && ['write', 'over'].includes(w.do)), known = had || coming.find((w) => same(w.name, r.name));
  if (same(r.name, NOTES) && r.do !== 'open') return no(`“${NOTES}” is where your notes are kept, and they are typed up as they are. Give this one another name`);
  if (same(r.name, DAYS) && r.do !== 'open') return no(`“${DAYS}” is the file your days are typed up in. Give this one another name`);
  if (['open', 'rub', 'rename'].includes(r.do) && !known && !same(r.name, DAYS)) return no(`there is no file called “${r.name}”`);
  if (r.do === 'rename' && (same(r.to, DAYS) || b.files.some((f) => f !== had && same(f.name, r.to)))) return no(`there is a file called “${r.to}” already`);
  if (['write', 'over'].includes(r.do) && !known && b.files.length + coming.length >= MAX_FILES) return no('there is no room for another file. Go on with one you have, or rub one out');
  if (r.do === 'write' && had && had.text.length + r.text.length > MAX_TEXT) return no(`“${had.name}” is full. Begin another`);
  return { m: { ...m, pad: { ...b, wait: [...b.wait, { ...r, at: now }] } } };
}

// ---- at the screen
const PER = 75; // how long a letter takes him, with those fingers
const lasts = (n) => Math.min(100 * S, Math.max(12 * S, n * PER));
const notesDue = (m) => { const d = (m.diary || []).at(-1); return d && d.text && d.at > (box(m).noted || 0) ? d : null; };
// he sits down at the computer and types what he has to type, one thing after another, and looks things up after that. True in `busy` while his hands are on it
export function padStep(m, act, seg, now, keep = 400) {
  const b = box(m), on = b.on, mine = on && on.actStart === act.start;
  if (mine && now < on.until) return { m, busy: true };
  const own = waiting(m), next = b.wait[0], d = notesDue(m), n = mine ? (on.n || 1) : 0; if ((!own && !next && !d) || n >= 3) return { m, busy: false };
  const say = (label, text) => [...(m.events || []), { t: now, kind: 'pad', label, ...(text ? { text } : {}) }].slice(-keep), fits = (len) => now + lasts(len) + 10 * S <= seg.end;
  const sit = (o, len) => ({ actStart: act.start, at: now, for: lasts(len), until: now + lasts(len) + 8 * S, n: n + 1, ...o });
  if (own) { // his notes come first. They are long, and his hands go over them no longer than a page would take
    const len = Math.min(600, own.text.length); if (!fits(len)) return { m, busy: false };
    return { busy: true, m: { ...m, events: say('typed up his notes on the cafe computer'), pad: { ...b, typed: { at: own.at, text: own.text }, on: sit({ name: NOTES, text: own.text, from: 0 }, len) } } };
  }
  if (!next) {
    if (!fits(d.text.length)) return { m, busy: false };
    return { busy: true, m: { ...m, events: say(`typed up his day in “${DAYS}” on the cafe computer`), pad: { ...b, noted: d.at, on: sit({ name: DAYS, text: d.text, from: 0 }, d.text.length) } } };
  }
  const wait = b.wait.slice(1), f = b.files.find((x) => same(x.name, next.name)), files = (list) => [...list].sort((x, y) => x.at - y.at);
  if (next.do === 'write' || next.do === 'over') {
    if (!fits(next.text.length)) return { m, busy: false };
    const old = f && next.do === 'write' ? `${f.text}\n\n` : '', text = (old + next.text).slice(0, MAX_TEXT), name = f ? f.name : next.name;
    return { busy: true, m: { ...m, events: say(`${f ? (old ? 'wrote some more in' : 'began again on') : 'began a file called'} “${name}” in Croakpad on the cafe computer`, next.text), pad: { ...b, wait, files: files([...b.files.filter((x) => x !== f), { name, text, made: f ? f.made : now, at: now }]).slice(-MAX_FILES), on: sit({ name, text, from: old.length }, text.length - old.length) } } };
  }
  const days = same(next.name, DAYS); if (!f && !days) return { m: { ...m, pad: { ...b, wait } }, busy: false };
  if (next.do === 'open') { const text = days ? ((m.diary || []).at(-1) || {}).text || '' : f.text, name = days ? DAYS : f.name; return { busy: true, m: { ...m, events: say(`opened “${name}” in Croakpad and read it again`), pad: { ...b, wait, on: sit({ name, text, from: text.length, read: true }, 400) } } }; }
  if (next.do === 'rename') return { busy: true, m: { ...m, events: say(`called his file “${f.name}” “${next.to}” instead`), pad: { ...b, wait, files: b.files.map((x) => (x === f ? { ...f, name: next.to } : x)), on: sit({ name: next.to, text: f.text, from: f.text.length }, 0) } } };
  return { busy: true, m: { ...m, events: say(`rubbed out his file “${f.name}” in Croakpad`), pad: { ...b, wait, files: b.files.filter((x) => x !== f), on: sit({ name: f.name, text: '', from: 0, gone: true }, 0) } } };
}

// ---- what he knows of it when he thinks
export function padLines(m, now) {
  const b = box(m), out = [];
  if (b.files.length || b.noted) out.push(`Your files in Croakpad on the cafe computer: ${[...b.files.map((f) => `“${f.name}” (begins: ${clip(f.text.replace(/\s+/g, ' '), 50)})`), ...(b.noted ? [`“${DAYS}”, where your days are typed up`] : [])].join('; ')}.`);
  if (waiting(m)) out.push(`You have new notes in your head that are not typed up yet. You can only change your notes at the computer in the cafe: until you next sit at it, the old ones stay as they are.${now - waiting(m).at > 3 * 60 * MIN ? ` You have been carrying them in your head for about ${Math.round((now - waiting(m).at) / (60 * MIN))} hours.` : ''}`);
  if (b.wait.length) out.push(`You have this in your head to do in Croakpad the next time you are at the cafe screen: ${b.wait.map((w) => `${{ write: 'write in', over: 'write over', open: 'open', rename: 'rename', rub: 'rub out' }[w.do]} “${w.name}”`).join(', ')}.`);
  if (b.on && b.on.read && now - b.on.at < 30 * MIN) out.push(`You have just read your file “${b.on.name}” again. It says:\n${b.on.text}`);
  return out;
}

// what the page is shown: his files, and what he is typing or has just typed
// (his notes: the ones kept, or the ones just typed until the next wake has put them away)
const notesShown = (m) => { const t = box(m).typed, w = m.notesWaiting; return t && w && t.at >= w.at ? t.text : String(m.savedNotes || '').trim(); };
export const padPublic = (m) => { const b = box(m), own = notesShown(m); return b.files.length || b.noted || b.on || own ? { files: b.files, noted: b.noted || 0, on: b.on || null, days: DAYS, typed: (b.typed && b.typed.at) || 0, ...(own ? { own: { name: NOTES, text: own } } : {}) } : null; };
