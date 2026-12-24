// Two things the black hill gives. Yellow crystals grow round the hot cracks, and a thin white fur grows on the driest wall of the cave. He is never told
// what they are called or what they are for. What each does is what it really does: one melts and burns blue, the other makes a glow leap up.
const YEL = /\bsulphur\b|\byellow (?:crusts?|crystals?|powder|stones?)\b/i, WHI = /\bsaltpet(?:re|er)\b|\bwhite (?:\w+ )?(?:crusts?|fur|needles?|frost|powder|crystals?)\b|\bcave (?:crust|fur)\b/i;
export const isSulphur = (i) => i.mineral === 'sulphur' || /\bsulphur\b|\byellow (?:crusts?|crystals?)\b/i.test(i.name || '');
export const isNitre = (i) => i.mineral === 'nitre' || /\bsaltpet(?:re|er)\b|\bcave (?:crust|fur)\b/i.test(i.name || '');
const GOT = {
  sulphur: { mineral: 'sulphur', name: 'some crumbly yellow crystals', note: 'Bright yellow, light, and soft enough to crush between two fingers. They squeak when they are held in a warm hand, and smell faintly of a struck stone.', traits: ['brittle', 'light', 'small', 'burns'] },
  nitre: { mineral: 'nitre', name: 'some white cave crust', note: 'Fine white needles, scraped off the dry wall. They feel cold on the tongue, and taste sharp and bitter.', traits: ['brittle', 'light', 'small', 'dry'] },
};
// what he comes away with when he gathers one of them where it grows. Null: it is something else he is after
export const gathered = (where, name) => (where === 'vents' && YEL.test(name) ? GOT.sulphur : where === 'hollow' && WHI.test(name) ? GOT.nitre : null);
// what the island must know about them wherever he has carried them. Only the judge sees this
export const facts = (items) => [
  ...(items.some(isSulphur) ? ['- The yellow crystals he is holding are sulphur: soft, crushed easily to a yellow powder that stains a little, not changed by water, melting to a dark runny syrup with gentle heat and setting again as it cools. Without a real flame it does not burn.'] : []),
  ...(items.some(isNitre) ? ['- The white cave crust he is holding is saltpetre: it crushes to a white powder, tastes cold, sharp and bitter, goes to nothing in water and makes that water colder, and comes back as long needles if the water dries away. It does not burn by itself.'] : []),
  ...(items.some(isSulphur) || items.some(isNitre) ? ['- Powders only rubbed or stirred together stay what they were, a loose mixed powder. With no fire here nothing flares, smokes or bangs.'] : []),
  ...(items.some((i) => i.mineral === 'mix' || i.charge || i.fountain) ? ['- The gritty powder he has does nothing at all without a real fire. Knocking, shaking, wetting or tasting it never sets it off, and wet it is only muck.'] : []),
];
// put in a fire. Null when he has neither
export function inFire(items, embers) {
  const y = items.filter(isSulphur), w = items.filter(isNitre), coal = items.filter((i) => /\bcharcoal\b/i.test(i.name || '')); if (!y.length && !w.length) return null;
  if (y.length && w.length) return { used: [...y, ...w, ...coal].map((i) => i.id), flare: 1, fact: 'It went up all at once with a rushing hiss and a light too bright to look at, and a fat white cloud rolled away over the ground. He had jumped back before he knew it. Then there was only the fire again, a black smear, and a strong smell of bad eggs.' };
  if (w.length) return { used: w.map((i) => i.id), flare: 2, fact: `${embers ? 'The embers' : 'The burning wood'} hissed and spat where it fell, and glowed white, and a flame leapt up as if something had blown hard on it. It was over in a few breaths, and the wood there was eaten into a hole.` };
  return { used: y.map((i) => i.id), flare: 0, fact: 'It melted first and ran, dark as syrup. Then a low blue flame crept over it, so faint that he had to shade it to see. The smoke caught in his throat and made his eyes run, and he backed off until the wind had taken it.' };
}
