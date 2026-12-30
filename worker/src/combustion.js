// Relative simulation parameters, not measured temperatures or laboratory yields.
// smoke, resin drops, sparks, flame height, ember glow, recoverable charcoal.
const PROFILES = {
  pine:[.85,1,.95,1.35,.8,.85], birch:[.3,.03,.65,1.3,.65,.7], oak:[.16,0,.2,.77,1.25,1.3],
  ash:[.18,0,.25,1,.98,1.05], beech:[.15,0,.23,1.05,1.18,1.25], hazel:[.26,0,.45,1.1,.85,.85],
  willow:[.43,0,.38,.9,.55,.65], lime:[.35,0,.3,.85,.55,.65], yew:[.38,.05,.35,.85,1.1,1.1],
  holly:[.25,0,.4,.85,1,1], charcoal:[.05,0,.12,.19,2,0], generic:[.3,0,.42,1,1,1],
  resin:[.95,1,.8,1.45,.65,.25], bark:[.65,.18,.7,1.4,.4,.45], peat:[.8,0,.1,.55,1.15,.45],
  tinder:[.35,0,.6,1.25,.25,.25]
};
const keys = ['smoke','resin','sparks','flame','glow','yield'];
export function mixProfiles(l) {
  const valid = l.filter(([p,w]) => p && w > 0), sum = valid.reduce((a,[p,w])=>a+w,0);
  if (!sum) return profileOf({}); return Object.fromEntries([...keys,'wet'].map(k=>[k, Math.round(1000*valid.reduce((a,[p,w])=>a+(p[k]||0)*w,0)/sum)/1000]));
}
export function profileOf(i, wet = 0, coal = false) {
  const n = i.name || '', kinds = i.woods || i.model?.rope?.kinds, k = coal ? 'charcoal' : /\b(?:resin|pitch|tar)\b/i.test(n) ? 'resin' : /\bpeat\b/i.test(n) ? 'peat' : /\bbark\b/i.test(n) && !/\bstick\b/i.test(n) ? 'bark' : /\b(?:shavings?|twigs?|grass|leaves|moss|tinder)\b/i.test(n) ? 'tinder' : i.wood || 'generic';
  if (!coal && Array.isArray(kinds) && kinds.length) return mixProfiles(kinds.map(wood=>[profileOf({wood},wet),1]));
  const w = Math.max(0,Math.min(1,wet/100)), P = PROFILES[k] || PROFILES.generic, p = Object.fromEntries(keys.map((key,j)=>[key,P[j]]));
  return {...p, smoke: Math.min(1.65,p.smoke+.85*w), flame:p.flame*(1-.5*w), sparks:p.sparks*(1-.4*w), wet:w};
}
export function fireProfile(f) { return f.combustion || mixProfiles([[profileOf({wood:f.wood}),Math.max(0,(f.fuel||0)-(f.coalFuel||0))],[profileOf({},0,true),f.coalFuel||0]]); }
export function materialSay(p) {
  return [p.wet>.45?'Water hissed out of it and pale steam mingled with the thicker smoke.':'',p.resin>.18?'It spat and flared yellow with a sharp smell. Black sticky drops sweated out of the cut ends and ran down the wood before they burned.':'',p.glow>1.08&&p.flame<1?'The wood blackened slowly and left a deep red glow.':p.flame>1.15&&p.resin<=.18?'A bright quick flame ran up it.':'',p.smoke>.65&&p.wet<=.45?'A dark plume rose above it.':''].filter(Boolean).join(' ');
}