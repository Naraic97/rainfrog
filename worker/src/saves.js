// Copies of him, kept beside him, so that a bad day can be undone. One every few hours, and one a day kept for longer. A copy is only taken of something that is
// whole, so a broken him never pushes out a good one. He is told nothing of this, and there is no button for it on the page: putting one back takes the owner's
// passphrase and a word typed out in full (.github/workflows/restore.yml).
const H = 3600_000, EVERY = 6 * H, RECENT = 8, DAYS = 10, BEFORE = 3;
export const WORD = 'RESTORE';
const dayOf = (t) => new Date(t).toISOString().slice(0, 10);
export const sound = (sim, m) => !!(sim && sim.pos && Number.isFinite(sim.pos.x) && Number.isFinite(sim.pos.z) && sim.needs && Number.isFinite(sim.t) && m && Array.isArray(m.thoughts) && Array.isArray(m.events) && Array.isArray(m.creations) && m.started);
export const describe = (sim, m) => ({ name: m.name || null, thoughts: m.thoughts.length, made: m.creations.length, pack: (m.pack || []).length, lessons: (m.lessons || []).length, bytes: JSON.stringify(m).length });
// which copies stay: the last few, one for each of the last days, and the few taken just before something was put back
export function keepers(list) {
  const plain = list.filter((x) => x.why !== 'before').sort((a, b) => b.at - a.at), days = new Map(); for (const x of plain) days.set(dayOf(x.at), x); // the first one of each day
  const keep = new Set([...plain.slice(0, RECENT), ...[...days.values()].slice(0, DAYS), ...list.filter((x) => x.why === 'before').sort((a, b) => b.at - a.at).slice(0, BEFORE)]); return list.filter((x) => keep.has(x));
}
export async function save(storage, sim, m, now, why = 'time', reason = null) {
  if (!sound(sim, m)) return null; const list = (await storage.get('saves')) || [], one = { id: `s${now.toString(36)}`, at: now, why, ...(reason ? { reason } : {}), ...describe(sim, m) };
  await storage.put(`save:${one.id}:sim`, sim); await storage.put(`save:${one.id}:mind`, m); const all = [...list, one], keep = keepers(all); await storage.put('saves', keep);
  for (const x of all) if (!keep.includes(x)) { await storage.delete(`save:${x.id}:sim`); await storage.delete(`save:${x.id}:mind`); }
  return one;
}
export async function saveStep(storage, sim, m, now) { const list = (await storage.get('saves')) || [], last = Math.max(0, ...list.filter((x) => x.why !== 'before').map((x) => x.at)); return now - last >= EVERY ? save(storage, sim, m, now) : null; }
export const listSaves = async (storage) => ((await storage.get('saves')) || []).slice().sort((a, b) => b.at - a.at);
export async function restore(storage, id, word, now) {
  if (word !== WORD) return { error: `Nothing was changed. To put a copy back, type ${WORD} in full.` };
  const one = (await listSaves(storage)).find((x) => x.id === id); if (!one) return { error: 'Nothing was changed. There is no copy with that name.' };
  const sim = await storage.get(`save:${id}:sim`), m = await storage.get(`save:${id}:mind`); if (!sound(sim, m)) return { error: 'Nothing was changed. That copy is not whole.' };
  const cs = await storage.get('sim'), cm = await storage.get('mind'); const before = cs && cm ? await save(storage, cs, cm, now, 'before', 'restore') : null;
  // what he is told of the world outside is of now, and not of then
  await storage.put('sim', sim); await storage.put('mind', { ...m, memoryEpoch: Math.max(now, (Number.isSafeInteger(cm?.memoryEpoch) ? cm.memoryEpoch : 0) + 1), lastDispatchAt: cm && cm.lastDispatchAt || m.lastDispatchAt, day: cm && cm.day || m.day, thinksToday: cm ? cm.thinksToday : m.thinksToday, nextThinkAt: now, pendingTry: null, tryNext: [] });
  return { ok: true, restored: one, before };
}
