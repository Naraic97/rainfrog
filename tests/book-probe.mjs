// Which of the cafe's old books really open, straight from Project Gutenberg? Run from a real server.
import { SHELF, GIFT_BOOKS } from '../engine/books.mjs';
import { browse } from '../engine/mind.mjs';
await Promise.all([...SHELF, ...GIFT_BOOKS].map(async (b) => { const t0 = Date.now(); try { const r = await fetch(`https://www.gutenberg.org/cache/epub/${b.id}/pg${b.id}.txt`, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project)' } }); const x = await r.text(); console.log('BOOK', b.id, '|', b.title, '->', r.status, x.length, (x.match(/^Title:\s*(.+)$/m) || [])[1], '|', (x.match(/^Author:\s*(.+)$/m) || [])[1], Date.now() - t0, 'ms'); } catch (e) { console.log('BOOK', b.id, b.title, String(e).slice(0, 60)); } }));

// the two that came in the parcel are read just as he reads them at the cafe: from the beginning, and then on from where he stopped
for (const b of GIFT_BOOKS) {
  const one = await browse(`library: ${b.title}`, { reading: {}, finished: {} }), two = one.book && await browse(`library: ${b.title}`, { reading: { [one.book.id]: one.book.next }, finished: {} });
  console.log('READ', b.title, '|', one.title, one.book, '|', String(one.extract).slice(0, 400)); console.log('ON', two && two.book, '|', String(two && two.extract).slice(0, 200));
  if (!one.book || one.book.id !== String(b.id) || one.extract.length < 1000 || !two.book || two.book.next <= one.book.next) { console.error('it does not read'); process.exitCode = 1; }
}
