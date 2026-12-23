// Two completed journeys. The rival loses the third and fourth partner
// separately in one, together in the other. Check both audible transitions.
const fs=require('node:fs')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const root=process.env.SITE_URL||pathToFileURL(resolve('index.html')).href
// Catch changes to the Auto battle before spending a minute waiting for a
// music checkpoint the fixture can no longer reach. Never touch the live save.
async function checkFinish(b,doubleKO){
 const {auto}=await import('../src/ai.js')
 const {withReplacementChoice,sendReplacement}=await import('../src/combat.js')
 const {autoReplacement}=await import('../src/auto-replacement.js')
 const left=()=>b.units.filter(v=>v.side&&v.hp).length
 const counts=[left()]
 for(let i=0;i<500&&!b.end;i++){
  // Match Auto in Game.execute, including simultaneous replacements.
  if(!b.replacement)withReplacementChoice(b,()=>auto(b))
  while(b.replacement){
   const pick=autoReplacement(b)
   assert.ok(pick&&sendReplacement(b,pick.uid))
  }
  b.events=[]
  if(counts.at(-1)!==left())counts.push(left())
 }
 const entry=counts.indexOf(2)
 assert.equal(b.end,'win','Finale fixture must win')
 assert.equal(counts[entry-1],doubleKO?4:3,'Unexpected finale fixture KO sequence '+counts.join(' → '))
}
const run=async(doubleKO=false)=>{
 const rootOut=process.env.FINALE_CAPTURE||'.work/anthem/check'
 const out=doubleKO?rootOut+'/double':rootOut
 fs.mkdirSync(out,{recursive:true})
 const {playJourney}=await import('./kanto-player.mjs')
 const earned=resolve('.work/anthem/'+(doubleKO?'two-at-once':'one-at-a-time'))
 fs.mkdirSync(earned,{recursive:true})
 // Generate from this build every time. A prior campaign's formation or
 // moves can change the number of opposing partners a single attack hits.
 playJourney({id:1,pick:19,seed:481,extra:!doubleKO,route:'Research',archive:true,out:earned})
 const save=resolve(earned,'1-Standard-Research-start-league-4.json')
 const {validSave,restoreSave}=await import('../src/saves.js')
 const data=restoreSave(JSON.parse(fs.readFileSync(save)))
 assert.ok(validSave(data)&&data.c.league.n===4&&data.ctx.league===4&&!data.c.ending)
 if(doubleKO){
  // Without the optional battles, moving Marowak to tile 3 lets Golem
  // knock out Alakazam and Gyarados together with Rock Throw.
  const {canArrange,placement,lineup,squad,applyLineup}=await import('../src/formation-rules.js')
  const {b}=data
  assert.ok(canArrange({...data,ready:true}))
  const step=placement(b,squad(b).find(u=>u.id===105),b.tiles[3],lineup(b))
  assert.ok(step,'Marowak must be able to deploy on tile 3')
  applyLineup(b,step)
  assert.ok(validSave(data))
  fs.writeFileSync(save,JSON.stringify(data))
 }
 await checkFinish(structuredClone(data.b),doubleKO)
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
  if(!doubleKO){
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
  }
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
  // Both prompts let the player turn Auto on, including when resuming at the last door.
  await wait('.dock, .next-partner')
  await track('showdown')
  assert.equal(await page.evaluate(()=>game.b.units.filter(v=>v.side&&v.hp).length),6)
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
    const when=a.ctx.currentTime,left=game.b.units.filter(v=>v.side&&v.hp).length
    return play(...args).then(ok=>{
     if(ok)results.plays.push([args[0],p.zero,when,left])
     return ok
    })
   }
   window.check=setInterval(()=>{
    const left=game.b.units.filter(v=>v.side&&v.hp).length,phase=left>3?1:left>2?2:3
    const s=p.current?.song.id
    results.peaks[s]=Math.max(read(),results.peaks[s]||0)
    if(results.clock.at(-1)?.[0]!==phase)results.clock.push([phase,s,p.zero])
   },35)
  })
  await snap('champion-1')
  await tap('auto')
  await page.waitForFunction(()=>game.auto&&!game.b.replacement)
  await page.waitForFunction(n=>game.b.units.filter(v=>v.side&&v.hp).length===n,doubleKO?4:3,{timeout:65000})
  assert.equal(await page.evaluate(()=>game.audio.player.zero===results.first&&game.audio.track==='showdown'),true)
  await snap('champion-2')
  await track('encore')
  await page.waitForFunction(()=>game.audio.position>.42)
  await snap('champion-3')
  await track('victory')
  const got=await page.evaluate(()=>{
   clearInterval(check)
   return {...results,end:game.b.end,complete:game.c.done.length,ending:game.c.ending}
  })
  console.log(JSON.stringify(got))
  assert.deepEqual(got.clock.map(t=>t[0]),doubleKO?[1,3]:[1,2,3])
  assert.equal(got.end,'win')
  assert.equal(got.complete,data.c.done.length)
  assert.deepEqual(got.plays.map(t=>t[0]),['encore','victory'])
  const [,pivot,when,left]=got.plays[0]
  assert.equal(left,2,'The key change must start with exactly two remaining rivals')
  const beats=(pivot-got.first)*96/60
  assert.ok(Math.abs(beats-Math.round(beats))<1e-6)
  assert.ok(pivot>=when&&pivot-when<.65)
  assert.ok(got.peaks.showdown>.005&&got.peaks.encore>.005)
  assert.equal(got.ending,'Research')
  assert.deepEqual(errors,[])
  console.log(doubleKO?'Four to two in one move.':'Four to three to two in separate moves.', 'New key on beat '+Math.round(beats)+' and one transition to victory.')
 }catch(e){
  console.log(errors.slice(0,4),(await page.locator('body').innerText()).slice(0,460))
  await snap('error')
  throw e
 }finally{await browser.close()}
}
run().then(()=>run(true)).catch(e=>{console.error(e);process.exitCode=1})

