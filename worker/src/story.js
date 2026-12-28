// His story: what he did for the first time, made, tried and failed at, found out, heard from the others and read. It is fed from what he really did, a minute at a time.
// It is only for the people who watch. He is never shown it.
import { craftsPublic } from './crafts.js';
import { SINCE, SINCE_TO } from './storysince.js';
export { SINCE, SINCE_TO };
import { triedAt, failed, wanted, outcome, alike, NOUNISH, RESTS } from './journey.js';
import * as life from '../../docs/life.js';
const H = 3600_000, clip = (t, n) => { t = String(t || '').trim(); return t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '').replace(/[,;:.]+$/, '')}…` : t; };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1), bare = (n) => String(n || '').replace(/^(?:a|an|the|some|his)\s+/i, ''), low = (s) => bare(s).toLowerCase().trim(), stop = (s) => (/[.!?…”]$/.test(s) ? s : `${s}.`);
// ---- the story: his firsts, what failed and what he found out. What happened before this was kept is written down from the copies of him
const D = (d, hm) => Date.parse(`2026-12-${d}T${hm}:00Z`);
export const PAST = [
  [18, '12:18', 'first', 'Woke on the island and set down three smooth stones.'], [18, '20:14', 'first', 'Made his first thing, the calls chime.'], [19, '12:04', 'first', 'Piled up the look-out cairn by the hill.'], [19, '14:29', 'first', 'Planted something by the shrine.'], [19, '23:13', 'first', 'Shaped the clay face, which set hard.'],
  [22, '15:07', 'first', 'Struck a sharp flake off his flint.'], [22, '17:10', 'failed', 'Struck it again and it broke into crumbs.'], [22, '17:23', 'first', 'Planted a willow cutting by the puddle.'],
  [23, '03:37', 'first', 'Drew on his burrow wall with charcoal.'], [23, '17:24', 'found', 'A vine knot tied round a heap of pebbles held when he pulled it.'], [23, '17:40', 'first', 'Shaved sticks into pegs with a flint flake.'], [23, '19:02', 'first', 'Lashed two sticks into a cross.'],
  [24, '03:55', 'first', 'Finished the wind screen across his burrow.'], [24, '10:06', 'failed', 'Rain had softened eleven clay things. He pushed them all back into one heap.'], [24, '13:54', 'failed', 'Tapped the pot with a stone to hear it ring. It only dented.'], [24, '14:17', 'found', 'Charcoal leaves dark marks on wet clay.'],
].map(([d, hm, kind, text]) => ({ at: D(d, hm), kind, text }));
export const PAST_TO = D(24, '14:22'), KEEP_STORY = { first: 220, made: 110, failed: 80, found: 110, told: 40, read: 60 };
// ---- the first time for each craft, said as what he did
const DID = {
  ember: 'Made a spark catch for the first time.', shave: 'Cut his first shavings and small wood.', drill: 'Worked out a bow drill.', keep: 'Kept a fire of his own going for the first time.', carryfire: 'Carried fire from one place to another for the first time.', cook: 'Cooked for the first time.', charcoal: 'Made charcoal for the first time.', lamp: 'Made his first light to carry.', lime: 'Burned stone to lime for the first time.', glass: 'Made glass for the first time.',
  claypot: 'Shaped clay for the first time.', fired: 'Fired clay hard for the first time.', kiln: 'Built his first kiln.', temper: 'Mixed grass into mud, so that it does not crack.', brick: 'Made his first bricks.', daub: 'Put up his first mud wall.', oven: 'Built his first oven.',
  cord: 'Twisted his first cord.', thread: 'Made his first fine thread.', knot: 'Tied his first knot that held.', weave: 'Wove something for the first time.', basket: 'Made his first basket.', backframe: 'Made his first frame to carry things on his back.', hemp: 'Made his first thread out of stalks.', cloth: 'Made his first cloth.', net: 'Made his first net.', pouch: 'Sewed something for the first time.', needle: 'Made his first needle.', skin: 'Worked a skin for the first time.', tan: 'Made leather for the first time.', felt: 'Made felt for the first time.',
  fell: 'Felled his first tree.', carve: 'Carved something for the first time.', joint: 'Joined wood for the first time.', bark: 'Made his first vessel out of bark.', glue: 'Made glue for the first time.', resin: 'Took resin off a pine for the first time.', tar: 'Got tar out of wood for the first time.', tarred: 'Kept water out with tar for the first time.', oil: 'Got clear oil out of resin for the first time.', bow: 'Made his first bow.', arrow: 'Made his first arrow.', tipped: 'Made his first arrow with a flint tip.', raft: 'Made something that floats him for the first time.',
  flake: 'Made his first sharp flake.', axe: 'Made his first axe.', haft: 'Put a handle on a tool for the first time.', spear: 'Made his first spear.', grind: 'Ground a stone smooth for the first time.', wall: 'Built his first dry stone wall.',
  paint: 'Made his first colours.', painted: 'Painted something he had made for the first time.', ashwater: 'Made slippery water out of ash for the first time.', slake: 'Turned burnt shells into white paste for the first time.', ashfeed: 'Fed a plant with ash for the first time.', picture: 'Drew his first picture.', papyrus: 'Made something to write on for the first time.', tally: 'Kept count of something for the first time.', program: 'Wrote his first program that runs by itself.',
  plant: 'Planted something for the first time.', harvest: 'Got something to eat or use out of a plant for the first time.', garden: 'Started his first garden.', blackmud: 'Fed the ground with black mud for the first time.', store: 'Stored food for the first time.', salt: 'Got salt out of the sea for the first time.', cure: 'Kept something with salt for the first time.', fish: 'Caught something out of the water for the first time.', trap: 'Made his first trap.', mushrooms: 'Learned to tell his mushrooms apart.',
  tea: 'Made his first hot drink of leaves.', ferment: 'Got something to bubble by itself.', wine: 'Made his first wine.', malt: 'Sprouted grain on purpose for the first time.', beer: 'Made his first beer.', hops: 'Kept a drink with bitter herbs for the first time.', vinegar: 'Made his first vinegar.',
  carry: 'Carried water for the first time.', channel: 'Led water where he wanted it for the first time.', dam: 'Built his first dam.', lever: 'Moved something with a lever or rollers for the first time.', wheel: 'Made his first wheel.', turning: 'Made something that water or wind turns.', balance: 'Made his first scales.',
  ore: 'Got metal out of rock for the first time.', forge: 'Worked metal hot for the first time.', mtool: 'Made his first metal tool.',
  music: 'Made his first instrument.', skindrum: 'Made his first drum with a tight skin.', shaker: 'Made his first thing to shake or clap.', rasp: 'Made his first thing to scrape for a sound.', potdrum: 'Made his first pot that booms.', blown: 'Made his first thing to blow.', strings: 'Made his first thing with a string that can sound.', scale: 'Got a row of different notes for the first time.', tune: 'Made up his first tune.', heart: 'Learned a tune by heart for the first time.', listener: 'Played to somebody for the first time.',
  house: 'Built his first shelter.', thatch: 'Made his first roof of reeds that keeps the rain out.', bed: 'Made his first bed.', door: 'Made his first door.', seat: 'Made his first furniture.',
};
export const saidOf = (i) => DID[i.id] || null;
// a place, by its name and one short look at it
const LOOK = /^(?:Came to a place he had never been before|Came across something he had never seen before): /, LOOKS = () => Object.values(life.PLACES).filter((p) => p.look);
const placeSaid = (look) => { const t = String(look || '').trim(), p = t && LOOKS().find((x) => x.look.startsWith(t.replace(/[…. ]+$/, '').slice(0, 60))), s = clip(t.split(/,\s+(?=(?:with|and|rows|a|under|dim|going)\b)/)[0], 130); return p ? `Found ${p.name} for the first time: ${stop(s)}` : `Came to a place he had never been before: ${stop(s)}`; };
// ---- what came of a try, in two sentences at most. The island says it of him already
const sentences = (t) => (String(t || '').match(/[^.!?]+[.!?]+|[^.!?]+$/g) || []).map((x) => x.trim()).filter(Boolean);
const HOLDING = /\s*(?:Now holding|Caught): [^.]*\.?/g;
const brief = (t) => { const s = sentences(String(t || '').replace(HOLDING, '')); let out = s[0] || ''; if (s[1] && out.length + s[1].length < 260) out += ` ${s[1]}`; return clip(out, 320); };
// what is gathered, or comes off a thing by the way, is not a thing he made
const PICKED = /^(?:gather|pick|pull up|dig|collect|catch|take|find|look for|get|open|unwrap)\b/i, SCRAPS = /\b(?:shavings|splinters|dust|chips|scraps?|ash|crumbs|powder|leavings|loose fibres|rough reed fibres|short pieces?|sticks? and twigs)\b|^(?:a book|one half|half)\b/i;
// a line about something that never was, and has since been put right on the island
const FALSE = /\b(?:rain drum|bright wire|speaker|stone foot|fire drill|tapping stone|bramble ring)\b/i;
const DRAWS = /^(?:draw|hold the charcoal|mark|sketch)\b/i; // a drawing has a line of its own
const IDLE = /^(?:play(?:ing)?|laid|went round|feel|look|listen|hold|sit)\b/i;
// what he set out to do, up to where he says what he will do if it works, and never left hanging on a small word
export const aim = (s) => { let t = String(s || '').replace(/^(?:once|when|after)\b[^,]*,\s*I (?:will|mean to|want to|hope to)\s+/i, '').replace(/(?:;|,|\.) I will\b[^]*$/, '').replace(/,? before I\b[^]*$/, '').replace(/(?:[.,;]| and)?\s+(?:and\s+)?(?:(?:lean|blow)\b[^,.]*\s)?if (?:a|the|it)\b[^]*$/i, '').replace(/(?:[.,;]| and)?\s+(?:and\s+)?blow gently if\b[^]*$/i, '').replace(/,? (?:carefully, )?so (?:that )?I\b[^]*$/i, '').replace(/^(?:trying|try)\s+(?:to\s+)?/i, '').replace(/[….,;:\s]+$/, ''), was; do { was = t; t = t.replace(/[,;]?\s+(?:a|an|the|to|and|with|if|so|of|in|on|what|its|his)$/i, ''); } while (t !== was); return t; };
const TIDY = (s) => s.replace(/…\.+/g, '…').replace(/\bwhere your fire was\b/g, 'where his fire was');
const LIT = /\b(?:small|little) flame (?:stood|came|rose|sprang|leapt)|\btook fire\b|\ba flame (?:runs?|ran)\b/i;
// what came of it: not what he did over again, where something else is told as well
const came = (t) => { const o = outcome(t); if (!/^He\b/.test(o)) return o; const rest = sentences(String(t.what || '').replace(HOLDING, '')).filter((x) => !/^He\b/.test(x)).slice(0, 2).join(' '); return clip(rest || o, 240); };
// a line that opens on “it” or “them” needs to say what he was at
const LOOSE = /^(?:It|They|That|The (?:spin|cap|peg|point|place|cut|end)|He \w+ (?:at |on |up )?(?:it|them))\b/;
const tryText = (t) => { const w = aim(wanted(t)); return stop(clip(`${NOUNISH.test(wanted(t)) || /^(?:the|a|an)\b/i.test(w) ? 'Tried' : 'Tried to'} ${w}. ${came(t)}`, 420)); };
// ---- one try, as the story has it
export function ofTry(t) {
  const at = triedAt(t), made = (t.made || []).filter((n) => n && !SCRAPS.test(n) && !PICKED.test(wanted(t)) && !FALSE.test(n));
  if (made.length) return { at, kind: 'made', text: `Made ${made.map((n) => (/^(?:a|an|the|his|some|two|three|four)\b/i.test(n) ? n : `${/s$/i.test(n) && !/ss$/i.test(n) ? 'some' : /^[aeiou]/i.test(n) ? 'an' : 'a'} ${n}`)).join(' and ')}. ${brief(t.what)}`, names: made.map(low) };
  if (RESTS.test(String(t.intent || '')) || DRAWS.test(wanted(t)) || FALSE.test(t.what || '')) return null;
  if (LIT.test(t.what || '')) return { at, kind: 'made', text: clip(`Got a fire going. ${sentences(t.what).slice(0, 2).join(' ')}`, 420), key: brief(t.what) };
  if (failed(t)) return { at, kind: 'failed', text: tryText(t), key: `${wanted(t)} ${outcome(t)}` };
  return IDLE.test(wanted(t)) || !t.what ? null : { at, kind: 'found', text: LOOSE.test(brief(t.what)) ? clip(`${NOUNISH.test(wanted(t)) ? 'Tried' : 'Tried to'} ${aim(wanted(t))}. ${brief(t.what)}`, 420) : brief(t.what), key: brief(t.what) };
}
// ---- one line of his day log
const notHis = (t) => sentences(t).filter((s) => !/\b(?:I|my|me|myself|I'm)\b/.test(s)).slice(0, 2).join(' ');
export function ofEvent(e) {
  const l = String(e.label || ''), at = e.t; let x;
  if (e.kind === 'learned') return /^took from /.test(l) ? (/^took from “?None/.test(l) ? null : { at, kind: 'read', text: `${cap(l)}${e.text ? `: ${e.text}` : ''}` }) : { at, kind: 'found', text: stop(`${cap(l)}${e.text ? `: ${e.text}` : ''}`) };
  if (e.kind === 'fire') return /^made fire/.test(l) ? { at, kind: 'first', text: 'Made fire for the first time.' } : null;
  if (e.kind === 'found') {
    if (/^came to a place|^came across something he had never/.test(l)) return { at, kind: 'first', text: placeSaid(e.text) };
    if (/^laid out /.test(l)) return { at, kind: 'found', text: `${cap(l)}. ${brief(e.text)}`, once: 'laid out' };
    if ((x = /^came across (.+?)(?: (lying|growing|standing) (.+))?$/.exec(l))) return { at, kind: 'found', text: stop(`Came across ${x[1]}${x[3] ? ` ${x[3]}` : ''}${e.text ? `. ${sentences(e.text)[0]}` : ''}`), once: low(x[1]) };
    return { at, kind: 'found', text: stop(`${cap(l)}${e.text ? `. ${brief(e.text)}` : ''}`), once: low(l) };
  }
  if (e.kind === 'talk' && (x = /^talked with (.+?) about (.+)$/.exec(l)) && x[1] !== 'Quill') return { at, kind: 'first', text: `Talked with ${x[1]} for the first time, about ${x[2].charAt(0).toLowerCase()}${x[2].slice(1)}.`, once: `talked with ${x[1]}` };
  if (e.kind === 'workshop' && !FALSE.test(l)) {
    if ((x = /^(?:Put|Used|Changed) (.+?) (?:together with .+? and made|to make|into) ([^.]+)(?:\.|$)/.exec(l))) return { at, kind: 'made', text: `Made ${/^(?:a|an|the|his|some|two)\b/i.test(x[2]) ? '' : 'a '}${clip(x[2], 60)}, out of ${/^(?:a|an|the|his|some|two)\b/i.test(x[1]) ? '' : 'the '}${x[1]}.`, names: [low(x[2])] };
    if ((x = /^Took (.+?) apart(?:\. ([^]*))?$/.exec(l))) return { at, kind: 'found', text: `Took ${/^(?:a|an|the|his|some)\b/i.test(x[1]) ? '' : 'the '}${x[1]} apart to see what was in it. ${notHis(x[2])}`.trim() };
    if ((x = /^Looked closely at (.+?): ([^]*)$/.exec(l)) && notHis(x[2])) return { at, kind: 'found', text: `Looked closely at ${/^(?:a|an|the|his|some|two)\b/i.test(x[1]) ? '' : 'the '}${x[1]}. ${notHis(x[2])}`, once: `looked ${low(x[1])}` };
  }
  return null;
}
// ---- what his hands and his friends taught him, for the tries that are too long ago to be remembered themselves
export function ofLesson(l) {
  const at = l.at, s = String(l.text || ''), k = s.indexOf(': ');
  if (l.by === 'friend') return { at, kind: 'told', text: stop(cap(s)) };
  if (l.by !== 'hands' || k < 0 || FALSE.test(s) || /^(?:playing|laid|went round)\b/i.test(s)) return null;
  return ofTry({ t: at, intent: s.slice(0, k), what: s.slice(k + 2), made: [] });
}
// ---- what the story had before was sometimes put clumsily: each line is said as it would be now
const FROM_LABEL = () => new Map(craftsPublic({ events: [], creations: [], pack: [] }).flatMap((g) => g.items).map((i) => [i.label, DID[i.id]]));
export function mendStory(list) {
  const by = FROM_LABEL(), out = [];
  for (const s of list) {
    if (/found a thin skin stretched inside|^Tied that skin over/.test(s.text || '')) continue; // the skin never was: it has been put right on the island
    let x, t = String(s.text || '');
    if (s.kind === 'first' && (x = /^Found out ([^]+?)(?:: [^:]*)?\.$/.exec(t)) && by.get(x[1])) t = by.get(x[1]);
    else if (s.kind === 'first' && LOOK.test(t)) t = placeSaid(t.replace(LOOK, ''));
    else if (s.kind === 'first') t = stop(t);
    if (s.kind === 'failed' && (x = /^Tried(?: to)? ([^]*)$/.exec(t))) {
      let r = x[1].replace(/^(?:(?:once|when|after|while)\b[^,]*,\s*)?(?:I|he) (?:mean|want|will|hope)(?: to)?\s+/i, ''); if (/^(?:warm\w*|rest\w*|sit\w*) (?:his|down|up|my|near)\b/i.test(r)) continue;
      r = r.replace(/^feed the glow/i, 'feed the glow').replace(/^bow drill\b/i, 'use the bow drill'); t = `${NOUNISH.test(r) ? 'Tried' : 'Tried to'} ${r}`; }
    t = TIDY(t);
    if (s.kind === 'read' && /^Took from “?None/.test(t)) continue;
    out.push(t === s.text ? s : { ...s, text: t });
  }
  return out;
}
// each kind has its own room, so that what he read never pushes out what he did
const kept = (list) => { const by = {}; for (const s of list) (by[s.kind] ||= []).push(s); return Object.entries(by).flatMap(([k, l]) => (l.length > (KEEP_STORY[k] || 60) ? l.slice(-(KEEP_STORY[k] || 60)) : l)).sort((a, b) => a.at - b.at); };
const V = 2, DAYS = 24 * H;
export function storyStep(sim, m, now) {
  // one who began after these days has a story of his own from the start
  const mine = (m.started || now) < D(19, '00:00'), start = mine ? PAST_TO : m.started || now, again = m.storyV !== V, from = again ? (mine ? SINCE_TO : start) : m.storyAt || start, fresh = [];
  if (!again && now - (m.storyAt || 0) < 30_000) return m;
  const old = again ? mendStory(m.story || (mine ? PAST : [])).filter((s) => !mine || s.at <= PAST_TO || s.at > SINCE_TO) : m.story || [], past = again && mine ? SINCE : [];
  const all = () => [...old, ...past, ...fresh], put = (x) => {
    if (!x || !(x.at > from) || x.at > now || !x.text) return; const L = all(), near = (d) => L.filter((s) => Math.abs(s.at - x.at) < d);
    if (near(2 * 60_000).some((s) => s.kind === x.kind && (s.text === x.text || alike(s.text, x.text)))) return;
    if (x.once && L.some((s) => s.once === x.once || (s.kind === x.kind && s.text.toLowerCase().startsWith(x.text.toLowerCase().slice(0, 28))))) return;
    if (x.names && x.names.every((n) => near(3 * DAYS).some((s) => s.kind === 'made' && s.text.toLowerCase().includes(n)))) return;
    if (x.key && near(x.kind === 'failed' ? 12 * H : 2 * DAYS).some((s) => ['failed', 'found'].includes(s.kind) && alike(s.text, x.key))) return;
    const { names, key, ...keep } = x; fresh.push({ ...keep, text: clip(TIDY(keep.text), x.kind === 'read' ? 900 : 480) });
  };
  const cr = m.crafted || {}; for (const i of craftsPublic(m).flatMap((g) => g.items)) if (i.done && cr[i.id] && !all().some((s) => s.kind === 'first' && s.text === DID[i.id])) put({ at: cr[i.id], kind: 'first', text: DID[i.id] || `Found out ${i.label}.` });
  const T = m.tries || []; for (const t of T) put(ofTry(t));
  for (const l of m.lessons || []) if (l.by === 'friend' || !T.some((t) => triedAt(t) === l.at)) put(ofLesson(l));
  for (const e of m.events || []) put(ofEvent(e));
  for (const c of m.creations || []) if (c.kind !== 'plant' && !FALSE.test(c.name || '')) put({ at: c.madeAt || 0, kind: 'made', text: `Made ${/^(?:a|an|the|his)\b/i.test(c.name || '') ? '' : 'the '}${c.name || c.kind}.`, names: [low(c.name || c.kind)] });
  for (const a of m.art || []) put({ at: a.at || 0, kind: 'made', text: `Drew “${a.title}”.` });
  if (!fresh.length && !again && now - m.storyAt < 10 * 60_000) return m;
  const { storyAll, ...o } = m; return { ...o, storyV: V, story: fresh.length || again || !m.story ? kept(all().sort((a, b) => a.at - b.at)) : m.story, storyAt: now };
}
