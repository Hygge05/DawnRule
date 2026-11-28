const assert = require('node:assert/strict');
const {withBridge} = require('./test-bridge.cjs');
const {chromium} = require('playwright');


async function smoke(origin) {
  let browser;
  try {
    browser = await chromium.launch({headless:true});
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const errors = [];
    const externalRequests = [];
    page.on('request', request => {
      const url = new URL(request.url());
      if (url.protocol.startsWith('http') && url.origin !== origin) externalRequests.push(url.origin);
    });
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(origin);
    assert.equal(await page.locator('html').getAttribute('data-local-bridge'), 'true');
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
    await page.locator('[data-nav="map"]').click();
    assert.equal(await page.locator('#plateauOnline').isDisabled(), true);
    await page.locator('#schematicLabel').waitFor();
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
    assert.deepEqual(externalRequests,[],'local bridge made external requests');
    await require('./browser-integrity.cjs')(browser, origin);
    console.log('Browser smoke checks passed (local demo; no real provider or online tiles).');
  } finally {
    if(browser)await browser.close();

  }
}
withBridge(smoke).catch(e=>{console.error(e);process.exitCode=1;});
