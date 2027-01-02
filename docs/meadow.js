// Coastal meadow on the formerly empty west strip. Pure, shared by rendering,
// navigation and the Worker; does not change the island's footprint or old seeds.
export const MEADOW = Object.freeze({x:-40,z:6.0,rx:4.5,rz:6.9});
const clamp = (v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export function meadowWeight(x,z) {
  const u=(x-MEADOW.x)/MEADOW.rx,v=(z-MEADOW.z)/MEADOW.rz;
  return clamp((1-Math.hypot(u,v)+.075*Math.sin(z*1.5+x*.9))/.32);
}
export const meadowPath = z => MEADOW.x+.6*Math.sin(z*.52)+.18*Math.sin(z*1.7);
export const MEADOW_KINDS = Object.freeze({
  thrift: {n:36,store:12,season:[3,4,5,6,7,8,9],height:.35},
  chamomile: {n:30,store:9,season:[4,5,6,7,8,9],height:.36},
  flax: {n:18,store:5,season:[5,6,7,8],height:.64},
  trefoil: {n:28,store:10,season:[4,5,6,7,8,9],height:.25},
  clover: {n:32,store:11,season:[4,5,6,7,8,9],height:.29},
  yarrow: {n:20,store:6,season:[5,6,7,8,9],height:.52},
  lavender: {n:9,store:3,season:[5,6,7,8],height:.48},
  poppy: {n:29,store:9,season:[4,5,6,7,8],height:.48},
  nettle: {n:16,store:6,season:[],height:.55},
  meadowgrass: {n:120,store:32,season:[],height:.45},
  daisy: {n:34,store:12,season:[2,3,4,5,6,7,8,9,10],height:.35},
  campion: {n:25,store:8,season:[3,4,5,6,7,8,9],height:.42},
  buttercup: {n:24,store:8,season:[3,4,5,6,7,8],height:.35},
});
export const meadowStore = k => 'meadow_'+k;
export function bloomShare(kind, now, weather={}) {
  const k=MEADOW_KINDS[kind]; if(!k||!k.season.length) return 0;
  if(weather.kind==='snow'||(Number.isFinite(weather.tempC)&&weather.tempC<1))return 0;
  const month=new Date(now).getUTCMonth();
  if(k.season.includes(month))return weather.tempC<5?.45:1;
  // A sprinkling of hardy flowers in mild weather, not summer abundance.
  return (kind==='daisy'||kind==='thrift'||kind==='campion')&&weather.tempC>=4?.13:0;
}
export function meadowLayout({height,inland,brook,blocked=()=>false}) {
  let seed=12781;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
  const out=[];
  for(const [kind,k] of Object.entries(MEADOW_KINDS)) {
    let count=0;
    for(let i=0;i<k.n*35&&count<k.n;i++){
      const x=MEADOW.x+(rand()*2-1)*MEADOW.rx,z=MEADOW.z+(rand()*2-1)*MEADOW.rz, y=height(x,z);
      if(rand()>meadowWeight(x,z)||inland(x,z)<1.75||brook(x,z)<1.45||y<-.10||Math.abs(x-meadowPath(z))<.44||blocked(x,z))continue;
      if(kind==='thrift'&&x>MEADOW.x+.25||kind==='nettle'&&x<MEADOW.x+.3||kind==='lavender'&&y<.06)continue;
      if(out.some(p=>Math.hypot(p.x-x,p.z-z)<.15))continue;
      if([[.13,0],[-.13,0],[0,.13],[0,-.13]].some(([dx,dz])=>Math.abs(height(x+dx,z+dz)-y)>.13))continue;
      out.push({kind,x,z,y,s:.62+rand()*.38,a:rand()*Math.PI*2,shade:.83+rand()*.17,bloom:rand()});count++;
    }
  }
  return out;
}
