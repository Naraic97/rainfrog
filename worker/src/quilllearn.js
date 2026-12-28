// What Quill's paws and mouth have learned, and how. He starts with what any hedgehog knows. Everything after that begins with something that happens while he is
// at work on what he knows already: he notices it, and from then on he can try it on purpose. It goes wrong most of the time at first, and less often the more he has
// tried. Nothing is handed to him, and none of it can begin before the frog has found out how to do it for himself. Chipping stone he never learns.
export const NEEDS = 2; // how often a thing has to have come off before the next can be noticed, and before he can be said to know it
export const LADDER = ['press', 'fold', 'gnaw', 'tie'];
// frog: what the frog must have done first (crafts.js). say: how it is told to him, and to whoever watches. first: the thing he notices, which is an accident
const WAYS = {
  stick: { frog: 'flake', say: 'digging with a stick held in the mouth' },
  fold: { frog: 'cord', say: 'bending and folding things to a shape', re: /leaf|leaves|bark|grass|reed|rush|bracken|fern|stalk|stem|straw|hay/i, first: 'One bit of it had doubled over under his paw, and it stayed doubled over. He looked at that for a good while.' },
  gnaw: { frog: 'carve', say: 'gnawing things to a shape', re: /stick|twig|bark|root|reed|stalk|stem|bramble|wood/i, first: 'An end stuck out, and he bit it off. The bitten end was thinner than it had been, and it went in where the rest would not.' },
  tie: { frog: 'knot', say: 'winding a long stalk round things so that it catches', re: /grass|reed|rush|stalk|stem|bramble|ivy|vine|straw|hay|bracken/i, first: 'A long bit had gone round the rest and caught under itself. He pulled at it, and it pulled back.' },
};
// The first of building: sticks that stand because they lean on each other. It wants no tying, only patience, so it does not wait for the frog. How far he gets with it does
WAYS.prop = { say: 'standing sticks up so that they lean on each other and stay', first: 'One had slid off and stuck with its foot in the ground and its top against the others, and it stood there by itself. He pushed it with his nose, and it still stood.' };
const of = (q, way) => (q.paws || {})[way] || null;
const frogHas = (m, way) => !!((m || {}).crafted || {})[WAYS[way].frog];
export const mayTry = (q, way) => way === 'press' || !!(WAYS[way] && way !== 'stick' && of(q, way));
export const knows = (q, way) => way === 'press' || ((of(q, way) || {}).ok || 0) >= NEEDS;
// one time in eleven to begin with, and never better than two in three
export const chanceOf = (q, way) => (way === 'press' ? 0.85 : way === 'prop' ? Math.min(0.75, 0.25 + 0.1 * ((of(q, way) || {}).n || 0)) : Math.min(0.66, 0.09 + 0.09 * ((of(q, way) || {}).n || 0)));
export function practised(q, way, ok, now) { const p = of(q, way) || { n: 0, ok: 0, at: now }; return { ...q, paws: { ...(q.paws || {}), [way]: { ...p, n: p.n + 1, ok: p.ok + (ok ? 1 : 0) } } }; }
// at work with one way, he may come upon the next. what: the names of what he had under his paws
export function notices(q, m, way, what, now, rnd) {
  const next = LADDER[LADDER.indexOf(way) + 1]; if (!next || of(q, next) || !knows(q, way) || !frogHas(m, next) || !what.some((x) => WAYS[next].re.test(x))) return null;
  if (way === 'press' && ((of(q, 'press') || {}).ok || 0) < NEEDS) return null; // he has always pressed his bed, but this is about the small things he makes
  return rnd() < 0.6 ? { q: { ...q, paws: { ...q.paws, [next]: { n: 0, ok: 0, at: now } } }, came: WAYS[next].first } : null;
}

// sticks he has laid over his nest may show him what they can do by themselves
export const seesProp = (q, now, rnd) => (!of(q, 'prop') && rnd() < 0.6 ? { q: { ...q, paws: { ...(q.paws || {}), prop: { n: 0, ok: 0, at: now } } }, came: WAYS.prop.first } : null);
// how much of it will stand: a few crooked sticks, then more of them. The last of it only when the frog has built a shelter of his own (house)
export const leanMost = (q, house) => Math.min(house ? 3 : 2, 1 + Math.floor(((of(q, 'prop') || {}).ok || 0) / NEEDS));

// a roof on posts, that stands up over him
export const raises = (q, m) => knows(q, 'tie') && !!((m || {}).crafted || {}).house;

// ---------- a stick in his mouth ----------
// He only pushes it about, until he has done that often enough to have had it in his mouth when it met the ground
const PUSHES = 4;
export function leaned(q, m, thing, now, rnd) {
  const p = of(q, 'stick') || { n: 0, ok: 0 }, able = p.n >= PUSHES && frogHas(m, 'stick'), ok = able && rnd() < Math.min(0.66, 0.1 + 0.055 * (p.n - PUSHES)), nq = able || p.n < PUSHES ? practised(q, 'stick', ok, now) : q;
  const said = !able ? `Pushed the ${thing} about with his nose, and it lay where he left it. He used his paws. ` : ok ? `Had the ${thing} in his mouth with its end in the ground, and leaned on it. A clod came up. He took the loose earth out with his paws. ` : `Had the ${thing} in his mouth and leaned on it. It slid off sideways and he bit his lip. He used his paws. `;
  return { q: nq, ok, held: able, said };
}

// ---------- how it is told ----------
const level = (p) => (p.ok >= NEEDS ? 'knows' : p.ok ? 'getting' : 'trying');
export const learningPublic = (q) => ['prop', 'stick', 'fold', 'gnaw', 'tie'].filter((w) => of(q, w) && (w !== 'stick' || of(q, w).n > PUSHES)).map((w) => ({ way: w, say: WAYS[w].say, n: of(q, w).n - (w === 'stick' ? PUSHES : 0), ok: of(q, w).ok, level: level(of(q, w)) }));
export function knowsHow(q, who = 'you') {
  const y = who === 'you', L = learningPublic(q || {}), told = L.map((l) => `${l.say}, ${l.level === 'knows' ? `which ${y ? 'you have' : 'he has'} the way of now, though it still goes wrong` : l.level === 'getting' ? 'which has come off once or twice and mostly does not' : `which ${y ? 'you have' : 'he has'} noticed can be done, and which has not come off yet`}`);
  const base = `What ${who} know${y ? '' : 's'} how to do is what any hedgehog knows: dig with the front paws, carry things in the mouth, push with the nose, and pile and press leaves and moss for a bed.`;
  return `${base} ${told.length ? `Beyond that there is only what ${y ? 'you have' : 'he has'} come upon for ${y ? 'yourself' : 'himself'}: ${told.join('; ')}. ${y ? 'You know' : 'He knows'} no other way of making anything` : `${y ? 'You have' : 'He has'} never made or used a tool and ${y ? 'do' : 'does'} not know how. A stick is something to drag home`}, and a stone is something to walk round. The frog is the one who tries to make things.`;
}
// what he could set out to do with something small, for the place where he is asked
export const waysLine = (q) => ['pile or press together, as you do for your bed', ...['fold', 'gnaw', 'tie'].filter((w) => mayTry(q, w)).map((w) => ({ fold: 'fold', gnaw: 'gnaw to a shape', tie: 'wind round with a long stalk' })[w])].join(', or ');
