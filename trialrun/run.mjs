// A copy of him lives some island days at speed, with his real mind. It starts from what the page can read of him, never writes to the real one, and stops at a spending limit.
// Run: node trialrun/run.mjs   env: ANTHROPIC_API_KEY, DAYS (real days, 1 = 4 island days), MAX_USD, MAX_MIN, FAKE=1 for no model
import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process';
const ROOT = path.resolve(new URL('..', import.meta.url).pathname), OUT = path.join(ROOT, 'trialrun/out'); fs.mkdirSync(OUT, { recursive: true });
const DAYS = Number(process.env.DAYS || 5), MAX_USD = Number(process.env.MAX_USD || 6), MAX_MIN = Number(process.env.MAX_MIN || 320), FAKE = !!process.env.FAKE;
const RealDate = Date, t0 = RealDate.now(), spent = { usd: 0, calls: {}, inTok: 0, outTok: 0, failed: 0, longIn: 0 }, log = (f, o) => fs.appendFileSync(path.join(OUT, f), JSON.stringify(o) + '\n');
const seed = JSON.parse(fs.readFileSync(path.join(ROOT, 'trialrun/start.json'), 'utf8')), saved = path.join(OUT, 'state.json'), back = fs.existsSync(saved) ? JSON.parse(fs.readFileSync(saved, 'utf8')) : null; if (back && back.spent) Object.assign(spent, back.spent);
let clock = back ? back.clock : seed.now; const END = seed.now + DAYS * 86400_000;
fs.mkdirSync(OUT, { recursive: true });
globalThis.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(clock); } static now() { return clock; } };
const PRICE = (model) => (/haiku/.test(model) ? [0.1, 0.5] : [2, 10]), realFetch = globalThis.fetch, OK = /(^|\.)(wikipedia\.org|wikimedia\.org|wikisource\.org|inaturalist\.org|gutenberg\.org|wikihow\.com|poetrydb\.org)$/;
let last = null;
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(typeof url === 'string' ? url : url.url || String(url));
  if (u.host === 'pages.local') { const p = path.join(ROOT, 'docs', path.normalize(u.pathname)); return fs.existsSync(p) && fs.statSync(p).isFile() ? new Response(fs.readFileSync(p)) : new Response('', { status: 404 }); }
  if (u.host === 'api.anthropic.com') {
    const body = JSON.parse(init.body), kind = /=== PLAN ===/.test(body.system) && /You are a small rain frog living/.test(body.system) ? 'thought' : /haiku/.test(body.model) ? 'other' : 'design';
    if (kind === 'design') return new Response('{}', { status: 529 }); // what his things look like is not what is being tried here
    if (spent.usd >= MAX_USD) return new Response('{}', { status: 529 });
    const said = FAKE ? { content: [{ type: 'text', text: fake(kind) }], usage: { input_tokens: 10000, output_tokens: 600 } } : null;
    let r = said ? new Response(JSON.stringify(said)) : await realFetch(url, init); for (let i = 0; !said && [429, 500, 529].includes(r.status) && i < 3; i++) { await new Promise((s) => setTimeout(s, 4000 * (i + 1))); r = await realFetch(url, { ...init, signal: AbortSignal.timeout(90_000) }); }
    const text = await r.text(); if (!r.ok) { spent.failed += 1; if (spent.failed <= 5) console.log('model said', r.status, text.slice(0, 200)); return new Response(text, { status: r.status }); }
    const j = JSON.parse(text), us = j.usage || {}, [a, b] = PRICE(body.model), n = (us.input_tokens || 0) + (us.cache_read_input_tokens || 0) + (us.cache_creation_input_tokens || 0), k = n > 100_000 ? 5 : 1; spent.usd += k * (n * a + (us.output_tokens || 0) * b) / 1e6; spent.inTok += n; spent.outTok += us.output_tokens || 0; spent.calls[kind] = (spent.calls[kind] || 0) + 1;
    if (kind === 'thought') { const out = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join(''), user = body.messages[0].content; last = { t: clock, out, showed: (user.match(/Something you (?:took on|set aside)[\s\S]*?(?=\n\n)/g) || []), again: /came out the same each time/.test(user) }; }
    return new Response(text, { status: 200 });
  }
  if (!OK.test(u.host) || FAKE) return new Response('', { status: 503 });
  return realFetch(url, { ...init, cf: undefined, signal: AbortSignal.timeout(8000) });
};
const fake = (kind) => (kind === 'thought' ? `=== THOUGHT ===\nI want to weave a thick reed mat out of the pond rushes.\n=== PLAN ===\ngo pond\nwander\n${Math.random() < 0.1 ? '=== PROJECT ===\nkeep | a thick reed mat to sleep on | the floor is cold\n' : ''}=== END ===` : 'Nothing much came of it.');
const { Frog } = await import('../worker/src/index.js'), life = await import('../docs/life.js'), brain = await import('../worker/src/brain.js');
class Store { constructor() { this.m = new Map(); this.alarm = null; } async get(k) { return this.m.has(k) ? structuredClone(this.m.get(k)) : undefined; } async put(k, v) { this.m.set(k, structuredClone(v)); } async delete(k) { this.m.delete(k); } async getAlarm() { return this.alarm; } async setAlarm(t) { this.alarm = t; } }
// what the page is shown is nearly all of him, though not quite in the shape he keeps it
const KINDS = (await import('../worker/src/fungi.js')).KINDS || [], closeOf = (s, i) => { const n = s.events.filter((e) => /^looked closely at/.test(e.label) && e.label.includes(i.name.replace(/^(?:a|an|the) /, ''))), l = n.at(-1); return l ? { close: { key: i.state, name: i.name, text: i.now, saw: i.note || '', at: l.t, n: n.length } } : {}; };
function born(s) {
  const nearest = (p) => Object.keys(life.PLACES).sort((a, b) => Math.hypot(life.PLACES[a].x - p.x, life.PLACES[a].z - p.z) - Math.hypot(life.PLACES[b].x - p.x, life.PLACES[b].z - p.z))[0], drop = ({ activity, talk, waiting, thought, denAt, camp, trip, home, reply, plan, stay, shelf, stage, ...q }) => q;
  const out = s.out.filter((i) => !/^q/.test(i.id)).map((i) => ({ id: i.id, name: i.name, note: i.note || '', model: i.model, x: i.x, z: i.z, y: i.y, src: i.src, art: i.art || undefined, place: i.home ? 'burrow' : nearest(i), at2: i.place, leftAt: i.leftAt || s.now, at: i.leftAt || s.now, uses: 0, ...(/^w/.test(i.id) ? { wild: true, goneAt: s.now + 20 * 3600_000, ...(/mushroom/.test(i.name) ? { fungus: (KINDS.find((k) => i.name.includes(k.name.replace(/^(?:a|an|one|two|three|four|some) /, ''))) || {}).id } : {}), ...closeOf(s, i) } : {}), ...(i.why ? { why: i.why } : {}), seen: { key: i.state, text: i.seen || i.now, at: s.now } }));
  const m = { ...brain.emptyMind(), events: s.events, thoughts: s.thoughts, diary: s.diary, granted: s.granted, browsed: s.browsed, read: s.read, reading: Object.fromEntries(s.reading.map((b) => [b.title, b])), heard: s.heard, folk: s.folkRaw || {}, pack: s.pack.map(({ now, ...p }) => p), out, lessons: s.lessons, stream: s.stream, art: s.art, gifts: s.gifts.filter((g) => !g.item), name: s.name, weather: s.weather, creations: s.creations, interests: s.interests, dreams: s.dreams, warm: s.warm, water: s.water, voice: s.voice, workshop: { ...s.workshop, nextId: 1 + Math.max(0, ...s.workshop.items.map((i) => Number(/^o(\d+)$/.exec(i.id)?.[1]) || 0)) }, trees: s.trees, started: s.mind.started, day: s.mind.day, thinksToday: s.mind.thinksToday, nextThinkAt: s.now, adoptedPlanAt: s.now, story: s.journey.story, storyAt: s.now, tidied: 1, hap: { at: s.now, wet: 0, blow: 0, sea: 0, frost: 0, last: {}, days: [], n: 60 } };
  m.tries = s.events.filter((e) => e.kind === 'make' && /^tried/.test(e.label)).map((e) => ({ t: e.t, intent: e.label.replace(/^tried (?:to )?/, ''), names: [], ids: [], what: e.text || '', made: /Now holding: ([^.]*)/.exec(e.text || '')?.[1].split(', ') || [] })).slice(-40); m.tryAt = (m.tries.at(-1) || {}).t || 0;
  const q = s.quill; if (q) m.quill = { ...(fullQuill || {}), ...drop(q), lastThinkAt: 0 }; return { sim: s.sim, m };
}
const { emptyQuill } = await import('../worker/src/quill.js').then((x) => x, () => ({})); const fullQuill = emptyQuill ? emptyQuill(clock) : null;
const st = new Store(), start = back || born(seed); await st.put('sim', start.sim); await st.put('mind', start.m);
const env = { PAGES_BASE: 'http://pages.local', ANTHROPIC_API_KEY: FAKE ? 'x' : process.env.ANTHROPIC_API_KEY, CLAUDE_FAST_MODEL: 'claude-haiku-5-5', THINK_EVERY_MIN: '12', MAX_THINKS_PER_DAY: '120' }; if (!env.ANTHROPIC_API_KEY) throw new Error('no key');
const frog = new Frog({ storage: st }, env); let nEv = Math.max(0, ...start.m.events.map((e) => e.t)), steps = 0, pushed = RealDate.now(), stop = null;
const write = () => { fs.writeFileSync(saved, JSON.stringify({ clock, sim: st.m.get('sim'), m: st.m.get('mind'), spent })); fs.writeFileSync(path.join(OUT, 'summary.json'), JSON.stringify({ from: seed.now, to: clock, islandDays: Math.round((clock - seed.now) / 21600_000 * 10) / 10, minutes: Math.round((RealDate.now() - t0) / 60000), steps, stop, spent, projects: (st.m.get('mind').projects || {}).list || [], faults: st.m.get('mind').faults || {}, health: st.m.get('mind').health }, null, 1)); };
const push = () => { if (!process.env.GITHUB_ACTIONS) return; try { execSync(`git add -f trialrun/out && git commit -qm "Trial run so far [skip ci]" && git push -q origin HEAD:${process.env.GITHUB_REF_NAME}`, { cwd: ROOT, stdio: 'pipe' }); } catch (e) { console.log('could not save so far', String(e.stderr || e).slice(0, 200)); } };
while (clock < END) {
  clock += 60_000; last = null; const { m, sim } = await frog.step(true); steps += 1;
  if (last) log('thoughts.jsonl', { ...last, plan: (m.thoughts.at(-1) || {}).plan, needs: sim.needs, warm: m.warm, open: ((m.projects || {}).list || []).filter((p) => p.is === 'open').map((p) => p.id) });
  for (const e of m.events.filter((x) => x.t > nEv)) log('events.jsonl', e); nEv = Math.max(nEv, ...m.events.map((e) => e.t));
  if (spent.usd >= MAX_USD) stop = 'spending limit'; else if (RealDate.now() - t0 > MAX_MIN * 60_000) stop = 'out of time'; if (stop) break;
  if (steps % 120 === 0) { write(); console.log(new RealDate(clock).toISOString(), `$${spent.usd.toFixed(2)}`, JSON.stringify(spent.calls), 'failed', spent.failed); if (RealDate.now() - pushed > 12 * 60_000) { pushed = RealDate.now(); push(); } }
}
stop = stop || 'done'; write(); push(); console.log('stopped:', stop, JSON.stringify(spent)); process.exit(0);
