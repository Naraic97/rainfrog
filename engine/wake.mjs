#!/usr/bin/env node
// Wakes the frog once. No dependencies. Needs Node 18+.
// Reads memory + world, asks a model what the frog does, checks it, applies it.

import { seenText } from './sight.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { spaced, spacedState } from '../docs/widen.js';
import * as life from '../docs/life.js';
import * as mind from './mind.mjs';
import { keep, recapText } from './recap.mjs';
import { check as soundCheck } from '../docs/sound.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.env.REPO_ROOT || process.cwd());
const DOCS = path.join(ROOT, 'docs');
const MEM = path.join(DOCS, 'memory');
const OFFER = path.join(ROOT, 'offerings');

const LIMITS = {
  maxFileBytes: 40_000,
  maxFilesPerWake: 6,
  maxWorldBytes: 1_500_000,
  notesChars: 8000,
  journalChars: 30000,
  journalRotateBytes: 120_000,
};
const ALLOWED_EXT = new Set(['.html', '.css', '.js', '.svg', '.json', '.md', '.txt']);

const log = (...a) => console.log(...a);
const read = (p, fallback = '') => { try { return fs.readFileSync(p, 'utf8'); } catch { return fallback; } };

// ---------- path and content checks ----------

export function checkPath(p, abilities = null, wake = 0, skills = null) {
  if (typeof p !== 'string' || !p) return 'missing path';
  if (p.length > 80) return 'path too long';
  if (!/^[A-Za-z0-9._\-\/]+$/.test(p)) return 'only letters, numbers and . _ - / are allowed in paths';
  if (path.posix.normalize(p) !== p) return 'path must be plain, with no ./ or ../';
  if (!p.startsWith('docs/')) return 'you can only change files inside docs/';
  if (p.split('/').some((s) => s === '' || s.startsWith('.'))) return 'no hidden files or empty folders';
  if (p.startsWith('docs/memory/')) return 'memory is written with the JOURNAL, NOTES and NAME markers, not as files';
  if (p.startsWith('docs/vendor/')) return 'docs/vendor/ holds the 3D library and cannot be changed';
  if (p === 'docs/life.js') return 'docs/life.js holds the rules of the island and cannot be changed';
  if (['docs/terrain.js', 'docs/flora.js', 'docs/pond.js'].includes(p)) return `${p} is the shape of the island's ground and cannot be changed`;
  if (p === 'docs/flies.js') return 'docs/flies.js draws the flying insects it hunts and cannot be changed';
  if (p === 'docs/frog.js') return 'docs/frog.js is your own body and cannot be changed';
  if (['worn', 'gathering', 'bendy', 'turns', 'matter', 'quillscene', 'quillwatch', 'stage', 'wovenbit', 'beasts', 'croakpad', 'cafescreen', 'news', 'covers', 'bookcase', 'shelfview', 'roofdamp', 'paths'].some((n) => p === `docs/${n}.js`) || p === 'docs/blocks.js' || p === 'docs/bodyfirst.js' || p === 'docs/resting.js' || p === 'docs/west.js' || p === 'docs/peak.js' || p === 'docs/widen.js' || p === 'docs/scene.js' || p === 'docs/looks.js' || p === 'docs/plantspots.js' || p === 'docs/visitfeel.js' || p === 'docs/torch.js' || p === 'docs/bits.js' || p === 'docs/sewnbit.js' || p === 'docs/asm.js' || p === 'docs/quillmoves.js' || p === 'docs/watch.js' || p === 'docs/overlay.js' || p === 'docs/itemwords.js' || p === 'docs/standing.js' || p === 'docs/drawn.js' || p === 'docs/found.js' || p === 'docs/shaped.js' || p === 'docs/reeds.js' || p === 'docs/nettles.js' || p === 'docs/leaves.js' || p === 'docs/branches.js' || p === 'docs/bookview.js' || p === 'docs/folk.js' || p === 'docs/den.js' || p === 'docs/owl.js' || p === 'docs/growth.js' || p === 'docs/stance.js' || p === 'docs/isle.js' || p === 'docs/belly.js' || p === 'docs/tide.js' || p === 'docs/atwork.js' || p === 'docs/journey.js' || p === 'docs/pages.js' || p === 'docs/planwords.js' || p === 'docs/skills.js' || p === 'docs/thumbs.js' || p === 'docs/thingcards.js' || p === 'docs/named.js' || p === 'docs/gifts.js' || p === 'docs/radiotab.js' || p === 'docs/heron.js' || p === 'docs/heron-move.js' || p === 'docs/hurts.js' || p === 'docs/fish.js' || p === 'docs/chat.js' || p === 'docs/face.js' || p === 'docs/bubbles.js' || p === 'docs/handmade.js' || p === 'docs/portrait.js' || p === 'docs/pointing.js' || p === 'docs/workfx.js' || p === 'docs/mobile.js' || p === 'docs/mobile.css' || p === 'docs/workshop.js' || p === 'docs/radio.js' || p === 'docs/shapes.js' || p === 'docs/waterfx.js' || p === 'docs/instruments.js' || ['docs/music.js', 'docs/synth.js', 'docs/playing.js', 'docs/instrumodels.js', 'docs/musicui.js', 'docs/ropes.js', 'docs/pots.js', 'docs/leanstate.js', 'docs/groundmesh.js', 'docs/grounddetail.js', 'docs/giftbox.js', 'docs/whoshere.js', 'docs/breeze.js', 'docs/openbook.js', 'docs/layout.js', 'docs/unsteady.js', 'docs/seeing.js'].includes(p) || p === 'docs/dance.js' || p === 'docs/readfx.js' || p === 'docs/willow.js' || p === 'docs/home.js' || p === 'docs/plants.js' || p === 'docs/critters.js' || p === 'docs/water.js' || p === 'docs/trees.js' || p === 'docs/handling.js' || p === 'docs/screen.js' || p === 'docs/firefx.js' || p === 'docs/flutter.js' || p === 'docs/art.js' || ['docs/islandhud.js', 'docs/quiet-hud.css', 'docs/meadow.js', 'docs/meadowscene.js'].includes(p) || p === 'docs/windfalls.js' || p === 'docs/wilds.js' || p === 'docs/interests.js' || p === 'docs/mirror.js' || p === 'docs/stream.js' || p === 'docs/mindviews.js' || p === 'docs/quill.js' || p === 'docs/voice.js' || p === 'docs/solid.js' || p === 'docs/inspect.js' || p === 'docs/dial.js' || p === 'docs/radioui.js' || p === 'docs/thoughtcloud.js' || p === 'docs/picture.js') return `${p} is the workshop and the radio, and cannot be changed`;
  if (p === 'docs/weather.js' || p === 'docs/caferoof.js' || p === 'docs/creations.js' || p === 'docs/bedding.js' || p === 'docs/snowlie.js' || p === 'docs/thinned.js') return `${p} draws the live weather and the things you have made, and cannot be changed`;
  if (p === 'docs/sound.js') return 'docs/sound.js plays sounds safely and cannot be changed. You write the sounds themselves in docs/sounds.json';
  if (p === 'docs/sounds.json' && skills) {
    const g = life.canUnlock('sound', skills);
    if (!g.ok) return `docs/sounds.json is locked until you have ${g.missing.join(' and ')}. You get better at an interest by doing things about it`;
  }
  if (['docs/mailbox.css', 'docs/mailbox.js', 'docs/postbox-model.js'].includes(p)) return `${p} is the read-only postal interface and cannot be changed`;
  if (p === 'docs/config.json') return 'docs/config.json says where the always-on part lives and cannot be changed';
  if (abilities && mind.CORE_FILES.includes(p) && !abilities.includes('reshape')) {
    const a = mind.ABILITIES.find((x) => x.id === 'reshape');
    return `${p} is locked until you unlock "${a.label}" at wake ${a.wake} (this is wake ${wake}).`;
  }
  if (!ALLOWED_EXT.has(path.posix.extname(p).toLowerCase())) return 'file type not allowed';
  return null;
}

function syntaxCheckScript(code, asModule) {
  if (!asModule) {
    try { new vm.Script(code); return null; } catch (e) { return e.message; }
  }
  const tmp = path.join(os.tmpdir(), `frogcheck-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(tmp, code);
  try {
    execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' });
    return null;
  } catch (e) {
    return String(e.stderr || e.message).split('\n').find((l) => /Error/.test(l)) || 'syntax error';
  } finally {
    try { fs.unlinkSync(tmp); } catch {}
  }
}

// What stands on the island is made there, by his own hands and out of what the island has. A reflection is for thinking, and nothing new comes out of it onto the ground.
// What he wrote before this rule stays his: he can change it, or take it away. `listed`: what docs/things.json names now
const BY_HAND = 'nothing new can be put on the island from in here. What stands on the island has to be made out there with your own hands, from things you have found';
export function fromNothing(p, text, old = null, listed = []) {
  if (p === 'docs/things.json') { let l = null; try { l = JSON.parse(text).things; } catch { return null; } return Array.isArray(l) && l.some((x) => !listed.includes(x)) ? BY_HAND : null; }
  if (p.startsWith('docs/things/') && old === null) return BY_HAND;
  const shapes = (t) => (String(t || '').match(/\bnew\s+(?:THREE\s*\.\s*)?\w*Geometry\b/g) || []).length, every = (t) => /\bObject\s*\.\s*(?:entries|values|keys)\s*\([^)]*PLACES|\bin\s+(?:\w+\.)?PLACES\b/.test(String(t || ''));
  if (/\.(js|html)$/.test(p) && shapes(text) > shapes(old)) return BY_HAND; // nor hidden inside something that was there already
  return every(text) && !every(old) ? 'it reads out every place there is, and you can only show places you have been to yourself' : null;
}

const CREDITS = ['https://xeno-canto.org/1162628', 'https://creativecommons.org/licenses/by-nc-sa/4.0/'];
export function checkContent(p, text, maxBytes = LIMITS.maxFileBytes, skills = null) {
  const ext = path.posix.extname(p).toLowerCase();
  if (!text.trim()) return 'file is empty';
  if (Buffer.byteLength(text) > maxBytes) return `file is over ${maxBytes} bytes`;

  // the credit for the recording of the real rain frog has to stay on the page, and it links to two places outside. Those two, whole, and no others
  const looked = p === 'docs/index.html' ? CREDITS.reduce((t, c) => t.split(`href="${c}"`).join('href=""'), text) : text;
  for (const m of looked.matchAll(/https?:\/\/([^\s"'<>)\/\\]+)/gi)) {
    if (m[1].toLowerCase() !== 'www.w3.org') return `external address ${m[1]} is not allowed`;
  }
  if (/["'(]\s*\/\/[a-z0-9-]+\.[a-z]{2,}/i.test(text)) return 'external address is not allowed';
  if (/<\s*(iframe|object|embed|base|form)\b/i.test(text)) return 'iframe, object, embed, base and form tags are not allowed';
  if (/http-equiv\s*=\s*["']?refresh/i.test(text)) return 'meta refresh is not allowed';
  if (/XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts|\beval\s*\(|new\s+Function\b|document\.cookie/.test(text)) {
    return 'that script feature is not allowed (network, eval, cookies)';
  }

  if (ext === '.html') {
    if (!/<\/html>\s*$/i.test(text.trim())) return 'page looks cut off: it must end with </html>';
    for (const m of text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const attrs = m[1];
      if (/\bsrc\s*=/i.test(attrs)) continue;
      const type = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]+)/i) || [])[1] || '';
      if (type && !/^(module|text\/javascript|application\/javascript)$/i.test(type)) continue;
      const err = syntaxCheckScript(m[2], /module/i.test(type));
      if (err) return `script has a syntax error: ${err}`;
    }
  } else if (ext === '.js') {
    const err = syntaxCheckScript(text, /^\s*(import|export)\s/m.test(text));
    if (err) return `script has a syntax error: ${err}`;
  } else if (ext === '.svg') {
    if (!/<svg\b/i.test(text) || !/<\/svg>\s*$/i.test(text.trim())) return 'svg looks cut off: it must start with <svg and end with </svg>';
  } else if (ext === '.json') {
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) { return `not valid JSON: ${e.message}`; }
    if (p === 'docs/sounds.json') { const bad = soundCheck(parsed, skills ? Math.max(1, life.soundLevel(skills)) : 5); if (bad.length) return `sounds.json has problems: ${bad.join('; ')}`; }
  } else if (ext === '.css') {
    const open = (text.match(/{/g) || []).length;
    const close = (text.match(/}/g) || []).length;
    if (open !== close) return 'css has unbalanced braces';
  }
  return null;
}

// ---------- reply parsing ----------

function unfence(text) {
  const t = text.replace(/^\s*\n/, '').replace(/\s+$/, '');
  const m = t.match(/^```[^\n]*\n([\s\S]*?)\n```$/);
  return m ? m[1] : t;
}

export function parseReply(raw) {
  let body = raw.replace(/\r\n/g, '\n').trim();
  const whole = body.match(/^```[^\n]*\n([\s\S]*?)\n```$/);
  if (whole && /^=== /m.test(whole[1])) body = whole[1];
  const header = /^=== (JOURNAL|NOTES|NAME|PLAN|INTERESTS|WANTS|LOOK UP|END|FILE (\S+)|DELETE (\S+)) ===\s*$/;
  const blocks = [];
  let cur = null;
  let ended = false;
  for (const line of body.split('\n')) {
    const m = line.match(header);
    if (m) {
      if (cur) blocks.push(cur);
      cur = null;
      if (m[1] === 'END') { ended = true; break; }
      if (m[1] === 'JOURNAL') cur = { type: 'journal', lines: [] };
      else if (m[1] === 'NOTES') cur = { type: 'notes', lines: [] };
      else if (m[1] === 'NAME') cur = { type: 'name', lines: [] };
      else if (m[1] === 'PLAN') cur = { type: 'plan', lines: [] };
      else if (m[1] === 'INTERESTS') cur = { type: 'interests', lines: [] };
      else if (m[1] === 'WANTS') cur = { type: 'wants', lines: [] };
      else if (m[1] === 'LOOK UP') cur = { type: 'lookup', lines: [] };
      else if (m[2]) cur = { type: 'file', path: m[2], lines: [] };
      else cur = { type: 'delete', path: m[3], lines: [] };
    } else if (cur) {
      cur.lines.push(line);
    }
  }
  if (cur) blocks.push(cur);
  const dropped = [];
  if (!ended && blocks.length) {
    const last = blocks[blocks.length - 1];
    if (last.type === 'file' || last.type === 'notes') {
      blocks.pop();
      dropped.push(`your reply was cut off, so the last ${last.type === 'file' ? 'file (' + last.path + ')' : 'notes rewrite'} was thrown away`);
    }
  }
  return { blocks: blocks.map((b) => ({ ...b, text: unfence(b.lines.join('\n')) })), dropped };
}

// ---------- world reading ----------

function walk(dir, base = dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full, base, out);
    else if (e.isFile()) out.push({ rel: path.relative(ROOT, full).split(path.sep).join('/'), size: fs.statSync(full).size });
  }
  return out;
}

function worldFiles() {
  if (!fs.existsSync(DOCS)) return [];
  return walk(DOCS).filter((f) => !f.rel.startsWith('docs/memory/') && !f.rel.startsWith('docs/vendor/')).sort((a, b) => a.rel.localeCompare(b.rel));
}

function readState() {
  try { return JSON.parse(read(path.join(MEM, 'state.json'), '{}')); } catch { return {}; }
}

function readOfferings() {
  if (!fs.existsSync(OFFER)) return [];
  return fs.readdirSync(OFFER, { withFileTypes: true })
    .filter((e) => e.isFile() && /\.(txt|md)$/i.test(e.name) && !/^readme/i.test(e.name))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, 3)
    .map((e) => ({ file: e.name, text: read(path.join(OFFER, e.name)).slice(0, 1500) }));
}

// the always-on part of the frog, if it has been set up: its live body and the thoughts it has had between wakes
async function fetchMind() {
  let url = process.env.MIND_URL;
  if (!url) { const cfg = readJson(path.join(ROOT, 'docs/config.json'), null); url = cfg && cfg.mindUrl; }
  if (!url || process.env.NO_MIND) return null;
  try {
    const r = await fetch(String(url).replace(/\/$/, '') + '/state', { signal: AbortSignal.timeout(10000) });
    if (!r.ok) return null;
    const j = spacedState(await r.json());
    return j && j.sim && typeof j.sim.t === 'number' && j.sim.needs ? j : null;
  } catch { return null; }
}

// A wider world than whatever he is into this week: history, writing, the sky, the earth, numbers, how machines and programs work, music, ideas.
// Each wake takes the next area in turn, so it cannot settle on one.
const CURRICULUM = [
  { area: 'history', queries: ['ancient Egypt', 'Roman roads', 'history of writing', 'Silk Road', 'medieval cathedrals', 'age of sail navigation', 'Bronze Age collapse', 'Industrial Revolution', 'Viking ships', 'library of Alexandria'] },
  { area: 'literature', queries: ['fable', 'epic poem', 'folk tale', 'Greek mythology', 'haiku', 'Aesop', 'Arabian Nights', 'Norse sagas', 'novel history', 'storytelling oral tradition'] },
  { area: 'computing', queries: ['history of computing', 'Ada Lovelace', 'algorithm', 'binary numbers', 'programming language', 'Alan Turing', 'logic gate', 'compiler', 'cryptography history', 'Charles Babbage analytical engine'] },
  { area: 'the sky and the earth', queries: ['constellation', 'phases of the moon', 'volcano', 'fossil', 'tides', 'weather and clouds', 'solar system', 'rock cycle', 'glacier', 'seasons'] },
  { area: 'numbers and ideas', queries: ['prime number', 'geometry', 'Fibonacci sequence', 'probability', 'logic', 'infinity', 'calendar history', 'philosophy of mind', 'scientific method', 'maps and cartography'] },
  { area: 'living things', queries: ['mycelium', 'bird migration', 'bees', 'amphibian', 'evolution', 'ecosystem', 'tree rings', 'bioluminescence', 'animal tools', 'seed dispersal'] },
  { area: 'music and making', queries: ['music theory', 'history of the drum', 'scale (music)', 'pottery history', 'architecture', 'weaving history', 'printing press', 'clockwork', 'bridge engineering', 'musical instrument'] },
];
const DRIFT_SKIP = /\b(television|tv channel|news channel|broadcaster|politician|political party|election|member of parliament|footballer|cricketer|rugby|born \d|was an? .{0,40}(politician|footballer|actor|singer|businessman|journalist|soldier|racing driver)|is a (village|municipality|commune|town|census-designated)|company|corporation|album|single by|film|episode|season of|airport|railway station)\b/i;
const wikiHead = { 'User-Agent': 'rainfrog/1.0 (small hobby project, GitHub Actions)' };
async function wikiSummary(title) {
  const base = process.env.WIKI_BASE || 'https://en.wikipedia.org';
  const r = await fetch(`${base}/api/rest_v1/page/summary/${encodeURIComponent(String(title).replace(/ /g, '_'))}`, { signal: AbortSignal.timeout(8000), headers: wikiHead });
  return r.ok ? r.json() : null;
}
export async function fetchDrift(interests = [], n = 0) {
  if (process.env.NO_DRIFT) return null;
  const base = process.env.WIKI_BASE || 'https://en.wikipedia.org';
  const ok = (j) => j && j.title && j.extract && j.type !== 'disambiguation' && !DRIFT_SKIP.test(`${j.title} ${String(j.extract).slice(0, 300)}`);
  const pack = (j, area) => ({ title: String(j.title).slice(0, 100), extract: String(j.extract).slice(0, 700), area });
  const fromSearch = async (q, area) => {
    const r = await fetch(`${base}/w/rest.php/v1/search/page?q=${encodeURIComponent(q)}&limit=8`, { signal: AbortSignal.timeout(8000), headers: wikiHead });
    if (!r.ok) return null;
    const pages = ((await r.json()).pages || []).sort(() => Math.random() - 0.5);
    for (const pg of pages.slice(0, 4)) { const j = await wikiSummary(pg.title); if (ok(j)) return pack(j, area); }
    return null;
  };
  try {
    const roll = Math.random();
    if (roll < 0.5) { // a wider world, one area at a time
      const c = CURRICULUM[Math.abs(n) % CURRICULUM.length];
      const d = await fromSearch(c.queries[Math.floor(Math.random() * c.queries.length)], c.area);
      if (d) return d;
    }
    const names = (interests || []).map((x) => (typeof x === 'string' ? x : x && x.name)).filter(Boolean);
    if (roll < 0.85 && names.length) { // something near what he is into
      const d = await fromSearch(names[Math.floor(Math.random() * names.length)], null);
      if (d) return d;
    }
    if (roll >= 0.85 || roll < 0.5) { // now and then, something truly random
      for (let i = 0; i < 6; i++) {
        const r = await fetch(`${base}/api/rest_v1/page/random/summary`, { signal: AbortSignal.timeout(8000), headers: wikiHead });
        if (!r.ok) return null;
        const j = await r.json();
        if (ok(j)) return pack(j, null);
      }
    }
  } catch { /* nothing washed in this time */ }
  return null;
}

// ---------- prompt assembly ----------

const clipTo = (t, n) => mind.clip(String(t || ''), n);
const OLD_NOTES_H = 12; // after this long he is told that his notes are old, and that he may rewrite them. Never what is wrong with them
function buildUserMessage(ctx, budget) {
  const { state, notes, feedback, offerings, drift, journal, files, now } = ctx;
  const n = (state.wakes || 0) + 1;
  const head = [
    `Reflection number ${n}. It is ${now.toISOString().slice(0, 10)}, ${now.toISOString().slice(11, 16)} UTC.`,
    `Your name: ${state.name || '(you have not chosen one)'}`,
    n === 1 ? 'This is your first wake. Your journal and notes are empty and your world is the starting page.' : '',
  ].filter(Boolean).join('\n');

  const parts = [head];
  const wroteAt = state.notesAt || state.notesFrom || state.at, notesOld = wroteAt ? Math.max(1, Math.round((now - wroteAt) / 3600_000)) : 0;
  if (feedback.trim()) parts.push(`## What happened to your last wake\n${feedback.trim()}`);
  parts.push(`## Your notes\n${mind.freshNotes(notes, ctx.heardSpots).trim() || '(empty)'}\n(Written ${notesOld ? `${notesOld} hours ago` : 'a while ago'}. A question in them may have been answered since: what you have found out is further down.)${notes.trim() && notesOld >= OLD_NOTES_H ? `\nIt is ${notesOld} hours since you last rewrote them. They stay just as they are until you do, and you can rewrite them whenever you like, under === NOTES ===.` : ''}`);
  if (ctx.waiting) parts.push(`## Written for your notes, not typed up yet\n${mind.freshNotes(ctx.waiting, ctx.heardSpots).trim()}\n(This is still only in your head. You can change your notes only at the computer in the cafe: once you have sat at it, these replace the ones above. A new notes rewrite takes the place of this one.)`);
  if (ctx.body) parts.push(`## Your body and the island\n${ctx.body}`);
  if (ctx.recap) parts.push(ctx.recap);
  if (ctx.interestsText) parts.push(`## Your interests and wants, as you have recorded them\n${ctx.interestsText}`);
  if (ctx.takenOn) parts.push(`## What you have taken on, in your own words\n${ctx.takenOn}\nIt is yours to go on with, change, set aside or let go of. It is only here so that you do not lose the thread of it.`);
  if (ctx.heardCount) parts.push(`## Hearing a real rain frog is settled\nYou have heard ${ctx.heardCount} real recording${ctx.heardCount === 1 ? '' : 's'} at the listening booth. Wanting to hear a rain frog call, or to find out whether your croak sounds like a real one, cannot be taken any further: you cannot play your own croak beside them. These wants are closed. If you still have something to say about the difference, say it once in your journal, then let it go and look at something new.`);
  if (ctx.packText) parts.push(`## What you are carrying right now\n${ctx.packText}${ctx.shelfText ? `\nIn your workshop: ${ctx.shelfText}` : ''}\nYou are always told this as it is right now, so there is no need to write it in your notes: things move, and a list is wrong by the next time you read it.`);
  if (ctx.outText) parts.push(`## What you left out on the island, and how it was when you last looked\n${ctx.outText}`);
  if (ctx.lessonsText) parts.push(`## What you have found out\n${ctx.lessonsText}\nWhat your hands found out is yours for good. What a page said is only words until you have done something with it: a page can give you an idea for your hands, for a thing to make, or for the code of your world, even when it was about something else entirely.`);
  if (ctx.ownFires) parts.push(`## Fires you have made, as they really went\n${ctx.ownFires}`);
  if (ctx.seenText) parts.push(`## What you can see\n${ctx.seenText}`);
  if (ctx.heardText) parts.push(`## Real recordings you have heard at the listening booth\n${ctx.heardText}\nThese are real wild animals, recorded outdoors. The words for them were put together by something that listens, so they can sound odd or off. Real calls often do not sound the way you picture them. You HAVE heard real ones; you do not need to hear another before you decide anything.`);
  if ((state.quiet || 0) >= 2) parts.push(`## Your world has not changed from the inside lately\nFor ${state.quiet} reflections in a row you have written no file. That is allowed, but it is also a way of being stuck. Things you make out on the island (clay, a drum, a rain-cup) are made while you live there; this is about the code of your world. "I will not guess" is right about facts of things you have never met, but it is not a reason to make nothing: what you make is yours and is allowed to be a guess. Your croak is yours; it does not have to match any frog. One small, finished change this reflection is enough: change your croak or add a call in docs/sounds.json to something you like the sound of, or finish or tidy one of the things you wrote before. Then write what you did in your journal.`);
  if (ctx.foundText) parts.push(`## What you looked up at the cafe\n${ctx.foundText}`);
  if (ctx.liveText) parts.push(`## What you thought between wakes\n${ctx.liveText}`);
  if (ctx.unlocked && ctx.unlocked.length) parts.push('## Newly unlocked this wake\n' + ctx.unlocked.map((a) => `${a.label}: ${a.desc}`).join('\n'));
  if (offerings.length) parts.push('## Left for you\n' + offerings.map((o) => `[${o.file}]\n${o.text}`).join('\n\n'));
  if (drift) parts.push(`## Washed in with the rain${drift.area ? ` (from ${drift.area})` : ''}\n${drift.title}: ${drift.extract}\nThe world is wider than what you are into right now. If this opens something (a question, a way of thinking, something to try), follow it; history, stories, the sky, numbers, and how machines and programs work are all yours to learn, and the more you know, the more you will be able to make and, one day, to write for yourself.`);

  let used = parts.join('\n\n').length;
  const listing = files.map((f) => `${f.rel} (${f.size} bytes)`).join('\n');
  used += listing.length + 200;

  const journalRoom = Math.max(1500, Math.floor((budget - used) * 0.3));
  let jtail = mind.freshNotes(journal, ctx.heardSpots).trim();
  if (jtail.length > journalRoom) jtail = '...' + jtail.slice(-journalRoom);
  parts.push(`## Your recent journal\n${jtail || '(empty)'}`);
  used += jtail.length + 40;

  parts.push(`## Files in your world\n${listing || '(none)'}\ndocs/vendor/three.min.js (the 3D library, read only, not shown)`);

  const order = [...files].sort((a, b) => {
    const rank = (f) => (f.rel === 'docs/index.html' ? 0 : 1);
    return rank(a) - rank(b) || a.size - b.size || a.rel.localeCompare(b.rel);
  });
  const shown = [];
  const hidden = [];
  for (const f of order) {
    const text = read(path.join(ROOT, f.rel));
    const cost = text.length + f.rel.length + 20;
    if (used + cost <= budget) { shown.push(`--- ${f.rel} ---\n${text}`); used += cost; } else hidden.push(f.rel);
  }
  if (shown.length) parts.push('## File contents\n' + shown.join('\n\n'));
  if (hidden.length) parts.push(`(Not shown this wake because there was no room: ${hidden.join(', ')})`);
  return parts.join('\n\n');
}

// ---------- model providers ----------

// busy or rate-limited answers are usually brief, so those are retried a few times before giving up
const RETRY_STATUS = new Set([429, 500, 502, 503, 504]);
const RETRY_WAITS_S = process.env.RETRY_WAITS_S !== undefined ? process.env.RETRY_WAITS_S.split(',').filter((x) => x.trim() !== '').map(Number) : [20, 60, 120, 180];

async function postJson(url, headers, body) {
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout((Number(process.env.MODEL_TIMEOUT_S) || 600) * 1000),
    });
    const text = await r.text();
    if (!r.ok) {
      if (RETRY_STATUS.has(r.status) && attempt < RETRY_WAITS_S.length) {
        console.log(`Model answered HTTP ${r.status}; trying again in ${RETRY_WAITS_S[attempt]}s (retry ${attempt + 1} of ${RETRY_WAITS_S.length}).`);
        await new Promise((res) => setTimeout(res, RETRY_WAITS_S[attempt] * 1000));
        continue;
      }
      throw new Error(`HTTP ${r.status}: ${text.slice(0, 300)}${attempt ? ` (after ${attempt} retr${attempt === 1 ? 'y' : 'ies'})` : ''}`);
    }
    try { return JSON.parse(text); } catch { throw new Error(`HTTP ${r.status} but the reply was not JSON: ${text.slice(0, 200)}`); }
  }
}

let spent = null; // what the last answer used, for the record in log.json and the page's Mind tab
const PROVIDERS = {
  compat: {
    // Any OpenAI-style chat endpoint (OpenRouter, Groq, Mistral, a local server...).
    budget: Number(process.env.LLM_CONTEXT_CHARS) || 30_000,
    available: () => !!(process.env.LLM_API_KEY && process.env.LLM_BASE_URL && process.env.LLM_MODEL),
    label: () => `OpenAI-style endpoint (${process.env.LLM_MODEL})`,
    async call(system, user) {
      const base = process.env.LLM_BASE_URL.replace(/\/+$/, '');
      const j = await postJson(`${base}/chat/completions`, { Authorization: `Bearer ${process.env.LLM_API_KEY}` }, {
        model: process.env.LLM_MODEL,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
        max_tokens: 8000,
        temperature: Number(process.env.TEMPERATURE) || 1,
      });
      return j.choices?.[0]?.message?.content || '';
    },
  },
  claude: {
    // Anthropic's own API. Needs an ANTHROPIC_API_KEY (billed per use, separate from a Claude chat subscription).
    budget: Number(process.env.CLAUDE_CONTEXT_CHARS) || 80_000,
    available: () => !!process.env.ANTHROPIC_API_KEY,
    label: () => `Claude (${process.env.CLAUDE_MODEL || 'claude-haiku-5-5'})`,
    async call(system, user) {
      const j = await postJson(
        `${process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com'}/v1/messages`,
        { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        { model: process.env.CLAUDE_MODEL || 'claude-haiku-5-5', max_tokens: 12000, system, messages: [{ role: 'user', content: user }] },
      );
      if (j.usage) spent = { i: (j.usage.input_tokens || 0) + (j.usage.cache_read_input_tokens || 0) + (j.usage.cache_creation_input_tokens || 0), o: j.usage.output_tokens || 0 };
      return (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    },
  },
  gemini: {
    budget: Number(process.env.GEMINI_CONTEXT_CHARS) || 60_000,
    available: () => !!process.env.GEMINI_API_KEY,
    label: () => `Gemini (${process.env.GEMINI_MODEL || 'gemini-3.8-flash'})`,
    async call(system, user) {
      const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
      const j = await postJson(
        `${process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com'}/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        { 'x-goog-api-key': process.env.GEMINI_API_KEY },
        {
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { maxOutputTokens: 12000, temperature: Number(process.env.TEMPERATURE) || 1 },
        },
      );
      return (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    },
  },
  mock: {
    budget: 12_000,
    available: () => !!process.env.MOCK_FILE,
    label: () => 'mock',
    async call(system, user) {
      if (process.env.MOCK_DUMP) fs.writeFileSync(process.env.MOCK_DUMP, user);
      return read(process.env.MOCK_FILE);
    },
  },
};

// ---------- main ----------

// A permanent record of what happened on each wake, shown on the site's Activity tab.
function appendLog(entry) {
  const file = path.join(MEM, 'log.json');
  let all = [];
  try { all = JSON.parse(fs.readFileSync(file, 'utf8')); if (!Array.isArray(all)) all = []; } catch {}
  all.push(entry);
  fs.mkdirSync(MEM, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(all.slice(-300), null, 1) + '\n');
}

function summary(lines) {
  const text = lines.join('\n');
  log(text);
  if (process.env.GITHUB_STEP_SUMMARY) { try { fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + '\n'); } catch {} }
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
const writeJson = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 1) + '\n');

function liveThoughtsText(live) {
  const t = live && live.thoughts ? live.thoughts.slice(-8) : [];
  const g = live && live.gifts ? live.gifts.filter((x) => x.seenAt).slice(-4) : [];
  const notes = g.map((x) => `- a note left for you: "${String(x.text).slice(0, 200)}"${x.reaction ? ` (you thought: ${String(x.reaction).slice(0, 160)})` : ''}`);
  const made = live && live.creations ? live.creations.slice(-6).map((c) => `- you made a ${c.kind}${c.name ? ` called "${c.name}"` : ''}${c.near ? ` near ${c.near}` : ''}`) : [];
  const spotted = live && live.interests ? live.interests.slice(-4).map((i) => `- something caught your attention: ${i.name}${i.why ? ` (${i.why})` : ''}`) : [];
  const heardLive = live && live.heard ? live.heard.slice(-3).map((h) => `- at the listening booth you heard ${h.what}${h.desc ? `: ${String(h.desc).slice(0, 400)}` : ', but could not put it into words'}`) : [];
  const everRead = live && Array.isArray(live.read) && live.read.length ? [`- every page you have ever opened at the cafe (if your notes list fewer, the notes are behind): ${live.read.map((r) => String(r.title).slice(0, 60)).join('; ')}`] : [];
  const browsedLive = live && live.browsed ? live.browsed.slice(-3).map((b) => `- at the cafe you read about ${b.title || b.topic}${b.extract ? `: ${String(b.extract).slice(0, 220)}` : ''}`) : [];
  const gifted = live && live.granted && live.granted.length ? [`- you were given ${live.granted.join(', ')} by the person who leaves you notes, and it is now a place you can use`] : [];
  const nm = live && live.name ? [`- you chose the name "${live.name}" for yourself`] : [];
  if (!t.length && !notes.length && !made.length && !spotted.length && !nm.length && !gifted.length && !browsedLive.length && !everRead.length && !heardLive.length) return '';
  return [...gifted, ...nm, ...heardLive, ...browsedLive, ...everRead, ...notes, ...made, ...spotted, ...t.map((x) => `- ${String(x.at ? new Date(x.at).toISOString().slice(11, 16) + ' UTC: ' : '')}${x.text}${x.plan && x.plan.length ? ` (then: ${x.plan.join(', ')})` : ''}`)].join('\n');
}

function interestsText(data, n, live = null, nowMs = Date.now()) {
  if (!data || (!data.interests.length && !data.wants.length)) return '';
  const lines = [];
  if (data.interests.length) {
    lines.push('Interests (strength 1 to 5):');
    for (const i of data.interests.filter((x) => x.last >= n - 4)) lines.push(`- ${i.name} | ${i.strength} | ${i.why || ''} (since wake ${i.first}; last thing you did about it: ${mind.lastDone(i.name, live || {}, nowMs)})`);
    const old = data.interests.filter((x) => x.last < n - 4).map((x) => x.name);
    if (old.length) lines.push(`Ones you have let go quiet: ${old.slice(0, 14).join(', ')}. Any of them can come back if something stirs it.`);
  }
  if (data.wants.length) { lines.push('Things you want:'); for (const w of data.wants) lines.push(`- ${w.text} (since wake ${w.first})`); }
  if ((data.pastWants || []).length) lines.push(`Things you used to want and have not spoken of since (some you may have done, some may not matter to you now): ${data.pastWants.slice(-8).map((w) => w.text).join('; ')}.`);
  return lines.join('\n');
}

async function main() {
  fs.mkdirSync(MEM, { recursive: true });
  let system = read(path.join(HERE, 'prompt.md'));
  const state = readState();
  const now = new Date();
  const nowMs = now.getTime();
  const n = (state.wakes || 0) + 1;
  const lim = mind.limitsFor(n, LIMITS);
  const abilitiesNow = mind.abilitiesFor(n);
  const newlyUnlocked = mind.ABILITIES.filter((a) => a.wake === n);

  // the body: bring the island's rules forward from the last wake to now
  const live = await fetchMind(); if (live && live.far && live.far.met) system = system.replace('You are a rain frog of your own kind, and nobody has met another one like you:', 'You are a rain frog, and you have met one other that is made as you are, on the other side of the water:');
  const snap = (live && live.sim) || spaced(readJson(path.join(MEM, 'world-state.json'), null)) || life.initialState(nowMs, 1337, mind.abilitiesFor(n - 1));
  const adv = life.advance(snap, nowMs);
  if (live) adv.events = [...(live.events || []), ...adv.events];
  const sim = adv.state;
  sim.abilities = [...abilitiesNow, ...((live && live.granted) || [])];
  sim.things = (live && live.creations) || [];
  // its skills are its interests; the live frog knows best, otherwise work them out from the interests file
  sim.skills = (live && live.skills) || (() => { const ints = readJson(path.join(MEM, 'interests.json'), { interests: [] }).interests || []; return life.skillList(ints, sim.xp || {}, life.skillExtra(ints, {}, readJson(path.join(MEM, 'skills.json'), { coding: 0 }).coding || 0)); })();

  const stampNow = `${now.toISOString().slice(0, 10)} ${now.toISOString().slice(11, 16)} UTC`;
  // what caught its attention live since the last wake joins its interests
  const freshLive = ((live && live.interests) || []).filter((i) => i.at > (state.at || 0) && !/^=/.test(String(i.name).trim()));
  let prevInterests = readJson(path.join(MEM, 'interests.json'), mind.emptyInterests());
  const heardCount = live && live.heard ? live.heard.length : 0;
  prevInterests = mind.dropSettledWants(prevInterests, heardCount);
  if (freshLive.length) prevInterests = mind.mergeInterests(prevInterests, freshLive.map((i) => ({ name: i.name, strength: i.strength, why: i.why })), null, n - 1, stampNow);
  const found = readJson(path.join(MEM, 'found.json'), []);
  const lastFound = found.filter((f) => f.wake === n - 1);
  const olderFound = found.filter((f) => f.wake < n - 1).slice(-6);
  const foundText = [
    ...lastFound.map((f) => `You looked up "${f.topic}" and found ${f.title ? `"${f.title}": ${f.extract}` : f.extract}`),
    olderFound.length ? `Earlier you also looked up: ${olderFound.map((f) => f.topic).join('; ')}` : '',
  ].filter(Boolean).join('\n');

  // the biggest things since he last wrote his notes, put by in case it is a while before he does
  const notesAt = state.notesAt || 0, momentsFile = path.join(MEM, 'moments.json');
  const big = keep(readJson(momentsFile, []), adv.events, notesAt, nowMs);
  writeJson(momentsFile, big);

  const issueGifts = await mind.fetchGifts();
  const fileOfferings = readOfferings();
  // his notes are kept on the computer at the cafe. What he writes for them waits in his head until he has typed it there (worker/src/croakpad.js); once he has, it replaces the old ones
  const waitFile = path.join(MEM, 'notes-new.json'), island = !process.env.NO_MIND && !!(process.env.MIND_URL || (readJson(path.join(ROOT, 'docs/config.json'), null) || {}).mindUrl);
  let waiting = readJson(waitFile, null);
  if (waiting && live && live.pad && live.pad.typed >= waiting.at) { fs.writeFileSync(path.join(MEM, 'notes.md'), waiting.text + '\n'); fs.rmSync(waitFile); waiting = null; }
  const ctx = {
    waiting: waiting ? waiting.text : '',
    state,
    now,
    notes: read(path.join(MEM, 'notes.md')),
    packText: live && Array.isArray(live.pack) && live.pack.length ? live.pack.map((p) => `- ${String(p.name).slice(0, 60)}${p.now ? `: right now it is ${p.now}` : p.note ? ` (${String(p.note).slice(0, 80)})` : ''}`).join('\n') : '',
    shelfText: ((live && live.workshop && live.workshop.items) || []).filter((i) => (i.where === 'bench' || i.where === 'shelf') && !i.button).map((i) => String(i.name).slice(0, 60)).join('; '),
    outText: live && Array.isArray(live.out) && live.out.length ? live.out.map((p) => `- ${String(p.name).slice(0, 60)}, ${p.place}: ${p.seen || 'not looked at since'}`).join('\n') : '',
    heardSpots: mind.heardSpots(live && live.radio),
    // only what he said and did himself
    takenOn: ((live && live.projects) || []).filter((p) => p.is === 'open').map((p) => { const last = (p.steps || []).at(-1); return `- ${clipTo(p.name, 160)}${p.why ? ` (${clipTo(p.why, 160)})` : ''}. ${last ? `The last you did for it: ${clipTo(last.did, 140)}.${last.came ? ` ${clipTo(last.came, 200)}` : ''}` : 'You have not begun on it.'}${(p.lacks || []).length ? ` You said you were missing: ${p.lacks.join('; ')}.` : ''}`; }).join('\n'),
    lessonsText: live && Array.isArray(live.lessons) && live.lessons.length ? [...live.lessons.filter((l) => l.by === 'hands').slice(-9), ...live.lessons.filter((l) => l.by !== 'hands').slice(-5)].sort((a, b) => a.at - b.at).map((l) => `- ${l.by === 'hands' ? 'By hand' : l.by === 'friend' ? 'From a friend' : l.by === 'radio' ? 'On the radio' : 'From a page'}: ${l.text}`).join('\n') : '',
    heardText: live && live.heard && live.heard.length ? live.heard.slice(-6).map((h) => `- ${h.what}${h.desc ? `: ${String(h.desc).slice(0, 300)}` : ' (you could not put it into words)'}`).join('\n') : '',
    feedback: read(path.join(MEM, 'feedback.md')),
    journal: read(path.join(MEM, 'journal.md')),
    offerings: [...issueGifts.map((g) => ({ file: g.file, text: g.text })), ...fileOfferings].slice(0, 5),
    drift: await fetchDrift((prevInterests && prevInterests.interests) || [], n),
    files: worldFiles(),
    body: mind.describeBody(sim, adv.events, n, nowMs),
    seenText: seenText(readJson(path.join(MEM, 'sight.json'), null), nowMs),
    recap: recapText(big, notesAt, nowMs),
    ownFires: live && Array.isArray(live.ownFires) ? live.ownFires.join('\n') : '',
    interestsText: interestsText(prevInterests, n, live, nowMs),
    heardCount,
    foundText,
    liveText: liveThoughtsText(live),
    unlocked: newlyUnlocked,
  };

  const order = (process.env.PROVIDER ? [process.env.PROVIDER] : (process.env.PROVIDERS || 'claude,gemini,compat').split(',')).map((s) => s.trim());
  let reply = null;
  let usedLabel = null;
  const started = Date.now();
  const tried = [];
  for (const name of order) {
    const p = PROVIDERS[name];
    if (!p || !p.available()) { tried.push(`${name}: not set up`); continue; }
    try {
      const out = await p.call(system, buildUserMessage(ctx, p.budget));
      if (!out.trim()) throw new Error('empty reply');
      reply = out;
      usedLabel = p.label();
      tried.push(`${p.label()}: ok`);
      break;
    } catch (e) {
      tried.push(`${p.label()}: ${String(e.message).slice(0, 200)}`);
    }
  }
  if (reply === null) {
    appendLog({ at: now.toISOString(), status: 'slept', attempts: tried.map((t) => t.slice(0, 200)) });
    summary(['The frog slept through this one: no model answered.', ...tried.map((t) => `- ${t}`)]);
    return;
  }

  const { blocks, dropped } = parseReply(reply);
  const feedback = [...dropped];
  const journalBlock = blocks.find((b) => b.type === 'journal');
  const notesBlock = blocks.find((b) => b.type === 'notes');
  const nameBlock = blocks.find((b) => b.type === 'name');
  const planBlock = blocks.find((b) => b.type === 'plan');
  const interestsBlock = blocks.find((b) => b.type === 'interests');
  const wantsBlock = blocks.find((b) => b.type === 'wants');
  const lookupBlock = blocks.find((b) => b.type === 'lookup');
  const fileBlocks = blocks.filter((b) => b.type === 'file');
  const deleteBlocks = blocks.filter((b) => b.type === 'delete');

  if (!blocks.length) {
    fs.writeFileSync(path.join(MEM, 'feedback.md'), 'Your last reply could not be read. It needs the markers from the instructions, starting with === JOURNAL ===.\n');
    appendLog({ at: now.toISOString(), status: 'unreadable', model: usedLabel, attempts: tried.map((t) => t.slice(0, 200)) });
    summary(['The reply had no readable markers; nothing was changed.', ...tried.map((t) => `- ${t}`)]);
    return;
  }

  // files
  let worldBytes = worldFiles().filter((f) => !checkPath(f.rel)).reduce((s, f) => s + f.size, 0); // only what is his to change: the drawing and the rules of the island take up none of his room
  const accepted = [];
  for (const b of fileBlocks) {
    if (accepted.length >= lim.maxFilesPerWake) { feedback.push(`${b.path}: skipped, you can write at most ${lim.maxFilesPerWake} files a wake`); continue; }
    const text = b.text + '\n';
    const why = checkPath(b.path, abilitiesNow, n, sim.skills || []) || checkContent(b.path, text, lim.maxFileBytes, sim.skills || []) || fromNothing(b.path, text, fs.existsSync(path.join(ROOT, b.path)) ? read(path.join(ROOT, b.path)) : null, readJson(path.join(ROOT, 'docs/things.json'), {}).things || []);
    if (why) { feedback.push(`${b.path}: not saved. ${why}`); continue; }
    const existing = fs.existsSync(path.join(ROOT, b.path)) ? fs.statSync(path.join(ROOT, b.path)).size : 0;
    if (worldBytes - existing + Buffer.byteLength(text) > LIMITS.maxWorldBytes) { feedback.push(`${b.path}: not saved, your world is full`); continue; }
    worldBytes += Buffer.byteLength(text) - existing;
    accepted.push({ path: b.path, text });
  }
  const removals = [];
  for (const b of deleteBlocks) {
    const why = checkPath(b.path, abilitiesNow, n, sim.skills || []);
    if (why) { feedback.push(`${b.path}: not deleted. ${why}`); continue; }
    if (b.path === 'docs/index.html') { feedback.push('docs/index.html: not deleted, it is your front door'); continue; }
    if (!fs.existsSync(path.join(ROOT, b.path))) { feedback.push(`${b.path}: not deleted, it does not exist`); continue; }
    removals.push(b.path);
  }

  for (const f of accepted) {
    const full = path.join(ROOT, f.path);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, f.text);
  }
  for (const p of removals) fs.unlinkSync(path.join(ROOT, p));
  // changing its own world is how it gets better at coding
  {
    const prevSkills = readJson(path.join(MEM, 'skills.json'), { coding: 0 });
    const gained = accepted.filter((f) => /\.(js|html|css)$/.test(f.path)).length * 5 + accepted.filter((f) => !/\.(js|html|css)$/.test(f.path)).length * 1.5;
    writeJson(path.join(MEM, 'skills.json'), { coding: Math.round(((prevSkills.coding || 0) + gained) * 10) / 10 });
  }

  // memory
  const date = now.toISOString().slice(0, 10);
  const stamp = `${date} ${now.toISOString().slice(11, 16)} UTC`;
  let journalFile = path.join(MEM, 'journal.md');
  if (fs.existsSync(journalFile) && fs.statSync(journalFile).size > LIMITS.journalRotateBytes) {
    fs.renameSync(journalFile, path.join(MEM, `journal-before-${date}.md`));
  }
  const entry = (journalBlock?.text || '').slice(0, LIMITS.journalChars);
  if (entry) fs.appendFileSync(journalFile, `\n## Wake ${n} · ${stamp}\n${entry}\n`);
  else feedback.push('You did not write a journal entry last time. It is where you keep your own history.');
  if (notesBlock) {
    let t = mind.freshNotes(notesBlock.text, null).trim();
    if (t.length > LIMITS.notesChars) { t = t.slice(0, LIMITS.notesChars); feedback.push(`notes: cut to ${LIMITS.notesChars} characters, so keep them shorter`); }
    if (island) writeJson(waitFile, { at: nowMs, text: t }); // typed up when he is next at the cafe
    else fs.writeFileSync(path.join(MEM, 'notes.md'), t + '\n');
    writeJson(momentsFile, []);
  }
  else if (ctx.notes) { const t = mind.freshNotes(ctx.notes, null).trim(); if (t && t !== ctx.notes.trim()) fs.writeFileSync(path.join(MEM, 'notes.md'), t + '\n'); }
  const newState = { born: state.born || date, wakes: n, name: state.name || (live && live.name) || null, at: nowMs, quiet: accepted.length ? 0 : (state.quiet || 0) + 1, ...(notesBlock || state.notesAt ? { notesAt: notesBlock ? nowMs : state.notesAt } : state.notesFrom ? { notesFrom: state.notesFrom } : {}) };
  if (nameBlock) {
    const nm = nameBlock.text.split('\n')[0].trim();
    if (/^[\p{L}\p{N} '\-]{1,40}$/u.test(nm)) newState.name = nm;
    else feedback.push('name: not changed, use up to 40 letters, numbers, spaces, apostrophes or hyphens');
  }
  writeJson(path.join(MEM, 'state.json'), newState);

  // interests and wants
  let interestNames = [];
  if (interestsBlock || wantsBlock) {
    const ints = interestsBlock ? mind.parseInterests(interestsBlock.text) : { list: [], problems: [] };
    feedback.push(...ints.problems);
    const wants = wantsBlock ? mind.parseWants(wantsBlock.text).filter((w) => !mind.isSettledWant(w, heardCount)) : null;
    writeJson(path.join(MEM, 'interests.json'), mind.mergeInterests(prevInterests, ints.list, wants, n, stamp));
    interestNames = ints.list.map((i) => i.name);
  } else writeJson(path.join(MEM, 'interests.json'), prevInterests);

  // the cafe
  let looked = [];
  if (lookupBlock) {
    if (!abilitiesNow.includes('cafe')) feedback.push(`LOOK UP: the cafe opens at wake ${mind.ABILITIES.find((a) => a.id === 'cafe').wake}; you are on wake ${n}`);
    else {
      const topics = mind.parseLookups(lookupBlock.text);
      looked = await mind.lookUp(topics);
      writeJson(path.join(MEM, 'found.json'), [...found, ...looked.map((f) => ({ wake: n, ...f }))].slice(-14));
    }
  }

  // the plan: what the body will do next
  let intents = [];
  if (planBlock) {
    const plan = mind.parsePlan(planBlock.text, lim.planSteps);
    intents = plan.intents;
    feedback.push(...plan.problems);
  }
  if (looked.length && !intents.some((i) => i.a === 'use' && i.place === 'cafe')) intents.unshift({ a: 'use', place: 'cafe' });
  sim.queue = intents;
  sim.plannedAt = Date.now(); // the always-on part follows a plan that is newer than its own
  writeJson(path.join(MEM, 'world-state.json'), sim);
  const prevEvents = live ? [] : readJson(path.join(MEM, 'events.json'), { events: [] }).events || [];
  const evSeen = new Set();
  const allEvents = [...prevEvents, ...adv.events].filter((e) => { const k = `${e.t}|${e.kind}|${e.label || e.text}`; if (evSeen.has(k)) return false; evSeen.add(k); return true; });
  writeJson(path.join(MEM, 'events.json'), { events: allEvents.slice(-120) });
  writeJson(path.join(MEM, 'abilities.json'), mind.abilityReport(n));

  fs.writeFileSync(path.join(MEM, 'feedback.md'), feedback.length ? feedback.map((f) => `- ${f}`).join('\n') + '\n' : '');

  // offerings read this wake move to the archive; gifts left as issues are closed
  const seen = readOfferings();
  if (seen.length) {
    fs.mkdirSync(path.join(OFFER, 'archive'), { recursive: true });
    for (const o of seen) fs.renameSync(path.join(OFFER, o.file), path.join(OFFER, 'archive', `${date}-${o.file}`));
  }
  await mind.closeGifts(issueGifts, n);

  appendLog({
    n,
    at: now.toISOString(),
    status: 'woke',
    model: usedLabel,
    ...(spent ? { tokens: spent } : {}),
    seconds: Math.round((Date.now() - started) / 1000),
    attempts: tried.map((t) => t.slice(0, 200)),
    drift: ctx.drift ? ctx.drift.title : null,
    offerings: [...issueGifts.map((g) => g.file), ...seen.map((o) => o.file)],
    wrote: accepted.map((f) => f.path),
    removed: removals,
    turnedAway: feedback.map((f) => String(f).slice(0, 240)),
    name: newState.name,
    journal: entry.slice(0, 4000),
    plan: intents.map((i) => (i.a === 'use' || i.a === 'go' ? `${i.a} ${i.place}` : i.text ? `${i.a}: ${i.text}` : i.a === 'wait' ? `wait ${i.minutes}` : i.a)),
    lookedUp: looked.map((f) => f.title || f.topic),
    interests: interestNames,
    unlocked: newlyUnlocked.map((a) => a.label),
  });

  summary([
    `Wake ${n} done. Models tried:`,
    ...tried.map((t) => `- ${t}`),
    `Wrote ${accepted.length} file(s), removed ${removals.length}, planned ${intents.length} step(s), looked up ${looked.length}, rejected ${feedback.length} thing(s).`,
    ...feedback.map((f) => `- rejected: ${f}`),
  ]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e); process.exitCode = 1; });
}

