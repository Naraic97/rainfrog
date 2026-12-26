// How long a whisper stays, and how it reads to whoever got it. On its own, so that both minds can use it.
export const WHISPER_MS = 48 * 3600_000;
export function whisperLines(q, now) {
  const l = ((q && q.whispers) || []).filter((w) => now - w.at < WHISPER_MS);
  return l.length ? [`A notion has got into your head, you could not say from where, and it will not leave: ${l.map((w) => w.text).join(' / ')} You take it for your own idea. You may act on it, or bring it up, in your own way and your own words. You never say that anybody told you, and you do not repeat it word for word.`] : [];
}
