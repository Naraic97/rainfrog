// A hollow, notch or hole in wood or the like is not made with fingers. With nothing on him that has an edge, a go that begins by making one gets no further,
// and he is told only what his hands did: finding out what would do it is his.
import { EDGE } from './kindle.js';

const WOODY = '(?:old |dry |dead |soft |hard |grey )*(?:hoof|wood|stick|log|stump|branch|bone|antler|horn|fungus)';
const PIT = '(?:hollow|hole|notch|groove|dip|pit|cup)', CUT = '(?:scoop|gouge|carv|cut|scrap|dug|dig|made|mak|hollow)\\w*';
const INTO = `(?:in|into|out of) (?:the |a |an |some |this |that |its |my )?(?:\\w+ ){0,2}?(?:${WOODY}|it)\\b`;
const WAYS = [
  new RegExp(`\\b${CUT}\\b(?: out)? (?:a |an )?(?:\\w+ ){0,2}?${PIT}\\b ${INTO}`, 'i'), // scoop a hollow in it
  new RegExp(`\\b${PIT} (?:scooped|gouged|carved|cut|scraped|dug) (?:out )?${INTO}`, 'i'), // a hollow scooped in the hoof
  new RegExp(`\\b(?:scoop|gouge|carve|scrape|hollow)(?:ing)? out (?:the |a |an |this |that |its |my )?(?:\\w+ ){0,3}?${WOODY}\\b`, 'i'),
];
const HARD = new RegExp(`\\b${WOODY}\\b`, 'i');

export function refused(req, items) {
  const t = String(req.intent || '');
  if (req.edged || items.some(EDGE) || !WAYS.some((r) => r.test(t))) return null;
  const hard = items.find((i) => HARD.test(i.name)); if (!hard && !HARD.test(t)) return null; // "it" has to be something hard
  const what = hard ? `the ${String(hard.name).replace(/^(?:a|an|the|some) /i, '')}` : 'it';
  return { fact: `He dug at ${what} with his fingers to make a hollow. ${/hoof/i.test(what) ? 'A few soft crumbs came out of the broken side, and the grey rind would not give at all.' : 'It would not give, and his fingers got sore.'} There is no hollow in it, so he got no further.`, used: [], worn: [] };
}
