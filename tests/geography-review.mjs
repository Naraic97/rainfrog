// Render real geographical scenery from the branch without contacting the live Worker.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve(new URL('../docs/', import.meta.url).pathname);
const review = await readFile(new URL('./geography-review.html', import.meta.url));
const mime = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml' };
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/review.html') { res.writeHead(200, {'Content-Type':'text/html'}); res.end(review); return; }
  const file = resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(root + sep)) { res.writeHead(404); res.end(); return; }
  try { const data = await readFile(file); res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'}); res.end(data); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser = await chromium.launch({args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
try {
  await mkdir('geography-review',{recursive:true});
  const errors = [];
  for (const [width,height] of [[1100,780],[390,844]]) {
    const page=await browser.newPage({viewport:{width,height}});
    page.on('pageerror', e=>errors.push(String(e)));
    page.on('console', m=>{ if(m.type()==='error' && !m.text().includes('favicon.ico')) errors.push(m.text()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/review.html`);
    await page.waitForFunction(()=>window.done, null,{timeout:60000});
    const views = [['mountain',0,0,.85],['path',0,0,.85],['path_low',0,0,.85],['path_mid',0,0,.85],['path_follow',0,0,.85],['summit',0,0,.85],['falls',0,0,.85],['falls_side',0,0,.85],['coast',0,0,.85],['cove_west',0,0,.85,'high'],['cove_west',0,0,.85,'low'],['cove_north',0,0,.85,'high'],['cove_north',0,0,.85,'low'],['marsh',0,0,.85],['path',.16,.25,.85],['falls',.16,.25,.85],['marsh',0,0,.2]];
    for(const args of views){
      const metrics = await page.evaluate(args=>window.renderView(...args),args);
      if(metrics.triangles < 100 || metrics.calls < 2) throw new Error('Scene not rendered: '+JSON.stringify({args,metrics}));
      console.log(JSON.stringify({width,args,triangles:metrics.triangles,calls:metrics.calls}));
      await page.screenshot({path:`geography-review/${width}-${args.join('-')}.png`});
    }
    await page.close();
  }
  if(errors.length) throw new Error(errors.join('\n'));
} finally { await browser.close(); server.close(); }
