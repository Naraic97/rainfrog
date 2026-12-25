// Where the heron is at a moment and what it is about: it flies in, stands, wades a step at a time, strikes, and flies off. The island and the page both go by this, so they agree. No drawing here.
// What it is going to do is worked out ahead of time on the island (worker/src/heronwater.js) as a list: { do, start, end, and either where it stands (at, face) or the way it takes (path) }.
// The frog cannot change this file.
const smooth = (k) => k * k * (3 - 2 * k), FLY = 14_000, STEP = 0.42, still = { up: 0, fly: 0, walk: 0, gone: false };
// so far along a path of straight pieces
function along(path, u) {
  const L = path.map((p, i) => (i ? Math.hypot(p.x - path[i - 1].x, p.z - path[i - 1].z) : 0)); let left = L.reduce((a, b) => a + b, 0) * u;
  for (let i = 1; i < path.length; i++) { const a = path[i - 1], b = path[i]; if (left <= L[i] || i === path.length - 1) { const k = L[i] ? Math.min(1, left / L[i]) : 1; return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, yaw: L[i] > 0.02 ? Math.atan2(b.x - a.x, b.z - a.z) : null }; } left -= L[i]; }
  return { ...path[0], yaw: null };
}
export function heronAt(h, now) {
  if (!h) return null;
  if (h.phase === 'leaving') { // up steeply first, and then away
    if (!h.to) return null; const k = Math.max(0, (now - h.leaveAt) / FLY), a = h.away ?? Math.atan2(h.to.x, h.to.z) + 0.5, u = Math.min(1, k) ** 1.6; return { x: h.to.x + Math.sin(a) * 26 * u, z: h.to.z + Math.cos(a) * 26 * u, up: 9 * u ** 0.55, fly: k > 0 ? 1 : 0, yaw: a, walk: 0, do: 'leave', gone: k >= 1 };
  }
  if (h.segs && h.segs.length) {
    const s = h.segs.find((q) => now < q.end) || h.segs.at(-1), k = Math.max(0, Math.min(1, (now - s.start) / Math.max(1, s.end - s.start)));
    if (s.do === 'arrive' && now < s.start) return null; // on its way, and not in sight yet
    if (!s.path) return { ...still, x: s.at.x, z: s.at.z, yaw: s.face ?? null, do: s.do, got: s.got || 0, since: now - s.start };
    if (s.do === 'arrive' || s.do === 'hop') { const u = smooth(k), p = along(s.path, u), up = s.do === 'arrive' ? 9 * (1 - u) ** 0.55 : 5.5 * Math.sqrt(Math.max(0, 4 * u * (1 - u))); return { ...still, ...p, up, fly: (k > 0 || s.do === 'arrive') && k < 0.985 ? 1 : 0, do: k >= 1 ? 'watch' : s.do }; }
    const len = s.path.reduce((n, p, i) => n + (i ? Math.hypot(p.x - s.path[i - 1].x, p.z - s.path[i - 1].z) : 0), 0), n = Math.max(1, Math.round(len / STEP)), f = k * n, u = Math.min(1, (Math.floor(f) + smooth(f % 1)) / n); // one foot, and a wait, and the other
    return { ...still, ...along(s.path, u), walk: k > 0 && k < 1 ? 1 : 0, do: k >= 1 ? 'watch' : s.do };
  }
  if (!h.from || !h.to) return null;
  const k = Math.max(0, Math.min(1, (now - h.start) / Math.max(1, h.end - h.start))), arriving = h.start === h.came, u = smooth(k), dx = h.to.x - h.from.x, dz = h.to.z - h.from.z, up = arriving ? 9 * (1 - u) ** 1.3 : 0;
  return { ...still, x: h.from.x + dx * u, z: h.from.z + dz * u, up, fly: arriving && k < 0.97 ? 1 : 0, yaw: Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : null, walk: !arriving && k > 0 && k < 1 ? 1 : 0, do: 'watch' };
}
