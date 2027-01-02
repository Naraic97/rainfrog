// Quill's real handcraft trials use the same material/outcome resolvers as the frog.
// His things are not the frog's pack. Only the actual selected components enter a trial.
import * as knap from './knap.js';
import * as cord from './cordage.js';
import * as stock from './stock.js';
import { spentOf, STRIKES } from './flint.js';
import { srcOf, cordOf } from './thread.js';
import { shown, partsShown } from './quilldoes.js';

const LIMIT = 12;
const CHIP = /\bflint chips?\b/i;
const FIBRE = [
  { re: /\bgrass\b/i, word: 'long grass', kind: 'reeds', where: 'open', stock: 'grass' },
  { re: /\b(?:reeds?|rushes)\b/i, word: 'reeds', kind: 'reeds', where: 'marsh', stock: 'reeds' },
  { re: /\bvines?\b/i, word: 'vine fibres', kind: 'reeds', where: 'grove', stock: 'vines' },
];
const rawFlint = t => knap.isFlint(t) && spentOf(t) < STRIKES;
const hammer = t => knap.isHammer(t) && !/\b(?:tipped|blade|axe|knife|scraper|point|spear|bound|tied)\b/i.test(t.name || '');
const fibre = t => cord.isFibre(t) && !/\b(?:seeds?|flowers?|basket|mat|cloth|woven|tied|bound|hat|roof|food|tea|sticks?|bows?|nets?|bags?|drums?|shelters?)\b/i.test(t.name || '') && (t.left === undefined || t.left > 0);
const named = (name, of) => {
  const words = String(name || '').toLowerCase().match(/[a-z]+/g) || [];
  const keys = words.filter(w => !['a','an','the','some','of','piece','length','bundle','long','small','dry','fresh','loose','twisted','fibres','fibers','fibre','fiber'].includes(w));
  return keys.some(w => w.length > 2 && new RegExp('\\b' + w.replace(/s$/, '') + 's?\\b','i').test(of));
};
// Narrow output/operation match; this cannot create arbitrary named tools or rope structures.
export function sharedWay(make) {
  const n = String(make?.name || '').trim(), h = String(make?.how || '');
  if (/^(?:an? )?(?:(?:small|sharp|thin|crude) )*(?:flint flake|flake of flint|flint chips?)$/i.test(n) && /\b(?:strike|strik\w+|knap\w*|chip\w*|hit\w*|knock\w*|tap\w*)\b/i.test(h)) return 'knap';
  if (/^(?:an? )?(?:length of )?(?:(?:twisted|plant|grass|reed|vine|nettle|hemp|flax|bark|fibre|fiber) )*(?:cord|cordage|string|twine)$/i.test(n) && /\b(?:twist\w*|roll\w*)\b/i.test(h)) return 'cord';
  return null;
}
const ref = t => t.id ? { thing: t.name, thingId: t.id, have: true } : { thing: t.name, thingAt: t.at ?? null, have: true };
const locate = (things, p) => {
  const found = things.map((t,i) => [t,i]).filter(([t]) => p.thingId ? t.id === p.thingId : t.name === p.thing && (t.at ?? null) === p.thingAt);
  return found.length === 1 ? found[0][1] : -1;
};
const held = (q, pred, of) => (q.things || []).find(t => pred(t) && named(t.name, of) && locate(q.things, ref(t)) >= 0);
const part = (q, pred, of, spec) => {
  const t = held(q, pred, of);
  return t ? { ...spec, ...ref(t) } : spec.where ? { ...spec, have: false } : null;
};
export function sharedPlan(q, make, now, give) {
  const shared = sharedWay(make), of = String(make.of || ''), parts = [];
  if (shared === 'knap') {
    if (!/\bflint\b/i.test(of) || !/\b(?:stones?|pebbles?|rocks?|cobbles?|hammerstones?)\b/i.test(of.replace(/\bflint (?:stones?|rocks?)\b/gi, 'flint'))) return null;
    parts.push(part(q,rawFlint,of,{ role:'flint', word:'a piece of flint', kind:'stones', where:'shore', stock:'flint' }));
    parts.push(part(q,hammer,of,{ role:'hammer', word:'a smooth rounded river stone', kind:'stones', where:'stream', stock:'stones', note:'worn round and smooth by running water' }));
  } else if (shared === 'cord') {
    const spec = FIBRE.find(s => s.re.test(of)), requested = srcOf({name:of});
    const {re,...place} = spec || {};
    parts.push(part(q,t=>fibre(t)&&(!requested||srcOf(t)===requested),of,{ role:'fibre', ...(spec ? place : { word:'plant fibre', kind:'reeds' }) }));
  } else return null;
  if (parts.some(p => !p)) return null;
  return { name:make.name, note:make.note || '', how:make.how || '', shared, way:shared === 'knap' ? 'chip' : 'tie', parts, at:now, misses:0, ...(give ? {give:true} : {}) };
}
const uid = (q, i = 1) => 'qcraft-' + ((q.craftNext || 0) + i);
export function sharedGather(m, q, now) {
  const M=q.making,p=M.parts.find(x=>!x.have), things=q.things || [];
  const sc={act:'fetch',parts:[{name:p.word,kind:p.kind}]};
  const none = came => { const misses=M.misses+1; return {m,q:{...q,making:misses>=3?null:{...M,misses}},came:misses>=3?came+' He let the idea go.':came,sc:{...sc,end:'none'}}; };
  if (things.length >= LIMIT) return none('There was no room among the things he keeps.');
  const s=stock.leftOf(m,p.where,p.stock);
  if (!s || s.left < 2 || s.share < 0.25) return none('There was none worth the carrying.');
  const key=p.where+'/'+p.stock, saw=m.stock?.[key]?.saw ?? 1, t=stock.take(m,p.where,p.stock,1,now);
  if (t.got !== 1) return none('There was none worth the carrying.');
  const item={id:uid(q),name:p.word,note:p.note || '',kind:p.kind,at:now,from:'found'};
  return {m:{...t.m,stock:{...t.m.stock,[key]:{...t.m.stock[key],saw}}},q:{...q,craftNext:(q.craftNext||0)+1,things:[...things,item],making:{...M,parts:M.parts.map(x=>x===p?{...x,...ref(item)}:x)}},came:'Brought back '+item.name+'.',sc:{...sc,end:'got'}};
}
export function sharedAttempt(q, now, rnd) {
  const M=q.making, things=q.things || [], parts=partsShown(q,M);
  const fail=came=>({q:{...q,making:null},came,sc:{act:'press',way:M.way,parts,end:'none'}});
  const ix=M.parts.map(p=>locate(things,p));
  if (ix.some(i=>i<0) || new Set(ix).size!==ix.length) return fail('The things he needed were not there any more.');
  const selected=ix.map(i=>things[i]);
  if (M.shared==='knap' && (!rawFlint(selected[0]) || !hammer(selected[1]))) return fail('Those stones were not right for striking.');
  if (M.shared==='cord' && !fibre(selected[0])) return fail('That was not suitable plant fibre.');
  // Already-owned chips can be reused. A matching cord is included so the resolver can add to it.
  const chip=things.findIndex((t,i)=>!ix.includes(i)&&CHIP.test(t.name||'')&&t.chips>0);
  if(chip>=0) ix.push(chip);
  if(M.shared==='cord') {
    // Let the same resolver determine the exact name, without consuming the real fibre.
    const sample=cordOf(srcOf(selected[0]));
    const existing=things.findIndex((t,i)=>!ix.includes(i)&&t.name===sample.name&&(t.left||1)<6);
    if(existing>=0) ix.push(existing);
  }
  if(things.length>=LIMIT && (M.shared==='knap' || (selected[0].left||1)>1)) return fail('There was no room to keep what might come of it.');
  const pack=ix.map(i=>({...things[i],id:'input-'+i})), temp={pack,packNext:1,strikeAt:q.craftStrikeAt||0,twistAt:q.craftTwistAt||0};
  const check=M.shared==='knap'?knap.canStrike(temp,false,now):cord.canTwist(temp,now);
  if(check.error) return fail('He could not try it just then.');
  const result=M.shared==='knap'?knap.strike(temp,now,rnd(),check.flint):cord.twist(temp,now,rnd(),check.fibre);
  let next=q.craftNext||0, made=null;
  const success=result.outcome==='flake'||result.outcome==='cord';
  const updated=result.pack.map(t=>{
    const old=t.id.startsWith('input-') ? things[Number(t.id.slice(6))] : null;
    if(old) {
      const {id,...fields}=t; const value={...old,...fields};
      if(success&&M.shared==='cord'&&t.left>(old.left||1)&&/cord|twine|string/i.test(t.name)) { made={...value,made:true,craftShared:true,...(M.give?{forFrog:true}:{})}; return made; }
      return value;
    }
    const value={...t,id:'qcraft-'+(++next),from:'made',made:true,craftShared:true,...(t.of?{}:{of:selected.map(x=>x.name)}),...(success&&M.give?{forFrog:true}:{})};
    if(success) made=value;
    return value;
  });
  const all=[...things.filter((_,i)=>!ix.includes(i)),...updated];
  if(all.length>LIMIT) return fail('There was no room to keep what might come of it.');
  const came='He '+result.sentence.replace(/\bmy\b/g,'his').replace(/\bI kept\b/g,'he kept')+'.';
  const out={...q,making:null,things:all,craftNext:next,...(M.shared==='knap'?{craftStrikeAt:now}:{craftTwistAt:now}),craftPractice:{...q.craftPractice,[M.shared]:{tries:(q.craftPractice?.[M.shared]?.tries||0)+1,successes:(q.craftPractice?.[M.shared]?.successes||0)+(success?1:0),last:result.outcome,at:now}},...(!success?{flops:[...(q.flops||[]),{name:M.name,at:now,came}].slice(-5)}:{})};
  return {q:out,came,sc:{act:'press',way:M.way,parts,end:success?'made':'fell',...(made?{got:shown(made)}:{})},...(made?{made}:{})};
}
