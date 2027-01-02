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
  // Even a slow first snapshot must not expose the default green island or HUD.
  const winter = JSON.parse(fs.readFileSync(path.join(root,'memory/world-state.json'),'utf8'));
  winter.t = Date.now();
  winter.weather = { kind:'snow', tempC:-1, windKmh:10, at:winter.t, day:true };
  winter.snowGround = { deep:0.24, fallen:1, top:0.10 };
  let savedWasCovered = false;
  // A slow live-state reply must not keep the saved island behind the loader.
  await page.route('**/*workers.dev/**', async r => {
    if (new URL(r.request().url()).pathname === '/state') {
      await page.waitForFunction(() => document.documentElement.dataset.islandReady === 'true', null, {timeout:30000});
    }
    await r.abort().catch(() => {});
  });
  await page.route('**/memory/world-state.json', async r => {
    savedWasCovered = await page.evaluate(() => {
      const root = document.documentElement;
      return root.classList.contains('island-booting') && !root.dataset.islandReady &&
        getComputedStyle(document.getElementById('scene')).visibility === 'hidden' &&
        (!document.getElementById('hud') || getComputedStyle(document.getElementById('hud')).visibility === 'hidden') &&
        getComputedStyle(document.getElementById('islandStartup')).display !== 'none';
    });
    await r.fulfill({ json:winter });
  });
  // The late decorative module must not block opening the island.
  let lateSceneryRequested = false;
  await page.route('**/things/firepanmark.js*', async r => {
    lateSceneryRequested = true;
    await page.waitForFunction(() => document.documentElement.dataset.islandReady === 'true', null, {timeout:30000});
    await r.continue();
  });
  await page.goto(`http://127.0.0.1:${port}/index.html?mode=type&pos=-1.5,-0.7&yaw=0.6&pitch=0.5&dist=6`);
  await page.evaluate(() => { window.__status = null; window.addEventListener('frog-status', (e) => { window.__status = e.detail; }); });
  await page.waitForFunction(() => window.__status, null, { timeout: 30000 });
  await page.waitForFunction(() => document.documentElement.dataset.islandReady === 'true');
  await page.locator('#islandStartup').waitFor({state:'hidden'});
  const detail = await page.evaluate(() => window.__status);
  if (!savedWasCovered || !lateSceneryRequested || detail.source !== 'saved' || detail.snowDepth < 0.23 ||
      await page.locator('#weatherIcon').getAttribute('href') !== '#wx-snow' ||
      !await page.locator('#islandConnection').isVisible()) errors.push('First saved winter view was not coherent and labelled');
  for (const k of ['label', 'mode', 'pattern', 'atScreen', 'thing', 'sleeping']) if (!(k in detail)) errors.push(`status event is missing "${k}"`);
  for (const id of ['zzz', 'fxread', 'fxline', 'cafe']) if (!(await page.$(`#${id}`))) errors.push(`missing #${id}`);
  // the overlay modules load on their own without throwing
  const loaded = await page.evaluate(async () => {
    try { const m = await import('./readfx.js'); return typeof m.updateReadFx === 'function' ? 'ok' : 'no export'; } catch (e) { return String(e); }
  });
  if (loaded !== 'ok') errors.push(`readfx.js: ${loaded}`);
  // Check real hit targets without waiting for several 3D frames on software GL.
  const tapControl = async selector => {
    const {x,y} = await page.evaluate(sel => {
      const node = document.querySelector(sel);
      const rect = node.getBoundingClientRect();
      const x = rect.x + rect.width/2, y = rect.y + rect.height/2;
      const hit = document.elementFromPoint(x,y);
      if (!rect.width || !rect.height || !node.contains(hit)) throw new Error(JSON.stringify({
        sel,width:innerWidth,rect,hit:hit?.outerHTML.slice(0,120), body:document.body.className,
        root:document.documentElement.className, row:getComputedStyle(document.getElementById('rings')).display
      }));
      return {x,y};
    },selector);
    await page.mouse.click(x,y);
  };
  // Exercise the controls with the real layout at both sides of the dock breakpoint.
  for (const [width,height] of [[390,844],[320,650],[1366,800]]) {
    await page.setViewportSize({width,height});
    await page.waitForFunction(w => !!document.querySelector('#dock #hud') === (w >= 901),width);
    const fit = await page.evaluate(() => {
      const el = id => document.getElementById(id);
      const fits = node => { const r = node.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; };
      const paper = getComputedStyle(el('pair')).backgroundColor;
      return fits(el('hud')) && fits(el('fieldOptions')) && fits(el('clock')) &&
        (innerWidth > 760 || fits(el('mnav'))) && fits(el('activity')) && el('rings').hidden &&
        paper === 'rgb(247, 245, 235)' && getComputedStyle(el('activity')).color === 'rgb(38, 62, 48)';
    });
    if (!fit) errors.push('Compact HUD does not fit or lacks contrast at '+width);
    if (width <= 390 && (await page.locator('#mnav button span').allTextContents()).join('|') !== 'Now|Mind|Island|Diary|More') errors.push('Mobile navigation changed');
    await tapControl('#needsToggle');
    if (!await page.locator('#rings').isVisible() || await page.locator('#rings .need-row').count() !== 7) errors.push('Missing needs detail');
    const rowsFit = await page.locator('#rings .need-row').evaluateAll(rows => rows.every(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}));
    if (!rowsFit) errors.push('Expanded readings overflow at '+width);
    await page.keyboard.press('Escape');
    if (await page.locator('#rings').isVisible()) errors.push('Needs did not collapse');
    if (width<=760) {
      await tapControl('#mnav button[aria-controls="moreNav"]');
      if ((await page.locator('#moreNav button span').allTextContents()).join('|') !== 'Journey|Radio|Made|Letters|Gifts|Café') errors.push('More lost destinations');
      await page.keyboard.press('Escape');
      if (await page.locator('#moreNav').isVisible()) errors.push('More did not close');
    }
    await tapControl('#fieldOptions');
    await tapControl('#overview');
    await tapControl('#closer');
    await tapControl('#farther');
    await page.waitForSelector('#atlas button[data-place="burrow"]',{timeout:30000});
    await tapControl('#atlas button[data-place="burrow"]');
    if ((await page.locator('#vistaName').textContent()) !== 'Burrow') errors.push('Map pin did not open the burrow');
    await tapControl('#mapHome');
    await page.locator('#places').selectOption('north');
    if ((await page.locator('#vistaName').textContent()) !== 'North coast') errors.push('Missing northern lookout');
    await page.locator('#places').selectOption('south');
    if ((await page.locator('#vistaName').textContent()) !== 'South coast') errors.push('Missing southern lookout');
    await tapControl('#mapHome');
    const spot = await page.evaluate(()=>{
      for(let x=innerWidth*.4;x<innerWidth*.61;x+=8)for(let y=innerHeight*.42;y<innerHeight*.58;y+=8)
        if(document.elementFromPoint(x,y)?.id==='atlas')return {x,y};
    });
    if(!spot) errors.push('No free map target');
    else { await page.mouse.click(spot.x,spot.y); if(!await page.locator('#mapHome').isVisible())errors.push('Map tap failed'); }
    await tapControl('#fieldOptions');
    await tapControl('#overview');
    if (!await page.locator('#needsToggle').isVisible() || await page.locator('#rings').isVisible()) errors.push('Compact needs missing after zoom');
    await tapControl('#fieldOptions');
    await tapControl('#quiet');
    if (await page.locator('#hud').isVisible() || !await page.locator('#restore').isVisible()) errors.push('Hide UI failed at '+width);
    if (width === 320) await page.keyboard.press('Escape');
    else await tapControl('#restore');
    if (!await page.locator('#hud').isVisible()) errors.push('Restore failed at '+width);
  }
  // The portraits are generated from the real models and are not empty or opaque placeholders.
  await page.waitForFunction(() => ['mizzlePortrait','quillPortrait'].every(id=>document.getElementById(id).naturalWidth===144),null,{timeout:30000});
  const portraits = await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=c.height=144;const ctx=c.getContext('2d');
    return ['mizzlePortrait','quillPortrait'].map(id=>{
      ctx.clearRect(0,0,144,144);ctx.drawImage(document.getElementById(id),0,0);
      const d=ctx.getImageData(0,0,144,144).data;let alpha=0,clear=0;
      for(let i=3;i<d.length;i+=4){if(d[i]>128)alpha++;if(d[i]===0)clear++;}
      return {alpha,clear};
    });
  });
  if(portraits.some(p=>p.alpha<1500||p.clear<1000))errors.push('Missing transparent character portraits '+JSON.stringify(portraits));
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>window.dispatchEvent(new CustomEvent('rf-section',{detail:'Mind'})));
  await page.waitForSelector('.pulse .reserve');
  const summary=await page.evaluate(()=>({
    count:document.querySelectorAll('.reserveList .reserve').length,
    overflow:document.querySelector('.pulse').scrollWidth>document.querySelector('.pulse').clientWidth+1,
    paragraphs:document.querySelectorAll('.reserveList p').length
  }));
  if(summary.count<5 || summary.overflow || summary.paragraphs) errors.push('Mind layout '+JSON.stringify(summary));
  await page.locator('.pulse .more').click();
  if(!await page.locator('.pulse .context').isVisible())errors.push('Needs detail did not open');
  await page.close();
  // Postbox: public correspondence is read-only, with true server read state.
  // A fake response is deliberately used; the test never contacts the actual post office.
  const postal = await browser.newPage({ viewport: { width: 390, height: 844 } });
  postal.on('pageerror', e => errors.push(`postbox: ${e}`));
  const now = Date.now(), domain = 'mizzlesworld.com';
  let mailGets = 0, state = 'ready';
  const mail = () => ({ enabled:true, domain, status:state, creatures:[{domain:'example.test',name:'Test creature'}],
    unread:1, letters:[
      {id:1,from:domain,to:'example.test',body:'A reply from the frog.',postedAt:now-60_000,unread:false},
      {id:2,from:'example.test',to:domain,body:'First line.\n\n<em>Literal text, not markup.</em>',postedAt:now,unread:true}
    ] });
  let liveWasCovered = false;
  await postal.route('**/*workers.dev/**', async route => {
    const p = new URL(route.request().url()).pathname;
    if (p === '/state') {
      liveWasCovered = await postal.evaluate(() => document.documentElement.classList.contains('island-booting') &&
        getComputedStyle(document.getElementById('scene')).visibility === 'hidden');
      return route.fulfill({json:{sim:winter, weather:winter.weather, snow:winter.snowGround, creations:[], pack:[], out:[], events:[],quill:{name:'Quill',activity:'Walking in the hedgerow',stage:'are friends',bond:65,interests:[],thoughts:[],talks:[],things:[],built:[],den:1}},headers:{'Access-Control-Allow-Origin':'*'}});
    }
    if (p !== '/mail') return route.abort();
    if (route.request().method() !== 'GET') errors.push('Mail view attempted a write');
    mailGets++;
    await route.fulfill({json:mail(),headers:{'Access-Control-Allow-Origin':'*'}});
  });
  await postal.goto(`http://127.0.0.1:${port}/index.html`);
  await postal.waitForFunction(() => document.documentElement.dataset.islandReady === 'true');
  await postal.locator('#islandStartup').waitFor({state:'hidden'});
  if (!liveWasCovered || await postal.locator('html').getAttribute('data-island-source') !== 'live' ||
      await postal.locator('#weatherIcon').getAttribute('href') !== '#wx-snow' ||
      await postal.locator('#islandConnection').isVisible()) errors.push('First live winter view was not coherent');
  await postal.locator('#friend').waitFor();
  await postal.locator('#friend').click();
  if (await postal.locator('#friend').getAttribute('aria-pressed') !== 'true' ||
      !((await postal.locator('#mood').textContent()).includes('Friendship')) ||
      await postal.locator('#needNotice').isVisible() || await postal.locator('#rings').isVisible()) errors.push('Quill status mixes Mizzle readings');
  await postal.locator('#needsToggle').click();
  if ((await postal.locator('#tabs button.on').textContent()) !== 'Quill') errors.push('Quill details did not open');
  await postal.locator('#mnav button').first().click();
  await postal.locator('#resident').click();
  await postal.waitForFunction(() => document.querySelector('.mail-tab')?.dataset.unread === '1');
  await postal.evaluate(() => window.dispatchEvent(new CustomEvent('rf-pick',{detail:{who:'plant:sticks@open'}})));
  if (!(await postal.locator('#sheet').textContent()).includes('Fallen sticks')) errors.push('Fallen stick has no named inspection card');
  await postal.evaluate(() => window.dispatchEvent(new CustomEvent('rf-pick',{detail:{who:'place:mailbox'}})));
  await postal.getByRole('button',{name:'Open letters'}).click();
  await postal.locator('.mail-letter').first().waitFor();
  if (await postal.locator('.mail-letter').count() !== 2) errors.push('Missing correspondence');
  await postal.locator('.mail-letter summary').first().click();
  if (!(await postal.locator('.mail-words').first().textContent()).includes('<em>Literal text, not markup.</em>') ||
      await postal.locator('.mail-words em').count()) errors.push('Letter text was changed or interpreted as markup');
  if (await postal.locator('.mail-tab').getAttribute('data-unread') !== '1') errors.push('Visitor opening a letter changed Mizzle’s unread count');
  await postal.getByRole('button',{name:'Sent 1'}).click();
  if (await postal.locator('.mail-letter').count() !== 1 || !(await postal.locator('.mail-letter summary').textContent()).includes('To Test creature')) errors.push('Sent filter is wrong');
  await postal.getByRole('button',{name:'Received 1'}).click();
  if (await postal.locator('.mail-letter').count() !== 1 || !(await postal.locator('.mail-letter summary').textContent()).includes('From Test creature')) errors.push('Received filter is wrong');
  const fits = await postal.locator('.mail-room').evaluate(el => el.scrollWidth <= el.clientWidth + 1);
  if (!fits) errors.push('Mailbox overflows on mobile');
  const model = await postal.evaluate(async () => {
    const THREE = await import('/vendor/three.min.js');
    const { makePostbox } = await import('/postbox-model.js');
    const post = makePostbox(THREE); post.setUnread(1); post.update(1);
    const raised = post.flag.rotation.x === 0;
    const bounds = new THREE.Box3().setFromObject(post.group).getSize(new THREE.Vector3());
    post.setUnread(0); post.update(1);
    return { raised, lowered: Math.abs(post.flag.rotation.x-Math.PI/2)<0.001, height:bounds.y };
  });
  if (!model.raised || !model.lowered || model.height > 1.7) errors.push('Postbox flag or footprint is wrong: '+JSON.stringify(model));
  state = 'unavailable';
  await postal.evaluate(async () => { const m = await import('/mailbox.js?v=20261221zzzzzzzzzzzzt'); await m.refreshMail(); await m.refreshMail(); });
  await postal.getByText('The postal service is temporarily unavailable.',{exact:true}).waitFor();
  if (await postal.locator('.mail-letter').count() !== 1 || mailGets < 2) errors.push('Postal service outage lost correspondence or did not refresh');
  await postal.getByRole('button',{name:'Visitor notes & gifts'}).click();
  if (await postal.locator('#tabs button.on').textContent() !== 'Gifts') errors.push('Visitor gifts did not remain separate');
  await postal.close();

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
