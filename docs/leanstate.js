// How he is right now, from the part of him that is always on. Only what has changed since the last time is sent, and it is put together with the rest here (worker/src/lean.js).
// The frog cannot change this file.
let had = {}, marks = {};
export async function readState(url) {
  const r = await fetch(`${url}/state?have=${Object.values(marks).join('.')}`, { cache: 'no-store' }); if (!r.ok) return null; const d = await r.json(); if (!d || !d._marks) return d;
  const { _marks, _same, ...now } = d; for (const k of _same || []) { if (had[k] === undefined || marks[k] !== _marks[k]) { marks = {}; had = {}; return null; } now[k] = had[k]; } // out of step: the whole of it, next time
  had = {}; for (const k of Object.keys(_marks)) had[k] = structuredClone(now[k]); marks = _marks; return now;
}
