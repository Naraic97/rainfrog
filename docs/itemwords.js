// What a card says about a thing: what it is, in plain words. His own words about it ("I press my cheek to...") are what he noticed, not what it is,
// so they are kept apart, and given only when the list of what happened does not already hold them.
const OWN = /\b(I|me|my|mine|myself)\b/;
const flat = (s) => String(s || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
// (a gift he has not looked into yet still carries the words of whoever gave it, and those stay as they are)
export function noteParts(o0) {
  const o = o0.src && o0.src.by === 'apart' ? { ...o0, note: String(o0.note || '').replace(/^It came out of [^.]*\.?\s*/i, '') } : o0.src && o0.src.by === 'quill' ? { ...o0, note: String(o0.note || '').replace(/^\s*(?:A gift from Quill|Quill left it)\.?\s*$/, '') } : o0; // the line about where it came from says that already
  if (!o.looked && o.from !== 'made' && !(o.src && o.src.by === 'made')) return { plain: String(o.note || ''), own: '' };
  const all = (String(o.note || '').match(/[^.!?]+(?:[.!?]+["”')]*|$)\s*/g) || []).map((s) => s.trim()).filter(Boolean), i = all.findIndex((s) => OWN.test(s));
  return i < 0 ? { plain: all.join(' '), own: '' } : { plain: all.slice(0, i).join(' '), own: all.slice(i).join(' ') }; // once he starts talking, the rest is him too
}
const the = (n) => (/^(an?|the|some|his|my|one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s/i.test(n) ? n : `the ${n}`);
export function howSaid(how) { const m = /^by putting (.+) together with (.+)$/i.exec(String(how || '')); return m ? `from two things, ${the(m[1])} and ${the(m[2])}` : how || ''; }
// what he noticed, unless one of the labels already says it
export function noticed(o, labels) {
  const plain = /^(?:(?:just )?as you (?:left|found) it|wet on the outside|soaked through|(?:nearly )?dry|damp|fresh)\b/i.test(o.seen || ''), said = (plain ? '' : o.seen) || noteParts(o).own, k = flat(said).slice(0, 80);
  const end = /[.!?…]["”')]*$/.test(said) ? said : `${said}…`;
  return !said || (labels || []).some((l) => flat(l).includes(k)) ? '' : end;
}
// how hard a clay thing he has shaped and stood somewhere is just now. Below 34 it is dry right through and can no longer be squashed into a lump (worker/src/claywear.js)
export function clayNow(c) {
  const y = c && c.clay; if (!y || !Number.isFinite(y.wet)) return ''; if (c.fired || /\b(?<!un)fired\b/i.test(c.name || '')) return 'Solid: it has been fired, and rain cannot soften it.';
  if ((y.slump || 0) >= 3) return 'It has slumped into a heap.'; const w = y.wet, more = `${(y.slump || 0) > 1.5 ? ' It has sagged into itself and is losing its shape.' : (y.slump || 0) > 0.4 ? ' It has sagged a little.' : ''}${y.cracked ? ' There are cracks in it.' : ''}`;
  return `${w > 70 ? 'Not solid: the clay is wet and soft.' : w > 42 ? 'Not solid yet: the clay is damp and still gives when it is pressed.' : w >= 34 ? 'Nearly solid: firm on the outside, but not dry all the way through.' : 'Solid: the clay is dry and hard.'}${more} It has not been fired, so ${w > 70 ? 'if it stays this wet it will go back to plain clay' : 'a lot of rain would soften it'}.`;
}
// Whether something he did belongs on the card of a place: it happened there. What carries its place goes by that, and the rest only by the place being named outright.
// What he said, learned or got better at, and the words he looked up, name all sorts of places and happened at none of them
const NAMED = { cafe: /\bcafe\b/i, workshop: /\bworkshop\b|\b(?:on|at|by) (?:the|his) (?:work)?bench\b/i, radio: /\bradio\b/i, shrine: /\bshrine\b|\boffer(?:ing)? table\b/i, mailbox: /\bmailbox\b/i, pond: /\bpond\b/i, puddle: /\bpuddle\b/i, bugpatch: /\bbug patch\b/i, burrow: /\bburrow\b/i, hill: /\b(?:the|up the|on the) hill\b/i, mirror: /\bmirror\b/i, log: /\bold log\b/i, berrybush: /\bberry bush\b/i };
export function happenedAt(id, e) {
  if (!e || !e.label || !NAMED[id] || ['skill', 'learned', 'say'].includes(e.kind)) return false; if (e.kind === 'browse') return id === 'cafe'; if (e.place && e.kind !== 'weathered') return e.place === id || (e.place === 'nook' && id === 'cafe'); if (['sleep', 'dream'].includes(e.kind) && !Object.values(NAMED).some((rx) => rx.test(e.label))) return id === 'burrow';
  return NAMED[id].test(String(e.label).replace(/\([^)]*\)|“[^”]*”/g, ''));
}
