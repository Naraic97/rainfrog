// How words are shown: a few at a time. Something long is said in short pieces, one after the other, and two who are talking take quick turns.
// Pure timing, shared by the page and its tests. The frog cannot change this file.
const MOST = 88;
// a text cut where a speaker would draw breath: at the ends of sentences, and inside a very long one at a comma or a joining word
export function pieces(text, most = MOST) {
  const out = []; const put = (s) => { s = s.trim(); if (s) out.push(s); };
  for (const s0 of String(text || '').replace(/\s+/g, ' ').trim().match(/[^.!?…]+[.!?…]+["”’)]*|[^.!?…]+$/g) || []) {
    let s = s0.trim(); while (s.length > most) {
      const near = [...s.matchAll(/[,;:] | (?=(?:and|but|so|because|then|when|while|which|where|or)\s)/g)].map((m) => m.index + (/[,;:]/.test(m[0]) ? 1 : 0)).filter((i) => i > 24 && i <= most && s.length - i > 14), at = near.length ? near[near.length - 1] : s.lastIndexOf(' ', most) > 24 ? s.lastIndexOf(' ', most) : most;
      put(s.slice(0, at)); s = s.slice(at).trim();
    }
    const last = out[out.length - 1]; if (last && /[.!?…]["”’)]*$/.test(last) && last.length + s.length < most * 0.55) out[out.length - 1] = `${last} ${s}`; else put(s);
  }
  return out;
}
export const lasts = (s) => Math.max(1700, Math.min(5200, 1000 + String(s).length * 42));
// how it was said, for the way they hold themselves
export const toneOf = (s) => (/\?["”’]?$/.test(s) ? 'ask' : /!["”’]?$|\b(ha|hah|good one|I like|lovely|warm)\b/i.test(s) ? 'glad' : /^(no|not|never|nah|hm+)\b/i.test(s) ? 'no' : 'tell');
export function beats(lines, start = 0) {
  let at = start; const out = []; for (const l of lines || []) { for (const text of pieces(l.text)) { const until = at + lasts(text); out.push({ who: l.who, text, tone: toneOf(text), at, until }); at = until + 120; } at += 260; } return out;
}
// the conversation at this moment: who is saying what, how, and how far into it he is
export function makeTalk() {
  let key = null, list = [];
  return (talk, now) => { if (!talk) return null; const k = `${talk.start}:${(talk.lines || []).length}`; if (k !== key) { key = k; list = beats(talk.lines, talk.start); } const b = list.find((x) => now >= x.at && now < x.until); return b ? { ...b, u: (now - b.at) / (b.until - b.at), ms: now - b.at } : null; };
}
// one voice on its own: a new text is begun at the beginning and shown to its end, even when what set it off has gone by then
export function makeReader() {
  let was = null, list = [], ends = 0;
  return (text, now, hold = false) => {
    if (text && text !== was) { was = text; list = beats([{ who: 'me', text }], now); ends = list.length ? list[list.length - 1].until : now; }
    if (!text && now >= ends) was = null;
    const b = list.find((x) => now >= x.at && now < x.until + 120); return b ? b.text : hold && text && list.length ? list[list.length - 1].text : null;
  };
}
