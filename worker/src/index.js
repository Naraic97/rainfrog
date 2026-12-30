// The frog's always-on body and mind on Cloudflare.
// One Durable Object holds the island's state and keeps its own clock with an alarm.
// The Worker answers the page (GET /state) and a cron trigger makes sure the clock never stops.

import { windStep } from './weatherwas.js';
import { givePresent } from './present.js';
import { readEnd } from './bookshelf.js';
import { keepGifts, allGifts } from './giftlog.js';
import * as life from '../../docs/life.js';
import * as mindmod from '../../engine/mind.mjs';
import { ask, addLesson, loadHealth, healthSnapshot, fillLooks, restoreClay, slumpTile, tryStep, pondStep, wildStep, gearOf, tidyClay, tidyCreations, seeBytes, addPicture, MAX_PICTURE_B64, TICK_MS, emptyMind, tick, adoptWakePlan, shouldThink, think, publicState, HEALTH, addGift, refreshWeather, grantItem, answerWish, diaryDue, writeDiary, browseStep, offerFirstCall, wakeDue, dispatchWake, dreamStep } from './brain.js';
import { wildFrogStep } from './wildfrog.js';
import { lookBack } from './trip.js';
import { worldStep } from './worldstep.js';
import { save, saveStep, listSaves, restore } from './saves.js';
import { spaced, stretched } from '../../docs/widen.js';
import { lookOver } from './watcher.js';
import { journeyPublic } from './journey.js';
import { folkTalk } from './minds.js';
import { leaner } from './lean.js';
import { run, runAsync, mend, fit } from './steady.js';
import { noteStore, noteArchive, noteReindex, noteBackfill, noteRecall, noteWaits } from './gauge.js';
import { waits, unasked, longer } from './budget.js';
import { memoryArchive } from './memoryarchive.js';
import { recall, epochOf } from './memoryrecall.js';
import { reindexStep } from './memoryreindex.js';
import { backfillStep, guardedRecall } from './memorybackfill.js';
import { drawStep, artWeather } from './art.js';
import { markStep } from './signs.js';
import { leadIn } from './guest.js';
import { quillWatch, quillThink, quillTalk, quillPublic, quillVisitStep, quillReply, tellQuill, quillHomeStep, offerQuill, quillDecide, quillRead, quillReflect, tidyBench, routeNotes, whisperFrog, WHISPER } from './quill.js';
import { radioStep, showStep, workshopStep, workshopPublic, offerItem, peepStep, modelStep, designOwnStep, handThingStep, followWant, overhearWant, overhearNote, followHear, followNote, followEnd, buildStep, shrineStep } from './workshop.js';
import { dueAt } from './carryover.js';
import { enabled as postalEnabled, postalStep, postalPublic, postalNotices } from './postoffice.js';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Cache-Control': 'no-store' };

// compare two strings without stopping at the first difference
function sameSecret(a, b) {
  a = String(a || ''); b = String(b || '');
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

async function getJson(url) {
  try {
    const r = await fetch(url, { cf: { cacheTtl: 120 } });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
async function getText(url) {
  try { const r = await fetch(url, { cf: { cacheTtl: 120 } }); return r.ok ? await r.text() : ''; } catch { return ''; }
}

export class Frog {
  constructor(state, env) {
    this.state = state;
    this.env = env;
    this.wrong = new Map(); // wrong passphrases lately, by where they came from
  }

  async load() {
    const s = this.state.storage;
    let sim = await s.get('sim');
    let m = (await s.get('mind')) || emptyMind();
    // the land was spaced out: all that is his is moved along with it, once, and a copy of how it was is kept (docs/widen.js)
    if (sim && !(sim.spaced && m.spaced)) { await save(s, sim, m, Date.now(), 'before', 'map-spaced'); sim = spaced(sim); m = spaced(m); await s.put('sim', sim); await s.put('mind', m); }
    // later the west was given more room, and what lay round the mountain, the lake and the heath went with it
    if (sim && !(sim.stretched && m.stretched)) { await save(s, sim, m, Date.now(), 'before', 'map-stretched'); sim = stretched(sim); m = stretched(m); await s.put('sim', sim); await s.put('mind', m); }
    const base = this.env.PAGES_BASE;
    const file = await getJson(`${base}/memory/world-state.json`);
    const wakeInfo = await getJson(`${base}/memory/state.json`);
    const skillsFile = await getJson(`${base}/memory/skills.json`);
    if (skillsFile && Number.isFinite(skillsFile.coding)) m.codingXp = skillsFile.coding;
    // its skills are its interests, so keep a copy of the interests file (and how often each has come back)
    const intFile = await getJson(`${base}/memory/interests.json`);
    if (intFile && Array.isArray(intFile.interests)) m.fileInterests = intFile.interests.map((i) => ({ name: i.name, strength: i.strength, mentions: i.mentions || 0, why: i.why || '', faded: !!(wakeInfo && i.last < (wakeInfo.wakes || 0) - 3) }));
    if (intFile && Array.isArray(intFile.wants)) m.fileWants = intFile.wants.map((w) => w.text);
    // his notes as they are kept, and any he has written that are still to be typed up at the cafe
    const saved = await getText(`${base}/memory/notes.md`), fresh = await getJson(`${base}/memory/notes-new.json`);
    if (saved) m.savedNotes = saved;
    m.notesWaiting = fresh && fresh.text ? { at: fresh.at, text: String(fresh.text) } : null;
    const wake = (wakeInfo && wakeInfo.wakes) || 0;
    if (!sim) {
      // the very first time, carry on from the frog that the wakes have been looking after
      sim = file && file.pos ? { ...spaced(file), queue: [] } : life.initialState(Date.now());
      m.started = Date.now();
      m.adoptedPlanAt = 0; // so the first thing it does is follow the plan the last wake left
    }
    return { sim, m, wake, file, wakeInfo };
  }

  async step(allowThink = true) {
    const s = this.state.storage;
    loadHealth((await s.get('mind') || {}).health);
    const now = Date.now();
    let { sim, m, wake, file, wakeInfo } = await this.load();
    const archive = memoryArchive(this.env.MEMORY_ARCHIVE === '1'); archive.observe(m);
    m = windStep(refreshWeather(m, now), now);
    ({ sim, m } = worldStep(sim, m, now, { wake }));
    ({ sim, m } = adoptWakePlan(sim, m, file)); archive.observe(m);
    // GitHub's timer can miss runs, so with a token it starts a wake itself every few hours
    if (wakeDue(m, now, this.env)) {
      const err = await dispatchWake(this.env);
      m = { ...m, lastDispatchAt: now, wakeDispatch: { at: now, error: err } };
    }
    const held = waits(HEALTH, this.env, now); noteWaits(HEALTH, held, now); // whose allowance for today is spent (budget.js)
    const cfg = { maxPerDay: Number(this.env.MAX_THINKS_PER_DAY) || 120, idleEvery: held.thoughts ? longer(this.env.IDLE_THINK_EVERY_MIN, 4) : this.env.IDLE_THINK_EVERY_MIN, quietMax: this.env.QUIET_THINK_MAX_MIN };
    if (allowThink && (this.env.GEMINI_API_KEY || this.env.ANTHROPIC_API_KEY) && shouldThink(sim, m, now, cfg)) {
      const base = this.env.PAGES_BASE;
      const [interests, found, journal, sightFile] = await Promise.all([
        getJson(`${base}/memory/interests.json`), getJson(`${base}/memory/found.json`), getText(`${base}/memory/journal.md`), getJson(`${base}/memory/sight.json`),
      ]);
      let recalled = [];
      try {
        if (this.env.MEMORY_RECALL === '1' && this.env.MEMORY_RECALL_REQUIRE_BACKFILL === '1') {
          const result = await guardedRecall(s, sim, m, now);
          recalled = result.lines; noteRecall(HEALTH, result, now);
        } else recalled = await recall(s, sim, m, now, this.env.MEMORY_RECALL === '1');
      } catch { console.error('memory recall: unavailable this thought'); }
      ({ sim, m } = await runAsync({ sim, m }, 'thinking', now, (x, y) => think(x, y, now, wake, { interests, found, journal, sight: sightFile, name: wakeInfo && wakeInfo.name, recalled }, this.env)));
      archive.observe(m);
      // the body may have a new plan: bring it up to the moment before saving
      ({ sim, m } = run({ sim, m }, 'body', now, (x, y) => tick(x, y, Date.now(), wake)));
    }
    archive.observe(m);
    const env = this.env, drawEnv = held.drawings ? unasked(env) : env, quillEnv = held.quill ? { ...env, QUILL_THINK_EVERY_MIN: longer(env.QUILL_THINK_EVERY_MIN, 8) } : env, slot = async (name, fn) => { ({ sim, m } = await runAsync({ sim, m }, name, now, fn)); archive.observe(m); };
    if (allowThink) await slot('trying', (a, b) => tryStep(a, b, now, env));
    await slot('art weather', (a, b) => artWeather(b, now));
    if (allowThink) await slot('looking back', (a, b) => lookBack(a, b, now, env, ask));
    if (allowThink) await slot('drawing', (a, b) => drawStep(a, b, now, env, ask));
    await slot('marks', (a, b) => markStep(a, b, now));
    // sitting at the cafe it really looks something up, and the page shows what is on its screen
    await slot('first call', (a, b) => offerFirstCall(a, b, now));
    await slot('cafe', (a, b) => browseStep(a, b, now, undefined, env));
    if (allowThink) await slot('reading on', (a, b) => readEnd(a, b, now, env, ask, addLesson));
    // asleep, it dreams once a sleep
    await slot('dream', (a, b) => dreamStep(a, b, now, env));
    // at the radio it really listens to something; at the bench it chooses what to do with what is there
    await slot('peep', (a, b) => peepStep(a, b, now));
    await slot('show', (a, b) => showStep(a, b, now));
    await slot('radio', (a, b) => radioStep(a, b, now, env));
    if (allowThink) await slot('radio end', (a, b) => followEnd(a, b, now, env));
    await slot('wild frog', (a, b) => wildFrogStep(a, b, now));
    await slot('workshop', (a, b) => workshopStep(a, b, now, env, undefined, held.bench));
    if (allowThink) {
      await slot('models', (a, b) => modelStep(b, now, drawEnv)); await slot('own designs', (a, b) => designOwnStep(b, now, drawEnv)); await slot('hand things', (a, b) => handThingStep(b, now, drawEnv));
      await slot('building', (a, b) => buildStep(b, now, drawEnv)); await slot('shrine', (a, b) => shrineStep(a, b, now, env));
    }
    // the hedgehog has thoughts of its own, and when it visits they really talk
    await slot('quill home', (a, b) => quillHomeStep(b, now));
    await slot('quill visit', (a, b) => quillVisitStep(a, b, now));
    if (allowThink) for (const [name, fn] of [['quill reply', quillReply], ['quill watch', quillWatch], ['quill read', quillRead], ['quill decide', quillDecide], ['quill reflect', quillReflect], ['quill think', quillThink], ['quill talk', quillTalk]]) await slot(name, (a, b) => fn(a, b, now, quillEnv));
    await slot('quill asked in', (a, b) => leadIn(a, b, now)); // at once, so that whoever is watching sees the frog make room
    // the others who come by have minds of their own as well, and talk when he goes over to them
    if (allowThink) await slot('folk talk', (a, b) => folkTalk(a, b, now, env));
    // at the end of each island day it writes a few lines in its diary
    if (allowThink && (env.GEMINI_API_KEY || env.ANTHROPIC_API_KEY)) await slot('diary', async (a, b) => { const due = diaryDue(b, now); return due ? writeDiary(b, due, now, env) : b; });
    await slot('tidying', (a, b) => tidyCreations(fillLooks(tidyBench(slumpTile(restoreClay(tidyClay(a, b, now), now), now), now))));
    // look it all over before it is kept
    { const g = mend(sim, m, now); sim = g.sim; m = g.m; const f = fit(m); m = { ...f.m, bytes: f.size }; }
    try {
      const retired = await archive.retire(s, m, now); noteArchive(HEALTH, retired, now);
      if (retired.failed || retired.indexFailed) console.error('memory archive: write failures', retired.failed, retired.indexFailed);
    } catch { console.error('memory archive: could not be checked this time'); }
    // Reindex privately on the existing alarm, never on a public read. Do not hold up the body on failure.
    let reindexedEpoch = null;
    if (allowThink && this.env.MEMORY_ARCHIVE === '1' && this.env.MEMORY_REINDEX_V2 === '1' && this._reindexedEpoch !== epochOf(m)) {
      try {
        const p = await reindexStep(s, m, now, true);
        if (p) { noteReindex(HEALTH, p, now); if (p.status === 'done') reindexedEpoch = p.epoch; }
      } catch { console.error('memory reindex: unavailable this time'); }
    }
    // Recover old firsthand records from same-timeline full copies only, on the alarm.
    // Do not start on a public page read and never activate recall here.
    if (allowThink && this.env.MEMORY_ARCHIVE === '1' && this.env.MEMORY_BACKFILL_V1 === '1' && this._backfilledEpoch !== epochOf(m)) {
      try {
        const p = await backfillStep(s, m, now, true);
        if (p) { noteBackfill(HEALTH, p, now); if (p.status === 'done') this._backfilledEpoch = p.epoch; }
      } catch { console.error('memory backfill: unavailable this time'); }
    }
    // Postal correspondence has its own durable store; it never changes physical plans. A read of /state or /mail cannot trigger it.
    if (allowThink && postalEnabled(env)) {
      try {
        const postalNow = Date.now();
        const thought = (m.thoughts || []).at(-1);
        await postalStep({ storage: s, env, now: postalNow, ask,
          allowDecision: !!(env.GEMINI_API_KEY || env.ANTHROPIC_API_KEY) && !waits(HEALTH, env, postalNow).thoughts && !life.pose(sim, postalNow).sleeping,
          context: { thoughts: (m.thoughts || []).slice(-3).map(t => t.text), where: thought && thought.where } });
        m = await postalNotices(s, m);
      } catch { console.error('post office: skipped this turn'); }
    }
    try { noteStore(HEALTH, m, now); } catch (e) { console.error('his memory was not measured this time', e); }
    m = { ...m, health: healthSnapshot() };
    await s.put('sim', sim);
    await s.put('mind', m);
    if (reindexedEpoch !== null) this._reindexedEpoch = reindexedEpoch;
    try { await keepGifts(s, m); } catch (e) { console.error('what was left for him was not written down this time', e); }
    try { await saveStep(s, sim, m, now); } catch (e) { console.error('no copy was kept this time', e); }
    return { sim, m, now };
  }

  async ensureAlarm() {
    const at = await this.state.storage.getAlarm();
    if (!at) await this.state.storage.setAlarm(Date.now() + TICK_MS);
  }

  // one thing at a time touches his stored mind: a gift or offer that arrives while a long step (with its model calls) is running
  // used to be written and then overwritten when that step finished, so some things never showed up
  locked(fn) {
    const run = (this._q || Promise.resolve()).then(fn, fn);
    this._q = run.catch(() => {});
    return run;
  }

  async alarm() {
    // while he sits at the radio, the next stretch of it is listened to on the side and added when it has been heard
    let quick = false, due = null; try { const did = await this.locked(() => this.step()); due = did && did.m ? dueAt(did.sim, did.m, Date.now()) : null; quick = !!(did && did.m && did.m.dial && Date.now() - did.m.dial.at < 5 * 60_000); if (!this._hearing) { this._hearing = true; this.followRadio().catch(() => {}).finally(() => { this._hearing = false; }); } } finally { await this.state.storage.setAlarm(Math.min(Date.now() + (quick ? 12_000 : TICK_MS), due ? Math.max(due + 300, Date.now() + 1500) : Infinity)); } // with his hand on the dial he is not kept waiting a whole minute
  }

  async followRadio() {
    if (!this.env.GEMINI_API_KEY) return;
    const { sim, m } = await this.snapshot(), w = followWant(sim, m, Date.now()) || overhearWant(sim, m, Date.now());
    if (!w) return;
    const got = await followHear(w, this.env);
    await this.locked(async () => { const s = this.state.storage, cur = await s.get('mind'); if (cur) await s.put('mind', (w.over ? overhearNote : followNote)(cur, w, got, Date.now())); });
  }

  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/mail') return json(await postalPublic(this.state.storage, this.env));
    await this.ensureAlarm();
    if (request.method === 'POST' && url.pathname === '/gift') return this.locked(() => this.receiveGift(request));
    if (request.method === 'POST' && url.pathname === '/picture') return this.locked(() => this.receivePicture(request));
    if (request.method === 'POST' && url.pathname === '/grant') return this.locked(() => this.receiveGrant(request));
    if (request.method === 'POST' && url.pathname === '/wish-reply') return this.locked(() => this.receiveWishReply(request));
    if (request.method === 'POST' && url.pathname === '/offer') return this.locked(() => this.receiveOffer(request));
    if (request.method === 'POST' && url.pathname === '/tell-quill') return this.locked(() => this.receiveTellQuill(request));
    if (request.method === 'POST' && url.pathname === '/offer-quill') return this.locked(() => this.receiveOfferQuill(request));
    if (request.method === 'POST' && (url.pathname === '/saves' || url.pathname === '/restore')) return this.locked(() => this.copies(request, url.pathname));
    // a light read for the page: advance the body, never call the model from here
    const { sim, m } = await this.snapshot();
    if (url.pathname === '/gifts') return json({ gifts: await allGifts(this.state.storage, m) });
    if (url.pathname === '/state') { const now = Date.now(); let watch = []; try { watch = lookOver(sim, m, now); } catch (e) { console.error('could not look him over', e); } let journey = null; try { journey = journeyPublic(sim, m, now, watch); } catch (e) { console.error('could not join up his journey', e); } return new Response(leaner({ ...publicState(sim, m, now), ...workshopPublic(sim, m, now), ...quillPublic(m, now), watch, journey }, url.searchParams.get('have')), { headers: { 'Content-Type': 'application/json', ...CORS } }); }
    return json({ ok: true });
  }

  // the copies of him: what there is, and putting one back. Only for the owner, and nothing on the page asks for it
  async copies(request, what) {
    if (!this.env.GIFT_KEY) return json({ error: 'There is no passphrase set, so this stays shut.' }, 503);
    let body; try { body = await request.json(); } catch { return json({ error: 'That did not come through properly.' }, 400); }
    { const no = this.barred(request, body); if (no) return no; } const s = this.state.storage;
    if (what === '/saves') return json({ saves: await listSaves(s) });
    const r = await restore(s, String(body.id || ''), body.word, Date.now()); return json(r, r.error ? 400 : 200);
  }

  // wrong guesses are counted: after a few from one place it has to wait, longer each time. The right one clears it
  barred(request, body) {
    const from = request.headers.get('x-from') || 'unknown', now = Date.now(), w = this.wrong.get(from) || { n: 0, until: 0 };
    if (now < w.until) return json({ error: 'Too many wrong tries. Wait a while and try again.' }, 429);
    if (sameSecret(body && body.key, this.env.GIFT_KEY)) { this.wrong.delete(from); return null; }
    w.n += 1; w.until = w.n >= 6 ? now + Math.min(6 * 3600_000, 60_000 * 2 ** (w.n - 6)) : 0; this.wrong.set(from, w); if (this.wrong.size > 500) this.wrong.delete(this.wrong.keys().next().value);
    return json({ error: 'That passphrase is not right.' }, 401);
  }

  // a note from the website. Only someone who knows the passphrase can leave one.
  async receiveGift(request) {
    if (!this.env.GIFT_KEY) return json({ error: 'Leaving notes is not switched on yet.' }, 503);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'That did not come through properly.' }, 400); }
    { const no = this.barred(request, body); if (no) return no; }
    const s = this.state.storage;
    const m = (await s.get('mind')) || emptyMind();
    if (WHISPER.test(String(body.text || ''))) { const w = whisperFrog(m, body.text, Date.now()); if (w.error) return json({ error: w.error }, 400); await s.put('mind', w.m); return json({ ok: true, whispered: true }); }
    const r = addGift(m, body.text, Date.now());
    if (r.error) return json({ error: r.error }, 400);
    await s.put('mind', r.m);
    if (s.setAlarm) await s.setAlarm(Date.now() + 2000); // he looks up at once
    return json({ ok: true, gift: r.gift });
  }

  // showing it a picture (same passphrase as notes). It is looked at once and dropped; only the words about it are kept.
  async receivePicture(request) {
    if (!this.env.GIFT_KEY) return json({ error: 'Showing pictures is not switched on yet.' }, 503);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'That did not come through properly.' }, 400); }
    { const no = this.barred(request, body); if (no) return no; }
    const data = String((body && body.image) || '');
    if (!data || data.length > MAX_PICTURE_B64 || !/^[A-Za-z0-9+/=]+$/.test(data)) return json({ error: 'That picture is not usable (it must be a small photo).' }, 400);
    const mime = data.startsWith('/9j/') ? 'image/jpeg' : data.startsWith('iVBOR') ? 'image/png' : data.startsWith('UklGR') ? 'image/webp' : null;
    if (!mime) return json({ error: 'Only JPEG, PNG or WebP pictures work.' }, 400);
    const s = this.state.storage;
    const m0 = (await s.get('mind')) || emptyMind();
    const last = (m0.gifts || []).at(-1);
    if (last && Date.now() - last.at < 5000) return json({ error: 'Slow down a little.' }, 429);
    const seen = await seeBytes(data, mime, 'gift', this.env, fetch, '');
    if (!seen) return json({ error: 'Looking at the picture did not work just now. Try again in a moment.' }, 502);
    const m = (await s.get('mind')) || emptyMind();
    const r = addPicture(m, body.caption, seen, Date.now());
    if (r.error) return json({ error: r.error }, 400);
    await s.put('mind', r.m);
    if (s.setAlarm) await s.setAlarm(Date.now() + 2000); // he looks up at once
    return json({ ok: true, gift: r.gift });
  }

  // leaving an object on the workshop's offer table (same passphrase as notes). The frog decides what to do with it.
  async receiveOffer(request) {
    if (!this.env.GIFT_KEY) return json({ error: 'Leaving things is not switched on yet.' }, 503);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'That did not come through properly.' }, 400); }
    { const no = this.barred(request, body); if (no) return no; }
    const s = this.state.storage;
    const m = (await s.get('mind')) || emptyMind();
    const r = offerItem(m, body.name, body.note, Date.now(), body.dest === 'pack' ? 'pack' : 'bench');
    if (r.error) return json({ error: r.error }, 400);
    await s.put('mind', r.m);
    return json({ ok: true, item: r.item });
  }

  // saying something to Quill (same passphrase as notes). He answers in his own words.
  async receiveTellQuill(request) {
    if (!this.env.GIFT_KEY) return json({ error: 'Talking to Quill is not switched on yet.' }, 503);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'That did not come through properly.' }, 400); }
    { const no = this.barred(request, body); if (no) return no; }
    const s = this.state.storage;
    const m = (await s.get('mind')) || emptyMind();
    const r = tellQuill(m, body.text, Date.now());
    if (r.error) return json({ error: r.error }, 400);
    await s.put('mind', r.m);
    return json({ ok: true, ...(r.whispered ? { whispered: true } : {}) });
  }

  // leaving something for Quill himself (same passphrase as notes)
  async receiveOfferQuill(request) {
    if (!this.env.GIFT_KEY) return json({ error: 'Leaving things for Quill is not switched on yet.' }, 503);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'That did not come through properly.' }, 400); }
    { const no = this.barred(request, body); if (no) return no; }
    const s = this.state.storage;
    const m = (await s.get('mind')) || emptyMind();
    const r = offerQuill(m, body.name, body.note, Date.now());
    if (r.error) return json({ error: r.error }, 400);
    await s.put('mind', r.m);
    return json({ ok: true, item: r.item });
  }

  // handing it an object it asked for (same passphrase as notes)
  async receiveGrant(request) {
    if (!this.env.GIFT_KEY) return json({ error: 'Giving things is not switched on yet.' }, 503);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'That did not come through properly.' }, 400); }
    { const no = this.barred(request, body); if (no) return no; }
    const { sim, m } = await this.snapshot();
    const r = body.item === 'parcel' ? givePresent(sim, m, Date.now(), offerItem) : grantItem(sim, m, String(body.item || ''), Date.now());
    if (r.error) return json({ error: r.error }, 400);
    await this.state.storage.put('sim', r.sim);
    await this.state.storage.put('mind', r.m);
    return json({ ok: true, granted: r.m.granted });
  }

  // answering something it wished for (same passphrase as notes): met, not yet, or no
  async receiveWishReply(request) {
    if (!this.env.GIFT_KEY) return json({ error: 'Answering wishes is not switched on yet.' }, 503);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'That did not come through properly.' }, 400); }
    { const no = this.barred(request, body); if (no) return no; }
    const m = (await this.state.storage.get('mind')) || emptyMind();
    const r = answerWish(m, String(body.id || ''), String(body.action || ''), body.text, Date.now());
    if (r.error) return json({ error: r.error }, 400);
    await this.state.storage.put('mind', r.m);
    return json({ ok: true, wishes: r.m.wishes });
  }

  async snapshot() {
    const s = this.state.storage;
    let sim = await s.get('sim');
    const m = (await s.get('mind')) || emptyMind();
    if (!sim) { const r = await this.step(false); return { sim: r.sim, m: r.m }; } // a read never wakes the model
    const M = spaced(m), t = tick(spaced(sim), M, Date.now()); // (load moves what is kept)
    return { sim: t.sim, m: M };
  }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(request.url);
    const stub = env.FROG.get(env.FROG.idFromName('frog'));
    if (request.method === 'POST' && url.pathname === '/picture') {
      const text = await request.text();
      if (text.length > 700_000) return json({ error: 'That picture is too big.' }, 413);
      return stub.fetch(new Request(new URL(url.pathname, request.url), { method: 'POST', body: text, headers: { 'Content-Type': 'application/json', 'x-from': request.headers.get('CF-Connecting-IP') || 'unknown' } }));
    }
    if (request.method === 'POST' && (url.pathname === '/gift' || url.pathname === '/grant' || url.pathname === '/wish-reply' || url.pathname === '/offer' || url.pathname === '/tell-quill' || url.pathname === '/offer-quill' || url.pathname === '/saves' || url.pathname === '/restore')) {
      const text = await request.text();
      if (text.length > 4000) return json({ error: 'That is too long.' }, 413);
      return stub.fetch(new Request(new URL(url.pathname, request.url), { method: 'POST', body: text, headers: { 'Content-Type': 'application/json', 'x-from': request.headers.get('CF-Connecting-IP') || 'unknown' } }));
    }
    // a read-only check that this server can reach the recordings library (public data only)
    if (url.pathname === '/check-sounds') {
      const q = (url.searchParams.get('q') || 'rain frog').slice(0, 60);
      try {
        const r = await fetch(`https://api.inaturalist.org/v1/observations?sounds=true&quality_grade=research&per_page=2&q=${encodeURIComponent(q)}`, { headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project)', Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
        const body = await r.text();
        let wild = null, werr = null; try { wild = (await mindmod.wildSound(q, 'https://api.inaturalist.org', async (u) => { const x = await fetch(u, { headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project)', Accept: 'application/json' }, signal: AbortSignal.timeout(8000) }); if (!x.ok) throw new Error(`HTTP ${x.status}`); return x.json(); })).map((w) => w.name); } catch (e) { werr = String(e.message || e).slice(0, 120); }
        let audio = null; try { const ka = mindmod.keptSound(q)[0]; if (ka) { const a = await fetch(ka.audio, { signal: AbortSignal.timeout(8000) }); audio = { name: ka.name, status: a.status, type: a.headers.get('content-type'), bytes: Number(a.headers.get('content-length')) || null }; try { a.body.cancel(); } catch (e) { /* closed */ } } } catch (e) { audio = { error: String(e.message || e).slice(0, 80) }; }
        if (url.searchParams.get('page')) { const b = await mindmod.browse(q, { paged: true, pages: { [url.searchParams.get('of') || '']: Number(url.searchParams.get('next')) || 0 } }); return json({ title: b.title, results: b.results, article: b.article || null, chars: (b.extract || '').length, starts: String(b.extract || '').slice(0, Number(url.searchParams.get('n')) || 300), error: b.error }); }
        let booth = null; try { const b = await mindmod.browse(`sounds: ${q}`, {}); booth = { title: b.title, results: b.results, audio: b.audio || null, error: b.error || null }; if (b.audio) { const a = await fetch(b.audio, { headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project)', Range: 'bytes=0-999' }, signal: AbortSignal.timeout(8000) }); booth.status = a.status; booth.type = a.headers.get('content-type'); try { a.body.cancel(); } catch (e) { /* closed */ } } } catch (e) { booth = { error: String(e.message || e).slice(0, 120) }; }
        return json({ booth, status: r.status, bytes: body.length, head: body.slice(0, 120), wild, werr, kept: mindmod.keptSound(q).length, audio });
      } catch (e) { return json({ error: String(e.message || e).slice(0, 160) }); }
    }
    if (request.method === 'GET' && url.pathname === '/mail') return stub.fetch(new Request(new URL('/mail', request.url), { method: 'GET' }));
    if (url.pathname === '/gifts') return stub.fetch(new Request(new URL('/gifts', request.url), { method: 'GET' }));
    if (url.pathname !== '/state' && url.pathname !== '/') return json({ error: 'not found' }, 404);
    return stub.fetch(new Request(new URL(`/state${url.searchParams.has('have') ? `?have=${encodeURIComponent(url.searchParams.get('have').slice(0, 4000))}` : ''}`, request.url), { method: 'GET' }));
  },
  async scheduled(event, env, ctx) {
    const stub = env.FROG.get(env.FROG.idFromName('frog'));
    ctx.waitUntil(stub.fetch(new Request('https://frog/state')));
  },
};
