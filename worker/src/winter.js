// Winter preparation is made out of real possessions, not a new need meter.
// Only known, owned supplies count; a reserve never generates food or fuel.
import * as life from '../../docs/life.js';
import { wetOf } from './weathering.js';
import { fuelOf, tinderOf } from './fire.js';
import { isFood, worth } from './larder.js';
const H = 3600000, good = i => i && !i.gone && !i.wild && !(i.marks || []).includes('rotten');
const materials = i => good(i) && !i.dear && !i.asm && !i.sewn && !i.wv && !i.wearing && !i.ember && !/\b(?:bow|drill|peg|spindle|handle|tool|book|cord|net|trap|drum|cloth|blanket|wrap|cloak|mitten|hat|seed|food)\b/i.test(i.name || '');
const food = i => good(i) && isFood(i) && !i.fungus && !/\b(?:seed|pip|nut|acorn|berry|berries|plant|root|bulb|mushroom|fungus|yew|bait)\b/i.test(i.name || '') && (i.cooked || /\b(?:beetles?|worms?|grubs?|slugs?|fish|shrimps?|crayfish|crabs?)\b/i.test(i.name || ''));
const edible = i => food(i) && !i.cold;
const groups = m => [
  ['with you', m.pack || []],
  ['in the burrow', (m.out || []).filter(i=>i.place==='burrow')],
  ['at the workshop', [...((m.workshop || {}).items || []), ...(m.out || []).filter(i=>i.place==='workshop')]]
];
export function reserves(m) {
  return groups(m).map(([where, items]) => {
    const own = items.filter(good), contents = own.flatMap(i => (i.holds || []).filter(good)), all = [...own.filter(i=>!i.holds), ...contents];
    const fuel = all.filter(i => materials(i) && wetOf(i)<45 && fuelOf(i)>=.2), tinder = all.filter(i=>materials(i) && tinderOf(i)>=.3);
    return {where, fuel:fuel.length, tinder:tinder.length, food:all.filter(edible).length, frozen:all.filter(i=>food(i)&&i.cold).length};
  });
}
export function lines(sim,m,now) {
  const w=sim.weather || {}; if (!(w.tempC < 9 || ['snow','storm'].includes(w.kind))) return [];
  const r=reserves(m), has=r.some(x=>x.fuel || x.tinder || x.food || x.frozen);
  const text=r.filter(x=>x.fuel || x.tinder || x.food || x.frozen).map(x=>`${x.where}: ${x.fuel} dry fuel lot(s), ${x.tinder} tinder lot(s), ${x.food} edible food lot(s)${x.frozen ? ', '+x.frozen+' frozen food lot(s)' : ''}`);
  const p=life.pose(sim,now), some=m.winter || {};
  const out=[has ? 'Your own reserves (separate lots, not items still in the woods): '+text.join('; ')+'.' : 'You have no known reserve of dry fuel, tinder or edible food stored with you, in the burrow or at the workshop.'];
  if (some.calmAt && now-some.calmAt<45*60000 && !['snow','storm','rain','drizzle'].includes(w.kind) && Number(w.windKmh)<14) out.push('The wind and falling wet have eased since the last spell. There is no telling how long it will last.');
  if (life.inHome(p) && !p.sleeping && !['work','walk','swim'].includes(p.mode) && (m.warm||0)>=life.SHIVERS) out.push('Your hands are free to work on small things already here while other things dry elsewhere.');
  return out;
}
// Eating a known, edible reserve is an ordinary response to hunger. Do not
// take future crops, unknown fungi, rotten/frozen food, or anybody else's things.
export function reserveStep(sim,m,now) {
  const w=sim.weather||{}, bad=['snow','storm','rain','drizzle'].includes(w.kind) || (Number(w.windKmh)||0)>=18;
  const was=m.winter||{}, winter=bad!==was.bad ? {...was,bad,...(!bad&&was.bad ? {calmAt:now} : {})} : was;
  let o=winter===was ? m : {...m,winter};
  const p=life.pose(sim,now);
  if (!(sim.needs?.belly < 30) || p.sleeping || !life.inHome(p) || life.inMouth(p) || p.mode==='walk' || p.mode==='swim' || p.mode==='work' || m.pendingTry || now-(m.reserveAteAt||0)<20*60000) return {sim,m:o};
  for (const key of ['pack','out']) {
    const list=o[key]||[];
    const i=list.find(i=>good(i) && (key==='pack'||i.place==='burrow') && (edible(i) || (i.holds||[]).some(edible)));
    if (!i) continue;
    const f=i.holds ? i.holds.find(edible) : i;
    const left=i.holds?.filter(x=>x!==f);
    o={...o,[key]:list.flatMap(x=>x!==i?[x]:i.holds?[{...i,holds:left}]:[]),reserveAteAt:now,
      meals:[...(o.meals||[]),{at:now,place:f.name}].slice(-14),
      events:[...(o.events||[]),{t:now,kind:'snack',label:`ate ${f.name} from his own reserve`,text:'He had food put by and did not need to go out to look for it.'}].slice(-400)};
    return {sim:{...sim,needs:{...sim.needs,belly:Math.min(100,sim.needs.belly+worth(f))}},m:o};
  }
  return {sim,m:o};
}

export function talkEvidence(m,now){
  const events=(m.events||[]).filter(e=>now-e.t<2*24*H && ['make','feeling','snack','weather'].includes(e.kind) && /\b(?:lining|lined|roof|cloak|mittens?|insulat\w*|snow|reserve|bedding|dry fuel)\b/i.test(`${e.label} ${e.text||''}`));
  return events.slice(-3).map(e=>[e.label,e.text].filter(Boolean).join(': ').slice(0,220));
}
