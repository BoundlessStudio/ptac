// Use a separate profile. A real campaign completes 31 chapters to supply
// the fixture. Import, deployment, turns and the result use normal controls.
const fs=require('node:fs')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const root=process.env.SITE_URL||pathToFileURL(resolve('index.html')).href
const out=process.env.FINALE_CAPTURE||'.work/anthem/check'
const save='.work/anthem/chapter-32.json'
const run=async()=>{
 fs.mkdirSync(out,{recursive:true})
 if(!fs.existsSync(save))execFileSync(process.execPath,['tests/campaign.mjs','Commons','--encore'],{windowsHide:true})
 const {validSave,restoreSave}=await import('../src/saves.js')
 // Keep the real input file intact. An older last-chapter save should
 // import through the same migration path as the slot picker.
 const data=restoreSave(JSON.parse(fs.readFileSync(save)))
 assert.ok(validSave(data)&&data.c.done.length===31&&data.ctx.main===31)
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const page=await browser.newPage({viewport:{width:1500,height:900},hasTouch:true,offline:root.startsWith('file:')})
 page.setDefaultTimeout(20000)
 const errors=[]
 const cmd=k=>page.locator('[data-act="'+k+'"]').last()
 const tap=k=>cmd(k).tap()
 const snap=async k=>page.screenshot({path:out+'/'+k+'.png'})
 const track=async id=>page.waitForFunction(id=>game.audio.player?.current?.song.id===id&&game.audio.ctx.state==='running',id,{timeout:65000})
 const wait=async sel=>page.locator(sel).first().waitFor()
 const needle=()=>page.locator('[data-opt="listenSeek"]').inputValue().then(Number)
 const storage=()=>page.evaluate(()=>JSON.stringify(localStorage))
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))errors.push(r.status()+' '+r.url())})
 try{
  await page.goto(root+'#music/finale')
  await wait('.listening')
  assert.equal(await page.evaluate(()=>typeof window.game),'undefined')
  const saved=await storage()
  assert.equal(await page.locator('.record-label h3').innerText(),'One Last Throw')
  assert.equal(await cmd('listen:toggle').getAttribute('aria-label'),'Play')
  assert.equal(await needle(),0)
  await tap('listen:lift')
  await page.waitForFunction(()=>+document.querySelector('[data-opt=listenSeek]').value>=91)
  assert.ok(await needle()<95)
  await snap('one-last-throw')
  await tap('listen:toggle')
  assert.ok(await needle()>=91)
  await page.setViewportSize({width:390,height:844})
  await page.waitForTimeout(420);await snap('one-last-throw-phone')
  await tap('listen:lift')
  assert.ok(await needle()>=90&&await needle()<91)
  await tap('close')
  assert.equal(await storage(),saved)
  await wait('.opening-menu')
  assert.ok(!page.url().includes('#music/'))
  await page.goto(root+'#music/opening')
  await wait('.listening')
  assert.equal(await page.locator('.record-label h3').innerText(),'The First Throw')
  assert.equal(await cmd('listen:lift').isVisible(),false)
  assert.equal(await needle(),0)
  await tap('listen:toggle')
  await page.waitForFunction(()=>+document.querySelector('[data-opt=listenSeek]').value>.4)
  await tap('close')
  assert.equal(await storage(),saved)
  console.log('Both listening links open paused. Final phase, portrait, replay, close and game preferences passed.')
  await page.setViewportSize({width:1500,height:900})
  await page.goto(root+'#test')
  await page.reload()
  await wait('.opening-menu')
  await tap('titleSound');await track('route209')
  await tap('saveMenu')
  const choose=page.waitForEvent('filechooser')
  await tap('import:3')
  await (await choose).setFiles(save)
  await tap('restoreSlot')
  // A faster opponent can force a replacement before our first move.
  // Both prompts let the player turn Auto on, including in older saves.
  await wait('.dock, .next-partner')
  await track('showdown')
  assert.equal(await page.evaluate(()=>game.b.units.find(v=>v.boss)?.phase),1)
  if(await page.locator('.next-partner').isVisible()){
   assert.ok(await page.evaluate(()=>game.b.replacement&&game.page==='replace'))
   assert.ok(await page.locator('.next-partner [data-act="auto"]').isVisible())
  }
  await page.evaluate(()=>{
   const a=game.audio,p=a.player
   const monitor=a.music.context.createAnalyser()
   a.music.connect(monitor)
   monitor.fftSize=2048
   const v=new Float32Array(monitor.fftSize)
   const read=()=>{
    monitor.getFloatTimeDomainData(v)
    return Math.sqrt(v.reduce((acc,x)=>acc+x*x,0)/v.length)
   }
   window.results={first:p.zero,clock:[],plays:[],peaks:{},start:a.ctx.currentTime}
   const play=p.play.bind(p)
   p.play=(...args)=>{
    const when=a.ctx.currentTime
    return play(...args).then(ok=>{
     if(ok)results.plays.push([args[0],p.zero,when])
     return ok
    })
   }
   window.check=setInterval(()=>{
    const phase=game.b.units.find(v=>v.boss)?.phase
    const s=p.current?.song.id
    results.peaks[s]=Math.max(read(),results.peaks[s]||0)
    if(results.clock.at(-1)?.[0]!==phase)results.clock.push([phase,s,p.zero])
   },35)
  })
  await snap('worldheart-1')
  await tap('auto')
  await page.waitForFunction(()=>game.auto&&!game.b.replacement)
  await page.waitForFunction(()=>game.b.units.some(v=>v.boss&&v.phase===2),null,{timeout:65000})
  assert.equal(await page.evaluate(()=>game.audio.player.zero===results.first&&game.audio.track==='showdown'),true)
  await snap('worldheart-2')
  await track('encore')
  await page.waitForFunction(()=>game.audio.position>1.88)
  await snap('worldheart-3')
  await track('victory')
  const got=await page.evaluate(()=>{
   clearInterval(check)
   return {...results,end:game.b.end,complete:game.c.done.length,ending:game.c.ending}
  })
  console.log(JSON.stringify(got))
  assert.deepEqual(got.clock.map(t=>t[0]),[1,2,3])
  assert.equal(got.end,'win')
  assert.equal(got.complete,32)
  assert.deepEqual(got.plays.map(t=>t[0]),['encore','victory'])
  const [,pivot,when]=got.plays[0]
  const beats=(pivot-got.first)*96/60
  assert.ok(Math.abs(beats-Math.round(beats))<1e-6)
  assert.ok(pivot>=when&&pivot-when<.65)
  assert.ok(got.peaks.showdown>.005&&got.peaks.encore>.005)
  assert.ok(got.ending)
  assert.deepEqual(errors,[])
  console.log('Chapter 32 carried its music through phase two, hit the new key on beat '+Math.round(beats)+' and yielded to victory.')
 }catch(e){
  console.log(errors.slice(0,4),(await page.locator('body').innerText()).slice(0,460))
  await snap('error')
  throw e
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

