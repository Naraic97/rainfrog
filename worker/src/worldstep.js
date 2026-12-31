// One round of the island with no thinking in it: every system, in order, each in its own slot (steady.js). To add a system, add a line here.
// The order matters: weather and his body first, then the land, then living things, then what happens where they meet, last of all his things.
import { benchTrue } from './benchtrue.js';
import { keepGoes } from './knowhow.js';
import { coalThere } from './pickings.js';
import { countCoals } from './coals.js';
import { stickBack } from './stickback.js';
import { hoofBack } from './hoofback.js';
import { flakeBack } from './flakeback.js';
import { flaskBack } from './flaskback.js';
import { gladStep } from './glad.js';
import { countGoes, trueReasons, trueDust, notDinner, fedLate, snowTook, fedSeed } from './spinning.js';
import { roundStep } from './clayround.js';
import { musicStep } from './tunes.js';
import { falseSparks } from './fire.js';
import { oldFlames, noBlankNames, onShavings } from './flames.js';
import { saidRight } from './deed.js';
import { bowBack } from './bowback.js';
import { bowDry } from './bowdry.js';
import { unsnapped, bowMade, bowKept } from './bending.js';
import { neverWas } from './neverwas.js';
import { meantStep, unread, dryTests } from './meant.js';
import { feelStep, pullUnder } from './feel.js';
import { lookStep, goneStep } from './look.js';
import { backfill, readList } from './remember.js';
import { noticeStep } from './notice.js';
import * as life from '../../docs/life.js';
import { TREES } from '../../docs/trees.js';
import { tidyStep } from './tidy.js';
import { quietStep } from './quiet.js';
import { freeHomeSpot, lowerFirst, tick, pondStep, wildStep, gearOf, wholeLessons } from './brain.js';
import { weatherAll } from './weathering.js';
import { waterStep } from './water.js';
import { fireStep, stormStep } from './fire.js';
import { hearthStep } from './hearthwatch.js';
import { warmthStep } from './warmth.js';
import { clayStep } from './claywear.js';
import { rememberKnot } from './carry.js';
import { seedsLaid } from './sow.js';
import { rememberMat, rememberFur } from './bedding.js';
import { carried, dryPad, noGlass } from './knots.js';
import { handsStep } from './hands.js';
import { growStep } from './timber.js';
import { broodStep } from './brood.js';
import { guestStep } from './guest.js';
import { deedStep, unstick } from './quillife.js';
import { giveFrom, homeOf, mendWhispers, routeNotes, wholeName } from './quill.js';
import { pelletStep } from './pellets.js';
import { burntTree, happenStep, bugStep, cropAt, restingPlace } from './happenings.js';
import { clearStep } from './clearground.js';
import { fungiStep, sickNeeds } from './fungi.js';
import { step as tripStep, bedsStep, quillStep as tripQuill } from './trip.js';
import { react } from './reacts.js';
import { run } from './steady.js';
import { turnStep } from './mechanics.js';
import { slateStep } from './slate.js';
import { craftStep } from './crafts.js';
import { storyStep } from './journey.js';
import { drumBack, evening, drumHome } from './drumback.js';
import { step as drumStep } from './drumhead.js';
import { screenStep, wallsOf, wishStep } from './shelter.js';
import { thingsOf } from './brain.js';
import { joinStep } from './joined.js';
import { joinsStep } from './pieces.js';
import { mixStep } from './madeof.js';
import { tellApart } from './sticks.js';
import { hearStep } from './hearing.js';
import { projectStep } from './projects.js';
import { bookTryStep } from './frombook.js';
import { letGo, letGoNone } from './settled.js';
import { saltStep } from './salt.js';
import { ashStep } from './ashwater.js';
import { paintStep } from './paint.js';
import { setRight } from './bark.js';
import { roofDown } from './quilldoes.js';
import * as woods from './woods.js';
import { nettleStep } from './nettles.js';
import { coneStep } from './pines.js';
import { leafStep } from './leaves.js';
import { thirstStep, rainIn } from './fresh.js';
import { everydayStep } from './everyday.js';
import { fishStep } from './fish.js';
import { nervesStep } from './nerves.js';
import { hurtStep } from './injuries.js';
import { bodyStep } from './body.js';
import { toadStep } from './toadskin.js';
import { heronStep } from './heron.js';
import { whenceStep } from './whence.js';
import { brewStep, tipsyStep, quillSips } from './brew.js';
import { step as herbStep } from './herbs.js';
import { folkStep, owlStep, hearsay } from './folk.js';
import { strayStep } from './stray.js';
import { peakStep } from './peak.js';
import { hareStep } from './hare.js';
import { shoreStep, turtleStep } from './tides.js';
import { stockStep, mealStep } from './stock.js';
import { shellStep } from './shells.js';
import { placeNear } from './trial.js';
import { bookStep } from './bookshelf.js';
import { caseStep } from './bookcase.js';
import { loanStep } from './loans.js';
import { moveStep } from './carryover.js';
import { arriveStep } from './arrivals.js';
import { friendStep } from './friends.js';
import { farStep } from './farfrog.js';
import { companyStep } from './company.js';
import { step as larderStep } from './larder.js';
import { campStep } from './quillcamp.js';
import { nestStep } from './quilloldnest.js';
import { step as mudStep } from './mud.js';
import { step as thatchStep } from './thatch.js';
import { snowStep, marksStep } from './snow.js';
import { iceStep, meltStep } from './ice.js';
import { hatStep, habitStep } from './hat.js';
import { galeStep } from './gale.js';
import { caughtStep } from './caughtout.js';
import { joinsLater } from './mend.js';
import { roofStep } from './roof.js';
import * as clothing from './clothing.js';
import * as winter from './winter.js';
import { crossingStep, putOut, airOver } from './crossing.js';
const withNeeds = (sim, r) => ({ sim: r.needs === sim.needs ? sim : { ...sim, needs: r.needs }, m: r.m });
export const SYSTEMS = [
  ['gear', (sim, m) => ({ sim: { ...sim, weather: airOver(sim, m.weather), gear: gearOf(m), ...(m.stream && m.stream.rainAt ? { rainAt: m.stream.rainAt } : {}) }, m })],
  ['putting out', (sim, m, now, o) => putOut(sim, m, now, o.rnd)],
  ['pond', (sim, m, now) => pondStep(sim, m, now)],
  ['meant', (sim, m, now) => meantStep(sim, m, now)],
  ['books', (sim, m, now) => bookStep(sim, m, now)],
  ['his bookcase', (sim, m, now) => ({ sim, m: caseStep(sim, m, now) })],
  ['the book he borrowed', (sim, m, now) => ({ sim, m: loanStep(sim, m, now) })],
  ['feel', (sim, m, now) => feelStep(sim, m, now)],
  ['under him', (sim, m, now) => pullUnder(sim, m, now)],
  ['look', (sim, m, now) => goneStep(sim, lookStep(sim, m, now), now)],
  ['music', (sim, m, now, o) => musicStep(sim, m, now, o.rnd)],
  ['clayround', (sim, m, now) => roundStep(sim, m, now)],
  ['notice', (sim, m, now) => noticeStep(sim, m, now)],
  ['memory', (sim, m, now) => ({ sim, m: readList(wholeLessons(backfill(unread(dryTests(bowKept(bowMade(unsnapped(falseSparks(burntTree(neverWas(m, now))))))))))) })],
  ['flames', (sim, m, now) => { const r = noBlankNames(sim, m); return { sim: r.sim, m: keepGoes(countGoes(countCoals(coalThere(benchTrue(drumHome(evening(drumBack(fedSeed(snowTook(fedLate(notDinner(trueDust(trueReasons(flaskBack(flakeBack(hoofBack(stickBack(onShavings(bowBack(saidRight(oldFlames(r.m))))))))))))))))))))), now) }; }],
  ['glad', (sim, m, now) => gladStep(sim, m, now)],
  ['snow', (sim, m, now) => snowStep(sim, m, now)], ['ice', (sim, m, now) => iceStep(sim, m, now)], ['ice he took', (sim, m, now) => ({ sim, m: meltStep(m, now) })], ['marks', (sim, m, now) => marksStep(sim, m, now)],
  ['winter reserve', (sim, m, now) => winter.reserveStep(sim, m, now)],
  ['body', (sim, m, now, o) => tick(sim, m, now, o.wake || 0)],
  ['what he carries over', (sim, m, now) => moveStep(sim, m, now)],
  ['roof', (sim, m, now) => ({ sim, m: roofStep(sim, m, now) })],
  ['new marks', (sim, m, now) => marksStep(sim, m, now)],
  ['water', (sim, m, now) => waterStep(sim, m, now)],
  ['pellets', (sim, m, now) => ({ sim, m: pelletStep(sim, m, now) })],
  ['happenings', (sim, m, now, o) => happenStep(sim, m, now, o.rnd)],
  ['what comes in the night', (sim, m, now, o) => ({ sim, m: arriveStep(sim, m, now, o.rnd) })],
  ['tides', (sim, m, now, o) => shoreStep(sim, m, now, o.rnd)],
  ['what there is to gather', (sim, m, now) => { const p = life.pose(sim, now), r = mealStep(sim, m, now); return { sim: r.sim, m: stockStep(r.m, p.sleeping || life.atSail(sim) ? null : placeNear(life.PLACES, p.x, p.z), now) }; }],
  ['shells of what he ate', (sim, m, now) => ({ sim, m: shellStep(sim, m, now) })],
  ['bugs', (sim, m, now) => bugStep(sim, m, now)],
  ['hands', (sim, m, now) => handsStep(sim, m, now)],
  ['trees', (sim, m, now) => growStep(m, now)],
  ['storm', (sim, m, now, o) => stormStep(sim, m, now, TREES, o.rnd)],
  ['fire', (sim, m, now, o) => hearthStep(sim, fireStep(sim, m, now, o.rnd), now)],
  ['what his wood has done', (sim, m, now) => ({ sim, m: woods.seeStep(sim, m, now) })],
  ['pine cones', (sim, m, now) => coneStep(m, now)],
  ['dead leaves', (sim, m, now) => leafStep(sim, m, now)],
  ['toothed plants', (sim, m, now, o) => nettleStep(sim, m, now, o.rnd)],
  ['clay', (sim, m, now) => clayStep(sim, m, now)],
  ['mud', (sim, m, now) => mudStep(sim, m, now)],
  ['thatch', (sim, m, now) => thatchStep(sim, m, now)],
  ['firelight', (sim, m) => { const f = (m.fires || []).find((x) => x.state === 'flames' && !x.tree); return { sim: { ...sim, fireAt: f ? { x: f.x, z: f.z } : null }, m }; }],
  ['what he goes back to', (sim, m, now) => ({ sim, m: everydayStep(sim, m, now) })],
  ['clothes put away', (sim, m) => clothing.step(m)],
  ['his hat', (sim, m) => ({ sim, m: hatStep(m) })],
  ['the hat in the rain', (sim, m, now) => ({ sim, m: habitStep(sim, m, now) })],
  ['warmth', (sim, m, now) => warmthStep(sim, m, now)],
  ['caught out', (sim, m, now) => ({ sim, m: caughtStep(sim, m, now) })],
  ['thirst', (sim, m, now) => thirstStep(sim, m, now)],
  ['mushrooms', (sim, m, now, o) => fungiStep(sim, m, now, restingPlace, o.rnd)],
  ['sickness', (sim, m, now) => withNeeds(sim, sickNeeds(sim.needs, m, now))],
  ['butterflies', (sim, m, now, o) => broodStep(sim, m, now, o.rnd)],
  ['beds', (sim, m, now) => bedsStep(m, now, cropAt)],
  ['quill in the cold', (sim, m, now, o) => guestStep(sim, m, now, o.rnd)],
  ['quill', (sim, m, now, o) => deedStep(sim, roofDown(setRight(unstick(mendWhispers(m, now), now), now), now), now, (mm, t) => giveFrom(mm, t, now), o.rnd)],
  ['quill camp', (sim, m, now) => campStep(sim, m, now)],
  ['old nest', (sim, m, now) => ({ sim, m: nestStep(m, now) })],
  ['quill trip', (sim, m, now, o) => tripQuill(sim, m, now, o.rnd)],
  ['quill place', (sim, m) => ({ sim: { ...sim, qctx: { home: homeOf(m), doing: (m.quill && m.quill.doing) || null } }, m })],
  ['trip', (sim, m, now) => withNeeds(sim, tripStep(sim.needs, m, now))],
  ['the sea', (sim, m, now, o) => crossingStep(sim, m, now, o.rnd)],
  ['the great wind', (sim, m, now) => galeStep(sim, m, now)],
  ['wild places', (sim, m, now) => wildStep(sim, m, now)],
  ['notes', (sim, m, now) => routeNotes(m, now)],
  // names that were once cut off in the middle of a word
  ['cut names', (sim, m) => { const cut = (t) => { const n = String((t && t.name) || ''); return n.length === 60 || (n.length === 40 && /\s\S$/.test(n)) || (n.length === 50 && /\s\S{1,3}$/.test(n)); }, fix = (t) => (cut(t) ? { ...t, name: wholeName(`${t.name}-`, t.name.length) } : t), q = m.quill; if (!((q && q.things) || []).some(cut) && !(m.pack || []).some(cut) && !(m.out || []).some(cut) && !(m.creations || []).some(cut)) return m; return { ...m, creations: (m.creations || []).map((t) => (cut(t) ? { ...fix(t), name: fix(t).name.replace(/,\s*(?:maybe|perhaps|possibly)$/i, '') } : t)), pack: (m.pack || []).map(fix), out: (m.out || []).map(fix), ...(q ? { quill: { ...q, things: (q.things || []).map(fix) } } : {}) }; }],
  // and names that start with a capital, as at the head of a sentence
  ['small letters', (sim, m) => { const big = (t) => !!t && lowerFirst(t.name) !== String(t.name || ''), fix = (l) => ((l || []).some(big) ? l.map((t) => (big(t) ? { ...t, name: lowerFirst(t.name) } : t)) : l), w = m.workshop, q = m.quill, o = { pack: fix(m.pack), out: fix(m.out), creations: fix(m.creations) }, wi = w && fix(w.items), qt = q && fix(q.things); if (o.pack === m.pack && o.out === m.out && o.creations === m.creations && (!w || wi === w.items) && (!q || qt === q.things)) return m; return { ...m, ...o, ...(w ? { workshop: { ...w, items: wi } } : {}), ...(q ? { quill: { ...q, things: qt } } : {}) }; }],
  // he sleeps a little further from the ledge than he did, and the leaves he had laid under him come with him
  ['his bow', (sim, m, now) => bowDry(m, now)],
  ['his bed', (sim, m) => { const H = life.HOME, b = life.homeSpot('bed'), was = (o) => o && o.place === 'burrow' && (o.y || 0) < 0.3 && Math.hypot(o.x - H.x - H.ox * 0.65, o.z - H.z - H.oz * 0.65) < 0.02; return (m.out || []).some(was) ? { ...m, out: m.out.map((o) => (was(o) ? { ...o, x: b.x, z: b.z } : o)) } : m; }],
  // lists of chat subjects that were once taken for things he cares about are let go
  ['stray interests', (sim, m) => { const odd = (i) => / talked about it$/.test(i.why || '') && /,| and /i.test(i.name || '') && (i.strength || 0) <= 3; return (m.interests || []).some(odd) ? { ...m, interests: m.interests.filter((i) => !odd(i)) } : m; }],
  ['turning', (sim, m, now) => turnStep(sim, m, now, life.pose(sim, now))],
  ['rain in pots', (sim, m) => rainIn(m)],
  ['fish', (sim, m, now, o) => fishStep(sim, m, now, o.rnd)],
  ['whence', (sim, m) => whenceStep(m)],
  ['kinds of stick', (sim, m) => tellApart(m)], ['made of', (sim, m) => mixStep(m)],
  ['joined things', (sim, m, now) => joinStep(m, now)], ['joins', (sim, m, now) => joinsLater(joinsStep(m, now), now)],
  ['doorway', (sim, m) => { const n = screenStep(m), w = wallsOf(n); return { sim: w.length || sim.walls ? { ...sim, walls: w } : sim, m: n }; }],
  ['met wishes', (sim, m) => wishStep(m, thingsOf(m).map((i) => i.name))],
  ['drum skins', (sim, m, now) => drumStep(sim, m, now)],
  ['sea water', (sim, m, now) => saltStep(sim, m, now)],
  ['ash and burnt shells', (sim, m, now) => ({ sim, m: ashStep(sim, m, now) })],
  ['paint', (sim, m, now) => ({ sim, m: paintStep(sim, m, now) })],
  ['brewing', (sim, m, now, o) => quillSips(sim, brewStep(sim, m, now), now, o.rnd)],
  ['merry', (sim, m, now) => tipsyStep(sim, m, now)],
  ['herbal effects', (sim, m, now) => herbStep(sim, m, now)],
  ['crafts', (sim, m, now) => craftStep(sim, m, now)],
  ['story', (sim, m, now) => storyStep(sim, m, now)],
  ['projects', (sim, m, now) => projectStep(sim, m, now)],
  ['out of a book', (sim, m, now) => ({ sim, m: bookTryStep(sim, m, now) })],
  ['slate', (sim, m, now) => slateStep(sim, m, now)],
  ['larder', (sim, m, now, o) => larderStep(sim, m, now, o.rnd)],
  ['folk', (sim, m, now, o) => { const x = folkStep(sim, m, now, o.rnd); if (!x.fed) return x; const { fed, ...y } = x; return { sim: { ...sim, needs: { ...sim.needs, belly: Math.min(100, sim.needs.belly + fed) } }, m: y }; }],
  ['friends', (sim, m, now, o) => friendStep(sim, m, now, o.rnd)],
  ['far frog', (sim, m, now, o) => farStep(sim, m, now, o.rnd)],
  ['peak', (sim, m, now) => peakStep(sim, m, now)],
  ['hare', (sim, m, now, o) => hareStep(sim, m, now, o.rnd)],
  ['stray', (sim, m, now, o) => strayStep(sim, m, now, o.rnd)],
  ['turtle', (sim, m, now, o) => turtleStep(sim, m, now, o.rnd)],
  ['company', (sim, m, now) => companyStep(sim, m, now)],
  ['hearing', (sim, m, now) => hearStep(sim, m, now)],
  ['let go', (sim, m) => letGo(sim, letGoNone(m))],
  ['owl', (sim, m, now, o) => owlStep(sim, m, now, o.rnd)],
  ['hearsay', (sim, m, now) => hearsay(sim, m, now)],
  ['heron', (sim, m, now, o) => heronStep(sim, m, now, o.rnd)],
  ['the toad', (sim, m, now, o) => toadStep(sim, m, now, o.rnd)],
  ['hurts', (sim, m, now, o) => hurtStep(sim, m, now, o.rnd)],
  ['strength', (sim, m, now) => bodyStep(sim, m, now)],
  ['nerves', (sim, m, now, o) => nervesStep(sim, m, now, o.rnd)],
  ['meetings', (sim, m, now, o) => react(sim, m, now, o.rnd)],
  ['at home', (sim, m, now) => quietStep(sim, m, now)],
  ['his pack', (sim, m, now) => tidyStep(sim, m, now, freeHomeSpot)],
  ['clear ground', (sim, m, now) => clearStep(sim, m, now)],
  // time and weather work on what he carries and what he has left lying about
  ['weathering', (sim, m, now) => { const p = life.pose(sim, now); return noGlass(dryPad(carried(rememberKnot(weatherAll(rememberFur(rememberMat(seedsLaid(m, now), now), now), m.weather, now, placeNear(life.PLACES, p.x, p.z, 3.5), undefined, life.inCafe(p, 0) ? 'warmroom' : life.inHome(p) || life.inShed(p)))))); }],
];
export function worldStep(sim, m, now, o = {}) { let s = { sim, m }; const opt = { rnd: Math.random, ...o }; for (const [name, fn] of SYSTEMS) s = run(s, name, now, (a, b) => fn(a, b, now, opt)); return s; }
