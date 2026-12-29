// Keep retired experience outside the active mind, without changing what either animal thinks.
// The separate key per version avoids growing one huge value or requiring an ever-growing index.
// Archive contents are never returned by /state or printed in logs. Separately gated recall uses only eligible handwork.
import { PREFIX, epochOf, addPostings } from './memoryrecall.js';
export { PREFIX };
const FIELDS = {
  thoughts: (m) => m.thoughts,
  lessons: (m) => m.lessons,
  diary: (m) => m.diary,
  goes: (m) => m.goes,
  talks: (m) => m.talks,
  'quill.thoughts': (m) => m.quill?.thoughts,
  'quill.journal': (m) => m.quill?.journal,
  'quill.talks': (m) => m.quill?.talks,
  'quill.did': (m) => m.quill?.did,
};
const enc = new TextEncoder();
const stamp = (r) => { const t = r?.at ?? r?.t; return Number.isFinite(t) && t >= 0 ? Math.trunc(t) : 0; };
const payload = (r) => r && typeof r === 'object' ? JSON.stringify(r) : null;
async function hash(s) { return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))), (b) => b.toString(16).padStart(2, '0')).join(''); }

// Identical record keys for automatic retirement and historical recovery.
export async function archiveKey(epoch, kind, at, text) {
  return `${PREFIX}${epoch}:${kind}:${String(at).padStart(13, '0')}:${await hash(text)}`;
}

// Retention happens in several systems, not only in steady.fit. Observe history-array references
// at the existing step boundaries, then compare to the final active mind. Arrays are replaced
// rather than spliced by these history writers. Changed versions are kept too, for provenance.
export function memoryArchive(enabled) {
  const seen = new Map();
  return {
    observe(m) {
      if (!enabled || !m) return;
      for (const [kind, get] of Object.entries(FIELDS)) {
        const list = get(m); if (!Array.isArray(list)) continue;
        if (!seen.has(kind)) seen.set(kind, new Set());
        seen.get(kind).add(list);
      }
    },
    async retire(storage, next, now) {
      const stats = { written: 0, failed: 0, bytes: 0, indexed: 0, indexFailed: 0 };
      if (!enabled) return stats;
      const todo = [], epoch = epochOf(next), stored = [];
      for (const [kind, lists] of seen) {
        const active = FIELDS[kind](next);
        if (lists.size === 1 && lists.has(active)) continue; // no history change at all
        const known = new Set((Array.isArray(active) ? active : []).map(payload));
        for (const list of lists) for (const r of list) {
          const text = payload(r); if (!text || known.has(text)) continue;
          known.add(text); todo.push({ kind, text, at: stamp(r) });
        }
      }
      // Small batches, not an unbounded Promise.all. The content hash makes retry idempotent.
      // Existing live-memory retention is left unchanged if storage is unavailable; count failures.
      for (let i = 0; i < todo.length; i += 16) {
        await Promise.all(todo.slice(i, i + 16).map(async ({ kind, text, at }) => {
          try {
            const key = await archiveKey(epoch, kind, at, text);
            const value = { kind, epoch, at, archivedAt: now, record: JSON.parse(text) };
            await storage.put(key, value); stored.push({ ...value, key }); stats.written++; stats.bytes += enc.encode(JSON.stringify(value)).length;
          } catch { stats.failed++; }
        }));
      }
      Object.assign(stats, await addPostings(storage, epoch, stored));
      return stats;
    },
  };
}
