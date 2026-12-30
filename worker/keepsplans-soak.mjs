// Days on the island with his thinking, his goes, the weather, hunger, sleep, a sore hand and what comes between them all going at once. A stand-in writes his thoughts (nobody is paid), and every
// go he writes down is followed to its end: done, told as put off, or gone without a word. Run: node keepsplans-soak.mjs [days] [seed] [root of another copy to compare, or -] [bitter]
import { pathToFileURL } from 'node:url';
export async function days(n = 3, seed = 1, root = new URL('../', import.meta.url).href, bitter = false) {
  const life = await import(new URL('docs/life.js', root)), B = await import(new URL('worker/src/brain.js', root)), { worldStep } = await import(new URL('worker/src/worldstep.js', root));
  const real = Math.random; let s = seed * 7919 + 17; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, pick = (l) => l[Math.floor(rnd() * l.length)]; Math.random = rnd;
  const T0 = Date.UTC(2026, 11, 29), MIN = 60_000, says = (text) => { const b = { content: [{ type: 'text', text }], stop_reason: 'end_turn' }; return { ok: true, status: 200, headers: new Map(), json: async () => b, text: async () => JSON.stringify(b) }; };
  const judge = async () => says(JSON.stringify({ what_happens: 'It gave a little, and that was all.', used_up: [], worn: [], new_items: [], changes: [], effect: {}, catch: '', high: false, got: false }));
  const env = { ANTHROPIC_API_KEY: 'x', CLAUDE_FAST_MODEL: 'm', THINK_EVERY_MIN: '12', IDLE_THINK_EVERY_MIN: '8', QUIET_THINK_MAX_MIN: '15' }, cfg = { maxPerDay: 120, every: 12, idleEvery: '8', quietMax: '15' };
  const own = [['a hazel stick', 'stiff'], ['a dry reed stem', 'light'], ['a sharp flint flake', 'sharp'], ['a length of twisted reed cord', 'long']].map(([name, t], k) => ({ id: `p${k + 1}`, name, note: '', traits: [t], wet: 10, at: T0, uses: 0 }));
  let sim = life.initialState(T0, 1337 + seed), m = { ...B.emptyMind(T0), started: T0 - 9e8, pack: own, packNext: 9, warm: 60, workshop: { nextId: 9, items: [['o5', 'a pale willow stick'], ['o6', 'a flat piece of slate'], ['o7', 'a scrap of leather']].map(([id, name]) => ({ id, name, note: '', traits: ['small'], where: 'shelf', from: 'pack', at: T0, wet: 10 })) }, quill: { name: 'Quill', bond: 40, interests: [], thoughts: [], talks: [], things: [], gifts: 0, lastTalkAt: T0, lastThinkAt: 0, thinkTryAt: 0, visits: [] } };
  const wrote = [], errs = {}; let k = 0, thoughts = 0, stuck = 0, shiver = 0, rest = 0, awake = 0, longest = 0, waiting = 0, hungry = 0;
  try {
    for (let i = 0; i < n * 1440; i++) {
      const now = T0 + i * MIN; B.HEALTH.counts = {}; const wet = Math.sin(i / 390), kind = wet > 0.75 ? 'storm' : wet > 0 ? 'snow' : 'cloudy';
      m = { ...m, weather: { at: now, kind, tempC: (bitter ? -1 : 1) + 2 * Math.sin(i / 500), windKmh: kind === 'storm' ? 38 : 12, rainMm: kind === 'cloudy' ? 0 : 1, humidity: 85, cloud: 80, day: life.daylight(now) > 0.5 } };
      if (bitter) m = { ...m, roof: { damp: 0.86, at: now, snow: 0, seen: 3, stage: 3 } }; // a hard frost and a roof that lets water through
      if (i === 700) m = { ...m, hurts: [...(m.hurts || []), { id: 'h1', kind: 'cut', part: 'hand', side: 'left', deep: 0.3, first: 0.3, at: now, by: 'a sharp edge that slipped' }] };
      ({ sim, m } = worldStep(sim, m, now, { rnd })); const p = life.pose(sim, now);
      try {
        if (B.shouldThink(sim, m, now, cfg)) {
          thoughts++; const need = sim.needs, L = [], plan = []; let t = null;
          if (need.belly < 40 && rnd() < 0.7) plan.push(`use ${pick(['bugpatch', 'log', 'berrybush', 'shallows'])}`);
          if (rnd() < 0.6) { const ids = [pick([...(m.pack || []), ...((m.workshop || {}).items || []).filter((x) => x.where === 'shelf')])].filter(Boolean), it = ids[0]; if (it) { k++; const what = `${pick(['bend', 'scrape', 'rub', 'split'])} the ${it.name.replace(/^an? /, '')}, way ${k}`; t = { what, at: now, id: it.id }; plan.push(`stay in: ${what}`); if (rnd() < 0.75) L.push(`${it.id} | to ${what}`); } }
          plan.push(pick(['stay in: resting at the back', 'go hill', 'stay in: watching the mouth', 'wander', 'think'])); const text = `=== THOUGHT ===\nThought ${i}: ${pick(['the wind', 'my belly', 'Quill', 'the snow'])} and ${pick(['the stick', 'the shore', 'the roof', 'the old log'])}.\n=== PLAN ===\n${plan.join('\n')}\n${L.length ? `=== TRY ===\n${L.join('\n')}\n` : ''}=== END ===`;
          let c = 0; ({ sim, m } = await B.think(sim, m, now, 0, {}, env, async () => (c++ ? judge() : says(text)))); if (m.lastError && m.lastError.at === now) throw new Error(m.lastError.errors[0]); if (t) wrote.push(t);
        }
        ({ sim, m } = await B.tryStep(sim, m, now, env, judge));
      } catch (e) { const x = String(e.stack || e).split('\n').slice(0, 3).join(' < '); errs[x] = (errs[x] || 0) + 1; }
      for (const g of (m.tries || []).slice(-3)) for (const w of wrote) if (!w.done && g && g.intent.endsWith(`way ${w.what.split('way ')[1]}`)) { w.done = now; }
      for (const e of (m.events || []).slice(-8)) for (const w of wrote) if (!w.done && !w.told && (e.kind === 'later' && new RegExp(`${w.what.split(', ')[1]}(?:$|\\D)`).test(e.label || '') && !/^means to/.test(e.label) || e.kind === 'refused' && /^TRY/.test(e.text || '') && Math.abs(e.t - w.at) < 1000)) w.told = now;
      if (m.pendingTry) { waiting++; longest = Math.max(longest, now - m.pendingTry.at); } if (!p.sleeping) { awake++; if (['stay'].includes((sim.act || {}).kind)) rest++; if ((m.warm ?? 60) < 36) shiver++; } if (sim.needs.belly < 20) hungry++;
    }
  } finally { Math.random = real; }
  for (const [id, f] of Object.entries(m.faults || {})) errs[id] = `${f.n}x ${f.msg}`;
  const now0 = T0 + n * 1440 * MIN; const old = wrote.filter((w) => w.at < T0 + (n * 1440 - 60) * MIN), pc = (x, of) => Math.round((x / (of || 1)) * 100);
  return { days: n, thoughtsADay: Math.round(thoughts / n), wroteADay: Math.round(old.length / n), doneADay: Math.round(old.filter((w) => w.done).length / n), done: pc(old.filter((w) => w.done).length, old.length), told: pc(old.filter((w) => !w.done && w.told).length, old.length), silent: pc(old.filter((w) => !w.done && !w.told).length, old.length), longestHang: Math.round(longest / MIN), sitting: pc(rest, awake), shivering: pc(shiver, awake), hungry: pc(hungry, n * 1440), left: old.filter((w) => !w.done && !w.told).map((w) => w.what).slice(0, 6), putOffTold: Math.round((m.events || []).filter((e) => e.kind === "later" && now0 - e.t < 86400000).length), belly: Math.round(sim.needs.belly), restNow: Math.round(sim.needs.rest), errs };
}
if (process.argv[1] && process.argv[1].endsWith('keepsplans-soak.mjs')) console.log(await days(Number(process.argv[2]) || 3, Number(process.argv[3]) || 1, process.argv[4] && process.argv[4] !== '-' ? pathToFileURL(process.argv[4].replace(/\/?$/, '/')).href : undefined, process.argv[5] === 'bitter'));
