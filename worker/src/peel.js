// Taking the bark off a stick in his hands. It is pale underneath, and without its skin the wet gets out of it sooner (weathering.js). What comes off is what that tree's bark does:
// birch in a curl of white sheet, willow and lime in strips, beech only in small stiff bits. He is told only what he sees.
const PEELS = /\b(?:peel\w*|strip\w*|skin\w*|pull\w*|pick\w*|scrap\w*)\b[^.;]{0,50}\bbark\b|\bpeel(?:s|ed|ing)? (?:the|my|a|this|that) (?:[\w-]+,? ){0,4}(?:stick|twig|branch|rod)\b|\bdebark\w*|\bbark(?:ing)? off\b/i;
const STICK = /\b(?:stick|twig|branch|rod|pole)\b/i, ONE = (i) => /\b(?:stick|twig|branch|rod|pole)\b/i.test(i.name || '') && !/\b(?:sticks|twigs|bundle|bow|drill|press|peeled)\b/i.test(i.name || '') && !i.peeled && !i.wv && !i.sewn;
const PALE = { beech: '#dcb594', lime: '#f0e4c8', oak: '#c79d68', ash: '#e6d5b2', yew: '#e2c08c', birch: '#ead9b8', pine: '#e8c98b', willow: '#ecdcbf', hazel: '#dfc79b' };
const OFF = {
  birch: ['a curl of white bark', 'Thin, white and bendy, rolled up the way it came off.', '#dcd6c8', 'The white bark came away round and round in one thin curl.'],
  willow: ['some strips of bitter bark', 'Long, tough and damp on the inside.', '#8d8a5c', 'The bark came away in long tough strips.'],
  lime: ['some stiff strips of bark', 'Wide and stiff, with stringy stuff on the inner side.', '#7d7a63', 'The bark came away in stiff wide strips.'],
  beech: ['some small bits of grey bark', 'Thin, hard and stiff, none of them longer than a toe.', '#8f938f', 'The thin grey bark would not peel. He got it off a small stiff bit at a time.'],
  other: ['some scraps of bark', 'Rough on one side and smooth on the other.', '#6d5440', 'The bark came off in scraps, and took some work.'],
};
const P = (size, pos, color) => ({ shape: 'cylinder', size, pos, rot: [0, 0, 1.5708], color, metal: 0, glow: false, seg: 8 });
export function work(req, items) {
  const s = String((req && req.intent) || ''); if (!PEELS.test(s) || !STICK.test(s) || /\b(?:tree|trunk)\b/i.test(s)) return null;
  const all = (items || []).filter(ONE), it = all.find((i) => s.toLowerCase().includes(String(i.name).split(',')[0].replace(/^(?:an?|the) /i, '').toLowerCase())) || all[0]; if (!it) return null;
  const [name, note, color, fact] = OFF[it.wood] || OFF.other, pale = PALE[it.wood] || '#dfc79b', thick = /\b(?:thick|heavy)\b/i.test(it.name) || it.wood === 'oak' ? 0.11 : 0.07, long = /\bshort\b/i.test(it.name) ? 0.55 : 0.9;
  return {
    fact: `${fact} Underneath, the stick is pale, smooth and a little slippery.`, used: [],
    made: [{ name, note, traits: ['light'], ...(it.wood ? { wood: it.wood } : {}), model: { v: 1, parts: [0, 1, 2].map((k) => ({ shape: 'box', size: [0.34, 0.02, 0.06], pos: [k * 0.03, 0.015 + k * 0.012, (k - 1) * 0.07], rot: [0, 0.3 * k, 0], color, metal: 0, glow: false, seg: 0 })) } }],
    edit: { [it.id]: { peeled: true, name: it.name.replace(/^(an?|the) (?=\S)/i, 'a peeled '), note: `Its bark is off, and it is pale all along. ${it.note || ''}`.trim().slice(0, 240), model: { v: 3, parts: [P([thick, long, thick], [0, thick / 2, 0], pale), P([thick * 1.02, 0.015, thick * 1.02], [long / 2, thick / 2, 0], '#c9ab7c')] } } },
  };
}
