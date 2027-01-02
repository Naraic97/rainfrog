// What grows on the island, for the people who watch: what each plant is, what it is good for and what to mind. He is never told any of it, only what his own hands and eyes find out.
// That is why it is kept here and not in docs/, whose files he can read. The trees have cards of their own in woods.js.
import { TREES } from '../../docs/trees.js';
import { givesNow } from './boughs.js';
// words: how it is named in what he has done, so that his card can show it
const P = (name, about, good, bad, words) => ({ name, about, good, bad, words });
export const PLANTS = {
  thrift:P('Sea thrift','Round pink flowers held above grass-like leaves.',['Attracts pollinators','Seeds can be collected and sown'],[],'sea thrift|thrift'),
  trefoil:P("Bird's-foot trefoil",'Low sprays of yellow flowers.',['Supports pollinators','Seeds can be grown in another patch'],[],'trefoil'),
  clover:P('Clover','Three-part leaves with rounded pink flower heads.',['Supports pollinators and enriches soil','Seeds can be grown in another patch'],[],'clover'),
  yarrow:P('Yarrow','Finely divided leaves below clusters of pale flowers.',['Can be investigated for pigment and other uses in the island simulation'],[],'yarrow'),
  flax:P('Flax','Straight fine stems with small sky-blue flowers.',['The stalks contain long fibre for thread','The seeds can be grown'],[],'flax|linseed|long thin stalks'),
  meadowgrass:P('Coastal grass','Tall narrow leaves and dry seed heads.',['Dry grass is useful for bedding, tinder and weaving'],[],'coastal grass|long grass'),
  nettle: P('Nettle', 'Tall square stalks with toothed leaves, covered in fine stinging hairs.', ['The stalks hold long fibre, for a strong pale thread', 'The young tops make a warm tea that calms the nerves', 'Dried, crushed or scalded, it no longer stings'], ['Stings bare skin. A thick leaf or a mitt in between keeps it off, and so does a quick hard grip'], 'nettles?|toothed plants?'),
  dock: P('Dock', 'Big plain leaves with a pale rib, growing low round the nettles.', ['A cool leaf eases a nettle sting', 'Wrapped round the hand, it keeps stings off'], [], 'docks?|broad lea(?:f|ves)'),
  reeds: P('Reeds and bulrushes', 'Tall hollow stems in wet ground, some with a brown head.', ['Tied in bundles, they make a roof that sheds rain', 'The white inside of bulrushes, in wet strips laid crosswise and pressed, dries into paper', 'Split and woven, they make mats', 'Tied in tight bundles, they float', 'A dry hollow one sounds when it is blown across the end', 'Fluff from the brown heads takes a spark when it is dry'], ['Thread made of them is weak', 'Green ones shrink as they dry, so they make a poor tie'], 'reeds?|bulrush(?:es)?|cattails?'),
  lily: P('Water lily', 'Round leaves that float on the pond, a few with a pink flower.', ['A big leaf can be folded to hold a little water'], [], 'lil(?:y|ies)|lily pads?'),
  fern: P('Fern', 'Arching green fronds on the floor of the deep wood.', ['Can be tied in bundles for a roof, as reeds can', 'Dry fronds catch light quickly', 'Dry and soft, so they make a warm bed'], ['Burns away in minutes'], 'ferns?|bracken'),
  heather: P('Heather', 'Low purple cushions that hold on among the rocks of the ridge, and all over the heath.', ['Dry stems burn, and help a small fire along', 'Springy, so it makes a warm bed'], ['Soon burnt up'], 'heather|purple cushions?'),
  bilberry: P('Crowberry', 'A low wiry bush on the heath, with small dark berries.', ['The berries are food, and stay on well into the winter', 'Their juice makes a dark purple colour'], [], 'dark berr(?:y|ies)|crowberr(?:y|ies)'),
  berry: P('Berry bush', 'A round bush with red berries.', ['The berries are food', 'Their juice makes a dark red colour', 'Left wet in a pot, they turn into wine'], [], 'berr(?:y|ies)'),
  buttercup: P('Buttercup', 'Shiny yellow cups on thin branching stems.', ['The petals give a yellow colour'], ['Sharp and burning if it is eaten fresh'], 'buttercups?'),
  campion: P('Pink campion', 'Pink petals, each notched like a small heart.', ['The petals give a pink colour'], [], 'campions?'),
  daisy: P('Daisy', 'Tall and white, with a yellow middle.', ['The petals and leaves are safe to eat, though there is not much in them'], [], 'dais(?:y|ies)'),
  bluebell: P('Bluebell', 'Bells hanging along one side of a bent stem.', ['The flowers give a violet blue colour'], ['Poisonous, all of it'], 'bluebells?'),
  greypoppy: P('Grey poppy', 'Pale flowers on tall grey-green stems.', ['The dry seed heads contain seeds for another generation'], ['An unfamiliar plant; its sample can cause marked impairment in the simulation'], 'grey[- ]poppy|opium poppy'),
  sage: P("Sage", "soft grey-green wrinkled leaves; muted violet flowers.", ['The mature plant yields seeds that can be kept for growing again'], [], "sage"),
  chamomile: P("Chamomile", "fine feathery green leaves; small white flowers with yellow centres.", ['The mature plant yields seeds that can be kept for growing again'], [], "chamomile"),
  lavender: P("Lavender", "narrow fragrant grey-green leaves; purple flower spikes.", ['The mature plant yields seeds that can be kept for growing again'], [], "lavender"),
  lemonbalm: P("Lemon balm", "bright crinkled green leaves; tiny pale flowers.", ['The mature plant yields seeds that can be kept for growing again'], [], "lemon balm"),
  lotus: P("Blue lotus", "broad rounded leaves; blue violet flowers.", ['The mature plant yields seeds that can be kept for growing again'], [], "blue lotus"),
  coca: P("Coca", "a small shrub with smooth green leaves; small pale flowers.", ['The mature plant yields seeds that can be kept for growing again'], [], "coca"),
  nightshade: P("Deadly nightshade", "dark leaves on branching stems; dusky flowers and dark berries.", ['The mature plant yields seeds that can be kept for growing again'], ['Poisonous; causes sickness and confusion in the simulation'], "deadly nightshade"),
  henbane: P("Henbane", "low grey-green uneven leaves; pale veined flowers.", ['The mature plant yields seeds that can be kept for growing again'], ['Poisonous; causes sickness and confusion in the simulation'], "henbane"),
  poppy: P('Orange poppy', 'Four papery petals round a dark middle.', ['The petals give an orange red colour'], [], 'popp(?:y|ies)'),
  cane: P('Cane', 'Tall hollow stems, closed at every joint. It grows only on the far island.', ['Splits straight down its length', 'Light, and floats high, so it makes a good raft', 'A piece with a joint at the foot holds water', 'Pieces of different lengths make pipes to blow'], [], 'canes?|bamboo'),
  gourd: P('Gourd', 'Fat fruits on a creeping vine. It grows only on the far island.', ['Old dry ones are hard, hollow and watertight', 'Dry ones float high in the water', 'Something loose shut up inside makes a rattle'], ['Green ones are still soft'], 'gourds?'),
  screwpine: P('Orange fruit tree', 'A low tree with knobbly orange fruit that has flat pips. It grows only on the far island.', ['The fruit is sweet to eat', 'Left wet in a pot, it turns into wine', 'The pips can be planted'], [], 'orange fruits?|knobbly fruits?'),
};
// what a tree gives besides its wood, which has a card of its own in woods.js
export const TREE_GIVES = {
  birch: ['Bark shut in a pot with fire round it gives tar'], hazel: ['The nuts are food, in autumn', 'Rods woven in and out make a frame for a mud wall'], willow: ['A fresh shoot pushed into wet ground takes root', 'The bark can temporarily dull pain in the island simulation; it does not heal an injury'], pine: ['Green needles in hot water make a clean, sharp tea', 'Cones and sticky wood make a torch'],
  oak: ['Acorns are food once the bitterness has been soaked out of them'], beech: ['The nuts are food, in autumn', 'The new leaves are safe to eat, in spring'], lime: ['The flowers in hot water make a calming tea, in summer', 'The new leaves are safe to eat, in spring'],
};
// what he has to do with it so far. Only what has really happened to him
const his = (id, m) => (id === 'nettle' ? (m.stungAt ? 'He has been stung by it.' : m.nettleSeen ? 'He has seen it, and has not been stung yet.' : 'He has not come across it yet.') : null);
export const plantsPublic = (m, now) => ({
  kinds: Object.fromEntries(Object.entries(PLANTS).map(([id, p]) => { const h = his(id, m); return [id, { ...p, ...(h ? { his: h } : {}) }]; })),
  gives: TREE_GIVES,
  // what is on each kind of tree just now
  boughs: Object.fromEntries([...new Set(TREES.map((t) => t.kind))].map((k) => [k, givesNow(k, now)]).filter(([, l]) => l.length)),
});
