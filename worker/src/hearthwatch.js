// What he has actually witnessed beside a fire, rather than a recipe written into his head.
// A low fire can invite one thought, but never chooses an action or interrupts work.
import * as life from '../../docs/life.js';
import { eats, placeOf } from './fire.js';
import { fireApproaches } from './fireapproach.js';
import { fireProfile } from './combustion.js';

const MIN = 60_000, H = 60 * MIN, RANGE = 5, HISTORY = 12;
const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const box = m => m.hearthWatch || {};
const live = f => !f.tree && !f.buried && !f.banked && (f.state === 'flames' || f.state === 'embers');
const close = (p,f) => !p.sleeping && !['walk','swim','soak'].includes(p.mode) && life.sameSide(p,f) && gap(p,f) < RANGE;
const fed = f => f.laid?.at(-1)?.t || 0;
const episode = f => [f.id,f.litAt || f.at || 0,fed(f)].join(':');
const phase = f => f.buried ? 'buried' : f.banked ? 'banked' : f.state === 'flames' ? (f.fuel <= 1 ? 'small flames' : 'flames') : f.state;
const shallow = f => ({ at: f.last, phase: phase(f), fuel: f.fuel || 0, fed: fed(f), litAt: f.litAt || f.at || 0 });
const low = (sim,m,f) => live(f) && f.state === 'flames' && f.fuel > 0 && f.fuel <= 1 && f.fuel / eats(sim,m,f).rate <= 0.45;
function lowFire(sim,m,now) {
  const p = life.pose(sim,now);
  return (m.fires || []).filter(f => close(p,f) && low(sim,m,f)).sort((a,b)=>gap(p,a)-gap(p,b))[0];
}
const QUIET = new Set(['sit','think','look','nap']);
const IDLE = new Set(['wait','think','amble','wander','look']);
// Only a close, visible, weakening fire, and only while free to consider it.
// A little new fuel permits a later thought, never a repeated loop every tick.
export function fireAlert(sim,m,now) {
  const f = lowFire(sim,m,now), b = box(m), p = life.pose(sim,now), n = sim.needs || {};
  if (!f || life.atSail(sim) || !QUIET.has(p.mode) || p.mode === 'nap' || (p.hold || '').startsWith('watchfire:')) return false;
  if (m.pendingTry || (m.tryNext || []).length || m.pendingDraw || m.lastError && now < (m.nextThinkAt || 0)) return false;
  const resting = sim.act?.kind==='stay' && ['sit','think','warmfeet','lie','door','watchin'].includes(p.stay);
  if ((sim.queue || []).some(q => !q.idle && !q.warmup && q.why!=='cold' && !IDLE.has(q.a)) || sim.act && !resting && !IDLE.has(sim.act.kind) && !sim.act.intent?.idle && sim.act.intent?.why !== 'cold') return false;
  if ([n.belly,n.rest,m.water].some(v=>Number.isFinite(v) && v < 25)) return false;
  const last = (m.thoughts || []).at(-1)?.at || 0;
  if (now-last < 4*MIN || now-(b.alertAt || 0) < 15*MIN || (b.alerts || []).includes(episode(f))) return false;
  return true;
}
export function alertShown(sim,m,now) {
  const f = lowFire(sim,m,now), b = box(m); if (!f || (b.alerts || []).includes(episode(f))) return m;
  return {...m,hearthWatch:{...b,alerts:[...(b.alerts || []),episode(f)].slice(-8),alertAt:now}};
}

// Explicitly chosen watching is a short, facing-the-fire activity at a safe
// approach point. A plan for actual handiwork is not turned into gazing.
const WATCH = /^(?:(?:sit|stand|settle)\b[^.!?;]*?\band\s+)?(?:watch|study|observe|look (?:closely )?at|gaze (?:at|into)|stare (?:at|into))\b[^.!?;]*\b(?:fire|flames?|embers?|glow)\b/i;
const WORK = /\b(?:feed|add|put|light|relight|ignite|fetch|gather|dismantle|cover|rake|stir|blow)\w*\b/i;
export function asWatch(sim,m,steps,now) {
  let done = false;
  return (steps || []).map(s=>{
    const goal = String(s.for || '').trim(), P = life.PLACES[s.place];
    if (done || s.a !== 'go' || s.gather || !P || !WATCH.test(goal) || WORK.test(goal)) return s;
    const q = fireApproaches(sim,m,now).find(o=>live(o.fire) && gap(o.fire,P)<7);
    if (!q) return s; // go to the requested place normally if it cannot be seen from here
    done = true;
    return {a:'work',x:q.spot.x,z:q.spot.z,face:{x:q.fire.x,z:q.fire.z},minutes:3,hold:'watchfire:'+q.fire.id,was:'go '+s.place,doing:'quietly watching the fire'};
  });
}

function details(sim,f,now) {
  if (f.state === 'embers') return {key:'watch-glow',text:'There were no flames, but red patches still shone underneath the grey, and gave off warmth.'};
  if (f.state !== 'flames') return null;
  const p = fireProfile(f), smoky = p.smoke > .65, resin = p.resin > .18, sparks = p.sparks > .58, damp = p.wet > .45, coal = p.glow > 1.35 && p.flame < .5;
  const text = [
    coal ? 'Small tongues of flame hovered over a bright red bed.' : 'The flames changed shape from moment to moment, curling up and disappearing.',
    damp ? 'Pale vapour mingled with the smoke.' : smoky ? 'Thicker smoke rose from the wood.' : 'There was little smoke.',
    resin ? 'The ends of the pieces shone sticky and black; small yellow flares climbed over them.' : sparks ? 'Small sparks rose and went dark.' : '',
    life.daylight(now) < .3 ? 'The moving light flickered over the ground around it.' : ''
  ].filter(Boolean).join(' ');
  return {key:['watch',smoky,damp,resin,sparks,coal,life.daylight(now)<.3].join(':'),text};
}

export function hearthStep(sim,m,now) {
  const b = box(m), p = life.pose(sim,now), previous = b.samples || {}, samples = {}, events = [];
  let notes = b.notes || [], study = b.study;
  function remember(key,text,cycle,label) {
    const old = notes.find(n=>n.key===key);
    if (old?.cycle===cycle) return;
    const all = [...notes.filter(n=>n.key!==key),{key,text,cycle,at:now,n:(old?.n||0)+1}];
    // Repeated colourful observations cannot push practical memories out.
    notes = [...all.filter(n=>!n.key.startsWith('watch')).slice(-HISTORY/2),...all.filter(n=>n.key.startsWith('watch')).slice(-HISTORY/2)].sort((a,b)=>a.at-b.at);
    if (label && (!old || now-old.at > H)) events.push({t:now,kind:'fire',label,text});
  }
  for(const f of m.fires || []) {
    if (f.tree || !close(p,f) || life.atSail(sim)) continue;
    const a=previous[f.id], x={...shallow(f),at:now}, ep=episode(f);
    samples[f.id]=x;
    // Do not infer a process from an absence or from loading a stale world.
    if(a && now>a.at && now-a.at<=3*MIN && a.litAt===x.litAt) {
      if (a.phase==='flames' && x.phase==='small flames' && a.fed===x.fed) remember('waning','The flames grew smaller as the pieces burned away.',ep,'noticed the fire dwindling');
      if (['flames','small flames'].includes(a.phase) && x.phase==='embers' && a.fed===x.fed) remember('glow','The last flames died down, but the red underneath was still hot.',ep,null);
      if (a.phase==='embers' && x.phase==='out') remember('cold','The red glow eventually went grey and cold.',ep,null);
      if (x.fed>a.fed && x.fuel>a.fuel && ['flames','small flames'].includes(x.phase)) {
        const embers=a.phase==='embers';
        if (embers || a.phase==='small flames') remember(embers?'fed-glow':'fed-flames',embers?'After more fuel was laid on the red glow, flame returned.':'More fuel was laid on the little flames while they were still burning; the fire grew without going out first.',ep,'noticed how the fire took the new fuel');
      }
    }
    const seg=(sim.act?.segs||[]).find(s=>s.k==='do' && s.hold==='watchfire:'+f.id && now>=s.start+45_000 && now<s.end);
    if (!seg || !live(f)) continue;
    const session=f.id+'@'+seg.start; if(study===session) continue;
    const d=details(sim,f,now); if(!d) continue; study=session;
    remember(d.key,d.text,session,'sat watching the fire');
  }
  if(!Object.keys(samples).length && !b.samples && !notes.length) return m;
  return {...m,hearthWatch:{...b,samples,notes,study},...(events.length?{events:[...(m.events || []),...events].slice(-400)}:{})};
}
export function hearthLines(sim,m,now) {
  const p=life.pose(sim,now); if(p.sleeping || life.atSail(sim)) return [];
  const near=(m.fires || []).filter(f=>!f.tree && close(p,f) && live(f)).sort((a,b)=>gap(p,a)-gap(p,b))[0], notes=box(m).notes || [], out=[];
  if (near) {
    // The prompt distinguishes present state from prior experience and plans.
    if(lowFire(sim,m,now)) out.push('The fire has little left in its present load, but the little flames are still burning; it is not a cold fire. You can decide whether it matters to keep it burning or let it finish.');
    else if((m.fires||[]).some(f=>close(p,f)&&live(f)&&f.state==='embers')) out.push('The remaining red glow is still a living part of the fire, not a cold hearth.');
    const practical=notes.filter(n=>!n.key.startsWith('watch')).slice(-4), watched=notes.filter(n=>n.key.startsWith('watch')).at(-1);
    if(practical.length || watched) out.push('Things you actually noticed at a fire before (not plans or guesses): '+[...practical,...(watched?[watched]:[])].map(n=>n.text).join(' '));
    if (!watched || now-watched.at>2*H) out.push('If you are curious, you can sit and watch the changing fire without doing anything to it: use a plan such as go '+placeOf(near)+' to watch the fire. Anything it reminds you of is an impression, not a new fact about the island.');
  }
  return out;
}
