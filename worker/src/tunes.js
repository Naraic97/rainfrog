// His music. What he has that sounds, which sounds he has found in each thing, the tunes he has made, and how well his hands know them. Nobody sets him to it: he may
// write a tune when he likes, and now and then, with nothing else on, his hands go to a thing that answers. Everything he learns about it he learns by playing.
import * as life from '../../docs/life.js';
import { KINDS, SELF, NOTES, PACE, soundOf, soundsIn, readTune, sameTune, lengthOf, roundsOf, sittingMs, fiddle, heardIn, sketch } from '../../docs/music.js';
import * as drums from './drumhead.js';
import { stand } from './hands.js';
import { upNow } from './notice.js';
const H = 3600_000, MIN = 60_000, KEEP = 400, MAX_TUNES = 60, r2 = (v) => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const fresh = () => ({ tunes: [], knows: {}, plays: {}, next: 1, lastAt: 0, done: 0 });
const M = (m) => ({ ...fresh(), ...(m.music || {}) }), bare = (n) => String(n || '').toLowerCase().replace(/^(a|an|the|my|some)\s+/, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const the = (n) => (/^(his|her|the|two|three|four|five|some)\b/i.test(n) ? n : `the ${String(n).replace(/^(a|an)\s+/i, '')}`);
// everything of his that he could play just now: what he carries, and what stands or lies about, not too far off
export function playables(sim, m, now) {
  const p = life.pose(sim, now), out = [], add = (i, o) => { const s = soundOf(i); if (s) out.push({ id: i.id, name: i.name, sound: s, ...o }); };
  for (const i of m.pack || []) add(drums.item(i), {}); for (const i of m.out || []) if (!i.wild && Number.isFinite(i.x) && near(i, p) < 14) add(drums.item(i), { x: i.x, z: i.z, lies: true });
  for (const c of m.creations || []) if (c.kind !== 'plant' && !c.dismantleAt && (c.at || 0) <= now && Number.isFinite(c.x) && near(c, p) < 14) add(drums.view(c), { x: c.x, z: c.z }); return out;
}
export const ME = { id: 'me', name: 'your own hands, feet and voice', sound: SELF };
export const knownIn = (mu, s) => { const all = soundsIn(s).map(([c]) => c), k = (mu.knows[s.kind] || []).filter((c) => all.includes(c)); return s.notes ? all : k.length ? all.filter((c) => k.includes(c)) : all.slice(0, s.kind === 'self' ? 4 : 2); };
export const easeOf = (mu, kind, tune) => Math.round(clamp(0.1 + 0.55 * (1 - Math.exp(-(mu.plays[kind] || 0) / 8)) + 0.35 * (1 - Math.exp(-((tune && tune.plays) || 0) / 3)), 0, 1) * 100) / 100;

// ---------- what he is told, and how he writes one down ----------
export function musicLines(sim, m, now) {
  const mu = M(m), kit = playables(sim, m, now), out = [];
  if (kit.length) out.push(`Things of yours that make a sound when you play them:\n${kit.slice(0, 6).map((k) => `[${k.id}] ${k.name}: ${KINDS[k.sound.kind].words}. ${k.sound.notes ? `It has ${k.sound.notes} notes, 1 the lowest and ${k.sound.notes} the highest` : `Sounds you have found in it so far: ${soundsIn(k.sound).filter(([c]) => knownIn(mu, k.sound).includes(c)).map(([c, w]) => `${c} (${w})`).join('; ')}`}.${k.sound.slack ? ' It is damp just now, and dull.' : ''}`).join('\n')}`);
  const T = mu.tunes.slice(-4).reverse(); if (T.length) out.push(`Tunes you have made (${mu.tunes.length} in all). The last ones, as you have them in your head:\n${T.map((t, i) => `"${t.name}", on ${the(t.on)}, ${t.pace}, played ${t.plays === 1 ? 'once' : `${t.plays} times`}.${t.heard ? ` The last time: ${t.heard}` : ''}${i < 2 ? `\n${sketch(t)}` : ''}`).join('\n')}`); return out;
}
export function playSection(sim, m, now) {
  const mu = M(m); if (now - mu.lastAt < 25 * MIN) return []; const kit = playables(sim, m, now), hum = kit.length ? KINDS[kit[0].sound.kind].hum : true;
  return [`=== PLAY ===  (optional: make music, when you feel like it. A tune is yours: make it out of whatever is in you, a thing you saw, a mood, the way the rain goes. It can be on ${kit.length ? 'something of yours that sounds, or on ' : ''}your own hands, feet and voice (id me: ${SELF_SOUNDS}). First line: id | what you call the tune | slow, steady or quick | in a few words, what it is about. Then its parts, a line each, beginning A: and B: and so on, one letter or number for each sound, a dot for each moment of quiet, a dash to let a note go on, up to 32 moments in a part, and a capital letter for a loud one.${hum ? ' You may put a line under it for your foot (foot: x for each tap), and one to hum along with (hum: numbers 1 to 5).' : ' You may put a line under it for your foot (foot: x for each tap).'} Last, the order the parts go round in. Use the name of a tune you have to change it.)`, 'id | its name | slow, steady or quick | what it is about\nA: its sounds\nB: its sounds\norder: A A B A'];
}
const SELF_SOUNDS = `${soundsIn(SELF).map(([c, w]) => `${c} ${w}`).join(', ')}`;
export function readPlay(text) {
  const L = String(text || '').split('\n').map((x) => x.trim()).filter(Boolean); if (L.length < 2 || !/\|/.test(L[0])) return null; const f = L[0].split('|').map((x) => x.trim()), id = (/\b(me|[pwo]\d+|c[a-z0-9]{7,11}|n\d+)\b/i.exec(f[0]) || [])[1]; if (!id || /^its name$/i.test(f[1] || '')) return null;
  return { id: id.toLowerCase(), name: String(f[1] || '').replace(/["“”<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 48), pace: Object.keys(PACE).find((k) => new RegExp(k, 'i').test(f[2] || '')) || 'steady', why: String(f.slice(3).join(' ')).replace(/["“”<>]/g, '').replace(/^what it is about$/i, '').trim().slice(0, 180), body: L.slice(1).join('\n') };
}
// ---------- playing ----------
const slim = (t) => ({ id: t.id, name: t.name, pace: t.pace, bar: t.bar, parts: t.parts, order: t.order, ...(t.foot ? { foot: t.foot } : {}), ...(t.hum ? { hum: t.hum } : {}) });
function stepFor(k, tune, ease, from, doing) {
  const at = Number.isFinite(k.x) ? (k.lies || life.inHome(k) ? stand({ x: k.x, z: k.z }, from) : life.besideOf({ x: k.x, z: k.z, kind: 'own', id: k.id }, from)) : null;
  return { a: 'play', ms: sittingMs(tune), doing, play: { item: { id: k.id, name: k.name }, sound: k.sound, tune: slim(tune), ease }, ...(at ? { x: r2(at.x), z: r2(at.z), face: { x: k.x, z: k.z } } : {}) };
}
// a tune he has written, new or changed. It is kept from the moment he sits down to it
export function begin(sim, m, req, now) {
  const mu = M(m), k = req.id === 'me' ? ME : playables(sim, m, now).find((x) => x.id === req.id); if (!k) return { problem: 'PLAY: that is not something you have by you that makes a sound' };
  const t0 = readTune(req.body, k.sound, knownIn(mu, k.sound)); if (!t0) return { problem: `PLAY: there was nothing in it that ${k.id === 'me' ? 'you' : the(k.name)} can sound` };
  const old = mu.tunes.find((t) => bare(t.name) === bare(req.name)), name = req.name || `Tune ${mu.next}`, made = { ...t0, pace: req.pace }; let tune, tunes;
  if (old && sameTune(old, made)) { tune = old; tunes = mu.tunes; } else if (old) { tune = { ...old, ...made, foot: made.foot, hum: made.hum, on: k.name, kind: k.sound.kind, sound: k.sound, ...(req.why ? { why: req.why } : {}), version: (old.version || 1) + 1, changedAt: now, plays: Math.max(0, Math.floor(old.plays / 2)) }; tunes = [...mu.tunes.filter((t) => t !== old), tune]; }
  else { tune = { id: `t${mu.next}`, name, ...made, on: k.id === 'me' ? 'his own hands, feet and voice' : k.name, kind: k.sound.kind, sound: k.sound, at: now, plays: 0, version: 1, ...(req.why ? { why: req.why } : {}) }; tunes = [...mu.tunes, tune]; }
  if (tunes.length > MAX_TUNES) { const least = tunes.slice(0, -10).sort((a, b) => a.plays - b.plays || a.at - b.at)[0]; tunes = tunes.filter((t) => t !== least); } // the ones he played least are the first to be forgotten
  return { m: { ...m, music: { ...mu, tunes, next: mu.next + (old ? 0 : 1), lastAt: now } }, step: stepFor(k, tune, easeOf(mu, k.sound.kind, tune), life.pose(sim, now), `playing “${name}”${k.id === 'me' ? '' : ` on ${the(k.name)}`}`.slice(0, 90)) };
}
// "play" in his plan, with a tune or a thing named: the tune he has by that name, or his best one on that thing, or a bit of tapping about
export function asPlay(sim, m, s, now) {
  if (s.a !== 'touch' || s.pattern === undefined) return s; const mu = M(m), kit = playables(sim, m, now), want = bare(s.thing), t = mu.tunes.find((x) => bare(x.name) === want) || mu.tunes.find((x) => want.length > 4 && (bare(x.name).includes(want) || want.includes(bare(x.name))));
  if (t) { const k = t.kind === 'self' ? ME : kit.find((x) => x.sound.kind === t.kind); return k ? stepFor(k, { ...t }, easeOf(mu, t.kind, t), life.pose(sim, now), `playing “${t.name}”${k.id === 'me' ? '' : ` on ${the(k.name)}`}`.slice(0, 90)) : s; }
  const k = kit.find((x) => bare(x.name) === want) || kit.find((x) => bare(x.name).includes(want) || want.includes(bare(x.name)) || want.split(' ').some((w) => w.length > 3 && bare(x.name).split(' ').includes(w))); if (!k) return s;
  const L = knownIn(mu, k.sound), beat = String(s.pattern || '').replace(/[^xXo.]/g, ''), best = mu.tunes.filter((x) => x.kind === k.sound.kind).sort((a, b) => b.plays - a.plays)[0]; if (!beat && best) return stepFor(k, best, easeOf(mu, best.kind, best), life.pose(sim, now), `playing “${best.name}” on ${the(k.name)}`.slice(0, 90));
  const f = /x/i.test(beat) ? { id: `f${now % 100000}`, name: null, pace: 'steady', order: ['A', 'A', 'A', 'A'], bar: beat.length <= 8 ? 8 : 16, parts: { A: beat.replace(/x/g, L[0]).replace(/X/g, L[0].toUpperCase()).replace(/o/g, L[1] || L[0]).slice(0, 16).padEnd(beat.length <= 8 ? 8 : 16, '.') } } : fiddle(k.sound, L, Math.floor(now / 1000) % 100000);
  return stepFor(k, f, easeOf(mu, k.sound.kind, null), life.pose(sim, now), `trying ${the(k.name)}`.slice(0, 90));
}
// when he has played: what he heard in it, how much better his hands know it, and now and then a sound in the thing that he had not come upon before
export function musicStep(sim, m, now, rnd = Math.random) {
  const mu = M(m), seg = sim.act && (sim.act.segs || []).find((g) => g.use === 'play' && g.play);
  if (seg && now >= seg.end - 62_000 && mu.done !== seg.start) {
    const { play: P } = seg, kind = P.sound.kind, t = mu.tunes.find((x) => x.id === P.tune.id), ease = P.ease, heard = heardIn(P.tune, P.sound, ease), plays = { ...mu.plays, [kind]: (mu.plays[kind] || 0) + 1 }, ev = [], q = m.quill ? life.quillAt(now, sim.seed || 1337, sim.qctx || {}) : null, by = q && !q.asleep && near(q, life.pose(sim, now)) < 6;
    const know = knownIn(mu, P.sound), left = P.sound.notes ? [] : soundsIn(P.sound).filter(([c]) => !know.includes(c)); let knows = mu.knows, found = null; if (left.length && rnd() < (t ? 0.45 : 0.6)) { found = left[0]; knows = { ...knows, [kind]: [...know, found[0]] }; } else if (!knows[kind] && !P.sound.notes) knows = { ...knows, [kind]: know };
    const thing = kind === 'self' ? 'his own hands, feet and voice' : the(P.item.name), first = t && !t.plays; ev.push({ t: now, kind: 'music', label: t ? `${first ? (t.version > 1 ? 'played his changed' : 'made up a tune and played it:') : 'played'} “${t.name}”${kind === 'self' ? ' with his hands, feet and voice' : ` on ${thing}`}` : `tapped about on ${thing} to hear what it does`.replace('tapped about on', ['flute', 'whistle', 'panpipe', 'horn'].includes(kind) ? 'blew into' : kind === 'rattle' ? 'shook' : 'tapped about on'), text: [heard, by ? 'Quill stopped what he was at and listened.' : ''].filter(Boolean).join(' ') || null });
    if (found) ev.push({ t: now + 1, kind: 'found', label: `found another sound in ${thing}: ${found[1]}`, text: null });
    const lessons = found || !t ? [...(m.lessons || []), { at: now, by: 'hands', times: 1, text: `playing ${thing.replace('his own', 'your own')}: ${heard}${found ? ` You found ${found[1]}.` : ''}` }].slice(-200) : m.lessons;
    return { sim, m: { ...m, lessons, music: { ...mu, plays, knows, done: seg.start, lastAt: now, tunes: mu.tunes.map((x) => (x === t ? { ...x, plays: x.plays + 1, heard, ease: easeOf({ ...mu, plays }, kind, { plays: x.plays + 1 }), playedAt: now } : x)) }, events: [...(m.events || []), ...ev].slice(-KEEP), nextThinkAt: Math.min(m.nextThinkAt || now, now + 60_000) } };
  }
  // hands with nothing in them, and something by him that answers
  const n = sim.needs || {}, p = life.pose(sim, now), gap = mu.lastAt ? 2.6 * H : 0; if (!m.started || seg || now - mu.lastAt < gap || p.sleeping || (sim.queue || []).length || m.pendingTry || m.hands || m.dial || (m.clayRound && !m.clayRound.done) || (n.belly ?? 60) < 30 || (n.rest ?? 60) < 28 || (m.warm ?? 60) < 42 || !['sit', 'idle', 'think', 'look', 'tinker'].includes(p.mode) || ['listen', 'browse', 'readbook', 'greet'].includes(p.use) || rnd() > 0.035) return { sim, m };
  const k = playables(sim, m, now).filter((x) => x.x === undefined || near(x, p) < 3)[0]; if (!k) return { sim, m }; const mine = mu.tunes.filter((t) => t.kind === k.sound.kind), t = mine.length && rnd() < 0.7 ? mine[Math.floor(rnd() * mine.length)] : null, L = knownIn(mu, k.sound);
  const step = t ? stepFor(k, t, easeOf(mu, t.kind, t), p, `playing “${t.name}” on ${the(k.name)}`.slice(0, 90)) : stepFor(k, fiddle(k.sound, L, Math.floor(now / 1000) % 100000), easeOf(mu, k.sound.kind, null), p, `trying ${the(k.name)}`.slice(0, 90)); return { sim: { ...upNow(sim, now), queue: [step] }, m: { ...m, music: { ...mu, lastAt: now } } };
}
// for the page
export function publicMusic(sim, m, now) {
  const mu = M(m), kit = (() => { try { return playables(sim, m, now).slice(0, 8); } catch (e) { return []; } })(), seg = sim.act && (sim.act.segs || []).find((g) => g.use === 'play' && g.play && now >= g.start && now < g.end);
  return { tunes: mu.tunes.slice(-40).map(({ heard, kind, playedAt, changedAt, ...t }) => t), kit: [...kit.map((k) => ({ id: k.id, name: k.name, sound: k.sound, knows: knownIn(mu, k.sound) })), ...(mu.plays.self ? [{ id: 'me', name: 'Himself', sound: SELF, knows: knownIn(mu, SELF) }] : [])], ...(seg ? { now: seg.doing.replace(/^(playing|trying) /, '') } : {}) };
}
export const span = (t) => lengthOf(t) * roundsOf(t); export const letters = NOTES;
