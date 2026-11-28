// Install Playwright separately: npm install --no-save --package-lock=false playwright
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {chromium} = require('playwright');
const {setTimeout: delay} = require('node:timers/promises');
const path = require('node:path');

async function main() {
  const root = path.resolve(__dirname,'..');
  const server = spawn(process.env.PYTHON || 'python3', ['model-lab/server.py'], {cwd:root,stdio:'ignore'});
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 40; i++) {
      try { ready = (await fetch('http://127.0.0.1:8765/api/status')).ok; } catch {}
      if (ready) break;
      await delay(250);
    }
    assert.ok(ready,'local service not ready');
    browser = await chromium.launch({headless:true});
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('http://127.0.0.1:8765/');
    await page.locator('[data-section="showcase"].active').waitFor();
    await page.locator('#langEn').click();
    assert.match(await page.locator('#showHeadline').textContent(),/Generative stories/);
    for(let i=0;i<6;i++){
      await page.locator('#showRun').click();
      const output = JSON.parse(await page.locator('#showOutput').textContent());
      assert.ok(Object.keys(output).length>0,'missing walkthrough output');
      if(i===3)assert.equal(output.invalid,'block');
      if(i<5)await page.locator('#showNext').click();
    }
    await page.locator('#langZh').click();
    await page.locator('[data-nav="studio"]').click();
    await page.locator('[data-world-id="neo-tokyo"]').click();
    assert.match(await page.locator('#mLocation').textContent(),/中央档案馆/);
    assert.equal(await page.locator('[data-nav="basketball"]').count(),0);
    await page.locator('[data-nav="models"]').click();
    await page.locator('#modelAction').fill('检查当前场景。');
    await page.locator('#modelGenerate').click();
    await page.locator('#modelReview').waitFor({state:'visible'});
    await page.locator('#modelApply').click();
    assert.match(await page.locator('#modelStatus').textContent(),/已写入/);
    await page.locator('[data-nav="narrative"]').click();
    assert.ok((await page.locator('[data-ns-id]').count())>=2);
    await page.locator('[data-nav="benchmark"]').click();
    await page.locator('#bmFixtures').click();
    assert.match(await page.locator('#bmFixtureResults').textContent(),/11 \/ 11 matched/);
    assert.deepEqual(errors,[],'uncaught browser errors');
    console.log('Browser smoke checks passed (local demo; no real provider or online tiles).');
  } finally {
    if(browser)await browser.close();
    server.kill();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
