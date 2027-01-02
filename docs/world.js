import {makeMeadow} from './meadowscene.js';
import { onBed } from './bedding.js?v=20261221zzzzzzzzzzzzt';
import * as THREE from 'three';
import { growlOf, growlAt } from './belly.js?v=20261221zzzzzzzzzzzzt';
import { burst, weave, farGone, wordOf } from './unsteady.js?v=20261221zzzzzzzzzzzzt';
import { makeSeeing } from './seeing.js?v=20261221zzzzzzzzzzzzt';
import { makeFrog } from './frog.js?v=20261221zzzzzzzzzzzzt';
import * as life from './life.js?v=20261221zzzzzzzzzzzzt';
import { NORTH_COVES } from './widen.js?v=20261221zzzzzzzzzzzzt';
import { danceFor, craftKindOf } from './dance.js?v=20261221zzzzzzzzzzzzt';
import { makeWeather } from './weather.js?v=arrival1';
import { makeBookcase } from './bookcase.js?v=20261221zzzzzzzzzzzzt';
import { updateCafeRoof } from './caferoof.js?v=20261221zzzzzzzzzzzzt';
import { makeCritters } from './critters.js?v=20261221zzzzzzzzzzzzt';
import { makeHome } from './home.js?v=20261221zzzzzzzzzzzzt';
import { makeCreations } from './creations.js?v=groundedprops1';
import { makeFish } from './fish.js?v=20261221zzzzzzzzzzzzt';
import { makeStance, makeGroundShadow, slopeAt, leanOf, standAt, onIce, setIceFloor } from './stance.js?v=20261221zzzzzzzzzzzzt';
import { makeVisitors } from './folk.js?v=20261221zzzzzzzzzzzzt';
import { makeTorch, torchOf, HAND } from './torch.js?v=20261221zzzzzzzzzzzzt';
import { drawnTo, gazeAt } from './visitfeel.js?v=20261221zzzzzzzzzzzzt';
import { makeHeron } from './heron.js?v=20261221zzzzzzzzzzzzt';
import { heronAt } from './heron-move.js?v=20261221zzzzzzzzzzzzt';
import { makeTalk } from './chat.js?v=20261221zzzzzzzzzzzzt';
import { makePointing } from './pointing.js?v=20261221zzzzzzzzzzzzt';
import { hudPortraits } from './portrait.js?v=quiethud1';
import { makeQuill } from './quill.js?v=20261221zzzzzzzzzzzzt';
import './voice.js?v=20261221zzzzzzzzzzzzt';
import './inspect.js?v=cards2';
import * as solidMod from './solid.js?v=20261221zzzzzzzzzzzzt';
const clip = (t, n) => { t = String(t == null ? '' : t); if (t.length <= n) return t; const c = t.slice(0, n); const i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); if (i > n * 0.5) return c.slice(0, i + 1); const j = c.lastIndexOf(' '); return (j > n * 0.5 ? c.slice(0, j) : c).replace(/[,;:\s]+$/, '') + '…'; };
const { addSolids, pushOut, roomBy } = solidMod; const follow = solidMod.makeFollow(70);
// looked up by name so a browser holding an older cached solid.js still loads the world
const setMadeSolids = (list) => { if (solidMod.setMadeSolids) solidMod.setMadeSolids(list); };
import { BROOKS, STREAM, heightAt, inWater, streamAt } from './terrain.js?v=20261221zzzzzzzzzzzzt';
import { makePond } from './pond.js?v=20261221zzzzzzzzzzzzt';
import { makeFlutter } from './flutter.js?v=20261221zzzzzzzzzzzzt';
import { iceOn, setIce, tickWater } from './water.js?v=20261221zzzzzzzzzzzzt';
import { makeWaterFx } from './waterfx.js?v=20261221zzzzzzzzzzzzt';
import { brookHalf, makeRims, makeStream, connectedRiver } from './stream.js?v=20261221zzzzzzzzzzzzt';
import { makeMirror } from './mirror.js?v=20261221zzzzzzzzzzzzt';
import { setStock } from './thinned.js?v=20261221zzzzzzzzzzzzt';
import { makeWilds } from './wilds.js?v=groundedprops1';
import { makeTide } from './tide.js?v=20261221zzzzzzzzzzzzt';
import { makeIsle } from './isle.js?v=20261221zzzzzzzzzzzzt';
import { freeSide, lowSide } from './screen.js?v=20261221zzzzzzzzzzzzt';
import { makeFireFx } from './firefx.js?v=combustion1';
import { makeWorkFx, KINDS as WORK } from './workfx.js?v=20261221zzzzzzzzzzzzt';
import { sceneNow, heatNow, makeEase, stand, landed, noiseOf, makeProps, motionOf, faceFor } from './scene.js?v=combustion1';
import { makeAtWork, atHand } from './atwork.js?v=20261221zzzzzzzzzzzzt';
import { makeGathering } from './gathering.js?v=20261221zzzzzzzzzzzzt';
import { makeHandling, lapHands } from './handling.js?v=lapturn1';
import { makePlaying } from './playing.js?v=20261221zzzzzzzzzzzzt';
import { makeTrees, TREES } from './trees.js?v=branch31';
import { makeLitter } from './leaves.js?v=20261221zzzzzzzzzzzzt';
import { makeFlora } from './flora.js?v=20261221zzzzzzzzzzzzt';
import { makeFlies } from './flies.js?v=20261221zzzzzzzzzzzzt';
import { shaken } from './drawn.js?v=pocket2';
import { makeWorkshop, makeNotes } from './workshop.js?v=20261221zzzzzzzzzzzzt';
import { makeBubbles } from './bubbles.js?v=20261221zzzzzzzzzzzzt';
import { faceOf } from './face.js?v=20261221zzzzzzzzzzzzt';
import { spaced } from './widen.js?v=20261221zzzzzzzzzzzzt';
import { readState } from './leanstate.js?v=arrival2';
import { makeGround } from './groundmesh.js?v=meadow1';
import { makePathWear } from './paths.js?v=20261221zzzzzzzzzzzzt';
import { air, blow, windy, makeDrift } from './breeze.js?v=20261221zzzzzzzzzzzzt';
import './picture.js?v=20261221zzzzzzzzzzzzt';
import { treeSpots, fireSpots } from './plantspots.js?v=20261221zzzzzzzzzzzzt';
import { makeSnow } from './snowlie.js?v=arrival2';
import { makeTracks, roundPeak, hazePeak } from './peak.js?v=20261221zzzzzzzzzzzzt';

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
hazePeak(THREE); // the mountain is paled by the air between, so that it stands further off
scene.fog = new THREE.Fog(sky, 26, 58);

const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
const hemi = new THREE.HemisphereLight(0xffffff, 0xa9b8a5, 1.4);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(4, 8, 5);
scene.add(sun);

// the ground (groundmesh.js)
const R = life.ISLAND_RADIUS + 1.2, ground = makeGround(THREE);
scene.add(ground);
// the rim and underside, so the island looks like a thick slab of turf
const rim = new THREE.Mesh(new THREE.CylinderGeometry(R, R + 0.6, 0.9, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x7d6a52, roughness: 1, side: THREE.DoubleSide }));
rim.position.set(life.LAND.x, -0.8, life.LAND.z);
rim.visible = false; // the sea comes up over it now
const wilds = makeWilds(THREE, scene, sky), stream = makeStream(THREE, scene), shoreline = makeTide(THREE, scene, sky), viewTracks = params.get('tracks') ? { at: nowMs() - 60000, until: nowMs() + 36e5, a: 0 } : null; // the rocks and their pools, and what has been up the sand (tide.js)
const aside = { x: 0, z: 0 }, sitOff = { x: 0, z: 0 }; let sunk = 0; let brookAt = 0, tripNow = null, highNow = null; const seeing = makeSeeing(canvas); let weaving = 0, burstSeen = null;
const pondFx = makePond(THREE, scene, sky), fishes = makeFish(THREE, scene);
let waterFx = null; try { waterFx = makeWaterFx(THREE, scene, sky); } catch (e) { console.error('water effects off', e); }
const flora = makeFlora(THREE, scene), meadow = makeMeadow(THREE,scene);
const forest = makeTrees(THREE, scene, windy), litter = makeLitter(THREE, scene, TREES), drift = makeDrift(scene); addSolids(flora.solids); addSolids(wilds.solids); addSolids(forest.solids);

const pathWear = makePathWear(THREE, scene, ground);
const outdoors = scene.children.filter((o) => (o.isMesh || o.isGroup) && o !== ground && o !== rim), snow = makeSnow(scene, ground), hareMarks = makeTracks(THREE, scene); // whatever has been put up so far stands out of doors, and snow lies on it
const stance = makeStance(THREE), shadow = makeGroundShadow(THREE, 1.35 * 0.7), tipped = { x: 0, z: 0 };
scene.add(shadow);

const weatherFx = makeWeather(THREE, scene);
const creations = makeCreations(scene);
const mirrorFx = makeMirror(THREE, renderer, scene);
let hopUntil = 0, wetWas = false, shownAt = null;
const visitors = makeVisitors(scene, life), heron = makeHeron(scene), torchFx = makeTorch(THREE, scene);
const quillChar = makeQuill(THREE, scene, life), flutter = makeFlutter(THREE, scene); let brood = [], hands = null, hearth = {}; const workFx = makeWorkFx(THREE, scene, (n) => window.dispatchEvent(new CustomEvent('rf-work', { detail: n }))), fireFx = makeFireFx(THREE, scene), handling = makeHandling(THREE, scene, (o) => creations.smallThing(o)), atWork = makeAtWork(THREE, scene, (o) => creations.smallThing(o)), gathering = makeGathering(THREE, scene), playing = makePlaying(THREE, scene, (o) => { const i = [...(hearth.pack || []), ...(hearth.out || []), ...(hearth.creations || [])].find((x) => x.id === o.id); return i && i.model ? creations.smallThing(i) : null; });
let zoom = 1, hootAt = -12, frame20 = 0, swing = 0, hidden = 0;
function clearSide(want, far) { const c = freeSide(forest.tall.concat(forest.others), camTarget, want, far + (Math.min(far, 7) - far) * wilds.canopy(camTarget.x, camTarget.z), swing, view.yaw); hidden = c.hidden; return c.best; }
// what he has made takes up room too, so nobody walks through a mound, a bench or a hut
const MADE_R = { mound: 0.32, cairn: 0.3, bench: 0.45, hut: 1.0, build: 1.1, library: 1.0, workshop: 1.0, observatory: 0.9, lantern: 0.14, sign: 0.14, own: 0.42, chime: 0.12 };
let liveCreations = [];
let qTalking = false;
const groundCol = new THREE.Color(0x9fb592), tmpCol = new THREE.Color();
const frog = makeFrog();
const FROG_SCALE = 0.7, SNOW_GIVES = 0.06; // how far his weight presses the snow down
frog.group.scale.setScalar(FROG_SCALE);
scene.add(frog.group);
// invisible, generous hit areas so a body is easy to point at (thin ears, spikes and hands would be hard to hit)
const hitMat = new THREE.MeshBasicMaterial();
const hitFrog = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), hitMat); hitFrog.position.y = 0.8; hitFrog.scale.set(1.0, 1.0, 1.0); hitFrog.visible = false; frog.group.add(hitFrog);
const hitQuill = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), hitMat); hitQuill.position.y = 0.55; hitQuill.visible = false; quillChar.group.add(hitQuill);
// the computer at the cafe can be tapped, to read what he has written on it
const padSpot = (() => { const C = life.CAFE, p = C.w(C.local(C.pc).x, -C.hd + 0.5); return { id: 'pad:computer', x: p.x, y: 0.95, z: p.z, r: 0.6 }; })();
const bookcase = makeBookcase(scene);
const pointing = makePointing({ canvas, shelf: (r) => (home.open ? null : bookcase.hit(r)), camera, now: nowMs, things: () => liveCreations, small: () => [...workshop.lying(), ...creations.lying().filter((o) => home.open || !life.inHome(o)), ...home.pictures(), ...fireSpots(hearth), padSpot], plants: () => (home.open || pointing.into || !hearth.plants ? [] : (frog.group.position.x > 45 ? isle.spots() : [...flora.spots(), ...meadow.spots(), ...pondFx.spots(), ...wilds.spots, ...shoreline.spots(), ...stream.spots(), ...treeSpots(hearth.trees)]).filter((s) => hearth.scenery || !s.id.includes('@'))), bodies: () => [['frog', frog.group], ['quill', quillChar.group], [`visitor:${visitors.kind}`, visitors.group], ['visitor:owl', visitors.owl], ['visitor:heron', heron.group], ...(visitors.stray ? [[`visitor:${visitors.stray.kind}`, visitors.stray.group]] : [])] });
window.rfThing = (o) => creations.smallThing(o); const props = makeProps(THREE, scene, window.rfThing); let sceneWas = null; const soft = makeEase();
window.rfHolds = () => scene.children.filter((o) => o.userData.inHands && o.visible && Math.hypot(o.position.x - frog.group.position.x, o.position.z - frog.group.position.z) < 2.2); // what he has in his hands this moment
window.rfBody = (who) => (who === 'frog' ? frog.group : who === 'quill' ? quillChar.group : null);
let portraitBodies = null;
try { portraitBodies = [['mizzlePortrait',frog.group.clone()],['quillPortrait',quillChar.group.clone()]]; } catch (e) { console.warn('Portrait preparation unavailable',e); }

// ---------- looking around ----------
const view = { yaw: 0.45, pitch: 0.34, dist: 10.5 }; let round = 0, rounded = 0;
let touched = false, heldUsed = 0; // when he last worked at the thing he has out
let drag = null, steered = false, seen = null; // steered: somebody is steering in under the trees. seen: how the view was last drawn
// he takes the view over from just where it is, so that it does not jump
let overhead = false, mapScale = 1, mapX = 0, mapZ = 0;
const mapToggle = document.getElementById('overview');
// Visitor camera. The simulation keeps running, including its normal follow camera.
const atlas = document.getElementById('atlas'), choosePlace = document.getElementById('places');
const mapHome = document.getElementById('mapHome'), caption = document.getElementById('vistaName');
let vista = null, gesture = null, pinKey = '', sites = [];
const labels = {puddle:'Puddle',burrow:'Burrow',workshop:'Workshop',pond:'Pond',hill:'Hill',stream:'Stream',lake:'Lake',wood:'Deep wood',peak:'Peak',shore:'Shore',sands:'Sands',ridge:'Ridge',marsh:'Marsh',north:'North coast',south:'South coast',westcove:'West cove',northcove:'North cove',shrine:'Shrine',cafe:'Café'};
function locations() {
  const north = {x:life.LAND.x,z:life.LAND.z-life.LAND.r*0.88};
  const south = {x:life.LAND.x,z:life.LAND.z+life.LAND.r*0.88};
  const known = Object.entries(life.PLACES).filter(([id,p])=>life.knows(sim,id)&&Number.isFinite(p.x)&&Number.isFinite(p.z));
  const coves=NORTH_COVES.map((c,i)=>{const r=life.LAND.r-c.depth-1.25;return [i?'northcove':'westcove',{x:life.LAND.x+Math.cos(c.angle)*r,z:life.LAND.z+Math.sin(c.angle)*r}];});
  sites = [['north',north],['south',south],...coves,...known].map(([id,p])=>({
    id,x:p.x,z:p.z,title:labels[id] || (p.name || id).replace(/^the /i,'').replace(/^./,c=>c.toUpperCase())
  }));
  sites.sort((a,b)=>a.title.localeCompare(b.title));
  choosePlace.replaceChildren(new Option('Places',''),...sites.map(p=>new Option(p.title,p.id)));
  pinKey = '';
}
function toMap() {
  vista=null; gesture=null; pinKey='';
  document.body.classList.remove('visiting');
  caption.textContent='Tap a place or any spot on land';
  choosePlace.value='';
}
function visit(p) {
  if (!p) return;
  const coast = Math.hypot(p.x-life.LAND.x,p.z-life.LAND.z)>life.LAND.r*.78 || ['shore','sands','blackshore','north'].includes(p.id);
  const large = ['peak','wood','ridge','workshop','cafe','lake','hill','grove'].includes(p.id);
  const y = Math.max(0,heightAt(p.x,p.z))+(large?1.05:0.45);
  const yaw = coast?Math.atan2(p.x-life.LAND.x,p.z-life.LAND.z):({burrow:0.55,workshop:-0.65,pond:1.15,lake:2.25,wood:-1.1,stream:0.8,peak:0.35}[p.id]??0.6);
  const pitch = coast?0.31:large?0.49:0.36;
  const distance = (coast?13:large?11:7.5)*(innerWidth<innerHeight?1.22:1);
  // Try neighbouring viewpoints and favour a clear foreground.
  let best=Infinity, angle=yaw;
  for (const turn of [0,0.52,-0.52,1,-1,1.55,-1.55,2.4,-2.4,Math.PI]) {
    const a=yaw+turn, dx=Math.sin(a), dz=Math.cos(a), reach=distance*Math.cos(pitch);
    let loss=Math.abs(turn);
    for(let i=1;i<=8;i++){
      const d=reach*i/8;
      if(heightAt(p.x+dx*d,p.z+dz*d)>y+d*Math.tan(pitch)-0.25) loss+=6;
    }
    for (const t of forest.tall.concat(forest.others)) {
      const x=t.x-p.x,z=t.z-p.z,d=x*dx+z*dz;
      if(d>0.6 && d<reach && Math.abs(x*dz-z*dx)<0.85) loss+=4;
    }
    if(loss<best){best=loss; angle=a;}
  }
  vista={...p,y,yaw:angle,pitch,distance};
  gesture=null; atlas.replaceChildren(); pinKey='';
  caption.textContent=p.title;choosePlace.value=p.id||'';
  document.body.classList.add('visiting');
}
mapHome.onclick=toMap;
choosePlace.onchange=()=>choosePlace.value?visit(sites.find(s=>s.id===choosePlace.value)):toMap();
function pins(){
  const key=[innerWidth,innerHeight,mapScale,mapX,mapZ].join('/');
  if(key===pinKey || gesture)return;
  pinKey=key;
  const used=[],fragment=document.createDocumentFragment();
  const priority=['north','south','burrow','lake','peak','pond','wood','workshop','shore','stream','shrine','hill'];
  const rank=p=>priority.includes(p.id)?priority.indexOf(p.id):99;
  camera.updateMatrixWorld();
  for(const p of [...sites].sort((a,b)=>rank(a)-rank(b))){
    const v=new THREE.Vector3(p.x,heightAt(p.x,p.z),p.z).project(camera);
    const x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2;
    const w=Math.min(134,22+p.title.length*7.5);
    if(x<w/2+3||x>innerWidth-w/2-3||y<151||y>innerHeight-126||used.some(o=>Math.abs(o.x-x)<(o.w+w)/2+7&&Math.abs(o.y-y)<43))continue;
    const b=document.createElement('button');b.textContent=p.title;b.dataset.place=p.id;
    b.style.left=x+'px';b.style.top=y+'px';b.onclick=()=>visit(p);
    fragment.append(b);used.push({x,y,w});
  }
  atlas.replaceChildren(fragment);
}
atlas.onpointerdown=e=>{
  if(e.target!==atlas||!e.isPrimary)return;
  atlas.setPointerCapture(e.pointerId);
  gesture={x:e.clientX,y:e.clientY,moved:false};
};
atlas.onpointermove=e=>{
  if(!gesture||!e.isPrimary)return;
  const dx=e.clientX-gesture.x,dz=e.clientY-gesture.y;
  if(!gesture.moved && Math.hypot(dx,dz)<6)return;
  gesture={x:e.clientX,y:e.clientY,moved:true};
  if(vista){vista.yaw-=dx*.009; vista.pitch=clamp(vista.pitch+dz*.007,.08,1.35);return;}
  atlas.replaceChildren();pinKey='';
  const unit=life.LAND.r*2.36/(Math.min(innerWidth,innerHeight)*mapScale);
  mapX=clamp(mapX-dx*unit,-life.LAND.r,life.LAND.r);
  mapZ=clamp(mapZ-dz*unit,-life.LAND.r,life.LAND.r);
};
atlas.onpointercancel=()=>{gesture=null};
atlas.onpointerup=e=>{
  if(!gesture||!e.isPrimary)return;
  const tap=!gesture.moved;gesture=null;
  if(!tap||vista)return;
  const ray=new THREE.Raycaster();
  camera.updateMatrixWorld();
  ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);
  const point=new THREE.Vector3();
  let y=0;
  for(let i=0;i<5;i++){
    ray.ray.at((y-ray.ray.origin.y)/ray.ray.direction.y,point);
    y=heightAt(point.x,point.z);
  }
  if(life.inland(point.x,point.z)<-0.6)return;
  const nearby=sites.map(p=>[p,Math.hypot(point.x-p.x,point.z-p.z)]).sort((a,b)=>a[1]-b[1])[0];
  visit({x:point.x,z:point.z,title:nearby?.[1]<5?'Near '+nearby[0].title:'Island lookout'});
};
atlas.addEventListener('wheel',e=>{ e.preventDefault();mapZoom(Math.exp(-e.deltaY*.002)); },{passive:false});
function switchView(on) {
  if(on) locations();
  toMap();
  atlas.replaceChildren();
  overhead = on;
  mapScale = 1; mapX = mapZ = 0;
  document.body.classList.toggle('overhead',on);
  mapToggle.setAttribute('aria-pressed',String(on));
  mapToggle.textContent = on ? 'Back' : 'Zoom';
  mapToggle.title = on ? 'Back to Mizzle' : 'See the whole island';
  if (!on) { camera.far = 100; camera.updateProjectionMatrix(); }
}
mapToggle?.addEventListener('click',()=>switchView(!overhead));
window.addEventListener('keydown',e=>{ if (e.key==='Escape' && overhead) switchView(false); });
function mapZoom(factor) {
  if(vista) {vista.distance=clamp(vista.distance/factor,3,28);return;}
  mapScale = clamp(mapScale*factor,1,6);
  if (mapScale===1) mapX = mapZ = 0;
}
document.getElementById('closer')?.addEventListener('click',()=>mapZoom(1.35));
document.getElementById('farther')?.addEventListener('click',()=>mapZoom(1/1.35));
function takeHold() { touched = true; if (!steered && seen && seen.under > 0.02) { steered = true; view.pitch = seen.pitch; view.dist = seen.dist / seen.by; } }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

canvas.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; touched = true; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (overhead) {
    const unit = life.LAND.r*2.35 / (Math.min(innerWidth,innerHeight)*mapScale);
    mapX = clamp(mapX-(e.clientX-drag.x)*unit,-life.LAND.r,life.LAND.r);
    mapZ = clamp(mapZ-(e.clientY-drag.y)*unit,-life.LAND.r,life.LAND.r);
    drag = {x:e.clientX,y:e.clientY}; return;
  }
  if (e.clientX !== drag.x || e.clientY !== drag.y) takeHold();
  view.yaw -= (e.clientX - drag.x) * 0.008;
  view.pitch = clamp(view.pitch + (e.clientY - drag.y) * 0.006, 0.04, 1.25);
  drag = { x: e.clientX, y: e.clientY };
});
const release = () => { drag = null; };
canvas.addEventListener('pointerup', release);
canvas.addEventListener('pointercancel', release);
canvas.addEventListener('wheel', (e) => { if (overhead) { e.preventDefault(); mapZoom(Math.exp(-e.deltaY*0.002)); return; } takeHold(); view.dist = clamp(view.dist + e.deltaY * 0.008, 4, 32 / Math.min(1, zoom)); e.preventDefault(); }, { passive: false });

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
let lastAdvance = 0, heardAt = 0; // heardAt: when the always-on body last said where he is

let mindUrl = null;
let islandSource = null, pendingSnapshot = null, sceneryReady = false, bootFrames = 0, islandReady = false;
let latestLive = null, uiReady = document.readyState === 'complete';
const early = window.rfArrival;
delete window.rfArrival;
let initialRequest = true, savedOpening = null, snapCamera = false;
if (!uiReady) document.addEventListener('DOMContentLoaded', () => {
  uiReady = true;
  if (islandReady && latestLive) window.dispatchEvent(new CustomEvent('frog-mind',{detail:latestLive}));
}, { once:true });
const startup = document.getElementById('islandStartup');
const startupMessage = document.getElementById('islandStartupMessage');
const retryButton = document.getElementById('islandRetry');
function setSource(source) {
  if ((!islandSource || islandSource === 'connecting') && source !== 'connecting') snapCamera = true;
  islandSource = source;
  document.documentElement.dataset.islandSource = source;
  const note = document.getElementById('islandConnection');
  if (note) {
    note.hidden = source === 'live';
    note.textContent = source === 'saved' ? 'Saved island view · reconnecting' : source === 'stale' ? 'Last received view · reconnecting' : source === 'connecting' ? 'Connecting to the live island…' : '';
  }
}
function revealIsland() {
  if (islandReady) return;
  islandReady = true;
  document.documentElement.classList.remove('island-booting');
  document.documentElement.dataset.islandReady = 'true';
  performance.mark('island-first-frame');
  if (startup) {
    startup.classList.add('revealing');
    startup.setAttribute('aria-hidden', 'true');
    setTimeout(() => { startup.hidden = true; }, 300);
  }
  if (shot) setTimeout(() => { window.__shot.ready = true; }, 3500);
  if (!shot && portraitBodies) setTimeout(()=>{try{hudPortraits(renderer,portraitBodies)}catch(e){console.warn('Portraits unavailable',e)}finally{portraitBodies=null}},350);
}
async function bounded(work, ms = 7500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try { return await work(controller.signal); } finally { clearTimeout(timer); }
}
async function jsonAt(url, signal) {
  const r = await fetch(url, { cache: 'no-cache', signal });
  return r.ok ? r.json() : null;
}
let lastThoughtShown = 0;
let quillSeen = null, withQuill = false, wasIn = false, driedAt = -99, pSaid = null, liveBubble = null; const talkNow = makeTalk(), folkNow = makeTalk();
let curThought = null, curInterests = [];
const bubbles = makeBubbles(camera, clip, { tall: () => forest.tall.concat(forest.others), high: heightAt, built: () => solidMod.houses ? solidMod.houses.filter((h) => !h.within(shownAt || camTarget) && !h.within(camera.position)) : [] });
let quillState = null;
async function loadConfig(first = false) {
  try {
    const c = first && early?.config ? await early.config : await bounded(signal => jsonAt('config.json', signal));
    if (c && typeof c.mindUrl === 'string') mindUrl = c.mindUrl.replace(/\/$/, '');
  } catch (e) { /* no always-on part yet */ }
}

const good = (snap) => snap && typeof snap.t === 'number' && snap.needs;

function loadSnapshot() {
  if (!pendingSnapshot) pendingSnapshot = fetchSnapshot().finally(() => { pendingSnapshot = null; });
  return pendingSnapshot;
}
async function fetchSnapshot() {
  // The live read starts before the 3D world loads; a saved view need not wait for it.
  const first = initialRequest; initialRequest = false;
  if (!mindUrl) await loadConfig(first);
  if (mindUrl) {
    try {
      const d = first && early?.live ? await readState(mindUrl, undefined, await early.live) : await bounded(signal => readState(mindUrl, signal));
      if (d) {
        if (d && good(d.sim)) {
          if (nowMs() - heardAt > 45_000) shownAt = null; heardAt = nowMs(); // the first word of him, or the first after the page was put away: he is simply where he is
          sim = d.sim; lastAdvance = 0; life.applyNames(sim); stream.set(d.stream ? d.stream.level : 0, d.stream ? d.stream.channels : []); stream.after(viewFlood || d.stream, nowMs()); ground.userData.marshWet?.(viewFlood ? {...viewFlood,ground: Math.max(.4,viewFlood.flood||0)} : d.stream);
          snow.sync(viewSnow || d.snow, d.marks, viewSnow ? null : d.sim); freeze(d); hareMarks.sync((d.hare || {}).tracks); creations.sync(d.creations); brood = d.brood || []; pondFx.standing(d.reeds); if (Number.isFinite(d.nettles)) flora.cut(d.nettles); setStock(d.stock); hands = d.hands || null; hearth = d; forest.set(d.trees, nowMs()); litter.sync(d.litter);
          {const occupied=[...(d.creations || []), ...(d.out || [])].filter((c) => c && Number.isFinite(c.x) && c.kind !== 'plant' && c.kind !== 'flower');flora.clear(occupied);meadow.sync(d.stock,occupied);}
          creations.syncArt(d.art); home.setArt(d.art); home.setRoof(d.roof);
          shaken.at = Math.max(0, ...(d.pack || []).map((x) => x.shaken || 0));
          creations.syncSmall(d.out);
          { const h = (d.pack || []).filter((x) => !(x.wv && x.wv.on) && (x.model || x.art || x.name) && nowMs() - Math.max(x.lastUsedAt || 0, x.made ? x.at || 0 : 0) < 5 * 60000).sort((a, b) => Math.max(b.lastUsedAt || 0, b.made ? b.at || 0 : 0) - Math.max(a.lastUsedAt || 0, a.made ? a.at || 0 : 0))[0]; creations.setHeld(h || null); heldUsed = h ? Math.max(h.lastUsedAt || 0, h.made ? h.at || 0 : 0) : 0; }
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
          quillState = d.quill || null; tripNow = d.trip || null; highNow = d.high || null;
          liveDream = d.dream && d.dream.text ? d.dream : null;
          radioKeep = d.radio && d.radio.keep ? d.radio.keep : null; // he left the radio playing while he does other things
          radioNow = (d.radio && d.radio.now) || (radioKeep && d.radio.house) || null;
          if (d.workshop) wsState = { items: d.workshop.items || [], radioLevel: (d.radio && d.radio.level) || 1, onAir: !!(d.radio && d.radio.house && d.radio.house.stream) };
          setSource('live');
          latestLive = d;
          // The UI's module listeners must exist before its first live reading.
          if (uiReady && islandReady) window.dispatchEvent(new CustomEvent('frog-mind', { detail: d }));
          return;
        }
      }
    } catch (e) { /* fall through to the file */ }
  }
  // Never replace a previously received view with a poorer, older backup.
  if (islandSource && islandSource !== 'connecting') { if (islandSource === 'live') setSource('stale'); return; }
  try {
    const snap = first && savedOpening ? await savedOpening : await bounded(signal => jsonAt('memory/world-state.json', signal));
    applySaved(snap);
  } catch (e) { /* keep the landscape with the reconnecting notice */ }
}
function applySaved(snap) {
  if ((islandSource && islandSource !== 'connecting') || !good(snap)) return;
  sim = spaced(snap); lastAdvance = 0; shownAt = null; life.applyNames(sim);
  snow.sync(viewSnow || sim.snowGround, null, viewSnow ? null : sim);
  const ice = Object.fromEntries(Object.entries(sim.ice || {}).filter(([,h]) => Number.isFinite(h) && h > 0).map(([k,h]) => [k,{h,snow:0}]));
  freeze({ sim, ice });
  setSource('saved');
}
setInterval(loadSnapshot, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && nowMs() - heardAt > 5000) loadSnapshot(); }); // looked at again: what the page has made up in the meantime does not count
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
  try { list = (early?.things ? await early.things : await bounded(signal => jsonAt('things.json', signal)))?.things || []; } catch (e) { console.error('things.json could not be read', e); }
  // Start all downloads together but don't wait for the slowest decoration to place the first one.
  const revisions = { 'things/places.js': 'clearbowl1', 'things/scenery.js': 'clearbowl1', 'things/raincatcher.js': 'clearbowl1' };
  const modules = list.map(p => import('./' + p + (String(p).includes('?') ? '' : '?v=' + (revisions[p] || '20261221zzzzzzzzzzzzt'))).then(value => ({value}), error => ({error})));
  for (const [i, pending] of modules.entries()) {
    const loaded = await pending, before = new Set(scene.children);
    try { if (loaded.error) throw loaded.error; await loaded.value.default(ctx); }
    catch (e) { console.error('thing failed to load: ' + list[i], e); }
    outdoors.push(...scene.children.filter(o => !before.has(o)));
    if (i >= 1) sceneryReady = true;
  }
}
loadThings().finally(() => { sceneryReady = true; });

// ---------- speech bubble and status for the page ----------
const flies = makeFlies(THREE, scene), critters = makeCritters(THREE, scene);
const beforeShed = new Set(scene.children), workshop = makeWorkshop(THREE, scene); outdoors.push(...scene.children.filter((o) => !beforeShed.has(o)));
let wsState = { items: [], radioLevel: 1 };
let radioKeep = null;
let radioNow = null; // what is on the radio he listens to, for dancing
const frogNotes = makeNotes(THREE, scene, 4, 0.6), quillNotes = makeNotes(THREE, scene, 4, 0.6);
// the burrow is his home (home.js); asleep, he settles down on his bed in there
const home = makeHome(THREE, scene), bedAt = life.homeSpot('bed'), burrowC = life.HOME;
let sleepIn = 0, lieIn = 0, lieUp = 0, benchLift = 0, liveDream = null;
const isle = makeIsle(THREE, scene, sky, { own: (o) => creations.smallThing(o), homeOnly: [wilds.sea, ...wilds.foam] }); let afloat = null; // the land over the water, and what he goes there on (isle.js)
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
  const fog = Math.max(wx ? wx.fog : 0, inGale() ? 0.95 : 0);
  scene.fog.near = 26 - 20 * fog;
  scene.fog.far = 58 - 34 * fog;
  hemi.intensity = (0.6 + 0.8 * d) * (1 - dark * 0.5 + grey * 0.15);
  sun.intensity = (0.1 + 1.5 * d) * (1 - dark - grey * 0.4);
}

const viewWeatherKind = new URLSearchParams(location.search).get('weather');
// ice (worker/src/ice.js): on still water from the edges in, and along both sides of what runs. ?ice=2&icesnow=0.1 to look at ice so many cm thick, with white on it
const rims = makeRims(THREE, scene), viewIce = params.get('ice') === null ? null : (() => { const s = { h: Number(params.get('ice')) || 0, snow: Number(params.get('icesnow')) || 0 }; return { rim: Number(params.get('rim')) || 0, puddle: s, marsh: s, pond: params.get('hole') ? { ...s, hole: { x: Number(params.get('hole').split(',')[0]), z: Number(params.get('hole').split(',')[1]) } } : s, lake: s }; })();
function freeze(d) { const ice = viewIce || d.ice; setIce(ice); setIceFloor(viewIce ? { pond: viewIce.pond.h, lake: viewIce.lake.h } : (d.sim || {}).ice); const level = d.stream ? d.stream.level : 0; rims.set((ice && ice.rim) || 0, [...(level > 0.02 ? [{ pts: connectedRiver(level).pts, half: connectedRiver(level).width, up: 0 }] : []), ...BROOKS.slice(0,2).map((pts) => ({ pts, half: brookHalf, up: -0.03 }))]); }
const viewSnow = params.get('snow') === null ? null : { deep: Number(params.get('snow')) || 0, fallen: 1, wet: Number(params.get('wet')) || 0, top: Number(params.get('top')) || 0 }; if (viewSnow) snow.sync(viewSnow, null); // ?snow=0.2 to look at snow of that depth (and &top=0.2 for the high peak)
// ?flood=1, or ?silt=1, or ?flush=1, to look at the stream over its banks and at what it leaves
const viewFlood = ['flood', 'silt', 'flush'].some((k) => params.get(k)) ? { flood: Number(params.get('flood')) || 0, silt: params.get('silt') ? Date.now() : 0, flush: Number(params.get('flush')) || 0 } : null; if (viewFlood) queueMicrotask(() => { stream.set(1, []); stream.after(viewFlood, Date.now()); });
const viewWeather = viewWeatherKind ? { kind: viewWeatherKind, tempC: viewWeatherKind === 'snow' ? -1 : 8, windKmh: Number(new URLSearchParams(location.search).get('wind')) || 10 } : null; // ?weather=rain to preview
// the great wind (worker/src/gale.js) is over all the other weather while it lasts, and there is no seeing far in it
const inGale = () => !!hearth.gale && nowMs() < hearth.gale, weatherNow = () => viewWeather || (inGale() ? { ...(sim.weather || {}), kind: 'rain', windKmh: 48 } : sim.weather);
const clock = new THREE.Clock();
// a camera for taking pictures from his point of view (used by a script, not by people): ?shot=eye|focus|top&x=&z=&yaw=
const shot = (() => {
  const q = new URLSearchParams(location.search), kind = q.get('shot');
  if (!['eye', 'focus', 'top'].includes(kind)) return null;
  document.documentElement.classList.add('shot');
  const n = (k, d) => { const v = Number(q.get(k)); return q.get(k) !== null && Number.isFinite(v) ? v : d; };
  return { kind, x: n('x', 0), z: n('z', 0), yaw: n('yaw', 0), pitch: n('pitch', -0.04), fov: kind === 'eye' ? 82 : kind === 'top' ? 44 : 50 };
})();
if (shot) { camera.fov = shot.fov; camera.updateProjectionMatrix(); window.__shot = { ready: false }; }
// a viewing aid: ?fidget=yawn&u=0.5 freezes a mannerism part-way, ?mode=type shows an activity
const viewAid = (() => { const q = new URLSearchParams(location.search); const u = q.get('u'); return { fidget: q.get('fidget'), u: u === null ? null : Number(u), mode: q.get('mode'), pos: q.get('pos'), growl: Number(q.get('growl')) || 0, burst: q.get('burst'), drunk: q.get('drunk') ? { phase: q.get('drunk'), way: q.get('way') || 'merry', k: 0.6, fizz: 0, last: 0 } : null, sail: q.get('sail'), work: q.get('work'), kind: q.get('kind') }; })();
const viewAidOn = !!(viewAid.fidget || viewAid.mode);
{ const q = new URLSearchParams(location.search); if (viewAidOn) { if (q.get('yaw')) view.yaw = Number(q.get('yaw')); if (q.get('pitch')) view.pitch = Number(q.get('pitch')); if (q.get('dist')) view.dist = Number(q.get('dist')); } } // a viewing aid for looking at one spot
let heading = 0.5, growlSeen = -1;
const camTarget = new THREE.Vector3(0, 1, 0);

// Give a fast live reply preference, then use an available saved view. Neither
// a slow network nor optional scenery should hold a functioning renderer hostage.
const openingAt = performance.now();
savedOpening = early?.saved || bounded(signal => jsonAt('memory/world-state.json',signal)).catch(() => null);
setTimeout(() => { savedOpening.then(applySaved).catch(() => {}); }, 450);
loadSnapshot();
renderer.setAnimationLoop(() => {
  const waited = performance.now() - openingAt;
  if (!islandSource && waited < 1200) return;
  if (!islandSource) setSource('connecting');
  if (!sceneryReady && waited < 350) return;
  const initialFrame = bootFrames === 0;
  if (initialFrame && latestLive && uiReady) window.dispatchEvent(new CustomEvent('frog-mind', { detail: latestLive }));
  const dt = Math.min(clock.getDelta(), 0.1);
  const t = clock.elapsedTime;
  const now = nowMs();

  if (now - sim.t > 250) sim = life.advance(sim, now).state;
  pathWear.update(sim, now);
  lastPose = life.pose(sim, now);
  const p = lastPose;
  if (viewAid.fidget) p.fidget = { kind: viewAid.fidget, u: viewAid.u === null ? (t * 0.4) % 1 : viewAid.u };
  if (viewAid.mode) p.mode = viewAid.mode;
  if (viewAid.work) { p.use = 'work'; p.hold = null; p.sleeping = false; hearth.work = { at: nowMs(), kind: viewAid.kind || 'hands', ids: viewAid.work.split(',') }; } // ?mode=sit&pos=6.9,-5.8&work=p92 looks at him with that in his hands
  if (viewAid.sail) p.sail = viewAid.sail; // ?mode=sit&sail=raft&pos=47,11 looks at him out on the water
  if (viewAid.pos) { const [px, pz] = viewAid.pos.split(',').map(Number); p.x = px; p.z = pz; }
  if (viewAidOn) p.yaw = view.yaw; // face the camera so the animation can be seen
  if ((initialFrame || snapCamera) && Number.isFinite(p.yaw)) heading = p.yaw;
  // when he cannot keep his feet he goes from one side of his way to the other
  const drunkNow = viewAid.drunk || hearth.tipsy || null, gone = farGone(drunkNow), wv = weave(t, gone); weaving += ((p.mode === 'walk' && !p.sail ? 1 : 0) - weaving) * Math.min(1, dt * 2.5);
  if (gone && weaving > 0.02 && !p.sleeping) { const w = Math.min(weaving, life.inCafe(p, 0) || life.inShed(p) || life.inHome(p) ? 0.3 : 1), x = p.x + Math.cos(p.yaw) * wv.side * w, z = p.z - Math.sin(p.yaw) * wv.side * w; if (inWater(x, z) === inWater(p.x, p.z)) { p.x = x; p.z = z; } p.yaw += wv.turn * w; }
  // buildings, the radio, trees and boulders are solid: it slides round them
  if (!p.sleeping && !p.sail) { const sp = pushOut(p.x, p.z, 0.6); p.x = sp.x; p.z = sp.z; }
  { const w = p.mode === 'walk' || p.sleeping || p.sail ? { x: 0, z: 0 } : solidMod.roomToSit(p.x, p.z), k = 1 - Math.exp(-Math.min(dt, 0.1) * 3); sitOff.x += (w.x - sitOff.x) * k; sitOff.z += (w.z - sitOff.z) * k; }
  // whatever nudges him aside, he slides there at a walking pace: he never jumps from one side of a thing to the other
  // (the page only guesses what he does next, and when it hears that he went another way he hurries over there on his own feet)
  if (shownAt && !viewAid.pos && !p.sail && life.ashore(shownAt) === life.ashore(p)) { const n = follow(shownAt, p, solidMod.hurry(Math.hypot(p.x - shownAt.x, p.z - shownAt.z), p.speed) * Math.min(dt, 0.1)); p.x = n.x; p.z = n.z; if (n.behind > 0.8 && !p.sleeping) { p.yaw = n.yaw; p.mode = 'walk'; p.speed = 1.2; p.fidget = null; if (n.behind > 2) { p.use = null; p.hold = null; } } else if (dt > 0.001) Object.assign(p, solidMod.facing(shownAt, p, Math.min(dt, 0.1))); }
  shownAt = { x: p.x, z: p.z };
  // if Quill is in the way and has nowhere to go, he is the one who leans out of the way
  if (!viewAid.pos) { const q = quillChar.group.position, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1, back = quillChar.group.visible && !p.sleeping && p.mode !== 'walk' && life.inHome(p) ? solidMod.shiftBack(p, q) : null, on = !back && quillChar.group.visible && !life.inHome(q) && !p.sleeping && !life.inCafe(p) && !life.inHome(p) && !life.inShed(p) && d < 1.62 && !(solidMod.walled && solidMod.walled(p, q)), k = Math.min(1, dt * 6); aside.x += ((back ? back.x : on ? dx / d * (1.62 - d) : 0) - aside.x) * k; aside.z += ((back ? back.z : on ? dz / d * (1.62 - d) : 0) - aside.z) * k; p.x += aside.x; p.z += aside.z; }

  p.x += sitOff.x; p.z += sitOff.z; // after shownAt is noted, so that the next moment starts from where he is said to be
  // the tongue flicks, then maybe a gulp: the page plays the sounds for those
  { const st = p.hunt ? p.hunt.stage : null; if (st !== huntStageSeen) { if (st === 'snap') window.dispatchEvent(new Event('frog-tongue')); else if (st === 'gulp') window.dispatchEvent(new Event('frog-gulp')); huntStageSeen = st; } }
  // hunting, it turns to face the fly it is after; asleep, it faces into the burrow
  if (p.hunt && p.use === 'feed' && (p.hunt.stage === 'stalk' || p.hunt.stage === 'snap')) { const fl = (life.BUGS[p.bugs] || { air: true }).air ? life.flyAt(p.hunt.fly, now / 1000, p.roam) : life.crawlAt(p.hunt.fly, (now - p.hunt.u * life.HUNT_MS) / 1000, p.roam); /* where a crawling one was when he saw it */ p.yaw = p.roam && Number.isFinite(p.roam.face) ? p.roam.face + (p.hunt.fly % 2 ? 0.8 : -0.8) : Math.atan2(fl.x - p.x, fl.z - p.z); /* at the ant heap he eats at the foot of it, to one side or the other */ }
  // when the two of them talk it goes back and forth, and each of them listens with his whole body. He turns to whoever he is saying hello to
  const tk = quillState && quillState.talk, beat = tk && now >= tk.start && life.quillAt(now, sim.seed, { home: quillState.home, doing: quillState.doing }).id === tk.visit ? talkNow(tk, now) : null;
  const ft = hearth.folkTalk, fg = ft && (ft.kind === 'owl' ? visitors.owl : visitors.stray && visitors.stray.kind === ft.kind ? visitors.stray.group : visitors.kind === ft.kind ? visitors.group : null), fbeat = fg && now >= ft.start && now - ft.start < 240000 ? folkNow(ft, now) : null; // one of the others is talking with him
  { const b = (hearth || {}).browsing, t = p.mode === 'readbook' && b && b.book ? String(b.book.title || b.title || '').replace(/, by .*$/, '') : null; bookcase.sync((hearth || {}).cafeBooks, (hearth || {}).out, t); }
  if (p.mode === 'readbook' && life.inCafe(p)) p.yaw = life.CAFE.a - 1.95; // he reads with his back to the shelves, and not with his nose in them
  const out2 = !!(beat && String(tk.visit)[0] === 'd' && Math.hypot(quillChar.group.position.x - p.x, quillChar.group.position.z - p.z) < 7); // he has come upon Quill out at his other place
  if (p.use === 'greet' || out2) {
    const w = p.hail ? quillChar.group.position : visitors.stray || (visitors.group ? visitors : null) || quillChar.group.position; p.yaw = Math.atan2(w.x - p.x, w.z - p.z);
    { const B = beat || fbeat; if (B) { const mine = B.who === 'frog', ask = B.tone === 'ask'; p.mode = mine ? (ask ? 'asks' : 'talk') : ask ? 'wonder' : 'hear'; p.fidget = null; if (B.tone === 'glad' && B.ms < 90) hopUntil = t + (mine ? 0.7 : 0.35); } }
  }
  if (p.sleeping && !p.away) p.yaw = Math.atan2(-burrowC.ox, -burrowC.oz) + 0.5;
  // at home with something laid where he sleeps he settles on it, and on top of it, not in it. He walks over to it, and sits with his back to the wall
  const bedded = life.inHome(p) && !p.away ? creations.bedTop(bedAt) : 0, lies = life.inHome(p) && !p.away && onBed(p, bedAt, burrowC, bedded > 0);
  if (lies && !p.sleeping) { if (lieIn < 0.7) { p.mode = 'walk'; p.speed = 0.7; p.fidget = null; p.yaw = Math.atan2(bedAt.x - p.x, bedAt.z - p.z); } else if (!viewAidOn && p.use !== 'greet') p.yaw = Math.atan2(-burrowC.ox, -burrowC.oz) + 0.3; }
  // face the way it is going, turning the short way round
  let diff = p.yaw - heading;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  heading += diff * (1 - Math.exp(-dt * (p.chase ? 3.6 : 8))); // round as he is, he does not spin on the spot in the water
  // asleep, it slides in through the mouth of the burrow and settles down inside; awake, it comes back out
  sleepIn += ((p.sleeping && !p.away && life.inHome(p) ? 1 : 0) - sleepIn) * (1 - Math.exp(-dt * 0.8));
  lieIn += ((lies ? 1 : 0) - lieIn) * (1 - Math.exp(-dt * 0.8)); lieUp += (bedded - lieUp) * (1 - Math.exp(-dt * 3));
  const into = Math.min(1, lieIn * 1.15);
  const fx = p.x + (bedAt.x - p.x) * into, fz = p.z + (bedAt.z - p.z) * into;
  // on a bench it sits up on the seat
  const onBench = p.use === 'sitbench' && p.thing && (sim.things || []).some((x) => x.id === p.thing && x.kind === 'bench');
  benchLift += ((onBench ? 0.3 : 0) - benchLift) * (1 - Math.exp(-dt * 5));
  { const s = hearth.sea && hearth.sea.sailing, k = s && s.craft, c = p.sail === 'raft' ? [...(hearth.creations || []), ...(hearth.out || []), ...(hearth.pack || [])].find((o) => o && o.id === k) || (s ? { name: s.name } : { name: 'a raft' }) : null; afloat = isle.afloat({ x: fx, z: fz, sail: p.sail, yaw: heading }, t, c, now); }
  const iceUnder = onIce(fx, fz), swimHere = (inWater(fx, fz) && !iceUnder) || !!(afloat && afloat.wet);
  const gh = Math.hypot(fx - burrowC.x, fz - burrowC.z), indoors = Math.max(0, Math.min(1, (burrowC.r + 0.25 - gh) / 0.4)); // up onto the floor of his home
  const onFloor = Math.max(0, Math.min(1, (1.35 - Math.hypot(fx - life.BENCH.x, fz - life.BENCH.z)) / 0.3)); // and up onto the boards of the workshop
  // snow that lies there carries him: he presses it down a little, and is not in it up to his chin. Not on ice, in water, at home or under a roof
  const onSnow = afloat || swimHere || iceUnder ? 0 : Math.max(0, snow.rise(fx, fz) - SNOW_GIVES) * (1 - indoors) * (1 - onFloor) * (1 - into);
  const gy = afloat ? afloat.y : onSnow + (standAt(fx, fz) * (1 - onFloor) + (heightAt(life.SHED.x, life.SHED.z) + 0.08) * onFloor) * (1 - indoors) + (heightAt(burrowC.x, burrowC.z) + burrowC.lift + 0.03) * indoors + benchLift + Math.max(0.05 * sleepIn, lieUp) * into;
  frog.group.position.x = fx;
  frog.group.position.z = fz;
  // on a slope he leans with it part of the way, and each foot comes down on the ground that is under it
  { const flat = swimHere || iceUnder || afloat || indoors > 0.02 || onFloor > 0.02 || into > 0.02 || benchLift > 0.04, g = afloat ? afloat.tip : flat ? { x: 0, z: 0 } : slopeAt(fx, fz), e = 1 - Math.exp(-dt * 9); tipped.x += (g.x - tipped.x) * e; tipped.z += (g.z - tipped.z) * e; shadow.lay(fx, fz, indoors > 0.5 || onFloor > 0.5 || benchLift > 0.04 ? gy : null, tipped); if (indoors < 0.02) shadow.position.y = snow.rise(fx, fz); stance.lean(frog.group, heading, leanOf(tipped), 1); }
  { const want = swimHere && ['dig', 'look', 'catch', 'idle', 'talk', 'think', 'gather'].includes(p.mode) ? 0.4 : swimHere ? 0.26 : 0; sunk += (want - sunk) * (1 - Math.exp(-dt * 5)); } // whatever he is doing in the pond, he is in it and not on it
  const foot = afloat || swimHere || indoors > 0.02 || onFloor > 0.02 || benchLift > 0.04 ? { lift: 0, feet: null } : stance.footing(frog.group, fx, gy - onSnow, fz, tipped, FROG_SCALE);
  const tip = leanOf(tipped), ahead = (tip.x * Math.sin(heading) + tip.z * Math.cos(heading)) * 0.86; // what he holds out in front of him goes up or down as he leans
  shadow.visible = !swimHere && !afloat && (into < 0.5 || (lieUp < 0.04 && !p.sleeping));

  const swimLevel = (sim.skills || []).filter((k) => life.relatesTo(k.name, ['swim', 'water', 'pond', 'float', 'dive', 'puddle', 'rain', 'wet'])).reduce((a, k) => Math.max(a, k.level || 0), 0);
  // with the radio left on he still hears it near the workshop, and sways a little (not while he is walking, swimming, or asleep)
  const earshot = !!(radioKeep && radioKeep.until > nowMs() && radioNow && p.use !== 'listen' && !['sleep', 'walk', 'swim', 'soak', 'catch'].includes(p.mode) && Math.hypot(p.x - life.PLACES.radio.x, p.z - life.PLACES.radio.z) < 9);
  let dance = (p.use === 'listen' || earshot) && radioNow ? danceFor({ genre: radioNow.topic || (radioNow.station && radioNow.station.genre) || radioNow.band, title: radioNow.nowPlaying || radioNow.title, station: radioNow.station && radioNow.station.name, mood: life.feelingShown(sim), skills: sim.skills || [], t }) : null;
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
  if (wasIn && !swimHere && !afloat) { driedAt = t; workFx.once('wash', { x: fx, y: gy + 0.7, z: fz }, heading, gy, 'splash'); } wasIn = swimHere;
  const activeHands = lapHands(p, sim, hearth, now) || (hands?.act === 'turn' ? null : hands);
  const SN = activeHands || swimHere ? null : sceneNow(p, sim, hearth, nowMs()), sceneP = SN && soft(SN.sc, SN.C, stand(SN.sc, SN.C, t), t); if (!SN) { props.hide(); sceneWas = null; }
  const wk = SN ? null : p.use === 'work' && (!p.hold || p.act === 'make') ? (hearth.work || {}).kind || 'hands' : craftKind ? { knead: 'clay', stack: 'pound', bind: 'weave' }[craftKind] : p.use === 'workbench' ? 'hands' : null;
  if (wk && WORK[wk]) { craftKind = craftKind || WORK[wk].pose || null; }
  workFx.update(t, dt, SN ? heatNow(SN.sc, SN.C) : wk, { x: fx, y: gy, z: fz, yaw: heading }, (hearth.fires || []).find((f) => f.state !== 'out' && Math.hypot(f.x - fx, f.z - fz) < 3.6));
  // what makes him hop instead of waddle: a bank to get up, the edge of some water, the step into his home, or somebody new turning up
  {
    const hx = Math.sin(heading), hz = Math.cos(heading), rise = heightAt(fx + hx * 0.7, fz + hz * 0.7) - heightAt(fx, fz), P = life.PLACES.puddle;
    const wetNow = (inWater(fx + hx * 0.5, fz + hz * 0.5) && !onIce(fx + hx * 0.5, fz + hz * 0.5)) || (stream.level > 0.02 && fx < 6 && fz > -6 && streamAt(fx + hx * 0.4, fz + hz * 0.4).d < 0.5) || (Math.hypot(fx + hx * 0.5 - P.x, fz + hz * 0.5 - P.z) < 1.05 && iceOn('puddle').x < 1);
    if (afloat) hopUntil = Math.min(hopUntil, t); else if (rise > 0.15 || rise < -0.24 || wetNow !== wetWas || (indoors > 0.05 && indoors < 0.95)) hopUntil = t + 0.75;
    wetWas = wetNow;
  }
  if (SN) {
    const at = { x: fx, y: gy + foot.lift + ahead * 0.6, z: fz, yaw: heading, size: FROG_SCALE }, W = sceneP.W, s = Math.sin(heading), c = Math.cos(heading); at.ground = (x, z) => (heightAt(fx + (x * c + z * s) * FROG_SCALE, fz + (z * c - x * s) * FROG_SCALE) + (onSnow ? onSnow + SNOW_GIVES : 0) - at.y) / FROG_SCALE; props.update(String(SN.sc.at), SN.sc, sceneP, SN.C, at, false);
    const noise = landed(SN.sc, sceneWas, SN.C) && noiseOf(SN.sc, sceneWas, SN.C); if (noise) workFx.once(noise.fx, { x: fx + (s * W.z + c * W.x) * FROG_SCALE, y: at.y + (W.y + 0.12) * FROG_SCALE, z: fz + (c * W.z - s * W.x) * FROG_SCALE }, heading, gy, noise.snd); sceneWas = SN.C;
  }
  const using = !SN && (p.use === 'work' || p.stay === 'pack') && !p.hold && !activeHands && !p.sleeping ? atHand(hearth.work, hearth, nowMs()) : [], grips = atWork.update(t, using, wk, { x: fx, y: gy + foot.lift + ahead * 0.6, z: fz, yaw: heading }, FROG_SCALE), handIds = grips.ids; // the very things he is working with
  const picks = gathering.update(t, SN || activeHands || p.sleeping || (p.mode === 'walk' && p.use !== 'pick') ? null : p, { x: fx, y: gy + foot.lift + ahead * 0.6, z: fz, yaw: heading }, FROG_SCALE); // what he picks, and his hands going to it
  const busyIds = SN ? [SN.sc.work, SN.sc.tool, SN.sc.got].filter(Boolean).map((o) => o.id) : handIds;
  const inHand = !SN && !picks && !using.length && heldUsed && nowMs() - heldUsed < 150000 && !activeHands; const held = handling.update(t, activeHands, p, { x: fx, y: frog.group.position.y + ahead, z: fz }, heading, activeHands && activeHands.act === 'put' ? creations.ledgeLanding?.(activeHands.shows || activeHands.id) : null); const torch = SN || (picks && picks.play.k > 0.5) || activeHands || swimHere || p.sleeping || using.length || playing.item || p.use === 'read' ? null : torchOf(hearth.pack, nowMs()); creations.hideWhile(held.hidden || playing.item || (torch && torch.id) || (p.sail === 'raft' && p.craft) || null, now);
  const music = playing.update(t, dt, p, { x: fx, y: gy, z: fz, yaw: heading, scale: FROG_SCALE }, now, Math.max(0.25, 1 - Math.hypot(camTarget.x - fx, camTarget.z - fz) / 30));
  const clapped = (hearth.thunder || {}).at ? now - hearth.thunder.at : -1, still = !sceneP && !p.sleeping && !swimHere && !activeHands && p.mode !== 'walk', heronHere = hearth.heron ? heronAt(hearth.heron, now) : null, about = [life.visitorAt(now, sim.seed), life.strayAt(sim, now)].map((v, i) => { const b = i ? visitors.stray : visitors; return v && b && b.kind === v.kind ? { x: b.x, z: b.z, start: v.start, end: v.end, moving: b.moving, flying: b.flying } : null; }).filter(Boolean);
  const drawn = still ? gazeAt(drawnTo({ x: fx, z: fz, now, use: p.use, clap: clapped, heron: heronHere && !heronHere.gone ? { x: heronHere.x, z: heronHere.z, up: heronHere.up } : null, quill: quillSeen, guests: about }, t), fx, fz, heading) : null;
  torchFx.update(t, dt, torch, { x: fx, y: gy + foot.lift + ahead, z: fz, yaw: heading, size: FROG_SCALE }, life.daylight(now), p.mode === 'walk');
  const growl = SN ? null : viewAid.growl ? { id: Math.floor(t / 4), k: viewAid.growl, ms: 2400, u: viewAid.u === null ? ((t % 4) * 1000) / 2400 : viewAid.u } : growlOf(sim, p, now); if (growl && growl.u >= 1) growl.k = 0;
  if (growl && growl.k && growl.id !== growlSeen) { growlSeen = growl.id; const far = camera.position.distanceTo(frog.group.position); if (growl.u < 0.5) window.dispatchEvent(new CustomEvent('rf-growl', { detail: { ...growl, near: Math.max(0, Math.min(1, 1.25 - far / 28)) } })); }
  const wind = SN || p.sleeping || p.mode === 'swim' ? null : viewAid.burst ? { kind: viewAid.burst, id: Math.floor(t / 3), k: 0.9, ms: 700, u: viewAid.u === null ? Math.min(1, ((t % 3) * 1000) / 700) : viewAid.u } : burst(sim.seed || 1337, drunkNow, now);
  if (wind && wind.u < 1 && wind.id !== burstSeen) { burstSeen = wind.id; const far = camera.position.distanceTo(frog.group.position); if (wind.u < 0.5) window.dispatchEvent(new CustomEvent('rf-burst', { detail: { ...wind, near: Math.max(0, Math.min(1, 1.25 - far / 28)) } })); }
  const tending = p.use === 'work' && !SN && (hearth.fires || []).some(f =>
    f.state !== 'out' && !f.over && Math.hypot(f.x-fx, f.z-fz) < 3.6 &&
    (f.x-fx)*Math.sin(heading)+(f.z-fz)*Math.cos(heading) > 1 &&
    /feed|stoke|tend|lay.*wood|add.*wood/i.test(p.label || ''));
  const fireLean = tending ? 0.24 * Math.max(0, Math.sin(t * 1.6)) ** 4 : 0;
  frog.update(t, dt, camera, { burst: wind && wind.u < 1 ? wind : null, stumble: weaving > 0.4 ? wv.trip : 0, growl: growl && growl.k ? growl : null, play: music || grips.play || (picks && picks.play) || (torch ? { k: 1, hands: [null, HAND], bend: 0, nod: 0, sway: 0, puff: 0, foot: 0, mouth: 0 } : null), start: still && clapped >= 0 && clapped < 600, ...(sceneP ? motionOf(sceneP) : { gaze: (picks && picks.gaze) || drawn, feel: picks && picks.feel ? picks.feel : withQuill && !p.sleeping && p.mode !== 'walk' ? 'fond' : null }), shake: t - driedAt < 1.3 ? (t - driedAt) / 1.3 : 0, tipsy: p.sleeping || gone < 0.3 ? 0 : gone, face: sceneP ? faceFor(sceneP.feel, faceOf(viewAid.drunk ? { ...hearth, tipsy: viewAid.drunk } : hearth, p, now)) : faceOf(viewAid.drunk ? { ...hearth, tipsy: viewAid.drunk } : hearth, p, now), hurts: hearth.hurts || null, pack: hearth.pack || null, carry: Math.max(held.carry, inHand && creations.heldOut() ? 0.8 : 0), stoop: Math.max(held.stoop || 0, fireLean), reachUp: held.up, hop: t < hopUntil, craftKind, dance, swimLevel, ground: swimHere ? (afloat ? afloat.y : -0.1) - sunk : gy + foot.lift, feet: foot.feet, mode: SN ? 'idle' : craftKind ? 'craft' : swimHere && (p.mode === 'walk' || p.mode === 'sit' || p.mode === 'soak') ? 'swim' : p.use === 'comb' && p.mode === 'dig' ? 'turn' : p.mode, hunt: p.hunt || null, sleepPhase: p.sleepPhase || null, speed: p.speed || 0, fidget: p.fidget || null, energy: p.energy === undefined ? 1 : p.energy, mood: p.mood });
  for (let i = frameFns.length - 1; i >= 0; i--) {
    try { frameFns[i](t, dt); } catch (e) { console.error('frame function removed after an error', e); frameFns.splice(i, 1); }
  }

  blow(weatherNow(), dt); drift.update(t, camTarget);
  const wx = weatherFx.update(t, dt, { x: p.x, z: p.z }, life.weatherInfo(weatherNow())); updateCafeRoof(t, dt, wx.rain || 0, camera.position, camTarget, p);
  fishes.update(t, hearth.swim, frog.group.position, now); tickWater(t); pondFx.update(t, frog.group.position, swimHere ? 1 : frog.swimming);
  if (waterFx) { try { const wi = life.weatherInfo(weatherNow()); const sl = (sim.skills || []).filter((k) => life.relatesTo(k.name, ['swim', 'water', 'pond', 'float', 'dive', 'puddle', 'rain', 'wet'])).reduce((a, k) => Math.max(a, k.level || 0), 0); waterFx.update(t, dt, { x: frog.group.position.x, z: frog.group.position.z }, swimHere ? 1 : frog.swimming, p.mode, !!(wi && wi.wet), sl); } catch (e) { waterFx = null; console.error('water effects off', e); } }
  flies.update(now, t, p, frog);
  critters.update(now, t, p, frog, p.chase && sim.act ? sim.act.segs.find((g) => g.use === 'forage') : null, sim.seed);
  // the radio effects show only while Mizzle is listening to it or Quill is sitting by it (not just because your own radio sound is on, or he walked past)
  const radioPos = { x: life.PLACES.radio.x, z: life.PLACES.radio.z };
  const frogListens = p.use === 'listen' || earshot;
  const qNow = life.quillAt(now, sim.seed, { frogListens: p.use === 'listen', home: quillState && quillState.home, doing: quillState && quillState.doing, meeting: !!p.withQuill || out2, frog: p });
  const quillListens = !!(qNow && qNow.radio && !qNow.visiting && !qNow.asleep && Math.hypot(quillChar.group.position.x - radioPos.x, quillChar.group.position.z - radioPos.z) < 3.2);
  workshop.update(t, { ...wsState, busy: busyIds, radioOn: frogListens || quillListens || !!(radioKeep && radioKeep.until > nowMs()) });
  frogNotes.group.position.set(fx, gy + 1.7, fz); frogNotes.update(t, frogListens ? 1 : 0);
  quillNotes.group.position.set(quillChar.group.position.x, quillChar.group.position.y + 1.35, quillChar.group.position.z); quillNotes.update(t, quillListens ? 1 : 0);
  creations.placeHeld({ x: fx, z: fz }, !activeHands && !SN && !using.length && !p.play && !p.sleeping && !life.inCafe(p) && !life.inShed(p) && ['wait', 'think', 'work', 'say'].includes(p.use || 'wait') && ['sit', 'idle', 'think', 'talk'].includes(p.mode), () => roomBy({ x: fx, z: fz }, { x: fx + Math.sin(heading + 0.8), z: fz + Math.cos(heading + 0.8) }, 1.42, 0.3), inHand ? { x: fx + Math.sin(heading) * 1.22, y: gy + foot.lift + ahead + 0.1 + Math.sin(t * 1.4) * 0.012, z: fz + Math.cos(heading) * 1.22, yaw: heading } : null);
  { const q = quillChar.group.position, him = pointing.focus === 'quill' && quillChar.group.visible && life.inHome(q); home.update(dt, him ? q.x : fx, him ? q.z : fz, life.daylight(now)); }
  forest.others = creations.willows();
  creations.update(now, t, life.daylight(now)); flutter.update(now, t, brood, life.daylight(now));
  const airW = life.weatherInfo(weatherNow()) || {}, airNow = { quill: quillSeen, heron: heronHere && !heronHere.gone ? heronHere : null, bonds: sim.bonds, thunderAt: (hearth.thunder || {}).at || 0, wet: !!airW.wet, tempC: airW.tempC, ooze: hearth.toad || null, beak: null, snowUp: snow.rise };
  { const o = visitors.night(now, t, dt, sim.seed, { x: fx, z: fz }, hearth.trees, airNow); if (o && o.perched && t - hootAt > 24) { hootAt = t + Math.random() * 20; window.dispatchEvent(new CustomEvent('rf-owl', { detail: Math.max(0.12, 1 - Math.hypot(o.x - camTarget.x, o.z - camTarget.z) / 26) })); } }
  heron.update(hearth.heron, now, t, dt, { x: fx, z: fz }, airNow); if (heron.group) airNow.beak = heron.beak;
  visitors.update(now, t, dt, sim.seed, { x: fx, z: fz, moving: p.mode === 'walk' }, airNow); visitors.odd(life.strayAt(sim, now), now, t, dt, sim.seed, { x: fx, z: fz, moving: p.mode === 'walk' }, airNow);
  const qs = quillChar.update(now, t, dt, { marshState: viewFlood ? {...viewFlood,ground: Math.max(.4,viewFlood.flood||0)} : sim.marshState, unsure: !!mindUrl && !quillState, frogListens: p.use === 'listen', home: quillState && quillState.home, doing: quillState && quillState.doing, den: quillState, trip: !!(quillState && quillState.trip), merry: (quillState && quillState.merry && quillState.merry.k) || 0, seed: sim.seed, frog: { x: p.x, z: p.z, walks: p.mode === 'walk' }, meet: !!p.withQuill || out2, thunderAt: (hearth.thunder || {}).at || 0, tempC: (weatherNow() || {}).tempC, heron: heronHere, guest: about.length ? about[0] : null, frogYawns: !!(p.fidget && p.fidget.kind === 'yawn'), build: window.rfThing, hit: (k, at, yaw, y) => workFx.once(k, at, yaw, y, null), beat, talking: qTalking }); withQuill = !!(qs && qs.with); quillSeen = qs && quillChar.group.visible && !qs.asleep ? { x: qs.x, z: qs.z, moving: qs.moving } : null;
  { const g = quillChar.group; if (g.visible) quillChar.stand(stance, dt, snow.rise); } // (he keeps out of walls and trees by himself: quill.js)
  applyDaylight(life.daylight(now), wx);
  { const air = life.weatherInfo(weatherNow()), clap = fireFx.update(t, dt, nowMs(), { fires: hearth.fires, pots: (hearth.out || []).filter((o) => o.steam), day: life.daylight(now), storm: air && air.kind === 'storm', bolt: hearth.bolt, thunder: hearth.thunder, breathe: air && air.tempC < 6 && !p.sleeping && !swimHere && p.mode !== 'walk', frog: { x: fx, y: gy - (p.mode === 'nap' ? 0.22 : 0), z: fz, yaw: heading } }); hemi.intensity += fireFx.flash * 2.4; if (clap) window.dispatchEvent(new CustomEvent('rf-thunder', { detail: clap })); }

  const peer = pointing.into === 'workshop' ? workshop.front : null; workshop.light(!!peer, dt); // a card of the workshop is open: the view goes and looks in
  const on = pointing.body(), at = peer || (on ? on.position : { x: p.x, y: gy, z: p.z }), small = on && pointing.focus !== 'quill';
  const targetY = at.y + (peer ? 0.1 : small ? 0.4 : 1);
  if (!islandReady || snapCamera) camTarget.set(at.x, targetY, at.z);
  else {
    camTarget.x += (at.x - camTarget.x) * (1 - Math.exp(-dt * 2.2));
    camTarget.z += (at.z - camTarget.z) * (1 - Math.exp(-dt * 2.2));
    camTarget.y += (targetY - camTarget.y) * (1 - Math.exp(-dt * 2.5));
  } zoom += ((peer ? 5.4 / Math.max(1, view.dist) : small ? 0.5 : on ? 0.75 : 1) - zoom) * (1 - Math.exp(-dt * 1.8));
  const aspect = camera.aspect;
  const under = wilds.canopy(camTarget.x, camTarget.z), by = zoom * (aspect < 0.9 ? 1.5 : 1); if (under < 0.01) steered = false;
  const low = solidMod.underTrees(Math.min(view.dist * zoom, 32) * (by / zoom), view.pitch, under, aspect < 0.9 ? 8.5 : 6.6, steered), dist = low.dist, pitch = peer ? 0.34 : low.pitch; seen = peer ? null : { under, by, dist, pitch };
  // unless someone is steering, the camera drifts round to the front of the frog so its face and little habits can be seen
  if (peer) view.yaw += Math.atan2(Math.sin(peer.yaw - view.yaw), Math.cos(peer.yaw - view.yaw)) * (1 - Math.exp(-dt * 2.4));
  else if (!touched && !viewAidOn) {
    const look = on ? on.rotation.y + 0.4 : home.lookIn(p.x, p.z) ?? heading + 0.4; // at home with pictures up, the view comes round to the wall
    if (frame20++ % 20 === 0) swing = small ? lowSide({ x: at.x, y: at.y + 0.3, z: at.z }, look, dist, pitch, forest.tall.concat(forest.others, [{ x: fx, z: fz, r: 0.95 }]), heightAt, (x, z) => { const c = life.clearSpot({ x, z }); return Math.hypot(c.x - x, c.z - z) > 0.25; }, swing) : clearSide(look, view.dist * (aspect < 0.9 ? 1.5 : 1));
    const d = Math.atan2(Math.sin(look + swing - view.yaw), Math.cos(look + swing - view.yaw));
    view.yaw += d * (1 - Math.exp(-dt * (small || hidden ? 1.3 : 0.45))); // quicker when a tree is standing in front of him
  }
  const yaw0 = view.yaw + (touched || peer ? 0 : Math.sin(t * 0.25) * 0.12); if (frame20 % 6 === 0 || touched) round = peer || !Number.isFinite(camTarget.y) ? 0 : roundPeak(camTarget, yaw0, dist, pitch, round); rounded += (round - rounded) * (1 - Math.exp(-dt * 3)); // with the mountain in between, the view goes round to where he can be seen
  const yaw = yaw0 + rounded;
  const cx = camTarget.x + dist * Math.cos(pitch) * Math.sin(yaw), cz = camTarget.z + dist * Math.cos(pitch) * Math.cos(yaw);
  // never dip into a hill: stay above the ground at the camera's own spot
  camera.position.set(cx, Math.max(camTarget.y - 0.2 + dist * Math.sin(pitch), heightAt(cx, cz) + 0.7), cz);
  forest.keepOut(camera, camTarget, dt, steered && camera.position.y > camTarget.y + 8.5);
  camera.lookAt(camTarget.x, camTarget.y - 0.25, camTarget.z); { const l = seeing.lean(t); if (l) camera.rotateZ(l); } pointing.lift(dt);
  if (overhead && !shot && vista) {
    const {x,y,z,yaw,pitch,distance}=vista;
    const cx=x+Math.sin(yaw)*distance*Math.cos(pitch), cz=z+Math.cos(yaw)*distance*Math.cos(pitch);
    camera.position.set(cx,Math.max(y+distance*Math.sin(pitch),heightAt(cx,cz)+1.2),cz);
    camera.lookAt(x,y,z);
    scene.fog.near=Math.max(scene.fog.near,distance*0.85);
    scene.fog.far=Math.max(scene.fog.far,distance+18);
  } else if (overhead && !shot) {
    const centre = life.LAND, span = centre.r * 1.18 / Math.min(1,aspect);
    const altitude = span / (Math.tan(camera.fov*Math.PI/360)*mapScale);
    if (camera.far < altitude + 100) { camera.far = altitude+150; camera.updateProjectionMatrix(); }
    camera.position.set(centre.x+mapX,altitude,centre.z+mapZ+0.01);
    camera.lookAt(centre.x+mapX,0,centre.z+mapZ);
    pins();
    scene.fog.near = altitude+25; scene.fog.far = altitude+85;
  }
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
    } else { camera.position.set(life.LAND.x, 104, 0.01); if (camera.far < 300) { camera.far = 300; camera.updateProjectionMatrix(); } camera.lookAt(life.LAND.x, 0, 0); scene.fog.near = 500; scene.fog.far = 900; }
  }
  isle.update(t, dt, { cam: camera.position, frog: { x: fx, z: fz }, now, seed: sim.seed, weather: weatherNow(), day: life.daylight(now), wind: (air.s || 0) * 0.8, fog: wx ? wx.fog : 0 });
  flora.update(camera.position, frog.group.position, dt); meadow.update(now,weatherNow()||{},t,life.daylight(now)); wilds.update(t, now, stream.level); shoreline.update(t, dt, now, sim, (hearth.shore || {}).tracks || viewTracks, { x: fx, z: fz }); forest.update(nowMs()); litter.update(t, camTarget, nowMs(), air);
  snow.update(t, dt, now, life.daylight(now), () => [...outdoors, home.outside, ...quillChar.dens, ...creations.standing()], [['frog', fx, fz, !swimHere && !afloat && indoors < 0.02 && into < 0.02 && benchLift < 0.04], ...(quillChar.group.visible ? [['quill', quillChar.group.position.x, quillChar.group.position.z, !life.inHome(quillChar.group.position)]] : []), ...(visitors.kind ? [[visitors.kind, visitors.x, visitors.z, !visitors.flying]] : [])]);
  { const near = stream.update(t, camTarget); if (t - brookAt > 0.4) { brookAt = t; window.dispatchEvent(new CustomEvent('stream-near', { detail: near })); const w = weatherNow() || {}, c = camTarget; window.dispatchEvent(new CustomEvent('rf-rain', { detail: { b: air.s, r: { drizzle: 0.35, rain: 0.9, storm: 1.4 }[life.snowing(w) ? 'snow' : w.kind] || 0, leaves: Math.min(1, forest.tall.reduce((a, x) => a + Math.max(0, 1 - Math.hypot(x.x - c.x, x.z - c.z) / 7), 0) / 2.2), roof: indoors > 0.5 || life.inShed(c) || life.inCafe(c, 0) } })); } }
  { // the glass he is looking into, or the one on its stand when someone is near enough to see it
    const holding = frog.handMirror.visible, stand = creations.mirrorTaken(holding);
    if (holding) mirrorFx.draw(frog.mirrorFace, frog.handMirror);
    else if (stand && camera.position.distanceTo(stand.position) < 13) mirrorFx.draw(stand.userData.face, stand);
  }
  if (islandSource === 'connecting') { frog.group.visible = false; quillChar.group.visible = false; shadow.visible = false; }
  else if (!shot || shot.kind !== 'eye') frog.group.visible = true;
  renderer.render(scene, camera); seeing.update(t, dt, { trip: tripNow, high: highNow, drunk: drunkNow }, !!shot, viewAidOn);

  { const w = SN && (SN.C.part === 'see' || SN.C.part === 'after' ? SN.sc.after : SN.C.part === 'take' || SN.C.go < 3 ? SN.sc.say : null); pSaid = SN ? { ...p, text: w || null } : p; } // his words go with his hands
  qTalking = bubbles({ burst: wind && wind.u < 1 && frog.group.visible ? wind : null, growl: growl && growl.k && !p.sleeping && frog.group.visible ? growl : null, look: camTarget, p: pSaid, t, now, fx, fz, gy, sleepIn, beat, fbeat, fname: ft && ft.kind, fpos: fg && fg.position, tk, qs, quillState, liveDream, act: sim.act, liveBubble: SN ? null : liveBubble, curThought, curInterests });
  if (islandSource !== 'connecting' && (!islandReady || t - lastStatus > 1)) {
    lastStatus = t;
    window.dispatchEvent(new CustomEvent('frog-status', { detail: {
      label: p.label, x: p.x, z: p.z, mode: p.mode, thing: p.thing || null, pattern: p.pattern || null, atScreen: !p.sleeping && life.inCafe(p) && Math.hypot(p.x - life.CAFE.pc.x, p.z - life.CAFE.pc.z) < 1.3, sleeping: p.sleeping, needs: sim.needs, mood: `${life.feelingShown(sim)}${wordOf(drunkNow) ? `, and ${wordOf(drunkNow)}` : ''}`, part: life.partOfDay(now), dark: life.daylight(now) < 0.45, weather: weatherNow(), snowDepth: snow.deep, source: islandSource,
    } }));
  }
  snapCamera = false;
  if (!islandReady && ++bootFrames >= 1) revealIsland();
});
