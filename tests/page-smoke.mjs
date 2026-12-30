// Loads the page in a real browser with the always-on part blocked, and checks the pieces that have broken before:
// no script errors, the status event carries what the page needs (rhythm, at-the-screen), and the overlays exist.
// Run: node tests/page-smoke.mjs   (needs playwright and a Chrome; CI installs both)
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(new URL('../docs/', import.meta.url).pathname);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html');
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;
const errors = [];
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route('**/*workers.dev/**', (r) => r.abort());
  await page.goto(`http://127.0.0.1:${port}/index.html?mode=type&pos=-1.5,-0.7&yaw=0.6&pitch=0.5&dist=6`);
  await page.evaluate(() => { window.__status = null; window.addEventListener('frog-status', (e) => { window.__status = e.detail; }); });
  await page.waitForFunction(() => window.__status, null, { timeout: 30000 });
  const detail = await page.evaluate(() => window.__status);
  for (const k of ['label', 'mode', 'pattern', 'atScreen', 'thing', 'sleeping']) if (!(k in detail)) errors.push(`status event is missing "${k}"`);
  for (const id of ['zzz', 'fxread', 'fxline', 'cafe']) if (!(await page.$(`#${id}`))) errors.push(`missing #${id}`);
  // the overlay modules load on their own without throwing
  const loaded = await page.evaluate(async () => {
    try { const m = await import('./readfx.js'); return typeof m.updateReadFx === 'function' ? 'ok' : 'no export'; } catch (e) { return String(e); }
  });
  if (loaded !== 'ok') errors.push(`readfx.js: ${loaded}`);
  // A separate page makes the player independent of the live island and the
  // server. A single test drum hit exercises the existing playback pipeline.
  const music = await browser.newPage({ viewport: { width: 390, height: 844 } });
  music.on('pageerror', e => errors.push(`music: ${e}`));
  await music.goto(`http://127.0.0.1:${port}/music-test`);
  await music.setContent('<main id="test"></main>');
  await music.evaluate(async () => {
    const { makeSound } = await import('/sound.js');
    const { renderMusic, wireMusic } = await import('/musicui.js');
    const sound = makeSound(); wireMusic(sound);
    const el = (tag, cls, text) => { const x = document.createElement(tag); x.className = cls || ''; if (text) x.textContent = text; return x; };
    const tune = { name: 'Test hit', on: 'test drum', pace: 'quick', order: ['A'], bar: 8, parts: { A: 'd.......' }, sound: { kind:'drum', stuff:'wood', size:1, slack:0, tune:7 }, at: Date.now(), plays:1 };
    let mode = 'normal', hits = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function(...args) { if (this.buffer && !this.loop) hits++; return start.apply(this, args); };
    const ctx = { sound, turnOn: () => mode === 'reject' ? Promise.reject(new Error('interrupted')) : mode === 'pending' ? new Promise(() => {}) : sound.enable(true) };
    window.musicTest = { sound, setMode: m => { mode = m; }, hits: () => hits };
    renderMusic(document.querySelector('#test'), { music: { tunes: [tune] } }, el, () => 'now', ctx);
  });
  const listen = music.locator('#test button.play').first();
  await listen.click();
  await music.waitForFunction(() => document.querySelector('#test button.play').textContent.includes('stop') && window.musicTest.hits() > 0);
  await listen.click();
  await music.waitForFunction(() => document.querySelector('#test button.play').textContent.includes('listen'));
  // Simulates Safari's interrupted state, while the sound toggle remains on.
  await music.evaluate(async () => {
    const ac = window.musicTest.sound.audio.ac; await ac.suspend();
    const resume = ac.resume.bind(ac);
    const actual = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state').get.bind(ac);
    let interrupted = true;
    Object.defineProperty(ac, 'state', { get: () => interrupted ? 'interrupted' : actual() });
    ac.resume = async () => { interrupted = false; await resume(); };
    window.musicTest.before = window.musicTest.hits();
  });
  await listen.click();
  await music.waitForFunction(() => window.musicTest.sound.audio.ac.state === 'running' && window.musicTest.hits() > window.musicTest.before);
  await listen.click();
  await music.evaluate(() => window.musicTest.setMode('reject'));
  await listen.click();
  await music.waitForFunction(() => document.querySelector('#test button.play').textContent.includes('listen') && document.querySelector('#test [role=status]').textContent.includes('could not start'));
  await music.evaluate(() => window.musicTest.setMode('pending'));
  await listen.click();
  await music.waitForFunction(() => document.querySelector('#test button.play').textContent.includes('starting'));
  await listen.click(); // cancel while resume is still pending
  await music.waitForFunction(() => document.querySelector('#test button.play').textContent.includes('listen'));
  await music.evaluate(() => window.musicTest.setMode('normal'));
  await listen.click();
  await music.waitForFunction(() => document.querySelector('#test button.play').textContent.includes('stop'));
  // Let the short original test playback end naturally.
  await music.waitForFunction(() => document.querySelector('#test button.play').textContent.includes('listen'), null, { timeout:10000 });
  await music.close();
  // The replay controls must remain readable on a narrow phone, including a
  // long weather/location description. Exercise the actual shared stage UI.
  const replay=await browser.newPage({viewport:{width:320,height:650}});
  await replay.goto(`http://127.0.0.1:${port}/replay-test`);
  await replay.setContent('<button id="open">Open</button>');
  await replay.evaluate(async()=>{
    const {showIn}=await import('/stage.js');
    const canvas=document.createElement('canvas');
    showIn(canvas,{label:'Experiment',when:'10:52 · the burrow · snowing, -2°C, a light breeze · sheltered',total:2,draw:()=> 'Nothing grew warm.',again:()=>{}});
  });
  const layout=await replay.locator('.watchrow').evaluate(row=>{
    const [play,when,close]=row.children, a=play.getBoundingClientRect(), b=when.getBoundingClientRect(), c=close.getBoundingClientRect();
    return {sameRow:Math.abs(a.top-c.top)<2,metadataAbove:b.bottom<=a.top,inside:row.scrollWidth<=row.clientWidth+1,wrap:getComputedStyle(play).whiteSpace};
  });
  if(!layout.sameRow||!layout.metadataAbove||!layout.inside||layout.wrap!=='nowrap') errors.push('mobile replay footer is cramped: '+JSON.stringify(layout));
  await replay.getByRole('button',{name:'Play it again'}).click();
  await replay.getByRole('button',{name:'Close'}).click();
  await replay.locator('#watch').waitFor({state:'detached'});
  await replay.close();


} finally { await browser.close(); server.close(); }
if (errors.length) { console.error('page smoke test failed:\n- ' + errors.join('\n- ')); process.exit(1); }
console.log('page smoke test passed');
