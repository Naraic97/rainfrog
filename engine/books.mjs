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
  { id: 59, title: 'A Discourse on Method', by: 'René Descartes', kind: 'a short book of ideas by a man who sat in a warm room and doubted everything he could, to see what was left' },
  { id: 50922, title: 'Perpetual Peace', by: 'Immanuel Kant', kind: 'a short book of ideas about how neighbours who quarrel could stop for good' },
  { id: 829, title: 'Gulliver\'s Travels', by: 'Jonathan Swift', kind: 'a story book about a traveller who is washed up in lands of very small people, very large people and talking horses' },
  { id: 2690, title: 'Coral Reefs', by: 'Charles Darwin', kind: 'a book of facts about how rings of coral grow up in warm seas, and make islands' },
  { id: 2485, title: 'The Movements and Habits of Climbing Plants', by: 'Charles Darwin', kind: 'a book of facts about how plants that climb find something to hold, by turning and feeling about' },
  { id: 5765, title: 'Insectivorous Plants', by: 'Charles Darwin', kind: 'a book of facts about plants that catch flies, like sundew, with many small trials he did on them' },
  { id: 1656, title: 'Apology', by: 'Plato', kind: 'an old talk: what Socrates said when he was on trial for asking people too many questions' },
  { id: 1228, title: 'On the Origin of Species', by: 'Charles Darwin', kind: 'a long book of facts and reasons about how one kind of living thing slowly becomes many' },
  { id: 5000, title: 'The Notebooks of Leonardo Da Vinci', by: 'Leonardo da Vinci', kind: 'a very long book of one man\'s notes on everything he looked at: water, light, birds, trees, machines and how to paint' },
  { id: 1571, title: 'Critias', by: 'Plato', kind: 'a short, unfinished old tale of Atlantis, a great island that sank into the sea' },
  { id: 150, title: 'The Republic', by: 'Plato', kind: 'a long old talk about what is fair, how a town should be run, and people in a cave who see only shadows' },
  { id: 1998, title: 'Thus Spake Zarathustra', by: 'Friedrich Nietzsche', kind: 'a strange book, half story and half song, about a man who comes down from his cave on a mountain to say what he thinks' },
  { id: 61, title: 'The Communist Manifesto', by: 'Karl Marx and Friedrich Engels', kind: 'a short book of strong opinions about who works, who owns things, and how the writers want that to change' },
  { id: 52881, title: 'The Joyful Wisdom', by: 'Friedrich Nietzsche', kind: 'a book of short thoughts, some funny and some sharp, about being glad to be alive' },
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
  { id: 14375, title: 'The Adventures of Grandfather Frog', by: 'Thornton W. Burgess', kind: 'a story book about an old frog who leaves his pond to see the world' },
  { id: 11, title: "Alice's Adventures in Wonderland", by: 'Lewis Carroll', kind: 'a story book about a child who falls down a rabbit hole, where nothing goes as it should' },
  { id: 1597, title: "Andersen's Fairy Tales", by: 'H. C. Andersen', kind: 'a story book of many short tales, some of them sad' },
  { id: 113, title: 'The Secret Garden', by: 'Frances Hodgson Burnett', kind: 'a story book about a locked garden, and the children who bring it back to life' },
  { id: 236, title: 'The Jungle Book', by: 'Rudyard Kipling', kind: 'a story book about a boy brought up by wolves, and other animals who talk' },
  { id: 11757, title: 'The Velveteen Rabbit', by: 'Margery Williams Bianco', kind: 'a very short story book about a toy rabbit who wants to be real' },
  { id: 4018, title: 'Japanese Fairy Tales', by: 'Yei Theodora Ozaki', kind: 'a story book of old tales from a far country, with animals, sea and moon in them' },
  { id: 708, title: 'The Princess and the Goblin', by: 'George MacDonald', kind: 'a story book about a child, a miner and the creatures who live under a mountain' },
  { id: 902, title: 'The Happy Prince and Other Tales', by: 'Oscar Wilde', kind: 'a story book of five short tales, about a statue, a bird, a giant and others' },
  { id: 55, title: 'The Wonderful Wizard of Oz', by: 'L. Frank Baum', kind: 'a story book about a child blown away by the wind, who has to walk home' },
  { id: 1874, title: 'The Railway Children', by: 'E. Nesbit', kind: 'a story book about three children who go to live in the country by a railway' },
  { id: 13815, title: 'The Talking Beasts', by: 'Kate Douglas Wiggin and Nora Archibald Smith', kind: 'a book of very short tales in which animals say wise things, from many lands' },
  { id: 46, title: 'A Christmas Carol', by: 'Charles Dickens', kind: 'a story book about a cold old man, and what came to him in one night' },
  { id: 164, title: 'Twenty Thousand Leagues under the Sea', by: 'Jules Verne', kind: 'a long story book about a ship that goes under the sea' },
  { id: 35, title: 'The Time Machine', by: 'H. G. Wells', kind: 'a story book about a man who goes to a time very far ahead, and it is a little frightening' },
  { id: 982, title: 'The Book of Nonsense', by: 'Edward Lear', kind: 'a thin book of silly rhymes' },
  { id: 2355, title: 'The Formation of Vegetable Mould', by: 'Charles Darwin', kind: 'a book of facts about earthworms, and how they make the soil by eating it' },
  { id: 18350, title: 'Social Life in the Insect World', by: 'Jean-Henri Fabre', kind: 'a book about how insects live, by somebody who sat and watched them for years' },
  { id: 13510, title: 'Knots, Splices and Rope Work', by: 'A. Hyatt Verrill', kind: 'a how-to book about tying knots and joining ropes' },
  { id: 64281, title: 'How to Make Pottery', by: 'Mary White', kind: 'a how-to book about making pots out of clay by hand' },
  { id: 38681, title: 'Practical Basketry', by: 'Anna A. Gill', kind: 'a how-to book about weaving baskets' },
  { id: 14474, title: 'The Chemical History of a Candle', by: 'Michael Faraday', kind: 'a book of talks about one candle: what burns, what smoke is, and why it needs air' },
  { id: 27378, title: 'The Story of the Heavens', by: 'Robert S. Ball', kind: 'a long book of facts about the sun, the moon and the stars' },
  { id: 32540, title: 'My First Summer in the Sierra', by: 'John Muir', kind: 'a day book by somebody who walked in high mountains and wrote down what was there' },
  { id: 683, title: 'The Compleat Angler', by: 'Izaak Walton', kind: 'an old book of talk about rivers and fishing, by somebody in no hurry' },
  { id: 22381, title: 'Myths and Legends of Ancient Greece and Rome', by: 'E. M. Berens', kind: 'a book of very old stories about gods and monsters, from one warm country' },
  { id: 216, title: 'The Tao Teh King', by: 'Laozi', kind: 'a thin, very old book of short sayings about water, quiet and not trying too hard' },
  { id: 2680, title: 'Meditations', by: 'Marcus Aurelius', kind: 'an old book of notes a tired man wrote to himself, about being good and calm' },
  { id: 26142, title: 'Peat and Its Uses', by: 'Samuel W. Johnson', kind: 'a book of facts about peat: how it forms in wet ground, and how it is dried and burnt' },
  { id: 40190, title: 'Science and Practice in Farm Cultivation', by: 'James Buckman', kind: 'a book of trials with roots, grasses and grain, to see what grows best' },
  { id: 33060, title: 'A Living from the Land', by: 'William B. Duryee', kind: 'a how-to book for people who want to live off a small piece of land' },
  { id: 27257, title: 'Electricity for the Farm', by: 'Frederick Irving Anderson', kind: 'a how-to book about getting light and power out of running water, with metal machines' },
  { id: 56135, title: 'Tobacco: Growing, Curing', by: 'Charles G. Warnford Lock', kind: 'a how-to book about growing tobacco, drying the leaves and smoking them' },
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

// What sort of book each of his own is, for whoever looks on (the Mind tab) and never told to him: how he sorts them himself is his own business (worker/src/bookcase.js)
export const SORTS = {
  'Stones and earth': [55382, 49271, 33165, 43027],
  'Wood and trees': [12299, 26598, 45032, 35419, 55541, 48874],
  'Plants and growing': [26492, 12363, 57954, 47898, 37968, 45917, 51021, 39011, 20772, 16594, 15191, 52925, 24471, 35510, 16900, 40190, 56135, 2485, 5765],
  'Soil and farming': [27274, 19905, 23682, 24931, 4924, 23435, 56113, 67813, 26142, 33060],
  'Animals': [24923, 2355, 18350, 1228],
  'Making things': [43297, 44502, 39791, 38045, 44215, 28255, 13510, 64281, 38681, 27257],
  'Sky and weather': [33429, 47108, 27378],
  'Food and drink': [46377, 63355],
  'How things work': [48516, 14474, 5000],
  'Stories': [289, 14375, 11, 1597, 113, 236, 11757, 4018, 708, 902, 55, 1874, 13815, 46, 164, 35, 982, 22381, 829],
  'Big ideas': [59, 50922, 216, 2680, 1656, 1571, 150, 1998, 61, 52881],
  'Walks and waters': [32540, 683, 2690],
};
export const sortOf = (id) => (Object.entries(SORTS).find(([, l]) => l.includes(Number(id))) || ['Other books'])[0];
