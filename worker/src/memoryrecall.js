// A sparse, bounded index for Mizzle's own past handwork. It does not index private
// conversations, other creatures' minds, or visitors' instructions. The archive keeps
// full records; these postings only provide candidates for a cheap, small recall.
import { stems } from './remember.js';
export const PREFIX = 'memory:v1:', INDEX = 'memory-index:v2:'; // v2: no search words from labels, one posting for each memory
export const epochOf = (m) => Number.isSafeInteger(m?.memoryEpoch) && m.memoryEpoch >= 0 ? m.memoryEpoch : 0;
const PICK = 3, QUERY = 10, TERMS = 16, POSTS = 48, OLDEST = 12, CHECK = 9, MAX_CHARS = 240;
const shortTerms = /\b(?:ash|mud|pot|bow|wet|dry|sap|yew|saw|mat|oil|tin|wax|dam|pit|peg|fur)\b/gi;
export function termsOf(text) { return [...new Set([...(String(text || '').match(shortTerms) || []).map((s) => s.toLowerCase()), ...stems(text)])]; }
export function experienceText(kind, record) {
  if (kind === 'lessons' && record?.by === 'hands') return typeof record.text === 'string' ? record.text : '';
  if (kind === 'goes' && typeof record?.did === 'string' && typeof record?.end === 'string') return `Tried: ${record.did}. Saw: ${record.end}`;
  return '';
}
// What is searched is only what happened, never the labels put round it ("Saw:" would otherwise file every try under saws).
function searchText(kind, record) { return kind === 'goes' && experienceText(kind, record) ? `${record.did} ${record.end}` : experienceText(kind, record); }
const one = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const clip = (s, n) => s.length <= n ? s : `${s.slice(0,n-1)}…`;
// Long descriptions must not crowd the actual result out of remembered attempts.
// Keep the original words, and distinguish the observation from the planned action.
export function recallLine(kind, record) {
  const full=one(experienceText(kind,record)); if (!full) return '';
  if (kind!=='goes' || full.length<=MAX_CHARS) return clip(full,MAX_CHARS);
  const did=one(record.did), end=one(record.end), room=MAX_CHARS-14;
  const method=Math.min(did.length,Math.max(70,room-Math.min(end.length,Math.ceil(room*0.6))));
  const budget=room-method, outcome=end.length<=budget?end:`${end.slice(0,Math.floor((budget-1)/2))}…${end.slice(-Math.ceil((budget-1)/2))}`;
  return `Tried: ${clip(did,method)}. Saw: ${outcome}`;
}

// The same words archived again (a lesson learned a second time) are still one memory.
const sameAs = (text) => { let h = 0x811c9dc5; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0; return `${text.length}.${h.toString(36)}`; };
const idOf = (p) => p.same || p.key;
const postKey = (epoch, term) => `${INDEX}${epoch}:${term}`;
const validKey = (key, epoch) => typeof key === 'string' && (key.startsWith(`${PREFIX}${epoch}:lessons:`) || key.startsWith(`${PREFIX}${epoch}:goes:`));
// Keep a small older sample as well as the newest postings. The full archive is not
// deleted when a term's index fills; this is intentionally not exhaustive search.
export async function addPostings(storage, epoch, records) {
  const by = new Map(), stats = { indexed: 0, indexFailed: 0 };
  for (const r of records) {
    const text = one(searchText(r.kind, r.record)), same = sameAs(text);
    for (const term of termsOf(text).slice(0, TERMS)) { if (!by.has(term)) by.set(term, []); by.get(term).push({ key: r.key, at: r.at, same }); }
  }
  const jobs = [...by];
  for (let i = 0; i < jobs.length; i += 16) await Promise.all(jobs.slice(i, i + 16).map(async ([term, add]) => {
    try {
      const k = postKey(epoch, term), raw = await storage.get(k), old = Array.isArray(raw) ? raw : [], map = new Map();
      for (const p of [...old, ...add]) {
        if (!validKey(p?.key, epoch) || !Number.isFinite(p.at)) continue;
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
export async function recall(storage, sim, m, now, enabled) {
  if (!enabled) return [];
  const epoch = epochOf(m), cue = recallCue(sim, m); if (cue.length < 2) return [];
  const lists = await Promise.all(cue.map(async (term) => { try { const r = await storage.get(postKey(epoch, term)); return Array.isArray(r) ? r.slice(0, POSTS) : []; } catch { return []; } }));
  const counts = new Map();
  for (const list of lists) {
    const seen = new Set();
    for (const p of list) {
      if (!validKey(p?.key, epoch) || !Number.isFinite(p.at) || p.at > now || seen.has(idOf(p))) continue; seen.add(idOf(p));
      const hit = counts.get(idOf(p)) || { key:p.key, at:p.at, n:0, score:0 }; if (p.at > hit.at) { hit.key = p.key; hit.at = p.at; } hit.n++; hit.score += 1 / Math.sqrt(Math.max(1,list.length)); counts.set(idOf(p), hit);
    }
  }
  const candidates = [...counts.values()].filter((x) => x.n >= 2).sort((a,b) => b.score - a.score || b.n-a.n || b.at-a.at).slice(0,CHECK);
  const records = await Promise.all(candidates.map(async (c) => { try { return await storage.get(c.key); } catch { return null; } }));
  const current = new Set([...(m.lessons || []).map((r) => one(experienceText('lessons',r))), ...(m.goes || []).map((r) => one(experienceText('goes',r)))]), query = new Set(cue), selected=[];
  for (const r of records) {
    if (!r || r.epoch !== epoch || !Number.isFinite(r.at) || r.at > now) continue;
    const full = one(experienceText(r.kind,r.record)); if (!full || current.has(full)) continue;
    if (termsOf(searchText(r.kind,r.record)).filter((t) => query.has(t)).length < 2) continue;
    const line = recallLine(r.kind,r.record);
    if (selected.includes(line)) continue; current.add(full); selected.push(line); if (selected.length >= PICK) break;
  }
  return selected;
}
