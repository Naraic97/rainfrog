// Everything about the frog as a creature that grows: what it has unlocked, what it plans, what it is
// interested in and wants, what it looks up at the cafe, and what visitors leave for it.
// No dependencies. Imported by wake.mjs.

import * as life from '../docs/life.js';

// ---------- abilities that unlock as it goes ----------

export const ABILITIES = [
  { id: 'cafe', wake: 3, label: 'The internet cafe opens', desc: 'You can look things up on Wikipedia with a LOOK UP block, and the frog can browse at the cafe.' },
  { id: 'longer_plans', wake: 5, label: 'Longer plans', desc: 'Your PLAN can have 16 steps instead of 8.' },
  { id: 'reshape', wake: 8, label: 'Reshape yourself and the world', desc: 'You can change your own body (frog.js), the ground and light (world.js), the panel (ui.js) and the front page (index.html).' },
  { id: 'more_hands', wake: 15, label: 'More hands', desc: 'You can write 10 files a wake instead of 6, up to 60 KB each instead of 40 KB.' },
];
export const CORE_FILES = ['docs/frog.js', 'docs/world.js', 'docs/ui.js', 'docs/index.html'];

export function abilitiesFor(n) { return ABILITIES.filter((a) => n >= a.wake).map((a) => a.id); }
export function nextAbility(n) { return ABILITIES.find((a) => n < a.wake) || null; }
export function limitsFor(n, base) {
  const has = abilitiesFor(n);
  return {
    ...base,
    maxFilesPerWake: has.includes('more_hands') ? 10 : base.maxFilesPerWake,
    maxFileBytes: has.includes('more_hands') ? 60_000 : base.maxFileBytes,
    planSteps: has.includes('longer_plans') ? 16 : 8,
  };
}
export function abilityReport(n) {
  return { wake: n, list: ABILITIES.map((a) => ({ ...a, unlocked: n >= a.wake })) };
}

// ---------- the plan: what it intends to do over the next few hours ----------

const clean = (s, max) => String(s || '').replace(/\s+/g, ' ').replace(/[<>]/g, '').trim().slice(0, max);

export function parsePlan(text, maxSteps) {
  const intents = [];
  const problems = [];
  for (const raw of String(text || '').split('\n')) {
    const line = raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim();
    if (!line) continue;
    const m = line.match(/^(use|go|wander|think|say|wait)\b\s*(.*)$/i);
    if (!m) { problems.push(`plan line not understood: "${line.slice(0, 60)}"`); continue; }
    const verb = m[1].toLowerCase();
    const rest = m[2].trim();
    if (intents.length >= maxSteps) { problems.push(`plan: only ${maxSteps} steps are kept, the rest were dropped`); break; }
    if (verb === 'use' || verb === 'go') {
      const id = rest.toLowerCase().replace(/^(the|to)\s+/, '').replace(/[^a-z]/g, '');
      if (!life.PLACES[id]) { problems.push(`plan: "${line.slice(0, 40)}" is not a place (places: ${Object.keys(life.PLACES).join(', ')})`); continue; }
      intents.push({ a: verb, place: id });
    } else if (verb === 'wander') intents.push({ a: 'wander' });
    else if (verb === 'think') intents.push({ a: 'think', text: clean(rest, 160) || undefined });
    else if (verb === 'say') {
      const t = clean(rest.replace(/^["“]|["”]$/g, ''), 120);
      if (!t) { problems.push('plan: say needs something to say'); continue; }
      intents.push({ a: 'say', text: t });
    } else if (verb === 'wait') intents.push({ a: 'wait', minutes: Math.min(15, Math.max(1, parseInt(rest, 10) || 3)) });
  }
  return { intents, problems };
}

// ---------- interests and wants ----------

const keyOf = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export function parseInterests(text) {
  const out = [];
  const problems = [];
  for (const raw of String(text || '').split('\n')) {
    const line = raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim();
    if (!line) continue;
    const parts = line.split('|').map((x) => x.trim());
    const name = clean(parts[0], 40);
    if (!name) continue;
    let strength = parseInt(parts[1], 10);
    if (!Number.isFinite(strength)) strength = 3;
    strength = Math.min(5, Math.max(1, strength));
    out.push({ name, strength, why: clean(parts.slice(2).join(' | '), 140) });
    if (out.length >= 12) { problems.push('interests: only 12 are kept'); break; }
  }
  return { list: out, problems };
}

export function parseWants(text) {
  const out = [];
  for (const raw of String(text || '').split('\n')) {
    const line = clean(raw.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ''), 140);
    if (line) out.push(line);
    if (out.length >= 6) break;
  }
  return out;
}

export function emptyInterests() { return { interests: [], wants: [], pastWants: [] }; }

export function mergeInterests(prev, newInterests, newWants, n, at) {
  const data = JSON.parse(JSON.stringify(prev && prev.interests ? prev : emptyInterests()));
  for (const it of newInterests) {
    const key = keyOf(it.name);
    if (!key) continue;
    let cur = data.interests.find((x) => x.key === key);
    if (!cur) { cur = { key, name: it.name, strength: it.strength, why: it.why, first: n, firstAt: at, last: n, mentions: 0, history: [] }; data.interests.push(cur); }
    cur.name = it.name;
    cur.strength = it.strength;
    if (it.why) cur.why = it.why;
    cur.last = n;
    cur.mentions += 1;
    cur.history.push([n, it.strength]);
    cur.history = cur.history.slice(-40);
  }
  if (newWants) {
    const keep = [];
    for (const text of newWants) {
      const key = keyOf(text);
      const old = data.wants.find((w) => keyOf(w.text) === key);
      keep.push({ text, first: old ? old.first : n, last: n });
    }
    for (const w of data.wants) {
      if (!keep.some((k) => keyOf(k.text) === keyOf(w.text))) data.pastWants.push({ text: w.text, first: w.first, last: w.last });
    }
    data.pastWants = data.pastWants.slice(-20);
    data.wants = keep;
  }
  data.interests.sort((a, b) => b.strength - a.strength || b.last - a.last);
  return data;
}

// ---------- the cafe: looking things up ----------

export function parseLookups(text) {
  return String(text || '').split('\n').map((l) => clean(l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ''), 80)).filter(Boolean).slice(0, 3);
}

async function getJson(url, ms = 8000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'User-Agent': 'rainfrog/1.0 (small hobby project, GitHub Actions)', Accept: 'application/json' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export async function lookUp(topics, base = process.env.WIKI_BASE || 'https://en.wikipedia.org') {
  const found = [];
  for (const topic of topics) {
    try {
      const s = await getJson(`${base}/w/rest.php/v1/search/page?q=${encodeURIComponent(topic)}&limit=1`);
      const page = s.pages && s.pages[0];
      if (!page) { found.push({ topic, title: null, extract: 'Nothing was found for that.' }); continue; }
      const sum = await getJson(`${base}/api/rest_v1/page/summary/${encodeURIComponent(page.key)}`);
      found.push({ topic, title: String(sum.title || page.title || '').slice(0, 100), extract: String(sum.extract || page.description || '').slice(0, 700) });
    } catch (e) {
      found.push({ topic, title: null, extract: `The cafe could not look that up (${String(e.message).slice(0, 60)}).` });
    }
  }
  return found;
}

// ---------- gifts: things the owner leaves as GitHub issues ----------

export async function fetchGifts(env = process.env) {
  const repo = env.GITHUB_REPOSITORY;
  const token = env.GITHUB_TOKEN;
  if (!repo || !token) return [];
  const base = env.GITHUB_API_BASE || 'https://api.github.com';
  const owner = repo.split('/')[0];
  try {
    const r = await fetch(`${base}/repos/${repo}/issues?state=open&creator=${encodeURIComponent(owner)}&per_page=5&sort=created&direction=asc`, {
      signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'rainfrog', 'X-GitHub-Api-Version': '2022-11-28' },
    });
    if (!r.ok) return [];
    const issues = await r.json();
    return issues
      .filter((i) => !i.pull_request && i.user && i.user.login === owner)
      .slice(0, 4)
      .map((i) => ({ file: `gift #${i.number}`, number: i.number, text: `${i.title}\n${i.body || ''}`.trim().slice(0, 1500) }));
  } catch { return []; }
}

export async function closeGifts(gifts, wake, env = process.env) {
  const repo = env.GITHUB_REPOSITORY;
  const token = env.GITHUB_TOKEN;
  if (!repo || !token) return;
  const base = env.GITHUB_API_BASE || 'https://api.github.com';
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'rainfrog', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' };
  for (const g of gifts) {
    if (!g.number) continue;
    try {
      await fetch(`${base}/repos/${repo}/issues/${g.number}/comments`, { method: 'POST', headers, signal: AbortSignal.timeout(8000), body: JSON.stringify({ body: `The frog read this on wake ${wake}.` }) });
      await fetch(`${base}/repos/${repo}/issues/${g.number}`, { method: 'PATCH', headers, signal: AbortSignal.timeout(8000), body: JSON.stringify({ state: 'closed', state_reason: 'completed' }) });
    } catch { /* a gift that stays open is simply read again */ }
  }
}

// ---------- telling the frog about its body and the island ----------

const hhmm = (t) => new Date(t).toISOString().slice(11, 16);

export function describeBody(sim, events, n, nowMs) {
  const p = life.pose(sim, nowMs);
  const needs = life.NEEDS.map((k) => `${k} ${Math.round(sim.needs[k])}`).join(', ');
  const mood = life.moodLabel(life.moodOf(sim.needs));
  const places = Object.entries(life.PLACES).map(([id, pl]) => {
    const [uid, u] = Object.entries(pl.uses)[0];
    const closed = u.requires && !sim.abilities.includes(u.requires);
    const wait = Math.max(0, Math.ceil(((sim.cooldowns[`${id}:${uid}`] || 0) - nowMs) / 60000));
    const restores = Object.entries(u.restores).map(([k, v]) => `${k} +${v}`).join(', ');
    return `- ${id} (${pl.name}): ${u.doing}, ${u.minutes} min, helps ${restores}${closed ? ' [not open yet]' : wait ? ` [used recently, ready in ${wait} min]` : ''}`;
  });
  // the last dozen things, plus any step that was refused (so it always learns why)
  const keep = new Set([...events.filter((e) => e.kind !== 'refused').slice(-12), ...events.filter((e) => e.kind === 'refused').slice(-6)]);
  const recent = events.filter((e) => keep.has(e)).map((e) => `${hhmm(e.t)} ${e.kind === 'refused' ? 'could not: ' + e.text : (e.label || e.kind)}${e.text && e.kind !== 'refused' ? ` ("${e.text}")` : ''}`);
  const nxt = nextAbility(n);
  const lines = [
    `It is ${life.partOfDay(nowMs)} on the island. Right now you are: ${p.label}.`,
    `Needs (0 to 100, they drain by themselves while you are awake): ${needs}. You feel ${mood}.`,
    'A day on your island is six real hours long, so four island days and four nights pass in each real day; the sky follows that. You sleep for half an hour in the middle of each island night (about 05:30, 11:30, 17:30 and 23:30 UTC), in the burrow. That happens by itself.',
    'If a need gets very low, your body goes and looks after it by itself before carrying on with your plan. When nothing is planned it potters about, strolls and visits places.',
    life.weatherSentence(sim.weather) ? `The weather outside right now is ${life.weatherSentence(sim.weather)}. It is real weather from the real world. Rain suits you; cold and heat wear you down, and shelter helps.` : null,
    'Places you can use:',
    ...places,
    recent.length ? `What your body did since you last woke:\n${recent.join('\n')}` : 'Nothing happened since you last woke (this is your first wake, or the island was just made).',
    `Unlocked so far: ${sim.abilities.length ? ABILITIES.filter((a) => sim.abilities.includes(a.id)).map((a) => a.label).join('; ') : 'nothing yet'}.`,
    nxt ? `Next unlock: "${nxt.label}" at wake ${nxt.wake}.` : 'Everything is unlocked.',
  ];
  return lines.join('\n');
}
