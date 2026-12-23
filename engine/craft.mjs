// Old hands-on books, long out of copyright, for when he asks HOW a thing is done. An encyclopedia says what a thing is; these were written by people
// who did it. They are only ever opened at what he asked about: nothing here is offered to him, and he is not told which book has what.
export const CRAFT_BOOKS = [
  { id: 13499, title: 'Two Little Savages', by: 'Ernest Thompson Seton', about: 'fire rubbing drill tinder hide skin rawhide leather tanning buckskin drum moccasin bow arrow tent trap track dye paint wood carving headband string cord bark root sinew water fish' },
  { id: 44215, title: 'The Book of Camp-Lore and Woodcraft', by: 'Dan Beard', about: 'fire friction drill bow tinder spark flint steel fireplace cooking bread axe wood chopping shelter hide buckskin water bark cup fish roasting' },
  { id: 28255, title: 'Shelters, Shacks and Shanties', by: 'D. C. Beard', about: 'shelter hut roof thatch bark wall lean-to house log door fireplace chimney brush bed' },
  { id: 17093, title: 'Camp Life in the Woods', by: 'W. Hamilton Gibson', about: 'trap snare hide skin tanning curing canoe boat bark shelter bed food drying fire fish net line' },
  { id: 23259, title: 'Home Taxidermy for Pleasure and Profit', by: 'Albert B. Farnham', about: 'hide skin fur tanning softening leather scraping horn feather' },
  { id: 41938, title: 'Principles and Practice of Fur Dressing', by: 'William E. Austin', about: 'fur skin hide softening tanning scraping leather dye oil drying' },
  { id: 75361, title: 'The Basket Maker', by: 'Luther Weston Turner', about: 'basket weaving reed willow weave handle base border mat' },
  { id: 38681, title: 'Practical Basketry', by: 'Anna A. Gill', about: 'basket weaving reed raffia mat weave dye handle' },
  { id: 67221, title: 'Pueblo Pottery Making', by: 'Carl E. Guthe', about: 'clay pot pottery bowl coil temper firing polishing slip paint kiln shaping drying crack' },
  { id: 64281, title: 'How to Make Pottery', by: 'Mary White', about: 'clay pot pottery bowl tile glaze kiln firing coil shaping handle jug' },
  { id: 34110, title: 'Deadfalls and Snares', by: 'A. R. Harding', about: 'trap snare cage fish string noose log stone skin stretching' },
  { id: 71807, title: 'The Story of Rope', by: 'the Plymouth Cordage Company', about: 'rope cord string twine fibre fiber vine bark twisting strand spinning hemp plant' },
  { id: 13510, title: 'Knots, Splices and Rope Work', by: 'A. Hyatt Verrill', about: 'knot rope cord braid splice lashing loop hitch strand tying binding' },
  { id: 50769, title: 'Stone Art', by: 'Gerard Fowke', about: 'stone flint chipping flake axe grinding drill arrow hammer scraper knapping celt pipe' },
];
// other words an old book uses for the same thing
const SAME = { rawhi: ['hide', 'skin', 'buckskin'], leath: ['hide', 'skin', 'buckskin', 'tann'], hides: ['skin', 'hide'], skins: ['hide', 'skin'], flint: ['chipp', 'flak'], knapp: ['chipp', 'flak'], cord: ['string', 'rope', 'thong', 'twine'], corda: ['string', 'rope', 'thong', 'twine'], rope: ['cord', 'twine'], clay: ['pottery', 'paste'], pots: ['pottery', 'vessel'], potte: ['clay', 'vessel'], softe: ['soft', 'pliable', 'supple', 'rubb'], stret: ['lace', 'taut'], sticks: ['drill'], stick: ['drill', 'wood'], shelt: ['hut', 'lean-to', 'shack'], roof: ['thatch', 'shingle'], baske: ['weav', 'reed'], fire: ['tinder', 'spark'], vines: ['bark', 'root', 'withe', 'fibre'], weavi: ['wove', 'weaver', 'under and over', 'spoke'], traps: ['trap', 'snare'], fish: ['trap', 'net'], water: ['spring', 'boil'] };
const has = (t, w) => t.includes(w) || (SAME[w] || []).some((x) => t.includes(x));
const nHits = (t, w) => t.split(w).length - 1;
export const craftBooksFor = (stems) => CRAFT_BOOKS.map((b) => [stems.reduce((n, w) => n + (b.about.includes(w) ? 2 : (SAME[w] || []).some((x) => b.about.includes(x)) ? 1 : 0), 0), b]).filter(([n]) => n > 0).sort((a, b) => b[0] - a[0]).map(([, b]) => b);
export function bodyOf(full) { let t = String(full || ''); const a = t.search(/\*\*\* ?START OF[^\n]*\n/); if (a >= 0) t = t.slice(t.indexOf('\n', a) + 1); const z = t.search(/\*\*\* ?END OF/); if (z > 0) t = t.slice(0, z); return t.replace(/\r/g, '').replace(/\[Illustration[^\]]*\]/g, '').replace(/([^\n])\n(?!\n)/g, '$1 ').replace(/[ \t]{2,}/g, ' ').replace(/_/g, ''); }
// the part of the book that says most about what he asked: how many of his words are in it close together, not only how often one of them is
// how many short stretches of the page have two or more of his words in them at once
const together = (t, stems) => { if (stems.length < 2) return 0; let n = 0; for (let a = 0; a < t.length && n < 5; a += 220) { const s = t.slice(a, a + 300); if (stems.filter((w) => has(s, w)).length >= 2) n++; } return n; };
// the words for doing a thing, beside the word for the thing itself: a page that has them is about how, and not only about what
const WORK = { cord: ['twist', 'braid', 'plait', 'strand', 'fibre', 'fiber'], strin: ['twist', 'braid', 'plait', 'strand', 'fibre', 'fiber'], rope: ['twist', 'braid', 'strand', 'fibre', 'fiber'], vine: ['twist', 'braid', 'fibre', 'fiber'], baske: ['weave', 'under and over', 'spoke', 'weaver'], rawhi: ['scrap', 'stretch', 'rub', 'soak'], hide: ['scrap', 'stretch', 'rub', 'soak'], clay: ['coil', 'knead', 'smooth', 'shap'] };
const doing = (t, stems) => { const w = [...new Set(stems.flatMap((s) => WORK[s] || WORK[s.replace(/s$/, '')] || []))]; return Math.min(12, w.reduce((n, x) => n + Math.min(3, nHits(t, x)), 0) * 0.9); };
export function bestPart(parts, stems) {
  let best = { i: -1, score: 0, found: 0 };
  parts.forEach((p, i) => { const t = p.text.toLowerCase(), digits = (t.match(/\d/g) || []).length; if (digits > t.length * 0.05 || /\bcontents\b|list of illustrations|transcriber/.test(t.slice(0, 1500))) return; const f = stems.filter((w) => has(t, w)), own = f.reduce((n, w) => n + Math.min(5, nHits(t, w)), 0), like = f.reduce((n, w) => n + Math.min(4, (SAME[w] || []).reduce((k, x) => k + nHits(t, x), 0)), 0), near = together(t, stems), score = f.length * 5 + own * 0.6 + like * 0.4 + near * 4 + doing(t, stems); if (score > best.score) best = { i, score, found: f.length }; });
  return best;
}
export const craftUrl = (id) => `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;
