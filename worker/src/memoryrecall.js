// Sparse, bounded, separate indexes for each creature’s own completed experiences.
// Never index conversations, visitors’ instructions or the other creature’s memories.
// The archive keeps full records; postings only provide candidates for a cheap recall.
import { stems } from './remember.js';
export const PREFIX = 'memory:v1:', INDEX = 'memory-index:v2:', QUILL_INDEX = 'memory-index:quill:v1:'; // v2: no search words from labels, one posting for each memory
export const epochOf = (m) => Number.isSafeInteger(m?.memoryEpoch) && m.memoryEpoch >= 0 ? m.memoryEpoch : 0;
const PICK = 3, QUERY = 10, TERMS = 16, POSTS = 48, OLDEST = 12, CHECK = 9, MAX_CHARS = 240;
const shortTerms = /\b(?:ash|mud|pot|bow|wet|dry|sap|yew|saw|mat|oil|tin|wax|dam|pit|peg|fur)\b/gi;
export function termsOf(text) { return [...new Set([...(String(text || '').match(shortTerms) || []).map((s) => s.toLowerCase()), ...stems(text)])]; }
// Completed deed records come from the simulation, not the model's current plans or
// reflection. Routine sitting/dozing and an errand with no observed result are not evidence.
const Q_DEEDS = new Set(['make','gather','home','camp','nest','search','nosey','count','trip','campsleep','move','fetch','apart','guest','warm','hunt','dig','follow','swim','watch','own','errand']);
const Q_NO_RESULT = /^(?:Got there and had a good smell round\. It was much as he had left it\.|Went to it and stood there a while\. He is no further on with it than he was\.|Nosed about in it, and nothing was settled by it\.)$/;
const ownDeed = r => Q_DEEDS.has(r?.kind) && typeof r.what === 'string' && r.what.trim() && typeof r.came === 'string' && r.came.trim() && !Q_NO_RESULT.test(r.came.trim());
export function experienceText(kind, record) {
  if (kind === 'lessons' && record?.by === 'hands') return typeof record.text === 'string' ? record.text : '';
  if (kind === 'goes' && typeof record?.did === 'string' && typeof record?.end === 'string') return `Tried: ${record.did}. Saw: ${record.end}`;
  if (kind === 'quill.did' && ownDeed(record)) return `Did: ${record.what}. Saw: ${record.came}`;
  return '';
}
// What is searched is only what happened, never the labels put round it ("Saw:" would otherwise file every try under saws).
function searchText(kind, record) {
  if (kind === 'goes' && experienceText(kind, record)) return `${record.did} ${record.end}`;
  if (kind === 'quill.did' && ownDeed(record)) return `${record.what} ${record.came}`;
  return experienceText(kind, record);
}
const one = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const clip = (s, n) => s.length <= n ? s : `${s.slice(0,n-1)}…`;
// Long descriptions must not crowd the actual result out of remembered attempts.
// Keep the original words, and distinguish the observation from the planned action.
export function recallLine(kind, record) {
  const full=one(experienceText(kind,record)); if (!full) return '';
  if (!['goes','quill.did'].includes(kind) || full.length<=MAX_CHARS) return clip(full,MAX_CHARS);
  const did=one(kind==='goes'?record.did:record.what), end=one(kind==='goes'?record.end:record.came), room=MAX_CHARS-14;
  const method=Math.min(did.length,Math.max(70,room-Math.min(end.length,Math.ceil(room*0.6))));
  const budget=room-method, outcome=end.length<=budget?end:`${end.slice(0,Math.floor((budget-1)/2))}…${end.slice(-Math.ceil((budget-1)/2))}`;
  return `${kind==='goes'?'Tried':'Did'}: ${clip(did,method)}. Saw: ${outcome}`;
}

// The same words archived again (a lesson learned a second time) are still one memory.
const sameAs = (text) => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0; return `${text.length}.${h.toString(36)}`; };
const idOf = (p) => p.same || p.key;
const postKey = (epoch, term, actor = 'mizzle') => `${actor==='quill'?QUILL_INDEX:INDEX}${epoch}:${term}`;
const actorOf = kind => kind==='quill.did' ? 'quill' : 'mizzle';
const validKind = (kind, actor) => actor==='quill' ? kind==='quill.did' : ['lessons','goes'].includes(kind);
const validKey = (key, epoch, actor = 'mizzle') => typeof key === 'string' && (actor==='quill' ? key.startsWith(`${PREFIX}${epoch}:quill.did:`) : key.startsWith(`${PREFIX}${epoch}:lessons:`) || key.startsWith(`${PREFIX}${epoch}:goes:`));
// Keep a small older sample as well as the newest postings. The full archive is not
// deleted when a term's index fills; this is intentionally not exhaustive search.
export async function addPostings(storage, epoch, records) {
  const by = new Map(), stats = { indexed: 0, indexFailed: 0 };
  for (const r of records) {
    const actor = actorOf(r.kind), text = one(searchText(r.kind, r.record)), same = sameAs(text);
    if (!text || !validKind(r.kind,actor) || !validKey(r.key,epoch,actor) || !Number.isFinite(r.at)) continue;
    for (const term of termsOf(text).slice(0, TERMS)) { const k=postKey(epoch,term,actor); if (!by.has(k)) by.set(k,{actor,add:[]}); by.get(k).add.push({ key: r.key, at: r.at, same }); }
  }
  const jobs = [...by];
  for (let i = 0; i < jobs.length; i += 16) await Promise.all(jobs.slice(i, i + 16).map(async ([k, {actor,add}]) => {
    try {
      const raw = await storage.get(k), old = Array.isArray(raw) ? raw : [], map = new Map();
      for (const p of [...old, ...add]) {
        if (!validKey(p?.key, epoch, actor) || !Number.isFinite(p.at)) continue;
        const had = map.get(idOf(p)); if (!had || p.at > had.at || (p.at === had.at && p.key > had.key)) map.set(idOf(p), p); // the newest copy stands for it
      }
      const all = [...map.values()].sort((a, b) => a.at - b.at || a.key.localeCompare(b.key)), kept = all.length > POSTS ? [...all.slice(0, OLDEST), ...all.slice(-(POSTS - OLDEST))] : all;
      if (JSON.stringify(old) !== JSON.stringify(kept)) { await storage.put(k, kept); stats.indexed++; }
    } catch { stats.indexFailed++; }
  }));
  return stats;
}
export function recallCue(sim, m) {
  const intentions = (sim.queue || []).slice(0, 3).map((s) => [s.text, s.thing, s.doing, s.place, s.why].filter(Boolean).join(' '));
  const thoughts = (m.thoughts || []).slice(-2).reverse().map((t) => t.text), interests = [...(m.interests || [])].sort((a,b) => (b.strength || 0) - (a.strength || 0)).slice(0, 3).map((i) => i.name), held = (m.pack || []).slice(-6).map((i) => i.name);
  return termsOf([m.pendingTry?.req?.intent, ...intentions, ...thoughts, ...interests, ...held].filter(Boolean).join(' ')).slice(0, QUERY);
}
// At most QUERY term reads and CHECK record reads. No full archive scan and no AI call.
// Only two-term matches are eligible; suppress duplicates already in active memory.
export function quillCue(m) {
  const q=m.quill||{}, plan=q.plan&&!q.plan.done?q.plan.text:null, make=q.making||{}, doing=q.doing||{}, idea=q.idea||{};
  const thoughts=(q.thoughts||[]).filter(t=>!t.old).slice(-2).reverse().map(t=>t.text), interests=(q.interests||[]).slice().sort((a,b)=>(b.strength||0)-(a.strength||0)).slice(0,3).map(i=>i.name);
  const recent=(q.did||[]).filter(ownDeed).at(-1);
  return termsOf([plan,make.name,make.how,...(make.parts||[]).slice(0,3).map(p=>p.word),doing.text,doing.name,idea.use,...thoughts,...interests,recent?.what,recent?.came].filter(Boolean).join(' ')).slice(0,QUERY);
}
export async function recall(storage, sim, m, now, enabled) {
  return enabled ? queryRecall(storage,m,now,'mizzle',recallCue(sim,m),[...(m.lessons||[]).map(r=>one(experienceText('lessons',r))),...(m.goes||[]).map(r=>one(experienceText('goes',r)))]) : [];
}
export async function recallQuill(storage,m,now,enabled) {
  return enabled && m.quill ? queryRecall(storage,m,now,'quill',quillCue(m),(m.quill.did||[]).map(r=>one(experienceText('quill.did',r)))) : [];
}
async function queryRecall(storage,m,now,actor,cue,active) {
  const epoch=epochOf(m); if(cue.length<2) return [];
  const lists = await Promise.all(cue.map(async (term) => { try { const r = await storage.get(postKey(epoch, term, actor)); return Array.isArray(r) ? r.slice(0, POSTS) : []; } catch { return []; } }));
  const counts = new Map();
  for (const list of lists) {
    const seen = new Set();
    for (const p of list) {
      if (!validKey(p?.key, epoch, actor) || !Number.isFinite(p.at) || p.at > now || seen.has(idOf(p))) continue; seen.add(idOf(p));
      const hit = counts.get(idOf(p)) || { key:p.key, at:p.at, n:0, score:0 }; if (p.at > hit.at) { hit.key = p.key; hit.at = p.at; } hit.n++; hit.score += 1 / Math.sqrt(Math.max(1,list.length)); counts.set(idOf(p), hit);
    }
  }
  const candidates = [...counts.values()].filter((x) => x.n >= 2).sort((a,b) => b.score - a.score || b.n-a.n || b.at-a.at).slice(0,CHECK);
  const records = await Promise.all(candidates.map(async (c) => { try { return await storage.get(c.key); } catch { return null; } }));
  const current = new Set(active), query = new Set(cue), selected=[];
  for (const r of records) {
    if (!r || r.epoch !== epoch || !validKind(r.kind,actor) || !Number.isFinite(r.at) || r.at > now) continue;
    const full = one(experienceText(r.kind,r.record)); if (!full || current.has(full)) continue;
    if (termsOf(searchText(r.kind,r.record)).filter((t) => query.has(t)).length < 2) continue;
    const line = recallLine(r.kind,r.record);
    if (selected.includes(line)) continue; current.add(full); selected.push(line); if (selected.length >= PICK) break;
  }
  return selected;
}
