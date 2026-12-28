// Spots on the radio's dial, as someone might write them in a note.
import { WAVES, STATIONS, stationAtDial } from '../../docs/dial.js';
export const unitWave = (num, unit) => { const u = String(unit || '').toLowerCase(); if (u === 'lw') return 'LW'; if (u === 'mw') return 'MW'; if (u === 'fm') return 'FM'; if (u === 'sw') return 'SW'; if (u === 'khz') return num < 300 ? 'LW' : 'MW'; if (u === 'mhz') return num >= 87 ? 'FM' : 'SW'; return null; };
export function frequenciesIn(text) { const out = []; for (const m of String(text || '').matchAll(/(\d{1,5}(?:\.\d+)?)\s*(khz|mhz|lw|mw|fm|sw)\b/gi)) { const n = Number(m[1]), w = unitWave(n, m[2]); if (w && n >= WAVES[w].min - 1 && n <= WAVES[w].max + 1) out.push({ wave: w, freq: n }); } return out; }
// "the soul station at 90.5": a bare number after "at" or "to", in the range printed on the FM scale, is a spot on the dial too
export function spotsWanted(text) { const out = frequenciesIn(text); for (const m of String(text || '').matchAll(/\b(?:at|to|on|near|around)\s+(\d{2,3}\.\d)\b(?!\s*(?:khz|mhz|lw|mw|fm|sw))/gi)) { const n = Number(m[1]); if (n >= 87.5 && n <= 108 && !out.some((x) => x.wave === 'FM' && x.freq === n)) out.push({ wave: 'FM', freq: n }); } return out; }

// the marks on the switch, when somebody names them. FM or SW in capitals, as they are printed on it, or the wave said in full
export const marksIn = (text) => ['LW', 'MW', 'FM', 'SW'].filter((w, i) => new RegExp(`\\b${w}\\b`).test(String(text || '')) || new RegExp(`\\b${['long', 'medium', 'fm', 'short'][i]}[ -]?wave`, 'i').test(String(text || '')));

// when he says in his own words that he will change the station, and to which: by its number, or by its name
const TURNS = /\b(tune|tuning|turn|turning|switch|switching|change|changing|put|try|move|flick|set|go back|going back|find|listen to)\b/i, NOT = /\b(not|never|no longer|won't|don't|leave (?:it|the dial|the radio|this)|stay(?:ing)? (?:on|with)|some day|one day|later|after|once i|when i have|tomorrow)\b/i;
const NAMES = [...STATIONS].map((x) => [x, x.name.replace(/^BBC (?=Radio|World)/, '')]).sort((a, b) => b[1].length - a[1].length);
// `extra` are the ones he has come across himself: by their number, or by a name long enough that he cannot mean anything else
export function dialWish(text, extra = []) {
  const own = extra.filter((x) => x.name.length >= 6 && /\s|\d/.test(x.name)).map((x) => [x, x.name]).sort((a, b) => b[1].length - a[1].length);
  for (const line of String(text || '').split(/(?<=[.!?])\s+/)) {
    const t = TURNS.exec(line); if (!t || NOT.test(line.slice(0, line.search(/,|\band then\b/i) > 0 ? line.search(/,|\band then\b/i) : line.length))) continue; const rest = line.slice(t.index);
    const f = spotsWanted(rest)[0], by = f && stationAtDial(f.wave, f.freq, extra); if (by) return { wave: by.wave, freq: by.freq, name: by.name };
    const n = [...NAMES, ...own].find(([, k]) => (/\s|\d/.test(k) ? new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(rest) : new RegExp(`\\b${k}\\b`).test(rest) && (/^[A-Z]{3,}$/.test(k) || /\b(radio|station|dial)\b/i.test(line)))); if (n) return { wave: n[0].wave, freq: n[0].freq, name: n[0].name };
  }
  return null;
}
