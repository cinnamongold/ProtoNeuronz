import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import assert from 'node:assert/strict';
const root=resolve(new URL('..',import.meta.url).pathname),types={'.html':'text/html','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.js':'text/javascript','.mjs':'text/javascript'};
const server=createServer(async(req,res)=>{try{const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'));if(!path.startsWith(root+'/'))throw Error('bad path');const data=await readFile(path);res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  const ctx=await browser.newContext({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500}),page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))external.push(r.url());});
  await page.goto(url);await page.locator('#send:enabled').waitFor({timeout:30000});
  await page.waitForFunction(()=>document.querySelector("#cellId").options.length===160);await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))));await page.screenshot({path:"pnz-"+viewport.width+".png"});
  async function ask(text){const n=await page.locator('#messages .organism').count();await page.locator('#text').fill(text);await page.locator('#send').click();await page.waitForFunction(n=>document.querySelectorAll('#messages .organism').length>n,n,{timeout:15000});await page.locator('#send:enabled').waitFor();return page.locator('#messages .organism').last().innerText();}
  await ask('Nia collects postcards. Nia collects fossils.')
  assert.match(await ask('I collect fossils'),/Do you also collect postcards/)
  assert.match(await ask('no'),/don.t collect postcards/)
  assert.match(await ask('What do we have in common?'),/both collect fossils/)
  assert.equal(await page.getByRole('button',{name:'Teach a reply'}).count(),0)
  await ask('When I say comet, jump then spin.')
  await ask('Comet')
  await page.locator('.motionReplay img').waitFor()
  await page.locator('.motionReplay:enabled').waitFor()
  await page.locator('.motionReplay').click()
  await ask('When I say “sunrise” do a back flip and start smiling')
  await ask('Sunrise')
  await page.locator('.motionReplay svg[aria-label="smile"]').waitFor()
  assert.match(await ask('How are you feeling?'),/happy/)
  await ask('Cloud mode nod')
  await page.getByText('I meant that as a command',{exact:true}).click()
  await page.getByText('Learned as a request',{exact:true}).waitFor()
  assert.match(await ask('Cloud mode spin'),/spin/)
  await page.getByText('I was only mentioning it',{exact:true}).click()
  await page.getByText('Learned as a mention',{exact:true}).waitFor()
  const reply=await ask('hello there');assert.ok(reply.length>0&&!reply.includes('Enable local language'));assert.ok((await ask('sum of 2,3,4')).includes('9'));await ask('a zorb is a glimmer');await ask('a glimmer is a widget');assert.ok((await ask('is a zorb a widget?')).includes('yes'));
  await ask('If someone carries a pass and works in a laboratory, then they can enter that laboratory.')
  await ask('West wing is a laboratory.')
  await ask('Inez carries a pass and works in the west wing.')
  assert.match(await ask('Why can Inez enter the west wing?'),/Inez can enter west wing/)
  assert.match(await ask('What if Inez does not carry a pass, can she enter the west wing?'),/Unresolved · Inez can enter west wing/)
  await ask('1 crate = 12 boxes');await ask('1 box = 5 apples');assert.match(await ask('3 crates to apples'),/180/);await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))));await page.screenshot({path:'pnz-chat-'+viewport.width+'.png'});await page.click('#mapButton');await page.locator('#cellRole').getByText(/Input neuron/).waitFor()
  assert.match(await page.innerText('#mapScale'),/160 neurons · 100%/)
  await page.click('#zoomIn')
  assert.match(await page.innerText('#mapScale'),/150%/)
  await page.click('#zoomFit')
  assert.match(await page.innerText('#mapScale'),/100%/)
  assert.equal(await page.locator('#cellId option').count(),160)
  const firstDescription=await page.innerText('#purpose')
  assert.match(firstDescription,/strongest link/)
  await page.click('#nextCell')
  await page.waitForFunction(s=>document.getElementById('purpose').textContent!==s,firstDescription)
  assert.equal(await page.inputValue('#cellId'),'1')
  await page.locator('#mapInfo summary').last().click()
  await page.locator('#evidence').getByText(/12 boxes/).waitFor();await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))));await page.screenshot({path:'pnz-map-'+viewport.width+'.png'});await page.click('#mapButton');await page.click('#libraryButton');await page.fill('#filterMemory','crate');assert.ok((await page.innerText('#records')).includes('crate'));await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))));await page.screenshot({path:'pnz-memory-'+viewport.width+'.png'});await page.click('#memoryDialog [data-close]');
  await page.click('#openSettings')
  assert.ok(await page.isVisible('#settingsDialog'))
  assert.ok(!await page.isVisible('#labDialog'))
  await page.waitForFunction(()=>document.querySelector('#settingsDialog').getAnimations().length===0)
  await page.locator('#log').scrollIntoViewIfNeeded();await page.screenshot({path:'pnz-log-'+viewport.width+'.png'})
  for(const full of [false,true]){
   if(full){
    await page.check('#include')
    page.once('dialog',d=>d.accept())
   }
   const downloaded=page.waitForEvent('download')
   await page.click('#log')
   const log=JSON.parse(await readFile(await (await downloaded).path(),'utf8'))
   assert.ok(log.diagnostics.retainedTurns>=8)
   const turn=log.events.filter(x=>x.event==='turn_trace').at(-1)
   if(full){assert.match(turn.privateData.reply,/180/);assert.equal(turn.privateData.input,'3 crates to apples')}
   else assert.doesNotMatch(JSON.stringify(log),/zorb|apples|privateData/i)
   assert.equal(await page.isChecked('#include'),false)
  }
  await page.click('#openLab')
  assert.ok(await page.isVisible('#labDialog'))
  await page.click('#labDialog [data-close]')
  await page.click('#settingsDialog [data-close]')
  await page.waitForFunction(()=>document.getElementById('storage').textContent.includes('saved locally'),null,{timeout:20000});
  await page.reload();await page.locator('#send:enabled').waitFor({timeout:30000});assert.ok((await ask('is a zorb a widget?')).includes('yes'));assert.match(await ask('4 crates to apples'),/240/);assert.equal(external.length,0);assert.deepEqual(errors,[]);await ctx.close();console.log('browser smoke passed',viewport);
 }
 const host=await browser.newPage({viewport:{width:1440,height:1000}})
 await host.goto(url)
 await host.evaluate(()=>{
  const pane=document.createElement('iframe')
  pane.src=location.href
  pane.style.cssText='position:fixed;top:40px;left:30px;border:0;width:390px;height:550px;z-index:9999'
  document.body.append(pane)
 })
 const pane=host.frameLocator('iframe')
 await pane.locator('#send:enabled').waitFor()
 for(const [width,height] of [[390,550],[256,430],[720,210],[300,180],[1024,720]]){
  await host.locator('iframe').evaluate((frame,[w,h])=>{
   frame.style.width=w+'px'
   frame.style.height=h+'px'
  },[width,height])
  await pane.locator('#form').evaluate(form=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
  for(const selector of ['#openSettings','#text','#send']){
   const box=await pane.locator(selector).evaluate(el=>{
    const r=el.getBoundingClientRect()
    return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}
   })
   assert.ok(box.left>=0&&box.right<=width+1&&box.top>=0&&box.bottom<=height+1,JSON.stringify({selector,width,height,box}))
  }
  await pane.locator('#openSettings').click()
  await pane.locator('#openLab').scrollIntoViewIfNeeded()
  await pane.locator('#settingsDialog [data-close]').click()
 }
 await host.close()
 console.log('Resizable embedded viewport passed at five sizes')
 const filename=resolve(root,'ProtoNeuronz-0.8.14.html')
 execFileSync(process.execPath,['scripts/portable.mjs',filename],{cwd:root})
 const local=await browser.newPage()
 await local.goto(pathToFileURL(filename).href)
 await local.waitForFunction(()=>document.querySelector('#cellId').options.length===160)
 await local.fill('#text','whats 12 times 9')
 await local.click('#send')
 await local.locator('#messages .organism').filter({hasText:'108'}).waitFor()
 await local.click('#more')
 await local.click('#fastOpen')
 await local.click('#fastRun')
 await local.waitForFunction(()=>document.querySelector('#fastStatus').textContent==='Complete')
 assert.match(await local.innerText('#fastControl'),/36/)
 await local.screenshot({path:'pnz-learning.png'})
 await local.locator("#fastSheet [data-close]").click()
 await local.fill("#text","whats up")
 await local.click("#send")
 await local.locator("#messages .organism.correctable").last().dblclick()
 await local.fill("#replacement","test correction")
 await local.click("#lockReply")
 await local.locator("#messages .locked").filter({hasText:"test correction"}).waitFor()
 await local.click('#more')
 await local.click('#seedOpen')
 await local.fill('#seedExamples','pavo => ober, domi?\n\npavo => hera, luna?')
 await local.click('#seedSubmit')
 await local.locator('#seedInfo').filter({hasText:'2 learned'}).waitFor()
 await local.click('#seedSheet [data-close]')
 await local.fill('#text','pavo')
 await local.click('#send')
 await local.locator('#messages .organism').filter({hasText:'Context guess'}).waitFor()
 await local.close()
 console.log('Portable build opened locally and computed 108')
}finally{await browser?.close();await new Promise(r=>server.close(r));}
