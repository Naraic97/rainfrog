import * as THREE from 'three';
import { makeFrog } from './frog.js?v=20261221zzzzc';
import * as life from './life.js?v=20261221zzzzc';
import { danceFor, craftKindOf } from './dance.js?v=20261221zzzzc';
import { makeWeather } from './weather.js?v=20261221zzzzc';
import { makeCritters } from './critters.js?v=20261221zzzzc';
import { makeHome } from './home.js?v=20261221zzzzc';
import { makeCreations } from './creations.js?v=20261221zzzzc';
import { makeFish } from './fish.js?v=20261221zzzzc';
import { makeStance, makeGroundShadow, slopeAt, footing } from './stance.js?v=20261221zzzzc';
import { makeVisitors } from './folk.js?v=20261221zzzzc';
import { makeTalk, makeReader } from './chat.js?v=20261221zzzzc';
import { aimPeep } from './peep.js?v=20261221zzzzc';
import { makePointing } from './pointing.js?v=20261221zzzzc';
import './portrait.js?v=20261221zzzzc';
import { makeQuill } from './quill.js?v=20261221zzzzc';
import './voice.js?v=20261221zzzzc';
import './inspect.js?v=20261221zzzzc';
import * as solidMod from './solid.js?v=20261221zzzzc';
const clip = (t, n) => { t = String(t == null ? '' : t); if (t.length <= n) return t; const c = t.slice(0, n); const i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); if (i > n * 0.5) return c.slice(0, i + 1); const j = c.lastIndexOf(' '); return (j > n * 0.5 ? c.slice(0, j) : c).replace(/[,;:\s]+$/, '') + '…'; };
const { addSolids, pushOut } = solidMod;
// looked up by name so a browser holding an older cached solid.js still loads the world
const setMadeSolids = (list) => { if (solidMod.setMadeSolids) solidMod.setMadeSolids(list); };
import { heightAt, inWater, POND, streamAt } from './terrain.js?v=20261221zzzzc';
import { makePond } from './pond.js?v=20261221zzzzc';
import { makeFlutter } from './flutter.js?v=20261221zzzzc';
import { tickWater } from './water.js?v=20261221zzzzc';
import { makeWaterFx } from './waterfx.js?v=20261221zzzzc';
import { makeStream, streamTint } from './stream.js?v=20261221zzzzc';
import { makeMirror } from './mirror.js?v=20261221zzzzc';
import { makeWilds, tint as wildTint } from './wilds.js?v=20261221zzzzc';
import { keepOnScreen, freeSide } from './screen.js?v=20261221zzzzc';
import { makeFireFx } from './firefx.js?v=20261221zzzzc';
import { makeWorkFx, KINDS as WORK } from './workfx.js?v=20261221zzzzc';
import { makeHandling } from './handling.js?v=20261221zzzzc';
import { makeTrees } from './trees.js?v=20261221zzzzc';
import { makeFlora, pathDistance } from './flora.js?v=20261221zzzzc';
import { makeFlies } from './flies.js?v=20261221zzzzc';
import { makeWorkshop, makeNotes } from './workshop.js?v=20261221zzzzc';
import { topicsFor, makeThoughtCloud } from './thoughtcloud.js?v=20261221zzzzc';
import './picture.js?v=20261221zzzzc';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

// The island clock is real time. ?at=2026-12-18T23:40:00Z shows it at another moment (for looking at night, sleep, etc.).
const params = new URLSearchParams(location.search);
const fake = params.get('at') ? Date.parse(params.get('at')) : NaN;
const clockShift = Number.isFinite(fake) ? fake - Date.now() : 0;
const nowMs = () => Date.now() + clockShift;

const scene = new THREE.Scene();
const sky = new THREE.Color(0xdfe6dc);
scene.background = sky;
scene.fog = new THREE.Fog(sky, 26, 58);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
const hemi = new THREE.HemisphereLight(0xffffff, 0xa9b8a5, 1.4);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(4, 8, 5);
scene.add(sun);

// the ground: a grid of points lifted by terrain.js, shaded so hills, banks and the pond read at a glance
const R = life.ISLAND_RADIUS + 1;
const groundGeo = new THREE.PlaneGeometry(R * 2, R * 2, 200, 200);
groundGeo.rotateX(-Math.PI / 2);
{
  const pos = groundGeo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > R) { x *= R / r; z *= R / r; pos.setX(i, x); pos.setZ(i, z); } // square corners fold into a round edge
    const h = heightAt(x, z);
    pos.setY(i, h);
    // greener in the low ground, paler and drier on the tops, sandy at the pond, darker under the water
    const dp = Math.hypot(x - POND.x, z - POND.z);
    const hill = Math.min(1, Math.max(0, h / 1.6));
    c.setRGB(1.02 - 0.12 * hill + (Math.sin(x * 0.9) * Math.cos(z * 0.8)) * 0.03, 1.0 + 0.05 * hill, 0.98 - 0.1 * hill);
    if (dp < POND.r + 1.0) { const s = Math.min(1, Math.max(0, (POND.r + 1.0 - dp) / 1.2)); c.r += 0.28 * s; c.g += 0.05 * s; c.b -= 0.12 * s; }
    if (h < -0.15) { const d = Math.min(1, -h / 0.7); c.multiplyScalar(1 - 0.35 * d); }
    wildTint(c, x, z, Math.min(r, R)); streamTint(c, x, z);
    col.set([c.r, c.g, c.b], i * 3);
  }
  groundGeo.computeVertexNormals();
  const nor = groundGeo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = pos.getY(i);
    const slope = 1 - nor.getY(i); // 0 on the flat, larger on steep ground
    let r = col[i * 3], g = col[i * 3 + 1], b = col[i * 3 + 2];
    if (slope > 0.06 && h > -0.1) { const s = Math.min(1, (slope - 0.06) / 0.16); r += (0.98 - r) * s * 0.5 - 0.05 * s; g += (0.86 - g) * s * 0.5 - 0.1 * s; b += (0.8 - b) * s * 0.55 - 0.12 * s; }
    const pd = pathDistance(x, z);
    if (pd < 0.75 && h > -0.1) { const s = Math.min(1, (0.75 - pd) / 0.35); r += (1.22 - r) * s * 0.7; g += (0.98 - g) * s * 0.7; b += (0.72 - b) * s * 0.7; }
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));

}
const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ color: 0x9fb592, roughness: 1, vertexColors: true }));
scene.add(ground);
// the rim and underside, so the island looks like a thick slab of turf
const rim = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.6, 0.9, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x7d6a52, roughness: 1, side: THREE.DoubleSide }));
rim.position.y = -0.8;
rim.visible = false; // the sea comes up over it now
const wilds = makeWilds(THREE, scene, sky), stream = makeStream(THREE, scene);
let brookAt = 0, tripNow = null, tripK = 0, tripCss = '';
const pondFx = makePond(THREE, scene, sky), fishes = makeFish(THREE, scene);
let waterFx = null; try { waterFx = makeWaterFx(THREE, scene, sky); } catch (e) { console.error('water effects off', e); }
const flora = makeFlora(THREE, scene);
const forest = makeTrees(THREE, scene); addSolids(flora.solids); addSolids(wilds.solids); addSolids(forest.solids);

const stance = makeStance(THREE), shadow = makeGroundShadow(THREE, 1.35 * 0.7), tipped = { x: 0, z: 0 };
scene.add(shadow);

const weatherFx = makeWeather(THREE, scene);
const creations = makeCreations(scene);
const mirrorFx = makeMirror(THREE, renderer, scene);
let hopUntil = 0, wetWas = false, shownAt = null;
const visitors = makeVisitors(scene, life);
const quillChar = makeQuill(THREE, scene, life), flutter = makeFlutter(THREE, scene); let brood = [], hands = null, hearth = {}; const workFx = makeWorkFx(THREE, scene, (n) => window.dispatchEvent(new CustomEvent('rf-work', { detail: n }))), fireFx = makeFireFx(THREE, scene), handling = makeHandling(THREE, scene, (o) => creations.smallThing(o));
let zoom = 1, hootAt = -12, frame20 = 0, swing = 0, hidden = 0;
function clearSide(want, far) { const c = freeSide(forest.tall, camTarget, want, far + (Math.min(far, 7) - far) * wilds.canopy(camTarget.x, camTarget.z), swing, view.yaw); hidden = c.hidden; return c.best; }
// what he has made takes up room too, so nobody walks through a mound, a bench or a hut
const MADE_R = { mound: 0.32, cairn: 0.3, bench: 0.45, hut: 1.0, build: 1.1, library: 1.0, workshop: 1.0, observatory: 0.9, lantern: 0.14, sign: 0.14, own: 0.3, chime: 0.12 };
let liveCreations = [];
let lastQSays = null, lastFTalk = null, lastQReply = null;
let qTalking = false, qThoughtAt = 0, qThoughtUntil = 0, qReplyAt = 0, qReplyUntil = 0;
const groundCol = new THREE.Color(0x9fb592), snowCol = new THREE.Color(0xeef2f4), tmpCol = new THREE.Color();
const frog = makeFrog();
const FROG_SCALE = 0.7;
frog.group.scale.setScalar(FROG_SCALE);
scene.add(frog.group);
// invisible, generous hit areas so a body is easy to point at (thin ears, spikes and hands would be hard to hit)
const hitMat = new THREE.MeshBasicMaterial();
const hitFrog = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), hitMat); hitFrog.position.y = 0.8; hitFrog.scale.set(1.0, 1.0, 1.0); hitFrog.visible = false; frog.group.add(hitFrog);
const hitQuill = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), hitMat); hitQuill.position.y = 0.55; hitQuill.visible = false; quillChar.group.add(hitQuill);
const pointing = makePointing({ canvas, camera, now: nowMs, things: () => liveCreations, bodies: () => [['frog', frog.group], ['quill', quillChar.group], [`visitor:${visitors.kind}`, visitors.group], ['visitor:owl', visitors.owl]] });
window.rfBody = (who) => (who === 'frog' ? frog.group : who === 'quill' ? quillChar.group : null);

// ---------- looking around ----------
const view = { yaw: 0.45, pitch: 0.34, dist: 10.5 };
let touched = false;
let drag = null;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; touched = true; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  view.yaw -= (e.clientX - drag.x) * 0.008;
  view.pitch = clamp(view.pitch + (e.clientY - drag.y) * 0.006, 0.04, 1.25);
  drag = { x: e.clientX, y: e.clientY };
});
const release = () => { drag = null; };
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('wheel', (e) => { view.dist = clamp(view.dist + e.deltaY * 0.008, 4, 32); touched = true; e.preventDefault(); }, { passive: false });

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// ---------- the island's rules, running live ----------
let sim = life.initialState(nowMs(), 1337, []);
let lastPose = life.pose(sim, nowMs());
let lastAdvance = 0;

let mindUrl = null;
let lastThoughtShown = 0;
let liveBubble = null; const talkNow = makeTalk(), read = makeReader();
let curThought = null, curInterests = [];
const tcloud = makeThoughtCloud();
let quillState = null;
async function loadConfig() {
  try {
    const r = await fetch('config.json', { cache: 'no-cache' });
    if (r.ok) { const c = await r.json(); if (c && typeof c.mindUrl === 'string') mindUrl = c.mindUrl.replace(/\/$/, ''); }
  } catch (e) { /* no always-on part yet */ }
}

const good = (snap) => snap && typeof snap.t === 'number' && snap.needs;

async function loadSnapshot() {
  // the always-on body is the truth when it exists; the file written at each wake is the fallback
  if (mindUrl) {
    try {
      const r = await fetch(mindUrl + '/state', { cache: 'no-store' });
      if (r.ok) {
        const d = await r.json();
        if (d && good(d.sim)) {
          sim = d.sim; lastAdvance = 0; life.applyNames(sim); stream.set(d.stream ? d.stream.level : 0, d.stream ? d.stream.channels : []);
          creations.sync(d.creations); brood = d.brood || []; pondFx.standing(d.reeds); hands = d.hands || null; hearth = d; forest.set(d.trees, nowMs());
          flora.clear([...(d.creations || []), ...(d.out || [])].filter((c) => c && Number.isFinite(c.x) && c.kind !== 'plant' && c.kind !== 'flower'));
          creations.syncArt(d.art); home.setArt(d.art);
          creations.syncSmall(d.out);
          { const h = (d.pack || []).filter((x) => (x.model || x.art) && nowMs() - Math.max(x.lastUsedAt || 0, x.made ? x.at || 0 : 0) < 25 * 60000).sort((a, b) => (b.at || 0) - (a.at || 0))[0]; creations.setHeld(h || null); }
          liveCreations = d.creations || [];
          setMadeSolids(liveCreations.filter((c) => c && Number.isFinite(c.x) && Number.isFinite(c.z) && MADE_R[c.kind] && Math.hypot(c.x - life.HOME.x, c.z - life.HOME.z) > life.HOME.r).map((c) => ({ x: c.x, z: c.z, r: MADE_R[c.kind] })));
          creations.setMirror((d.sim.abilities || []).includes('mirror'), life.PLACES.mirror.x, life.PLACES.mirror.z);
          // a thought it has just had floats over its head for a few seconds
          const th = (d.thoughts || []).at(-1);
          if (th) curThought = { text: String(th.text || ''), at: th.at };
          curInterests = (d.interests || []).slice(0, 3).map((i) => i && i.name).filter(Boolean);
          if (th && th.at > lastThoughtShown && nowMs() - th.at < 5 * 60000) {
            lastThoughtShown = th.at;
            liveBubble = { text: clip(th.text, 600), until: nowMs() + 14000 };
          } else if (th && !lastThoughtShown) lastThoughtShown = th.at;
          quillState = d.quill || null; tripNow = d.trip || null;
          liveDream = d.dream && d.dream.text ? d.dream : null;
          radioKeep = d.radio && d.radio.keep ? d.radio.keep : null; // he left the radio playing while he does other things
          radioNow = (d.radio && d.radio.now) || (radioKeep && d.radio.house) || null;
          if (d.workshop) wsState = { items: d.workshop.items || [], radioLevel: (d.radio && d.radio.level) || 1, onAir: !!(d.radio && d.radio.house && d.radio.house.stream) };
          window.dispatchEvent(new CustomEvent('frog-mind', { detail: d }));
          return;
        }
      }
    } catch (e) { /* fall through to the file */ }
  }
  try {
    const r = await fetch('memory/world-state.json', { cache: 'no-cache' });
    if (!r.ok) return;
    const snap = await r.json();
    if (good(snap)) { sim = snap; lastAdvance = 0; }
  } catch (e) { /* keep the local state */ }
}
loadConfig().then(loadSnapshot);
setInterval(loadSnapshot, 30000);
window.addEventListener('frog-refresh', loadSnapshot);

const frameFns = [];
const ctx = {
  THREE, scene, camera, renderer,
  frog: frog.group,
  onFrame: (fn) => frameFns.push(fn),
  life,
  now: nowMs,
  getPose: () => lastPose,
  heightAt,
};

async function loadThings() {
  let list = [];
  try { list = (await (await fetch('things.json')).json()).things || []; } catch (e) { console.error('things.json could not be read', e); }
  for (const p of list) {
    try { await (await import('./' + p + (String(p).includes('?') ? '' : '?v=20261221zzzzc'))).default(ctx); } catch (e) { console.error('thing failed to load: ' + p, e); }
  }
}
loadThings();

// ---------- speech bubble and status for the page ----------
const bubble = document.getElementById('bubble');
const qbubble = document.getElementById('qbubble');
let lastSaid = null;
const headPos = new THREE.Vector3();
const flies = makeFlies(THREE, scene), critters = makeCritters(THREE, scene);
const workshop = makeWorkshop(THREE, scene);
let wsState = { items: [], radioLevel: 1 };
let radioKeep = null;
let radioNow = null; // what is on the radio he listens to, for dancing
const frogNotes = makeNotes(THREE, scene, 4, 0.6), quillNotes = makeNotes(THREE, scene, 4, 0.6);
// the burrow is his home (home.js); asleep, he settles down on his bed in there
const home = makeHome(THREE, scene), bedAt = life.homeSpot('bed'), burrowC = life.HOME;
let sleepIn = 0, benchLift = 0, liveDream = null;
const zzz = document.getElementById('zzz');
const fxread = document.getElementById('fxread');
const fxline = document.getElementById('fxline');
let huntStageSeen = null;
let lastStatus = 0;

const dayCol = new THREE.Color(0xdfe6dc), duskCol = new THREE.Color(0xe3a77a), nightCol = new THREE.Color(0x232d47);
const greyCol = new THREE.Color(0x8e979c);
function applyDaylight(d, wx) {
  const c = d > 0.5 ? duskCol.clone().lerp(dayCol, (d - 0.5) * 2) : nightCol.clone().lerp(duskCol, d * 2);
  const grey = wx ? wx.grey : 0, dark = wx ? wx.dark : 0;
  // weather greys the sky and dims the light; fog pulls the edge of the world in
  c.lerp(tmpCol.copy(greyCol).multiplyScalar(0.35 + 0.65 * d), grey * 0.85);
  sky.copy(c);
  scene.fog.color.copy(c);
  const fog = wx ? wx.fog : 0;
  scene.fog.near = 26 - 20 * fog;
  scene.fog.far = 58 - 34 * fog;
  hemi.intensity = (0.6 + 0.8 * d) * (1 - dark * 0.5 + grey * 0.15);
  sun.intensity = (0.1 + 1.5 * d) * (1 - dark - grey * 0.4);
  ground.material.color.copy(groundCol).lerp(snowCol, wx ? wx.snowGround * 0.8 : 0);
}

const viewWeatherKind = new URLSearchParams(location.search).get('weather');
const viewWeather = viewWeatherKind ? { kind: viewWeatherKind, tempC: viewWeatherKind === 'snow' ? -1 : 8 } : null; // ?weather=rain to preview
const clock = new THREE.Clock();
// a camera for taking pictures from his point of view (used by a script, not by people): ?shot=eye|focus|top&x=&z=&yaw=
const shot = (() => {
  const q = new URLSearchParams(location.search), kind = q.get('shot');
  if (!['eye', 'focus', 'top'].includes(kind)) return null;
  document.documentElement.classList.add('shot');
  const n = (k, d) => { const v = Number(q.get(k)); return q.get(k) !== null && Number.isFinite(v) ? v : d; };
  return { kind, x: n('x', 0), z: n('z', 0), yaw: n('yaw', 0), pitch: n('pitch', -0.04), fov: kind === 'eye' ? 82 : kind === 'top' ? 44 : 50 };
})();
if (shot) { camera.fov = shot.fov; camera.updateProjectionMatrix(); window.__shot = { ready: false }; setTimeout(() => { window.__shot.ready = true; }, 3500); }
// a viewing aid: ?fidget=yawn&u=0.5 freezes a mannerism part-way, ?mode=type shows an activity
const viewAid = (() => { const q = new URLSearchParams(location.search); const u = q.get('u'); return { fidget: q.get('fidget'), u: u === null ? null : Number(u), mode: q.get('mode'), pos: q.get('pos') }; })();
const viewAidOn = !!(viewAid.fidget || viewAid.mode);
{ const q = new URLSearchParams(location.search); if (viewAidOn) { if (q.get('yaw')) view.yaw = Number(q.get('yaw')); if (q.get('pitch')) view.pitch = Number(q.get('pitch')); if (q.get('dist')) view.dist = Number(q.get('dist')); } } // a viewing aid for looking at one spot
let heading = 0.5;
const camTarget = new THREE.Vector3(0, 1, 0);

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;
  const now = nowMs();

  if (now - sim.t > 250) sim = life.advance(sim, now).state;
  lastPose = life.pose(sim, now);
  const p = lastPose;
  if (viewAid.fidget) p.fidget = { kind: viewAid.fidget, u: viewAid.u === null ? (t * 0.4) % 1 : viewAid.u };
  if (viewAid.mode) p.mode = viewAid.mode;
  if (viewAid.pos) { const [px, pz] = viewAid.pos.split(',').map(Number); p.x = px; p.z = pz; }
  if (viewAidOn) p.yaw = view.yaw; // face the camera so the animation can be seen
  // buildings, the radio, trees and boulders are solid: it slides round them
  if (!p.sleeping) { const sp = pushOut(p.x, p.z, 0.6); p.x = sp.x; p.z = sp.z; }
  // whatever nudges him aside, he slides there at a walking pace: he never jumps from one side of a thing to the other
  if (shownAt && !viewAid.pos) { const dx = p.x - shownAt.x, dz = p.z - shownAt.z, d = Math.hypot(dx, dz), most = Math.max(2.4, (p.speed || 0) * 1.8) * Math.min(dt, 0.1); if (d > most && d < 5) { p.x = shownAt.x + (dx / d) * most; p.z = shownAt.z + (dz / d) * most; } }
  shownAt = { x: p.x, z: p.z };

  // the tongue flicks, then maybe a gulp: the page plays the sounds for those
  { const st = p.hunt ? p.hunt.stage : null; if (st !== huntStageSeen) { if (st === 'snap') window.dispatchEvent(new Event('frog-tongue')); else if (st === 'gulp') window.dispatchEvent(new Event('frog-gulp')); huntStageSeen = st; } }
  // hunting, it turns to face the fly it is after; asleep, it faces into the burrow
  if (p.hunt && p.use === 'feed' && (p.hunt.stage === 'stalk' || p.hunt.stage === 'snap')) { const fl = life.flyAt(p.hunt.fly, now / 1000); p.yaw = Math.atan2(fl.x - p.x, fl.z - p.z); }
  // when the two of them talk it goes back and forth, and each of them listens with his whole body. He turns to whoever he is saying hello to
  const tk = quillState && quillState.talk, beat = tk && now >= tk.start && life.quillAt(now, sim.seed).id === tk.visit ? talkNow(tk, now) : null;
  if (p.use === 'greet') {
    const w = visitors.group ? visitors : quillChar.group.position; p.yaw = Math.atan2(w.x - p.x, w.z - p.z);
    if (beat) { const mine = beat.who !== 'quill', ask = beat.tone === 'ask'; p.mode = mine ? (ask ? 'asks' : 'talk') : ask ? 'wonder' : 'hear'; p.fidget = null; if (beat.tone === 'glad' && beat.ms < 90) hopUntil = t + (mine ? 0.7 : 0.35); }
  }
  if (p.sleeping) p.yaw = Math.atan2(-burrowC.ox, -burrowC.oz) + 0.5;
  // face the way it is going, turning the short way round
  let diff = p.yaw - heading;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  heading += diff * (1 - Math.exp(-dt * 8));
  // asleep, it slides in through the mouth of the burrow and settles down inside; awake, it comes back out
  sleepIn += ((p.sleeping ? 1 : 0) - sleepIn) * (1 - Math.exp(-dt * 0.8));
  const into = Math.min(1, sleepIn * 1.15);
  const fx = p.x + (bedAt.x - p.x) * into, fz = p.z + (bedAt.z - p.z) * into;
  // on a bench it sits up on the seat
  const onBench = p.use === 'sitbench' && p.thing && (sim.things || []).some((x) => x.id === p.thing && x.kind === 'bench');
  benchLift += ((onBench ? 0.3 : 0) - benchLift) * (1 - Math.exp(-dt * 5));
  const swimHere = inWater(fx, fz);
  const gh = Math.hypot(fx - burrowC.x, fz - burrowC.z), indoors = Math.max(0, Math.min(1, (burrowC.r + 0.25 - gh) / 0.4)); // up onto the floor of his home
  const gy = heightAt(fx, fz) * (1 - indoors) + (heightAt(burrowC.x, burrowC.z) + burrowC.lift + 0.03) * indoors + benchLift + 0.05 * into;
  frog.group.position.x = fx;
  frog.group.position.z = fz;
  // on a slope he leans with it part of the way, and each foot comes down on the ground that is under it
  { const flat = swimHere || indoors > 0.02 || into > 0.02 || benchLift > 0.04, g = flat ? { x: 0, z: 0 } : slopeAt(fx, fz), e = 1 - Math.exp(-dt * 9); tipped.x += (g.x - tipped.x) * e; tipped.z += (g.z - tipped.z) * e; shadow.lay(fx, fz, indoors > 0.5 || benchLift > 0.04 ? gy : null); stance.lean(frog.group, heading, tipped, 0.6); }
  const foot = swimHere || indoors > 0.02 || benchLift > 0.04 ? { lift: 0, feet: [0, 0] } : footing(fx, gy, fz, heading, tipped, 0.6);
  shadow.visible = !swimHere && into < 0.5;

  const swimLevel = (sim.skills || []).filter((k) => life.relatesTo(k.name, ['swim', 'water', 'pond', 'float', 'dive', 'puddle', 'rain', 'wet'])).reduce((a, k) => Math.max(a, k.level || 0), 0);
  // with the radio left on he still hears it near the workshop, and sways a little (not while he is walking, swimming, or asleep)
  const earshot = !!(radioKeep && radioKeep.until > nowMs() && radioNow && p.use !== 'listen' && !['sleep', 'walk', 'swim', 'soak', 'catch'].includes(p.mode) && Math.hypot(p.x - life.PLACES.radio.x, p.z - life.PLACES.radio.z) < 9);
  let dance = (p.use === 'listen' || earshot) && radioNow ? danceFor({ genre: radioNow.topic || (radioNow.station && radioNow.station.genre) || radioNow.band, title: radioNow.nowPlaying || radioNow.title, station: radioNow.station && radioNow.station.name, mood: life.moodLabel(life.moodOf(sim.needs)), skills: sim.skills || [], t }) : null;
  if (dance && earshot) dance = { ...dance, amount: dance.amount * 0.4 };
  // he is making something: kneading clay, setting stones or lashing sticks, at the spot where it is about to appear
  let craftKind = null;
  if (p.mode === 'sit' || p.mode === 'idle' || p.mode === 'think' || p.mode === 'bench') {
    for (const th of sim.things || []) {
      if (!th || th.kind === 'plant') continue;
      const endAt = th.dismantleAt || th.at; // making it, or taking it apart
      if (!endAt || now < endAt - 14000 || now >= endAt || (!th.dismantleAt && th.at - (th.madeAt || 0) > 150000)) continue;
      if (Math.hypot(th.x - p.x, th.z - p.z) > 4.5) continue;
      craftKind = craftKindOf(th);
      break;
    }
  }
  // what his hands are at, and what flies off it
  const wk = p.use === 'work' && (!p.hold || p.act === 'make') ? (hearth.work || {}).kind || 'hands' : craftKind ? { knead: 'clay', stack: 'pound', bind: 'weave' }[craftKind] : p.use === 'workbench' ? 'hands' : null;
  if (wk && WORK[wk]) { craftKind = craftKind || WORK[wk].pose || null; }
  workFx.update(t, dt, wk, { x: fx, y: gy, z: fz, yaw: heading }, (hearth.fires || []).find((f) => f.state !== 'out' && Math.hypot(f.x - fx, f.z - fz) < 3));
  // what makes him hop instead of waddle: a bank to get up, the edge of some water, the step into his home, or somebody new turning up
  {
    const hx = Math.sin(heading), hz = Math.cos(heading), rise = heightAt(fx + hx * 0.7, fz + hz * 0.7) - heightAt(fx, fz), P = life.PLACES.puddle;
    const wetNow = inWater(fx + hx * 0.5, fz + hz * 0.5) || (stream.level > 0.02 && fx < 5 && fz > -5 && streamAt(fx + hx * 0.4, fz + hz * 0.4).d < 0.5) || Math.hypot(fx + hx * 0.5 - P.x, fz + hz * 0.5 - P.z) < 1.05;
    if (rise > 0.15 || rise < -0.24 || wetNow !== wetWas || (indoors > 0.05 && indoors < 0.95)) hopUntil = t + 0.75;
    wetWas = wetNow;
  }
  const held = handling.update(t, hands, p, frog.group.position, heading); creations.hideWhile(held.hidden, now);
  frog.update(t, dt, camera, { tipsy: p.sleeping ? 0 : { merry: 0.45, wobbly: 1 }[hearth.tipsy] || 0, shiver: hearth.chill && !p.sleeping ? 1 : 0, carry: held.carry, stoop: held.stoop, reachUp: held.up, hop: t < hopUntil, craftKind, dance, swimLevel, ground: swimHere ? -0.1 : gy + foot.lift, feet: foot.feet.map((v) => v / FROG_SCALE), mode: craftKind ? 'craft' : swimHere && (p.mode === 'walk' || p.mode === 'sit' || p.mode === 'soak') ? 'swim' : p.mode, hunt: p.hunt || null, sleepPhase: p.sleepPhase || null, speed: p.speed || 0, fidget: p.fidget || null, energy: p.energy === undefined ? 1 : p.energy, mood: p.mood });
  for (let i = frameFns.length - 1; i >= 0; i--) {
    try { frameFns[i](t, dt); } catch (e) { console.error('frame function removed after an error', e); frameFns.splice(i, 1); }
  }

  const wx = weatherFx.update(t, dt, { x: p.x, z: p.z }, life.weatherInfo(viewWeather || sim.weather));
  fishes.update(t, hearth.swim, frog.group.position); tickWater(t); pondFx.update(t, frog.group.position, frog.swimming);
  if (waterFx) { try { const wi = life.weatherInfo(viewWeather || sim.weather); const sl = (sim.skills || []).filter((k) => life.relatesTo(k.name, ['swim', 'water', 'pond', 'float', 'dive', 'puddle', 'rain', 'wet'])).reduce((a, k) => Math.max(a, k.level || 0), 0); waterFx.update(t, dt, { x: frog.group.position.x, z: frog.group.position.z }, frog.swimming, p.mode, !!(wi && wi.wet), sl); } catch (e) { waterFx = null; console.error('water effects off', e); } }
  flies.update(now, t, p, frog);
  critters.update(now, t, p, frog, p.chase && sim.act ? sim.act.segs.find((g) => g.use === 'forage') : null, sim.seed);
  // the radio effects show only while Mizzle is listening to it or Quill is sitting by it (not just because your own radio sound is on, or he walked past)
  const radioPos = { x: life.PLACES.radio.x, z: life.PLACES.radio.z };
  const frogListens = p.use === 'listen' || earshot;
  const qNow = life.quillAt(now, sim.seed, { frogListens: p.use === 'listen', home: quillState && quillState.home, doing: quillState && quillState.doing });
  const quillListens = !!(qNow && qNow.radio && !qNow.visiting && !qNow.asleep && Math.hypot(quillChar.group.position.x - radioPos.x, quillChar.group.position.z - radioPos.z) < 3.2);
  workshop.update(t, { ...wsState, radioOn: frogListens || quillListens || !!(radioKeep && radioKeep.until > nowMs()) });
  frogNotes.group.position.set(fx, gy + 1.7, fz); frogNotes.update(t, frogListens ? 1 : 0);
  quillNotes.group.position.set(quillChar.group.position.x, quillChar.group.position.y + 1.35, quillChar.group.position.z); quillNotes.update(t, quillListens ? 1 : 0);
  creations.placeHeld({ x: fx, z: fz }, !hands && ['sit', 'idle', 'think', 'bench', 'look', 'talk'].includes(p.mode));
  home.update(dt, fx, fz, life.daylight(now));
  creations.clearView(camera.position, { x: fx, z: fz });
  creations.update(now, t, life.daylight(now)); flutter.update(now, t, brood, life.daylight(now));
  { const o = visitors.night(now, t, dt, sim.seed, { x: fx, z: fz }, hearth.trees); if (o && o.perched && t - hootAt > 24) { hootAt = t + Math.random() * 20; window.dispatchEvent(new CustomEvent('rf-owl', { detail: Math.max(0.12, 1 - Math.hypot(o.x - camTarget.x, o.z - camTarget.z) / 26) })); } }
  visitors.update(now, t, dt, sim.seed, { x: fx, z: fz, moving: p.mode === 'walk' });
  const qs = quillChar.update(now, t, dt, { frogListens: p.use === 'listen', home: quillState && quillState.home, doing: quillState && quillState.doing, den: quillState, trip: !!(quillState && quillState.trip), seed: sim.seed, frog: { x: p.x, z: p.z }, meet: p.use === 'greet', beat, talking: qTalking });
  { const sq = pushOut(quillChar.group.position.x, quillChar.group.position.z, 0.34); const g = quillChar.group; if (g.visible && (sq.x !== g.position.x || sq.z !== g.position.z)) { g.position.y += heightAt(sq.x, sq.z) - heightAt(g.position.x, g.position.z); g.position.x = sq.x; g.position.z = sq.z; } if (g.visible) stance.lean(g, quillChar.yaw(), slopeAt(sq.x, sq.z, 0.25), 0.7); }
  applyDaylight(life.daylight(now), wx);
  { const air = life.weatherInfo(viewWeather || sim.weather), clap = fireFx.update(t, dt, nowMs(), { fires: hearth.fires, pots: (hearth.out || []).filter((o) => o.steam), day: life.daylight(now), storm: air && air.kind === 'storm', bolt: hearth.bolt, thunder: hearth.thunder, breathe: air && air.tempC < 6 && !p.sleeping && !swimHere && p.mode !== 'walk', frog: { x: fx, y: gy, z: fz, yaw: heading } }); hemi.intensity += fireFx.flash * 2.4; if (clap) window.dispatchEvent(new CustomEvent('rf-thunder', { detail: clap })); }

  const on = pointing.body(), at = on ? on.position : { x: p.x, y: gy, z: p.z }, small = on && pointing.focus !== 'quill';
  camTarget.x += (at.x - camTarget.x) * (1 - Math.exp(-dt * 2.2));
  camTarget.z += (at.z - camTarget.z) * (1 - Math.exp(-dt * 2.2));
  camTarget.y += ((at.y + (small ? 0.4 : 1)) - camTarget.y) * (1 - Math.exp(-dt * 2.5)); zoom += ((small ? 0.5 : on ? 0.75 : 1) - zoom) * (1 - Math.exp(-dt * 1.8));
  const aspect = camera.aspect;
  const under = wilds.canopy(camTarget.x, camTarget.z), dist0 = view.dist * zoom * (aspect < 0.9 ? 1.5 : 1), dist = dist0 + (Math.min(dist0, aspect < 0.9 ? 8.5 : 6.6) - dist0) * under, pitch = view.pitch + (Math.min(view.pitch, 0.15) - view.pitch) * under;
  // unless someone is steering, the camera drifts round to the front of the frog so its face and little habits can be seen
  if (!touched && !viewAidOn) {
    const look = on ? on.rotation.y + 0.4 : home.lookIn(p.x, p.z) ?? heading + 0.4; // at home with pictures up, the view comes round to the wall
    if (frame20++ % 20 === 0) swing = clearSide(look, view.dist * (aspect < 0.9 ? 1.5 : 1));
    const d = Math.atan2(Math.sin(look + swing - view.yaw), Math.cos(look + swing - view.yaw));
    view.yaw += d * (1 - Math.exp(-dt * (hidden ? 1.3 : 0.45))); // quicker when a tree is standing in front of him
  }
  const yaw = view.yaw + (touched ? 0 : Math.sin(t * 0.25) * 0.12);
  const cx = camTarget.x + dist * Math.cos(pitch) * Math.sin(yaw), cz = camTarget.z + dist * Math.cos(pitch) * Math.cos(yaw);
  // never dip into a hill: stay above the ground at the camera's own spot
  camera.position.set(cx, Math.max(camTarget.y - 0.2 + dist * Math.sin(pitch), heightAt(cx, cz) + 0.7), cz);
  camera.lookAt(camTarget.x, camTarget.y - 0.25, camTarget.z); pointing.lift(dt);
  if (shot) {
    // a view from his eyes, a close look at something, or the whole island from above
    if (shot.kind === 'eye') {
      frog.group.visible = false;
      camera.position.set(shot.x, heightAt(shot.x, shot.z) + 0.75, shot.z);
      camera.lookAt(shot.x + Math.sin(shot.yaw) * Math.cos(shot.pitch), camera.position.y + Math.sin(shot.pitch), shot.z + Math.cos(shot.yaw) * Math.cos(shot.pitch));
    } else if (shot.kind === 'focus') {
      const ay = shot.yaw, cx = shot.x + Math.sin(ay) * 3.4, cz = shot.z + Math.cos(ay) * 3.4;
      camera.position.set(cx, Math.max(heightAt(shot.x, shot.z) + 1.9, heightAt(cx, cz) + 1.0), cz);
      camera.lookAt(shot.x, heightAt(shot.x, shot.z) + 0.5, shot.z);
    } else { camera.position.set(0, 38, 0.01); camera.lookAt(0, 0, 0); scene.fog.near = 500; scene.fog.far = 900; }
  }
  { // while his head is far off the whole island looks a little as it looks to him
    tripK += ((tripNow && tripNow.phase === 'peak' ? 1 : tripNow && tripNow.phase !== 'before' ? 0.4 : 0) - tripK) * (1 - Math.exp(-dt * 0.35));
    const css = tripK < 0.02 ? '' : `saturate(${(1 + 0.55 * tripK).toFixed(2)}) hue-rotate(${Math.round(Math.sin(t * 0.35) * 16 * tripK)}deg)`; if (css !== tripCss) { tripCss = css; canvas.style.filter = css; }
  }
  flora.update(camera.position, frog.group.position, dt); wilds.update(t); forest.update(nowMs());
  { const near = stream.update(t, camTarget); if (t - brookAt > 0.4) { brookAt = t; window.dispatchEvent(new CustomEvent('stream-near', { detail: near })); const w = viewWeather || sim.weather || {}, c = camTarget; window.dispatchEvent(new CustomEvent('rf-rain', { detail: { r: { drizzle: 0.35, rain: 0.9, storm: 1.4 }[w.kind] || 0, leaves: Math.min(1, forest.tall.reduce((a, x) => a + Math.max(0, 1 - Math.hypot(x.x - c.x, x.z - c.z) / 7), 0) / 2.2), roof: indoors > 0.5 || life.inShed(c) || life.inCafe(c, 0) } })); } }
  { // the glass he is looking into, or the one on its stand when someone is near enough to see it
    const holding = frog.handMirror.visible, stand = creations.mirrorTaken(holding);
    if (holding) mirrorFx.draw(frog.mirrorFace, frog.handMirror);
    else if (stand && camera.position.distanceTo(stand.position) < 13) mirrorFx.draw(stand.userData.face, stand);
  }
  aimPeep(THREE, camera, frog.group.position);
  renderer.render(scene, camera);

  // when the hedgehog visits they really talk: one line at a time, each over the one who says it
  let qSays = null, frogSays = null;
  if (beat) { if (beat.who === 'quill') qSays = beat.text; else frogSays = beat.text; }
  let saidNow = null;
  if (bubble) {
    // asleep, what it dreams floats over it in a cloud
    const dreamText = p.sleeping && liveDream && sim.act && liveDream.actStart === sim.act.start ? liveDream.text : null;
    const said = beat ? frogSays : read(dreamText || p.text || (liveBubble && now < liveBubble.until ? liveBubble.text : null), now, !!dreamText);
    saidNow = said;
    bubble.classList.toggle('dream', !!dreamText);
    if (said !== lastSaid) { lastSaid = said; if (said) window.dispatchEvent(new CustomEvent('frog-say', { detail: said })); }
    if (said) {
      headPos.set(fx, dreamText ? 2.5 : 2.1, fz).project(camera);
      bubble.style.display = 'block';
      bubble.textContent = said;
      bubble.style.left = ((headPos.x * 0.5 + 0.5) * window.innerWidth) + 'px';
      bubble.style.top = ((-headPos.y * 0.5 + 0.5) * window.innerHeight) + 'px'; keepOnScreen(bubble);
    } else bubble.style.display = 'none';
  }
  // sitting and thinking: a cloud of little pictures shows what is on his mind
  {
    const sitting = !p.sleeping && !saidNow && (p.mode === 'think' || p.mode === 'sit' || p.mode === 'bench');
    if (sitting && curThought) {
      const topics = topicsFor(curThought.text, [p.label || '', ...curInterests]);
      headPos.set(fx, 2.45, fz).project(camera);
      tcloud.show((headPos.x * 0.5 + 0.5) * window.innerWidth, (-headPos.y * 0.5 + 0.5) * window.innerHeight, topics.length ? topics : [{ icon: '💭', label: 'just thinking' }]);
    } else tcloud.hide();
  }
  // his own thoughts and replies float over him too, so he is plainly someone with a mind of his own
  qTalking = !!qSays;
  if (qSays !== lastQSays) { lastQSays = qSays; if (qSays) window.dispatchEvent(new CustomEvent('rf-say', { detail: { who: 'quill', text: qSays } })); }
  if (frogSays !== lastFTalk) { lastFTalk = frogSays; if (frogSays && tk && qs.visiting) window.dispatchEvent(new CustomEvent('rf-say', { detail: { who: 'frog', text: frogSays } })); }
  if (quillState && quillState.thought && quillState.thought.at > qThoughtAt) { qThoughtAt = quillState.thought.at; if (nowMs() - qThoughtAt < 5 * 60000) qThoughtUntil = nowMs() + 12000; }
  if (quillState && quillState.reply && quillState.reply.at > qReplyAt) { qReplyAt = quillState.reply.at; if (nowMs() - qReplyAt < 5 * 60000) qReplyUntil = nowMs() + 22000; }
  const qReply = now < qReplyUntil && quillState && quillState.reply ? quillState.reply.text : null;
  if (qReply !== lastQReply) { lastQReply = qReply; if (qReply) window.dispatchEvent(new CustomEvent('rf-say', { detail: { who: 'quill', text: qReply } })); }
  const qThought = !qSays && !qReply && !qs.asleep && now < qThoughtUntil && quillState && quillState.thought ? quillState.thought.text : null;
  if (qbubble) {
    const qText = qSays || qReply || qThought;
    if (qText) {
      headPos.set(qs.x, qs.y, qs.z).project(camera);
      qbubble.style.display = 'block';
      qbubble.classList.toggle('thought', !qSays && !qReply);
      qbubble.replaceChildren();
      const nm = document.createElement('b'); nm.textContent = ((quillState && quillState.name) || 'Quill') + (qSays || qReply ? '' : ' thinks');
      qbubble.append(nm, document.createTextNode(clip(qText, 300)));
      qbubble.style.left = ((headPos.x * 0.5 + 0.5) * window.innerWidth) + 'px';
      qbubble.style.top = ((-headPos.y * 0.5 + 0.5) * window.innerHeight) + 'px'; keepOnScreen(qbubble);
    } else qbubble.style.display = 'none';
  }
  if (zzz) {
    if (p.sleeping && sleepIn > 0.3) {
      headPos.set(fx - burrowC.ox * 0.2, 1.3, fz - burrowC.oz * 0.2).project(camera);
      zzz.style.display = 'block';
      zzz.style.left = ((headPos.x * 0.5 + 0.5) * window.innerWidth) + 'px';
      zzz.style.top = ((-headPos.y * 0.5 + 0.5) * window.innerHeight) + 'px';
    } else zzz.style.display = 'none';
  }
  if (fxread) {
    // at the cafe screen, or reading: little marks drift up above his head, the way z's do when he sleeps
    const lab = String(p.label || '');
    const atPc = !p.sleeping && life.inCafe(p) && Math.hypot(p.x - life.CAFE.pc.x, p.z - life.CAFE.pc.z) < 1.3;
    const kind = p.mode === 'type' || atPc || /cafe screen|looking things up/.test(lab) ? '💻' : p.mode === 'readbook' || /nook|reading a book/.test(lab) ? '📖' : '';
    if (kind && !p.sleeping) {
      if (fxread.dataset.k !== kind) { fxread.dataset.k = kind; for (const i of fxread.children) i.textContent = kind; }
      headPos.set(fx, 1.5, fz).project(camera);
      fxread.style.display = document.getElementById('fxline') && document.getElementById('fxline').style.display === 'block' ? 'none' : 'block';
      fxread.style.left = ((headPos.x * 0.5 + 0.5) * window.innerWidth) + 'px';
      fxread.style.top = ((-headPos.y * 0.5 + 0.5) * window.innerHeight) + 'px';
      if (fxline) { fxline.style.left = fxread.style.left; fxline.style.top = fxread.style.top; }
    } else fxread.style.display = 'none';
  }
  if (t - lastStatus > 1) {
    lastStatus = t;
    window.dispatchEvent(new CustomEvent('frog-status', { detail: {
      label: p.label, mode: p.mode, thing: p.thing || null, pattern: p.pattern || null, atScreen: !p.sleeping && life.inCafe(p) && Math.hypot(p.x - life.CAFE.pc.x, p.z - life.CAFE.pc.z) < 1.3, sleeping: p.sleeping, needs: sim.needs, mood: life.moodLabel(life.moodOf(sim.needs)), part: life.partOfDay(now), dark: life.daylight(now) < 0.45,
    } }));
  }
});
