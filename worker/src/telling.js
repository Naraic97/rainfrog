// A plain name is drawn from its shape and its stuff (docs/shaped.js), but not when what is said of the thing tells of more than that: a crack, a notch, feathers tucked into it. Then it gets a drawing of its own
import { kindOf as drawnKind } from '../../docs/drawn.js';
const MORE = /\b(crack(?:ed|s)?|chip(?:ped|s)?|notch(?:es|ed)?|scratch(?:es|ed)?|scrapes?|paint(?:ed)?|stripes?|spots?|dents?|dented|torn|snapped|feathers?|holes?|shells?|beads?|berr(?:y|ies)|flowers?|petals?|carved|face|eyes|handles?|pebbles?|pegs?|spikes?)\b/gi;
export const usual = (n) => /^shaped:/.test(drawnKind(n) || '');
export const tellsMore = (name, note) => usual(name) && (String(note || '').match(MORE) || []).some((w) => !String(name).toLowerCase().includes(w.toLowerCase().slice(0, 4)));
// a thing he has made, as the page is given it: its own drawing goes before the usual one if there is more to be seen on it
export const asMade = (c) => (c.kind === 'own' && c.model && c.model.parts && c.model.parts.length && !c.model.since && tellsMore(c.name, c.desc) ? { ...c, model: { ...c.model, since: 1 } } : c);
