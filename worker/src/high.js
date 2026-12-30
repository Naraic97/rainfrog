// Cannabis and hemp. The seed is a plant like any other. Grown, it gives two things: tough fibre from the stalks and flowers.
// If he ever works out that dried flowers burn, and burns them at a fire of his own and breathes the smoke, his head goes strange
// for a few hours: giggly, then ravenous, then a little uneasy, then dozy. Nobody tells him what it is. He decides if he likes it.
export const HEMP_RE = /\b(hemp|cannabis|marijuana|weed)\b/i;
export const GROW_MS = 2 * 24 * 3600_000, REGROW_MS = 24 * 3600_000, HEMP_RIPE_H = 36; // hours of good growing, as in crops.js. The two times are only for plants from before it was counted
export const HIGH_MS = 3 * 3600_000;

export const isHempPlant = (c) => c && c.kind === 'plant' && (c.species === 'hemp' || HEMP_RE.test(c.name || ''));
export const matureHemp = (creations, now) => (creations || []).find((c) => isHempPlant(c) && !c.dud && (Number.isFinite(c.grown) ? c.grown >= HEMP_RIPE_H : now - (c.madeAt || now) >= GROW_MS && now - (c.cutAt || 0) >= REGROW_MS) && c.cond !== 'dead' && c.cond !== 'wilting');
export const isFlowers = (p) => HEMP_RE.test(p.name || '') && /\b(flowers?|buds?|leaf|leaves)\b/i.test(p.name || '');
export const isDriedFlowers = (p) => isFlowers(p) && (/\b(dried|dry|cured)\b/i.test(p.name || '') || (p.wet !== undefined ? p.wet < 22 : /\b(dried|cured)\b/i.test(p.note || '')));
export const hasFire = (creations) => (creations || []).some((c) => /\b(hearth|fire[- ]?pit|firepit|campfire|bonfire|fireplace|fire ring)\b/i.test(`${c.name || ''} ${c.desc || ''}`));

// what he gets from cutting his own plant: stalks (fibre) and fresh flowers
export function harvest(m, now) {
  const plant = matureHemp(m.creations, now);
  if (!plant) return null;
  let packNext = m.packNext || 1;
  const items = [
    { id: `p${packNext++}`, name: 'hemp stalks', note: `cut from the ${plant.name || 'plant'} you grew: long, green, and stringy when you pull them`, at: now, uses: 0 },
    { id: `p${packNext++}`, name: 'cannabis flowers (fresh)', note: `from the ${plant.name || 'plant'} you grew: sticky green heads with a strong smell`, at: now, uses: 0 },
  ];
  return { plant, items, packNext };
}

const PHASES = [
  { from: 0, id: 'giggles', label: 'laughing at nothing: everything small seems very funny', slow: 0.85, line: 'Your head feels light and strange. Everything small seems very funny, and you keep wanting to laugh.', style: 'Your thoughts wander and get silly. You lose the end of a thought halfway through and find that funny too. Small things (a leaf, your own hand, a drip) are hilarious. Write short, loose, giggly thoughts that drift off topic. You cannot be bothered with big plans.', effect: { comfort: 10, curiosity: 6 } },
  { from: 40, id: 'munchies', label: 'ravenously hungry all at once', slow: 0.8, line: 'You are suddenly and enormously hungry, for anything at all.', style: 'All you can think about is food. Every thought circles back to your belly, to what you could eat and how much. You would eat anything. You are only half listening to everything else.', effect: { belly: -18 } },
  { from: 100, id: 'uneasy', label: 'sure that something in the grass is watching him', slow: 0.9, line: 'Every rustle seems to be watching you. You know it is probably nothing, but the feeling will not go.', style: 'You are suspicious of everything. Rustles, shadows, the quiet itself, and the way anyone looked at you seem to mean something. You second-guess what you just thought. You want to hide, or check behind you, or keep very still. You half know it is silly and cannot shake it.', effect: { comfort: -8 } },
  { from: 150, id: 'dozy', label: 'heavy-eyed and dozy as the strangeness thins out', slow: 0.55, line: 'You are heavy and slow and dozy, and the strangeness is thinning out.', style: 'Your thoughts are thick and slow. You keep losing the end of them. You cannot be bothered to do anything. You want to lie down where you are and let things drift. Write very short, sleepy thoughts.', effect: { comfort: 4 } },
];
export const phaseOf = (high, now) => { if (!high) return null; const min = (now - high.at) / 60_000; if (min >= HIGH_MS / 60_000) return null; let p = PHASES[0]; for (const x of PHASES) if (min >= x.from) p = x; return p; };

export const slowOf = (m, now) => { const p = phaseOf(m && m.high, now); return p ? p.slow : 1; };
export const foggy = (m, now) => !!phaseOf(m && m.high, now); // a foggy memory: he cannot recall much of what he did lately

export function begin(m, now, sim = {}) { const n=sim.needs||{}, uneasy=(m.nerves||{}).v>=40 || n.comfort<30 || n.social<25, tired=n.rest<35; return { ...m, high: { at: now, phase: null, way: uneasy?'uneasy':tired?'sleepy':'curious' }, highs: (m.highs || 0) + 1 }; }

// moves him through the phases; each phase gives its small push to his needs once. Returns the new mind, the needs and any events.
export function step(needs, m, now, keep = 80) {
  const h = m.high;
  if (!h) return { m, needs, events: [] };
  const p = phaseOf(h, now);
  if (!p) return { m: { ...m, high: null, events: [...m.events, { t: now, kind: 'make', label: 'the strangeness has gone and his head is his own again', text: null }].slice(-keep) }, needs, events: [] };
  if (h.phase === p.id) return { m, needs, events: [] };
  const n = { ...needs };
  for (const [k, v] of Object.entries(p.effect)) if (typeof n[k] === 'number') n[k] = Math.max(0, Math.min(100, n[k] + (h.way==='uneasy' && v>0 && k==='comfort' ? 0 : v))); if(p.id==='uneasy'&&h.way==='uneasy'&&Number.isFinite(n.comfort)) n.comfort=Math.max(0,n.comfort-5); if(p.id==='dozy'&&Number.isFinite(n.rest)) n.rest=Math.max(0,n.rest-(h.way==='sleepy'?8:4));
  return { m: { ...m, high: { ...h, phase: p.id }, events: [...m.events, { t: now, kind: 'make', label: p.label, text: null }].slice(-keep) }, needs: n, events: [] };
}

// what he is told about how he feels right now, and what he remembers of it
export function lines(m, now) {
  const out = [];
  const p = phaseOf(m.high, now);
  if (p) out.push(`Something is happening to your head (it began a while ago after you breathed smoke from a burning plant). ${p.line} How your thoughts go right now: ${p.style} ${m.high.way==='uneasy'?'Things that were bothering you earlier feel much larger. ':m.high.way==='sleepy'?'Your tiredness makes the feeling especially heavy. ':'Little sounds and textures catch your attention in unexpected ways. '}Your memory is foggy too: you cannot quite remember what you were doing a minute ago or what you meant to do next. This will pass. You decide whether you like it.`);
  else if ((m.highs || 0) > 0) out.push(`You have felt your head go strange from burning those dried flowers ${m.highs === 1 ? 'once' : m.highs + ' times'} before. What you made of it is yours to decide.`);
  return out;
}
