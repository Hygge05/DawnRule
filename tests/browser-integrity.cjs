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

    const download=b.waitForEvent('download');
    await b.locator('#nsBackup').click();
    const path=await (await download).path();
    assert.equal(await require('node:fs/promises').readFile(path,'utf8'),bad);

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
    // Editable forms and audit text must follow the originating world, not the active tab.
    const drafts=await ctx.newPage();await drafts.goto(origin);
    const nav=async id=>drafts.locator('[data-nav="'+id+'"]').click();
    const switchWorld=async id=>{await nav('studio');await drafts.locator('[data-world-id="'+id+'"]').click();};
    const value=async id=>drafts.locator('#'+id).inputValue();
    const fill=async (id,v)=>drafts.locator('#'+id).fill(v);
    await nav('characters');
    const character=await drafts.locator('#csPerson option').nth(1).getAttribute('value');
    await drafts.locator('#csPerson').selectOption(character);
    await fill('csTraits','H-profile');await fill('csGoal','H-goal');
    await fill('csFact','H-private');await fill('csEdgeLabel','H-edge');
    await fill('csActivity','H-schedule');
    await drafts.locator('#csVisibility').selectOption('public');
    await nav('consistency');await fill('clRaw','H-check');
    await nav('narrative');await fill('nsLabel','H-node');
    await nav('models');await fill('modelAction','H-action');
    await drafts.locator('#modelGenerate').click();
    await drafts.locator('#modelReview').waitFor({state:'visible'});
    await drafts.evaluate(()=>modelLog('H-audit'));
    await nav('studio');await drafts.locator('#studioNew').click();
    await fill('studioTitle','H-editor');
    await switchWorld('neo-tokyo');
    assert.equal(await drafts.locator('#studioEditor').isHidden(),true);
    assert.equal(await value('studioJSON'),'');
    await nav('characters');
    for(const id of ['csFact','csEdgeLabel','csActivity','csTraits','csGoal'])assert.equal(await value(id),'',id);
    assert.equal(await value('csVisibility'),'private');
    assert.equal(await value('csPerson'),'岑遥');
    await fill('csFact','N-private');
    await nav('consistency');assert.equal(await value('clRaw'),'');await fill('clRaw','N-check');
    await nav('narrative');assert.equal(await value('nsLabel'),'');
    await nav('models');assert.equal(await value('modelAction'),'');
    assert.equal(await drafts.locator('#modelAudit').textContent(),'');
    assert.equal(await drafts.locator('#modelConsistency').textContent(),'');
    assert.equal(await drafts.locator('#modelNarrative').textContent(),'');
    assert.equal(await drafts.locator('#modelReview').isHidden(),true);
    await fill('modelAction','N-action');await drafts.evaluate(()=>modelLog('N-audit'));
    await switchWorld('hibiya');
    assert.equal(await drafts.locator('#studioEditor').isVisible(),true);
    assert.equal(await value('studioTitle'),'H-editor');
    await nav('characters');assert.equal(await value('csPerson'),character);
    for(const [id,expected] of Object.entries({csTraits:'H-profile',csGoal:'H-goal',csFact:'H-private',csEdgeLabel:'H-edge',csActivity:'H-schedule',csVisibility:'public'}))assert.equal(await value(id),expected,id);
    await nav('consistency');assert.equal(await value('clRaw'),'H-check');
    await nav('narrative');assert.equal(await value('nsLabel'),'H-node');
    await nav('models');assert.equal(await value('modelAction'),'H-action');
    assert.match(await drafts.locator('#modelAudit').textContent(),/H-audit/);
    assert.doesNotMatch(await drafts.locator('#modelAudit').textContent(),/N-audit/);
    assert.match(await drafts.locator('#modelConsistency').textContent(),/^PASS/);
    assert.equal(await drafts.locator('#modelReview').isHidden(),true);
    await switchWorld('neo-tokyo');await nav('characters');assert.equal(await value('csFact'),'N-private');
    await nav('consistency');assert.equal(await value('clRaw'),'N-check');
    await nav('models');assert.equal(await value('modelAction'),'N-action');
    assert.match(await drafts.locator('#modelAudit').textContent(),/N-audit/);
    assert.doesNotMatch(await drafts.locator('#modelAudit').textContent(),/H-audit/);
    await drafts.close();
    console.log('Workspace draft, audit, review and character selection isolation passed.');
    // A real save produced by the 2.1 page at 2690fbe1 after a 15 minute advance.
    await b.evaluate(raw=>localStorage.setItem(packStorageKey(),raw),JSON.stringify(require('./fixtures/legacy-2.1.json')));
    await b.locator('[data-action="loadLocal"]').first().click();
    assert.equal(await b.evaluate(()=>state.world.time),'16:35');
    assert.equal(await b.evaluate(()=>nsTree().head),null,'legacy saves have no confirmed parent');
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

    // Reload restores the real Storage methods. An unavailable read must never become an empty record.
    await b.reload();
    const protectedRaw=await b.evaluate(()=>localStorage.getItem(nsKey()));
    await b.addInitScript(()=>{
      const original=Storage.prototype.getItem;
      Storage.prototype.getItem=function(k){
        if(k.startsWith('hibiya-narrative-'))throw Error('read unavailable');
        return original.call(this,k);
      };
      window.readOriginal=k=>original.call(localStorage,k);
    });
    await b.reload();await record(b,'read failure');
    assert.match(await b.locator('#nsStatus').textContent(),/read unavailable/);
    assert.equal(await b.evaluate(()=>window.readOriginal(nsKey())),protectedRaw);
    const budget=await b.evaluate(()=>{
      const p=studioDraft(NEO_PACK);p.todos=[];
      p.characters=Array.from({length:20},(_,i)=>({...p.characters[0],name:'NPC'+i,note:'界'.repeat(1200)}));
      const world=packValidate(p);packs.set(world.id,world);packActivate(world.id);
      const hidden=csRemember(state,'NPC1','private-fact-marker','private');
      const prompt=modelPrompt('行动',state);
      const alt=modelPrompt('行动',state,true);
      const fixed=bmFixtures();
      $('#bmAction').value='private action';bmPrepare();
      const fixture=clFixture(state);bmEvaluate(fixture,fixture);
      const report=JSON.stringify(bmReport());
      if(report.includes('private action')||report.includes(hidden.text)||report.includes('promptA'))throw Error('Private export');
      for(let i=1;i<80;i++)csRemember(state,'NPC1','fixture '+i,'private',world);
      if(bmFixtures().length!==11)throw Error('Fixture count depends on private memories');
      return {lengths:[prompt,alt].map(text=>[text.length,new TextEncoder().encode(JSON.stringify({prompt:text})).length]),
        privateInPrompt:prompt.includes(hidden.text)||alt.includes(hidden.text),fixtures:fixed.filter(x=>x.match).length};
    });
    assert.ok(budget.lengths.every(([chars,bytes])=>chars<=60000&&bytes<=245000));
    assert.equal(budget.privateInPrompt,false);assert.equal(budget.fixtures,11);
    const [left,right]=await Promise.all([ctx.newPage(),ctx.newPage()]);
    await Promise.all([left.goto(origin),right.goto(origin)]);
    await left.locator('[data-action="saveLocal"]').first().click();
    await left.waitForFunction(()=>state.logs[0].tag==='SAVE');
    const save=await left.evaluate(()=>localStorage.getItem(packStorageKey()));
    await right.locator('[data-action="saveLocal"]').first().click();
    await right.waitForFunction(()=>state.logs[0].text.includes('其他标签页'));
    assert.equal(await right.evaluate(()=>localStorage.getItem(packStorageKey())),save);
    for(const [page,id] of [[left,'world-a'],[right,'world-b']]){
      await page.locator('[data-nav="studio"]').click();await page.locator('#studioNew').click();
      const input=page.locator('#studioJSON'),draft=JSON.parse(await input.inputValue());
      draft.id=id;await input.fill(JSON.stringify(draft));await page.locator('#studioCreate').click();
    }
    await right.waitForFunction(()=>document.querySelector('#studioStatus').textContent.includes('其他标签页'));
    assert.deepEqual(await right.evaluate(()=>JSON.parse(localStorage.getItem(PACK_STORE)).map(p=>p.id)),['world-a']);
    // Exercise a delayed bridge response without connecting to any provider.
    const delayed=await ctx.newPage();await delayed.goto(origin);
    await delayed.route('**/api/status',r=>r.fulfill({json:{token:'fixture',configured:{openai:true}}}));
    await delayed.locator('[data-nav="models"]').click();
    await delayed.locator('#modelProvider').selectOption('openai');
    await delayed.waitForFunction(()=>!document.querySelector('#modelGenerate').disabled);
    await delayed.locator('#modelId').fill('fixture');
    const raw=await delayed.evaluate(()=>modelFixture('fixture',state));
    for(const scenario of ['edit','state','cancel']){
      let receive;
      const incoming=new Promise(resolve=>{receive=resolve;});
      await delayed.route('**/api/generate',r=>receive(r));
      await delayed.locator('#modelAction').fill('original');
      await delayed.locator('#modelGenerate').click();
      let timer;
      const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Bridge request missing")),5000);});
      const request=await Promise.race([incoming,timeout]).finally(()=>clearTimeout(timer));
      if(scenario==='edit')await delayed.locator('#modelAction').fill('revision');
      if(scenario==='state')await delayed.evaluate(()=>runAction('time15'));
      if(scenario==='cancel')await delayed.locator('#modelCancel').click();
      await request.fulfill({json:{text:raw}}).catch(e=>{if(scenario!=='cancel')throw e;});
      await delayed.waitForFunction(()=>!modelBusy);
      assert.equal(await delayed.evaluate(()=>modelPending),null,scenario);
      await delayed.unroute('**/api/generate');
    }
    // Track mutations to the hidden route list while advancing the world clock.
    await delayed.locator('[data-nav="stage"]').click();
    const mutations=await delayed.evaluate(async()=>{
      const observer=new MutationObserver(()=>{});
      observer.observe(document.querySelector('#routeList'),{subtree:true,childList:true});
      runAction('time15');const count=observer.takeRecords().length;observer.disconnect();return count;
    });
    assert.equal(mutations,0);
    await delayed.locator('[data-nav="map"]').click();
    assert.ok(await delayed.locator('#routeList [data-pin]').count()>0);
    for(const id of ['hibiya','neo-tokyo','world-a']){
      await delayed.locator('[data-nav="studio"]').click();
      if(await delayed.evaluate(()=>activePackId)!==id)await delayed.locator('[data-world-id="'+id+'"]').click();
      await delayed.locator('[data-nav="world"]').click();
      await delayed.locator('[data-action="sunsetJump"]').click();
      const scene=await delayed.evaluate(()=>state.world.scene);
      assert.equal(scene.includes('校园'),id==='hibiya');
    }
    console.log('Browser integrity checks passed: concurrent tabs, damaged history, atomic load, drafts, capacity and world isolation.');
  } finally { await ctx.close(); }
};
