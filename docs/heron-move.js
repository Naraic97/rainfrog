// Where the heron is at a moment: it flies in, walks a step at a time, and flies off. The island and the page both go by this, so they agree. No drawing here.
// The frog cannot change this file.
const smooth = (k) => k * k * (3 - 2 * k), FLY = 14_000;
export function heronAt(h, now) {
  if (!h || !h.from || !h.to) return null;
  if (h.phase === 'leaving') { const k = Math.max(0, (now - h.leaveAt) / FLY), a = Math.atan2(h.to.x, h.to.z) + 0.5, u = Math.min(1, k) ** 1.6; return { x: h.to.x + Math.sin(a) * 26 * u, z: h.to.z + Math.cos(a) * 26 * u, up: 9 * u, fly: 1, yaw: a, walk: 0, gone: k >= 1 }; }
  const k = Math.max(0, Math.min(1, (now - h.start) / Math.max(1, h.end - h.start))), arriving = h.start === h.came, u = smooth(k), dx = h.to.x - h.from.x, dz = h.to.z - h.from.z, up = arriving ? 9 * (1 - u) ** 1.3 : 0;
  return { x: h.from.x + dx * u, z: h.from.z + dz * u, up, fly: arriving && k < 0.97 ? 1 : 0, yaw: Math.hypot(dx, dz) > 0.05 ? Math.atan2(dx, dz) : null, walk: !arriving && k > 0 && k < 1 ? 1 : 0, gone: false };
}
