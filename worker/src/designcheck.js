// A new drawing is looked over before it is used. Each part says which part of the object it is, and what is not part of the object is taken off: the soil it stood on, a plant beside it,
// a creature sitting under it, drops, arrows, little pictures. If that was most of the drawing, it is thrown away and drawn again.
const STRAY = /\b(ground|soil|earth|dirt|mound|grass|moss|plant|sprout|seedling|stem|leaf|leaves|flower|tree|root|rain|raindrop|drops?|droplets?|drips?|water|puddle|ripple|splash|cloud|sun|frog|toad|hedgehog|snail|slug|bird|insect|bug|creature|animal|figure|person|paw|foot|sign|arrow|symbol|icon|text|letters?|picture|shadow|scene|scenery|backdrop|display|stand|pedestal|plinth|platform|floor|surface|table|crumbs?|debris|shavings?|scraps?|spare|loose|beside|nearby|background|smoke|steam|glow|sparkle)\b/i;
const words = (s) => new Set(String(s || '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2).map((w) => w.replace(/s$/, '')));
export const isStray = (is, name) => { const m = STRAY.exec(String(is || '')); if (!m) return false; const own = words(name); return !own.has(m[1].toLowerCase().replace(/s$/, '')) && !(/^lea(f|ves)$/i.test(m[1]) && (own.has('leaf') || own.has('leave'))); };
export function tidyDesign(text, name) {
  const raw = String(text || ''), a = raw.indexOf('{'), b = raw.lastIndexOf('}'); let j; try { j = JSON.parse(raw.slice(a, b + 1)); } catch { return raw; }
  if (!j || !Array.isArray(j.parts)) return raw; const keep = j.parts.filter((p) => p && !isStray(p.is, name));
  if (!keep.length || keep.length < j.parts.length * 0.6) return ''; // it drew a scene
  return JSON.stringify({ ...j, parts: keep });
}
