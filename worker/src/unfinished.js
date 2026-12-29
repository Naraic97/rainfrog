import { isHis } from './projects.js';
import { calm, waitIsOver } from './weatherwas.js';
// Things he said that he would try with his hands, and never got round to. They are put back to him in his own words, and nothing is added to them:
// he used to lose hold of one as soon as three other thoughts had come after it.
const H = 3600_000, KEEP = 40 * H, SOON = 50 * 60_000;
const MEANT = /\b(?:i(?:'ll| will| want to| would like to| mean to| am going to)|let me)\b(?! (?:not|never|leave|wait|stop|keep|rest|sleep|eat|go to sleep|ask|say|greet|let)\b)[^.!?]*\b(?:try|test|check|find out|see (?:whether|if|how|what|which)|make|build|tie|lash|bind|carve|shave|scrape|cut|split|weave|twist|drill|knap|sew|stretch|peel)\b/i;
const ELSE = /\b(radio|station|dial|listen\w*|mhz|khz|mw|lw|bells?|voices?|song|music|cafe|screen|nook|page|read(?:ing)?|book|quill|hungry|eat\w*|food|belly|grubs?|berr(?:y|ies)|shallows|sleep\w*|nap|warm(?:er)? up)\b/i;
const STOP = new Set('this that with from them they then than when what which whether there here will want would like mean going make made making test tried trying check find found before after again some something have into onto over under same other others while really still first more much very each both only just hold holds keep keeps back away work works good thing things piece pieces does goes come comes pull pulls believe island hands claw'.split(' '));
const stems = (t) => new Set(String(t || '').toLowerCase().replace(/[^a-z ]+/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)).map((w) => w.replace(/(?:ing|ed|es|s)$/, '').slice(0, 6)));
const share = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n += 1; return n; };
const ago = (ms) => { const h = (ms / H) * 4; return h < 20 ? 'earlier' : h < 36 ? 'about a day ago' : `about ${Math.round(h / 24)} days ago`; };
export function unfinished(m, now) {
  const did = [...(m.tries || []).map((t) => ({ at: t.t, w: stems(`${t.intent || ''} ${(t.names || []).join(' ')}`) })), ...(m.creations || []).map((c) => ({ at: c.madeAt || c.at || 0, w: stems(`${c.name || ''} ${c.desc || ''}`) }))], out = [];
  for (const t of [...(m.thoughts || [])].reverse()) {
    if (!t || now - t.at > KEEP) break; if (now - t.at < SOON) continue;
    for (const s0 of String(t.text || '').match(/[^.!?]+[.!?]*/g) || []) {
      const s = s0.trim(), hit = MEANT.exec(s); if (!hit || ELSE.test(s) || s.length < 24 || s.length > 240) continue; const w = stems(s.slice(hit.index)); if (w.size < 3 || isHis(m, s) || waitIsOver(s, m.weather)) continue;
      if (did.some((d) => d.at >= t.at - 5000 && share(w, d.w) >= Math.min(3, Math.ceil(w.size * 0.4))) || out.some((o) => share(w, o.w) >= Math.min(3, Math.ceil(w.size * 0.4)))) continue;
      out.push({ at: t.at, text: s.replace(/[.!?]+$/, ''), w });
    }
  }
  return out.slice(0, 3);
}
export const unfinishedLines = (m, now) => { const u = unfinished(m, now); return u.length ? [`Things you said you would do with your hands, in your own words, and have not got round to:\n${u.map((x) => `- ${ago(now - x.at)}: "${x.text}."`).join('\n')}\n${calm(m.weather) && u.some((x) => /\b(?:when|once|after) (?:the|this|that) (?:wind|storm|snow)\b/i.test(x.text)) ? 'The wind has dropped since you said that. ' : ''}You may still want to, or not.`] : []; };
