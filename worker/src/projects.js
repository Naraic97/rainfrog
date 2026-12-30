// What he has taken on: something he means to do that will take him more than one sitting. It starts only from his own words, and all it holds is what he said and what he found out.
// Nothing here tells him what a thing needs, what to do next, or that he ought to be at it. It is put back to him at quiet moments, and less and less often if he leaves it be.
// When he is really at it (new ways tried, things fetched for it, and not the same thing over again) it stays with him for as long as he keeps that up.
import { stepsInMind } from './tomind.js';
import * as life from '../../docs/life.js';
import { clip } from '../../engine/mind.mjs';
import * as heron from './heron.js';
import { foggy } from './high.js';
import { observedTrialChange } from './knowhow.js';
const MIN = 60_000, H = 60 * MIN;
export const MAX_OPEN = 2, KEEP_STEPS = 24, KEEP_ASIDE = 6, KEEP_OVER = 20;
const TAKE_EVERY = 2 * H, STALE = 72 * H, BACK_EVERY = 24 * H;

// ---- telling whether two things he said are about the same thing
const SMALL = new Set('the and for with from into onto that this than then them they its his her him you your out off but not are was were been has have had can could will would should may might must one two three four few some any all each more most much very too also just only own now again how why what when where which who whether see try tries tried want wants need needs make makes made making get gets got put puts use used using let lets give gives keep hold thing things something way ways little small big old new good real really well like look looks feel find out work works long while before after about over under upon here there back mean means going able enough still ever never same other another between beside against until because so that front feet paw paws hand hands claw claws gently carefully'.split(' '));
export const words = (s) => new Set(String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !SMALL.has(w)).map((w) => (w.length > 4 ? w.replace(/(?:ings?|ed|es|s)$/, '') : w.replace(/s$/, ''))).filter((w) => w.length > 1).map((w) => w.slice(0, 7)));
const share = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n += 1; return n; };
const like = (a, b, by = 0.6) => { const A = words(a), B = words(b); return !!A.size && !!B.size && share(A, B) >= Math.max(Math.min(2, A.size, B.size), Math.min(A.size, B.size) * by); };
const bare = (n) => String(n || '').toLowerCase().replace(/^(?:the|a|an|some|my|his)\s+/, '').trim();
const about = (p, text) => { const W = words(text), core = words(p.name), n = share(core, W); return !!core.size && (n >= Math.min(2, core.size) || (n >= 1 && share(words(`${p.name} ${p.why || ''} ${(p.lacks || []).map((l) => l.text).join(' ')}`), W) >= 3)); };

// the same undertaking in other words: most of the name again, or a good part of it for the same reason
const sameOne = (p, r) => { const n = share(words(p.name), words(r.text)); return like(p.name, r.text, 0.75) || (n >= 3 && like(p.name, r.text, 0.5)) || (n >= 2 && !!p.why && !!r.why && share(words(p.why), words(r.why)) >= 3 && like(p.why, r.why, 0.6)); };

const box = (m) => m.projects || { n: 0, list: [] };
const isOpen = (p) => p.is === 'open';
export const openOnes = (m) => box(m).list.filter(isOpen);
const put = (m, list, extra = {}) => ({ ...m, projects: { ...box(m), ...extra, list: trim(list) } });
// what is over is kept for the page, with fewer of its steps; what he set aside longest ago goes first
const trim = (list) => { const over = list.filter((p) => ['done', 'gone'].includes(p.is)).slice(-KEEP_OVER), aside = list.filter((p) => p.is === 'aside').slice(-KEEP_ASIDE); return list.filter((p) => isOpen(p) || aside.includes(p) || over.includes(p)).map((p) => (over.includes(p) && p.steps.length > 8 ? { ...p, steps: p.steps.slice(-8) } : p)); };

// ---- what he writes
export const SECTION = (m) => {
  const n = openOnes(m).length, any = box(m).list.some((p) => isOpen(p) || p.is === 'aside');
  return [`=== PROJECT ===  (optional. What you think slips away from you after a few thoughts. If there is something you yourself want to do, or have begun, that will take more than one sitting, you can hold on to it here and it stays with you. ${n >= MAX_OPEN ? 'You are holding on to two already, and that is as many as you can.' : 'It is only for what you really want, and it does not have to be useful.'} Write: keep | what it is, in your own words | why you want it.${any ? '' : ' You are not holding on to anything at the moment.'}${any ? ' For one you have: missing | what you do not have for it. Or: change | how you would say it now. Or: aside | why. Or: back | which one. Or: finished | what came of it. Or: let go | why. Put its number first if you have more than one, like k1 aside | why. You can do any of these whenever you like, and none of them is a failure.' : ''})`, 'one line, or nothing'];
};
const WORDS = [['keep', /^(?:keep|hold|take(?: on| up)?|start|new)$/], ['missing', /^(?:missing|lacks?|needs?)$/], ['change', /^(?:change|now)$/], ['aside', /^(?:set |put )?aside$|^later$/], ['back', /^(?:back|back to it|pick up)$/], ['finished', /^(?:finished|finish|done)$/], ['let go', /^(?:let (?:it )?go|drop|stop|give up)$/]];
const EMPTY = /^(?:none|no|nothing|n\/a|one line, or nothing|what it is(?:, in your own words)?|why(?: you want it)?|which one|what came of it|what you do not have for it|how you would say it now)[.!]?$/i;
export function readProject(section) {
  const line = String(section || '').split('\n').map((l) => l.replace(/^\s*[-*•]\s+/, '').trim()).find(Boolean); if (!line || EMPTY.test(line)) return null;
  let l = line.split('|').map((x) => x.replace(/\s+/g, ' ').trim()); if (/^\[?k\d+\]?$/i.test(l[0]) && l[1]) l = [`${l[0]} ${l[1]}`, ...l.slice(2)]; const head = /^\[?(k\d+)?\]?\s*(.*)$/i.exec(l[0]), verb = head[2].toLowerCase().replace(/[.:]+$/, ''), hit = WORDS.find(([, re]) => re.test(verb));
  if (!hit) return null; let rest = l.slice(1).filter((x) => !EMPTY.test(x)), id = head[1] ? head[1].toLowerCase() : null;
  if (!id && rest[0] && /^\[?k\d+\]?$/i.test(rest[0])) { id = rest[0].replace(/[[\]]/g, '').toLowerCase(); rest = rest.slice(1); } // the number given in the wrong place is still the number
  return { do: hit[0], id, text: clip(rest[0] || '', 160), why: clip(rest.slice(1).join(' '), 200) };
}
// what he says he will do with it is done as he says it. Gives back the mind, a line for the day's record, and what stood in the way
export function apply(m, r, now) {
  if (!r) return { m }; const L = box(m).list, open = L.filter(isOpen), no = (problem) => ({ m, problem: `PROJECT: ${problem}` }), core = words(r.text);
  if (r.do === 'keep') {
    if (!core.size) return no('say in a few words what it is that you want to hold on to');
    const had = L.find((p) => ['open', 'aside'].includes(p.is) && sameOne(p, r));
    if (had && isOpen(had)) return { m }; // it is his already, and saying it again changes nothing. If he would now say it otherwise, there is "change"
    if (open.length >= MAX_OPEN) return no('you are holding on to two things already. Finish one, set it aside or let it go first');
    if (had) return { m: put(m, L.map((p) => (p === had ? wake(p, now) : p))), label: `went back to something he had set aside: ${had.name}` };
    if (now - (box(m).tookAt || 0) < TAKE_EVERY) return no('you have only just taken something on. See how that sits with you first');
    const n = (box(m).n || 0) + 1, p = { id: `k${n}`, name: r.text, ...(r.why ? { why: r.why } : {}), is: 'open', at: now, seen: now - 1, touched: now, shownAt: now, shown: 0, steps: [], lacks: [] };
    return { m: put(m, [...L, p], { n, tookAt: now }), label: `took something on: ${p.name}` };
  }
  const from = r.do === 'back' ? L.filter((p) => p.is === 'aside') : r.do === 'finished' || r.do === 'let go' ? L.filter((p) => ['open', 'aside'].includes(p.is)) : open;
  const live = from.filter(isOpen), p = r.id ? from.find((x) => x.id === r.id) : (from.length === 1 && from[0]) || from.find((x) => about(x, `${r.text} ${r.why}`)) || (live.length === 1 && live[0]) || (r.do === 'back' && from.at(-1));
  if (!p) return no(from.length ? 'say which one you mean, by its number' : r.do === 'back' ? 'there is nothing you have set aside' : 'you are not holding on to anything like that'); const change = (o) => put(m, L.map((x) => (x === p ? { ...x, ...o } : x)));
  if (r.do === 'missing') { if (!core.size) return { m }; return { m: change({ touched: now, lacks: addLack(p.lacks, r.text, now) }) }; }
  if (r.do === 'change') { if (!core.size || r.text === p.name) return { m }; return { m: change({ touched: now, name: r.text, ...(r.why ? { why: r.why } : {}), was: [...(p.was || []), p.name].slice(-4) }), label: `found other words for what he had taken on: ${r.text}` }; }
  if (r.do === 'back') { if (open.length >= MAX_OPEN) return no('you are holding on to two things already. Finish one, set it aside or let it go first'); return { m: change(wake(p, now)), label: `went back to something he had set aside: ${p.name}` }; }
  const end = [r.text, r.why].filter(Boolean).join('. ') || null;
  if (r.do === 'aside') return { m: put(m, [...L.filter((x) => x !== p), { ...p, is: 'aside', over: now, end }]), label: `set something aside for now: ${p.name}` };
  return { m: put(m, [...L.filter((x) => x !== p), { ...p, is: r.do === 'finished' ? 'done' : 'gone', over: now, end }]), label: `${r.do === 'finished' ? 'finished what he had taken on' : 'let go of something he had taken on'}: ${p.name}` };
}
const wake = (p, now) => ({ ...p, is: 'open', touched: now, seen: now, shownAt: now, shown: 0, over: null, end: null });
const addLack = (l, text, now) => ((l || []).some((x) => like(x.text, text)) ? l : [...(l || []), { at: now, text: clip(text, 100) }].slice(-4));
// what he says he still needs for it, in a sentence that is about it
const LACKS = /\bI (?:still |only |just )*(?:need|have no|lack|do not have|don't have|am missing) (?!to\b)([^.!?;,]{3,90})/i;
export function heard(m, thought, now) {
  if (!openOnes(m).length) return m; let list = box(m).list; for (const s of String(thought || '').match(/[^.!?]+[.!?]*/g) || []) { const hit = LACKS.exec(s); if (!hit) continue; const text = hit[1].split(/\b(?:before|so that|until|because|and then|if)\b/i)[0].trim(); if (words(text).size) list = list.map((p) => (isOpen(p) && about(p, s) ? { ...p, lacks: addLack(p.lacks, text, now) } : p)); }
  return list === box(m).list ? m : put(m, list);
}

// ---- what he has done for it, noticed as it happens
const keeping = (m) => [...(m.pack || []).map((i) => [i, 'in your pack']), ...((m.workshop || {}).items || []).filter((i) => !i.button && ['bench', 'shelf'].includes(i.where)).map((i) => [i, 'in the workshop']), ...(m.out || []).filter((i) => i.leftAt && !i.wild && !i.gone).map((i) => [i, i.at2 || 'where you left it'])].filter(([i]) => i && i.name);
const fits = (lack, name) => { const A = words(lack), n = share(A, words(name)); return !!A.size && n >= Math.min(2, A.size); };
const madeIn = (p) => new Set((p.steps || []).flatMap((s) => s.made || []).map(bare));
const forIt = (p, text, names = []) => { const made = madeIn(p); return names.some((n) => made.has(bare(n))) || about(p, `${text} ${names.join(' ')}`); };
export function projectStep(sim, m, now) {
  const P = box(m); if (!P.list.some((p) => isOpen(p) || p.is === 'aside')) return m;
  const asleep = !!life.pose(sim, now).sleeping, woke = P.asleep && !asleep ? now : P.wokeAt || 0; let list = P.list, events = m.events, changed = asleep !== !!P.asleep;
  const next = list.map((p) => {
    if (!isOpen(p) && p.is !== 'aside') return p; const since = p.seen || p.at, add = []; let fit = null;
    if (isOpen(p)) {
      for (const t of m.tries || []) if (t && t.t > since && forIt(p, t.intent, t.names || [])) add.push({ at: t.t, did: clip(String(t.intent || '').replace(/^to\s+/i, ''), 140), came: clip(t.what || '', 220), ...((t.made || []).length ? { made: t.made.map((x) => (typeof x === 'string' ? x : x.name)).filter(Boolean).slice(0, 4) } : {}), ...((t.names || []).length ? { with: t.names.slice(0, 5) } : {}) });
      for (const i of m.out || []) if (i.close && i.close.at > since && forIt(p, `look closely at ${i.name}`)) add.push({ at: i.close.at, did: `look closely at ${i.name}`, came: clip(`${i.close.saw || ''} It is ${i.close.text}.`, 220) });
      for (const c of m.creations || []) if (c.madeAt > since && c.kind !== 'plant' && c.name && forIt(p, `${c.name} ${c.desc || ''} ${c.for || ''}`)) add.push({ at: c.madeAt, did: `made ${c.name}`, came: '', made: [c.name] });
    }
    // something has come into his keeping that he had said he was missing, or that he went and gathered for it
    const had = [...madeIn(p), ...(p.steps || []).flatMap((s) => [...(s.with || []), ...(s.got ? [s.got] : [])]).map(bare)];
    for (const [i] of keeping(m)) { if (!(i.at > since) || had.includes(bare(i.name)) || add.some((s) => [...(s.made || []), s.got].some((x) => bare(x) === bare(i.name)))) continue; const lack = (p.lacks || []).find((l) => fits(l.text, i.name)); if (lack) fit = { at: now, text: `You had said you were missing ${lack.text}. You have ${i.name} now.` }; if (isOpen(p) && (lack || (/^picked up at\b/.test(i.note || '') && share(words(p.name), words(i.name))))) add.push({ at: i.at, did: `got ${i.name}`, came: '', got: i.name }); }
    // or somebody, or a page, has told him something that has to do with it
    if (!fit) { const l = (m.lessons || []).filter((x) => x.at > since && x.by !== 'hands' && about(p, x.text)).at(-1); if (l) fit = { at: now, text: `Something you ${l.by === 'page' ? 'read' : 'heard'} since has to do with it: ${clip(l.text, 220)}` }; }
    // The experiment log already knows what was used and in what condition.
    // Reuse its firsthand evidence; an observation can matter even if the project was set aside.
    const change = observedTrialChange(m, now, t => forIt(p, t.intent, t.names || []), p.conditionCues || []);
    if (change) fit = { at: now, text: change.text };
    if (isOpen(p) && !add.length && !fit && now - Math.max(p.touched || 0, p.at) > STALE) { events = [...events, { t: now, kind: 'project', label: `let something slip to the back of his mind: ${p.name}`, text: null }]; changed = true; return { ...p, is: 'aside', over: now, end: null, slipped: true }; }
    if (!add.length && !fit) return p; changed = true; const last = Math.max(since, ...add.map((s) => s.at), ...(fit ? [now] : []));
    return { ...p, seen: last, ...(add.length ? { steps: [...(p.steps || []), ...add.sort((a, b) => a.at - b.at)].slice(-KEEP_STEPS), count: (p.count || 0) + add.length, touched: now, shown: 0 } : {}), ...(fit ? { fit } : {}), ...(change ? { conditionCues: [...(p.conditionCues || []), change.key].slice(-16) } : {}) };
  });
  return changed ? { ...put(m, next, { asleep, wokeAt: woke }), events: events.slice(-400) } : m;
}

// ---- the same thing over again
const cameTo = (a, b) => { const A = words(a), B = words(b); return !!A.size && !!B.size && share(A, B) / Math.min(A.size, B.size) >= 0.4; };
// how many times the last thing he did has been done before with the same result. Something new made of it, or something else coming of it, is not the same
export function sameAgain(steps, now) {
  const last = steps.at(-1); if (!last || !last.came || (last.made || []).length || now - last.at > 3 * H) return 0;
  return steps.filter((s) => s.came && !(s.made || []).length && last.at - s.at < 36 * H && like(s.did, last.did) && cameTo(s.came, last.came)).length;
}
// he is keen when he goes on finding new ways at it, or fetching and making things for it. Doing one thing again and again does not show it
export function keen(p, now) {
  const L = (p.steps || []).filter((s) => now - s.at < 4 * H), fresh = L.filter((s, i) => (s.made || []).length || s.got || !(p.steps || []).slice(0, (p.steps || []).length - L.length + i).some((o) => like(o.did, s.did) && cameTo(o.came, s.came)));
  return sameAgain(p.steps || [], now) < 3 && (fresh.length >= 3 || (fresh.length === 2 && fresh.some((s) => (s.made || []).length || s.got)));
}

// ---- when it comes back to him
// Acute danger or incapacity takes precedence. Ordinary hunger is a reason to
// weigh a plan against eating, not a reason for his own plans to disappear.
const urgent = (sim, m, now) => { const n = sim.needs || {}; return n.belly <= 20 || n.rest <= 12 || (m.warm ?? 70) < life.SHIVERS || (m.water ?? 72) <= 20 || heron.alarmed(m, now) || foggy(m, now); };
const WARMS = /\b(?:fires?|flames?|embers?|warm\w*|cold|roof\w*|leak\w*|shelter\w*|draught\w*|draft\w*|insulat\w*|bedding|blanket\w*)\b/i;
const gap = (p) => Math.min(12 * H, 2 * H * 2 ** Math.min(3, p.shown || 0)); // left alone, it comes back less and less
export function coming(sim, m, now) {
  if (urgent(sim, m, now)) return [];
  const chilled = (m.warm ?? 70) < 46, P = box(m), out = [];
  const fitsNeed = (p) => !chilled || WARMS.test(`${p.name} ${p.why || ''}`);
  for (const p of P.list.filter(x => isOpen(x) && fitsNeed(x))) {
    const since = now - (p.shownAt || 0), why = keen(p, now) ? 'keen' : p.fit && p.fit.at > (p.shownAt || 0) ? 'fits' : (P.wokeAt || 0) > (p.shownAt || 0) && now - P.wokeAt < 2 * H ? 'woke' : (p.steps || []).some(s => s.at > (p.shownAt || 0)) && since > 10 * MIN ? 'went on' : since >= gap(p) ? 'quiet' : null;
    if (why) out.push({ p, why });
  }
  // One set-aside project can return when new evidence bears on it, even
  // when he is chilly, if it concerns warmth. A casual old reminder can wait.
  const A = P.list.filter(p => p.is === 'aside' && fitsNeed(p));
  const a = A.find(p => p.fit && p.fit.at > (p.shownAt || 0)) || (!chilled && !out.length && (P.wokeAt || 0) > now - 2 * H && now - (P.backAt || 0) > BACK_EVERY ? A.filter(p => now - p.over > BACK_EVERY).sort((x, y) => (x.shownAt || 0) - (y.shownAt || 0))[0] : null);
  if (a) out.push({ p: a, why: 'aside' }); return out;
}
export function shown(sim, m, now) {
  const C = coming(sim, m, now); if (!C.length) return m; const of = new Map(C.map((c) => [c.p.id, c.why]));
  return put(m, box(m).list.map((p) => (of.has(p.id) ? { ...p, shownAt: now, shown: of.get(p.id) === 'quiet' || of.get(p.id) === 'woke' ? (p.shown || 0) + 1 : p.shown || 0 } : p)), C.some((c) => c.why === 'aside') ? { backAt: now } : {});
}
const ago = (ms) => { const h = (ms / H) * 4; return h < 3 ? 'a little while ago' : h < 14 ? 'earlier' : h < 36 ? 'about a day ago' : `about ${Math.round(h / 24)} days ago`; }; // four island days go by in one of ours
const end = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);
const again = (m, n) => `You have done that ${n} times now, and it came out the same each time. You could come at it some other way, ${m.quill ? 'ask Quill, ' : ''}set it aside, or let it go. Any of those is fine.`;
export function projectLines(sim, m, now, mind = null) {
  const out = [];
  for (const { p, why } of coming(sim, m, now)) {
    const fit = p.fit && p.fit.at > (p.shownAt || 0) ? p.fit.text : null;
    if (why === 'aside') { out.push(`Something you set aside ${ago(now - p.over)}, that comes back to you: [${p.id}] "${end(p.name)}"${fit ? ` ${fit}` : ''} It can stay where it is.`); continue; }
    const made = madeIn(p), used = new Set(p.steps.flatMap((s) => [...(s.with || []), ...(s.got ? [s.got] : [])]).map(bare)), have = keeping(m).filter(([i]) => made.has(bare(i.name)) || used.has(bare(i.name)) || p.lacks.some((l) => fits(l.text, i.name))).slice(0, 6), lacks = p.lacks.filter((l) => !keeping(m).some(([i]) => fits(l.text, i.name))), n = sameAgain(p.steps, now), S = stepsInMind(p, why, p.steps.slice(-5), mind);
    const L = [`Something you took on ${ago(now - p.at)}, in your own words: [${p.id}] "${end(p.name)}"${p.why ? ` Why: "${end(p.why)}"` : ''}`];
    if (S.length) L.push(`What you have done for it${p.count > S.length ? `, lately (${p.count} things in all)` : ''}:\n${S.map((s) => `- ${ago(now - s.at)}: ${end(s.did)}${s.came ? ` ${end(s.came)}` : ''}`).join('\n')}`); else L.push('You have not begun on it.');
    if (have.length) L.push(`What you have for it: ${have.map(([i, at]) => `[${i.id}] ${i.name} (${at})`).join(', ')}.`);
    if (lacks.length) L.push(`What you said you were missing: ${lacks.map((l) => l.text).join('; ')}.`);
    if (fit) L.push(fit); if (n >= 3) L.push(again(m, n));
    if (why !== 'keen') L.push('It keeps. You can go on with it, or do something else entirely.'); out.push(L.join('\n'));
  }
  // the same is said of anything else he does over and over, whether he has taken it on or not
  const T = (m.tries || []).map((t) => ({ at: t.t, did: t.intent, came: t.what, made: t.made })), n = foggy(m, now) ? 0 : sameAgain(T, now), last = T.at(-1); if (n >= 3 && !out.some((l) => l.includes('came out the same each time'))) out.push(`The last thing you tried was this: ${end(clip(last.did, 160))} You have done that ${n} times now, and it came out the same each time: ${end(clip(last.came, 220))}`);
  return out;
}
// what he once said he would do is not put to him a second time if he has taken it on, set it aside or let it go
export const isHis = (m, text) => box(m).list.some((p) => about(p, text));
// words that he goes on saying because he is in the middle of something are not words gone stale
export const keenWords = (m, now) => words(openOnes(m).filter((p) => keen(p, now)).map((p) => `${p.name} ${p.steps.slice(-4).map((s) => s.did).join(' ')}`).join(' '));

// ---- for the page, and for when he sits down to write
export const projectsPublic = (m, now) => box(m).list.map((p) => ({ id: p.id, name: p.name, why: p.why || null, is: p.is, at: p.at, over: p.over || null, end: p.end || null, slipped: !!(p.slipped && p.is === 'aside'), keen: isOpen(p) && keen(p, now), same: isOpen(p) && sameAgain(p.steps, now) >= 3 ? sameAgain(p.steps, now) : 0, count: p.count || p.steps.length, lacks: p.lacks.filter((l) => !keeping(m).some(([i]) => fits(l.text, i.name))).map((l) => l.text), steps: p.steps.slice(-12).map((s) => ({ at: s.at, did: s.did, came: s.came, made: s.made || [] })) }));
