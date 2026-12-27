// Before he writes his notes he is told, plainly, the biggest things he did or saw since he last wrote them. He keeps no memory of his own between reflections, and he
// would otherwise see only the last dozen small things his body did. It says what happened and nothing more: never what it means, never that it answers something he has
// been wondering about. Noticing that is his.
import { clip } from './mind.mjs';

const MOST = 8, LEAST = 4, KEPT = 200;
// what fills every day. It is in his record, but it is not what a day is remembered for
const ROUTINE = new Set(['use', 'go', 'stay', 'wait', 'wander', 'amble', 'explore', 'refused', 'instinct', 'work', 'say', 'think', 'sleep', 'dream', 'skill', 'radio', 'music', 'browse', 'video', 'greet', 'touch', 'talk', 'wildfrog', 'weather', 'folk', 'button', 'wish', 'gift', 'sip', 'meal']);
// how much each kind of thing stays with him. The first that fits is the one that counts, and under LEAST it is left out
const WEIGHT = [
  [/^went back (?:to|for)\b|^noticed that .* in my pack\b|^(?:set|left|took|picked up) .*\b(?:down|shelf|pack|burrow|to work with it)\b|^looked (?:over|up)\b|^Looked closely\b|^tidied\b|^someone left\b|^chased\b|clay on the (?:heap|workshop floor)|^felt like himself|^stopped shivering|^was not thirsty|^came down from it|^went very still|^began to feel dry/i, 0],
  [/^heard thunder\b|^saw the flames go down\b|^found the last of the fire\b/i, 4],
  [/for the first time|never been before|never seen before|hit a tree|\bmoved into\b|home is gone|at his other place|would like to stay|\bgot him\b|which has died|\b(?:on|into) the sea\b|\bover the water\b|other side of the water|made as he is|\blittle group of three/i, 10],
  [/^tried\b[\s\S]*\bflame stood up\b/i, 10],
  [/^tried\b[\s\S]*\bNow holding:/i, 7],
  [/^tried\b/i, 6],
  [/^(?:struck my flint|added to|made|built|finished|planted|raked|pushed|Used .* to make)\b/i, 8],
  [/^saw that .* has changed$/i, 7],
  [/^came across\b/i, 3],
  [/^took from\b/i, 4],
];
const KIND = { hurt: 9, heron: 9, fire: 8, found: 7, weathered: 6, feeling: 6, workshop: 5, learned: 4 };
const weigh = (e) => {
  if (e.kind === 'talk') return /\b(?:brought|left .* at the shrine)\b/.test(e.label) ? 5 : /\bmoved into\b|home is gone|at his other place|would like to stay/.test(e.label) ? 10 : 0;
  if (ROUTINE.has(e.kind)) return 0;
  const hit = WEIGHT.find(([re]) => re.test(`${e.label} ${e.text || ''}`));
  return hit ? hit[1] : KIND[e.kind] || 5; // something new to the island, that nobody has weighed yet, is worth a mention
};

// the record is kept about him; he is told it as his own. What is about Quill is left as it is, because there "he" is Quill
const toHim = (t) => (/\bQuill\b/.test(t) ? t : t.replace(/\bhimself\b/g, 'yourself').replace(/\b[Hh]e was\b/g, 'you were').replace(/\b[Hh]e is\b/g, 'you are').replace(/\b[Hh]e (?:has|does)\b/g, (x) => (/has/.test(x) ? 'you have' : 'you do')).replace(/\b(?:[Hh]e|him)\b/g, 'you').replace(/\b(?:his|my)\b/g, 'your'));
const HIS = /^(?:\w+ed|saw|went|made|came (?:to|upon|across|home|down from)|found|took|set|struck|heard|felt|got|cut|began|put|had|slept|ate|built|lit|let|left|laid|kept|broke|tied|threw|hit|shot|caught|dug|fell|swam|flung|bent|wove|ground)\b/;
const sentence = (t) => { const s = (t.charAt(0).toUpperCase() + t.slice(1)).replace(/[,;:]+\.?$/, ''); return /[.!?…”]$/.test(s) ? s : `${s}.`; };
function plain(e) {
  const label = String(e.label || '').trim().replace(/[,;:]\.(?= )/g, '.'), text = String(e.text || '').trim();
  if (/^tried\b/i.test(label)) { // his own words for what he was after, then what came of it
    const what = label.replace(/^tried\s+/i, '').replace(/^then\s+/i, '');
    return `You tried something: ${sentence(what)}${text ? ` ${clip(text, 300)}` : ''}`;
  }
  const quill = /\bQuill\b/.test(label), first = label.charAt(0).toLowerCase() + label.slice(1), says = HIS.test(first) ? `you ${toHim(first)}` : toHim(label);
  // a thought of his that came with it is his already. What it looked like is worth keeping
  const seen = text && !quill && e.kind !== 'workshop' && !/^made a picture/.test(label) ? ` ${toHim(clip(text, 180)).replace(/(^|[.!?] )([a-z])/g, (_, a, b) => a + b.toUpperCase())}` : '';
  return `${sentence(clip(says, 220))}${seen}`;
}

const several = (names) => {
  const n = new Map(); for (const x of names) n.set(x, (n.get(x) || 0) + 1);
  const l = [...n].map(([x, k]) => (k > 1 ? `${x} (${k})` : x)); return l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0];
};
const bare = (s) => s.replace(/^(?:the|a|an|his) /i, '');
// the same thing happening over and over is one big thing, not many small ones
const GROUPS = [
  { re: /^pushed (.+) back into plain clay and took it up$/i, weight: 10, say: (n) => `You pushed ${n.length} of your clay things back into plain clay, after the rain had made them soft: ${several(n)}.` },
  { re: /^saw that (.+) has changed$/i, only: (e) => /\bNow it is (?:dark (?:with damp|and slick)|soft|fallen in)/.test(e.text || ''), weight: 9, say: (n) => `You saw that the wet had got into things you made of clay, and they had gone soft or sagged: ${[...new Set(n)].join(', ')}.` },
];

const idOf = (e) => `${e.t}|${e.kind}|${e.label}`, groupOf = (e) => GROUPS.findIndex((x) => x.re.test(e.label) && (!x.only || x.only(e)));

// The live record only reaches back some hours, and he does not write his notes every time. What is big enough to be told is put by until he has written them
export function keep(kept, events, since, now) {
  const all = new Map(); for (const e of [...(Array.isArray(kept) ? kept : []), ...(events || [])]) if (e && e.label && e.t > since && e.t <= now && (groupOf(e) >= 0 || weigh(e) >= LEAST)) all.set(idOf(e), { t: e.t, kind: e.kind, label: e.label, text: e.text || null });
  return [...all.values()].sort((a, b) => a.t - b.t).slice(-KEPT);
}

// trying the same thing again and having it go the same way is one thing that he did several times
const words = (t) => new Set(String(t || '').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3 && w !== 'tried'));
const alike = (a, b) => { const A = words(a), B = words(b); if (!A.size || !B.size) return false; let n = 0; for (const w of A) if (B.has(w)) n += 1; return n >= 2 && n / Math.min(A.size, B.size) >= 0.5; };
const again = (x, e) => (/^tried\b/i.test(e.label) ? /^tried\b/i.test(x.label || '') && alike(x.label, e.label) && alike(x.text, e.text) : x.label === e.label);

export function moments(events, since, now) {
  const seen = new Set(), all = [], groups = GROUPS.map(() => []);
  for (const e of events || []) {
    if (!e || !e.label || !(e.t > since) || e.t > now) continue;
    if (seen.has(idOf(e))) continue; seen.add(idOf(e));
    const g = groupOf(e); if (g >= 0) { groups[g].push(e); continue; }
    const w = weigh(e); if (w < LEAST) continue;
    const same = all.find((x) => again(x, e)), it = { t: e.t, w, label: e.label, text: e.text, say: plain(e) };
    if (same) Object.assign(same, it, { n: same.n + 1 }); else all.push({ ...it, n: 1 });
  }
  groups.forEach((l, i) => {
    if (l.length === 1) all.push({ t: l[0].t, w: 7, n: 1, say: plain(l[0]) });
    else if (l.length) all.push({ t: l.at(-1).t, w: GROUPS[i].weight, n: 1, say: GROUPS[i].say(l.map((e) => bare(GROUPS[i].re.exec(e.label)[1]))) });
  });
  // the biggest, and of two as big the later one; then told in the order they happened
  return all.sort((a, b) => b.w - a.w || b.t - a.t).slice(0, MOST).sort((a, b) => a.t - b.t).map((x) => `${x.say}${x.n > 1 ? ` (${x.n} times)` : ''}`);
}

// since: when he last wrote his notes, if that is known. If it is not, it goes back as far as the record does
export function recapText(events, since, now) {
  const l = moments(events, since || 0, now); if (!l.length) return '';
  return `## The biggest things ${since ? 'since you last wrote your notes' : 'you did or saw lately'}\n${l.map((x) => `- ${x}`).join('\n')}`;
}
