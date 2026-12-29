// Things that come to the island in the night. Somebody who looks after the island adds one to the list here, and it comes by itself the next island night (a day there is six hours),
// while he is asleep or far off: whoever looks on is told in a line of island news, and he himself is told nothing. He finds it when he next comes by.
// To add one: an id of its own, what the news says, the thing (its name and what it is like), and where it is put. `at` is a place on the island,
// or 'bookcase' for a book (named "a book called" and its title, which must be in engine/books.mjs).
import * as life from '../../docs/life.js';
import { freeTop } from './bookshelf.js';
import { restingPlace } from './happenings.js';
export const ARRIVALS = [
  { id: 'willows', at: 'bookcase', say: 'In the night something came up from the water and went in at the cafe. Now there is a story book on top of the bookcase: The Wind in the Willows.',
    name: 'a book called The Wind in the Willows', note: 'A story book, made up from beginning to end, about a mole, a water rat, a badger and a toad who live by a river. Green, and a little worn at the corners. On the front of it are reeds and a small boat.', traits: ['stiff', 'dry', 'burns'] },
];
const H = 3600_000, GAP = 4 * H, FAR = 12, SEEN = 3.2, KEEP = 60;
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const spotOf = (a, m, rnd) => (a.at === 'bookcase' ? { ...freeTop(m), place: 'nook', at2: 'on the bookcase in the reading nook' } : (() => { const s = restingPlace({ at: [a.at] }, rnd, null); return s && { x: s.x, z: s.z, place: s.place, at2: `by ${life.PLACES[a.at].name}` }; })());
export function arriveStep(sim, m, now, rnd = Math.random, list = ARRIVALS) {
  let A = m.arrived || []; const p = life.pose(sim, now), home = !life.ashore(p) && !life.atSail(sim);
  // he comes by, and there it is: from now on it is a thing on the island like any other
  const met = p.sleeping || !home ? null : A.find((x) => x.item && (x.item.place === 'nook' ? life.inCafe(p) : gap(x.item, p) < SEEN));
  if (met) {
    const n = m.packNext || 1, it = { ...met.item, id: `p${n}`, came: true, leftAt: met.at, seen: { key: 'found', text: 'just as you found it', at: now } };
    A = A.map((x) => (x === met ? { id: x.id, at: x.at, say: x.say, foundAt: now } : x));
    return { ...m, arrived: A, packNext: n + 1, out: [...(m.out || []), it], cameAcross: { id: it.id, at: now }, events: [...(m.events || []), { t: now, kind: 'found', label: `came across ${it.name} ${it.at2}`, text: it.note }].slice(-400) };
  }
  const next = list.find((a) => !A.some((x) => x.id === a.id)); if (!next || life.daylight(now) > 0 || (A.length && now - A.at(-1).at < GAP)) return m;
  const spot = spotOf(next, m, rnd); if (!spot || (home && !p.sleeping && gap(spot, p) < FAR) || (p.sleeping && gap(spot, p) < SEEN)) return m; // never under his eyes
  return { ...m, arrived: [...A, { id: next.id, at: now, say: next.say, item: { name: next.name, note: next.note, ...(next.model ? { model: next.model } : {}), ...(next.traits ? { traits: next.traits } : {}), at: now, uses: 0, from: 'visitor', src: { by: 'you', at: now }, ...spot } }].slice(-KEEP) };
}
// for the page: the news, and what lies there still waiting for him
export const newsPublic = (m) => (m.arrived || []).slice(-20).map(({ id, at, say, foundAt }) => ({ id, at, say, foundAt: foundAt || null }));
export const waiting = (m) => (m.arrived || []).filter((x) => x.item).map((x) => ({ ...x.item, id: `n-${x.id}`, leftAt: x.at }));
