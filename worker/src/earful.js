// Sitting by the radio fills him up, like eating does. After a long stretch of it he has had enough for a good while, and it can play on without him.
const H = 3600_000, FULL = 75;
export const satBy = (m, now) => ((m.radio && m.radio.programmes) || []).reduce((n, p) => n + (now - p.at < 5 * H ? Math.min(p.minutes || 0, (5 * H - (now - p.at)) / 60_000) : 0), 0);
export const earful = (m, now) => satBy(m, now) >= FULL;
export const ENOUGH = 'you have sat by the radio so long that your ears are full of it, and you did not sit down to it again. It can play on in the workshop while you are at other things';
// what he had in mind without the sitting. If somebody has asked him to listen, he does
export function lessRadio(steps, m, now, asked) { const l = steps || []; if (asked || !earful(m, now) || !l.some((s) => s.a === 'use' && s.place === 'radio')) return { steps: l, cut: false }; return { steps: l.filter((s) => !(s.a === 'use' && s.place === 'radio')), cut: true }; }
export const earLines = (m, now) => (earful(m, now) ? ['You have sat still by the radio for a very long while. Your ears are full, the voices have begun to run together, and your legs are stiff from it.'] : []);
