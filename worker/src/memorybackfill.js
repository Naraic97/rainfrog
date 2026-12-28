// Recover firsthand handwork from the private, full automatic saves, never by restoring them.
// One pass of the copies present when recovery begins, oldest first before retention removes them.
// No public snapshots (which have no trustworthy epoch), conversations, reading or model calls.
import { archiveKey } from './memoryarchive.js';
import { INDEX, epochOf, experienceText, addPostings } from './memoryrecall.js';
import { keepGoes } from './knowhow.js';

export const BACKFILL_PREFIX = 'memory-backfill:v1:', BACKFILL_EVERY = 60_000, BACKFILL_SCAN = 64, BACKFILL_BATCH = 8;
const DAYS = 30 * 86400_000, MAX_SAVES = 24, MAX_RECORD = 8192;
const stamp = (r) => r?.at ?? r?.t;
const validTime = (at, start, end) => Number.isSafeInteger(at) && at >= start && at <= end;
const array = (s) => Array.isArray(s) ? s : [];
const goodEpoch = (m, epoch) => (m.memoryEpoch === undefined || Number.isSafeInteger(m.memoryEpoch) && m.memoryEpoch >= 0) && epochOf(m) === epoch;

// Older snapshots may predate the compact goes history. Use the existing deterministic
// keepGoes conversion on the recorded tries only; do not infer a missing result or use event prose.
export function candidates(saved, at) {
  const goes = array(saved.goes), existing = new Set(goes.map(stamp));
  const tries = array(saved.tries).filter(t => validTime(t?.t, saved.started, at) && typeof t.intent === 'string' && t.intent.trim() && typeof t.what === 'string' && t.what.trim() && !existing.has(t.t)).sort((a,b) => a.t-b.t);
  const derived = keepGoes({ tries, goes: [], goesAt: 0 }).goes;
  return [...array(saved.lessons).map(record => ({kind:'lessons',record,source:'lessons'})), ...goes.map(record => ({kind:'goes',record,source:'goes'})), ...derived.map(record => ({kind:'goes',record,source:'tries'}))]
    .filter(({kind,record}) => validTime(stamp(record), saved.started, at) && experienceText(kind,record).trim() && (kind !== 'goes' || record.did.trim() && record.end.trim()) && new TextEncoder().encode(JSON.stringify(record)).length <= MAX_RECORD);
}
const view = (p, epoch, status) => ({ epoch, status, copies: p.copies, checkedCopies: p.copy, skippedCopies: p.skippedCopies, scanned: p.scanned, imported: p.imported, existing: p.existing, active: p.active, fromTries: p.fromTries, indexWrites: p.indexWrites, failures: p.failures, oldest: p.oldest, newest: p.newest, doneAt: p.doneAt });

export async function backfillStep(storage, m, now, enabled) {
  if (!enabled || INDEX !== 'memory-index:v2:' || !validTime(m?.started, 1, now)) return null;
  const epoch = epochOf(m); if (!goodEpoch(m, epoch)) return null;
  const key = `${BACKFILL_PREFIX}${epoch}:${m.started}`;
  let p = await storage.get(key);
  if (!p) {
    const all = array(await storage.get('saves'));
    // Before epoch tracking was introduced, restores still kept a 'before' copy. Do
    // not assume older epoch-zero saves belong to the surviving branch across it.
    const legacyCut = epoch === 0 ? Math.max(0,...all.filter(s => s?.why === 'before' && validTime(s.at,m.started,now)).map(s=>s.at)) : 0;
    const saves = all.filter(s => s?.why === 'time' && typeof s.id === 'string' && /^s[a-z0-9]+$/.test(s.id) && validTime(s.at, Math.max(m.started, now-DAYS, legacyCut+1), now)).sort((a,b) => a.at-b.at).slice(0,MAX_SAVES).map(({id,at}) => ({id,at}));
    p = { saves, copies:saves.length, copy:0, offset:0, skippedCopies:0, scanned:0, imported:0, existing:0, active:0, fromTries:0, indexWrites:0, failures:0, oldest:null, newest:null, doneAt:null, nextAt:0 };
    await storage.put(key,p);
  }
  if (p.doneAt !== null) return view(p,epoch,'done');
  if (now < p.nextAt) return null;
  try {
    // Save a tiny pending batch before writing. If any write or posting fails, replay it
    // even if the original save has since expired; the existing archive records stay intact.
    if (!p.pending && p.copy < p.saves.length) {
      const source = p.saves[p.copy], saved = await storage.get(`save:${source.id}:mind`);
      if (!saved || saved.started !== m.started || !goodEpoch(saved,epoch)) {
        p = {...p, copy:p.copy+1, offset:0, skippedCopies:p.skippedCopies+1};
      } else {
        const list = candidates(saved,source.at), active = new Set(candidates(m,now).map(({kind,record}) => `${kind}:${JSON.stringify(record)}`));
        const batch = []; let i = p.offset, exists = 0, kept = 0;
        while (i < list.length && i-p.offset < BACKFILL_SCAN && batch.length < BACKFILL_BATCH) {
          const {kind,record,source:field} = list[i++], text = JSON.stringify(record), at = stamp(record);
          if (active.has(`${kind}:${text}`)) { kept++; continue; }
          const recordKey = await archiveKey(epoch,kind,at,text);
          if (batch.some(x => x.key === recordKey) || await storage.get(recordKey)) { exists++; continue; }
          batch.push({ key:recordKey, kind, epoch, at, archivedAt:now, record, recoveredFrom:{id:source.id, at:source.at, field} });
        }
        p = {...p, pending:batch, advance:{copy:i>=list.length?p.copy+1:p.copy, offset:i>=list.length?0:i, scanned:p.scanned+i-p.offset, existing:p.existing+exists, active:p.active+kept}};
        await storage.put(key,p);
      }
    }
    if (p.pending) {
      for (const {key:k,...value} of p.pending) if (!await storage.get(k)) await storage.put(k,value);
      const stats = await addPostings(storage,epoch,p.pending);
      if (stats.indexFailed) throw Error('historical postings failed');
      const dates = p.pending.map(r=>r.at), {pending,advance,...prior} = p;
      p = {...prior,...advance, imported:p.imported+pending.length, fromTries:p.fromTries+pending.filter(r=>r.recoveredFrom.field==='tries').length, indexWrites:p.indexWrites+stats.indexed, oldest:dates.length?Math.min(p.oldest??Infinity,...dates):p.oldest, newest:dates.length?Math.max(p.newest??0,...dates):p.newest};
    }
    p = {...p,nextAt:now+BACKFILL_EVERY,doneAt:p.copy>=p.saves.length?now:null};
    await storage.put(key,p);
    return view(p,epoch,p.doneAt===null?'running':'done');
  } catch {
    // Reload the last persisted checkpoint (not an in-memory cursor advanced after a failed put).
    const last = await storage.get(key);
    const retry = {...last, failures:last.failures+1, nextAt:now+BACKFILL_EVERY};
    await storage.put(key,retry);
    return view(retry,epoch,'retry');
  }
}
