import { painScale } from './herbs.js';
import { knackOf } from './body.js';
// Real hurts, and how they mend. There is no life bar: a cut hand is clumsy, a hurt leg is slow, and each one heals by itself, sooner with rest, food and a bit of sense about it.
// What helps is what really helps (clean water, something soft over it, a stiff thing bound to a wrenched leg, lying still). He is never told that: he only feels how it is, and sees what comes of
// what he does. Nothing here can kill him. The worst of it is a bad few days.
import { K } from '../../docs/widen.js';
import * as life from '../../docs/life.js';
import { nearWater } from '../../docs/terrain.js';
const atWater = (q) => nearWater(q.x, q.z, 1.4) || ['puddle', 'shallows', 'stream'].some((k) => Math.hypot(q.x - life.PLACES[k].x, q.z - life.PLACES[k].z) < 4);

const H = 3600_000, KEEP = 400, MAX_HURTS = 5, r3 = (v) => Math.round(v * 1000) / 1000, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const PARTS = { hand: 'hand', leg: 'leg', side: 'side', back: 'back' };
const OPEN = { cut: true, gash: true, burn: true, graze: true }; // the skin is broken, so dirt can get in
export const hurtsOf = (m) => (Array.isArray(m.hurts) ? m.hurts : []);
export const isOpen = (h) => !!OPEN[h.kind];
export const isHot = (h) => isOpen(h) && (h.dirt || 0) > 60;
const worst = (m, part) => hurtsOf(m).filter((h) => !part || h.part === part).reduce((a, h) => Math.max(a, h.deep), 0);
export const load = (m) => hurtsOf(m).reduce((a, h) => a + h.deep, 0);
export const badly = (m) => worst(m) >= 0.55;
export const handHurt = (m) => worst(m, 'hand');
export const legHurt = (m) => worst(m, 'leg');

// a new hurt. deep: 0 to 1. However many he has, there is a limit to how badly off he can be
export function hurt(m, { part, kind, deep, by, side }, now) {
  const room = Math.max(0.06, 1.5 - load(m)), d = r3(clamp(Math.min(deep, room), 0.05, 0.95)), n = (m.hurtN || 0) + 1;
  const list = [...hurtsOf(m), { id: `i${n}`, part, kind, side: side || (n % 2 ? 'left' : 'right'), deep: d, worst: d, at: now, by: String(by || '').slice(0, 80), dirt: OPEN[kind] ? 15 : 0 }];
  return { ...m, hurtN: n, hurtAt: now, hurts: list.slice(-MAX_HURTS) };
}
const nameOf = (h) => ({ cut: `the cut on his ${h.side} ${h.part}`, gash: `the gash in his ${h.part === 'leg' || h.part === 'hand' ? `${h.side} ` : ''}${h.part}`, burn: `the burn on his ${h.side} ${h.part}`, graze: `the graze on his ${h.part}`, bruise: `the bruise on his ${h.part}`, sting: `the sting on his ${h.side} ${h.part}`, wrench: `his wrenched ${h.part}` }[h.kind] || `his sore ${h.part}`);
const say = (m, now, label, text = null) => ({ ...m, events: [...(m.events || []), { t: now, kind: 'hurt', label, text }].slice(-KEEP) });

// small accidents that belong to what he is doing. chance is for the one go; no two close together, so that they stay worth noticing
const GAP = 9 * H;
export function mishap(m, now, rnd, chance, what) {
  if (now - (m.hurtAt || 0) < GAP || load(m) > 0.8 || rnd() >= chance) return null;
  return hurt(m, { ...what, deep: what.deep + rnd() * 0.18 }, now);
}
const SHARP = /\b(flint|flakes?|blades?|knife|axe|adze|sharp|shards?|splinter)\b/i, CUTS = /\b(cut\w*|slic\w*|scrap\w*|carv\w*|saw\w*|split\w*|strik\w*|chip\w*|sharpen\w*)\b/i, HOT = /\b(fire|embers?|flames?|coals?|hearth)\b/i;
// after a go with something sharp or something hot
export function slipOf(m, req, items, now, rnd, shaking) {
  const t = `${req.intent || ''} ${(req.on || []).join(' ')}`;
  if (CUTS.test(t) && items.some((i) => SHARP.test(i.name || ''))) { const n = mishap(m, now, rnd, (shaking ? 0.12 : 0.035) * (1 - 0.5 * knackOf(m, t)), { part: 'hand', kind: 'cut', deep: 0.1, by: 'a sharp edge that slipped' }); return n && say(n, now, 'cut his hand', 'The edge slipped. It bled, and then it hurt.'); }
  if (HOT.test(t)) { const n = mishap(m, now, rnd, shaking ? 0.08 : 0.025, { part: 'hand', kind: 'burn', deep: 0.1, by: 'the fire' }); return n && say(n, now, 'burned his fingers', 'He had his hand back before he knew why.'); }
  return null;
}

const DIRTY = ['dig', 'place'];
// The public 30 Dec 11:53 UTC snapshot already showed Mizzle's minor left-hand flint cut.
// Give that particular pre-fix wound a small one-time recovery credit for the missed lying rest.
// Never apply this to future cuts, other body parts, or serious injuries.
const OLD_HAND_SNAPSHOT = Date.UTC(2026, 11, 30, 11, 53, 47, 32);
function repairOldHand(h) {
  if (h.restCredit || h.part !== 'hand' || h.side !== 'left' || h.kind !== 'cut' || h.by !== 'a sharp edge that slipped' || !(h.at > 0 && h.at <= OLD_HAND_SNAPSHOT) || !(h.worst <= 0.3) || !isHot(h)) return h;
  return { ...h, restCredit: true, deep: Math.max(Math.min(h.deep, 0.025), h.deep - 0.035), dirt: Math.min(h.dirt, 55) };
}
export function hurtStep(sim, m, now, rnd = Math.random) {
  const p = life.pose(sim, now), w = m.weather || {}, dt = Math.max(0, Math.min(1, (now - (m.hurtStepAt || now)) / H)); let o = { ...m, hurtStepAt: now }, s = sim;
  // a bad footing: ice, or a gale out on the rough ground
  if (p.mode === 'walk' && !life.inHome(p) && !life.inCafe(p, 0)) {
    const ice = Number(w.tempC) <= -1, blown = (Number(w.windKmh) || 0) > 42 || w.kind === 'storm', far = Math.hypot(p.x, p.z) > 15 * K;
    if (ice || (blown && far)) { const n = mishap(o, now, rnd, dt * (ice && far ? 0.5 : 0.25), { part: 'leg', kind: 'wrench', deep: 0.12, by: ice ? 'the ice' : 'the wind' }); if (n) o = say(n, now, 'went over and wrenched his leg', ice ? 'The ground was ice and his feet went two ways at once.' : 'The wind took him just as he stepped.'); }
  }
  const list = hurtsOf(o); if (!list.length) return { sim: s, m: o };
  // pose() deliberately renders an awake lie as sit, and exposes the actual posture in stay.
  const n = s.needs || {}, tough = ((m.body || {}).tough || 0), lying = p.sleeping || p.mode === 'nap' || p.stay === 'lie', still = lying || ['sit', 'think', 'bench', 'readbook'].includes(p.mode), washed = ['soak', 'swim'].includes(p.mode);
  const shelteredRest = lying && (life.inHome(p) || life.inCafe(p, 0));
  const fed = Number(n.belly) < 25 ? 0.55 : 1, warm = Number(m.warm) < 30 ? 0.7 : 1;
  let healed = [];
  const next = list.map((h0) => {
    let h = repairOldHand({ ...h0 }); if (h.wrap && now >= h.wrap.until) h = { ...h, wrap: null };
    if (isOpen(h)) {
      const age = (now - h.at) / H, open = h.wrap ? 0.25 : 1;
      let d = h.dirt || 0;
      if (washed) d -= dt * 90;
      else if (h.deep > 0.12 && age < 48 && !shelteredRest) d += dt * open * (DIRTY.includes(p.mode) ? 14 : lying ? 0.4 : 1.8);
      // Quiet sheltered rest and a nearly closed cut allow irritation to subside naturally.
      // Washing and covering remain much more useful than merely waiting.
      if (age >= 48 || h.wrap || shelteredRest || h.deep <= 0.12) d -= dt * 2.4;
      // Keep the fractional progress across the live minute (or quicker) alarm ticks.
      h.dirt = clamp(d, 0, 100);
    }
    const wrap = h.wrap ? 1 + 0.5 * h.wrap.good : 1, rest = lying ? 1.9 : still ? 1.2 : h.part === 'leg' && p.mode === 'walk' ? 0.6 : 0.9;
    // Small cuts and grazes inconvenience rather than halt a whole day. Scale smoothly from
    // the original severity so a serious wound does not suddenly gain a minor-wound bonus.
    const minor = ['cut', 'graze'].includes(h.kind) ? clamp((0.45 - (h.worst ?? h.deep)) / 0.25) : 0;
    const hot = isHot(h) ? 0.35 + 0.35 * minor : 1;
    h.deep = Math.max(0, h.deep - dt * 0.02 * (1 + 0.9 * minor) * rest * wrap * fed * warm * (1 + 0.3 * tough) * hot * (h.kind === 'sting' ? 3.2 : 1));
    return h;
  }).filter((h) => { if (h.deep > 0.02) return true; healed.push(h); return false; });
  // it gets hot and sore if dirt has got into it, once, and he feels that
  for (const h of next) {
    const was = list.find((x) => x.id === h.id);
    if (isHot(h) && !isHot(was) && !h.told) { h.told = true; o = say(o, now, `${nameOf(h)} has gone hot and tight`, 'The skin around it feels hotter and more sore.'); }
    if (isHot(was) && !isHot(h) && !h.cooledTold) { h.cooledTold = true; o = say(o, now, `${nameOf(h)} has cooled`, 'The heat and throbbing have eased. It is still tender.'); }
    if (h.part === 'hand' && was.deep >= 0.18 && h.deep < 0.18) o = say(o, now, `${nameOf(h)} is less stiff`, 'He can close his fingers more easily now, though the skin is still tender.');
  }
  for (const h of healed) {
    o = say(o, now, `${nameOf(h)} has healed`, h.worst >= 0.68 && isOpen(h) ? 'There is a pale line where it was. It does not go away.' : null);
    if (h.worst >= 0.68 && isOpen(h)) o = { ...o, scars: [...(o.scars || []), { part: h.part, side: h.side, by: h.by, at: h.at }].slice(-4) };
    if (h.worst >= 0.25) o = { ...o, body: { ...(o.body || {}), tough: r3(clamp(tough + 0.12 * h.worst * (1 - tough))) } };
  }
  // what it takes out of him, and never past what a rest will mend
  const pain = (o.dull && now >= o.dull.from && now < o.dull.until ? 0.35 : 1) * painScale(o, now) * Math.min(1, next.reduce((a, h) => a + h.deep * (isHot(h) ? 1.6 : 1), 0)); if (pain > 0.12 && s.needs) { const d = (k, r) => (n[k] > 18 ? Math.max(18, n[k] - r * dt * pain) : n[k]); s = { ...s, needs: { ...s.needs, comfort: d('comfort', 9), rest: d('rest', lying ? 0 : 4) } }; }
  return { sim: s, m: { ...o, hurts: next } };
}
// how much slower he goes: 1 when he is whole
export const slowOf = (m) => { const l = legHurt(m), o = Math.max(worst(m, 'side'), worst(m, 'back')); return Math.max(0.5, 1 - 0.55 * l - 0.15 * o); };
export const gripOf = (m) => (handHurt(m) >= 0.18 ? `One of his hands is hurt${handHurt(m) >= 0.5 ? ' badly, and he can hardly close it' : ' and he cannot grip hard with it'}, so work that wants two good hands is likely to go wrong.` : null);

// ---- seeing to it ----
const HANDS = /\b(?:in|with|by|between|from|into|using) (?:both )?(?:my|his) (?:\w+ )?(?:hands?|arms?|fingers?)\b/gi;
const SPOT = /\b(?:(?:the|my|his|this|where it|where they) st(?:ings?|ung)|(?:white )?lumps|itch\w*|wound\w*|gash\w*|graze\w*|burnt? (?:hand|fingers?)|bruise\w*|sprain\w*|injur\w*|bleed\w*|sore|hurt\w*|scab|(?:my|his|the) (?:\w+ ){0,2}(?:cut|burn|hand|fingers?|arm|leg|foot|ankle|side|back|flank))\b/i;
const WASH = /\b(wash\w*|rins\w*|clean\w*|bath\w*|dip\w*|soak\w*|pour\w*|cool\w*)\b/i, COVER = /\b(cover\w*|wrap\w*|bind\w*|bound|ti(?:e|ed|es)|tying|press\w*|pack\w*|lay|put|hold|stuff\w*|dress\w*|bandag\w*|splint\w*|stick|smear\w*|rub\w*|spread\w*)\b/i;
const SOFT = [[/\bfelt\b(?!.*greyish)/i, 1, 'It was as soft as fur. The red went into it, and spread, and stopped, and no more came.'], [/\b(bog moss|sphagnum)\b/i, 1, 'It was cool, and it drank up the wet, and held.'], [/\bmoss\b/i, 0.85, 'It was soft and cool, and it drank up the wet.'], [/\b(amadou|down|fluff|wool|fur|cotton|soft fibres?)\b/i, 0.75, 'It was soft, and the wet went into it.'], [/\b(resin|honey|wax|pitch)\b/i, 0.8, 'It stung, and stuck, and then nothing could get at it.'], [/\b(lea(?:f|ves)|petals?|cloth|rag)\b/i, 0.6, 'It lay flat and kept the air off, and that alone was better.'], [/\b(hide|rawhide|leather|skin|bark|birch)\b/i, 0.5, 'It was stiff over it, but nothing could knock it.'], [/\b(clay|mud|peat|earth)\b/i, 0.3, 'It was cool at first. Then it dried, and pulled.']];
const BINDER = /\b(cord|string|twine|vines?|thong|strips?|sinew|strands?|bast|rope|grass|creepers?)\b/i, STIFF = /\b(sticks?|twigs?|reeds?|bark|splints?|rods?|(?<!\btiny clean white )bones?)\b/i, WATERY = /\b(water|brine)\b/i;
export function aboutHurt(m, req) { const t = `${req.intent || ''} ${(req.on || []).join(' ')}`.replace(HANDS, ' '); return hurtsOf(m).length > 0 && SPOT.test(t) && (WASH.test(t) || COVER.test(t)); }
export function tend(m, req, items, here) {
  if (!aboutHurt(m, req)) return null; const t = `${req.intent || ''} ${(req.on || []).join(' ')}`.replace(HANDS, ' ');
  const part = /\b(leg|foot|ankle)\b/i.test(t) ? 'leg' : /\b(side|flank)\b/i.test(t) ? 'side' : /\bback\b/i.test(t) && !/\bback (?:to|in|into|on)\b/i.test(t) ? 'back' : /\b(hand|fingers?|arm|paw)\b/i.test(t) ? 'hand' : null;
  const list = hurtsOf(m), sorted = [...list].sort((a, b) => b.deep - a.deep), h = sorted.find((x) => x.part === part) || (part ? null : sorted[0]); if (!h) return null;
  const set = (patch) => list.map((x) => (x.id === h.id ? { ...x, ...patch } : x)), wet = items.find((i) => (i.sea && !i.sea.steam) || WATERY.test(`${i.name} ${i.note || ''}`)), soft = SOFT.map(([re, good, felt]) => ({ i: items.find((x) => re.test(x.name || '')), good, felt })).find((x) => x.i), tie = items.find((i) => BINDER.test(i.name || '') && (!soft || i !== soft.i)), stiff = items.find((i) => STIFF.test(i.name || '') && i !== tie && (!soft || i !== soft.i));
  if (h.kind === 'sting') { // cool wet things take the fire out of it, and a leaf that grows close by is full of cool sap
    const leaf = items.find((i) => /\b(lea(?:f|ves)|moss|petals?)\b/i.test(i.name || '') && !i.tops && !i.nettle), dock = leaf && /\b(dock|broad)\b/i.test(leaf.name), cool = WASH.test(t) && (atWater(here) || wet), mud = items.find((i) => /\b(mud|clay)\b/i.test(i.name || ''));
    if (dock) return { hurts: set({ deep: r3(Math.max(0.015, h.deep - 0.09)) }), used: [leaf.id], comfort: 7, fact: `He rubbed the ${leaf.name.replace(/^(a|an|some)\s+/i, '')} on ${nameOf(h)} until it was a green mush. The sap was cool, and the burning went down under it.` };
    if (cool || leaf || mud) return { hurts: set({ deep: r3(Math.max(0.02, h.deep - 0.04)) }), used: [], comfort: 4, fact: `${cool ? `He held ${nameOf(h)} in the cold water.` : `He pressed the ${(leaf || mud).name.replace(/^(a|an|some)\s+/i, '')} on ${nameOf(h)}. It was cool.`} It burned less while it was there, and began again when he stopped, though not so hard.` };
    return null;
  }
  if (!isOpen(h)) { // nothing to keep clean: what helps is that it is held still, or cooled
    if (WASH.test(t) && (atWater(here) || wet)) return { hurts: set({ deep: r3(Math.max(0.03, h.deep - 0.03)) }), used: [], comfort: 6, fact: `He held ${nameOf(h)} in the cold water until it went numb. It throbbed less when he took it out.` };
    if (!tie && !stiff) return null; const good = tie && stiff ? 1 : 0.45;
    return { hurts: set({ wrap: { name: (stiff || tie).name, good, until: 0, hours: tie ? 30 : 4 } }), used: [tie, stiff].filter(Boolean).map((i) => i.id), comfort: 3, fact: tie && stiff ? `He bound ${stiff.name} along ${nameOf(h)} with ${tie.name}. It would not bend now, and when he put weight on it, it held.` : `He wound ${(tie || stiff).name} round ${nameOf(h)}. It was firmer, though it could still turn.` };
  }
  if (WASH.test(t) && (atWater(here) || wet)) { const lye = wet && wet.sea && wet.sea.ash, salt = wet && wet.sea && !wet.sea.fresh; return { hurts: set({ dirt: salt ? 0 : 6, ...(isHot(h) ? { deep: r3(h.deep) } : {}) }), used: [], comfort: salt ? -6 : 2, fact: `${salt ? `The ${lye ? 'slippery' : wet.sea.paint ? 'coloured' : 'salt'} water went into it like teeth, and he shook.` : 'It stung, and then it was only cold.'} Bits of grit came out of ${nameOf(h)}, and the edges were clean and pale.` }; }
  if (COVER.test(t) && soft) { const muddy = soft.good <= 0.3; return { hurts: set({ wrap: { name: soft.i.name, good: soft.good, until: 0, hours: tie ? 26 : 6 }, ...(muddy ? { dirt: Math.min(100, (h.dirt || 0) + 28) } : {}) }), used: [soft.i, tie].filter(Boolean).map((i) => i.id), comfort: 3, fact: `He put ${soft.i.name} over ${nameOf(h)}. ${soft.felt} ${tie ? `He wound ${tie.name} round it, and it stayed where it was.` : 'It stayed as long as he did not move about much.'}` }; }
  return null;
}
// the hours of a covering begin when it is put on
export const settleWraps = (list, now) => list.map((h) => (h.wrap && !h.wrap.until ? { ...h, wrap: { name: h.wrap.name, good: h.wrap.good, until: now + h.wrap.hours * H } } : h));

// ---- what he is told: how it feels, never how much ----
const feels = (h) => {
  const where = h.part === 'hand' || h.part === 'leg' ? `your ${h.side} ${h.part}` : `your ${h.part}`, d = h.deep;
  const it = h.kind === 'sting' ? `${where} is covered in small white lumps that burn and itch` : h.kind === 'wrench' ? `${where} is wrenched` : h.kind === 'bruise' ? `there is a bruise on ${where}` : `there is a ${h.kind} ${h.kind === 'gash' ? 'in' : 'on'} ${where}`;
  const how = isHot(h) ? `It is hot and tight and beats like a small heart${d < 0.15 ? ', though the wound itself has almost closed' : d < 0.35 ? ', though the wound is closing' : ''}` : d >= 0.6 ? 'It is bad. You feel it with every breath' : d >= 0.35 ? 'It hurts whenever you move it' : d >= 0.15 ? 'It is sore, and closing' : 'It is nearly gone';
  const does = h.part === 'leg' && d >= 0.15 ? ', and you go slowly on it' : h.part === 'hand' ? d >= 0.18 ? ', and you cannot grip hard with it' : '. The injury itself does not prevent gentle gripping' : '';
  return `${it[0].toUpperCase()}${it.slice(1)}${h.by ? `, from ${h.by}` : ''}. ${how}${does}.${h.wrap ? ` There is ${h.wrap.name} on it.` : ''}`;
};
export function hurtLines(m) {
  const l = hurtsOf(m).map(feels), s = (m.scars || []).slice(-2); if (!l.length && s.length) return [`You have ${s.map((x) => `a pale line on your ${x.part} from ${x.by}`).join(', and ')}.`]; return l.length ? [l.join(' ')] : [];
}
const word = (h) => (isHot(h) ? 'hot and sore' : h.deep >= 0.6 ? 'bad' : h.deep >= 0.35 ? 'hurting' : h.deep >= 0.15 ? 'closing up' : 'nearly healed');
const plainly = (h) => { const s = ['hand', 'leg'].includes(h.part) ? `${h.side} ${h.part}` : h.part, w = isOpen(h) || h.deep < 0.15 || h.deep >= 0.35 ? word(h) : 'easing'; return `${{ cut: `a cut on his ${s}`, gash: `a gash in his ${s}`, burn: `a burn on his ${s}`, graze: `a graze on his ${s}`, bruise: `a bruise on his ${s}`, sting: `a sting on his ${s}` }[h.kind] || `a wrenched ${s}`}, ${w}${h.wrap ? `, with ${h.wrap.name} on it` : ''}`; };
export const hurtsPublic = (m) => ({ now: hurtsOf(m).map((h) => ({ part: h.part, side: h.side, kind: h.kind, by: h.by, text: plainly(h), word: isOpen(h) || h.deep < 0.15 || h.deep >= 0.35 ? word(h) : 'easing', open: isOpen(h) && !h.wrap && h.deep >= 0.3, wrap: h.wrap ? h.wrap.name : null })), limp: legHurt(m) >= 0.15 ? Math.round(legHurt(m) * 100) / 100 : 0, scars: (m.scars || []).map((s) => ({ part: s.part, side: s.side, by: s.by })) });

