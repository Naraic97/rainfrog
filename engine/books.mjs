// The bookcase in the cafe's reading nook: real old books, long out of copyright, opened straight from Project Gutenberg by number.
// (Searching its catalogue takes so long that he used to come away with nothing.) `about` is only for matching what he asks for.
export const SHELF = [
  { id: 15077, title: 'The Tale of Mr. Jeremy Fisher', by: 'Beatrix Potter', about: 'frog pond rain fishing water raincoat' },
  { id: 15137, title: 'The Tale of Mrs. Tiggy-Winkle', by: 'Beatrix Potter', about: 'hedgehog washing hill friend' },
  { id: 289, title: 'The Wind in the Willows', by: 'Kenneth Grahame', kind: 'a story book, made up, about animals who live by a river', about: 'river willow mole rat toad stream boat burrow home friend' },
  { id: 2781, title: 'Just So Stories', by: 'Rudyard Kipling', about: 'animals why how skin spots camel whale' },
  { id: 1408, title: 'The Natural History of Selborne', by: 'Gilbert White', about: 'nature birds weather seasons watching hedgehog frogs worms rain' },
  { id: 1018, title: 'The Water-Babies', by: 'Charles Kingsley', about: 'stream river water sea under' },
  { id: 521, title: 'Robinson Crusoe', by: 'Daniel Defoe', about: 'island alone making tools pots clay baskets seeds shelter shore' },
  { id: 205, title: 'Walden', by: 'Henry David Thoreau', about: 'pond alone building house sounds seeds beans quiet' },
  { id: 2441, title: 'The Burgess Animal Book for Children', by: 'Thornton W. Burgess', about: 'animals small burrow night' },
  { id: 3074, title: 'The Burgess Bird Book for Children', by: 'Thornton W. Burgess', about: 'birds nest song calls feathers eggs' },
  { id: 1887, title: 'The Life of the Spider', by: 'J. Henri Fabre', about: 'spider web thread spinning silk insects fibres' },
  { id: 3836, title: 'Swiss Family Robinson', by: 'Johann David Wyss', about: 'island tree house making family plants bamboo' },
  { id: 136, title: "A Child's Garden of Verses", by: 'Robert Louis Stevenson', about: 'poems rain wind bed garden' },
  { id: 120, title: 'Treasure Island', by: 'Robert Louis Stevenson', about: 'island sea ship map adventure' },
  { id: 5726, title: 'The Fairy-Land of Science', by: 'Arabella B. Buckley', about: 'rain drops water sunbeams sounds voices coal how why' },
  { id: 11339, title: "Aesop's Fables", by: 'Aesop', about: 'animals short stories frog ox fox crow' },
];
// Books that are given to him, and are his own. To add one, put it here with its Project Gutenberg number, and give him a thing called "a book called" and its title:
// it is his to read from then on. (The first two came in the Christmas parcel.)
export const GIFT_BOOKS = [
  { id: 44215, title: 'The Book of Camp-Lore and Woodcraft', by: 'Dan Beard', kind: 'a how-to book about living outdoors: making fire, cooking, axes and tools' },
  { id: 28255, title: 'Shelters, Shacks and Shanties', by: 'D. C. Beard', kind: 'a how-to book about building shelters out of poles, bark and brush' },
];
// Books that come to the island in the night (worker/src/arrivals.js). They are nowhere until they have come, so none of them is on the shelf above.
export const NIGHT_BOOKS = [
  { id: 55382, title: 'Common Rocks and Minerals', by: 'Frederic Brewster Loomis', kind: 'a field book for telling rocks and minerals apart, by colour, hardness and how they break' },
  { id: 26492, title: 'Studies of American Fungi', by: 'George Francis Atkinson', kind: 'a field book of mushrooms, with which can be eaten and which are poisonous' },
  { id: 12299, title: 'The Mechanical Properties of Wood', by: 'Samuel J. Record', kind: 'a book of facts about wood: how it bends, splits, dries and breaks' },
  { id: 45917, title: 'Origin of Cultivated Plants', by: 'Alphonse de Candolle', kind: 'a book of facts about where the plants that are grown for food first came from' },
  { id: 24923, title: 'Animals and Plants Under Domestication', by: 'Charles Darwin', kind: 'a book of facts about how animals and plants change when they are kept and bred' },
  { id: 15191, title: 'Commercial Products of the Vegetable Kingdom', by: 'P. L. Simmonds', kind: 'a very long book of facts about what is made from plants: oils, fibres, dyes, spices' },
  { id: 67813, title: 'Field, Forest and Farm', by: 'Jean-Henri Fabre', kind: 'a book of talks on nature and farming, told by an uncle to the children who walk with him' },
  { id: 16900, title: 'The First Book of Farming', by: 'C. L. Goodrich', kind: 'a how-to book about growing things: roots, soil and water, with small trials to do' },
  { id: 45032, title: 'The Principal Species of Wood', by: 'Charles H. Snow', kind: 'a field book of kinds of tree, and what the wood of each is like' },
  { id: 12363, title: "The Botanist's Companion", by: 'William Salisbury', kind: 'an old book of wild plants and what people used them for, and not all of it is right' },
  { id: 20772, title: 'Agriculture for Beginners', by: 'Charles William Burkett', kind: 'a how-to book about soil, seeds, crops and the insects that eat them' },
  { id: 39791, title: 'Farm Mechanics', by: 'Herbert A. Shearer', kind: 'a how-to book about tools and machines, many of them metal' },
  { id: 27274, title: 'Manures and the Principles of Manuring', by: 'Charles Morton Aikman', kind: 'a book of facts about what feeds the soil, and why plants need it' },
  { id: 16594, title: 'A Short History of English Agriculture', by: 'W. H. R. Curtler', kind: 'a book about how farming changed in one far country over hundreds of years' },
  { id: 24471, title: 'Tobacco; Its History', by: 'E. R. Billings', kind: 'a book about one plant, tobacco, and the people who grew and smoked it' },
  { id: 26598, title: 'Seasoning of Wood', by: 'J. B. Wagner', kind: 'a how-to book about drying wood so that it does not split or warp' },
  { id: 47898, title: 'Grasses: A Handbook', by: 'H. Marshall Ward', kind: 'a field book for telling grasses apart, by their leaves, stems and seeds' },
  { id: 51021, title: 'The Geological History of Plants', by: 'Sir John William Dawson', kind: 'a book about plants of long ago, found as marks in stone' },
  { id: 46377, title: 'The Distillation of Alcohol', by: 'F. B. Wright', kind: 'a how-to book about making strong drink out of grain, roots and fruit, with metal vessels' },
  { id: 35510, title: 'The Preparation of Plantation Rubber', by: 'Sidney Morgan', kind: 'a book of facts about rubber, which is made from the milk of a tree in hot lands' },
  { id: 35419, title: 'Wood and Forest', by: 'William Noyes', kind: 'a book of facts about wood, the trees it comes from, and what harms them' },
  { id: 48516, title: 'Curiosities of Science', by: 'John Timbs', kind: 'a book of odd facts about the sky, the earth, light, sound and heat' },
  { id: 4924, title: 'Dry-Farming', by: 'John A. Widtsoe', kind: 'a how-to book about growing food where hardly any rain falls' },
  { id: 23435, title: 'Farm Drainage', by: 'Henry F. French', kind: 'a how-to book about leading water off wet ground, with ditches, stones and pipes' },
  { id: 19905, title: 'Clovers and How to Grow Them', by: 'Thomas Shaw', kind: 'a how-to book about growing clover, and what it does for the soil' },
  { id: 43297, title: 'The Natural History of Clay', by: 'Alfred B. Searle', kind: 'a book of facts about clay: where it comes from, its kinds, and what fire does to it' },
  { id: 57954, title: 'Useful Knowledge', by: 'William Bingley', kind: 'an old book of plants from many lands, and what each is good for' },
  { id: 44502, title: 'The Conquest of Nature', by: 'Henry Smith Williams', kind: 'a book about tools and machines, from the first simple ones to big engines' },
  { id: 47108, title: 'Deserts: Geology and Resources', by: 'A. S. Walker', kind: 'a thin book of facts about lands with hardly any rain, and how wind moves sand' },
  { id: 55541, title: 'Dry Rot in Timber', by: 'Thomas Allen Britton', kind: 'a book of facts about what rots wood, and how to keep wood sound' },
  { id: 23682, title: 'Crops and Methods for Soil Improvement', by: 'Alva Agee', kind: 'a how-to book about making poor soil better, with crops, lime and dung' },
  { id: 63355, title: 'Studies on Fermentation', by: 'Louis Pasteur', kind: 'a book of careful trials on what makes drink bubble, and what spoils it' },
  { id: 56113, title: 'Irrigation Works', by: 'E. S. Bellasis', kind: 'a book of facts about leading river water to dry fields, with banks and gates' },
  { id: 48874, title: 'A Brief History of Forestry', by: 'B. E. Fernow', kind: 'a book about how people in many lands cut down their woods and learnt to grow them again' },
  { id: 52925, title: 'The Cultivation and Manufacture of Tea', by: 'Edward Money', kind: 'a how-to book about growing tea bushes in hot lands and drying the leaves' },
  { id: 43027, title: 'Getting Gold', by: 'J. C. F. Johnson', kind: 'a how-to book about looking for gold in rock and river sand' },
  { id: 33429, title: 'The Philosophy of the Weather', by: 'T. B. Butler', kind: 'an old book about clouds, wind and rain, and how to tell what weather is coming' },
  { id: 37968, title: 'The Nut Culturist', by: 'Andrew S. Fuller', kind: 'a how-to book about growing trees that bear nuts' },
  { id: 39011, title: 'Disease in Plants', by: 'H. Marshall Ward', kind: 'a book of facts about what makes plants ill, and how it shows' },
  { id: 33165, title: 'Coal, and What We Get from It', by: 'Raphael Meldola', kind: 'a book of facts about coal, a black stone that burns, and what comes out of it' },
  { id: 24931, title: 'Elements of Agricultural Chemistry', by: 'Thomas Anderson', kind: 'a book of facts about what soil, dung and plants are made of' },
  { id: 49271, title: 'Common Minerals and Rocks', by: 'William O. Crosby', kind: 'a book of lessons about stones, and how water, ice and fire shape the land' },
  { id: 38045, title: 'Marvels of Scientific Invention', by: 'Thomas W. Corbin', kind: 'a book about clever machines people have made, some of them for fighting' },
];
const words = (s) => [...new Set(String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !/^(the|and|for|with|tale|book|story)$/.test(w)).map((w) => w.replace(/s$/, '')))];
export const bookOf = (id) => [...GIFT_BOOKS, ...NIGHT_BOOKS, ...SHELF].find((b) => String(b.id) === String(id)) || null;
export const titled = (q) => [...GIFT_BOOKS, ...NIGHT_BOOKS, ...SHELF].find((b) => String(q || '').toLowerCase().includes(b.title.toLowerCase())) || null;
// the book he asked for by name, or else the one nearest to what he asked about; `rest` are ones to leave for now (finished)
export function bookFor(q, rest = []) {
  const named = titled(q); if (named) return named; // by its name he can have any of them, and one that he has finished again
  const Q = words(q), left = SHELF.filter((b) => !rest.includes(String(b.id)));
  const score = (b) => { const t = words(b.title), a = words(b.about); return Q.reduce((n, w) => n + (t.includes(w) ? 3 : 0) + (a.includes(w) ? 1 : 0), 0); };
  const best = left.map((b) => [score(b), b]).sort((x, y) => y[0] - x[0])[0];
  return best && best[0] > 0 ? best[1] : null;
}
// the few spines at his eye level today
export const spines = (now, n = 4) => { const d = Math.floor(now / (12 * 3600_000)); return Array.from({ length: n }, (_, i) => SHELF[(d * 5 + i * 3) % SHELF.length]).filter((b, i, a) => a.indexOf(b) === i); };
