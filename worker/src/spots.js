// Spots on the radio's dial, as someone might write them in a note.
import { WAVES } from '../../docs/dial.js';
export const unitWave = (num, unit) => { const u = String(unit || '').toLowerCase(); if (u === 'lw') return 'LW'; if (u === 'mw') return 'MW'; if (u === 'fm') return 'FM'; if (u === 'sw') return 'SW'; if (u === 'khz') return num < 300 ? 'LW' : 'MW'; if (u === 'mhz') return num >= 87 ? 'FM' : 'SW'; return null; };
export function frequenciesIn(text) { const out = []; for (const m of String(text || '').matchAll(/(\d{1,5}(?:\.\d+)?)\s*(khz|mhz|lw|mw|fm|sw)\b/gi)) { const n = Number(m[1]), w = unitWave(n, m[2]); if (w && n >= WAVES[w].min - 1 && n <= WAVES[w].max + 1) out.push({ wave: w, freq: n }); } return out; }
// "the soul station at 90.5": a bare number after "at" or "to", in the range printed on the FM scale, is a spot on the dial too
export function spotsWanted(text) { const out = frequenciesIn(text); for (const m of String(text || '').matchAll(/\b(?:at|to|on|near|around)\s+(\d{2,3}\.\d)\b(?!\s*(?:khz|mhz|lw|mw|fm|sw))/gi)) { const n = Number(m[1]); if (n >= 87.5 && n <= 108 && !out.some((x) => x.wave === 'FM' && x.freq === n)) out.push({ wave: 'FM', freq: n }); } return out; }

// the marks on the switch, when somebody names them. FM or SW in capitals, as they are printed on it, or the wave said in full
export const marksIn = (text) => ['LW', 'MW', 'FM', 'SW'].filter((w, i) => new RegExp(`\\b${w}\\b`).test(String(text || '')) || new RegExp(`\\b${['long', 'medium', 'fm', 'short'][i]}[ -]?wave`, 'i').test(String(text || '')));
