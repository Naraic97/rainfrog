// How cold Quill really is, and the two of them in the frog's burrow. His spines and his fat keep the cold off him for longer than the frog's bare skin does, but not for ever:
// wind and wet get into him, his nest keeps them out, and when he shivers it is because of that and not because of a number on the weather. The frog can see it.
// Nobody tells the frog to ask him in. It may come up when they talk (quill.js), or he may simply say it. Quill makes up his own mind, and goes again when he is warm.
import * as life from '../../docs/life.js';
import { beats } from '../../docs/chat.js';
import { feel } from './warmth.js';
import { harderBy } from './body.js';
const MIN = 60_000, H = 3600_000, clamp = (v) => Math.max(0, Math.min(100, v)), near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), r2 = (v) => Math.round(v * 100) / 100;
export const COLD = life.SHIVERS, EASED = 46, WARM = 52, WAITS = 5 * MIN, SOCIAL = 16 * MIN, LONGEST = 45 * MIN, SHORTEST = 8 * MIN;
const homeOf = (m) => life.quillLives(m.quill), whereIs = (sim, m, now) => life.quillAt(now, sim.seed || 1337, { home: homeOf(m), doing: m.quill.doing });
export const isCold = (q) => !!(q && q.shivers);
export const guestNow = (q, now) => !!(q && q.doing && q.doing.kind === 'guest' && now < q.doing.end);
// what the air in the burrow is like to somebody who is not lying on the frog's bedding and has nothing of the frog's round his shoulders
export const burrowAir = (sim, m, now) => { const x = feel({ ...sim, act: null, qctx: null, pos: life.homeSpot('bed') }, { ...m, pack: [], dipAt: 0 }, now); return x.f - (x.why.bed || 0); };
// how it feels to him where he is
export function quillFeels(sim, m, now) {
  const q = m.quill, at = whereIs(sim, m, now), w = life.peakAir(at, sim.weather) || {}, t = Number.isFinite(w.tempC) ? w.tempC : 10, fat = ((q.fat ?? 45) - 45) / 40;
  if (at.doing === 'guest' && life.inHome(at)) return burrowAir(sim, m, now) + fat;
  if (at.asleep) { const den = q.camp && q.camp.home ? q.camp.den : q.den; return 5 + (t - 5) * 0.5 + Math.min(6, den || 1) * 0.6 + fat; } // rolled up in dry leaves, and the wind goes over
  const wet = w.kind === 'storm' ? 3.5 : ['rain', 'snow'].includes(w.kind) ? 2 : 0, dark = life.daylight(now) < 0.3 ? 1.5 : 0;
  const fire = Math.max(0, ...(m.fires || []).filter((x) => ['flames', 'embers'].includes(x.state)).map((x) => { const d = near(x, at); return d < 4 ? (x.state === 'flames' ? 13 : 6) * (1 - Math.max(0, d - 1.4) / 3.4) : 0; }));
  return t - dark - (life.underRoof(at) ? 0 : 0.6 * ((Number(w.windKmh) || 0) / 13 + wet)) + fat + fire;
}
const aimOf = (f) => clamp((f + 7) * 6.25);
const say = (m, now, label, text = null) => ({ ...m, events: [...(m.events || []), { t: now, kind: 'talk', label, text }].slice(-400) });

// ---------- asking him in ----------
// words that ask somebody in, in the frog's own mouth. It has to be said, and to be about going in
const IN = /\b(?:come|get|step|squeeze|creep|crawl|follow me|sit|warm (?:yourself|up)|get warm|there(?:'s| is) room|room for (?:you|two))\b[^.?!]*\b(?:in|inside|into|under|burrow|home|indoors)\b|\b(?:my burrow|inside|my home)\b[^.!]*\b(?:warm\w*|dry|out of the (?:wind|wet|cold|snow|rain)|room|with me|come)\b/i, NOT = /\b(?:don'?t|do not|can'?t|cannot|never|not)\s+(?:come|get|step|squeeze|creep|crawl)\b/i;
export const asksIn = (t) => { const s = String(t || ''); return IN.test(s) && !NOT.test(s); };
// where he sits: just inside, to one side of the way out, wherever least stands on the floor
export function guestSpot(m) {
  const O = life.HOME, spot = (a) => { const c = Math.cos(a), s = Math.sin(a), fx = -O.ox, fz = -O.oz; return { x: r2(O.x + (fx * c - fz * s) * 1.52), z: r2(O.z + (fz * c + fx * s) * 1.52) }; }, on = (m.out || []).filter((i) => !i.gone && Number.isFinite(i.x) && life.inHome(i) && (i.y || 0) < 0.3);
  return [0.5, -0.5, 0.35, -0.35].map(spot).map((p) => ({ p, d: Math.min(9, ...on.map((i) => near(i, p))) })).sort((a, b) => b.d - a.d)[0].p;
}
// he has said he will: once what they were saying is said, the two of them go in
export const comesIn = (m, q, now, from) => ({ ...q, doing: { kind: 'guest', mode: 'sit', label: 'getting warm in the frog\'s burrow', where: 'burrow', ...guestSpot(m), start: from, end: from + LONGEST, cold: isCold(q), ...(atDoor(q) ? { door: { visit: q.doing.visit, x: q.doing.x, z: q.doing.z } } : {}) } });
// he has come to the mouth of the burrow, since the frog is at home
export const atDoor = (q) => !!(q && q.doing && q.doing.kind === 'call' && !q.doing.left);
// what the conversation is told about it, as facts, and what it is asked for afterwards
export function coldFacts(sim, m) {
  const q = m.quill, door = atDoor(q), cold = isCold(q); if (!cold && !door) return []; const w = sim.weather || {}, foul = ['rain', 'storm', 'snow', 'drizzle'].includes(w.kind) || Number(w.tempC) < 3, n = q.stayedIn || 0;
  return [`${door ? `They are talking at the mouth of the frog's burrow. The frog is inside, and Quill stands outside it${foul ? ' in the weather' : ''}. ` : ''}${cold ? 'Quill has got cold right through. He is shivering, his spines rattle with it, and the frog can see it. ' : ''}The burrow is a low round room of earth${foul ? ', out of the wind and the wet' : ''}, with space in it for the two of them. ${n ? `Quill has been inside it ${n === 1 ? 'once' : `${n} times`}.` : 'Quill has never been inside it.'} Whether any of this comes up is theirs to say. The frog may ask him in, or only wonder at it, or talk of something else. If Quill is asked, he answers as himself. ${(q.bond || 0) >= 50 ? `${cold ? 'He is very cold, the' : 'The'} frog is his friend, and he would most likely grumble and come` : `${cold ? 'He is very cold, and he' : 'He'} does not know the frog so well yet: it could go either way`}. He also likes his own ways and his own smell about him, so he may say no and mean it.`];
}
export const INSIDE = 'INSIDE: <only what was really said in these lines. came: the frog asked Quill into its burrow, and Quill said that he would. no: the frog asked, and Quill would not. none: nobody asked>';
export function insideOf(text, lines) {
  const s = ((String(text || '').match(/^\s*INSIDE\s*:\s*(.+)$/im) || [])[1] || '').trim();
  let asked = false, answer = null;
  // The outcome field is useful for nuanced dialogue. An unmistakable answer
  // in the actual dialogue takes precedence if the two disagree.
  for (const l of lines || []) {
    if (l.who === 'frog' && asksIn(l.text)) { asked = true; answer = null; continue; }
    if (!asked || l.who !== 'quill') continue;
    const said = String(l.text || '').trim().replace(/^hm[.!?,\s]+/i, '');
    if (/^(?:no[.!?,]|no thanks\b|not in there\b|i (?:won't|will not) come in\b)/i.test(said)) answer = 'no';
    else if (/^(?:yes[.!?,]|move over(?:,? then)?[.!?]|i(?:'ll| will) come (?:in|inside)[.!?])/i.test(said) && !/\b(?:but|later|not now|tomorrow)\b/i.test(said)) answer = 'came';
  }
  return !asked ? null : answer || (/^came\b/i.test(s) ? 'came' : /^no\b/i.test(s) ? 'no' : null);
}
// after a talk in which it was asked
export function settleTalk(m, talk, answer, now) {
  if (!answer) return m; const q = m.quill;
  // One response to one invitation. Never restart an already accepted visit
  // or contradict a response recorded from the same actual encounter.
  if (q.askedIn?.visit === talk.visit && talk.visit != null) return m;
  if (q.doing?.kind === 'guest' && now < q.doing.end) return m;
  if (answer === 'no') return say({ ...m, quill: { ...q, askedIn: { at: now, said: 'no', visit: talk.visit } } }, now + 3, `asked ${q.name} into the burrow, and he would not`);
  const from = beats(talk.lines, talk.start).at(-1)?.until || now + MIN;
  return say({ ...m, quill: { ...comesIn(m, q, now, from + 2500), askedIn: { at: now, said: 'yes', lead: from, visit: talk.visit } } }, now + 3, `asked ${q.name} into the burrow${isCold(q) ? ', out of the cold' : ''}`);
}
// he said it aloud by himself, with Quill near enough to hear: no conversation is written for that, and Quill answers in a word or two
const YES = ['Hm. Only till my feet come back.', 'Move over, then.', 'It smells of frog. Fine.'], NO = ['No. I have my own hole.', 'Not in there. I will walk it off.'];
export function doorAnswer(m,now) {
  const d=m.quill?.doing;
  if(!atDoor(m.quill)||!d.callAt||now>=d.end) return null;
  const e=(m.events||[]).findLast(x=>x.kind==='say'&&x.toQuill===d.visit&&x.t>=d.callAt&&now-x.t<3*MIN&&x.text);
  return e ? {start:e.t,end:e.sayEnds||e.t,text:e.text} : null;
}
function heard(sim, m, now, rnd) {
  const q = m.quill, p = life.pose(sim, now), saved=doorAnswer(m,now), seg = saved || (sim.act && (sim.act.segs || []).find((g) => g.use === 'say' && now >= g.start && now < g.end)), at = saved ? {id:q.doing.visit} : seg && life.quillHere({ ...sim, pos: p, qctx: { home: homeOf(m), doing: q.doing } }, now);
  if (!seg || !at || q.askedIn?.visit === at.id || q.heardIn === seg.start || guestNow(q, now) || life.quillAway(q.doing, now) || !asksIn(seg.text)) return m;
  const yes = rnd() < Math.min(0.92, 0.2 + (q.bond || 0) / 180 + (COLD - (q.warm ?? COLD)) / 60), from = Math.max(now, seg.end) + 1500, talk = { visit: at.id, at: now, start: from, lineMs: 3600, lines: [{ who: 'quill', text: (yes ? YES : NO)[Math.floor(rnd() * (yes ? YES : NO).length)] }], topic: 'coming in out of the cold', shared: false, gift: null };
  return settleTalk({ ...m, quill: { ...q, heardIn: seg.start, lastTalkAt: now, visits: [...new Set([...(q.visits || []), at.id])].slice(-30), talks: [...(q.talks || []), talk].slice(-8) } }, talk, yes ? 'came' : 'no', now);
}

// ---------- a visit while the frog is at home ----------
// He comes to the mouth of the burrow and waits there for the frog to come to the front of the room. If the frog is fast asleep he does not wait long. When they have talked, and he was not asked in or would not come, he goes on his way
// One audible call per actual visit, with no invented answer or assumed invitation.
export function doorSpeech(sim, m, now) {
  const q=m.quill, d=q?.doing, p=life.pose(sim,now);
  if (!atDoor(q) || !d.callText || (q.visits||[]).includes(d.visit) || now>=d.end || p.sleeping || !life.inHome(p)) return null;
  return {at:d.callAt,text:d.callText};
}
export function doorTalk(q,now) {
  const d=q?.doing;
  return atDoor(q) && d.callText && !(q.visits||[]).includes(d.visit) && now<d.end ? {visit:d.visit,at:d.callAt,start:d.callAt,lines:[{who:'quill',text:d.callText}],topic:'calling at the door'} : null;
}
function callOut(sim,m,now) {
  const q=m.quill, d=q.doing, p=life.pose(sim,now), w=sim.weather||{};
  if(d.callText || p.sleeping) return m;
  const foul=isCold(q)||Number(w.tempC)<3||['snow','storm'].includes(w.kind);
  const friendly=(q.bond||0)>=50;
  const text=foul && friendly ? 'Cold out here. Room for me in there?' :
    foul ? 'Hello in there. Bit cold out here.' :
    p.mode==='readbook' && friendly ? 'What are you reading? Mind if I listen?' :
    p.mode==='tinker' && friendly ? 'What are you making in there?' : 'Hello in there. Are you about?';
  return say({...m,quill:{...q,doing:{...d,callText:text,callAt:now,label:'calling at the burrow door'}}},now,'Quill called from the burrow door',text);
}
function calls(sim, m, now) {
  const q = m.quill, D = q.doing, set = (doing) => ({ ...m, quill: { ...q, doing } }), p = life.pose(sim, now);
  if (D && D.kind === 'call') {
    if (now >= D.end) return set(null); if (D.left) return m;
    if ((q.visits || []).includes(D.visit)) { const t = (q.talks || []).at(-1), end = t && t.visit === D.visit ? beats(t.lines, t.start).at(-1)?.until || 0 : 0; return now > end + 4000 ? set({ ...D, left: true, mode: 'forage', label: 'on his way again', start: now }) : m; }
    if (!life.inHome(p) || (p.sleeping && now - D.came > WAITS)) return set(null);
    if (D.callAt && now-D.callAt >= (isCold(q) ? 6 : 12)*MIN) {
      return say(set({...D,left:true,mode:'forage',label:'on his way again',start:now}),now,'Quill went on his way',D.callText ? 'He did not stay out at the door any longer.' : null);
    }
    return callOut(sim,m,now);
  }
  if (D || !life.inHome(p)) return m; const at = whereIs(sim, m, now);
  if (!at.visiting || (q.visits || []).includes(at.id) || (p.sleeping && now - at.start > WAITS)) return m;
  return callOut(sim,set({ kind: 'call', mode: 'visit', label: 'at the mouth of the frog\'s burrow', where: 'burrow', visit: at.id, ...life.callSpot(), start: now, came: now, end: at.end }),now);
}
// ---------- from one minute to the next ----------
function done(sim, m, now) {
  const q = m.quill, D = q.doing, warm = (q.warm ?? 0) >= EASED, been = (D.mins || 0) > 3;
  const v = life.visitorAt(now, sim.seed || 1337), left = v && v.kind === 'hedgehog' ? { kind: 'call', left: true, visit: v.id, mode: 'forage', label: 'on his way again', start: now, end: v.end } : null; // he has been, and does not hang about outside afterwards
  const came = `${warm && !D.cold ? 'Dry, and quiet, and no wind in it.' : warm ? 'Earth on every side and no wind in it. The shaking went out of him, from the middle outward, and he had his feet back.' : 'It was better than out there, and no more than that. He was still cold when he left.'}${been ? ' The frog is round and takes up most of the room.' : ' The frog was hardly in, and he had the place to himself.'}`;
  return say({ ...m, quill: { ...q, doing: left, stayedIn: (q.stayedIn || 0) + 1, did: [...(q.did || []), { at: now, kind: 'guest', where: 'burrow', what: D.cold ? 'sat in the frog\'s burrow, out of the cold' : 'sat in the frog\'s burrow for a while', came }].slice(-10), lastThinkAt: 0, thinkTryAt: 0 } }, now, `${q.name} ${warm && !D.cold ? 'got up and went on his way' : warm ? 'had stopped shivering, and went' : 'went off again, not much warmer'}`);
}
// the frog lets him finish what he is saying, and goes in ahead of him, to the back, so that there is room to come in. What he does after that is his own affair
export function leadIn(sim, m, now) {
  const q = m.quill; if (!q || !q.askedIn || !q.askedIn.lead) return { sim, m };
  {
    const act = sim.act, go = !life.ashore(sim.pos) && !life.atSail(sim) && !life.pose(sim, now).sleeping, end = q.askedIn.lead, cut = act && ['greet', 'say'].includes(act.kind) && act.end > end;
    m = { ...m, quill: { ...q, askedIn: { ...q.askedIn, lead: null } } };
    return { sim: go ? { ...sim, qctx: { home: homeOf(m), doing: q.doing }, ...(cut ? { act: { ...act, end, segs: act.segs.filter((g) => g.start < end).map((g) => (g.end > end ? { ...g, end } : g)) } } : {}), queue: (sim.queue || []).some((x) => x.a === 'stay' && x.what === 'book') ? sim.queue : [{ a: 'stay', what: 'sit', minutes: 10 }, ...(sim.queue || [])].slice(0, 8) } : sim, m };
  }
}
export function guestStep(sim, m, now, rnd = Math.random) {
  if (!m.quill) return { sim, m };
  { const q = m.quill, was = Number.isFinite(q.warm) ? q.warm : 60, dt = Math.min(1, Math.max(0, now - (q.warmAt || now)) / H), aim = aimOf(quillFeels(sim, m, now)), warm = r2(was + (aim - was) * (1 - Math.exp(-dt * (aim > was ? 3.2 : 1.2 * (1 - 0.15 * (q.hardy || 0))))));
    m = { ...m, quill: { ...q, warm, hardy: Math.round(harderBy(q.hardy || 0, was, dt) * 1e5) / 1e5, warmAt: now, shivers: warm < COLD || (!!q.shivers && warm < EASED) } }; }
  m = heard(sim, m, now, rnd);
  m = calls(sim, m, now);
  if (m.quill.doing && m.quill.doing.left && now - m.quill.doing.start < 2 * MIN && sim.act && (sim.act.segs || []).some((g) => g.use === 'greet' && g.visitor === m.quill.doing.visit)) { const p = life.pose(sim, now); sim = { ...sim, act: null, pos: { x: p.x, z: p.z }, yaw: p.yaw ?? sim.yaw }; } // nobody goes on chatting to somebody who has gone
  const q = m.quill, D = q.doing; if (!D || D.kind !== 'guest') return { sim, m };
  // the frog lets him finish what he is saying, and goes in with him. What he does after that is his own affair
  if (q.askedIn && q.askedIn.lead) return leadIn(sim, m, now);
  if (now < D.start) return { sim, m };
  const p = life.pose(sim, now), both = life.inHome(p), step = Math.min(5 * MIN, now - (D.seen || now));
  m = { ...m, quill: { ...q, doing: { ...D, seen: now, mins: r2((D.mins || 0) + (both ? step / MIN : 0)) } } };
  if (both && !p.sleeping && sim.needs) sim = { ...sim, needs: { ...sim.needs, social: Math.max(sim.needs.social, Math.min(90, sim.needs.social + 24 * step / H)) } };
  if (now >= D.end || (q.warm >= WARM && now - D.start >= (D.cold ? SHORTEST : SOCIAL))) m = done(sim, m, now);
  return { sim, m };
}
// what the frog can see of it for himself
export function guestLines(sim, m, now) {
  const q = m.quill, p = life.pose(sim, now); if (!q || p.sleeping || life.ashore(p)) return [];
  const G = guestNow(q, now), ctx = { ...sim, pos: p, qctx: { home: homeOf(m), doing: q.doing } }, at = life.quillHere(ctx, now), shook = isCold(q) ? 'He is shivering.' : 'He is not shivering.';
  if (G && now < q.doing.start) return ['You have asked Quill into your burrow, and he said he would come.'];
  if (G) return [life.inHome(p) ? `Quill is in your burrow with you, sitting just inside. ${shook}` : 'Quill is in your burrow, getting warm.'];
  if (atDoor(q) && at && life.inHome(p)) return [...(doorSpeech(sim,m,now) ? [`You heard Quill call: “${q.doing.callText}” You can answer him aloud, greet him, invite him inside or carry on.`] : []),`Quill has come to the mouth of your burrow, and is standing outside it. ${isCold(q) ? shook : ''}`.trim()];
  return at && isCold(q) && (!life.inHome(p) || life.inMouth(p)) ? ['Quill is shivering. You can see his spines shake.'] : [];
}
export const shiverOf = (q) => (!q || !Number.isFinite(q.warm) ? null : !q.shivers ? 0 : r2(Math.min(1, 0.3 + Math.max(0, COLD - q.warm) / 24)));
