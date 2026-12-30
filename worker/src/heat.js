// What great heat does to things other than clay. Each line: what has to be in the fire together, how hot (degrees), how long (island hours), and what is there afterwards.
// Named only by how it looks. Too cool or too short and it is only blackened. He is told nothing of this beforehand.
import { kindOf } from './weathering.js';
const t = (i) => `${i.name || ''}`, any = (l, re) => l.find((i) => re.test(t(i)));
const COAL = /\bcharcoal\b/i, SAND = /\b(sand|quartz|white grit)\b/i, ASHY = /\b(ash(?:es)?|seaweed|weed|kelp|soda)\b/i, REDEARTH = /\b(ochre|rust\w*|red (?:earth|rock|stone|clay|powder|lumps?|dust)|iron ?stone|bog iron|ore)\b/i, PALE = /\b(chalk|limestone|sea ?shells?|shells?|quicklime)\b/i, YELLOW = /\byellow (?:earth|ochre|clay|powder)\b/i, BONE = /\b(bones?|antlers?)\b/i, SPONGY = /\bspongy\b.*\blump\b/i;
// bracket and hoof off a tree are as tough as wood: they smoulder, and nobody roasts them
export const WOODY = (i) => /\b(?:bracket|touchwood|amadou|hoof|punk ?wood)\b/i.test(t(i));
const FOOD = (i) => !WOODY(i) && (kindOf(t(i)).id === 'food' || !!i.fungus);
export const HEATS = [
  { id: 'ashglaze', of: (l) => [l.find((i) => i.fired && kindOf(t(i)).id === 'pot' && !/\bglassy\b/i.test(t(i))), any(l, /\b(ashes|(?:heap|handful) of (?:soft )?grey ash|wood ash|seaweed|kelp)\b/i)], hot: 1060, hours: 0.7, gives: (i) => ({ name: `a glassy ${plain(t(i))}`.slice(0, 60), note: 'A thin greenish shine has run down it in streaks and stopped in drops. Water stands on it in beads.', fired: true, traits: ['hard', 'smooth', 'dry'], ...(i.model ? { model: i.model } : {}) }) },
  { id: 'iron', of: (l) => [any(l, REDEARTH), any(l, COAL)], hot: 1080, hours: 1.6, gives: { name: 'a black spongy lump, very heavy', note: 'Rough and full of holes, with grey glassy drips on it. Far heavier than a stone that size. It does not crumble when it is struck: it dents.', traits: ['heavy', 'hard', 'tough'] }, less: { name: 'a crust of black grit', note: 'The red has gone out of it. It is black now, and it crumbles.' } },
  { id: 'glass', of: (l) => [any(l, SAND), any(l, ASHY)], hot: 980, hours: 1, gives: { name: 'a blob of cloudy green glass', note: 'Smooth, cold and hard. Light comes through it, bent, with small bubbles standing in it. Its broken edge is very sharp.', traits: ['hard', 'brittle', 'smooth', 'sharp'] }, less: { name: 'a crust of grains stuck together', note: 'It is shiny in places where the grains have begun to run into one another.' } },
  { id: 'lime', of: (l) => [any(l, PALE)], hot: 780, hours: 1.2, gives: { name: 'some light white crumbling lumps', note: 'They are the same shape as before and weigh much less. Where a wet finger touches, it hisses and grows hot.', traits: ['light', 'brittle'] }, less: { name: 'some grey cracked lumps', note: 'Blackened outside and cracked through, and otherwise the same.' } },
  { id: 'ochre', of: (l) => [any(l, YELLOW)], hot: 280, hours: 0.2, gives: { name: 'some deep red powder', note: 'It went in yellow. It comes off on everything, and the red stays.', traits: ['soft', 'dry'] } },
  { id: 'boneblack', of: (l) => [any(l, BONE)], hot: 380, hours: 0.3, gives: { name: 'a piece of black burnt bone', note: 'Black all through and light, and it breaks into a fine powder.', traits: ['light', 'brittle'] } },
  { id: 'glaze', of: (l) => [l.find((i) => i.fired && kindOf(t(i)).id === 'pot' && !/\bglassy\b/i.test(t(i))), any(l, /\b(sea crystals?|sea ?salt|salt)\b/i)], hot: 1060, hours: 0.7, gives: (i) => ({ name: `a glassy ${plain(t(i))}`.slice(0, 60), note: 'It has a thin hard shine all over it, dimpled like the skin of a fruit. Water stands on it in beads.', fired: true, traits: ['hard', 'smooth', 'dry'], ...(i.model ? { model: i.model } : {}) }) },
  { id: 'cooked', of: (l) => [l.find(FOOD)], hot: 0, hours: 0.12, over: 0.9, gives: (i) => ({ name: `cooked ${plain(t(i)).replace(/^(raw|fresh|cooked)\s+/i, '')}`, note: 'Brown at the edges, soft inside, and it smells so good that he had to swallow.', cooked: true, ...(i.fungus ? { fungus: i.fungus } : {}), traits: ['soft'] }), burnt: { name: 'a small black cinder', note: 'It was food. It is not any more.', traits: ['light', 'brittle'] } },
];
const plain = (n) => String(n || '').replace(/^(a|an|some|the|three|a few)\s+/i, '');
export const heatFor = (items) => HEATS.find((h) => h.of(items).every(Boolean)) || null;
export const partsOf = (h, items) => h.of(items);
// what is raked out in the end: top heat reached, and hours spent near enough to it
export function outcome(b) {
  const h = HEATS.find((x) => x.id === b.heat), i = b.item; if (!h) return null; const done = (b.hours || 0) >= h.hours && (b.hot || 0) >= h.hot;
  if (h.over && (b.hours || 0) > h.over) return h.burnt; if (done) return { ...(typeof h.gives === 'function' ? h.gives(i) : h.gives), did: h.id };
  return h.less && (b.hot || 0) >= h.hot * 0.72 ? h.less : null;
}
export const near = (b, hot) => { const h = HEATS.find((x) => x.id === b.heat); return !!h && hot >= h.hot; };
// the heavy lump, hot, under a heavy stone
export function hammer(items, req, fire) {
  const lump = items.find((i) => SPONGY.test(t(i)) || /\b(bar|bit|piece|lump) of (dark )?(iron|metal)\b/i.test(t(i))), tool = items.find((i) => i !== lump && ['stone', 'iron'].includes(kindOf(t(i)).id)); if (!lump || !/\b(hammer\w*|beat\w*|strik\w*|hit\w*|pound\w*|forge\w*|flatten\w*|shape)\b/i.test(req.intent)) return null;
  if (!tool) return { fact: 'He had nothing hard and heavy to strike it with.' }; if (!fire || fire.state !== 'flames' || (fire.hot || 0) < 760) return { fact: 'He struck it and struck it. It rang, and dented a little, and the stone jumped in his hand. It is too hard to move like this.' };
  if (SPONGY.test(t(lump))) return { used: [lump.id], made: [{ name: 'a small bar of dark metal', note: 'Close-grained, grey-black and heavy. It rings high and clear, and it can be bent when it is red.', traits: ['hard', 'heavy', 'tough'] }], did: 'forge', fact: 'He raked it into the hottest part until it glowed yellow, pulled it onto the flat stone and struck. Sparks flew out of it like water. It gave, like very stiff clay, and got smaller and closer with every heat, and grey crumbs fell off it.' };
  const edge = /\b(edge|blade|knife|sharp|point|flat\w*|thin)\b/i.test(req.intent); return { used: [lump.id], made: [edge ? { name: 'a short metal blade', note: 'Beaten thin along one side. Uneven, black, and sharp enough to take a shaving off a stick.', traits: ['hard', 'sharp', 'tough'] } : { name: 'a bent piece of dark metal', note: 'Beaten while it was red, and it has kept the shape he gave it.', traits: ['hard', 'tough', 'heavy'] }], did: 'forge', fact: 'It went from black to red in the fire. He struck it, and it moved a little under each blow, with a shower of sparks, until it was too cool and only rang.' };
}
