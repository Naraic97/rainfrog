// Keeping things in view: speech stays on the screen, and the camera finds a side with no tree in the way. The frog cannot change this file.
// a bubble stays wholly on the screen, under the card at the top: a long one gets wider first, and then scrolls itself slowly
export function keepOnScreen(el) {
  const card = document.getElementById('hud'), r = card && card.getBoundingClientRect(), W = window.innerWidth, top = (r && r.height > 0 && r.height < 200 && r.width > W * 0.6 ? r.bottom : 0) + 8;
  const long = el.textContent.length > 260; el.style.maxWidth = long ? `${Math.min(440, W - 48)}px` : ''; el.style.width = long ? 'max-content' : ''; el.style.fontSize = long ? '12px' : '';
  const room = Math.max(120, window.innerHeight * 0.5 - top); el.style.maxHeight = `${room}px`; el.style.overflow = 'hidden';
  if (el.textContent.length > 40 && !long) el.style.minWidth = '170px'; else el.style.minWidth = '';
  const w = el.offsetWidth / 2, h = el.offsetHeight, x = parseFloat(el.style.left), y = parseFloat(el.style.top);
  el.style.left = `${Math.max(w + 8, Math.min(W - w - 8, x))}px`; { const s = document.getElementById('sound'), q = s && s.getBoundingClientRect(), low = (q && q.height > 0 && q.top > window.innerHeight * 0.5 ? q.top : window.innerHeight - 90) - 6; el.style.top = `${Math.max(top + h, Math.min(low, y))}px`; }
  const over = el.scrollHeight - el.clientHeight; if (over > 2) { const u = (performance.now() / 1000) % (over / 14 + 10); el.scrollTop = Math.max(0, Math.min(over, (u - 5) * 14)); } else el.scrollTop = 0;
}
// the smallest turn from the way the camera wants to look that gives a clear view of him (T), and how much is in the way as it is
export function freeSide(tall, T, want, D, swing, yawNow) {
  const close = tall.filter((t) => Math.hypot(t.x - T.x, t.z - T.z) < D + 1.5);
  if (!close.length) return { best: 0, hidden: 0 };
  const inWay = (yaw) => { const dx = Math.sin(yaw), dz = Math.cos(yaw); let n = 0; for (const t of close) { const u = (t.x - T.x) * dx + (t.z - T.z) * dz; if (u > 0.4 && u < D + 0.6 && Math.abs((t.x - T.x) * dz - (t.z - T.z) * dx) < t.r + 0.35 + 0.35 * (1 - u / D)) n += 1; } return n; };
  let best = swing, score = inWay(want + swing) + Math.abs(swing) * 0.12 - 0.25; // it stays where it is unless somewhere is really better
  for (let k = 0; k <= 15; k++) for (const o of k ? [k * 0.2, -k * 0.2] : [0]) { const c = inWay(want + o) + Math.abs(o) * 0.12; if (c < score) { score = c; best = o; } }
  return { best, hidden: inWay(yawNow) };
}
