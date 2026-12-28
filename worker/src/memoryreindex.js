// Rebuild the v2 posting index from the immutable archive, a little at a time.
// This does not change the archived records, active mind, or recall setting.
import { PREFIX, INDEX, epochOf, experienceText, addPostings } from './memoryrecall.js';

export const REINDEX_PREFIX = 'memory-reindex:v2:', REINDEX_BATCH = 4, REINDEX_EVERY = 5 * 60_000;
const KINDS = ['lessons', 'goes'];
const fresh = () => ({ phase: 0, after: null, scanned: 0, eligible: 0, skipped: 0, indexWrites: 0, failures: 0, nextAt: 0, doneAt: null });
// Only operational counters and status leave this module; the cursor remains private.
const progress = (p, epoch, status) => ({ epoch, status, scanned: p.scanned, eligible: p.eligible, skipped: p.skipped, indexWrites: p.indexWrites, failures: p.failures, doneAt: p.doneAt });

export async function reindexStep(storage, m, now, enabled) {
  if (!enabled || INDEX !== 'memory-index:v2:') return null; // a later index version needs its own migration
  const epoch = epochOf(m), key = `${REINDEX_PREFIX}${epoch}`;
  const p = (await storage.get(key)) || fresh();
  if (p.doneAt != null) return progress(p, epoch, 'done');
  if (now < p.nextAt) return null;
  const kind = KINDS[p.phase], prefix = `${PREFIX}${epoch}:${kind}:`;
  // If a read or any of the index writes fails, keep the last successful cursor.
  // A retry may encounter postings already written; addPostings is idempotent.
  let writes = 0;
  try {
    if (!kind || (p.after && !p.after.startsWith(prefix))) throw Error('invalid reindex checkpoint');
    const page = await storage.list({ prefix, limit: REINDEX_BATCH, ...(p.after ? { startAfter: p.after } : {}) });
    if (!(page instanceof Map) || page.size > REINDEX_BATCH) throw Error('invalid reindex page');
    const entries = [...page];
    if (entries.some(([k]) => !k.startsWith(prefix) || (p.after && k <= p.after))) throw Error('invalid reindex range');
    const records = entries.flatMap(([k, v]) => v && v.epoch === epoch && v.kind === kind && Number.isFinite(v.at) && v.at >= 0 && experienceText(kind, v.record) ? [{ ...v, key: k }] : []);
    const stats = records.length ? await addPostings(storage, epoch, records) : { indexed: 0, indexFailed: 0 };
    writes = stats.indexed;
    if (stats.indexFailed) throw Error('index write failed');
    // list() is ordered; a full page needs another batch, a short page finishes this kind.
    const end = page.size < REINDEX_BATCH, phase = p.phase + (end ? 1 : 0);
    const next = { ...p, phase, after: end ? null : entries.at(-1)[0], scanned: p.scanned + page.size, eligible: p.eligible + records.length, skipped: p.skipped + page.size - records.length, indexWrites: p.indexWrites + writes, nextAt: now + REINDEX_EVERY, doneAt: phase >= KINDS.length ? now : null };
    await storage.put(key, next);
    return progress(next, epoch, next.doneAt === null ? 'running' : 'done');
  } catch {
    const retry = { ...p, failures: p.failures + 1, indexWrites: p.indexWrites + writes, nextAt: now + REINDEX_EVERY };
    await storage.put(key, retry);
    return progress(retry, epoch, 'retry');
  }
}
