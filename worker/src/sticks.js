// A bundle of sticks is a lot of sticks. He can untie it, draw one or two out, burn a few and keep the rest. How many there are is counted, and the
// bundle looks as thin as it has become. Nothing here says what any of it is good for.
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], NUM = new RegExp(`\\b(${WORDS.slice(2).join('|')}|\\d{1,2}|a dozen)\\b`, 'i');
const TIED = /\b(tied|bound|bundle|fib(?:re|er)s?|twine|string|cord)\b/i, r2 = (v) => Math.round(v * 100) / 100;
export const isLot = (i) => !!i && (i.n > 1 || /\b(sticks|branches|rods|twigs)\b/i.test(i.name || '') && !/\b(split|small|short|handful|drill|some|drum|wet|charred|burnt)\b/i.test(i.name || '') && (NUM.test(i.name || '') || /\b(bundle|bunch|armful|faggot)\b/i.test(i.name || '')));
const toN = (w) => (/dozen/i.test(w) ? 12 : /^\d/.test(w) ? Number(w) : WORDS.indexOf(w.toLowerCase()));
export const countOf = (i) => { if (Number.isFinite(i.n)) return i.n; const m = NUM.exec(i.name || '') || NUM.exec(i.note || ''); return Math.max(2, Math.min(12, m ? toN(m[1]) : 6)); };
export const tied = (i) => i.loose !== true && TIED.test(`${i.name || ''} ${i.note || ''}`);
// sticks off different trees: which is which shows in how they look, and each behaves as its own wood does. He is told the look, never the name
const TREES = { yew: ['a dense reddish stick', 'Heavy for its size, with a pale rim around a reddish centre.', '#8c4f38', /\b(dense|reddish|rim)\b/i], beech: ['a smooth grey stick', 'Hard and heavy, as smooth as a pebble, with long thin buds.', '#8f938f', /\b(smooth\w*|grey)\b/i], lime: ['a light stick with fat red buds', 'Light, and pale where it is broken, with fat red buds.', '#7d7a63', /\b(light|red buds?)\b/i], hazel: ['a straight smooth stick', 'Straight, with smooth brown bark that has small pale specks on it.', '#8a6a48', /\b(straight|smooth|speck\w*)\b/i], birch: ['a stick with peeling white bark', 'The bark is white and comes off in thin curls like skin.', '#dcd6c8', /\b(white|peel\w*|curl\w*)\b/i], oak: ['a hard, heavy, knobbly stick', 'Dark and rough, and heavier than it looks.', '#5c4735', /\b(heav\w*|hard|knobbl\w*|dark|rough|thick)\b/i], pine: ['a stick that smells of sap', 'Reddish and scaly, with a sticky yellow bead on it.', '#94583a', /\b(smell\w*|sap|stick(?:y|iest)|red\w*)\b/i], willow: ['a pale stick, very light', 'It weighs almost nothing, and a claw leaves a dent in it.', '#c9b98a', /\b(pale\w*|light\w*|soft\w*|thin\w*)\b/i], ash: ['a grey stick with black buds', 'Smooth and grey, with hard black buds along it.', '#8d8a7c', /\b(gr[ea]y|bud\w*|black)\b/i] };
const MIX = ['hazel', 'oak', 'willow', 'birch', 'pine', 'ash', 'hazel', 'oak', 'willow', 'hazel'], MIXED = /\b(assorted|mixed|different (?:trees|kinds|woods|sorts)|various|all sorts)\b/i;
export const woodsOf = (i) => (Array.isArray(i.woods) ? i.woods : MIXED.test(`${i.name || ''} ${i.note || ''}`) ? Array.from({ length: countOf(i) }, (_, k) => MIX[k % MIX.length]) : null);
// how a dry stick of each bears bending. springs: a good way, and back again. holds: it does not break in his hands. The rest break, each in its own way
export const BEARS = {
  ash: ['springs', 'it gives a good way before it cracks'], hazel: ['springs', 'it gives a good way before it cracks'], yew: ['springs', 'it gives a good way, slowly, and pushes back hard'],
  oak: ['holds', 'it hardly gives at all'], beech: ['holds', 'it is stiff, and gives very little'],
  birch: ['breaks', 'it gives a little and then snaps', 'gives a little, and then snaps with long white splinters'], pine: ['breaks', 'it snaps at the knots', 'gives a little, and then snaps clean across at a knot'], willow: ['breaks', 'it breaks easily', 'gives a little, and then breaks softly, with hardly a sound'], lime: ['breaks', 'it breaks easily', 'gives a little, and then breaks softly, with a stringy end'],
};
export function drySnap(i) { const w = i.wood ? [i.wood] : woodsOf(i), one = w && w.length && w.every((x) => x === w[0]) && BEARS[w[0]]; if (one) return `and ${one[1]}`; return w && w.length && w.some((x) => (BEARS[x] || [])[0] !== 'breaks') && w.every((x) => BEARS[x]) ? 'and no two of them bend alike' : 'and it snaps clean'; }
// which ones he takes: the ones he described, or else whichever come first to hand
function choose(woods, k, say) { const left = [...woods], got = []; while (got.length < k && left.length) { let at = left.findIndex((w) => TREES[w][3].test(say) && !got.includes(w)); if (at < 0) at = (String(say).length * 7 + got.length * 3) % left.length; got.push(left.splice(at, 1)[0]); } return { got, left }; }
// the tree that a plain stick, or a loose lot of them, came off. null when it is something else, or when they are off different trees
export function plainWood(i) { const l = isLot(i) ? woodsOf(i) : i && TREES[i.wood] && TREES[i.wood][0] === i.name ? [i.wood] : null; return l && l.length && TREES[l[0]] && l.every((w) => w === l[0]) ? l[0] : null; }
export const tieOf = (i) => (/\b(cord|fib(?:re|er)s?|strands?)\b/i.test(`${i.name || ''} ${i.note || ''}`) ? 'cord' : 'twine');
// ---- how they look ---- (about 1 unit long, lying down)
const PALE = ['#c9a878', '#b8946a', '#d2b688', '#ab8558'], BARKY = ['#6d5440', '#7a614a', '#5c4735'], TWINE = '#c8b284';
const rod = (d, l, x, y, z, yaw, tip, color) => ({ shape: 'cylinder', size: [r2(d), r2(l), r2(d)], pos: [r2(x), r2(y), r2(z)], rot: [0, r2(yaw), r2(1.5708 + tip)], color, metal: 0, glow: false, seg: 8 });
export function sticksModel(n, bound, woods) {
  const N = Math.max(1, Math.min(12, n)), parts = [], bark = [], D = (i) => 0.052 + ((i * 7) % 5) * 0.01, L = (i) => 0.74 + ((i * 5) % 7) * 0.05, rough = (i) => (woods ? woods[i] === 'oak' : i % 3 === 1), col = (i) => (woods && woods[i] ? TREES[woods[i]][2] : rough(i) ? BARKY[i % 3] : PALE[i % 4]);
  const inner = N > 7 ? 2 : N > 5 ? 1 : 0, ring = N - inner, R = !bound ? 0 : N === 1 ? 0 : Math.max(0.045, 0.049 / Math.sin(Math.PI / Math.max(2, ring)) * 0.92), mid = R + 0.045;
  for (let i = 0; i < N; i++) {
    let y, z, yaw = (((i * 3) % 5) - 2) * 0.03, tip = (((i * 4) % 5) - 2) * 0.022; const x = (((i * 5) % 7) - 3) * 0.022;
    if (!bound) { y = D(i) / 2 + (i % 4 === 3 ? 0.07 : 0); z = (i - (N - 1) / 2) * 0.1; yaw *= 5; tip = 0; } else if (i < inner) { y = mid; z = inner > 1 ? (i - 0.5) * 0.09 : 0; } else { const a = ((i - inner) / ring) * Math.PI * 2 + 0.3; y = mid + Math.sin(a) * R; z = Math.cos(a) * R; }
    parts.push(rod(D(i), L(i), x, y, z, yaw, tip, col(i)));
    if (rough(i) && bark.length < 4) { const at = i % 2 ? 0.2 : -0.24; bark.push(rod(D(i) + 0.016, 0.16, x + at * Math.cos(yaw), y + at * Math.sin(tip), z - at * Math.sin(yaw), yaw, tip, '#463527')); }
  }
  if (bound && N > 1) { const d = r2(2 * (R + 0.03)); for (const x of [-0.05, -0.02]) parts.push({ shape: 'torus', size: [d, 0.1, d], pos: [x, r2(mid), 0], rot: [0, 1.5708, 0], color: TWINE, metal: 0, glow: false, seg: 0 });
    parts.push({ shape: 'sphere', size: [0.05, 0.04, 0.05], pos: [-0.035, r2(mid + R + 0.06), 0], rot: [0, 0, 0], color: TWINE, metal: 0, glow: false, seg: 0 }, { shape: 'capsule', size: [0.016, 0.15, 0.016], pos: [0.02, r2(mid + R + 0.055), 0.05], rot: [1.2, 0, -0.7], color: TWINE, metal: 0, glow: false, seg: 0 }); }
  return [...parts, ...bark].slice(0, 20);
}
const model = (parts) => ({ v: 3, parts });
const TWINE_MODEL = model([[0.3, 0], [0.27, 0.03], [0.24, 0.05]].map(([d, y], i) => ({ shape: 'torus', size: [d, 0.06, d], pos: [i * 0.01, 0.02 + y, i * 0.012], rot: [1.5708, 0, i * 0.5], color: TWINE, metal: 0, glow: false, seg: 0 })).concat([{ shape: 'capsule', size: [0.02, 0.2, 0.02], pos: [0.2, 0.02, 0.1], rot: [1.5708, 0, 0.6], color: TWINE, metal: 0, glow: false, seg: 0 }]));
export const one = (say = '', i = 0) => { const k = /\b(thin\w*|small\w*|slender)\b/i.test(say) ? 'thin' : /\b(thick\w*|heav\w*|big\w*|rough|bark\w*)\b/i.test(say) ? 'thick' : /\bshort\w*\b/i.test(say) ? 'short' : i % 2 ? 'thick' : 'straight', K = { thin: ['a thin stick', 'Thin and springy. It would snap if he leaned on it.', 0.035, 0.85, PALE[2]], thick: ['a thick stick with bark on it', 'As thick as two of his toes, with patches of rough bark still on it.', 0.09, 0.8, BARKY[1]], short: ['a short stick', 'Short, and light in the hand.', 0.055, 0.45, PALE[1]], straight: ['a straight smooth stick', 'Straight, with no bark on it, and longer than he is.', 0.055, 0.95, PALE[0]] }[k];
  return { name: K[0], note: K[1], traits: ['stiff', 'long', 'burns'].filter((t) => k !== 'short' || t !== 'long'), model: model([rod(K[2], K[3], 0, K[2] / 2, 0, 0, 0, K[4]), ...(k === 'thick' ? [rod(0.105, 0.2, -0.2, 0.05, 0, 0, 0, '#463527'), rod(0.103, 0.12, 0.24, 0.05, 0, 0, 0, '#463527')] : [rod(K[2] * 1.02, 0.015, K[3] / 2, K[2] / 2, 0, 0, 0, '#ead7ae')])]) }; };
export const ofTree = (w) => ({ name: TREES[w][0], note: TREES[w][1], traits: ['stiff', 'long', 'burns'], wood: w, model: model([rod(w === 'oak' ? 0.085 : 0.055, 0.88, 0, w === 'oak' ? 0.043 : 0.028, 0, 0, 0, TREES[w][2]), rod(w === 'oak' ? 0.087 : 0.057, 0.015, 0.44, w === 'oak' ? 0.043 : 0.028, 0, 0, 0, '#ead7ae')]) });
// one that he drew out of a lot, by the look it was told by. Its drawing may still be that of the whole lot, and then it gets its own
export const treeStick = (o) => (o && TREES[o.wood] && TREES[o.wood][0] === o.name && !(o.model && ((o.model.rope && o.model.rope.n === 1) || (!o.model.rope && (o.model.parts || []).length < 3))) ? { v: 3, rope: { k: 'cord', as: 'pile', n: 1, dry: 1, woods: [TREES[o.wood][2]], kinds: [o.wood] }, parts: [] } : null);
const LOOK = { yew: 'dense with a reddish centre', hazel: 'smooth and brown', oak: 'dark, rough and heavy', willow: 'pale and very light', birch: 'white with peeling bark', pine: 'reddish, smelling of sap', ash: 'grey with black buds', beech: 'smooth and grey', lime: 'light, with fat red buds' };
const mixNote = (woods) => { const c = {}; for (const w of woods) c[w] = (c[w] || 0) + 1; return `Off different trees: ${Object.entries(c).map(([w, n]) => `${WORDS[n]} ${LOOK[w]}`).join('; ')}.`; };
// what the bundle is when some have gone
export function fewer(i, k, keep = {}) {
  const all = woodsOf(i), woods = keep.woods || (all ? all.slice(0, countOf(i) - k) : null);
  const n = countOf(i) - k; if (n <= 0) return null; const bound = keep.loose ? false : tied(i), { model: _m, hand: _h, cut: _c, ...rest } = i;
  delete rest.base; // the words from when there were more of them are not so any more
  if (n === 1) { const s = woods ? ofTree(woods[0]) : one('', 1); return { ...rest, ...(woods ? { wood: woods[0], woods: undefined } : {}), n: undefined, loose: undefined, name: s.name, note: s.note, traits: s.traits, model: s.model }; }
  return { ...rest, n, ...(woods ? { woods } : {}), ...(bound ? {} : { loose: true }), name: bound ? `${WORDS[n] || n} sticks tied in ${tieOf(i)}` : `${WORDS[n] || n} loose sticks`, note: bound ? woods ? `${mixNote(woods)} The ${tieOf(i)} sits looser on them than it did.` : `All lengths and thicknesses, and the ${tieOf(i)} sits looser on them than it did. Some are smooth, some still have rough bark.` : woods ? mixNote(woods) : 'All lengths and thicknesses. Some are straight and smooth, some still have patches of rough bark.', model: model(sticksModel(n, bound, woods)) };
}
const UNTIE = /\b(untie|undo|unbind|unwrap|unknot|loosen|take (?:the )?(?:twine|string|cord) off|take (?:it|them|the bundle) apart|cut the (?:twine|string|cord))\b/i, DRAW_OUT = /\b(?:(?:pull|draw|slide|slip|pick|ease|get|work)\w*|take|taking) (?:out )?(?:just )?(one|two|three|a|an|the|some|a few|a couple)\b[^.;]*\b(?:out|from|free|loose|of (?:them|the sticks|the bundle))\b/i;
const ALL = /\b(all|every|whole|entire|the lot|the bundle|this bundle|everything)\b/i;
export function work(req, items, space = 1) {
  const t = items.find(i=>i.model?.rope?.as==='tangle' && Number.isInteger(i.model.rope.n) && i.model.rope.n>=2 && i.model.rope.n<=12);
  if(t && /\b(?:untie|unlash|unbind|untangle|dismantle|take (?:it|the tangle|the frame) apart)\b/i.test(req.intent||'')) {
    const r=t.model.rope, woods=Array.isArray(r.kinds)&&r.kinds.length===r.n&&r.kinds.every(k=>TREES[k])?r.kinds:null, wet=Number.isFinite(t.wet)?t.wet:14, cord=/\bcord\b/i.test(t.note||''), vine=r.k==='vine';
    const made=[...(cord||r.k==='cord'?[{name:'a length of twisted cord',note:'Recovered from the lashing; the old knot left a bend in it.',traits:['bendy','long','light'],wet,model:TWINE_MODEL,kept:{wood:undefined}}]:[]),...(vine?[{name:'a cracked length of vine',note:'Recovered from the binding; cracked at the bend.',traits:['bendy','long'],wet,kept:{wood:undefined}}]:[])];
    if(space<made.length)return {used:[],edit:{},made:[],fact:'There was nowhere to put the pieces without losing them, so he left the lashing intact.'};
    return {used:[],edit:{[t.id]:{name:WORDS[r.n]+' loose sticks',n:r.n,loose:true,woods:woods||undefined,wood:woods&&woods.every(k=>k===woods[0])?woods[0]:undefined,note:woods?mixNote(woods):'The sticks lie loose after he undid the lashing.',traits:['stiff','long','burns'],model:model(sticksModel(r.n,false,woods)),asm:undefined,asmWet:undefined,base:undefined,hand:undefined}},made,fact:'He worked the binding loose and lifted the sticks apart, keeping the '+r.n+' sticks'+(made.length?' and the usable binding':'')+'.'};
  }
  const i = items.find(isLot); if (!i) return null; const said = String(req.intent || ''), n = countOf(i), T = tieOf(i), R = (o) => ({ used: [], edit: {}, made: [], ...o });
  const wet = { wet: Number.isFinite(i.wet) ? i.wet : 14 };
  if (UNTIE.test(said) && tied(i)) {
    if (space < 1) return R({ fact: `The knot came easily, but he had nowhere to put the ${T}, so he drew it tight again.` });
    return R({ edit: { [i.id]: fewer(i, 0, { loose: true }) }, made: [{ name: T === 'twine' ? 'a length of twine' : 'a length of twisted cord', note: 'Thin pale fibres, twisted round each other. The bend of the knot is still in it.', traits: ['bendy', 'long', 'light'], ...wet, model: TWINE_MODEL }], fact: `The knot was loose and came undone at the second pull. As it opened he saw how it had been made: one end passed under the other and pulled snug, and below that the ${T} went twice round all the sticks. Close to, it is thin fibres twisted round each other. The ${T} came away in one piece, and the sticks rolled apart. There are ${WORDS[n] || n} of them, and no two are the same.` });
  }
  const d = DRAW_OUT.exec(said); if (!d || /\b(all|every|whole|entire)\b/i.test(said)) return null;
  const want = /two|couple/i.test(d[1]) ? 2 : /three|few|some/i.test(d[1]) ? 3 : 1, k = Math.min(want, space, n - 1); if (k < 1) return R({ fact: 'One slid halfway out, and he had nowhere to put it, so he pushed it back in.' });
  const woods = woodsOf(i); if (woods) { const { got, left } = choose(woods, k, said); return R({ edit: { [i.id]: fewer(i, k, { woods: left }) }, made: got.map((w) => ({ ...ofTree(w), ...wet })), fact: `${k === 1 ? 'It slid out' : 'They slid out one after the other'} with a dry scrape. ${tied(i) ? `The ${T} hangs a little looser on the rest.` : 'The rest lie where they were.'}` }); }
  const made = Array.from({ length: k }, (_, j) => ({ ...one(k === 1 ? said : '', j), ...wet })); if (k === 3) made[2] = { ...one('thin'), ...wet };
  return R({ edit: { [i.id]: fewer(i, k) }, made, fact: `${k === 1 ? 'It slid out' : 'They slid out one after the other'} with a dry scrape. ${tied(i) ? `The ${T} hangs a little looser on the rest.` : 'The rest lie where they were.'}` });
}
// he speaks of one of them, by how it looks: `the grey stick`, `the dark, rough one`. Which it is, or null where he says none that is there
const ONE_SAID = /\b(?:the|that|this|my|a|one|just the) ((?:[\w-]+,? (?:and )?){1,5}?)(?:stick|one|branch|rod)\b(?! of\b)/gi, NOT_THAT = /\b(?:two|three|four|other|both|short|broken|bundle|sticks|stubs?|pieces?)\b/i;
export function saidOne(i, say) {
  const w = woodsOf(i); if (!w) return null; const text = String(say || '');
  for (const m of text.matchAll(ONE_SAID)) { if (NOT_THAT.test(m[1])) continue; const fit = [...new Set(w)].map((k) => [k, (m[1].match(new RegExp(TREES[k][3], 'gi')) || []).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]); if (fit.length && (fit.length === 1 || fit[0][1] > fit[1][1] || new Set(w).size > 1)) return fit[0][0]; }
  return null;
}
// and that one he takes out and has in his hands from then on. The rest stay as they were
export function takeOne(i, say, id, now, by = []) {
  const k = isLot(i) && countOf(i) > 1 ? saidOne(i, say) : null; if (!k || by.some((x) => x !== i && !isLot(x) && x.wood === k && /\b(?:stick|branch|rod)\b/i.test(x.name || ''))) return null; // he may mean one that is out already
  const left = [...woodsOf(i)]; left.splice(left.indexOf(k), 1);
  return { rest: fewer(i, 1, { woods: left }), one: { ...ofTree(k), id, at: now, uses: 0, wet: Number.isFinite(i.wet) ? i.wet : 14, ...(i.src ? { src: i.src } : {}) } };
}
// doing something with a few of them: only those few are in his hands, and only those can be lost. `the bundle` or `all` means all
export function share(req, items) {
  const i = items.find(isLot); if (!i) return null; const said = String(req.intent || ''), n = countOf(i);
  const k = ALL.test(said) || /\b(weav\w*|basket)\b/i.test(said) ? n : /\bframe\b/i.test(said) ? 4 : /\b(two|both|pair|couple|rub\w*|together)\b/i.test(said) ? 2 : /\b(one|(?:a|the|my) (?:\w+ )?(?:\w+ )?stick|an? (?:\S+ ){0,2}(?:spear|arrow)|single)\b/i.test(said) ? 1 : 3, t = Math.min(k, n);
  const woods = woodsOf(i), ch = woods && t < n ? choose(woods, t, said) : null;
  return { id: i.id, k: t, ...(ch ? { left: ch.left } : {}), items: items.map((x) => (x.id !== i.id ? x : t === n ? { ...x, n } : { ...x, model: undefined, n: t, woods: ch && t > 1 ? ch.got : undefined, ...(ch ? { wood: ch.got[0] } : {}), name: t === 1 ? (ch ? TREES[ch.got[0]][0] : 'a stick') : `${WORDS[t]} sticks`, note: ch ? mixNote(ch.got) : 'Some are straight and smooth, some still have rough bark.' })) };
}

// what comes out of a thing he took apart was only `some sticks and twigs`: they grew on some tree, one or another, and from then on they are counted and told apart like any others
const LOTS = [['hazel', 'hazel', 'hazel', 'willow', 'willow'], ['birch', 'birch', 'birch', 'birch', 'birch'], ['oak', 'oak', 'pine', 'pine', 'pine'], ['willow', 'willow', 'willow', 'willow', 'ash'], ['hazel', 'hazel', 'hazel', 'hazel', 'hazel'], ['ash', 'ash', 'ash', 'oak', 'oak']];
const OUT_OF = /^It came out of\b[^.]*\.?$/i, REED_NOTE = 'Long, straight and hollow, and they weigh very little. There is a ring round each one every so often.';
// two things were tied up out of the same ten sticks before it was written down which they were. Taking what is left from what there was says which
const BEFORE = [['two sticks lashed in a cross with vine', ['willow', 'hazel'], 1798052536449], ['lashed stick tangle', ['pine', 'birch', 'hazel'], 0]];
const told = (i) => {
  const b = i && !i.woods && BEFORE.find(([n, , at]) => n === i.name && (at ? i.at === at : i.wood === 'pine')); if (b) return { ...i, woods: b[1] };
  if (!i || !i.src || i.src.by !== 'apart') return i; const plain = !i.note || OUT_OF.test(i.note); // where it came from is kept in src, and has been read from the words by now
  if (/^some sticks and twigs$/i.test(i.name || '') && !i.woods && !i.n) { const w = LOTS[(Number(String(i.id).replace(/\D/g, '')) || 0) % LOTS.length], same = new Set(w).size === 1; return { ...i, n: w.length, woods: w, loose: true, ...(plain ? { note: same ? `${WORDS[w.length][0].toUpperCase()}${WORDS[w.length].slice(1)} of them, all alike: ${LOOK[w[0]]}.` : mixNote(w), base: undefined } : {}) }; }
  return /^a bundle of reeds$/i.test(i.name || '') && plain ? { ...i, note: REED_NOTE } : i;
};
export function tellApart(m) {
  const W = m.workshop, all = [...(m.pack || []), ...(m.out || []), ...((W && W.items) || [])]; if (all.every((i) => told(i) === i)) return m;
  return { ...m, pack: (m.pack || []).map(told), ...(m.out ? { out: m.out.map(told) } : {}), ...(W ? { workshop: { ...W, items: W.items.map(told) } } : {}) };
}
// which kind each of them is, where that is known
export const kindsOf = (i, n) => { const w = woodsOf(i) || (TREES[i.wood] ? Array(n).fill(i.wood) : null); return w && w.length >= n && w.every((k) => TREES[k]) ? { kinds: w.slice(0, n) } : {}; };
export const woodColors = (i, n) => { const w = woodsOf(i); return Array.from({ length: n }, (_, k) => (w && w[k % w.length] && TREES[w[k % w.length]] ? TREES[w[k % w.length]][2] : i.wood && TREES[i.wood] ? TREES[i.wood][2] : ['#94744c', '#7f6243', '#a08057', '#6d5440'][k % 4])); };
