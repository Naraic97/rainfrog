// What he said of the weather is true of the weather there was. On 29 December the wind had been down for half an hour and he sat in, because "the wind is still up" was read back to him
// from his own thoughts and his journal, and the weather he was told of only ever left the wind out. He is told how it is now. Whether he goes out in it is his own affair.
import * as life from '../../docs/life.js';
const MIN = 60_000, H = 60 * MIN, FALLS = ['drizzle', 'rain', 'snow', 'storm'];
export const calm = (w) => !!w && Number.isFinite(Number(w.windKmh)) && Number(w.windKmh) < 14 && !!w.kind && !FALLS.includes(w.kind);
export const foul = (w) => !!w && (Number(w.windKmh) >= 20 || ['snow', 'storm'].includes(w.kind));
const BLOWS = /\b(?:wind|storm|snowstorm|gale|blizzard)\b/i, FALLING = /\bsnowing\b|\bsnow (?:is |was |still |keeps? |has )?(?:still )?(?:falling|driving|blowing|blows|coming|drives|not stopped)\b|\bdriving snow\b/i;
// "when the wind drops I will..." is a thing he means to do, and it stands. "I will wait until the wind drops" is over once it has
const THEN = /\b(?:when|once|after) (?:the|this|that) (?:wind|storm|snow)\b[^.!?]*\b(?:i|we)\b/i, WAITS = /\b(?:until|till|while) (?:the|this|that) (?:wind|storm|snow)\b|\buntil it (?:drops|eases|blows over)\b|\b(?:wait\w*|watch\w*)\b[^.!?]*\b(?:wind|storm|snow) to (?:drop|ease|die|stop)\b/i;
const THING = /\bwind[ -]?(?:screen|break|chime)/ig, DROPPED = /\bwind (?:has |had |is )?(?:finally )?(?:dropped|died down|gone down|eased)\b|\b(?:it is|it's) calm\b[^.!?]*\bout/i;
export function oldWeather(s, w) {
  const t = String(s || '').replace(THING, ' ');
  if (calm(w)) return !THEN.test(t) && (BLOWS.test(t) || FALLING.test(t));
  return foul(w) && DROPPED.test(t);
}
export const waitIsOver = (s, w) => calm(w) && WAITS.test(String(s || '')) && !THEN.test(String(s || ''));
const each = (t) => String(t || '').match(/[^.!?\n]+(?:[.!?]+["']?|$)|\n+/g) || [];
// his journal and what he wants, as they are read back to him: what was only so that day, or only for that hour, is left out
export const asItIs = (text, w) => each(text).filter((s) => !oldWeather(s, w) && !/^\s*for now\b/i.test(s)).join('').replace(/\n{3,}/g, '\n\n').trim();
// it blew, and now it does not: that is something he notices, and he thinks about what to do with it soon and not at the next set time
export function windStep(m, now) {
  const w = m.weather; if (foul(w)) return m.blew ? m : { ...m, blew: now };
  if (!m.blew || !calm(w)) return m;
  const { blew, ...o } = m; if (now - blew < H) return o;
  return { ...o, nextThinkAt: Math.min(m.nextThinkAt || now, now + MIN), events: [...(m.events || []), { t: now, kind: 'weather', label: 'the wind dropped, and it went quiet outside', text: null }].slice(-400) };
}
// how much of the last hours he has spent in his burrow awake, 0 to 1. After enough of it, with nothing the matter, his legs want using
export function indoorsStep(m, p, now, waited = 0) {
  const c = m.cooped; if (!c) return { ...m, cooped: { v: waited >= 3 ? 0.85 : 0.3, at: now } };
  if (p.sleeping) return { ...m, cooped: { ...c, at: now } };
  const k = 1 - Math.exp(-Math.min(H, Math.max(0, now - c.at)) / (2 * H)); return { ...m, cooped: { v: Math.round((c.v + ((life.inHome(p) ? 1 : 0) - c.v) * k) * 1e4) / 1e4, at: now } };
}
export function legsLines(sim, m, now) {
  const n = sim.needs || {}, p = life.pose(sim, now);
  if (!m.cooped || m.cooped.v < 0.65 || !life.inHome(p) || p.sleeping || foul(sim.weather) || life.daylight(now) < 0.3 || !((m.warm ?? 60) >= 52) || !(n.belly >= 35) || !(n.rest >= 45)) return [];
  return ['You have been in the burrow for most of these last hours. You are warm, fed and rested, there is nothing the matter with you, and you are restless: your legs are stiff with sitting, and the walls are very close.'];
}
