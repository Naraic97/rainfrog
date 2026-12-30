// "Not until my hand is better." "Once I am warmer." On 30 December he said so in thought after thought, long after the cut had closed, in a burrow that could make him no warmer than he was.
// What he wrote then was read back to him and he wrote it again. Here he is told how the hand is now, how often he has put things off, and what the room can do. What he does about it is his own affair.
import * as life from '../../docs/life.js';
import { handHurt, hurtsOf, isHot } from './injuries.js';
const H = 3600_000, SPAN = 8 * H, GRIPS = 0.18; // under that he can grip as he always did (injuries.js)
const HAND = /\b(?:hands?|fingers?|cut|wound)\b/i, SPARES = /\b(?:tuck\w*|cut (?:left |right )?hand|will not|won't|not (?:strike|spin|scrape|use|yet)|keep\w* (?:my |the |it )[^.!?]{0,30}\b(?:still|out of)|kept still|rest(?:ing)? (?:my|the)|(?:until|till|once|when|after) (?:my|the|it)|can(?:not|'t) (?:grip|strike|spin|scrape|work|hold)|wait\w*)\b/i, SORE = /\b(?:hot|tight|beat(?:s|ing)|worse|throb\w*)\b/i;
const UNTIL_WARM = /\b(?:until|till|once|when|after) (?:[^.!?]{0,40}\band )?(?:i am|i'm|i have|i feel|i get)(?: \w+){0,3} (?:warm\w*|less cold)\b|\bwarm enough (?:to|for)\b/i;
const COLD_EASES = /\b(?:until|till|once|when|after) (?:the )?(?:cold|frost|snow|weather) (?:eases|lifts|passes|lets|goes|stops|breaks)\b/i;
// "it would cost me heat I cannot spare": work with the hands takes strength, and never warmth (warmth.js)
const COSTS_HEAT = /\b(?:cost\w*|lose|losing|spend\w*|waste|wasting|use up|take\w*|spare)\b[^.!?]{0,30}\b(?:heat|warmth)\b|\b(?:heat|warmth)\b[^.!?]{0,20}\b(?:cannot|can't|can not) spare\b/i, WORK = /\b(?:spin\w*|strik\w*|scrap\w*|work\w*|try\w*|bow|drill\w*|shav\w*)\b/i;
const each = (t) => String(t || '').match(/[^.!?\n]+[.!?]*/g) || [], recent = (m, now) => (m.thoughts || []).filter((t) => t && t.at <= now && now - t.at < SPAN);
const handWell = (m) => handHurt(m) < GRIPS && !hurtsOf(m).some((h) => h.part === 'hand' && isHot(h));
// a hand of his that was hurt these last days: with sound hands there is nothing here to go by
const wasHurt = (m) => hurtsOf(m).some((h) => h.part === 'hand') || (m.events || []).slice(-400).some((e) => e.kind === 'hurt' && /\b(?:hand|fingers)\b/i.test(e.label || ''));
const spares = (s) => HAND.test(s) && (SPARES.test(s) || SORE.test(s));
// what he wrote of a hand that was hot and stiff is not so any more once it has cooled and closed: it is not read back to him as if it were
// nor is it ever so that spinning or striking takes his warmth
export const oldHand = (s, m) => (COSTS_HEAT.test(s || '') && WORK.test(s || '')) || (handWell(m) && wasHurt(m) && spares(String(s || '')));
// the last thing he had a go at with his hands
const lastGo = (m, now) => { const t = (m.tries || []).at(-1); return t && t.intent && now - t.t < 24 * H ? String(t.intent).replace(/^to /i, '').replace(/[.\s]+$/, '').slice(0, 160) : null; };
export function putOffLines(sim, m, now, aim) {
  const T = recent(m, now), out = [], p = life.pose(sim, now); if (p.sleeping || life.ashore(p)) return out;
  const hand = handWell(m) && wasHurt(m) ? T.filter((t) => each(t.text).some(spares)).length : 0, warm = T.filter((t) => UNTIL_WARM.test(t.text || '') || COLD_EASES.test(t.text || '')).length, dear = T.some((t) => each(t.text).some((x) => COSTS_HEAT.test(x) && WORK.test(x))), h = hurtsOf(m).find((x) => x.part === 'hand'), v = m.warm ?? 60;
  if (hand >= 2) out.push(`Your hand closes and grips now as it always did${h ? ', though the skin is still tender where the cut was' : '. The cut has healed'}. You have put off work with it in ${hand} of your thoughts these last hours, and most of that time it was worse than it is now.`);
  const room = (warm >= 2 || dear) && life.inHome(p) && v >= life.NUMB && v < 50 && aim < 58; if (room) out.push(`${warm >= 2 ? `You have put things off until you were warmer in ${warm} of your thoughts these last hours.` : ''}${aim - v < 8 ? ' You are about as warm now as lying in here has made you all that time.' : ''} Spinning, scraping and striking have never made you any colder in here than lying still: they make your arms tired, and that is all they take. Your fingers close and grip in this cold.`.trim());
  const go = out.length ? lastGo(m, now) : null; if (go) out.push(`The last thing you had a go at with your hands was to ${go}.`);
  return out;
}
