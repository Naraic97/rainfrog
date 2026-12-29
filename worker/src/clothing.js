// A garment is not warmth until it is actually worn. Its material and dampness
// decide how much it helps; clothing in storage is just another possession.
import { wetOf } from './weathering.js';
import { isHat, isWorn } from './hat.js';
const name = i => String(i?.name || '');
const head = i => name(i).replace(/^.*?\b(?:pair|couple|set) of\s+/i, '').split(/\s+(?:with|of|made|from|for|and|that|in)\b/i)[0].trim();
export function slot(i) {
  if (!i || i.gone || (i.marks || []).includes('rotten')) return null;
  if (isHat(i)) return 'head';
  const n = head(i);
  if (/\b(cloak|cape|blanket|wrap|coat|shawl|jacket|jerkin|tunic|vest|poncho|robe)$/i.test(n)) return 'body';
  if (i.sewn?.as === 'mitt' || /\b(mittens?|mitts?|gloves?)$/i.test(n)) return 'hands';
  if (/\b(hat|hood|cap|scarf)$/i.test(n)) return 'head';
  if (/\b(boots?|shoes?|socks?|leggings)$/i.test(n)) return 'feet';
  return null;
}
export const worn = i => !!slot(i) && (isHat(i) ? isWorn(i) : i.wearing === true);
const counts = i => /\b(pair|couple|set)\b/i.test(name(i)) || /s$/i.test(head(i)) ? 2 : 1;
export function properties(i) {
  const s = slot(i), n = name(i), material = /\b(fur|wool\w*|felt|down|pelt|sheepskin|moss)\b/i.test(n) ? [1, .35] :
    /\b(leather|hide|skin|bark)\b/i.test(n) ? [.8, .85] : /\b(grass|reed|rush|leaf|leaves|straw)\b/i.test(n) ? [.35, .45] : [.55, .45];
  const coverage = s === 'body' ? 3.5 : s === 'hands' || s === 'feet' ? .8 * counts(i) : .9;
  const wear = Math.max(0, Math.min(1, i.sewn?.wears ?? 1)), dry = Math.max(0, 1 - wetOf(i) / 75);
  return { heat: coverage * material[0] * wear * dry, wind: material[1] * wear * dry * (s === 'body' ? .55 : .12) };
}
export function protection(m) {
  const p = (m.pack || []).filter(worn), heat = {}, wind = {};
  for (const i of p) {
    const s = slot(i), x = properties(i);
    // One body wrap, two hands/feet, one head covering. No stacking cloaks.
    heat[s] = s === 'hands' || s === 'feet' ? Math.min(1.6, (heat[s] || 0) + x.heat) : Math.max(heat[s] || 0, x.heat);
    wind[s] = Math.max(wind[s] || 0, x.wind);
  }
  return { body: heat.body || 0, bits: (heat.hands || 0) + (heat.head || 0) + (heat.feet || 0), wind: Math.min(.75, Object.values(wind).reduce((a,b) => a+b, 0)) };
}
const ON = /\b(?:wear\w*|don|put\s+on|put[^.;]{0,45}\bon\b|pull[^.;]{0,45}\bon\b|wrap[^.;]{0,45}\b(?:around|round)\b)\b/i;
const OFF = /\b(?:take\s+off|take[^.;]{0,45}\boff\b|remove|pull[^.;]{0,45}\boff\b)\b/i;
const NOT = /\b(?:not|never|without|if|whether|might|could|maybe|instead|cut|sew|mend|make|repair|shelf|ledge|floor|ground)\b/i;
export function action(s) { return NOT.test(s) ? null : OFF.test(s) ? false : ON.test(s) ? true : null; }
export function work(m, req, items) {
  if (items.length !== 1 || (req.on || []).length) return null;
  const i = items[0], s = slot(i), on = action(String(req.intent || ''));
  if (!s || isHat(i) || on === null || !(m.pack || []).some(p => p.id === i.id)) return null;
  const others = (m.pack || []).filter(p => p.id !== i.id && slot(p) === s && worn(p));
  const edit = { [i.id]: { wearing: on } };
  if (on && (s === 'body' || s === 'head' || others.reduce((n,p) => n+counts(p), counts(i)) > 2)) {
    for (const p of others) if (!isHat(p)) edit[p.id] = { wearing: false };
  }
  return { used: [], made: [], edit, got: worn(i) !== on, fact: on ?
    `He put ${name(i)} on. ${wetOf(i) >= 45 ? 'It felt damp and did little to keep the cold off.' : 'It lay against him, and took a little of the cold air off him.'}` : `He took ${name(i)} off and held it in his hands.` };
}
export function step(m) {
  const clear = l => (l || []).some(i => i.wearing) ? l.map(i => i.wearing ? {...i, wearing:false} : i) : l;
  const out = clear(m.out), items = m.workshop && clear(m.workshop.items);
  return out === m.out && (!m.workshop || items === m.workshop.items) ? m : {...m, out, ...(m.workshop ? {workshop:{...m.workshop,items}} : {})};
}
export function lines(m) {
  const clothes = (m.pack || []).filter(i=>slot(i) && !isHat(i));
  return clothes.length ? ['Clothes in your pack: ' + clothes.map(i => `[${i.id}] ${name(i)} (${worn(i) ? 'being worn' : 'not on you'}${worn(i) && wetOf(i)>=45 ? ', damp' : ''})`).join('; ') + '. To put a garment on or take it off, use TRY with its item id. Carrying it does not keep you warm.'] : [];
}

export function wearing(r,m,now) {
  const req=r.try, i=req && req.ids?.length===1 && !(req.on||[]).length && (m.pack||[]).find(p=>p.id===req.ids[0]);
  if(!i || (r.tries||[]).length>1) return {r,m};
  const x=work(m,req,[i]); if(!x) return {r,m};
  return {r:{...r,try:null,tries:[]},m:{...m,pack:m.pack.map(p=>x.edit[p.id]?{...p,...x.edit[p.id]}:p),events:[...(m.events||[]),{t:now,kind:'make',label:`${action(req.intent)?'put on':'took off'} ${name(i)}`,text:x.fact,ids:[i.id]}].slice(-400)}};
}
