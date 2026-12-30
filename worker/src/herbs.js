// All values are fictional island-game rules, not human pharmacology. Only an actual held item
// can produce a bodily effect. No preparation, extraction or dosage recipes are modelled.
const M = 60000, H = 60 * M, clamp = (n, a, b) => Math.max(a, Math.min(b,n));
const P = (from, id, slow, line, effect = {}) => ({from,id,slow,line,effect});
export const HERBS = {
  sage: { end: 65, phases: [P(0,'aromatic',1,'A sharp green smell stays about you. You feel a little more settled.',{comfort:3})] },
  chamomile: { end: 90, phases: [P(0,'settled',1,'A faint sweet smell stays with you, and your belly feels settled.',{comfort:4}),P(30,'quiet',.95,'You feel quietly at ease, but not compelled to sleep.')] },
  lavender: { end: 80, phases: [P(0,'scented',1,'The familiar soft scent lingers and you feel a little less on edge.',{comfort:3})] },
  lemonbalm: { end: 70, phases: [P(0,'settled',1,'The bright leafy smell is still with you. Your belly feels a little more comfortable.',{comfort:3})] },
  lotus: { end: 145, phases: [P(0,'dreamy',.9,'Things seem quiet and a little distant. Your thoughts wander more than usual.'),P(35,'drowsy',.7,'Your eyelids are heavy, and the edges of thoughts slip away.',{rest:-5}),P(100,'clearing',.95,'The dreamy feeling is thinning.')] },
  coca: { end: 150, phases: [P(0,'alert',1,'You feel unusually awake, but your body is no less tired than it was.'),P(65,'restless',.95,'You feel restless and your appetite is less noticeable.'),P(105,'spent',.8,'The unusual alertness has worn off and the tiredness is still there.',{rest:-7,comfort:-3})] },
  poppy: { end: 230, phases: [P(0,'onset',.9,'Your head feels a little heavy; nothing seems quite as pressing.'),P(25,'numb',.65,'Aches feel more distant, though the hurt itself is still there. You feel heavy, detached and unsteady.'),P(95,'drowsy',.55,'You keep losing the thread of thought. You feel sick and very heavy.',{rest:-10,comfort:-5}),P(175,'spent',.85,'The heaviness is letting go. The aches are returning.',{comfort:-5})] },
  nightshade: { end: 210, poison:true, phases: [P(0,'sick',.6,'Your mouth feels dry and your belly is badly upset. You cannot concentrate.',{comfort:-20,belly:-12}),P(35,'confused',.35,'You are frightened and disoriented. Familiar shapes and sounds seem wrong; you do not know what is happening.',{rest:-18,comfort:-12}),P(145,'recovering',.75,'You are exhausted and the confusion is easing.',{rest:-8})] },
  henbane: { end: 215, poison:true, phases: [P(0,'sick',.6,'You feel very ill, dry-mouthed and unsteady.',{comfort:-20,belly:-10}),P(35,'confused',.35,'You cannot keep hold of where you are or what you were doing. Strange impressions are not reliable.',{rest:-20,comfort:-10}),P(150,'recovering',.75,'Your head is clearing but you feel worn out.',{rest:-8})] },
};
const names = {
  sage:/\bsage (?:leaves|leaf|sprigs?|flowers?)\b/i, chamomile:/\bchamomile (?:flowers?|heads?|sprigs?)\b/i,
  lavender:/\blavender (?:flowers?|sprigs?)\b/i, lemonbalm:/\blemon balm (?:leaves|leaf|sprigs?)\b/i,
  lotus:/\bblue lotus (?:flowers?|petals?)\b/i, coca:/\bcoca (?:leaves|leaf)\b/i,
  poppy:/\bgrey-poppy sample\b|^a green seed head$/i,
  nightshade:/\b(?:deadly )?nightshade (?:berries|berry|leaves|leaf)\b/i, henbane:/\bhenbane (?:leaves|leaf|flowers?)\b/i,
};
export const kindOf = (i) => !i || i.gone || i.brew || i.holds || /\b(?:seed|seeds|book|picture|empty|recipe|copy|model|drawing)\b/i.test(i.name || '') && i.name !== 'a green seed head' ? null : (HERBS[i.herb] ? i.herb : Object.keys(names).find(k=>names[k].test(i.name || '')) || null);
export function phaseOf(b, now) {
  const x = b?.herbal, h = x && HERBS[x.kind], age = x ? (now-x.at)/M : -1;
  return h && age >= 0 && age < h.end ? h.phases.filter(p=>age>=p.from).at(-1) : null;
}
export const slowOf = (m,now) => { const p=phaseOf(m,now); return p?Math.max(.25,p.slow*(m.herbal.extra?.85:1)):1; };
export const foggy = (m,now) => ['confused','drowsy'].includes(phaseOf(m,now)?.id);
export const handsOf = (m,now) => slowOf(m,now)<=.65 ? 'His hands are unsteady and fine work is likely to slip.' : null;
export const painScale = (m,now) => m.herbal?.kind==='poppy' && phaseOf(m,now)?.id==='numb' ? Math.max(.5, .7 + .06*(m.herbal.repeat||0)) : 1;
export function begin(b,kind,now) {
  if(!HERBS[kind]) return b;
  const previous = (b.herbHistory || []).filter(x=>now-x.at<96*H);
  const repeat = previous.filter(x=>x.kind===kind).length;
  if(phaseOf(b,now)) {
    // Another sample during an active episode does not award another comfort boost.
    // Poisoning may supersede a mild state; the others add impairment to the existing episode.
    if(!HERBS[kind].poison && !HERBS[b.herbal.kind]?.poison) return {...b,herbal:{...b.herbal,repeat: Math.min(8,(b.herbal.repeat||0)+1),extra:true},herbHistory:[...previous,{kind,at:now}].slice(-12)};
    if(HERBS[b.herbal.kind]?.poison) return b;
  }
  return {...b,herbal:{kind,at:now,repeat,phase:null},herbHistory:[...previous,{kind,at:now}].slice(-12)};
}
const EAT = /\b(?:eat|eats|ate|eating|taste|tastes|tasting|nibble|nibbles|nibbling|chew|chews|chewing|swallow|swallows|swallowing|drink|drinking|sip|sipping)\b/i;
const NEG = /\b(?:not|never|avoid|without|instead of|don't|do not|won't|refuse|whether|if|might|could|would|feed|quill|hedgehog)\b/i;
export function use(req,items) {
  const text = String(req?.intent||'');
  if(!EAT.test(text)||NEG.test(text)) return null;
  const item=items.find(i=>kindOf(i));
  if(!item) return null;
  const kind=kindOf(item), h=HERBS[kind];
  return {item,kind,fact: h.poison?'It was wrong from the first taste. He felt quite ill afterwards.':'He tried the small thing he had in his hands. He noticed a change in how he felt.'};
}
const lineFor=(b,now)=>{const p=phaseOf(b,now), x=b.herbal;return p? p.line+(x.extra?' Having more has left you more uncomfortable and unsteady.':'') : '';};
export function lines(b,now) {
  const l=lineFor(b,now);
  if(l) return [l+' It came after what you tried earlier. What you make of the feeling is yours.'];
  const last=(b.herbHistory||[]).at(-1);
  return last&&now-last.at<48*H?['You remember the unusual feeling that followed the plant you tried. Its effects have gone; what you think of it is up to you.']:[];
}
export const observed = (b,now) => phaseOf(b,now) && slowOf(b,now)<=.75 ? 'He seems unusually unsteady, withdrawn or unwell.' : '';
export const publicOf = (b,now) => {const p=phaseOf(b,now);return p?{kind:b.herbal.kind,phase:p.id,slow:p.slow}:null;};
export function step(sim,m,now) {
  let b=m, needs={...sim.needs};
  const x=m.herbal, p=phaseOf(m,now);
  if(x) {
    if(!p) { if(x.kind==='poppy'&&x.repeat>=3&&Number.isFinite(needs.comfort)) needs.comfort=clamp(needs.comfort-7,0,100); b={...m,herbal:null,events:[...(m.events||[]),{t:now,kind:'feeling',label:'the strange feeling has worn off',text:null}].slice(-400),nextThinkAt:now}; }
    else if(p.id!==x.phase) {
      for(const [k,v] of Object.entries(p.effect)) if(Number.isFinite(needs[k])) needs[k]=clamp(needs[k]+v,0,100);
      if(x.extra && Number.isFinite(needs.comfort)) needs.comfort=clamp(needs.comfort-4,0,100);
      b={...m,herbal:{...x,phase:p.id},events:[...(m.events||[]),{t:now,kind:'feeling',label:'noticed a change after trying a plant',text:null}].slice(-400),nextThinkAt:now};
      if(HERBS[x.kind].poison && Number.isFinite(m.water)) b.water=Math.max(8,m.water-4);
    }
  }
  const q=b.quill, qp=phaseOf(q,now);
  if(q?.herbal && (!qp || qp.id!==q.herbal.phase)) {
    b={...b,quill:{...q,herbal:qp?{...q.herbal,phase:qp.id}:null,lastThinkAt:0,thinkTryAt:0,did:[...(q.did||[]),{at:now,kind:'feeling',what:'noticed how he felt',came:qp?qp.line:'The strange feeling had passed.'}].slice(-10)}};
  }
  return {sim:b===m?sim:{...sim,needs},m:b};
}
export function quillItem(q){return (q.things||[]).find(i=>kindOf(i));}
export function quillUse(q,now){const item=quillItem(q);if(!item)return q;const n=begin(q,kindOf(item),now);return {...n,things:q.things.filter(i=>i!==item),did:[...(q.did||[]),{at:now,kind:'taste',what:'tried '+item.name,came:'He noticed an unfamiliar feeling afterwards.'}].slice(-10)};}
