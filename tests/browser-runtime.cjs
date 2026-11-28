const assert = require('node:assert/strict');
const http = require('node:http');
const {once} = require('node:events');
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('playwright');

const prefix = '/Hibiya-Floating-Panel/';
const root = path.join(__dirname,'..');
const live = process.argv.includes('--live-map');
const mime = {html:'text/html', css:'text/css', js:'text/javascript'};

async function keyboard(page) {
  const orb = page.locator('#orb');
  const dialog = page.getByRole('dialog', {name: /.+/});
  await orb.focus();
  await page.keyboard.press('q');
  await dialog.waitFor({timeout:3000});
  assert.equal(await orb.getAttribute('aria-expanded'), 'true');
  const inside = () => dialog.evaluate(el => el.contains(document.activeElement));
  assert.ok(await inside(), 'focus on opening');
  const count = await dialog.locator('button:visible, a[href]:visible').count();
  for (const direction of ['Tab','Shift+Tab']) {
    for (let i=0; i<=count; ++i) {
      await page.keyboard.press(direction);
      assert.ok(await inside(), 'focus escaped on ' + direction);
    }
  }
  await page.keyboard.press('Escape');
  assert.equal(await orb.getAttribute('aria-expanded'), 'false');
  assert.ok(await orb.evaluate(el=>el===document.activeElement));
  await orb.click();
  await page.keyboard.press('q');
  assert.equal(await orb.getAttribute('aria-expanded'), 'false');
}

async function main() {
  // Serve only the project's public scripts, styles and index at a Pages-like subpath.
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    let file = url.pathname.slice(prefix.length);
    if (file === 'preview-v2/') file += 'index.html';
    if (!url.pathname.startsWith(prefix) || !/^(preview-v2|engine)\/[\w-]+\.(html|js|css)$/.test(file)) {
      response.writeHead(404).end(); return;
    }
    try {
      const bytes = await fs.readFile(path.join(root,file));
      response.writeHead(200, {'Content-Type':mime[file.split('.').pop()]+'; charset=utf-8'}).end(bytes);
    } catch { response.writeHead(404).end(); }
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  const origin = 'http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror',e=>errors.push(e.message));
    if (!live) await page.route(/^https:\/\//, route => route.abort('internetdisconnected'));
    await page.goto(origin+prefix+'preview-v2/');
    await page.locator('[data-nav="map"]').click();
    if (live) {
      const failures = [];
      page.on('requestfailed',r=>failures.push([new URL(r.url()).hostname,r.failure()?.errorText]));
      try {
        await page.waitForFunction(()=>atlasLoaded || atlasFailed,null,{timeout:90000});
        assert.equal(await page.evaluate(()=>atlasLoaded),true,'No building tile loaded');
        const initial = await page.evaluateHandle(()=>atlasViewer);
        await page.locator('[data-nav="stage"]').click();
        assert.ok(await initial.evaluate(v=>v.isDestroyed() || !v.useDefaultRenderLoop));
        await page.locator('[data-nav="map"]').click();
        await page.waitForFunction(()=>atlasViewer && atlasViewer.useDefaultRenderLoop);
        const restored = await page.evaluateHandle(()=>atlasViewer);
        await page.locator('#plateauOffline').click();
        assert.ok(await restored.evaluate(v=>v.isDestroyed()));
        await page.locator('#plateauRetry').click();
        await page.waitForFunction(()=>atlasLoaded && atlasViewer,null,{timeout:90000});
        const retry = await page.evaluateHandle(()=>atlasViewer);
        await page.locator('[data-nav="studio"]').click();
        await page.locator('[data-world-id="neo-tokyo"]').click();
        assert.ok(await retry.evaluate(v=>v.isDestroyed()));
        console.log('Live PLATEAU tile loaded; Viewer pause, return, disposal, retry and world switch passed.');
      } catch (error) {
        console.error('Map status:',await page.locator('#plateauStatus').textContent(),failures.slice(0,5));
        throw error;
      }
    } else {
      await page.locator('#schematicLabel').waitFor();
      assert.equal(await page.locator('#plateauOffline').getAttribute('aria-pressed'),'true');
      await page.locator('#plateauRetry').click();
      await page.locator('#schematicLabel').waitFor();
      // A harmless script with different bytes must also fail the public SRI check.
      let mismatchedRequests = 0;
      await page.route(/\/Cesium\.js$/, route=>{
        ++mismatchedRequests;
        return route.fulfill({contentType:'application/javascript',
        headers:{'access-control-allow-origin':'*'},body:'window.unverifiedCesiumLoaded=true;'});
      });
      await page.locator('#plateauRetry').click();
      await page.locator('#schematicLabel').waitFor();
      assert.equal(mismatchedRequests,1);
      assert.equal(await page.evaluate(()=>window.unverifiedCesiumLoaded),undefined);
      assert.match(await page.locator('#plateauCesiumCSS').getAttribute('integrity'), /^sha384-/);
      await page.locator('[data-nav="stage"]').click();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'390px page overflow');
      await keyboard(page);
      await page.setViewportSize({width:1440,height:900});
      await keyboard(page);
      console.log('Public subpath, network failure, SRI refusal, 390px layout and keyboard checks passed.');
    }
    assert.deepEqual(errors,[]);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
