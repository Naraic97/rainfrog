// Voices for the island's two talkers, using the browser's own speech. Off until a visitor switches it on (browsers only allow sound after a click).
// Quill is low and gruff, the frog high and squeaky. Only what is actually said aloud is spoken: their conversations and his replies, not every thought.
let on = false;
try { on = localStorage.getItem('rf_voice') === '1'; } catch (e) { /* storage can be unavailable */ }
const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let last = '', lastAt = 0;
export const voiceSupported = () => !!synth && typeof SpeechSynthesisUtterance !== 'undefined';
export const voiceOn = () => on && voiceSupported();
export function setVoice(v) {
  on = !!v;
  try { localStorage.setItem('rf_voice', on ? '1' : '0'); } catch (e) { /* ignore */ }
  if (!on && synth) synth.cancel();
  if (on) say('quill', 'Right then.');
}
export function say(who, text) {
  if (!voiceOn() || !text) return;
  const t = String(text).replace(/[*_#]/g, '').slice(0, 220);
  if (t === last && Date.now() - lastAt < 8000) return;
  last = t; lastAt = Date.now();
  const u = new SpeechSynthesisUtterance(t);
  const voices = synth.getVoices ? synth.getVoices().filter((x) => /^en/i.test(x.lang)) : [];
  if (voices.length) u.voice = voices[who === 'quill' ? 0 : Math.min(1, voices.length - 1)];
  u.pitch = who === 'quill' ? 0.4 : 1.9;
  u.rate = who === 'quill' ? 0.9 : 1.15;
  u.volume = 0.9;
  synth.speak(u);
}
if (typeof window !== 'undefined') window.addEventListener('rf-say', (e) => { if (e.detail) say(e.detail.who, e.detail.text); });
