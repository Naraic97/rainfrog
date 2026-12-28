// Quill's home is his own work. He says what he will use, where it goes and how he wants it; this settles whether a hedgehog could
// really drag it there and whether it stays up. Nothing here tells him what a home ought to have: he finds that out by what happens.
import { mayTry, knows, chanceOf, practised, seesProp, leanMost } from './quilllearn.js';
export const STUFF = [
  { id: 'log', re: /\b(logs?|branch(?:es)?|boughs?)\b/i, say: 'a rotten log, pushed with his whole face', holds: 2 },
  { id: 'bark', re: /\bbark\b/i, say: 'slabs of bark', holds: 1 },
  { id: 'sticks', re: /\b(sticks?|twigs?|brush(?:wood)?|brambles?|thorns?|roots?|wood)\b/i, say: 'sticks', holds: 1 },
  { id: 'stones', re: /\b(stones?|pebbles?|rocks?|flints?|slates?|shells?|gravel)\b/i, say: 'stones, one at a time', holds: 1 },
  { id: 'moss', re: /\bmoss(?:es)?\b/i, say: 'moss', holds: 0 },
  { id: 'reeds', re: /\b(reeds?|rush(?:es)?|grass(?:es)?|straw|hay|ferns?|bracken|stalks?|stems?|ivy|vines?)\b/i, say: 'long stalks', holds: 0 },
  { id: 'feathers', re: /\b(feathers?|fluff|down|wool|fur)\b/i, say: 'feathers', holds: 0 },
  { id: 'flowers', re: /\b(flowers?|petals?|blossoms?|berr(?:y|ies)|hips?|haws?|acorns?|cones?|nuts?|nutshells?)\b/i, say: 'small bright things', holds: 0 },
  { id: 'earth', re: /\b(earth|mud|soil|clay|dirt|turf|sand)\b/i, say: 'earth, kicked up backwards', holds: 1 },
  { id: 'leaves', re: /\b(leaf|leaves)\b/i, say: 'leaves', holds: 0 },
];
// tying, weaving and sewing want fingers, and he has none: doing it, and how a thing is when somebody has done it
export const TYING = /\b(?:(?:re)?t(?:ie|ies|ying)|bind(?:s|ing)?|lash(?:es|ing)?|weav(?:e|es|ing)|knot(?:s|ting)?|braid(?:s|ing)?|plait(?:s|ing)?|twin(?:e|es|ing)|sew(?:s|ing)?|stitch(?:es|ing)?|thread(?:s|ing)?|string(?:s|ing)?|loop(?:s|ing)?|knit(?:s|ting)?|fasten(?:s|ing)?)\b/i;
export const TIED = /\b(?:tied|bound|lashed|woven|wove|knotted|braided|plaited|twined|sewn|stitched|threaded|strung|looped|knitted|fastened|cords?|twine|ropes?|strings?|baskets?|necklace|net|held (?:shut|together|on|fast|tight) (?:with|by))\b/i;
export const needsHands = (text) => TYING.test(text || '') || TIED.test(text || '');
const SIDES = [['over', /\b(over|roof|top|above|on it|across|cover)/i], ['inside', /\b(inside|in it|within|floor|bed|bottom|lining|middle|under)/i], ['front', /\b(front|door|doorway|entrance|way in|mouth|outside)/i], ['back', /\b(back|behind|rear)/i], ['left', /\bleft/i], ['right', /\bright/i]];
const clean = (s, n) => String(s || '').replace(/[<>|`]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
// cut at a whole word, and never in the middle of one
const whole = (s, n) => (s.length <= n ? s : s.slice(0, n + 1).replace(/[\s,;:.-]+\S*$/, ''));
// what it is called: the stuff itself, and not the whole of what he said he would do with it
const DOING = /^(?:(?:i(?:'ll| will| want to| mean to)?|then|and|to|go|down|up)\s+)*(?:bring|fetch|carry|drag|take|get|pick|gather|collect|pull|line|pad|patch|mend|build|make|put|pile|push|lay|roll|stuff|pack|find)\b/i;
export function nameOf(use) {
  const t = String(use || '').replace(/[.\s]+$/, ''); if (!DOING.test(t)) return whole(t, 60); const s = STUFF.map((x) => x.re.exec(t)).filter(Boolean).sort((a, b) => a.index - b.index)[0]; if (!s) return whole(t, 60);
  const words = t.slice(0, s.index).split(/\s+/).filter(Boolean), like = []; while (words.length && like.length < 2 && !/^(?:the|a|an|my|some|of|and|with|in|up|back|for|its?|them|those|these|that)$/i.test(words.at(-1)) && !DOING.test(words.at(-1))) like.unshift(words.pop());
  return [...like, t.slice(s.index).match(/^[\w-]+/)[0]].join(' ').toLowerCase();
}
// looking for something to eat is not building, whatever he has to shift to get at it
// levering and biting at the ground is digging, whatever he does it with. Some of it was once written down as a thing he had built in
export const PRISES = /\b(?:levers?|levering|pris(?:e|es|ing)|pry|pries|bit(?:e|es|ing))\b[^.]*\b(?:frost|ground|earth|bank|soil)\b/i;
const HUNTING = /\b(?:beetles?|slugs?|worms?|grubs?|snails?|something to eat)\b|\bbeetl$/i, HOMEWARDS = /\b(?:bring|fetch|carry|drag|home|nest|den|bed)\b/i;
export const isHunt = (t) => HUNTING.test(t || '') && !HOMEWARDS.test(t || '');
// what was written down before that was known: a hunt that was put into his walls, and names that were whole sentences or were cut short
export function tidy(q) {
  const bad = (l) => (l || []).some((b) => isHunt(b.use) || b.side === 'inside' && PRISES.test(b.how || '') || nameOf(b.use) !== b.use), set = (l) => l.filter((b) => !isHunt(b.use) && !(b.side === 'inside' && PRISES.test(b.how || ''))).map((b) => ({ ...b, use: nameOf(b.use) })); if (!q || !(bad(q.built) || bad((q.camp || {}).built))) return q;
  return { ...q, ...(q.built ? { built: set(q.built) } : {}), ...(q.camp && q.camp.built ? { camp: { ...q.camp, built: set(q.camp.built) } } : {}) };
}
// what he wrote: what he will use | where | how he wants it
export function readIdea(text) {
  const line = String(text || '').split('\n').map((l) => l.trim()).find((l) => l && !/^=/.test(l)); if (!line) return null;
  const [use, where, how] = line.split('|').map((x) => clean(x, 160)); if (!use || /^(none|nothing|no|n\/a|empty)\b/i.test(use)) return null;
  const s = SIDES.find(([, re]) => re.test(where || '')) || SIDES.find(([, re]) => re.test(use));
  // the first thing he names is what he goes for
  const hit = STUFF.map((x) => [use.search(x.re), x]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0])[0];
  if (isHunt(use)) return null;
  return { use: nameOf(use), kind: hit ? hit[1].id : null, side: s ? s[0] : null, how: clean(how, 160) };
}
const standing = (built) => built.filter((b) => !['over', 'inside'].includes(b.side)).reduce((a, b) => a + (STUFF.find((s) => s.id === b.kind) || { holds: 0 }).holds * b.n, 0);
export const MOST = 18, LAID = 3;
// he has been at it: what came of it
export function work(q, now, c = {}, rnd = Math.random) {
  const idea = q.idea, built = (q.built || []).map((b) => ({ ...b })), done = (came, extra = {}) => ({ q: { ...q, idea: null, ...extra }, came });
  if (!idea) return done('Stood and looked at it from three sides and went off without touching anything.');
  const st = STUFF.find((s) => s.id === idea.kind);
  if (!st) return done(`Went to look for ${idea.use} and there was none that he could shift.`);
  if (c.fetch && !(st.id === 'earth' && c.frost) && !c.fetch(st.id, idea.use)) return done(`Went all over for ${idea.use} and there was none worth the carrying.`);
  const side = idea.side || ['back', 'left', 'right'][Math.floor(rnd() * 3)];
  if (st.id === 'leaves') return done(c.wet ? 'The leaves were sodden and slid about, and it is no thicker.' : 'Packed them in, and it is thicker than it was.', c.wet ? {} : { den: Math.min(6, (q.den || 1) + 1) });
  if (side === 'over') {
    const frame = built.some((b) => b.side === 'over' && ['sticks', 'bark', 'log'].includes(b.kind));
    if (['stones', 'log', 'earth'].includes(st.id)) return done(`${st.id === 'log' ? 'The log' : st.id === 'earth' ? 'The earth' : 'Every stone'} came straight down into his bed. He got it all out again.`);
    if (standing(built) < 2) return done('It had nothing to lean on. It lay across for a moment and then it was in his bed.');
    if (!frame && !['sticks', 'bark'].includes(st.id)) return done('It fell through the middle, bit by bit, with him watching.');
  }
  if (st.id === 'earth' && c.frost) return done('The ground was shut hard with frost. Two scratches and a sore paw.');
  const same = built.find((b) => b.kind === st.id && b.side === side);
  if (same && same.n >= 4) return done('There was no room for any more there. It rolled off and he left it.');
  if (!same && built.length >= MOST) return done('He walked all round it and there was nowhere left to put anything.');
  const lean = side === 'over' && !c.raises ? leaned(q, built, st, idea, now, c, rnd) : null; if (lean) return done(lean.came, { ...(lean.built ? { built: lean.built } : {}), ...(lean.paws ? { paws: lean.paws } : {}) });
  // To stand a roof up on posts he has to be able to tie, and the frog has to have built a shelter before him. Until then a little of it lies across the back, and the rest comes down
  const raised = side === 'over' && !!c.raises; if (side === 'over' && !raised && built.filter((b) => b.side === 'over').reduce((a, b) => a + b.n, 0) >= LAID) { const s = st.id === 'sticks' && seesProp(q, now, rnd); return done(`He pushed it up on top of the rest, and the whole of it slid down behind. He put back what had been there before.${s ? ` ${s.came}` : ''}`, s ? { paws: s.q.paws } : {}); }
  const loose = needsHands(idea.how), how = loose ? '' : idea.how; // it is laid there and leans there; what was to be tied has come undone
  if (same) { if (raised) same.up = true; same.n += 1; same.at = now; if (how) same.how = how; } else built.push({ kind: st.id, use: idea.use, side, n: 1, how, at: now, ...(raised ? { up: true } : {}) });
  const place = { over: raised ? 'over the top' : 'across the back of it, where it leans on what is there', inside: 'inside', front: 'by the way in', back: 'at the back', left: 'on the left side', right: 'on the right side' }[side];
  const s = !raised && built.some((b) => b.side === 'over' && b.kind === 'sticks') ? seesProp(q, now, rnd) : null; // what lies up there already may do it while he is busy with something else
  return done(`Brought ${st.say} and worked it in ${place}. ${loose ? 'What he had meant to tie came undone, so it only leans there. It stayed.' : 'It stayed.'}${s ? ` He looked at the sticks across the back. ${s.came}` : ''}`, { built, ...(s ? { paws: s.q.paws } : {}) });
}
// Sticks that lean on each other over the back half of the nest, with nothing tied. Most of it comes down at first. The more often it has come off, the more sticks will stand,
// and only then is there anything for bark or bracken to lie on. null: this is not that, and it is laid across the back as before
function leaned(q, built, st, idea, now, c, rnd) {
  if (!mayTry(q, 'prop')) return null; const up = built.find((b) => b.side === 'over' && b.lean && b.kind === 'sticks');
  if (st.id !== 'sticks') {
    if (!up) return null; if (!knows(q, 'prop')) return { came: 'It went straight through between the sticks and into his bed, and one of the sticks went with it. He stood the stick up again.' };
    if (built.filter((b) => b.side === 'over' && b.lean && b !== up).reduce((a, b) => a + b.n, 0) >= up.n) return { came: 'There was more on the sticks already than they liked. It slid off behind, and he left it.' };
    const same = built.find((b) => b.side === 'over' && b.kind === st.id), how = needsHands(idea.how) ? '' : idea.how; if (same) { same.n = same.lean ? same.n + 1 : 1; same.lean = true; same.at = now; if (how) same.how = how; } else built.push({ kind: st.id, use: idea.use, side: 'over', n: 1, how, at: now, lean: true });
    return { built, came: `Pushed ${st.say} up on to the leaning sticks from behind, a mouthful at a time. Some of it stayed. There are gaps.` };
  }
  const ok = rnd() < chanceOf(q, 'prop'), after = practised(q, 'prop', ok, now), paws = after.paws, most = leanMost(after, c.house);
  if (!ok) return { paws, came: up ? 'Stood another one up against the rest, and it took two of them down with it. He got those two to stand again, and that was all he got.' : 'Stood three sticks up against each other. They stood until he let go. He did it again, and they fell the other way.' };
  const how = needsHands(idea.how) ? '' : idea.how;
  if (!up) { const flat = built.find((b) => b.side === 'over' && b.kind === 'sticks'); if (flat) Object.assign(flat, { n: 1, lean: true, at: now, use: idea.use, how }); else built.push({ kind: 'sticks', use: idea.use, side: 'over', n: 1, how, at: now, lean: true }); return { built, paws, came: 'Stood sticks up behind his bed with their feet in the ground and their tops against each other. They stayed. They are crooked, and he can see the sky through them, and they stayed.' }; }
  up.at = now; if (how) up.how = how; if (up.n >= most) return { built, paws, came: 'Took down the one that leaned worst and stood it up again with its foot further out. The whole of it is steadier now.' };
  up.n += 1; return { built, paws, came: 'Stood more sticks in among the ones that lean over his bed. They hold each other up better than the few did.' };
}
// how what is over the nest is told
export const placeSaid = (b) => (b.side === 'over' && b.lean ? (b.kind === 'sticks' ? `${b.n > 1 ? '' : 'a few of them, crooked, '}leaning on each other over the back half of it, with nothing tied` : 'lying on the leaning sticks, with gaps') : null);
export const homeLine = (q) => { const P = { over: 'lying across the back of it', inside: 'inside', front: 'by the way in', back: 'at the back', left: 'on the left', right: 'on the right' }; const b = q.built || []; return `Your home: ${(q.den || 1) > 4 ? 'a deep nest of dry leaves' : (q.den || 1) > 2 ? 'a good nest of dry leaves' : 'a thin nest of dry leaves'}${b.length ? `, with ${b.map((x) => `${x.use} ${placeSaid(x) || P[x.side]}${x.n > 2 ? ' (plenty)' : ''}`).join(', ')}` : ', and nothing else'}.`; };
