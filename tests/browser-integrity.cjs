const assert = require('node:assert/strict');

module.exports = async function integrity(browser, origin) {
  const ctx = await browser.newContext();
  try {
    const [a,b] = await Promise.all([ctx.newPage(),ctx.newPage()]);
    await Promise.all([a.goto(origin),b.goto(origin)]);
    async function record(page,label) {
      await page.locator('[data-nav="narrative"]').click();
      await page.locator('#nsLabel').fill(label);
      await page.locator('#nsCapture').click();
    }
    await record(a,'A');
    await a.waitForFunction(()=>document.querySelector('#nsStatus').textContent.includes('已保存'));
    await record(b,'B');
    await b.waitForFunction(()=>document.querySelector('#nsStatus').textContent.includes('其他标签页'));
    await b.reload();
    assert.deepEqual(await b.evaluate(()=>nsTree().nodes.map(n=>n.label)),['初始检查点','A']);
    const bad = await b.evaluate(()=>{
      const t=JSON.parse(localStorage.getItem(nsKey()));t.nodes[1].snapshot.packId='wrong';
      localStorage.setItem(nsKey(),JSON.stringify(t));return JSON.stringify(t);
    });
    await b.reload();await record(b,'C');
    assert.equal(await b.evaluate(()=>localStorage.getItem(nsKey())),bad);
    assert.match(await b.locator('#nsStatus').textContent(),/原始数据/);

    const before=await a.evaluate(()=>JSON.stringify(state));
    for(const field of ['location','people','choices','match']){
      await a.evaluate(field=>{
        const s=structuredClone(state);
        if(field==='location')delete s.world.location;
        if(field==='people')s.relationships[0]=s.relationships[1];
        if(field==='choices')s.choices[0].key='plain "<text>"';
        if(field==='match')s.history=[{}];
        localStorage.setItem(packStorageKey(),JSON.stringify(s));
      },field);
      await a.locator('[data-action="loadLocal"]').first().click();
      assert.equal(await a.evaluate(()=>JSON.stringify(state)),before,field);
    }
    await a.evaluate(()=>{const t=nsTree();while(t.nodes.length<39)nsAppend(t,state,'capacity');});
    await a.locator('[data-nav="models"]').click();
    const generate=async text=>{
      await a.locator('#modelAction').fill(text);await a.locator('#modelGenerate').click();
      await a.locator('#modelReview').waitFor({state:'visible'});
    };
    await generate('draft');await a.locator('#modelAction').fill('edited');
    assert.equal(await a.locator('#modelReview').isHidden(),true);
    await generate('39');await a.locator('#modelApply').click();
    assert.equal(await a.evaluate(()=>nsTree().nodes.length),40);
    await generate('40');
    const full=await a.evaluate(()=>JSON.stringify(state));
    await a.locator('#modelApply').click();
    assert.equal(await a.evaluate(()=>JSON.stringify(state)),full);
    assert.equal(await a.locator('#modelReview').isVisible(),true);
    await a.locator('[data-nav="benchmark"]').click();
    await a.locator('#bmAction').fill('private draft');await a.locator('#bmPrepare').click();
    await a.locator('[data-nav="studio"]').click();await a.locator('[data-world-id="neo-tokyo"]').click();
    await a.locator('[data-nav="benchmark"]').click();
    assert.equal(await a.locator('#bmPromptA').inputValue(),'');
    assert.equal(await a.locator('#bmAction').inputValue(),'');
    await a.locator('[data-nav="studio"]').click();await a.locator('[data-world-id="hibiya"]').click();
    await a.locator('[data-nav="benchmark"]').click();
    assert.equal(await a.locator('#bmAction').inputValue(),'private draft');
    // A real save produced by the 2.1 page at 2690fbe1 after a 15 minute advance.
    await b.evaluate(raw=>localStorage.setItem(packStorageKey(),raw),JSON.stringify(require('./fixtures/legacy-2.1.json')));
    await b.locator('[data-action="loadLocal"]').first().click();
    assert.equal(await b.evaluate(()=>state.world.time),'16:35');
    await b.evaluate(()=>localStorage.removeItem(nsKey()));
    await b.reload();
    await b.locator('[data-nav="narrative"]').click();
    await record(b,'early');
    await b.waitForFunction(()=>document.querySelector('#nsStatus').textContent.includes('已保存'));
    await b.locator('[data-action="saveLocal"]').first().click();
    await b.waitForFunction(()=>JSON.parse(localStorage.getItem(packStorageKey())).narrativeParent?.id==='n2');
    await record(b,'later');
    await b.locator('[data-action="loadLocal"]').first().click();
    await record(b,'resume');
    assert.equal(await b.evaluate(()=>nsTree().nodes.at(-1).parent),'n2');

    await b.evaluate(()=>{
      Storage.prototype.setItem=function(){throw new DOMException('Storage full','QuotaExceededError');};
    });
    await b.locator('[data-nav="models"]').click();
    await b.locator('#modelAction').fill('quota');await b.locator('#modelGenerate').click();
    const previous=await b.evaluate(()=>nsTree().nodes.length);
    await b.locator('#modelApply').click();
    await b.waitForFunction(()=>document.querySelector('#modelStatus').textContent.includes('仅当前会话'));
    assert.equal(await b.evaluate(()=>nsTree().nodes.length),previous+1);

    const budget=await b.evaluate(()=>{
      const p=studioDraft(NEO_PACK);p.todos=[];
      p.characters=Array.from({length:20},(_,i)=>({...p.characters[0],name:'NPC'+i,note:'界'.repeat(1200)}));
      const world=packValidate(p);packs.set(world.id,world);packActivate(world.id);
      const hidden=csRemember(state,'NPC1','private-fact-marker','private');
      const prompt=modelPrompt('行动',state);
      const alt=modelPrompt('行动',state,true);
      const fixed=bmFixtures();
      return {lengths:[prompt,alt].map(text=>[text.length,new TextEncoder().encode(JSON.stringify({prompt:text})).length]),
        privateInPrompt:prompt.includes(hidden.text)||alt.includes(hidden.text),fixtures:fixed.filter(x=>x.match).length};
    });
    assert.ok(budget.lengths.every(([chars,bytes])=>chars<=60000&&bytes<=245000));
    assert.equal(budget.privateInPrompt,false);assert.equal(budget.fixtures,11);
    console.log('Browser integrity checks passed: concurrent tabs, damaged history, atomic load, drafts, capacity and world isolation.');
  } finally { await ctx.close(); }
};
