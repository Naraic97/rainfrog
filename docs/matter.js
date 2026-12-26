// What a thing is really made of, as far as knocking it on something else goes. Both the island (worker/src/fire.js) and the page (workfx.js) ask here, so that
// what he is told and what is seen are the same. A spark is a crumb of iron, torn off by something hard, that burns in the air. So it takes two: something with iron
// in it that burns so (the brassy cubes, steel), and something hard enough to tear it. Two hard glassy stones only glint where they meet, cold. Nothing else gives any.
// hard: about where it stands on the scale from chalk (1) to quartz (7). iron: how well its crumbs burn, 0 to 1
const M = (id, kind, hard, iron = 0) => ({ id, kind, hard, iron });
const TABLE = [
  [/\b(?:book|scroll|letter)\b/i, M('soft', 'soft', 1)],
  [/\b(?:wood\w*|oak|ash|birch|pine|willow|hazel|yew) (?:shavings?|curls|dust|splinters)\b|\b(?:shavings?|tinder|fluff|down|moss|grass|straw|hay|lichen|saw ?dust|fibres?|feathers?|leaf|leaves|petals?|flowers?|wool|fur|cotton|felt\w*|amadou|touchwood|dust|powder|sand|ash(?:es)?(?! (?:sticks?|twigs?|branch\w*|logs?|wood|poles?|rods?|trees?|bark|leng))|soot|seeds?)\b/i, M('loose', 'loose', 0.5)],
  [/\b(?:hoof|fungus|mushrooms?|conk|bracket)\b/i, M('fungus', 'soft', 1.5)],
  [/\bflint(?:s|y)?\b|\bchert\b/i, M('flint', 'glint', 7)],
  [/\bpyrites?\b|\bmarcasite\b|\bfool'?s gold\b|\bbrassy\b|\bbrass-coloured\b|\b(?:gold|yellow|bright)\w*(?:[ -]\w+)? cubes?\b|^(?:\W*(?:a|an|the|some|small|heavy|two|three|few|of)\b)*\W*cubes?$/i, M('pyrite', 'iron', 6.3, 1)],
  [/\bsteel\b/i, M('steel', 'iron', 6.5, 1)],
  [/\b(?:rust\w*|ochre|red earth|iron ore|spongy|ore)\b/i, M('ore', 'soft', 3)],
  [/\biron\b|\bdark metal\b|\bmetal blade\b/i, M('iron', 'iron', 4.5, 0.4)],
  [/\b(?:copper|bronze|brass|tin|gold|silver|metal|lead)\b/i, M('metal', 'metal', 3)],
  [/\bquartz(?:ite)?\b|\bjasper\b|\bagate\b|\bgranite\b/i, M('quartz', 'glint', 7)],
  [/\bobsidian\b|\bblack glass\b|\bvolcanic glass\b|\bglass\w*\b/i, M('glass', 'glass', 5.5)],
  [/\b(?:shells?|bones?|antlers?|horns?|teeth|tooth|claws?|amber|resin|pitch|charcoal|coal)\b/i, M('bone', 'brittle', 3)],
  [/\b(?:chalk|slate|limestone|pumice|sandstone|sulphur|crystals?|salt|clay|mud|pots?|cups?|bowls?|bricks?|tiles?|soft (?:\w+ )?stones?)\b/i, M('softstone', 'crumbly', 3)],
  [/\b(?:sticks?|twigs?|branch\w*|logs?|wood\w*|deadwood|driftwood|rods?|poles?|planks?|boards?|stump|trunk|roots?|bark|cones?|reeds?|stems?|stalks?|vines?|nuts?|acorns?)\b/i, M('wood', 'soft', 2)],
  [/\b(?:leather|hide|rawhide|skins?|cord|string|rope|ribbon|cloth|paper|berr\w+|roots?|wax|fat)\b/i, M('soft', 'soft', 1)],
  [/\b(?:stones?|rocks?|pebbles?|cobbles?|boulders?|hammerstone)\b/i, M('stone', 'glint', 6.5)],
];
const VAGUE = /^\W*(?:(?:a|an|the|some|my|his|pinch|handful|heap|of|small|big|sharp|flat|thin|short|long|round|broken|few|two|three|little)\b\W*)*(?:flakes?|blades?|chips?|lumps?|pieces?|slivers?|points?|kni(?:fe|ves)|scrapers?|axes?|adzes?|chisels?|tools?|things?)\b/i;
// what it is, from its name, and from its note only when the name does not say. Null: no telling
export function matterOf(i) {
  const name = String((i && i.name) || i || ''); if (i && i.fungus && !/\b(?:felt|shavings?|soft|beaten|scraped)\b/i.test(name)) return M('fungus', 'soft', 1.5);
  const f = (s) => (TABLE.find(([re]) => re.test(s)) || [null, null])[1], own = f(name.replace(/\b(?:with|on|in|from|tied to|wrapped in|set in) .*$/i, '')) || f(name); if (own) return own;
  return i && i.note && VAGUE.test(name) ? f(String(i.note)) : null;
}
// the page shows what he did to whoever watches, so what is written down in his own words ("into my pack") is said of him there. What is in quotes stays as it was said
export const ofHim = (s) => String(s || '').split(/(“[^”]*”)/).map((t) => (t[0] === '“' ? t : t.replace(/\bI am\b/g, 'he is').replace(/\bI'm\b/g, 'he is').replace(/\bI do\b/g, 'he does').replace(/\bI have\b/g, 'he has').replace(/\bI(?=(?:'ll)? )/g, 'he').replace(/\bmyself\b/g, 'himself').replace(/\bmy\b/g, 'his').replace(/\bmine\b/g, 'his').replace(/\bme\b/g, 'him'))).join('');
// a tool that he only has the idea of is not spoken of as if it were in his hands. owned: the names of everything he has
const TOOL = /\b(?:the|my|a|an|his) ((?:bow|hand|fire)[ -]?drill|bow|axe|spade)\b/i, MAKES = /\b(?:mak(?:e|ing)|build\w*|tie|tying|bend\w*|carv\w*|turn\w* .* into|like|copy|copying|idea of|none (?:made|yet))\b/i;
export function honest(intent, owned) {
  const s = String(intent || ''), t = s.match(TOOL); if (!t || MAKES.test(s)) return s; const last = t[1].toLowerCase().split(/[ -]/).at(-1), has = (owned || []).some((n) => new RegExp(`\\b${last === 'drill' ? '(?:drill|bow)' : last}\\b`, 'i').test(n || '')); if (has) return s;
  const an = /^[aeiou]/i.test(t[1]) ? 'an' : 'a', lead = s.slice(0, t.index), rest = s.slice(t.index + t[0].length);
  if (!/^\W*(?:to )?(?:(?:try(?:ing)?|us(?:e|ing))\s+)?$/i.test(lead)) return `${lead}${an} ${t[1]} (there is none made yet)${rest}`;
  if (/^\s*[:;,(-]/.test(rest) && PUT_TOGETHER.test(rest)) return `to make ${an} ${t[1]}${rest}`; // he says what he means to put it together from
  return `to copy ${an} ${t[1]} without having one${/^\s*[:;,.]/.test(rest) || !rest.trim() ? rest : `,${rest}`}`;
}
const PUT_TOGETHER = /\b(?:bent|bend\w*|tied|tying|strung|string|cord|ribbon|vine|looped|wound|joined|fixed)\b/i;
// the names of everything he has, on him or put by
export const hisNames = (L) => [...((L || {}).pack || []), ...((((L || {}).workshop || {}).items) || []), ...((L || {}).out || []), ...((L || {}).creations || [])].map((i) => i.name);
// what he plans, told to whoever watches: a tool that he has only thought of is not in his lap
export function planned(text, owned) {
  const s = String(text || ''), t = s.match(TOOL); if (!t || MAKES.test(s) || honest(s, owned) === s) return s; const an = /^[aeiou]/i.test(t[1]) ? 'an' : 'a';
  return s.replace(t[0], /bow|drill/i.test(t[1]) ? `the makings of ${an} ${t[1]}` : `${an} ${t[1]} he has not made yet`);
}
// what stands over a try in his diary: only what he meant to do, in few words. What came of it is told apart from this
const VERBS = /^(?=(?:strike|spin|rub|press|cut|scrape|tie|hit|knock|put|lay|make|copy|lean|use|turn|twist|push|pull|bend|hold|drop|set|split|dig|wind|wrap)\b)/i;
export function aim(label) {
  const l = String(label || ''); if (!/^tried\s/i.test(l)) return l;
  let s = l.replace(/^tried\s+/i, '').replace(/^(?:at|by|in|on) [^,]{3,40}, (?=I(?:'ll| will)\b)/i, '').replace(/^(?:I(?:'ll| will| want to| mean to| am going to)|let me)\s+/i, 'to ').replace(VERBS, 'to ');
  s = s.replace(/[,;]?\s+(?:and )?(?:to see|see|watch|watching|so that I|so I|because)\b[^]*$/i, (x, at) => (at > 20 ? '' : x)).replace(/[.\s]+$/, '');
  if (s.length > 100) { const cut = [...s.slice(0, 101).matchAll(/[,;](?= )/g)].map((x) => x.index).filter((i) => i > 40).at(-1); if (cut) s = s.slice(0, cut); }
  return `tried ${s.replace(/[,;:\s]+$/, '')}`;
}
// what a line in his diary is called: something is only made when there is something to show for it
export function deedLabel(text) {
  const t = String(text || ''); if (/^tried\b/i.test(t)) return /\bNow holding: /.test(t) ? 'made' : 'tried';
  if (/^(?:took|set|put|picked up|left|fetched|carried|laid|brought|moved)\b/i.test(t) && !/^took apart\b/i.test(t)) return 'carried';
  return /^(?:named|chased|caught|ate|found|watched|went|looked|listened|read|smelled|noticed|played)\b/i.test(t) ? 'did' : 'made';
}
// what comes of knocking one on the other: hot (burning crumbs of iron), glint (a cold flicker of the stone itself) or none
export function sparksOf(a, b) {
  if (!a || !b) return { kind: 'none', heat: 0 };
  const iron = Math.max(a.iron, b.iron), other = a.iron >= b.iron ? b : a, of = a.iron >= b.iron ? a : b;
  if (iron > 0 && other.kind !== 'glass' && other.hard >= Math.min(6.3, of.hard)) return { kind: 'hot', heat: iron };
  return a.kind === 'glint' && b.kind === 'glint' ? { kind: 'glint', heat: 0 } : { kind: 'none', heat: 0 };
}
const many = (i) => i.n > 1 || i.chips > 1 || /\b(?:two|three|some|few|handful|pinch|bundle|chips|flints|flakes|cubes|stones|pebbles)\b/i.test(i.name || '');
const nouns = (n) => (String(n || '').toLowerCase().match(/[a-z]+/g) || []).filter((w) => w.length > 3 && !/^(?:some|hard|soft|grey|sharp|small|big|flat|thin|smooth|round|with|from|piece|pinch|lump|short|long|heavy|pieces|brown|white|black|yellow)$/.test(w)).map((w) => w.replace(/s$/, ''));
const LANDS = /\b(?:over|above|onto|into|under|beside|beneath|near|next to|so that|to see|to make|until|and (?:see|watch|catch|hold)|with the \w+(?: \w+)? (?:laid|held|gathered|set|under|beneath|close))\b/i;
// which two are knocked together, out of all that he has in front of him. What only lies there to catch a spark is not one of them, unless there is nothing else
export function struckPair(items, intent) {
  const L = (items || []).map((i) => ({ i, m: matterOf(i) })).filter((x) => x.m), s = String(intent || ''), said = (x, t) => nouns(x.i.name).some((w) => new RegExp(`\\b${w}`, 'i').test(t));
  const cut = s.match(/^(.*?)\b(?:against|across|with|together with|off|on)\b(.*)$/i);
  if (cut) { const right = cut[2].split(LANDS)[0].split(',')[0], a = L.find((x) => x.m.kind !== 'loose' && said(x, cut[1])), b = L.find((x) => x !== a && x.m.kind !== 'loose' && said(x, right)); if (a && b) return [a, b]; }
  const hard = L.filter((x) => x.m.kind !== 'loose'); let best = null; const worth = (p) => { const r = sparksOf(p[0].m, p[1].m); return r.kind === 'hot' ? 2 + r.heat : r.kind === 'glint' ? 1 : 0; };
  hard.forEach((a, k) => { for (const b of hard.slice(k + 1)) if (!best || worth([a, b]) > worth(best)) best = [a, b]; });
  if (best) return best; if (!hard.length) return null;
  if (many(hard[0].i) || /\b(?:together|each other|one another)\b/i.test(s)) return [hard[0], hard[0]];
  const loose = L.find((x) => x.m.kind === 'loose'); return loose ? [hard[0], loose] : null;
}
