// The Christmas present: one parcel, given once. It is only a red parcel until he gets it open, and nobody tells him what is in it or how to
// get at it. Inside is a clear ball with a tiny island shut up in it, and white specks that fly up when it is shaken, and two old books about making things with one's hands, which
// he reads as he reads any book: in the nook at the cafe, a piece at a time. The ribbon is his as well.
import { isHat } from './hat.js';
import { GIFT_BOOKS, titled } from '../../engine/books.mjs';
const H = 3600_000;
export const PARCEL = { name: 'a bright red parcel', note: 'As big as he is, nearly square, and light in one corner and heavy in the middle. It is wrapped all over in stiff red paper, and a green ribbon goes round it both ways and is tied on top in a bow.' };
export const bookIn = (i) => (/\bbook called\b/i.test((i && i.name) || '') && titled(i.name)) || null;
export const isParcel = (i) => /\bbright red parcel\b/i.test((i && i.name) || ''), isBall = (i) => /\bclear ball\b/i.test((i && i.name) || '');
// what comes out of it, the ball first
export const inside = () => [
  { name: 'a clear ball with a tiny island in it', note: 'Cold, heavy and perfectly smooth, on a round wooden foot. Shut up inside it is a green island no wider than his hand, with one dark pointed tree on it and something small and round sitting underneath. White specks lie over all of it.', traits: ['hard', 'smooth', 'heavy'] },
  { name: 'a long green ribbon', note: 'Soft, flat and shiny, and as long as he is three times over. It keeps the bends where the bow was.', traits: ['long', 'soft', 'flat', 'light'] },
  ...GIFT_BOOKS.map((b, k) => ({ name: `a book called ${b.title}`, note: `${b.kind[0].toUpperCase()}${b.kind.slice(1)}. ${k ? 'Thin and brown. On the front of it is a little house made of poles.' : 'Thick and green, and heavy to hold open. On the front of it is a fire with sticks laid round it.'}`, traits: ['stiff', 'dry', 'burns'] })),
];
const give = (at) => ({ made: undefined, uses: 0, from: 'visitor', src: { by: 'you', at } });
// The person who leaves him things leaves it for him, when they choose, and there is only the one. It goes on the offer table, and he goes to see what is there
export function givePresent(sim, m, now, offer) {
  if (m.presentAt) return { error: 'He has already been given the parcel.' };
  const r = offer(m, PARCEL.name, PARCEL.note, now); if (r.error) return r;
  return { sim: { ...sim, queue: [{ a: 'use', place: 'shrine' }, ...(sim.queue || [])].slice(0, 8) }, m: { ...r.m, presentAt: now } };
}
const OPEN = /\b(open\w*|unwrap\w*|untie\w*|undo\w*|unpick\w*|unfold\w*|loosen\w*|pull\w*|tug\w*|tear\w*|rip\w*|cut\w*|slit\w*|peel\w*|bite\w*|take (?:it |the \w+ )?(?:off|apart)|get (?:in|into|inside)|(?:look|see|find out|know)\b.{0,24}\b(?:inside|in it|within|under the paper))\b/i;
const SHAKE = /\b(shak\w*|rattl\w*|tip\w*|tilt\w*|turn\w*|roll\w*|spin\w*|swirl\w*|upside|flip\w*|jiggl\w*|swing\w*|wobbl\w*)\b/i, HARD = /\b(break\w*|smash\w*|crack\w*|hit\w*|strik\w*|knock\w*|open\w*|split\w*|cut\w*|get (?:in|into|inside)|take (?:it )?apart|drop\w*|throw\w*)\b/i;
const NEAR = /\b(look\w*|peer\w*|watch\w*|see|study|examin\w*|inspect\w*|stare\w*|gaze\w*|count\w*)\b/i, HEAR = /\b(listen\w*|hear\w*|weigh\w*|heavy|lift\w*|smell\w*|sniff\w*|feel\w*|press\w*|squeez\w*|tap\w*)\b/i;
export function work(req, items, now) {
  const R = (o) => ({ used: [], edit: {}, made: [], ...o }), said = String(req.intent || ''), parcel = items.find(isParcel), ball = items.find(isBall);
  if (parcel) {
    if (OPEN.test(said) && !/\b(?:not|without|before|never)\s+(?:yet\s+)?(?:open|unwrap|unty|undo|tear|cut|pull)\w*/i.test(said)) {
      return R({ used: [parcel.id], made: inside().map((i) => ({ ...i, wet: 8, kept: give(now) })), comfort: 10, fact: 'The bow held, and then one end of it slid and the whole of it came loose at once. The red paper sprang open at the corners. In the middle of it sat a clear ball, cold and heavy, with a tiny island shut up inside, and white specks were still coming down over it. Two books lay under it.' });
    }
    if (SHAKE.test(said)) return R({ fact: 'Something heavy shifted inside, one way and then the other, and bumped softly against the side. Under that there was a very small sound, like fine sand settling.' });
    if (HEAR.test(said)) return R({ fact: 'The paper is stiff and gives a little under his hand, and it crackles. Something round and hard is under it. The ribbon is tight all the way round.' });
    return R({ fact: 'It is still shut. The ribbon goes round it both ways, with the bow on top.' });
  }
  const book = items.find(bookIn);
  if (book && items.length === 1 && /\b(read\w*|open\w*|look\w*|page\w*|learn\w*|study|find out|see what)\b/i.test(said)) return R({ lookup: `library: ${bookIn(book).title}`, fact: `He opened it at the front. The lines are small and set close together, page after page, with a drawing here and there. It wants sitting down with, somewhere dry and light, as he does in the nook at the cafe.` });
  if (!ball) return null;
  if (HARD.test(said) && !SHAKE.test(said)) return R({ edit: { [ball.id]: { shaken: now } }, fact: 'It rang, one high clean note, and there was not a mark on it. Inside, the white specks had all jumped up off the ground.' });
  if (SHAKE.test(said)) return R({ edit: { [ball.id]: { shaken: now } }, comfort: now - (ball.shaken || 0) > 6 * H ? 8 : 2, fact: 'All the white specks flew up at once, until he could hardly see the island. Then they came down, slowly, turning over as they fell, on the pointed tree and on the ground and on the small round thing under it. None of it was wet, and none of it made a sound.' });
  if (NEAR.test(said) && items.length === 1) return R({ fact: 'He put his eye right up against it. The pointed tree has a yellow star at the top. The small round thing underneath it has short legs, a wide flat mouth and two eyes set far apart, and it is looking out at him. It is a frog.' });
  return null;
}
// at the bench it comes apart into what is in it; and none of it but the ribbon is a thing to be changed, given away or thrown out by accident
export const benchParts = (i) => (isParcel(i) ? inside().map((x) => ({ ...x, wet: 8, ...give(i.at) })) : null);
export const benchOk = (i, action) => !keepsake(i) || ['investigate', 'collect', 'accept', 'ignore', ...(isParcel(i) ? ['take apart'] : [])].includes(action);
export const keepsake = (i) => isParcel(i) || isBall(i) || !!bookIn(i) || isHat(i);
// the ones he has with him or has kept, and the first of them he has not opened yet
export const notHis = (i) => !!(i.loan && !i.loan.own); // one of the cafe's, that he has borrowed
export const booksOf = (m) => { const B = [...(m.pack || []), ...(m.out || []), ...((m.workshop && m.workshop.items) || [])].filter((i) => !notHis(i)).map(bookIn).filter(Boolean); return [...GIFT_BOOKS.filter((b) => B.includes(b)), ...B.filter((b, k) => !GIFT_BOOKS.includes(b) && B.indexOf(b) === k)]; };
export const unread = (m) => booksOf(m).find((b) => !(m.reading || {})[b.id]) || null;
// what came out of it was given to him as well, at the moment he got it open. Each is known by what it is, whatever it has come to be called or have written of it since
const RIBBON = /^a long (?:green )?ribbon$/i, cameOut = (i, x) => (RIBBON.test(x.name) ? RIBBON.test(i.name || '') : i.name === x.name);
export function openedGifts(m) {
  if (!m.presentAt) return [];
  const all = [...(m.pack || []), ...(m.out || []), ...((m.workshop && m.workshop.items) || [])].filter((i) => i.src && i.src.by === 'you' && i.src.at >= m.presentAt);
  return inside().flatMap((x, k) => { const i = all.find((y) => cameOut(y, x)); return i ? [{ id: `parcel${k}`, at: i.src.at, kind: 'thing', name: i.name, note: RIBBON.test(x.name) ? i.note || '' : x.note, from: 'parcel' }] : []; });
}
