// His thought and what he does belong together. When he thinks he knows what he is in the middle of and where he was going, and when he has thought, he does
// what he has just decided, and does not first finish walking off to something he had decided before it.
import * as life from '../../docs/life.js';
const H = 3600_000, MIN = 60_000, SELF = ['sleep', 'sail'], TALK = ['say'];
const nameOf = (id) => (life.PLACES[id] || {}).name || id, idle = (act) => ['amble', 'wait'].includes(act.kind) || !!(act.intent && act.intent.idle);
const segNow = (act, now) => (act.segs || []).find((s) => now >= s.start && now < s.end) || (act.segs || []).at(-1);
const WHY = { belly: 'you were too hungry to put it off', rest: 'you were worn out', comfort: 'your skin was too sore to put it off', curiosity: 'you were restless', social: 'you were lonely', cold: 'you were shivering' };

// one step of a plan, in words he would know it by
function stepSaid(q) {
  if (!q) return ''; const P = life.PLACES[q.place], u = P && P.uses && Object.values(P.uses)[0];
  if (q.a === 'stay') return `staying in at home${q.said ? `, to ${q.said}`.replace(/, to (?=\w+ing\b)/, ', ') : ''}`; if (q.a === 'use' && q.place === 'burrow') return 'going home, to be in out of the weather';
  if (q.a === 'use' && P) return `${nameOf(q.place)}, for ${u ? u.doing : 'whatever is there'}`;
  if (q.a === 'go' && P) return `going to ${nameOf(q.place)}${q.for ? `, to ${q.for}` : ''}`;
  if (q.a === 'walk') return `walking ${/^(between|behind|beyond|some|a little)/.test(q.by || '') ? q.by : `over to ${q.by || q.to || 'something'}`}`; if (q.a === 'sleepout') return 'lying down to sleep out in the open';
  if (q.a === 'work') return String(q.doing || 'something with your hands'); if (q.a === 'touch') return `going to ${q.thing}`;
  return { think: 'sitting and thinking', wander: 'wandering about', explore: `setting off ${q.dir || ''}`.trim(), greet: 'going over to say hello', play: 'making music' }[q.a] || '';
}
// what he is in the middle of. Where he is comes with the rest of how he is: this is where he was going, what for, and what he had meant to do after it
export function doingLines(sim, now) {
  if (sim.act && sim.act.kind === 'sleep') return ['You are sleepy, and on your way to lie down. You will sleep first, whatever you decide, and what you plan now is for when you wake.'];
  const act = sim.act, out = []; if (act && !SELF.includes(act.kind)) {
    const seg = segNow(act, now), then = (act.segs || []).find((s) => s.k === 'do' && s.start >= now), left = Math.round((act.end - now) / MIN);
    if (seg && seg.k === 'walk' && then) out.push(`You are on your feet, on the way to something, and not there yet: ${then.doing}${act.place && !String(then.doing).includes(nameOf(act.place)) ? `, at ${nameOf(act.place)}` : ''}. ${act.why && WHY[act.why] ? `Your body set off by itself, because ${WHY[act.why]}.` : idle(act) ? 'Your feet are only taking you there.' : 'You had set off for it before this thought.'}`);
    else if (seg && seg.k === 'do' && left >= 5 && !idle(act)) out.push(`You are in the middle of ${seg.doing}, and it will take you a while yet.`);
  }
  const next = (sim.queue || []).filter((q) => q && !TALK.includes(q.a) && q.a !== 'wait').map(stepSaid).filter(Boolean).slice(0, 4);
  if (next.length) out.push(`What you had meant to do ${act ? 'after that' : 'next'}: ${next.join('; then ')}.`);
  if (out.length) out.push('If you write a PLAN now, it takes the place of all that, and you turn to it. If you leave PLAN empty, you go on as you were.');
  return out;
}

const same = (q, act) => !!q && q.a === act.kind && (q.place || null) === (act.place || null) && ['use', 'go'].includes(q.a) || !!q && q.a === 'stay' && act.kind === 'stay' && !(act.intent || {}).idle && q.what === (act.intent || {}).what;
// after a thought with a plan in it: on his way somewhere, only strolling about, or lying awake for a nap, he turns to the new plan. Work in his hands, a meal, a page he has begun: those he finishes
export function follow(before, next, now) {
  const act = before.act; if (!act || next.act !== act || SELF.includes(act.kind) || act.why || act.kind === 'work' && !idle(act)) return next;
  const seg = segNow(act, now), q = next.queue || [];
  // A real nearby call can interrupt a page only when he has chosen to respond.
  const d=before.qctx?.doing, call=d?.kind==='call'&&!d.left&&d.callText&&now<d.end;
  if (call && seg?.use==='readbook' && seg.place==='burrow' && q.length && ['greet','say'].includes(q[0].a)) {
    const p=life.pose(before,now), socialOnly=q.every(x=>['greet','say'].includes(x.a));
    const resume={...(act.intent||{}),a:'stay',what:'book',minutes:Math.max(1,Math.min(20,Math.ceil((act.end-now)/MIN)))};
    const queue=socialOnly?[...q,resume,...(before.queue||[])].slice(0,8):q;
    return {...next,act:null,pos:{x:p.x,z:p.z},yaw:p.yaw??next.yaw,queue};
  }
  if ((act.segs || []).some(s=>s.hold)) return next;
  const walks = !!seg && seg.k === 'walk', naps = !!seg && ['nap', 'stay'].includes(seg.use); if (!seg || !q.length || !(walks || naps || idle(act))) return next;
  if (same(q[0], act)) return { ...next, queue: q.slice(1) }; // it is what he is doing already
  const first = q.find((s) => !TALK.includes(s.a)); if (!first) return next; // only something to say: he goes on with what he was at
  const p = life.pose(before, now); return { ...next, act: null, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? next.yaw };
}

// ---- where a thought was had, and what it was about ----
export const whereAt = (sim, now) => { const p = life.pose(sim, now); if (life.inCafe(p, 0)) return 'in the cafe'; if (life.inHome(p)) return 'in your burrow'; if (life.inShed(p)) return 'in the workshop'; const n = Object.entries(life.PLACES).filter(([id]) => life.knows(sim, id)).map(([, q]) => [Math.hypot(q.x - p.x, q.z - p.z), q.name]).sort((a, b) => a[0] - b[0])[0]; return n && n[0] < 3 ? `by ${n[1]}` : ''; };
const short = (t) => { const s = String(t || '').replace(/\s+/g, ' ').trim(); return s.length > 160 ? `${s.slice(0, 157).replace(/\s+\S*$/, '')}…` : s; };
const noteOf = (m, t) => (m.gifts || []).filter((g) => g.seenAt === t.at && g.text && !g.picture).map((g) => short(g.text)).at(-1);
export const thoughtHead = (m, t) => { const n = noteOf(m, t), bits = [t.where, n ? `after a note that said “${n}”` : ''].filter(Boolean); return bits.length ? `(${bits.join(', ')}) ` : ''; };
const SMALL = new Set('about after again also back been before being came come could does down first from going good have here into just keep know last like little long look made make more most much need only over really same should some still such than that them then there these they thing things this those until very want were what when where which while will with without would your'.split(' '));
const wordsOf = (t) => new Set((String(t || '').toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !SMALL.has(w)));
// a note he answered a while back and still has on his mind: he is given its own words again, so that he does not change what it was about as he goes over it
export function noteAgain(m, now, shown = 3) {
  const T = (m.thoughts || []).slice(-shown), mind = wordsOf(T.slice(-2).map((t) => t.text).join(' '));
  const g = (m.gifts || []).filter((x) => x.seenAt && x.text && !x.picture && now - x.seenAt < 4 * H && !T.some((t) => t.at === x.seenAt) && [...wordsOf(x.text)].filter((w) => mind.has(w)).length >= 2).at(-1);
  return g ? [`Something you still have on your mind began with a note. Its own words were: “${short(g.text)}”`] : [];
}
