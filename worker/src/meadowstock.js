// The meadow's finite supplies. Names and descriptions are what a hand could
// observe; uses must still be learned, not injected into either animal's thoughts.
import {MEADOW_KINDS,meadowStore,bloomShare} from '../../docs/meadow.js';
const rules={
 thrift:[/\b(?:sea thrift|thrift|pink coastal flowers?)\b/i,'sea thrift','a few sea thrift flowers','Small pink heads on wiry stems.'],
 chamomile:[/\bchamomile\b/i,'chamomile','some chamomile flowers','Little white heads with a faint sweet scent.'],
 flax:[/\b(?:flax|linseed|long thin stalks|flat shiny brown seeds)\b/i,'flax','a bundle of long thin stalks','Where a stalk breaks, pale threads hold the two halves together.'],
 trefoil:[/\b(?:trefoil|bird.s.foot)\b/i,'trefoil','some yellow trefoil flowers','Small yellow flowers in clusters.'],
 clover:[/\bclover\b/i,'clover','some clover flowers','Pink round heads and three leaflets to a leaf.'],
 yarrow:[/\byarrow\b/i,'yarrow','some yarrow flowers','Pale little heads above finely divided leaves.'],
 lavender:[/\blavender\b/i,'lavender','some lavender sprigs','Narrow leaves with a soft lingering scent.'],
 poppy:[/\b(?:orange |red )?popp(?:y|ies)\b/i,'poppies','some orange poppy petals','Thin papery petals.'],
 nettle:[/\b(?:nettles?|toothed plants?)\b/i,'nettles','some nettle stalks','Long stems with fine fibres and sharp hairs.'],
 meadowgrass:[/\b(?:grass|straw|dried vegetation|tinder|long grass)\b/i,'long coastal grass','a bundle of long grass','Long narrow blades, some dry and some still green.'],
 daisy:[/\b(?:dais(?:y|ies)|flowers?|blossoms?|petals?)\b/i,'daisies','some daisy flowers','White petals and yellow centres.'],
 campion:[/\bcampion\b/i,'campion','some campion flowers','Pink petals notched at the ends.'],
 buttercup:[/\bbuttercups?\b/i,'buttercups','some buttercup flowers','Shiny yellow petals.'],
};
const specific=Object.keys(rules).filter(k=>k!=='daisy').concat('daisy');
export function meadowKind(name){
 // Do not turn an unsupported rare plant into an ordinary poppy.
 if(/\b(?:grey[- ]?poppy|opium|cannabis|hemp)\b/i.test(name||''))return null;
 return specific.find(k=>rules[k][0].test(String(name||'')))||null;
}
export const MEADOW_STOCK = Object.fromEntries(Object.entries(rules).map(([k,r])=>[meadowStore(k),{n:MEADOW_KINDS[k].store,back:'meadow',say:r[1]}]));
const seeds=/\b(?:seeds?|seed heads?|seed cases?)\b/i;
const STEM=/\b(?:stalks?|stems?|fibres?|fibers?)\b/i;
export function meadowItem(name,now,w={}){
 const k=meadowKind(name);if(!k)return null;
 const [, , item, note]=rules[k],seed=seeds.test(name),stem=STEM.test(name)||k==='flax'&&!seed;
 const month=new Date(now).getUTCMonth(),isBloom=bloomShare(k,now,w)>0;
 // Old dry seed cases stay available in winter; material is not an infinite harvest.
 if(seed&&!['meadowgrass','nettle'].includes(k)) {
   if(!isBloom&&month>=2&&month<=5)return {kind:k,unavailable:true};
   return {kind:k,item:{name:k==='flax'?'some flat shiny brown seeds':`some ${k} seeds`,note:'Small dry seeds that fell from the old heads.',wet:10,...(['flax','chamomile','lavender','thrift','trefoil','clover','yarrow','poppy','daisy','campion','buttercup'].includes(k)?{crop:k}:{})}};
 }
 if(!stem&&!['nettle','meadowgrass'].includes(k)&&!isBloom)return {kind:k,unavailable:true};
 return {kind:k,item:{name:item,note,wet:k==='meadowgrass'?22:stem?42:65,...(k==='flax'||k==='nettle'?{fibre:true}:{}),...(['chamomile','lavender'].includes(k)?{herb:k}:{})}};
}
export const meadowLook=(now,w={})=>{
 const l=specific.filter(k=>bloomShare(k,now,w)>0).map(k=>rules[k][1]);
 return 'Long grass, old stems and dry seed heads'+(l.length?', with '+l.join(', ')+' among them':'')+'.';
};
