// While his head is not as it was, the whole island looks a little as it looks to him. Each thing has a look of its own:
// drink: it goes soft and comes sharp again, there are two of everything, and it leans like a boat. The strange mushroom (and the toad): colours turn, and whatever moves drags itself behind it. Smoke: only a little of the dragging.
// The dragging and the second picture are drawn on a sheet laid over the scene, at a third of its size, and there is no sheet when nothing is wrong. The frog cannot change this file.
const ease = (dt, r) => 1 - Math.exp(-dt * r);
export function want({ trip = null, high = null, drunk = null } = {}) {
  const odd = trip && trip.phase === 'peak' ? 1 : trip && trip.toad && trip.phase === 'rising' ? 0.75 : trip && trip.phase !== 'before' ? 0.4 : 0, d = drunk ? { glow: 0, merry: 0.35, wobbly: 0.8, legless: 1 }[drunk.phase] || 0 : 0;
  return { odd, drag: Math.max(odd, high && high.phase ? 0.35 : 0), drunk: d, sore: drunk && drunk.phase === 'sore' ? 1 : 0 };
}
export function makeSeeing(canvas) {
  const cur = { odd: 0, drag: 0, drunk: 0, sore: 0 }, still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches; let css = '', sheet = null, g = null;
  const off = () => { if (sheet) { sheet.remove(); sheet = null; g = null; } };
  return {
    now: cur,
    // how far the picture leans over, before it is drawn
    lean: (t) => (still ? 0 : cur.drunk * (0.045 * Math.sin(t * 0.55) + 0.018 * Math.sin(t * 1.27 + 1))),
    update(t, dt, state, skip = false, quick = false) {
      const w = want(state); for (const k of Object.keys(cur)) { cur[k] += (w[k] - cur[k]) * (quick ? 1 : ease(dt, 0.35)); if (Math.abs(cur[k]) < 0.004 && !w[k]) cur[k] = 0; }
      const swim = 0.45 + 0.55 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1), soft = Math.round(Math.max(0, cur.drunk * (0.5 + 2 * Math.max(0, swim))) * 5) / 5, bits = [];
      if (cur.odd > 0.02) bits.push(`saturate(${(1 + 0.55 * cur.odd).toFixed(2)}) hue-rotate(${Math.round(Math.sin(t * 0.35) * 16 * cur.odd)}deg)`);
      if (soft > 0.1) bits.push(`blur(${soft.toFixed(1)}px)`); if (cur.sore > 0.02) bits.push(`brightness(${(1 + 0.16 * cur.sore).toFixed(2)}) saturate(${(1 - 0.3 * cur.sore).toFixed(2)})`);
      const now = skip ? '' : bits.join(' '); if (now !== css) { css = now; canvas.style.filter = css; }
      if (skip || still || (cur.drag < 0.03 && cur.drunk < 0.15)) { off(); return; }
      if (!sheet) { sheet = document.createElement('canvas'); sheet.setAttribute('aria-hidden', 'true'); sheet.className = 'seeing'; sheet.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;'; canvas.after(sheet); g = sheet.getContext('2d'); }
      const W = Math.max(1, Math.round(canvas.width / 3)), H = Math.max(1, Math.round(canvas.height / 3)); if (sheet.width !== W || sheet.height !== H) { sheet.width = W; sheet.height = H; }
      if (cur.drag >= cur.drunk) { // what was there stays a while, and fades
        g.globalAlpha = 1 - Math.exp(-dt / (0.12 + 0.55 * cur.drag)); g.drawImage(canvas, 0, 0, W, H); sheet.style.opacity = (0.72 * Math.min(1, cur.drag * 1.3)).toFixed(2); sheet.style.filter = css;
      } else { // two of everything, sliding apart and together
        const by = cur.drunk * (0.012 + 0.026 * Math.max(0, Math.sin(t * 0.43))) * W; g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.drawImage(canvas, by, Math.sin(t * 0.6) * by * 0.3, W, H); sheet.style.opacity = (0.42 * Math.min(1, cur.drunk * 1.3)).toFixed(2); sheet.style.filter = '';
      }
    },
  };
}
