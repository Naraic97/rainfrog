// Spots on the radio's dial, as someone might write them in a note.
import { WAVES } from '../../docs/dial.js';
export const unitWave = (num, unit) => { const u = String(unit || '').toLowerCase(); if (u === 'lw') return 'LW'; if (u === 'mw') return 'MW'; if (u === 'fm') return 'FM'; if (u === 'sw') return 'SW'; if (u === 'khz') return num < 300 ? 'LW' : 'MW'; if (u === 'mhz') return num >= 87 ? 'FM' : 'SW'; return null; };
export function frequenciesIn(text) { const out = []; for (const m of String(text || '').matchAll(/(\d{1,5}(?:\.\d+)?)\s*(khz|mhz|lw|mw|fm|sw)\b/gi)) { const n = Number(m[1]), w = unitWave(n, m[2]); if (w && n >= WAVES[w].min - 1 && n <= WAVES[w].max + 1) out.push({ wave: w, freq: n }); } return out; }
