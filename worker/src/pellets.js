// What an owl brings up and what a fox leaves. Both are mostly the hair and bones of small things. Hair does not take a spark: it draws back, melts black and stinks, so neither is any use to a
// fire. The bones are as thin as grass, so they go through a leaf and snap on anything tougher. Rain and damp take both apart in the end: of the lump the small bones are left lying, of the dung
// nothing. Old dung also dries and crumbles indoors; owl pellets can be kept dry. He is told only what he sees and smells.
import * as life from '../../docs/life.js';
import { wetOf } from './weathering.js';
import { isLump } from './fur.js';
import { softOf } from './sewing.js';
const H = 3600_000, nm = (i) => String((i && i.name) || ''), bare = (n) => String(n || '').replace(/^(a|an|some|the|one|two|his)\s+/i, ''), r2 = (v) => Math.round(v * 100) / 100, near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const isDung = (i) => /\bfox (?:dung|droppings?|poo|scat)\b/i.test(nm(i)), isTiny = (i) => /\btiny\b.*\bwhite bones\b/i.test(nm(i));
const isHair = (i) => isLump(i) || /\b(fur|wool|hair)\b/i.test(nm(i)) && !/\b(hide|pelt|skin|cave|moss|leaf|leaves)\b/i.test(nm(i));

// what is seen of the lump from outside, and what its bones look like
export const LUMP_NOTE = 'It was lying under a tree. Light and grey, longer than it is thick, with short hairs pressed flat all over it. Here and there something thin and white sticks out.';
const OLD_NOTE = /^It was lying under a tree\. Pulled apart it is fur, and packed in the fur,/, LAID = 'Thin as grass stems, with one very small skull among them.';
const cased = (id) => [...String(id)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) % 3 === 0; // the owl eats beetles too, some nights
export const bonesOf = (id) => ({ name: `some tiny clean white bones${cased(id) ? ' and two black wing cases' : ''}`, note: `${LAID}${cased(id) ? ' The wing cases are hard, and as shiny as water.' : ''}`, traits: ['hard', 'light', 'brittle'] });

// ---------- at a fire, or with something that glows ----------
// at: 'ember' (a glowing end held to it), 'fire' (put on a fire). Null when there is nothing of the kind in his hands
export function burns(items, at) {
  const l = items.filter((i) => isHair(i) || isDung(i)); if (!l.length) return null; const i = l[0], the = `the ${bare(nm(i))}`, wet = wetOf(i) >= 45;
  if (at === 'ember') return { used: [], fact: wet ? `The glowing end hissed on ${the} and went dull.` : isDung(i) ? `Where the glow touched ${the} it went black and let out a thread of thick smoke, and the smell drove him back. It did not spread.` : `Wherever the glow touched ${the}, the hairs drew back from it, curled up and turned to black beads. It stank. It did not spread.` };
  return { used: l.map((x) => x.id), fact: wet ? `${the[0].toUpperCase()}${the.slice(1)} hissed and steamed, and lay there black, and the fire was no bigger for it.` : isDung(i) ? 'It smoked thick and yellow, glowed at its edges for a little and fell to grey crumbs. The smell was very bad. The fire was no bigger for it.' : `The hairs shrivelled all at once with a crackle and a horrible smell, and there was hardly any flame. ${isLump(i) ? 'A black crust was left, with little grey bones in it that went to crumbs. ' : 'A bit of black crust was left. '}The fire was no bigger for it.` };
}

// ---------- in his hands ----------
const APART = /\b(pull\w*|teas\w*|pick\w* (?:at|it|through|apart)|break\w*|open\w*|tear\w*|apart|crumbl\w*|split\w*|inside|poke\w*)\b/i, HOLE = /\b(hol(?:e|es)|pierc\w*|pok(?:e|es|ing)|prick\w*|punch\w*|stab\w*|sew\w*|stitch\w*|needles?|awl)\b/i;
const WORKS = /\b(carv\w*|scrap\w*|sharpen\w*|grind\w*|drill\w*|bor(?:e|es|ing)|whittl\w*|cut\w*|sand\w*|saw\w*|shap(?:e|es|ing)|beads?|points?|tips?)\b/i, ELSE = /\b(eat\w*|taste\w*|fire|ember\w*|spark\w*|burn\w*|bury|dig\w*|plant\w*|throw\w*)\b/i;
// some of them snap: the heap is less, and in the end there is nothing left of it but bits
const snap = (i, fact) => { const n = (i.snapped || 0) + 1; return n >= 4 ? { used: [i.id], edit: {}, made: [], fact: `${fact} That was the last whole one, and when he closed his hand the little skull cracked too.` } : { used: [], made: [], edit: { [i.id]: { snapped: n, note: `${String(i.note || LAID).replace(/ (?:One|Some) of the bones (?:is|are) broken\.$/, '')} ${n === 1 ? 'One of the bones is' : 'Some of the bones are'} broken.` } }, fact }; };
export function work(req, items) {
  const said = String(req.intent || ''); if (ELSE.test(said)) return null;
  const dung = items.find(isDung), tiny = items.find(isTiny);
  if (dung && !items.some(isLump) && APART.test(said)) {
    if (dung.opened) return { used: [], edit: {}, made: [], fact: 'He turned the broken pieces over again. There was nothing in them that he had not seen.' };
    return { used: [], made: [], edit: { [dung.id]: { opened: true, name: 'a broken twist of fox dung', note: 'Dark, and broken open now. It is chewed fur, splinters of small bones, a beetle\'s leg and a few hard pips. The smell of it goes right up into the head.' } }, fact: `${wetOf(dung) >= 45 ? 'It was soft and wet and smeared over his fingers.' : 'It was dry, and broke with a small crack.'} It was chewed fur, short and dirty, with splinters of bone in it, a beetle's leg and a few hard pips. There was no piece in it big enough to do anything with. The smell stayed on his hands.` };
  }
  if (!tiny || isDung(tiny)) return null; const other = items.filter((i) => i !== tiny), soft = other.find((i) => softOf(i)), hard = other.find((i) => /\b(hide|leather|skin|bark|wood|stick|clay|shell)\b/i.test(nm(i)));
  // something better to make a hole with is in his hands: that is what he uses
  if (HOLE.test(said) && other.some((i) => /\b(spines?|thorns?|awl|needles?|flakes?|blade)\b/i.test(nm(i)))) return null;
  if (HOLE.test(said) && (soft || hard)) {
    const s = soft && softOf(soft);
    if (s && (s.id === 'leaves' || s.id === 'felt')) return { used: [], edit: {}, made: [], fact: `The sharpest of the little bones went through the ${bare(nm(soft))} and left a very small hole. It has no eye, so nothing could be pulled through after it.` };
    return snap(tiny, `He set one of the little bones to the ${bare(nm(soft || hard))} and pushed. It bent, and snapped between his fingers. There was hardly a mark.`);
  }
  if (WORKS.test(said) && (WORKS.exec(said)[0] !== 'cut' || /\bbones?\b/i.test(said)) && (/\bbones?\b/i.test(said) || !other.length)) return snap(tiny, 'He tried it on one of the little bones. It was hollow, with a wall no thicker than a leaf, and it went to splinters before it had taken any shape.');
  return null;
}
// for whoever judges a try that nothing here has settled
export const facts = (items) => [...(items.some(isTiny) ? ['The tiny bones are a mouse\'s or a vole\'s: hollow, thinner than a grass stem and very easily snapped. They can be looked at, kept, laid out or strung on a hair, and are far too weak for a needle, a tool, a splint or anything that takes a load.'] : []),
  ...(items.some((i) => isLump(i) || isDung(i)) ? ['The grey lump and the fox dung are mostly the hair and bones of small animals. Hair never takes a spark or feeds a flame: it shrivels and stinks. Nothing in them is good to eat, and to taste them is foul.'] : [])];

// ---------- lying out in the rain ----------
export const LUMP_LASTS = 120, DUNG_LASTS = 90; // real hours of lying wet before it is gone
const MOST_BONES = 2;
const under = (i) => ['burrow', 'nook', 'workshop'].includes(i.place);
export function pelletStep(sim, m, now) {
  const mine = (i) => isLump(i) || isDung(i), all = [...(m.out || []), ...(m.lying || [])]; let s = m;
  // the first ones said of themselves what was inside, before he had ever opened one
  const told = (i) => isLump(i) && OLD_NOTE.test(i.note || ''), some = (l) => (l || []).some(told), put = (l) => l.map((i) => (told(i) ? { ...i, note: LUMP_NOTE } : i));
  if (some(m.out)) s = { ...s, out: put(s.out) }; if (some(m.lying)) s = { ...s, lying: put(s.lying) }; if (some(m.pack)) s = { ...s, pack: put(s.pack) };
  if (m.workshop && some(m.workshop.items)) s = { ...s, workshop: { ...s.workshop, items: put(s.workshop.items) } };
  if (!all.some(mine)) return s.pelletAt ? (({ pelletAt, ...rest }) => rest)(s) : s;
  const dt = (now - (s.pelletAt || now)) / H; if (s.pelletAt && dt < 0.25) return s; const h = Math.min(12, Math.max(0, dt)), p = life.pose(sim, now), events = [];
  let bones = all.filter((i) => i.wild && isTiny(i)).length;
  const go = (l) => l.flatMap((i) => {
    if (!mine(i) || (under(i) && !isDung(i))) return [i];
    const age = Math.max(0, (now - (i.at || i.leftAt || now)) / H), oldDung = isDung(i) && age >= (under(i) ? 96 : 168);
    const sog = r2((i.sog || 0) + (wetOf(i) >= 45 ? h : 0)), lump = isLump(i), fades = i.goneAt && i.goneAt - now < 0.6 * H;
    if (sog < (lump ? LUMP_LASTS : DUNG_LASTS) && !fades && !oldDung) return [sog === i.sog ? i : { ...i, sog }];
    if (!i.wild && near(i, p) < 6 && !p.sleeping) events.push({ t: now, kind: 'weathered', label: lump ? `saw that the rain had taken ${nm(i)} apart` : under(i) ? `saw that ${nm(i)} had dried and crumbled away` : `saw that ${nm(i)} had broken down into the ground`, text: null });
    if (!lump || (i.wild && bones >= MOST_BONES)) return []; if (i.wild) bones += 1;
    const { sog: a, uses, art, model, melts, traits, seen, close, goneAt, ...rest } = i, b = bonesOf(i.id); return [{ ...rest, uses: 0, name: b.name, traits: b.traits, note: `They lie in the grass where the grey lump was, and hardly any hair is left. ${b.note}`, wet: wetOf(i), ...(i.wild || goneAt ? { goneAt: now + 200 * H } : {}), ...(seen ? { seen: { ...seen, key: 'lump' } } : {}) }];
  });
  s = { ...s, pelletAt: now, ...(s.out ? { out: go(s.out) } : {}), ...(s.lying ? { lying: go(s.lying) } : {}) };
  return events.length ? { ...s, events: [...(s.events || []), ...events].slice(-400) } : s;
}
