// How big a piece of flint is now. Every blow and every cut takes a little stone away, and it never comes back: this one place says how much is left,
// and the drawing, the words on the card, what he sees when he looks at it and how long it still lasts all go by it. No state and nothing told to him beyond what he can see.
// Sizes are lengths, with a whole lump fresh out of the chalk as 1.
export const STRIKES = 5; // a lump gives out after this many
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = (v) => Math.round(v * 100) / 100;
const nm = (i) => String((i && i.name) || ''), GLASSY = 'flint|obsidian|chert|quartz|stone|slate';
const ON_WOOD = /\b(handle\w*|haft\w*|spears?|harpoons?|arrows?(?!\s*heads?\b)|tipped|sticks?|bow|shaft|axe|adze|hammer|with|lashed|bound|tied)\b/i;
const BIT = new RegExp(`\\b(?:${GLASSY})\\b.*\\b(?:flakes?|blades?|slivers?|splinters?)\\b|\\b(?:flakes?|blades?|slivers?|splinters?) of (?:\\w+ )?(?:${GLASSY})\\b|^(?:an? )?(?:(?:small|sharp|blunt|thin|crude) )*flake$`, 'i');
const TOOL = /\b(?:flint|obsidian|chert)\b.*\b(?:knife|scraper|point|edge|arrow ?heads?)\b/i, CHIPS = /\b(?:flint|obsidian) chips?\b|\bchips? of (?:flint|obsidian)\b/i;
export const isFlint = (p) => /\bflint\b/i.test(nm(p)) && !/flake|blade|edge|knife|scraper|splinter|sliver|chips?\b|tip(?:ped)?\b|point|spear|arrow|axe|\bwith\b/i.test(nm(p));
export const isChips = (i) => CHIPS.test(nm(i)) && !ON_WOOD.test(nm(i));
export const isTool = (i) => TOOL.test(nm(i)) && !ON_WOOD.test(nm(i));
export const isPiece = (i) => !isChips(i) && !ON_WOOD.test(nm(i)) && (BIT.test(nm(i)) || isTool(i));

// ---------- a lump ----------
// blows struck off it, with rough use as a tool counting for a quarter of one
export const spentOf = (i) => (i.strikes || 0) + Math.floor((i.worn || 0) / 4);
const lumpSize = (i) => r2(1 - 0.14 * clamp(spentOf(i), 0, STRIKES));
// ---------- what comes off it ----------
const WHOLE = 0.5; // a flake off a whole lump
export const flakeFrom = (lump) => r2(WHOLE * lumpSize(lump));
export const isSmall = (cut) => cut < 0.32;
export const cutOf = (i) => (Number.isFinite(i.cut) ? i.cut : /\b(small|tiny|little)\b/i.test(`${nm(i)} ${(i.traits || []).includes('small') ? 'small' : ''}`) ? 0.36 : WHOLE);
// how many uses are in it when it is new: a small one is soon gone
export const usesOf = (i) => (isTool(i) ? 12 : Math.max(4, Math.round((10 * cutOf(i)) / WHOLE)));
const SHRINK = 0.6;
export const wearOf = (i) => clamp(Math.max((i.worn || 0) / usesOf(i), Number.isFinite(i.edge) ? (1 - i.edge) * 0.8 : 0), 0, 1);
// the stone on the end of a stick: it chips a little with every knock. `cut` is the size it was when it was put there
const most = (t) => (t.small ? 3 : 6), tipWear = (t) => clamp(1 - t.edge / most(t), 0, 1);
export const tipCut = (t) => (Number.isFinite(t.cut) ? t.cut : t.small ? 0.2 : WHOLE);
export const tipFrom = (point) => (isChips(point) ? { cut: 0.14, small: true, edge: 3 } : (() => { const cut = cutOf(point), small = isSmall(cut) || /\b(small|tiny|heads?)\b/i.test(nm(point)); return { cut, small, edge: Math.max(1, Math.round((small ? 3 : 6) * (1 - wearOf(point)))) }; })());
// the stone by itself again, no bigger and no fresher than it was on the stick
export function offStick(t) {
  const cut = tipCut(t), n = usesOf({ cut, name: 'a flint flake' }), worn = Math.min(n - 1, Math.round(tipWear(t) * n)), dull = t.edge <= 0;
  return { name: `a ${isSmall(cut) ? 'small ' : ''}${dull ? 'blunt' : 'sharp'} flint flake`, note: dull ? 'struck off a piece of flint. Its edge is chipped away and round now' : 'struck off a piece of flint. It has a thin, sharp edge', traits: dull ? ['hard', 'brittle', 'blunt'] : ['sharp', 'hard', 'brittle'], wet: 5, cut, ...(worn ? { worn } : {}) };
}
// ---------- the little heap of chips ----------
export const chipHeap = (n) => ({ chips: n, name: n > 1 ? 'a few flint chips' : 'a thin flint chip', note: `${n} thin chip${n > 1 ? 's' : ''} knocked off flint. Too small to hold as a blade, but ${n > 1 ? 'each' : 'it'} has an edge` });

// how long it is now against a whole lump, or null if it is no loose flint
export const sizeOf = (i) => (!i || i.tip || i.asm ? null : isChips(i) ? r2(clamp(0.14 + 0.05 * ((i.chips || 2) - 1), 0.14, 0.5)) : isPiece(i) ? r2(cutOf(i) * (1 - SHRINK * wearOf(i))) : isFlint(i) ? lumpSize(i) : null);
// how much of the stone is left, if it is set in something
const setLeft = (i) => (i && i.tip ? 1 - SHRINK * tipWear(i.tip) : i && Number.isFinite(i.edge) && /\b(?:flint|obsidian|stone)\b/i.test(nm(i)) && ON_WOOD.test(nm(i)) ? 1 - 0.35 * clamp(1 - i.edge, 0, 1) - 0.08 * (i.honed || 0) : null);
const SAID = [[0.9, ''], [0.74, 'a little smaller than it was'], [0.6, 'a good deal smaller than it was'], [0, 'worn down to a small bit of what it was']];
const said = (k) => SAID.find(([a]) => k >= a)[1];
// what anybody can see of its size, to put after how wet or dry it is
export function sizeSaid(i) {
  if (!i || i.asm) return ''; const on = setLeft(i); if (on !== null) { const s = said(on); return s ? `, and the stone on it is ${s}` : ''; }
  if (isChips(i)) return ''; const now = sizeOf(i); if (now === null) return '';
  const s = said(isPiece(i) ? now / cutOf(i) : now); return s && !String(i.note || '').includes(s) ? `, and ${s}` : '';
}
// what the page needs to draw it that size: `big` for a loose piece, and the stone parts made smaller where it is set in something
export function sized(i, model = i && i.model) {
  const big = sizeOf(i), on = setLeft(i);
  if (big !== null) return { ...(model || { v: 3, parts: [] }), big, ...(isChips(i) ? { n: clamp(i.chips || 2, 1, 9) } : {}) };
  const worn = on ?? 1, cut = i && i.tip ? clamp(tipCut(i.tip) / WHOLE, 0.4, 1) : 1; if (worn * cut >= 1 || !model || !(model.parts || []).some((p) => p.shape === 'chip')) return model;
  // it wears back from its point: the end that is bound stays where it is
  return { ...model, parts: model.parts.map((p) => { if (p.shape !== 'chip') return p; const k = r2(worn * (p.size[0] > 0.15 ? cut : 1)); return { ...p, size: [r3(p.size[0] * k), p.size[1], r3(p.size[2] * (0.4 + 0.6 * k))], pos: (p.rot || []).some((a) => Math.abs(a) > 0.05) ? p.pos : [r3(p.pos[0] - (p.size[0] * (1 - k)) / 2), p.pos[1], p.pos[2]] }; }) };
}
const r3 = (v) => Math.round(v * 1000) / 1000;
