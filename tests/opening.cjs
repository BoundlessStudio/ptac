// Test a first visit without using the debugging hook, through its actual
// controls. Run as part of the browser suite and again against production.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const base=process.env.SITE_URL||pathToFileURL(resolve('index.html')).href
const live=/^https:/.test(base)
const run=async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const context=await browser.newContext({viewport:{width:1560,height:936},acceptDownloads:true,offline:base.startsWith('file:')})
 const page=await context.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))errors.push(r.url())})
 const act=k=>page.locator('[data-act="'+k+'"]').last()
 const click=k=>act(k).click()
 const wait=sel=>page.locator(sel).first().waitFor()
 const sel=selector=>page.locator(selector).first()
 const key=k=>page.keyboard.press(k)
 const raw=i=>page.evaluate(i=>localStorage.getItem('pwt-story-v2-'+i),i)
 const save=async i=>JSON.parse(await raw(i))
 const title=async()=>{await page.locator('#boot.gone').waitFor({state:'attached'});await wait('.opening-menu');await page.waitForTimeout(480)}
 const dir='.work/opening/'+(live?'live':'suite')
 fs.mkdirSync(dir,{recursive:true})
 const shot=async(name,delay=500)=>{
  await page.waitForTimeout(delay)
  await page.screenshot({path:dir+'/'+name+'.png'})
 }
 page.setDefaultTimeout(20000)
 try{
  await page.addInitScript(()=>{
   window.bootLog=[]
   const observe=new MutationObserver(()=>{
    const progress=document.querySelector('#loadbar')
    if(progress){
     const value=Number(progress.getAttribute('aria-valuenow'))
     if(window.bootLog.at(-1)!==value)window.bootLog.push(value)
    }
   })
   observe.observe(document,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-valuenow']})
  })
  await page.goto(base,{waitUntil:'domcontentloaded'})
  await title()
  assert.equal(await page.evaluate(()=>typeof window.game),'undefined')
  assert.equal(await raw(1),null)
  const progress=await page.evaluate(()=>window.bootLog)
  assert.ok(progress.length>2&&progress[0]===0&&progress.at(-1)===100&&progress.every((v,i)=>!i||v>=progress[i-1]),'Progress '+progress)
  await shot('title')
  assert.equal(await page.locator('.title-choice').count(),1)
  await click('settings');await wait('.settings-grid')
  await click('switch:reduced');await click('back')
  await click('firstGame');await click('beginJourney')
  await wait('.prologue-0.manual')
  await key('ArrowRight');await wait('.prologue-1')
  await key('ArrowLeft');await wait('.prologue-0')
  await click('storyPage:3');await wait('.prologue-3')
  await click('storyPrev');await wait('.prologue-2')
  await key('Escape');await title()
  assert.equal(await raw(1),null)
  await click('settings');await click('switch:reduced');await key('Escape');await title()
  await click('titleSound');await page.locator('[aria-label="Mute sound"]').waitFor()
  await key('Enter');await wait('.trainer-start');await key('Enter');await wait('.prologue-0')
  await click('storyPause')
  assert.equal(await sel('.prologue').getAttribute('class'),'prologue prologue-0 manual')
  await shot('kingdoms')
  await click('storyPause')
  console.log('Real loading progress, main menu, sound, manual story navigation, keyboard and cancel passed',progress)
  for(const [i,label] of ['kingdoms','boat','bridge','courier'].entries()){
   if(!i)continue
   await wait('.prologue-'+i)
   await shot(label,2760)
   assert.equal(await raw(1),null)
  }
  await wait('.lesson-guide');await shot('lesson')
  const fresh=await save(1)
  assert.equal(fresh.ctx.opening,true)
  assert.equal(fresh.b.lesson,0)
  assert.equal(fresh.resume.ctx.main,0)
  const {riverSteps}=await import('../src/lesson.js')
  console.log('Automatic story handed off to the River lesson without clicks')
  for(const [i,[id,skill]] of riverSteps.entries()){
   await wait('.lesson-guide')
   const file=await save(1)
   assert.equal(file.b.lesson,i)
   assert.equal(file.b.units.find(u=>u.uid===file.b.cur).id,id)
   assert.ok((await act('lessonAim').innerText()).includes(skill))
   if(i===0){
    await key(' ');await key('3')
    await key('Enter');await wait('.aim-panel')
    await key('Escape');await wait('.lesson-guide')
    await page.setViewportSize({width:390,height:844})
    await shot('mobile')
   }
   if(i===1){
    await page.reload();await title()
    await shot('continue')
    assert.ok((await act('continueSlot:1').innerText()).includes('2/5'))
    await click('continueSlot:1');await wait('.lesson-guide')
    assert.deepEqual((await save(1)).b,file.b)
   }
   if(i===2){
    await click('menu');await click('returnTitle');await title()
    await click('saveMenu')
    await click('continueSlot:1');await wait('.lesson-guide')
    await page.setViewportSize({width:844,height:390})
   }
   if(i===3)await page.setViewportSize({width:320,height:568})
   if(i===4)await page.setViewportSize({width:1560,height:936})
   await click('lessonAim');await wait('.aim-panel')
   assert.match(await act('confirm').innerText(),new RegExp(skill))
   if(!i)assert.match(await page.locator('.battle-note').innerText(),/Thunder Shock/)
   await shot('preview-'+i)
   await click('confirm')
   console.log('Played',skill)
  }
  await wait('[aria-label="River lesson complete"]')
  await shot('complete')
  await page.reload();await title();await click('continueSlot:1')
  await wait('[aria-label="River lesson complete"]')
  await click('finishMode');await wait('.dock')
  let chapter=await save(1)
  assert.equal(chapter.ctx.main,0)
  assert.deepEqual(chapter.b.units.map(u=>u.id),[25,4,7,1,19,16,133])
  // The loan team earns no progress. Chapter 1 registers its three visible
  // wild Pokémon as seen, without registering a single catch.
  assert.deepEqual(fresh.c.seen,[25,4,7,1])
  assert.deepEqual(chapter.c,{...fresh.c,seen:[25,4,7,1,19,16,133]})
  assert.deepEqual(chapter.b,fresh.resume.b)
  await click('menu');await click('returnTitle');await title()
  await shot('returning')
  const before=await raw(1)
  await click('firstGame');await click('beginJourney');await click('storySkip');await wait('.lesson-guide')
  assert.equal(await raw(1),before)
  assert.equal((await save(2)).b.lesson,0)
  await click('skipLesson');await wait('.dock')
  assert.equal((await save(2)).ctx.main,0)
  assert.deepEqual((await save(2)).c.seen,chapter.c.seen)
  await click('menu');await click('returnTitle');await title()
  await click('saveMenu')
  const dl=page.waitForEvent('download')
  await click('export:1')
  const file=dir+'/prior.json'
  await (await dl).saveAs(file)
  const chooser=page.waitForEvent('filechooser')
  await click('import:3');await (await chooser).setFiles(file)
  await click('restoreSlot');await wait('.dock')
  assert.deepEqual((await save(3)).b,chapter.b)
  await click('menu');await click('returnTitle');await title()
  const backups=await Promise.all([1,2,3].map(raw))
  await click('firstGame');await wait('[aria-label="Save files"]')
  await click('newGame:3');await wait('[aria-label="Replace slot 3?"]')
  await click('back');await wait('[aria-label="Save files"]')
  await click('newGame:1');await click('yesSlot:1:newGame');await click('beginJourney')
  await wait('.prologue');await click('mainTitle');await title()
  assert.deepEqual(await Promise.all([1,2,3].map(raw)),backups)
  assert.deepEqual(errors,[])
  console.log('Reload, menu return, first battle, separate slots, export/import, replacement confirmation and cancellation passed')
 }catch(error){
  console.error((await page.locator('body').innerText()).slice(0,950),errors)
  await shot('failure',80)
  throw error
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

