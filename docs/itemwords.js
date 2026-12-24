// What a card says about a thing: what it is, in plain words. His own words about it ("I press my cheek to...") are what he noticed, not what it is,
// so they are kept apart, and given only when the list of what happened does not already hold them.
const OWN = /\b(I|me|my|mine|myself)\b/;
const flat = (s) => String(s || '').toLowerCase().replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
// (a gift he has not looked into yet still carries the words of whoever gave it, and those stay as they are)
export function noteParts(o) {
  if (!o.looked && o.from !== 'made' && !(o.src && o.src.by === 'made')) return { plain: String(o.note || ''), own: '' };
  const all = (String(o.note || '').match(/[^.!?]+(?:[.!?]+["”')]*|$)\s*/g) || []).map((s) => s.trim()).filter(Boolean), i = all.findIndex((s) => OWN.test(s));
  return i < 0 ? { plain: all.join(' '), own: '' } : { plain: all.slice(0, i).join(' '), own: all.slice(i).join(' ') }; // once he starts talking, the rest is him too
}
const the = (n) => (/^(an?|the|some|his|my|one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s/i.test(n) ? n : `the ${n}`);
export function howSaid(how) { const m = /^by putting (.+) together with (.+)$/i.exec(String(how || '')); return m ? `from two things, ${the(m[1])} and ${the(m[2])}` : how || ''; }
// what he noticed, unless one of the labels already says it
export function noticed(o, labels) {
  const said = o.seen || noteParts(o).own, k = flat(said).slice(0, 80);
  const end = /[.!?…]["”')]*$/.test(said) ? said : `${said}…`;
  return !said || (labels || []).some((l) => flat(l).includes(k)) ? '' : end;
}
