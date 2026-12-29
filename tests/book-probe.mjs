// Which of the cafe's old books really open, straight from Project Gutenberg? Run from a real server.
import { SHELF, GIFT_BOOKS, NIGHT_BOOKS, bookOf } from '../engine/books.mjs';
import { titled as bookOfTitle } from '../engine/books.mjs';
import { browse } from '../engine/mind.mjs';
await Promise.all([...SHELF, ...GIFT_BOOKS, ...NIGHT_BOOKS].map(async (b) => { const t0 = Date.now(); try { const r = await fetch(`https://www.gutenberg.org/cache/epub/${b.id}/pg${b.id}.txt`, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project)' } }); const x = await r.text(); console.log('BOOK', b.id, '|', b.title, '->', r.status, x.length, (x.match(/^Title:\s*(.+)$/m) || [])[1], '|', (x.match(/^Author:\s*(.+)$/m) || [])[1], Date.now() - t0, 'ms'); } catch (e) { console.log('BOOK', b.id, b.title, String(e).slice(0, 60)); } }));

// the two that came in the parcel are read just as he reads them at the cafe: from the beginning, and then on from where he stopped
for (const b of [...GIFT_BOOKS, bookOf(289), ...NIGHT_BOOKS]) {
  const one = await browse(`library: ${b.title}`, { reading: {}, finished: {} }), two = one.book && await browse(`library: ${b.title}`, { reading: { [one.book.id]: one.book.next }, finished: {} });
  console.log('READ', b.title, '|', one.title, one.book, '|', String(one.extract).slice(0, 700)); console.log('ON', two && two.book, '|', String(two && two.extract).slice(0, 200));
  if (!one.book || one.book.id !== String(b.id) || one.extract.length < 1000 || !two.book || two.book.next <= one.book.next) { console.error('it does not read'); process.exitCode = 1; }
}
// and opened at the part about one thing, with his place in it kept
for (const [q, re] of [['Shelters, Shacks and Shanties: a bark roof', /bark/i], ['The Book of Camp-Lore and Woodcraft: a fire drill', /fire/i], ['Common Rocks and Minerals: flint', /flint/i], ['Studies of American Fungi: poisonous mushrooms', /poison/i], ['The Mechanical Properties of Wood: green wood and dry wood', /dry/i], ['Origin of Cultivated Plants: barley', /barley/i], ['Commercial Products of the Vegetable Kingdom: indigo', /indigo/i], ['Seasoning of Wood: warping', /warp/i], ['Grasses: A Handbook: reeds', /reed/i], ['Field, Forest and Farm: bread', /bread/i], ['Animals and Plants Under Domestication: rabbits', /rabbit/i]]) { const r = await browse(`library: ${q}`, { reading: { [String(bookOfTitle(q).id)]: 6300 }, finished: {} }); console.log('PART', q, '|', r.book, '|', String(r.extract).slice(0, 500)); if (!r.book || !r.book.peek || r.book.next < 6000 || !re.test(r.extract)) { console.error('it does not open at the part'); process.exitCode = 1; } }
