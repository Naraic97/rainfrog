// Something he tried, played from beginning to end: he takes it up and looks, does what he did as often and as hard as he did it, sees what came of it, and says so.
// The same steps are used on the island while it happens and for looking at it again later (watch.js). Only drawing: it decides nothing. The frog cannot change this file.
import { bent, makeBendy, makeStrand } from './bendy.js?v=20261221zzzzzzzzzzzzt';
import { BOW, isBow, posed, thingsOf, measured } from './turns.js?v=20261221zzzzzzzzzzzzt';
const smooth = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); }, mix = (a, b, u) => a + (b - a) * u;
// how long one go of each takes, how often it is done when he did not say, what is heard when it lands, and what flies off it
export const ACT = {
  hit: { beat: 1.35, n: 3, snd: 'thud', fx: 'pound' }, tap: { beat: 0.8, n: 4, snd: 'thud', fx: 'tap', light: 1 }, chop: { beat: 1.7, n: 4, snd: 'thock', fx: 'chop' }, scrape: { beat: 0.95, n: 7, snd: 'scrape', fx: 'carve' }, rub: { beat: 0.6, n: 10, snd: 'rub', fx: 'grind' }, drill: { beat: 0.7, n: 12, snd: 'rub', fx: 'rub' },
  tie: { beat: 1.5, n: 5, snd: 'rustle', fx: 'weave' }, dip: { beat: 2.4, n: 2, snd: 'splash', fx: 'wash' }, bend: { beat: 2.2, n: 2, snd: null }, pull: { beat: 1.8, n: 3, snd: 'rustle' }, blow: { beat: 2.4, n: 2, snd: 'breath' }, taste: { beat: 2, n: 2, snd: null }, smell: { beat: 1.8, n: 2, snd: null }, press: { beat: 1.6, n: 3, snd: null },
  feed: { beat: 2.2, n: 3, snd: 'rustle' }, // onto a fire, a piece at a time, and then his breath on it
  pack: { beat: 1.5, n: 3, snd: 'rustle', fx: null },
  drop: { beat: 2.2, n: 1, snd: 'thud' }, shake: { beat: 0.45, n: 8, snd: 'rustle' }, join: { beat: 2.6, n: 2, snd: null }, look: { beat: 3.2, n: 2, snd: null }, throw: { beat: 2.6, n: 1, snd: null }, shoot: { beat: 3.4, n: 1, snd: 'rustle' },
};
// the string goes round the stick, and he has it by the end
const TAKE = 3, SEE = 2.6, AFTER = 5.5, LIVE_AFTER = 12;
export const goes = (sc) => Math.max(1, sc.n || (ACT[sc.act] || ACT.look).n);
const ARROW = 1.1, LOOSE = { throw: 0.56, shoot: 0.6 }; // how long an arrow is drawn, and when in each go it leaves his hand
const POINTED = /\b(spear|javelin|harpoon|arrow|dart|shaft)\b/i, FROM = { throw: [1.16, 1.4, 1.2], shoot: [-0.15, 1.05, 2.0] };
// Something that has left his hand: up a little, down again, its point following its path, and there it stays. What has a point stands in the ground; anything else turns over and lies.
export function flight(sc, u, X) {
  const F = sc.hard || 1, shot = sc.act === 'shoot', [x, y, z] = FROM[shot ? 'shoot' : 'throw'], point = shot || POINTED.test((sc.tool || sc.work || {}).name || ''), far = sc.on ? 1.2 : shot ? 7 * F : 6 * F, end = sc.on ? 0.7 : point ? (shot ? 0.2 : 0.42) : 0.1, rise = sc.on ? 0.1 : shot ? 2 : 1.9, f = Math.min(1, u / 0.8);
  X.x = x; X.z = z + far * f; X.y = y + rise * f - (rise + y - end) * f * f; X.rx = 0; X.ry = -Math.PI / 2; X.fly = f; X.rz = point ? Math.atan2(rise - 2 * (rise + y - end) * f, far) : f < 1 ? -f * 14 : 0; if (point && u > 0.8) X.rz += Math.sin((u - 0.8) * 90) * 0.06 * Math.exp(-(u - 0.8) * 26); return X;
}
// a go of several pieces of work has its own things for each: the one he is at now
const SWAP = 2.8, LAY = 0.36, cut = new WeakMap(), LEGS = (sc) => { if (!cut.has(sc)) { const { legs, bow, cord, work, tool, ...rest } = sc; cut.set(sc, legs.map((l) => ({ ...rest, work: null, tool: null, ...l }))); } return cut.get(sc); };
export const legAt = (sc, C) => (sc.legs ? LEGS(sc)[C.leg || 0] : sc);
// one thing after another: he ties it on, and then he bends it. [what, how often, which piece of work, how long he takes to put one thing down and take up the next]
export const stepsOf = (sc) => (sc.legs ? sc.legs.map((l, j) => [l.act, goes(l), j, j ? SWAP : 0]) : sc.then && ACT[sc.then] ? [[sc.act, Math.min(3, goes(sc))], [sc.then, ACT[sc.then].n]] : [[sc.act, goes(sc)]]);
const beatOf = (act) => (ACT[act] || ACT.look).beat, tookOf = (steps) => steps.reduce((a, [act, n, , gap = 0]) => a + gap + n * beatOf(act), 0);
export const lengthOf = (sc) => TAKE + tookOf(stepsOf(sc)) + SEE + AFTER;
// when in the last go of all it breaks, if it broke
export const LANDS = 0.62;
const SNAPS = { bend: 0.6, pull: 0.55, press: 0.55, scrape: 0.5, tie: 0.8 };
// where he is in it, s seconds after it began. Given more time than it needs, he does it over again, with a look in between
export function clock(sc, s, dur = 0) {
  const steps = stepsOf(sc), one = tookOf(steps), again = steps.slice(-1).map(([a, n, j]) => [a, n, j]), more = tookOf(again), rest = 2.2, after = dur > 40 ? LIVE_AFTER : AFTER, room = Math.max(one, dur - TAKE - SEE - after), times = 1 + Math.max(0, Math.floor((room - one) / (more + rest))), busy = one + (times - 1) * (more + rest); // what is tied on already is not tied on twice
  const act0 = steps[0][0], end = steps.at(-1)[0], n1 = steps.reduce((a, x) => a + x[1], 0), total = n1 + (times - 1) * again[0][1], snap = SNAPS[end] || LANDS, left = (1 - snap) * beatOf(end), gone = (x) => (sc.end === 'broke' ? { broke: true, since: left + x } : {}), first = { act: act0, i: 0, n: steps[0][1], round: 0, leg: 0 }, fin = { act: end, i: again[0][1] - 1, n: again[0][1], round: times - 1, leg: steps.length - 1 };
  if (s < TAKE) return { part: 'take', u: Math.max(0, s) / TAKE, go: 0, h: 0, k: 0, ...first }; s -= TAKE;
  if (s < busy) {
    let t = s, go = 0; for (let r = 0; r < times; r++) {
      for (const [act, n, leg = 0, gap = 0] of r ? again : steps) { if (t < gap) { const from = steps[leg - 1], lay = gap * LAY; return t < lay ? { part: 'lay', u: t / lay, go: go - 1, h: 1, k: 0, act: from[0], i: from[1] - 1, n: from[1], round: r, leg: leg - 1 } : { part: 'take', u: (t - lay) / (gap - lay), go: go - 1, h: 0, k: 0, act, i: 0, n, round: r, leg }; } t -= gap; const beat = beatOf(act), took = n * beat; if (t < took) { const i = Math.min(n - 1, Math.floor(t / beat)), h = (t / beat) % 1, broke = sc.end === 'broke' && go + i === total - 1 && h >= snap; return { part: 'do', u: s / busy, go: go + i, h, k: 1, act, i, n, round: r, leg, ...(broke ? { broke, since: (h - snap) * beat } : {}) }; } t -= took; go += n; }
      if (t < rest) return { part: 'pause', u: t / rest, go: go - 1, h: 0, k: 0, ...fin, round: r }; t -= rest;
    }
  } s -= busy;
  if (s < SEE) return { part: 'see', u: s / SEE, go: total - 1, h: 0, k: 0, ...fin, ...gone(s) }; s -= SEE;
  return { part: 'after', u: Math.min(1, s / after), go: total - 1, h: 0, k: 0, ...fin, ...gone(SEE + s) };
}
// up slowly, down fast, and a small bounce where it lands. 1 is right up, 0 is on it
const swing = (h) => (h < 0.44 ? smooth(h / 0.44) : h < LANDS ? 1 - ((h - 0.44) / (LANDS - 0.44)) ** 2 : 0.13 * Math.sin(Math.min(1, (h - LANDS) / 0.3) * Math.PI));
// ---- a stick or some such that he bends, or ties something round. It is the very thing, cut from end to end so that it can give (bendy.js) ----
const headOf = (o) => String((o && o.name) || '').split(/,|\b(?:with|tied|bound|on|and|in|from|round|wrapped|for)\b/i)[0], STRAND = /\b(ribbons?|cords?|twine|string|rope|thread|yarn|vines?|laces?|thongs?|strips?|strands?|fib(?:re|er)s?|sinews?|tendrils?|creepers?)\b/i, WOODY = /\b(stick|branch|rod|twig|pole|stake|shaft|wand|spindle|wood|wooden|plank|log)\b/i, ROPED = new Set(['vine', 'cord', 'fibre', 'thong', 'hide', 'grass']);
export const isStrand = (o) => !!o && !WOODY.test(headOf(o)) && (STRAND.test(headOf(o)) || !!(o.model && o.model.rope && !o.model.rope.as && ROPED.has(o.model.rope.k)));
const isStick = (o) => !!o && WOODY.test(headOf(o)) && !/\b(pieces|bits|bundle|heap)\b/i.test(headOf(o));
export function giving(sc) {
  if (sc.on || sc.up) return null; const tie = sc.act === 'tie', two = [['work', sc.work], ['tool', sc.tool]].filter((x) => x[1]); if (!tie && sc.act !== 'bend' || !two.length) return null;
  const cord = two.length > 1 ? [...two].reverse().find((x) => isStrand(x[1])) : null, host = cord && two.find((x) => x !== cord); if (tie && (!cord || isStrand(host[1]))) return null; // two cords tied to each other, or one in itself, have nothing to go round
  const h = tie ? host : two.find((x) => isStick(x[1])) || two[0]; return { key: h[0], host: h[1], ...(tie ? { ckey: cord[0], cord: cord[1] } : {}), stick: isStick(h[1]) };
}
const sizes = new Map(), TURNS = 3; // how long the thing turned out to be when it was drawn
const falls = (from, t, low, side) => { const v = 0.7, g = 9, T = (v + Math.sqrt(v * v + 2 * g * Math.max(0.01, from[1] - low))) / g, f = Math.min(1, t / T), late = Math.max(0, t - T), hop = late < 0.24 ? 0.06 * Math.sin((late / 0.24) * Math.PI) : 0; return { x: from[0] + side * 0.12 * f, y: f < 1 ? from[1] + v * t - (g * t * t) / 2 : low + hop, z: from[2] + 0.3 * f, rx: 0, ry: side * 0.35 * f, rz: side * 0.9 * Math.sin(Math.PI * f), fly: f }; };
function giveStand(sc, C, t, V) {
  const D = sizes.get(String(sc.at)) || { len: V.stick ? 1.4 : 1, r: 0.05, ry: 0.05, rz: 0.05 }, len = D.len, tie = !!V.cord, bends = C.act === 'bend', firstGo = C.round === 0 && C.i === 0, k = !tie ? 1 : bends ? (C.part === 'do' && firstGo ? smooth(C.h * 3) : 1) : 0, slips = tie && sc.end === 'slipped', see = C.part === 'see', after = C.part === 'after', glad = sc.mood === 'proud', low = sc.mood === 'down', wob = Math.sin(t * 1.4) * 0.01, B = !!C.broke, q = C.since || 0;
  const offAll = slips && bends && (see || after); const wound = !tie || C.part === 'take' ? 0 : C.act === 'tie' && C.part === 'do' && C.round === 0 ? (C.i + C.h) / C.n : offAll ? 0 : slips && see ? 1 - smooth(C.u * 1.4) : slips && after ? 0 : 1, knot0 = (sc.then ? 0.33 : 0.1) * len;
  let H = { x: 0.02, y: mix(0.74, 0.66, k), z: 1.5, rz: mix(0.2, 0, k) }, turn = 0, bend = 0.12, sway = 0, look = { x: 0, y: -0.36 }, up = C.part === 'take' ? smooth(C.u * 1.6) : 1;
  if (up < 1) { H.y = mix(0.09, H.y, up); H.rz *= up; bend = 0.3 * (1 - up) + 0.1; }
  if (bends && C.part === 'do' && !B) { // each go is harder than the one before, and his arms shake at the end of it
    const way = sc.end === 'broke' && C.i === C.n - 1 && C.go >= C.i, d = way || (slips && C.i === C.n - 1) ? smooth(Math.min(1, C.h / SNAPS.bend)) : smooth(Math.sin(Math.max(0, (C.h - (firstGo && tie ? 0.25 : 0)) / (firstGo && tie ? 0.75 : 1)) * Math.PI)); turn = d * (sc.give || 0.6) * 1.9 * Math.min(1.2, sc.hard || 1) * (0.7 + (0.3 * (C.i + 1)) / C.n); H.x += Math.sin(t * 47) * 0.006 * d; H.y += 0.04 * d; bend = 0.1 + 0.08 * d; sway = Math.sin(t * 39) * 0.004 * d; }
  let slid = 0; if (slips && bends && ((C.part === 'do' && C.go >= C.n && C.i === C.n - 1 && C.h > SNAPS.bend) || see || after)) { slid = C.part === 'do' ? smooth((C.h - SNAPS.bend) / 0.3) : 1; if (C.part === 'do') { const u = (C.h - SNAPS.bend) * beatOf('bend'); turn = (sc.give || 0.6) * 1.9 * Math.exp(-u * 9) * Math.cos(u * 40); } } // it slides along and comes off the end, and the stick jumps straight
  if (C.part === 'pause' || (see && !B)) { H.y += 0.1 * Math.sin(C.u * Math.PI); H.rz += Math.sin(C.u * Math.PI * 2) * 0.12; look = { x: 0, y: -0.25 }; }
  if (after && !B) { H.y += (glad ? 0.12 : low ? -0.2 : 0) * smooth(C.u * 4) + wob; look = glad ? { x: 0, y: -0.1 } : low ? { x: 0, y: -0.5 } : { x: 0, y: -0.36 }; bend = glad ? -0.03 : low ? 0.18 : 0.08; }
  const on = (P, g) => (x, y = 0, z = 0) => { const c = Math.cos(P.rz), s = Math.sin(P.rz), a = Math.cos(P.ry || 0), b = Math.sin(P.ry || 0), X = (x - g) * c - y * s, Y = (x - g) * s + y * c; return [P.x + X * a + z * b, P.y + Y, P.z - X * b + z * a]; }, O = [0, 0, 0], straight = on(H, 0), at = (x, y = 0, z = 0) => { bent([x, y, z], len, turn, O); return straight(O[0], O[1], O[2]); }, near = (p, d = [0, -0.05, -0.04]) => p.map((v, i) => v + d[i]);
  const gl = mix(-0.26, -0.44, k) * len, gr = 0.44 * len, a0 = wound * TURNS * Math.PI * 2, knotAt = mix(knot0, 0.53 * len, slid), spot = at(knotAt), orbit = [spot[0] + 0.05, spot[1] + Math.sin(a0) * (0.17 + D.ry), spot[2] + 0.03 + Math.cos(a0) * (0.17 + D.rz)];
  let L = near(at(gl)), R = near(at(gr)), place = at, pieces = null, to = null, gone = 0;
  if (tie && !B) { const picks = [0.72, mix(0.12, 0.62, smooth(C.u * 2 - 0.6)), 1.3], hold = C.part === 'take' ? picks : C.part === 'do' && C.act === 'tie' ? (firstGo ? picks.map((v, i) => mix([0.72, 0.62, 1.3][i], orbit[i], smooth(C.h * 6))) : orbit) : [0.78, 0.6 + wob, 1.32];
    R = k ? near(at(gr)).map((v, i) => mix(orbit[i], v, k)) : C.part === 'see' ? hold.map((v, i) => mix(orbit[i], v, smooth(C.u * 3))) : hold; to = k ? R.map((v, i) => mix(v, L[i], k)) : R; if (slips && (see || after)) { const u = see ? smooth(C.u * 3) : 1; if (offAll) { to = [L[0] - 0.02, L[1], L[2] + 0.02]; gone = 1; } else R = [mix(k ? near(at(gr))[0] : orbit[0], 0.8, u), mix(R[1], 0.62, u), mix(R[2], 1.3, u)]; if (!offAll) to = R; if (!offAll) gone = see ? smooth(C.u * 3 - 1.8) : 1; } }
  if (B) { // each piece is held at its own end, or drops. What is tied on stays with the piece it is tied to, and that one he keeps
    const u = smooth(q * 1.6), sit = after && low ? smooth(C.u * 3) : 0, kick = Math.exp(-q * 7) * Math.sin(q * 38) * 0.22, tilt = 0.42 * smooth(q * 5) + kick; H = { ...H, y: H.y + 0.04 }; const s0 = on(H, 0), rh = s0(gr), lh = s0(-gr), RH = [mix(rh[0], 0.66, u), mix(rh[1], 0.78, u) - 0.22 * sit, mix(rh[2], 1.42, u)], LH = [mix(lh[0], -0.66, u), mix(lh[1], 0.78, u) - 0.22 * sit, mix(lh[2], 1.42, u)], g = 0.44 * len;
    const kept = { x: RH[0], y: RH[1], z: RH[2], rz: tilt, g }, other = sc.fell || tie ? { ...falls(s0(-0.25 * len), q, D.r + 0.01, -1), g: -0.25 * len } : { x: LH[0], y: LH[1], z: LH[2], rz: -tilt, g: -g };
    if (sc.hangs) { const f = 0.5 * smooth(q * 6), c = H.x, y = mix(H.y, 0.7, u) - 0.2 * sit; Object.assign(kept, { x: c + g * Math.cos(f), y, rz: -f }); Object.assign(other, { x: c - g * Math.cos(f), y, z: kept.z, rx: 0, ry: 0, rz: f, g: -g, fly: 0 }); RH[0] = kept.x; RH[1] = LH[1] = y; LH[0] = other.x; LH[2] = kept.z; }
    pieces = [other, kept]; place = on(kept, g); R = near(RH); L = (sc.fell || tie) && !sc.hangs ? [mix(lh[0], -0.68, u), mix(lh[1], 0.5, u), mix(lh[2], 1.22, u)] : near(LH); to = null; bend = 0.1 - 0.1 * Math.exp(-q * 5) + 0.06 * sit; look = sc.fell && q > 0.25 && q < 2 ? { x: -0.12, y: -0.5 } : { x: 0.18, y: -0.3 - 0.15 * sit }; }
  return { W: { x: H.x, y: H.y, z: H.z }, T: { x: 0.98, y: 0.1, z: 1.2, rx: 0, ry: 0.5, rz: 0 }, B: null, L, R, bend, nod: 0, sway, puff: bends && !B ? turn * 0.12 : 0, mouth: B && q < 0.5 ? 0.3 * (1 - q * 2) : 0, jolt: B ? Math.exp(-q * 9) : 0, apart: 0, look, feel: after ? sc.mood : see || B ? 'curious' : 'busy', give: { H, turn, pieces, place, wound, knotAt, to, gone, t } };
}
// the line a cord lies along: its short end, round and round what it is tied to, over to the hand that has the rest of it, and down
function cordLine(G, r, low) {
  const P = [], { place, wound, knotAt: x0, to, t } = G, n = Math.round(wound * TURNS * 12), ry = r[0] + 0.012, rz = r[1] + 0.012, wide = 0.05, hang = (p, drop, s) => { const sw = Math.sin(t * 1.7 + s) * 0.025, floor = low + 0.015; for (let i = 1; i <= 6; i++) { const y = p[1] - (drop * i) / 6; P.push([p[0] + 0.03 * i * s + sw * (i / 6) * (y > floor ? 1 : 0), Math.max(floor, y), p[2] + 0.03 + (y < floor ? (floor - y) * 0.7 : 0)]); } };
  const start = place(x0 - 0.07, -ry - 0.1, rz); if (G.gone) { const u = G.gone; start[0] += (to[0] - 0.1 - start[0]) * u; start[1] += (Math.max(low + 0.02, to[1] - 0.6) - start[1]) * u; start[2] += (to[2] - start[2]) * u; } P.push(start);
  if (n) for (let i = 0; i <= n; i++) { const a = (i / 12) * Math.PI * 2 - 1.2; P.push(place(x0 - 0.05 + (i / 12) * wide * 0.8, Math.sin(a) * ry, Math.cos(a) * rz)); }
  const z = P.at(-1); if (!to) { hang(z, 1.15, 0.5); return P; }
  const d = Math.hypot(to[0] - z[0], to[1] - z[1], to[2] - z[2]), sag = Math.min(0.16, d * 0.22); for (let i = 1; i <= 5; i++) { const u = i / 5; P.push([mix(z[0], to[0], u), Math.max(low + 0.02, mix(z[1], to[1], u) - sag * 4 * u * (1 - u)), mix(z[2], to[2], u) + 0.1 * Math.sin(u * Math.PI)]); }
  hang(P.at(-1), Math.max(0.35, 1.2 - d - n * 0.02), to[0] < 0 ? -0.6 : 0.6); return P;
}
const cordLook = (o) => { const p = ((o.model || {}).parts || [])[0], k = ((o.model || {}).rope || {}).k, flat = (o.traits || []).includes('flat') || /\b(ribbons?|strips?|bark)\b/i.test(o.name || ''); return { flat, wide: flat ? 0.036 : /\b(thread|yarn|fib\w*)\b/i.test(o.name || '') ? 0.008 : 0.018, metal: p ? p.metal || 0 : 0, color: (p && p.color) || o.color || { vine: '#7d7a42', cord: '#bca76f', fibre: '#cbbd92', thong: '#7a5334', hide: '#c2ad85', grass: '#b3a25c' }[k] || '#b9a26c' }; };
// At a fire that burns: what he has lies along his left arm, one piece after another goes down onto the red, and then he puts his face low and blows
const FIRE_AT = 1.95;
export const laidOn = (sc, C) => { const n = sc.hearth.lay; return C.part === 'take' ? 0 : C.part === 'do' && !C.round ? Math.min(n, C.i + (C.h > 0.62 ? 1 : 0)) : n; };
function feedStand(sc, C, t) {
  const n = sc.hearth.lay, laying = C.part === 'do' && !C.round && C.i < n, blows = C.part === 'do' && sc.hearth.blow && !laying, left = n - laidOn(sc, C), h = C.h, gone = { x: 0.3, y: -3, z: 1.4, rx: 0, ry: 0, rz: 0 };
  let W = left > (sc.tool ? 1 : 0) || C.part === 'take' ? { x: -0.5, y: 0.62, z: 1.12, rx: 0.1, ry: 0.5, rz: 0.08 } : { ...gone }, T = { ...gone }, L = [-0.55, 0.52, 1.02], R = [0.5, 0.5, 1.05], bend = 0.14, nod = 0, sway = Math.sin(t * 1.3) * 0.01, puff = 0, mouth = 0, look = { x: 0, y: -0.42 };
  if (C.part === 'take' && n) { const u = smooth(C.u * 1.6); W.y = mix(0.14, W.y, u); L[1] = mix(0.16, L[1], u); bend = mix(0.3, 0.14, u); const v = smooth(C.u * 2.5 - 1.4); T = { x: mix(-0.3, 0.45, v), y: mix(0.6, 0.72, v), z: 1.2, rx: 0, ry: 0.4, rz: 0 }; R = [T.x + 0.06, T.y - 0.05, T.z - 0.1]; }
  if (laying) { const d = smooth(h / 0.55), back = smooth((h - 0.66) / 0.3), to = [mix(0.12, -0.12, C.i % 2), 0.3, FIRE_AT - 0.08]; T = h > 0.62 ? { ...gone } : { x: mix(0.45, to[0], d), y: mix(0.72, to[1], d) + 0.14 * Math.sin(d * Math.PI), z: mix(1.2, to[2], d), rx: 0, ry: mix(0.4, C.i % 2 ? -0.7 : 0.6, d), rz: 0 }; const H = h > 0.62 ? to : [T.x, T.y, T.z]; R = [mix(H[0] + 0.1, 0.45, back), mix(H[1] + 0.06, 0.66, back), mix(H[2] - 0.16, 1.1, back)]; bend = 0.12 + 0.16 * d * (1 - back); }
  if (blows) { puff = h < 0.5 ? smooth(h / 0.5) : 1 - smooth((h - 0.5) / 0.35); mouth = h > 0.46 && h < 0.9 ? 0.3 : 0; bend = 0.3 + (h > 0.46 ? 0.07 : 0); L = [-0.62, 0.2, 1.15]; R = [0.62, 0.2, 1.15]; look = { x: 0, y: -0.35 }; }
  if (C.part === 'see' || C.part === 'pause' || C.part === 'after') { L = [-0.5, 0.42, 1.1]; R = [0.5, 0.42, 1.1]; bend = C.part === 'after' ? 0.06 : 0.16; look = { x: 0, y: -0.36 }; if (C.part === 'after' && sc.hearth.to === 'flames') { L = [-0.34, 0.62, 1.3]; R = [0.34, 0.62, 1.3]; } } // his palms go out to it
  return { W, T, B: null, L, R, bend, nod, sway, puff, mouth, jolt: 0, apart: 0, look, feel: C.part === 'after' ? sc.mood : C.part === 'see' ? 'curious' : 'busy' };
}
// Where the two things and his two hands are, as he stands: x to his right hand, y up, z in front of him, in his own size (he is about 2 high)
export function stand(sc0, C, t) {
  if (sc0.legs) return posed(sc0, C, t); const sc = sc0;
  const V = giving(sc); if (V) return giveStand(sc, C, t, V);
  const F = sc.hard || 1, ground = !!sc.on, W = { x: -0.1, y: ground ? 0.3 : sc.up ? 0.7 : 0.44, z: ground ? 1.75 : sc.up ? 1.75 : 1.5, rx: 0.1, ry: 0, rz: 0 }, T = { x: 0.62, y: 0.72, z: 1.2, rx: 0.1, ry: 0.4, rz: 0 }, doing = C.part === 'do', h = C.h, wob = Math.sin(t * 1.4) * 0.012;
  if (sc.hearth) return feedStand(sc, C, t);
  let bend = 0.06, nod = 0, sway = 0, jolt = 0, lean = 0, puff = 0, mouth = 0, apart = 0, hl = null, hr = null, look = { x: 0.05, y: -0.42 };
  if (C.part === 'take') { const u = smooth(C.u * 1.6); if (!ground) { W.y = mix(0.12, 0.55, u); W.ry = Math.sin(C.u * 5) * 0.35 * u; } T.y = mix(0.1, 0.8, smooth(C.u * 2 - 0.7)); bend = 0.3 * (1 - u) + 0.08; if (sc.act === 'pack') { Object.assign(W, { x: -0.05, z: 1.55, y: 0.14, rx: 0, ry: 0, base: 1, lift: 0.4 * Math.sin(Math.min(1, C.u * 1.3) * Math.PI) }); hl = [W.x - 0.3, 0.3 + W.lift, W.z - 0.12]; } }
  else if (C.part === 'see' || C.part === 'pause') { W.y += ground ? 0 : 0.2; W.ry = Math.sin(C.u * Math.PI * 2) * 0.5; W.rx = 0.25; T.y = 0.42; T.x = 0.85; bend = 0.12; sway = Math.sin(C.u * 6.3) * 0.05; }
  else if (C.part === 'after') { const glad = sc.mood === 'proud', low = sc.mood === 'down'; if (!ground) W.y = glad ? mix(0.6, 0.82, smooth(C.u * 4)) + wob : low ? mix(0.6, 0.3, smooth(C.u * 3)) : 0.52 + wob; W.ry = glad ? Math.sin(t * 1.3) * 0.4 : 0; T.y = 0.4; T.x = 0.85; bend = glad ? -0.05 : low ? 0.2 : 0.05; look = glad ? { x: 0, y: -0.1 } : low ? { x: 0, y: -0.5 } : null; }
  else if (doing) {
    const s = swing(h), a = Math.sin(h * Math.PI * 2), on = smooth(Math.min(h, 1 - h) * 5);
    switch (C.act || sc.act) {
      case 'hit': case 'chop': case 'tap': {
        const k = sc.act === 'tap' ? 0.3 : 0.62 + 0.4 * F, top = W.y + 0.2; if (h >= LANDS) jolt = Math.exp(-(h - LANDS) * 16) * F * (sc.act === 'tap' ? 0.3 : 1);
        if (sc.tool) { T.x = mix(W.x + 0.12, 0.5, s); T.y = top + s * 0.95 * k; T.z = mix(W.z - 0.02, 1.02, s * k); T.rx = -0.9 * s * k; T.ry = 0; if (sc.act === 'chop') { hl = [T.x - 0.28, T.y - 0.05, T.z - 0.14]; } }
        else if (!ground) { W.y = 0.16 + s * 0.8 * k; W.rx = -0.5 * s; } // with nothing to hit it with, he knocks the thing itself on the ground
        else hr = [0.1, top + s * 0.7 * k, W.z - 0.15];
        W.y -= sc.tool ? jolt * 0.07 : 0; W.rz = jolt * 0.16 * Math.sin(t * 70); bend = 0.16 - 0.16 * s * k + jolt * 0.08; break; }
      case 'scrape': { const g = h < 0.65 ? h / 0.65 : 1 - (h - 0.65) / 0.35; T.x = mix(0.34, -0.3, smooth(g)); T.y = W.y + 0.13 + (h > 0.65 ? 0.12 * Math.sin(((h - 0.65) / 0.35) * Math.PI) : 0); T.z = W.z + 0.02; T.rx = 0.5; T.ry = 0.2; W.rz = -0.05; bend = 0.16; sway = (g - 0.5) * 0.06; break; }
      case 'rub': T.x = W.x + 0.1 + a * 0.2; T.y = W.y + 0.13; T.z = W.z + Math.cos(h * Math.PI * 2) * 0.06; bend = 0.18; sway = a * 0.03; break;
      case 'drill': { const spin = Math.sin(h * Math.PI * 2) * 5; W.y = 0.14; W.z = Math.max(W.z, 1.6); if (sc.bow) { W.base = 1; W.rx = 0; T.in = 1; } T.x = W.x + 0.05; T.y = 0.52; T.z = W.z; T.rx = 0; T.rz = Math.PI / 2; T.spin = spin; if (sc.bow) { T.y = 0.45; const saw = Math.sin(h * Math.PI * 2) * 0.34; return done({ W, T, B: { x: T.x + saw, y: 0.62, z: T.z + 0.17, rx: 0, ry: Math.PI, rz: 0 }, L: [T.x, 0.77, T.z - 0.04], R: [T.x + BOW * 0.46 + saw, 0.62, T.z + 0.02], bend: 0.26, sway: saw * 0.08 }); } if (sc.cord) { const p = Math.sin(h * Math.PI * 2) * 0.2; T.spin = p * 22; return done({ W, T, B: null, L: [T.x - 0.52 - p, 0.62, T.z + 0.02 - Math.abs(p) * 0.3], R: [T.x + 0.52 - p, 0.62, T.z + 0.02 - Math.abs(p) * 0.3], bend: 0.2, sway: -p * 0.1, pull: { t } }); } const down = 0.74 - 0.22 * (((C.go + h) / 3) % 1); hl = [T.x - 0.115, down + 0.04, T.z - a * 0.11]; hr = [T.x + 0.115, down - 0.04, T.z + a * 0.11]; bend = 0.1; break; } // the stick stands upright between his palms, which work their way down it
      case 'tie': { const b = h * Math.PI * 2; T.x = W.x + 0.1 + Math.cos(b) * 0.24; T.y = W.y + 0.02 + Math.sin(b) * 0.2; T.z = W.z + 0.04; T.rx = b; bend = 0.14; break; }
      case 'dip': { const d = 0.5 - 0.5 * Math.cos(h * Math.PI * 2); W.y = mix(0.72, 0.06, d); W.rx = 0.4 * d; bend = 0.1 + 0.26 * d; break; }
      case 'bend': { const d = smooth(Math.sin(h * Math.PI)); apart = d * 0.55 * F; W.y = 0.72; hl = [W.x - 0.5, W.y - 0.12 * d, W.z + 0.02 - 0.2 * d]; hr = [W.x + 0.5, W.y - 0.12 * d, W.z + 0.02 - 0.2 * d]; bend = 0.1 + 0.05 * d; break; }
      case 'pull': { const d = smooth(Math.sin(h * Math.PI)); hl = [W.x - 0.3 - 0.14 * d, W.y, W.z]; hr = [W.x + 0.3 + 0.24 * d, W.y + 0.04, W.z]; W.x += 0.03 * d; lean = d * 0.06; bend = 0.08 - 0.1 * d; break; }
      case 'blow': W.y = 0.98; W.z = 1.3; puff = h < 0.55 ? smooth(h / 0.55) : 1 - smooth((h - 0.55) / 0.3); mouth = h > 0.5 ? 0.25 : 0; bend = 0.08 + (h > 0.5 ? 0.07 : 0); break;
      case 'taste': W.y = mix(0.7, 1.02, on); W.z = mix(1.36, 1.2, on); mouth = on * (0.25 + 0.2 * Math.abs(Math.sin(t * 7))); bend = 0.04; break;
      case 'smell': W.y = mix(0.7, 1.12, on); W.z = 1.3; bend = 0.1 * on; nod = Math.sin(t * 14) * 0.012 * on; break;
      case 'press': { const d = smooth(Math.sin(h * Math.PI)); W.y = 0.3; hl = [W.x - 0.14, W.y + 0.36 - 0.18 * d, W.z - 0.08]; hr = [W.x + 0.18, W.y + 0.36 - 0.18 * d, W.z - 0.08]; W.squash = 1 - 0.14 * d; bend = 0.14 + 0.16 * d; break; }
      case 'drop': { const f = Math.max(0, h - 0.4) / 0.6; W.y = h < 0.4 ? 0.95 : Math.max(0.12, 0.95 - f * f * 4.4); hl = [W.x - 0.34, 0.95, W.z - 0.05]; hr = [W.x + 0.34, 0.95, W.z - 0.05]; bend = 0.1 * f; jolt = h > 0.67 ? Math.exp(-(h - 0.67) * 14) : 0; break; }
      case 'shake': W.x += a * 0.08; W.y = 0.92; W.rz = a * 0.2; sway = a * 0.03; look = { x: 0.2, y: -0.2 }; break;
      case 'pack': { // a pinch at a time, down into the hollow, and pressed there with two fingers
        const d = smooth(h / 0.45), pat = h > 0.5 ? 0.05 * Math.abs(Math.sin((h - 0.5) * Math.PI * 4)) : 0; Object.assign(W, { x: -0.05, y: 0.14, z: 1.55, rx: 0, base: 1 }); T.x = mix(0.6, W.x + 0.04, d); T.y = h > 0.5 ? -1 : mix(0.62, 0.36, d) + 0.2 * Math.sin(d * Math.PI); T.z = mix(1.2, W.z, d); hl = [W.x - 0.3, 0.3, W.z - 0.12]; hr = [T.x + 0.05, (h > 0.5 ? 0.36 + pat : T.y) + 0.06, T.z - 0.08]; bend = 0.2 + 0.06 * d; look = { x: 0, y: -0.5 }; break; }
      case 'join': { const u = smooth(Math.min(1, h * 1.5)); T.x = mix(0.66, W.x + 0.14, u); T.y = mix(0.85, W.y + 0.16, u); T.z = mix(1.2, W.z, u); T.ry = mix(0.5, 0, u); bend = 0.14; break; }
      case 'throw': { // held out beside his head and not through it, drawn back past his shoulder, and let go in front
        const X = sc.tool || ground ? T : W; if (h > LOOSE.throw) flight(sc, (h - LOOSE.throw) / (1 - LOOSE.throw), X); const back = smooth(h / 0.45), fwd = smooth((h - 0.45) / (LOOSE.throw - 0.45));
        if (h <= LOOSE.throw) { X.x = mix(mix(0.95, 1.2, smooth(h * 6)), 1.16, fwd); X.y = mix(0.8, 1.35, back) + 0.05 * fwd; X.z = mix(1.1, 0, back) + 1.2 * fwd; X.rx = 0; X.ry = -Math.PI / 2; X.rz = 0.12 * back + 0.18 * fwd; hr = [X.x + 0.04, X.y - 0.05, X.z]; } else { const down = smooth((h - LOOSE.throw) / 0.3); hr = [mix(1.0, 0.8, down), mix(1.35, 0.6, down), mix(1.2, 1.0, down)]; }
        hl = [-0.75, 0.75 + 0.3 * back * (1 - fwd), 1.05]; bend = -0.14 * back + 0.34 * fwd - 0.12 * smooth((h - LOOSE.throw) / 0.3); look = { x: 0.1, y: 0.1 }; break; }
      case 'shoot': { // the bow stands upright in his left hand, and the string comes back with the arrow on it
        const d = h < LOOSE.shoot ? smooth(h / 0.5) : 0, off = Math.max(0, h - LOOSE.shoot), hum = off ? Math.sin(off * 160) * 0.05 * Math.exp(-off * 22) : 0; W.x = -0.2; W.y = 1.05; W.z = 1.62; W.rx = 0; W.rz = Math.PI / 2; W.ry = Math.PI; W.flex = d; W.nock = [W.x, W.y, 1.4 - 0.38 * d + hum];
        T.x = W.x + 0.05; T.y = 1.05; T.z = W.nock[2] + ARROW / 2; T.ry = -Math.PI / 2; T.rx = 0; if (off) flight(sc, off / (1 - LOOSE.shoot), T); const loose = smooth(off / 0.2); hr = [mix(T.x + 0.06, 0.6, loose), 1.05 - 0.2 * loose, mix(1.36 - 0.38 * d, 1.1, loose)]; if (off && loose < 1) hr[0] = mix(-0.09, 0.6, loose); hl = [W.x - 0.06, 1.05, W.z - 0.06]; bend = -0.03; look = { x: 0.1, y: 0.05 }; break; }
      default: W.y = 0.56; W.ry = Math.sin(h * Math.PI * 2) * 1.1; W.rx = 0.2 + 0.4 * Math.sin(h * Math.PI * 2 + 1); sway = Math.sin(h * Math.PI * 2) * 0.05; bend = 0.1;
    }
  }
  if ((C.part === 'see' || C.part === 'after' || C.part === 'pause') && (sc.act === 'throw' || sc.act === 'shoot')) { flight(sc, 1, sc.tool || ground ? T : W); hr = C.part === 'after' && sc.act === 'shoot' ? null : [0.8, 0.6, 1.0]; if (sc.act === 'throw') hl = [-0.75, 0.6, 1.0]; if (C.part === 'see') look = { x: 0.1, y: 0 }; }
  if (sc.act === 'drill' && sc.cord && C.part !== 'do' && !C.broke) { W.y = 0.14; W.z = 1.6; const up = C.part === 'take' ? smooth(C.u * 2 - 1) : sc.end === 'slipped' ? 1 - smooth(C.u * (C.part === 'see' ? 4 : 99) - 0.4) : 1, a = up * Math.PI / 2; Object.assign(T, { x: W.x + 0.05 + 0.3 * (1 - up), y: mix(0.1, 0.52, up), z: mix(1.75, 1.6, up), rx: 0, ry: 0, rz: a, spin: 0 }); if (C.part === 'after' && sc.end === 'slipped') T.rz = 0; return done({ W, T, B: null, L: [-0.55, 0.55, 1.5], R: [0.55, 0.55, 1.5], bend: 0.12, pull: { t, off: up < 0.5 } }); } // nobody holds it up, so when he stops it goes over
  if (sc.act === 'drill' && sc.bow && C.part !== 'do' && !C.broke) { // what it stands in stays on the ground. He stands the peg up in it and loops the bow round, and when he stops he puts them by and bends down to look
    const up = C.part === 'take' ? smooth(C.u * 1.5 - 0.2) : 1 - smooth(C.u * (C.part === 'see' ? 3.5 : 99)), over = C.part === 'take' ? 0 : C.part === 'see' ? smooth(C.u * 3) : 1 - 0.6 * smooth(C.u * 2 - 1), low = C.part === 'after' && sc.mood === 'down'; Object.assign(W, { y: 0.14, z: 1.6, rx: 0, ry: 0, base: 1 });
    Object.assign(T, { x: mix(0.62, W.x + 0.05, up), y: mix(0.06, 0.45, up), z: mix(1.35, 1.6, up), rx: 0, ry: 0.3 * (1 - up), rz: (up * Math.PI) / 2, spin: 0, in: up }); const Q = { x: mix(1.0, T.x, up), y: mix(0.06, 0.62, up), z: mix(1.05, T.z + 0.17, up), rx: 0, ry: mix(0.5, Math.PI, up), rz: 0 };
    return done({ W, T, B: Q, L: [mix(-0.42, T.x, up), mix(0.34, 0.77, up), mix(1.35, T.z - 0.04, up)], R: [mix(0.5, T.x + BOW * 0.46, up), mix(0.3, 0.62, up), mix(1.3, T.z + 0.02, up)], bend: 0.16 + 0.2 * over, nod: 0, sway: Math.sin(t * 1.1) * 0.012 * over, look: { x: -0.04, y: low ? -0.55 : -0.5 } }); }
  if (C.broke) { hl = [-0.66, 0.5, 1.2]; hr = sc.broke === 'tool' || !sc.tool ? [0.66, 0.5, 1.2] : null; }
  return done({});
  function done(o) { const free = ground || !sc.work; // the thing stands by itself: his left hand steadies it, or hangs
  return { W, T, B: null, L: hl || [W.x - (free ? 0.2 : 0.3), W.y + (free ? 0.1 : -0.04), W.z - (free ? 0.3 : 0.1)], R: hr || (sc.tool && !T.fly ? [T.x + 0.06, T.y - 0.05, T.z - 0.12] : [W.x + 0.34, W.y - 0.04, W.z - 0.1]), bend, nod, sway: sway + lean, puff, mouth, jolt, apart, look, feel: C.part === 'after' ? sc.mood : C.part === 'see' ? 'curious' : 'busy', ...o }; }
}
// whether something has landed since the last look, and with how much force
export const landed = (sc0, was, C, sc = legAt(sc0, C)) => (sc0.legs && was && (C.part !== 'do' || was.part !== 'do') ? !!C.broke && !was.broke : C.broke && was && !was.broke ? true : C.part === 'do' && was && (sc.act === 'hit' || sc.act === 'chop' || sc.act === 'tap' || sc.act === 'drop') ? C.h >= LANDS && !(was.part === 'do' && was.go === C.go && was.h >= LANDS) : C.part === 'do' && was && was.go !== C.go);
// what a knock sounds like comes from the two things that meet
export function soundOf(sc) {
  const w = `${(sc.on || sc.work || {}).name || ''}`, tl = `${(sc.tool || {}).name || ''}`, hard = /\b(stone|rock|flint|flake|slate|pebble|hoof)\b/i; if (!['hit', 'tap', 'chop', 'drop'].includes(sc.act)) return (ACT[sc.act] || {}).snd || null;
  if (/\b(drum|tabor|tambour)\b/i.test(w)) return /\b(clay|pot)\b/i.test(w) ? 'claydrum' : 'drum'; if (/\b(pot|bowl|cup|clay|tile|brick)\b/i.test(w)) return 'pottery'; if (hard.test(w) && hard.test(tl)) return 'clack'; if (/\b(stick|wood|wooden|log|branch|bark|plank|pole|tree)\b/i.test(w)) return 'thock'; return 'thud';
}
// what is to be heard and seen flying when something lands, or gives way
const LOOSE_BITS = /\b(vines?|grass|creepers?|tendrils?|fib(?:re|er)s?|bark|nettles?)\b/i;
export function noiseOf(sc0, was, C) {
  const sc = legAt(sc0, C);
  const V = giving(sc); if (C.broke && was && !was.broke) { const o = V ? V.host : sc.broke === 'tool' ? sc.tool : sc.work; return isStick(o) ? { fx: 'chop', snd: 'crack' } : { fx: ACT[sc.act] ? ACT[sc.act].fx : null, snd: soundOf(sc) }; }
  if (sc.hearth) return { fx: null, snd: was && was.i >= sc.hearth.lay ? 'breath' : 'rustle' };
  const act = C.act || sc.act, A = ACT[act] || ACT.look; return V && act === 'tie' ? { fx: LOOSE_BITS.test(V.cord.name || '') ? A.fx : null, snd: A.snd } : { fx: sc0.legs && act === 'scrape' ? 'shave' : A.fx, snd: act === sc.act ? soundOf(sc) : A.snd };
}
// what comes off wood that is being spun, and off it when he has stopped: dust, then smoke if it smoked, and a thin thread of it from a point that glows
export function heatNow(sc0, C) {
  const sc = legAt(sc0, C); if (sc.act !== 'drill') return null; if (C.part === 'do') return sc.smoke && (C.round || C.i / C.n > 0.4) ? 'rub' : 'rubdry';
  return (C.part === 'see' && sc.smoke) || (C.part === 'after' && sc.red && (sc.lit || C.u < 0.55)) ? 'ember' : null;
}
// The two things themselves, on a stage or on the island. build: draws a thing (creations.js). At the end they are what came of it: something new, two halves, or the same
const HOLLOW = /\b(?:cup|bowl|dish|mortar)\b/i, BITS = /\bchips?\b/i;
export function makeProps(THREE, scene, build) {
  // a red point in the dust, and the flame if there was one
  let spark = null; const makeSpark = () => { const group = new THREE.Group(), dot = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff4a18, toneMapped: false })), dust = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshStandardMaterial({ color: 0x2b211b, roughness: 1 })), flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 10), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.85, toneMapped: false })); dust.scale.y = 0.45; dot.position.y = 0.03; flame.position.y = 0.16; group.add(dust, dot, flame); return { group, dot, flame, hot: new THREE.Color(0xff4a18), grey: new THREE.Color(0x77706a) }; };
  // the fire he is at, for the stage. On the island the real one burns in front of him
  let hearth = null; const makeHearth = () => {
    const group = new THREE.Group(), rnd = (i) => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); }, ash = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshStandardMaterial({ color: 0x2c2825, roughness: 1 })); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.012; group.add(ash);
    const coals = [...Array(16)].map((_, i) => { const a = i * 2.4, r = 0.32 * Math.sqrt((i + 0.4) / 16), m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), new THREE.MeshStandardMaterial({ color: 0x2a1c16, emissive: 0xff4a10, roughness: 1 })); m.position.set(Math.cos(a) * r, 0.05 + rnd(i) * 0.04, Math.sin(a) * r); m.scale.setScalar(0.7 + rnd(i + 40) * 0.6); m.rotation.y = i; group.add(m); return m; });
    const added = [...Array(16)].map((_, i) => { const a = i * 2.4, r = 0.06 + 0.19 * Math.sqrt((i + 1) / 16), m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 0), new THREE.MeshStandardMaterial({ color: 0x26262a, emissive: 0xff5015, emissiveIntensity: 0, roughness: 1 })); m.position.set(Math.cos(a) * r, 0.17 + rnd(i + 8) * 0.05, Math.sin(a) * r); m.scale.set(1.15, 0.7, 0.9); m.rotation.y = i; group.add(m); return m; });
    const sticks = [...Array(6)].map((_, i) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.68, 7), new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: 1 })); m.position.set(0.03 * (i % 3 - 1), 0.12 + i * 0.035, 0.05 * (i % 2 ? 1 : -1)); m.rotation.set(0, i % 2 ? 0.7 + i * 0.2 : -0.6 - i * 0.17, Math.PI / 2 + (i % 2 ? 0.12 : -0.1)); group.add(m); return m; });
    const flames = [...Array(5)].map((_, i) => { const a = i * 2.4, r = i ? 0.13 : 0, f = new THREE.Group(); for (const [c, k, o] of [[0xff7a1c, 1, 0.75], [0xffd36a, 0.55, 0.9]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.11 * k, 0.52 * k, 9), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, toneMapped: false, depthWrite: false })); m.position.y = 0.26 * k; f.add(m); } f.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r); group.add(f); return f; });
    const puff = (()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
    const smoke=Array.from({length:8},()=>{const m=new THREE.Sprite(new THREE.SpriteMaterial({map:puff,transparent:true,opacity:0,depthWrite:false,color:0x8c8580}));group.add(m);return m;});
    const resin=Array.from({length:6},()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.025,7,5),new THREE.MeshStandardMaterial({color:0x251810,emissive:0xff8a21,emissiveIntensity:0,roughness:.5}));group.add(m);return m;});
    const sparks=Array.from({length:8},()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.012,5,4),new THREE.MeshBasicMaterial({color:0xffbd4b,toneMapped:false,transparent:true}));group.add(m);return m;});
    const light = new THREE.PointLight(0xff8a3a, 1, 6, 1.6); light.position.y = 0.6; group.add(light); return { group, coals, added, sticks, flames, light,smoke,resin,sparks };
  };
  const burn = (sc, C, S) => {
    const H = sc.hearth, P=H.profile||{}, t = C.u * 9 + C.go * 2.2 + C.h * 2.2, on = laidOn(sc, C), late = C.part === 'see' || C.part === 'after', blown = S.mouth > 0 ? 1 : 0, was = H.from === 'flames' ? 0.55 : 0, end = H.to === 'flames' ? 0.9 : 0, big = late ? mix(was, end, C.part === 'see' ? smooth(C.u * 1.6) : 1) : was + (H.to === 'flames' ? 0.1 * on : 0) * (was ? 1 : 0), heat = (H.from === 'flames' ? 1.3 : 0.7) + 0.9 * blown + (late ? 0.4 : 0), wood = G.tool && sc.tool && sc.tool.model && sc.tool.model.parts && sc.tool.model.parts[0] ? sc.tool.model.parts[0].color : null;
    hearth.group.visible = true; hearth.group.position.set(0, 0, FIRE_AT); hearth.coals.forEach((m, i) => { m.material.emissiveIntensity = heat * (0.6 + 0.4 * Math.sin(t * 3 + i * 1.7)); });
    hearth.added.forEach((m, i) => { m.visible = !!H.coal && i < on; const elapsed = late ? 1 : Math.max(0, (C.i - i + C.h - 0.62) / 2); m.material.emissiveIntensity = Math.min(1, elapsed) * (1.75 + 0.25 * Math.sin(t * 3 + i)); });
    hearth.sticks.forEach((m, i) => { m.visible = i < 2 + (H.coal ? 0 : on) && i < 6; m.material.color.set(i < 2 ? 0x2b201a : wood || 0xa98a5f); }); hearth.flames.forEach((f, i) => { const s = big * (P.flame ?? (H.coal ? 0.55 : 1)) * (i ? 0.75 : 1.1) * (1 + 0.14 * Math.sin(t * 6 + i * 2)); f.visible = s > 0.05; f.scale.set(Math.max(0.01, s), Math.max(0.01, s * (1 + 0.2 * Math.sin(t * 8 + i * 3))), Math.max(0.01, s)); f.rotation.z = 0.09 * Math.sin(t * 5 + i); }); hearth.light.intensity = 0.8 * heat * (P.glow??1) + 3 * big;
    hearth.smoke.forEach((m,k)=>{const u=(t*.19+k/8)%1;m.visible=on>0||was>0;m.position.set(Math.sin(k*2+t)*.12+u*u*.5,.34+u*1.65,Math.cos(k+t)*.1);m.scale.setScalar(.13+.7*u);m.material.color.set((P.wet||0)>.45?0xd9d4cd:(P.smoke||0)>.6?0x5b5753:0x98918a);m.material.opacity=(on>0?.08+.4*(P.smoke??.3):.08)*Math.sin(u*Math.PI);});
    hearth.resin.forEach((m,k)=>{const u=(t*.57+k*.28)%1,l=hearth.sticks[k%hearth.sticks.length];m.visible=on>0&&k<Math.ceil((P.resin||0)*6)&&u>.1;m.position.set(l.position.x+(k%2?-.28:.28),Math.max(.07,l.position.y+.09-u*.2),l.position.z+.08);m.scale.setScalar(.5+Math.sin(Math.PI*u)*.8);m.material.emissiveIntensity=u>.8?(u-.8)*8:0;});
    hearth.sparks.forEach((m,k)=>{const u=(t*.7+k*.37)%1;m.visible=on>0&&k<Math.ceil(8*(P.sparks||0));m.position.set(Math.sin(k*9)*u*.42,.23+u*1.05,Math.cos(k*7)*u*.42);m.material.opacity=1-u;});
  };
  let key = '', G = {}; const holder = new THREE.Group(); holder.visible = false; scene.add(holder);
  const fit = (o, big, full) => { let g; try { g = build(o); } catch { g = build({ ...o, model: null, art: null }); } const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3()), m = Math.max(size.x, size.y, size.z), a = new THREE.Group(), b = new THREE.Group(); g.position.sub(mid); b.add(g); a.add(b); b.scale.setScalar(m > big || full ? big / m : 1); a.userData = { half: (size.y * b.scale.y) / 2, inner: b, len: Math.min(m, big), long: size.x >= size.z ? 'x' : 'z' }; return a; };
  // what gives or breaks is made of itself, in two pieces that lie together until they part
  const HALF = [], loose = (k, o, big, full) => { const f = fit(o, big, full); if (f.userData.long === 'z') f.userData.inner.rotation.y = Math.PI / 2; const y = makeBendy(THREE, f, { hollow: /\b(cups?|bowls?|pots?|jars?|jugs?|baskets?|shells?|drums?|beakers?|tubes?|reeds?|whistle|flute|bags?|horn)\b/i.test(o.name || ''), woody: WOODY.test(o.name || ''), pale: WOODY.test(o.name || '') ? 0xead7ae : 0xb9b2a4 }), g = new THREE.Group(), wraps = y.halves.map((h) => { const w = new THREE.Group(); w.add(h); g.add(w); return w; }); g.userData = { inner: g, y, wraps, len: y.len }; HALF.push(y); G[k] = g; holder.add(g); return y; };
  const part = (g, pieces, low = () => 0) => { const { y, wraps } = g.userData; y.tear(!!pieces); if (pieces) y.bend(0); wraps.forEach((w, i) => { const P = pieces && pieces[i]; w.position.set(...(P ? [P.x, P.y + (P.fly || 0) * low(P.x, P.z), P.z] : [0, 0, 0])); w.rotation.set(P ? P.rx || 0 : 0, P ? P.ry || 0 : 0, P ? P.rz || 0 : 0, 'YXZ'); y.halves[i].position.set(-y.mid - (P ? P.g : 0), -y.cy, -y.cz); }); };
  let cord = null; const clear = () => { for (const g of Object.values(G)) holder.remove(g); G = {}; if (spark) holder.remove(spark.group); if (hearth) holder.remove(hearth.group); for (const y of HALF) y.drop(); HALF.length = 0; if (cord) { holder.remove(cord.mesh); cord.drop(); cord = null; } for (const c of cords) c.visible = false; };
  // an arrow is thin, and has to be seen from where we look
  const thicken = (g) => { const b = g.userData.inner; b.scale.y *= 1.5; b.scale.z *= 1.5; };
  // the string of a bow is the one long thin part of it. While it is drawn, two straight pieces stand in for it, from the ends of the bow to the arrow
  const cords = [], A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const stringOf = (g) => {
    let best = null; g.updateMatrixWorld(true); g.traverse((m) => { if (!m.isMesh || !m.geometry) return; m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox.getSize(new THREE.Vector3()).multiply(m.getWorldScale(new THREE.Vector3())), v = [['x', q.x], ['y', q.y], ['z', q.z]].sort((a, b) => b[1] - a[1]); if (v[0][1] > 1.2 && v[1][1] < 0.09 && (!best || v[0][1] > best.len)) best = { m, axis: v[0][0], len: v[0][1] }; });
    g.userData.string = best; const k = g.userData.inner.scale; g.userData.size = [k.x, k.y, k.z];
    if (best && !cords.length) for (let i = 0; i < 2; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 6), new THREE.MeshStandardMaterial({ color: 0xd8c9a0, roughness: 0.9 })); c.visible = false; holder.add(c); cords.push(c); }
  };
  const drawString = (g, P) => {
    const st = g.userData.string, on = !!(st && P.nock && g.visible), [x, y, z] = g.userData.size || [1, 1, 1], f = P.flex || 0; g.userData.inner.scale.set(x * (1 - 0.05 * f), y, z * (1 + 0.3 * f)); if (st) st.m.visible = !on; for (const c of cords) c.visible = on; if (!on) return;
    g.updateMatrixWorld(true); const b = st.m.geometry.boundingBox; N.set(...P.nock); [b.min, b.max].forEach((e, i) => { b.getCenter(A); A[st.axis] = e[st.axis]; holder.worldToLocal(A.applyMatrix4(st.m.matrixWorld)); const c = cords[i]; B.subVectors(N, A); c.scale.set(1, B.length(), 1); c.position.addVectors(A, N).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(UP, B.normalize()); });
  };
  return {
    group: holder, get on() { return holder.visible; },
    hide() { if (!holder.visible) return; holder.visible = false; clear(); key = ''; },
    // a go of several pieces: every thing in it is there from the beginning, and turns.js says where each of them is
    inTurn(id, sc, S, C, at) {
      if (key !== id) {
        clear(); key = id; const hearth = `i${((sc.legs.at(-1) || {}).work || {}).id}`;
        for (const [k, x] of Object.entries(thingsOf(sc))) { if (k === hearth && sc.end === 'broke') loose(k, x.o, x.big, true); else { G[k] = fit(x.o, x.big, true); holder.add(G[k]); } const u = G[k].userData; measured(sc.at, k, u.y ? u.y.wideY : u.half, u.len); }
        if (sc.red) { spark ||= makeSpark(); holder.add(spark.group); }
      }
      holder.visible = true; holder.position.set(at.x, at.y, at.z); holder.rotation.set(0, at.yaw, 0); holder.scale.setScalar(at.size); const low = (P) => (at.ground ? at.ground(P.x, P.z) * Math.max(0, 1 - P.y / 0.5) : 0);
      for (const [k, g] of Object.entries(G)) {
        const P = S.put[k]; g.visible = !!P && (P.s ?? 1) > 0.03; if (!g.visible) continue; g.position.set(P.x, P.y + low(P), P.z); g.rotation.set(P.rx || 0, P.ry || 0, P.rz || 0, 'YXZ'); g.scale.setScalar(P.s ?? 1); if (!g.userData.y) { g.userData.inner.rotation.x = P.spin || 0; continue; }
        if (!C.broke) { part(g, null); continue; } const l = g.userData.len, u = smooth(C.since * 2.5); g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); part(g, [-1, 1].map((d) => ({ x: P.x + d * (0.25 * l + 0.07 * u), y: P.y + low(P), z: P.z, ry: d * 0.25 * u, g: d * 0.25 * l })));
      }
      if (!spark || !sc.red) return; const on = C.part === 'see' || C.part === 'after', k = C.part === 'see' || sc.lit ? 0 : smooth(C.u * 2.2 - 0.3), born = C.part === 'see' ? smooth(C.u * 4 - 0.6) : 1; spark.group.visible = on; if (!on) return;
      spark.group.position.set(S.glow.x, S.glow.y + low(S.glow), S.glow.z); spark.group.scale.setScalar(0.8); spark.dot.material.color.copy(spark.hot).lerp(spark.grey, k); spark.dot.scale.setScalar(Math.max(0.01, born) * (1 + 0.12 * Math.sin(C.u * 40) * (1 - k)) * (1 - 0.3 * k)); spark.flame.visible = !!sc.lit && C.part === 'after'; spark.flame.scale.set(1, 0.9 + 0.2 * Math.sin(C.u * 90), 1);
    },
    // at: { x, y, z, yaw, size } of the frog; stood: draw what stands on the ground as well (on the island it is there already)
    update(id0, sc0, S, C, at, stood) {
      const sc = sc0, id = id0; if (sc.legs) return this.inTurn(id, sc, S, C, at);
      if (key !== id) { clear(); key = id; const add = (k, o, big, full) => { if (o) { G[k] = fit(o, big, full); holder.add(G[k]); } }; const long = /\b(spear|javelin)\b/i.test((sc.tool || {}).name || ''), shot = sc.act === 'shoot'; const V = giving(sc), breaks = !V && sc.end === 'broke' ? (sc.broke === 'tool' ? 'tool' : 'work') : null;
        if (V) { const y = loose(V.key, V.host, V.stick ? 1.4 : 1.05, V.stick); sizes.set(String(sc.at), { len: y.len, r: y.thick, ry: y.wideY, rz: y.wideZ }); if (sizes.size > 40) sizes.delete(sizes.keys().next().value); const o = sc[V.key === 'work' ? 'tool' : 'work']; if (V.cord) { cord = makeStrand(THREE, cordLook(V.cord)); holder.add(cord.mesh); } else if (o) { add('spare', o, 0.8); } } else for (const [k, o, big, full] of [['work', sc.work, shot ? 2 : isBow(sc.work) ? BOW : sc.bow || sc.act === 'pack' ? 0.8 : 1.05, shot || isBow(sc.work)], ['tool', sc.tool, long ? 2.1 : isBow(sc.tool) ? BOW : shot ? ARROW : sc.act === 'pack' || BITS.test((sc.tool || {}).name || '') ? 0.3 : sc.bow && sc.act === 'drill' ? 0.88 : 1.05, long || shot || isBow(sc.tool)]]) { if (o && breaks === k && !shot) loose(k, o, big, full); else add(k, o, big, full); } if (shot && G.tool) thicken(G.tool); if (shot && G.work) stringOf(G.work); if (sc.cord && !V) { cord = makeStrand(THREE, cordLook(sc.cord)); holder.add(cord.mesh); } add('bow', sc.bow, BOW, true); add('heap', sc.heap, 0.3); if (sc.red && sc.act === 'drill') { spark ||= makeSpark(); holder.add(spark.group); } // a bow is as long as he is wide, and a spear is longer than he is high
        if (stood && sc.hearth) { hearth ||= makeHearth(); holder.add(hearth.group); } if (stood) add('on', sc.on, 1.5); if (sc.got) add('got', sc.got, 1.05); }
      holder.visible = true; holder.position.set(at.x, at.y, at.z); holder.rotation.set(0, at.yaw, 0); holder.scale.setScalar(at.size);
      const late = C.part === 'see' || C.part === 'after', put = (g, P) => { if (!g) return; g.visible = true; g.position.set(P.x, P.y, P.z); g.rotation.set(P.rx || 0, P.ry || 0, P.rz || 0, 'YXZ'); g.userData.inner.rotation.x = P.spin || 0; g.scale.set(1, P.squash || 1, 1); if (P.base) g.position.y = g.userData.half + (P.lift || 0); if (P.fly && at.ground) g.position.y += P.fly * at.ground(P.x, P.z); };
      for (const g of Object.values(G)) g.visible = false; if (stood && sc.hearth && hearth) burn(sc, C, S);
      const Y = S.give; if (Y) { // what gives is where his hands have it
        const g = Object.values(G).find((x) => x.userData.y), low = (x, z) => (at.ground ? at.ground(x, z) : 0); if (late && G.got) { put(G.got, S.W); if (cord) cord.mesh.visible = false; return; } if (cord) cord.mesh.visible = true;
        if (g) { g.visible = true; if (Y.pieces) { g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); } else { g.position.set(Y.H.x, Y.H.y, Y.H.z); g.rotation.set(0, 0, Y.H.rz); g.userData.y.bend(Y.turn); } part(g, Y.pieces, low); if (cord) cord.along(cordLine(Y, [g.userData.y.wideY, g.userData.y.wideZ], low(0.7, 1.4))); }
        if (G.spare) put(G.spare, { ...S.T, y: 0.1 + low(S.T.x, S.T.z) }); return;
      }
      const whole = (g, P) => { if (!g) return; if (!g.userData.y) return put(g, P); if (!C.broke) { part(g, null); g.scale.set(1, 1, 1); return put(g, P); } g.visible = true; g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); const l = g.userData.len; part(g, [-1, 1].map((d) => ({ ...falls([P.x + d * 0.25 * l, C.part === 'do' ? P.y : 0.5, P.z], C.since, g.userData.y.low + 0.01, d), g: d * 0.25 * l })), (x, z) => (at.ground ? at.ground(x, z) : 0)); };
      if (G.on) put(G.on, S.W); else if (late && G.got) put(G.got, S.W); else { whole(G.work, S.W); if (G.work && S.apart && !G.work.userData.y) G.work.scale.y = 1 + S.apart * 0.12; }
      if (cord) { cord.mesh.visible = !!S.pull; if (S.pull) { // once or twice round the upright stick, and an end in each hand
        const P = [], T = S.T, low = 0.02, tail = (p, s) => [[p[0] + s * 0.05, Math.max(low, p[1] - 0.18), p[2] + 0.03], [p[0] + s * 0.08, Math.max(low, p[1] - 0.4), p[2] + 0.02]], y = 0.62; P.push(...tail(S.L, -1).reverse(), S.L); if (S.pull.off) P.push([0, 0.3, 1.72]); else for (let i = 0; i <= 18; i++) { const a = Math.PI + (i / 18) * Math.PI * 3; P.push([T.x + Math.cos(a) * 0.05, y - 0.03 + (i / 18) * 0.08, T.z - Math.sin(a) * 0.05]); } P.push(S.R, ...tail(S.R, 1)); cord.along(P); } }
      if (G.bow) put(G.bow, S.B || { x: 1.0, y: 0.06, z: 1.25, ry: 0.5 });
      const top = G.work ? G.work.userData.half * 2 * (HOLLOW.test((sc.work || {}).name || '') ? 0.62 : 0.94) : 0.02, there = (P, y) => ({ x: P.x, y, z: P.z }); if (S.T.in && G.tool && !G.tool.userData.y) S.T.y = mix(0.06, top + G.tool.userData.len / 2, S.T.in);
      if (G.heap) put(G.heap, there({ x: S.W.x + 0.05, z: S.W.z }, top + G.heap.userData.half * 0.5)); if (spark && sc.red) { const on = sc.act === 'drill' && late, k = C.part === 'see' ? 0 : sc.lit ? 0 : smooth(C.u * 2.2 - 0.3); spark.group.visible = on; if (on) { spark.group.position.set(S.W.x + 0.05, top + (G.heap ? G.heap.userData.half : 0) + 0.01, S.W.z + 0.03); spark.dot.material.color.copy(spark.hot).lerp(spark.grey, k); spark.dot.scale.setScalar((1 + 0.12 * Math.sin(C.u * 40) * (1 - k)) * (1 - 0.3 * k)); spark.flame.visible = !!sc.lit && C.part === 'after'; spark.flame.scale.set(1, 0.9 + 0.2 * Math.sin(C.u * 90), 1); } }
      if (!(late && sc.got && sc.act !== 'hit' && sc.act !== 'tap' && sc.act !== 'scrape' && sc.act !== 'chop')) whole(G.tool, S.T);
      if (G.work && sc.act === 'shoot') drawString(G.work, S.W);
    },
  };
}
// From one part of it to the next his hands and what is in them go over, and do not jump. (What gives, breaks or flies has its own way of getting there.)
export function makeEase() {
  let was = null, from = null, key = '', t0 = 0; const V = (a, b, u) => a.map((x, i) => mix(x, b[i], u)), O = (a, b, u) => { if (!a || !b) return b; const o = { ...b }; for (const k of ['x', 'y', 'z', 'rx', 'ry', 'rz']) if (typeof a[k] === 'number' && typeof b[k] === 'number') o[k] = mix(a[k], b[k], u); return o; };
  return (sc, C, P, t) => {
    const k = `${sc.at}|${C.part}|${C.act}|${C.round}`; if (k !== key) { from = key.split('|')[0] === String(sc.at) && !(C.part === 'take' && C.u < 0.2) ? was : null; key = k; t0 = t; }
    const u = smooth((t - t0) / 0.45); if (from && u < 1 && !sc.legs && !P.give && !P.T.fly && !P.W.fly && !C.broke) P = { ...P, W: O(from.W, P.W, u), T: O(from.T, P.T, u), B: O(from.B, P.B, u), L: V(from.L, P.L, u), R: V(from.R, P.R, u), bend: mix(from.bend, P.bend, u), sway: mix(from.sway, P.sway, u) };
    was = P; return P;
  };
}
// what he is told to do with himself for it (frog.js)
export const motionOf = (S, k = 1) => ({ play: { k, hands: [S.L, S.R], bend: S.bend, nod: S.nod, sway: S.sway, puff: S.puff, foot: 0, mouth: S.mouth }, gaze: S.look, feel: S.feel });
// his face while he is at it
export const faceFor = (feel, base) => (feel === 'down' ? { ...base, sad: Math.max(base.sad, 0.75), words: [] } : feel === 'ouch' ? { ...base, fright: Math.max(base.fright, 0.35), worry: Math.max(base.worry, 0.6), words: [] } : base);
// what of it is to be seen now: the piece of work he is at, if the try it belongs to is known
let liveCoal = null;
export function sceneNow(p, sim, L, now) {
  const w = L && L.work, seg = p.use === 'work' && !p.hold && !p.sleeping && sim.act && sim.act.segs && sim.act.segs.find((g) => g.use === 'work' && now >= g.start && now < g.end); if (!seg || !w || !w.scene || !(w.scene > seg.start - 15 * 60_000 && w.scene < seg.end)) return null;
  const sc = (L.scenes || []).find((x) => x.at === w.scene); if (!sc) return null;
  if (sc.hearth?.coal || sc.hearth?.profile) { if (!liveCoal || liveCoal.at !== sc.at) liveCoal = { at: sc.at, start: now }; return { sc, C: clock(sc, (now - liveCoal.start) / 1000) }; }
  return { sc, C: clock(sc, (now - seg.start) / 1000, (seg.end - seg.start) / 1000) };
}
